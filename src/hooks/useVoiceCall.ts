import { useCallback, useEffect, useRef, useState } from 'react';
import {
  collection,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useAuth } from '../contexts/AuthContext';
import { playCallConnect, playCallEnd, playRing, unlockAudio } from '../lib/sounds';
import { getDevicePrefs, updateDevicePrefs } from '../lib/devicePrefs';
import { logHistoryEvent } from '../lib/activityHistory';
import { generateId, type CallType, type ClassMember, type VoiceCall } from '../lib/types';

async function acquireMediaStream(
  isVideo: boolean,
  facingMode: 'user' | 'environment' = 'user'
): Promise<MediaStream> {
  const md = navigator.mediaDevices;
  if (!md?.getUserMedia) {
    throw new DOMException('Media devices API unavailable', 'NotSupportedError');
  }
  const primaryAudio: MediaTrackConstraints = {
    echoCancellation: true,
    noiseSuppression: true,
    autoGainControl: true,
  };
  try {
    return await md.getUserMedia({
      audio: primaryAudio,
      video: isVideo ? { facingMode, width: { ideal: 640 }, height: { ideal: 480 } } : false,
    });
  } catch (err) {
    const name = err instanceof DOMException ? err.name : (err as { name?: string })?.name ?? '';
    if (name === 'OverconstrainedError' || name === 'TypeError') {
      try {
        return await md.getUserMedia({
          audio: true,
          video: isVideo ? true : false,
        });
      } catch {
        if (!isVideo) throw err;
      }
    }
    // Graceful audio-only fallback when camera is blocked, missing, or busy on a video call
    if (
      isVideo &&
      (name === 'NotFoundError' ||
        name === 'DevicesNotFoundError' ||
        name === 'NotReadableError' ||
        name === 'TrackStartError' ||
        name === 'OverconstrainedError' ||
        name === 'NotAllowedError')
    ) {
      return await md.getUserMedia({ audio: true, video: false });
    }
    // Plain fallback for audio constraints if advanced constraints failed
    if (!isVideo && name === 'OverconstrainedError') {
      return await md.getUserMedia({ audio: true, video: false });
    }
    throw err;
  }
}

function describeMediaError(err: unknown, isVideo: boolean): string {
  const name = err instanceof DOMException ? err.name : (err as { name?: string })?.name ?? '';
  const deviceLabel = isVideo ? 'camera and microphone' : 'microphone';
  if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
    return `Browser blocked ${deviceLabel} access for this tab. Tap the lock/mic icon in your browser address bar, allow Microphone & Camera, and try again.`;
  }
  if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
    return `No working ${deviceLabel} was found on this device. Connect one and try again.`;
  }
  if (name === 'NotReadableError' || name === 'TrackStartError') {
    return `Your ${deviceLabel} is in use by another app or tab. Close the other app and try again.`;
  }
  if (name === 'OverconstrainedError') {
    return `Could not match your ${deviceLabel} settings. Try switching to a voice call.`;
  }
  if (name === 'SecurityError' || name === 'NotSupportedError') {
    return `${isVideo ? 'Video' : 'Voice'} calling requires HTTPS with ${deviceLabel} permission.`;
  }
  return `Could not access your ${deviceLabel}. Check your device permissions and try again.`;
}

const RTC_CONFIG: RTCConfiguration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' },
  ],
};

export interface VoiceCallController {
  incomingCall: VoiceCall | null;
  activeCall: VoiceCall | null;
  phase: 'idle' | 'calling' | 'connecting' | 'connected';
  muted: boolean;
  speakerMuted: boolean;
  cameraOff: boolean;
  facingMode: 'user' | 'environment';
  audioBlocked: boolean;
  localStream: MediaStream | null;
  remoteStream: MediaStream | null;
  elapsedSec: number;
  callError: string | null;
  startCall: (target: ClassMember, callType?: CallType) => Promise<void>;
  acceptCall: () => Promise<void>;
  declineCall: () => Promise<void>;
  endCall: () => Promise<void>;
  toggleMute: () => void;
  toggleSpeaker: () => void;
  toggleCamera: () => void;
  switchCamera: () => Promise<void>;
  retryRemoteAudio: () => void;
  clearError: () => void;
}

export function useVoiceCall(): VoiceCallController {
  const { authReady, firebaseUser, profile } = useAuth();
  const uid = firebaseUser?.uid ?? '';
  const classId = profile?.classId ?? '';

  const [incomingCall, setIncomingCall] = useState<VoiceCall | null>(null);
  const [activeCall, setActiveCall] = useState<VoiceCall | null>(null);
  const [phase, setPhase] = useState<'idle' | 'calling' | 'connecting' | 'connected'>('idle');
  const [muted, setMuted] = useState(false);
  const [speakerMuted, setSpeakerMuted] = useState(false);
  const [cameraOff, setCameraOff] = useState(false);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');
  const [audioBlocked, setAudioBlocked] = useState(false);
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [callError, setCallError] = useState<string | null>(null);

  const pcRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const remoteStreamRef = useRef<MediaStream | null>(null);
  const remoteAudioRef = useRef<HTMLAudioElement | null>(null);
  const activeCallIdRef = useRef<string | null>(null);
  const appliedAnswerRef = useRef(false);
  const seenIceRef = useRef<Set<string>>(new Set());
  const localIceQueueRef = useRef<string[]>([]);
  const iceFlushTimerRef = useRef<number | null>(null);
  const timerRef = useRef<number | null>(null);
  const ringTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const el = document.createElement('audio');
    el.autoplay = true;
    el.setAttribute('playsinline', 'true');
    el.style.display = 'none';
    document.body.appendChild(el);
    remoteAudioRef.current = el;
    return () => {
      el.srcObject = null;
      el.remove();
      remoteAudioRef.current = null;
    };
  }, []);

  const attachRemoteAudio = useCallback(
    (stream: MediaStream | null, forceSpeakerMuted = speakerMuted) => {
      if (!remoteAudioRef.current) return;
      if (!stream) {
        remoteAudioRef.current.srcObject = null;
        return;
      }
      const audioTracks = stream.getAudioTracks();
      if (audioTracks.length === 0) return;
      remoteAudioRef.current.srcObject = new MediaStream(audioTracks);
      remoteAudioRef.current.muted = forceSpeakerMuted;
      remoteAudioRef.current.volume = 1;
      remoteAudioRef.current
        .play()
        .then(() => setAudioBlocked(false))
        .catch(() => setAudioBlocked(true));
    },
    [speakerMuted]
  );

  const retryRemoteAudio = useCallback(() => {
    unlockAudio();
    if (remoteAudioRef.current) {
      remoteAudioRef.current.muted = speakerMuted;
      remoteAudioRef.current
        .play()
        .then(() => setAudioBlocked(false))
        .catch(() => setAudioBlocked(true));
    }
  }, [speakerMuted]);

  const stopRingLoop = useCallback(() => {
    if (ringTimerRef.current) {
      window.clearInterval(ringTimerRef.current);
      ringTimerRef.current = null;
    }
  }, []);

  const cleanupPeer = useCallback(() => {
    stopRingLoop();
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (iceFlushTimerRef.current) {
      window.clearTimeout(iceFlushTimerRef.current);
      iceFlushTimerRef.current = null;
    }
    if (pcRef.current) {
      try {
        pcRef.current.onicecandidate = null;
        pcRef.current.ontrack = null;
        pcRef.current.onconnectionstatechange = null;
        pcRef.current.close();
      } catch {
        // ignore
      }
      pcRef.current = null;
    }
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((t) => t.stop());
      localStreamRef.current = null;
    }
    if (remoteAudioRef.current) {
      remoteAudioRef.current.srcObject = null;
    }
    remoteStreamRef.current = null;
    activeCallIdRef.current = null;
    appliedAnswerRef.current = false;
    seenIceRef.current.clear();
    localIceQueueRef.current = [];
    setMuted(false);
    setSpeakerMuted(false);
    setCameraOff(false);
    setFacingMode('user');
    setAudioBlocked(false);
    setLocalStream(null);
    setRemoteStream(null);
    setElapsedSec(0);
    setPhase('idle');
    setActiveCall(null);
  }, [stopRingLoop]);

  const startCallTimer = useCallback(() => {
    if (timerRef.current) return;
    setElapsedSec(0);
    timerRef.current = window.setInterval(() => {
      setElapsedSec((s) => s + 1);
    }, 1000);
  }, []);

  const flushIceCandidates = useCallback(
    (callId: string, field: 'callerCandidates' | 'calleeCandidates') => {
      if (!classId || iceFlushTimerRef.current) return;
      iceFlushTimerRef.current = window.setTimeout(() => {
        iceFlushTimerRef.current = null;
        const batch = localIceQueueRef.current.slice(0, 55);
        if (batch.length === 0) return;
        updateDoc(doc(db, 'classes', classId, 'calls', callId), {
          [field]: batch,
          updatedAt: serverTimestamp(),
        }).catch(() => {});
      }, 300);
    },
    [classId]
  );

  // Listen for incoming ringing calls directed to me
  useEffect(() => {
    if (!authReady || !uid || !classId) {
      setIncomingCall(null);
      return;
    }

    const q = query(
      collection(db, 'classes', classId, 'calls'),
      where('calleeId', '==', uid),
      where('status', '==', 'ringing'),
      limit(5)
    );

    const unsub = onSnapshot(
      q,
      (snap) => {
        if (activeCallIdRef.current) {
          setIncomingCall(null);
          return;
        }
        const now = Date.now();
        const fresh = snap.docs
          .map((d) => d.data() as VoiceCall)
          .filter((c) => {
            const ms = c.createdAt?.toMillis() ?? now;
            return now - ms < 60_000;
          });
        setIncomingCall(fresh[0] ?? null);
      },
      () => {
        setIncomingCall(null);
      }
    );

    return unsub;
  }, [authReady, uid, classId]);

  useEffect(() => {
    if (incomingCall && !activeCall) {
      playRing();
      ringTimerRef.current = window.setInterval(playRing, 2600);
      return () => stopRingLoop();
    }
    return undefined;
  }, [incomingCall?.id, activeCall, stopRingLoop]);

  useEffect(() => {
    const callId = activeCall?.id;
    if (!callId || !classId || !uid) return;

    const ref = doc(db, 'classes', classId, 'calls', callId);
    const unsub = onSnapshot(ref, async (snap) => {
      if (!snap.exists()) {
        cleanupPeer();
        return;
      }
      const data = snap.data() as VoiceCall;
      setActiveCall(data);

      if (data.status === 'declined' || data.status === 'ended' || data.status === 'missed') {
        playCallEnd();
        if (data.status === 'declined') {
          setCallError(`${data.calleeName} declined the ${data.callType === 'video' ? 'video' : 'voice'} call.`);
        }
        cleanupPeer();
        return;
      }

      const pc = pcRef.current;
      if (!pc) return;

      const isCaller = data.callerId === uid;
      if (isCaller && data.status === 'accepted' && data.answer && !appliedAnswerRef.current) {
        try {
          appliedAnswerRef.current = true;
          setPhase('connecting');
          const answerDesc = JSON.parse(data.answer) as RTCSessionDescriptionInit;
          await pc.setRemoteDescription(new RTCSessionDescription(answerDesc));
          playCallConnect();
        } catch {
          setCallError('Could not complete voice call connection.');
          cleanupPeer();
          return;
        }
      }

      const remoteList = isCaller ? data.calleeCandidates : data.callerCandidates;
      for (const raw of remoteList ?? []) {
        if (seenIceRef.current.has(raw)) continue;
        seenIceRef.current.add(raw);
        try {
          if (pc.remoteDescription) {
            await pc.addIceCandidate(new RTCIceCandidate(JSON.parse(raw)));
          }
        } catch {
          // ignore stale candidate
        }
      }
    });

    return unsub;
  }, [activeCall?.id, classId, uid, cleanupPeer]);

  useEffect(() => {
    return () => {
      cleanupPeer();
    };
  }, [cleanupPeer]);

  const startCall = useCallback(
    async (target: ClassMember, callType: CallType = 'audio') => {
      if (!profile || !classId || !target.uid || target.uid === profile.uid) return;
      if (activeCallIdRef.current) return;
      unlockAudio();
      setCallError(null);
      const isVideo = callType === 'video';

      if (typeof RTCPeerConnection === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
        setCallError(`${isVideo ? 'Video' : 'Voice'} calling is not supported on this browser.`);
        return;
      }

      let stream: MediaStream;
      try {
        stream = await acquireMediaStream(isVideo, 'user');
        const prefs = getDevicePrefs();
        if (!prefs.micAllowed || (isVideo && stream.getVideoTracks().length > 0 && !prefs.cameraAllowed)) {
          updateDevicePrefs({
            micAllowed: true,
            ...(isVideo && stream.getVideoTracks().length > 0 ? { cameraAllowed: true } : {}),
          });
        }
      } catch (err) {
        setCallError(describeMediaError(err, isVideo));
        return;
      }

      try {
        localStreamRef.current = stream;
        setLocalStream(stream);
        setCameraOff(isVideo && stream.getVideoTracks().length === 0);

        const callId = generateId('call');
        activeCallIdRef.current = callId;
        appliedAnswerRef.current = false;
        localIceQueueRef.current = [];
        seenIceRef.current.clear();

        const pc = new RTCPeerConnection(RTC_CONFIG);
        pcRef.current = pc;

        stream.getTracks().forEach((track) => pc.addTrack(track, stream));

        pc.ontrack = (event) => {
          const incoming = event.streams[0] ?? new MediaStream([event.track]);
          remoteStreamRef.current = incoming;
          setRemoteStream(incoming);
          attachRemoteAudio(incoming, false);
          setPhase('connected');
          startCallTimer();
        };

        pc.onconnectionstatechange = () => {
          if (pc.connectionState === 'connected') {
            setPhase('connected');
            startCallTimer();
          } else if (pc.connectionState === 'failed') {
            setCallError(`${isVideo ? 'Video' : 'Voice'} call connection failed. Check your network and try again.`);
            cleanupPeer();
          }
        };

        pc.onicecandidate = (event) => {
          if (event.candidate && localIceQueueRef.current.length < 55) {
            localIceQueueRef.current.push(JSON.stringify(event.candidate.toJSON()));
            flushIceCandidates(callId, 'callerCandidates');
          }
        };

        const offer = await pc.createOffer({
          offerToReceiveAudio: true,
          offerToReceiveVideo: isVideo,
        });
        await pc.setLocalDescription(offer);

        const payload: Record<string, unknown> = {
          id: callId,
          classId,
          callType,
          callerId: profile.uid,
          callerName: profile.displayName,
          callerAvatarId: profile.avatarId,
          callerPhotoUrl: profile.photoUrl ?? '',
          calleeId: target.uid,
          calleeName: target.displayName,
          calleeAvatarId: target.avatarId,
          calleePhotoUrl: target.photoUrl ?? '',
          status: 'ringing',
          offer: JSON.stringify(offer),
          answer: '',
          callerCandidates: [],
          calleeCandidates: [],
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };

        await setDoc(doc(db, 'classes', classId, 'calls', callId), payload);
        setActiveCall({
          id: callId,
          classId,
          callType,
          callerId: profile.uid,
          callerName: profile.displayName,
          callerAvatarId: profile.avatarId,
          callerPhotoUrl: profile.photoUrl ?? '',
          calleeId: target.uid,
          calleeName: target.displayName,
          calleeAvatarId: target.avatarId,
          calleePhotoUrl: target.photoUrl ?? '',
          status: 'ringing',
          offer: JSON.stringify(offer),
          answer: '',
          callerCandidates: [],
          calleeCandidates: [],
        });
        setPhase('calling');
        playRing();
        logHistoryEvent({
          category: 'call',
          title: `Outgoing ${isVideo ? 'video' : 'voice'} call`,
          subtitle: target.displayName,
          meta: 'E2EE · DTLS-SRTP',
        });
      } catch (err) {
        cleanupPeer();
        const msg = err instanceof Error ? err.message : '';
        setCallError(
          msg && /permission|network|offline/i.test(msg)
            ? `Could not connect the ${isVideo ? 'video' : 'voice'} call right now. Check your internet and try again.`
            : `Could not start ${isVideo ? 'video' : 'voice'} call signaling. Please try again.`
        );
      }
    },
    [profile, classId, cleanupPeer, flushIceCandidates, startCallTimer, attachRemoteAudio]
  );

  const acceptCall = useCallback(async () => {
    if (!incomingCall || !classId || !uid) return;
    unlockAudio();
    const call = incomingCall;
    const isVideo = call.callType === 'video';
    stopRingLoop();
    setIncomingCall(null);
    setCallError(null);

    if (typeof RTCPeerConnection === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setCallError(`${isVideo ? 'Video' : 'Voice'} calling is not supported on this browser.`);
      return;
    }

    let stream: MediaStream;
    try {
      stream = await acquireMediaStream(isVideo, 'user');
      const prefs = getDevicePrefs();
      if (!prefs.micAllowed || (isVideo && stream.getVideoTracks().length > 0 && !prefs.cameraAllowed)) {
        updateDevicePrefs({
          micAllowed: true,
          ...(isVideo && stream.getVideoTracks().length > 0 ? { cameraAllowed: true } : {}),
        });
      }
    } catch (err) {
      await updateDoc(doc(db, 'classes', classId, 'calls', call.id), {
        status: 'declined',
        updatedAt: serverTimestamp(),
      }).catch(() => {});
      setCallError(describeMediaError(err, isVideo));
      return;
    }

    try {
      localStreamRef.current = stream;
      setLocalStream(stream);
      setCameraOff(isVideo && stream.getVideoTracks().length === 0);

      activeCallIdRef.current = call.id;
      localIceQueueRef.current = [];
      seenIceRef.current.clear();

      const pc = new RTCPeerConnection(RTC_CONFIG);
      pcRef.current = pc;

      stream.getTracks().forEach((track) => pc.addTrack(track, stream));

      pc.ontrack = (event) => {
        const incoming = event.streams[0] ?? new MediaStream([event.track]);
        remoteStreamRef.current = incoming;
        setRemoteStream(incoming);
        attachRemoteAudio(incoming, false);
        setPhase('connected');
        startCallTimer();
      };

      pc.onconnectionstatechange = () => {
        if (pc.connectionState === 'connected') {
          setPhase('connected');
          startCallTimer();
        } else if (pc.connectionState === 'failed') {
          setCallError(`${isVideo ? 'Video' : 'Voice'} call connection failed.`);
          cleanupPeer();
        }
      };

      pc.onicecandidate = (event) => {
        if (event.candidate && localIceQueueRef.current.length < 55) {
          localIceQueueRef.current.push(JSON.stringify(event.candidate.toJSON()));
          flushIceCandidates(call.id, 'calleeCandidates');
        }
      };

      const offerDesc = JSON.parse(call.offer) as RTCSessionDescriptionInit;
      await pc.setRemoteDescription(new RTCSessionDescription(offerDesc));

      for (const raw of call.callerCandidates ?? []) {
        if (seenIceRef.current.has(raw)) continue;
        seenIceRef.current.add(raw);
        await pc.addIceCandidate(new RTCIceCandidate(JSON.parse(raw))).catch(() => {});
      }

      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);

      await updateDoc(doc(db, 'classes', classId, 'calls', call.id), {
        status: 'accepted',
        answer: JSON.stringify(answer),
        updatedAt: serverTimestamp(),
      });

      setActiveCall({ ...call, status: 'accepted', answer: JSON.stringify(answer) });
      setPhase('connecting');
      playCallConnect();
      logHistoryEvent({
        category: 'call',
        title: `Answered ${isVideo ? 'video' : 'voice'} call`,
        subtitle: call.callerName,
        meta: 'E2EE · DTLS-SRTP',
      });
    } catch {
      await updateDoc(doc(db, 'classes', classId, 'calls', call.id), {
        status: 'declined',
        updatedAt: serverTimestamp(),
      }).catch(() => {});
      cleanupPeer();
      setCallError(`Could not answer the ${isVideo ? 'video' : 'voice'} call connection. Check your network and try again.`);
    }
  }, [incomingCall, classId, uid, stopRingLoop, cleanupPeer, flushIceCandidates, startCallTimer, attachRemoteAudio]);

  const declineCall = useCallback(async () => {
    if (!incomingCall || !classId) return;
    stopRingLoop();
    const id = incomingCall.id;
    setIncomingCall(null);
    await updateDoc(doc(db, 'classes', classId, 'calls', id), {
      status: 'declined',
      updatedAt: serverTimestamp(),
    }).catch(() => {});
    playCallEnd();
  }, [incomingCall, classId, stopRingLoop]);

  const endCall = useCallback(async () => {
    const id = activeCallIdRef.current;
    if (id && classId) {
      await updateDoc(doc(db, 'classes', classId, 'calls', id), {
        status: 'ended',
        updatedAt: serverTimestamp(),
      }).catch(() => {});
    }
    playCallEnd();
    cleanupPeer();
  }, [classId, cleanupPeer]);

  const toggleMute = useCallback(() => {
    const stream = localStreamRef.current;
    if (!stream) return;
    const next = !muted;
    stream.getAudioTracks().forEach((t) => {
      t.enabled = !next;
    });
    setMuted(next);
  }, [muted]);

  const toggleSpeaker = useCallback(() => {
    const next = !speakerMuted;
    setSpeakerMuted(next);
    if (remoteAudioRef.current) {
      remoteAudioRef.current.muted = next;
      if (!next) {
        remoteAudioRef.current.play().catch(() => {});
      }
    }
  }, [speakerMuted]);

  const toggleCamera = useCallback(() => {
    const stream = localStreamRef.current;
    if (!stream) return;
    const next = !cameraOff;
    stream.getVideoTracks().forEach((t) => {
      t.enabled = !next;
    });
    setCameraOff(next);
  }, [cameraOff]);

  const switchCamera = useCallback(async () => {
    const pc = pcRef.current;
    const curStream = localStreamRef.current;
    if (!pc || !curStream || !navigator.mediaDevices?.getUserMedia) return;
    const nextMode: 'user' | 'environment' = facingMode === 'user' ? 'environment' : 'user';
    try {
      const nextVidStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: nextMode, width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });
      const newTrack = nextVidStream.getVideoTracks()[0];
      if (!newTrack) return;
      const oldTracks = curStream.getVideoTracks();
      oldTracks.forEach((t) => {
        t.stop();
        curStream.removeTrack(t);
      });
      curStream.addTrack(newTrack);
      const sender = pc.getSenders().find((s) => s.track?.kind === 'video');
      if (sender) {
        await sender.replaceTrack(newTrack);
      }
      setFacingMode(nextMode);
      setCameraOff(false);
      setLocalStream(new MediaStream(curStream.getTracks()));
    } catch {
      setCallError('Only one camera is available on this device.');
    }
  }, [facingMode]);

  return {
    incomingCall,
    activeCall,
    phase,
    muted,
    speakerMuted,
    cameraOff,
    facingMode,
    audioBlocked,
    localStream,
    remoteStream,
    elapsedSec,
    callError,
    startCall,
    acceptCall,
    declineCall,
    endCall,
    toggleMute,
    toggleSpeaker,
    toggleCamera,
    switchCamera,
    retryRemoteAudio,
    clearError: () => setCallError(null),
  };
}
