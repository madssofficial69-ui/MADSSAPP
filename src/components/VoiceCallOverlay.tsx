import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Lock,
  Maximize2,
  Mic,
  MicOff,
  Minimize2,
  Phone,
  PhoneOff,
  RefreshCw,
  Video,
  VideoOff,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { AvatarBadge } from './AvatarBadge';
import type { VoiceCallController } from '../hooks/useVoiceCall';

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

interface VoiceCallOverlayProps {
  call: VoiceCallController;
  myUid: string;
}

export function VoiceCallOverlay({ call, myUid }: VoiceCallOverlayProps) {
  const {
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
  } = call;

  const [minimized, setMinimized] = useState(false);
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteAudioDomRef = useRef<HTMLAudioElement | null>(null);

  const isVideoCall = activeCall?.callType === 'video';
  const incomingIsVideo = incomingCall?.callType === 'video';

  useEffect(() => {
    if (activeCall?.callType !== 'video') setMinimized(false);
  }, [activeCall?.id, activeCall?.callType]);

  // Always bind remote audio track to a visible-mounted DOM <audio> element for reliable mobile & desktop playback
  useEffect(() => {
    const el = remoteAudioDomRef.current;
    if (!el) return;
    if (!remoteStream) {
      el.srcObject = null;
      return;
    }
    const audioTracks = remoteStream.getAudioTracks();
    if (audioTracks.length > 0) {
      el.srcObject = new MediaStream(audioTracks);
      el.muted = speakerMuted;
      el.volume = 1;
      el.play().catch(() => {});
    }
  }, [remoteStream, speakerMuted]);

  useEffect(() => {
    if (remoteVideoRef.current && remoteStream) {
      remoteVideoRef.current.srcObject = remoteStream;
      remoteVideoRef.current.muted = true; // audio comes cleanly via remoteAudioDomRef
      remoteVideoRef.current.play().catch(() => {});
    }
  }, [remoteStream, minimized, isVideoCall]);

  useEffect(() => {
    if (localVideoRef.current && localStream) {
      localVideoRef.current.srcObject = localStream;
      localVideoRef.current.play().catch(() => {});
    }
  }, [localStream, minimized, isVideoCall, facingMode]);

  const peerName = activeCall
    ? activeCall.callerId === myUid
      ? activeCall.calleeName
      : activeCall.callerName
    : '';
  const peerAvatarId = activeCall
    ? activeCall.callerId === myUid
      ? activeCall.calleeAvatarId
      : activeCall.callerAvatarId
    : 'indigo-owl';
  const peerPhotoUrl = activeCall
    ? activeCall.callerId === myUid
      ? activeCall.calleePhotoUrl
      : activeCall.callerPhotoUrl
    : '';

  return (
    <>
      <audio ref={remoteAudioDomRef} autoPlay playsInline className="hidden" />

      {/* Call Error Toast */}
      <AnimatePresence>
        {callError && (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            className="fixed top-4 left-1/2 -translate-x-1/2 z-[75] max-w-sm w-[92%] rounded-2xl bg-slate-900 dark:bg-white text-white dark:text-slate-950 px-4 py-3 text-xs font-semibold shadow-xl flex items-center justify-between gap-3"
          >
            <span>{callError}</span>
            <button
              type="button"
              onClick={call.clearError}
              aria-label="Dismiss call notice"
              className="shrink-0 opacity-75 hover:opacity-100"
            >
              <X className="h-4 w-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Incoming Voice / Video Call Banner */}
      <AnimatePresence>
        {incomingCall && !activeCall && (
          <motion.div
            initial={{ opacity: 0, y: -24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.96 }}
            className="fixed top-4 left-1/2 -translate-x-1/2 z-[75] max-w-sm w-[94%] rounded-3xl bg-slate-900 text-white border border-teal-500/50 p-4 shadow-2xl flex items-center gap-3"
          >
            <AvatarBadge
              name={incomingCall.callerName}
              avatarId={incomingCall.callerAvatarId}
              photoUrl={incomingCall.callerPhotoUrl}
              size="md"
              ringMode="accent"
            />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold truncate">{incomingCall.callerName}</p>
              <p
                className={`text-[11px] font-medium flex items-center gap-1 ${
                  incomingIsVideo ? 'text-cyan-300' : 'text-teal-300'
                }`}
              >
                {incomingIsVideo ? (
                  <>
                    <Video className="h-3 w-3" />
                    Incoming video call…
                  </>
                ) : (
                  <>
                    <Phone className="h-3 w-3" />
                    Incoming voice call…
                  </>
                )}
              </p>
              <p className="text-[10px] text-emerald-300/90 flex items-center gap-1 mt-0.5">
                <Lock className="h-2.5 w-2.5" />
                End-to-end encrypted
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={call.declineCall}
                aria-label="Decline call"
                className="h-11 w-11 rounded-full bg-rose-600 hover:bg-rose-500 text-white flex items-center justify-center shadow-md"
              >
                <PhoneOff className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={call.acceptCall}
                aria-label="Accept call"
                className={`h-11 w-11 rounded-full text-slate-950 flex items-center justify-center shadow-md ${
                  incomingIsVideo
                    ? 'bg-indigo-400 hover:bg-indigo-300'
                    : 'bg-emerald-500 hover:bg-emerald-400'
                }`}
              >
                {incomingIsVideo ? <Video className="h-5 w-5" /> : <Phone className="h-5 w-5" />}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Active Video Call Modal (or minimized bar) */}
      <AnimatePresence>
        {activeCall && isVideoCall && !minimized && (
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            className="fixed inset-0 z-[70] bg-slate-950/92 flex items-center justify-center p-3 sm:p-6"
          >
            <div className="relative w-full max-w-2xl h-[80vh] max-h-[640px] rounded-3xl overflow-hidden bg-[#0b1020] border border-cyan-500/25 shadow-2xl flex flex-col">
              {/* Remote Video Stage */}
              <div className="relative flex-1 bg-[#070b14] flex items-center justify-center overflow-hidden">
                {remoteStream && remoteStream.getVideoTracks().length > 0 ? (
                  <video
                    ref={remoteVideoRef}
                    autoPlay
                    muted
                    playsInline
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex flex-col items-center gap-3 text-center px-6">
                    <AvatarBadge
                      name={peerName}
                      avatarId={peerAvatarId}
                      photoUrl={peerPhotoUrl}
                      size="2xl"
                      ringMode="accent"
                    />
                    <p className="font-display text-xl font-bold text-white">{peerName}</p>
                    <p className="text-xs text-indigo-300 font-mono">
                      {phase === 'calling'
                        ? 'Calling… waiting to accept'
                        : phase === 'connected'
                          ? 'Voice connected · audio active'
                          : 'Connecting video…'}
                    </p>
                  </div>
                )}

                {/* Top Status Bar */}
                <div className="absolute inset-x-0 top-0 p-4 bg-gradient-to-b from-black/70 to-transparent flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-white truncate">{peerName}</p>
                    <p className="text-[11px] font-mono tabular-nums text-teal-300 flex items-center gap-1.5">
                      <span>
                        {phase === 'connected'
                          ? `Video call · ${formatDuration(elapsedSec)}`
                          : phase === 'calling'
                            ? 'Ringing…'
                            : 'Connecting…'}
                      </span>
                      <span className="inline-flex items-center gap-0.5 text-[10px] text-emerald-300">
                        <Lock className="h-2.5 w-2.5" /> E2EE
                      </span>
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {audioBlocked && (
                      <button
                        type="button"
                        onClick={call.retryRemoteAudio}
                        className="px-2.5 py-1.5 rounded-xl bg-amber-400 text-slate-950 text-[11px] font-bold"
                      >
                        Tap for Audio
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setMinimized(true)}
                      aria-label="Minimize video call"
                      className="h-9 w-9 rounded-full bg-black/45 hover:bg-black/65 text-white flex items-center justify-center"
                    >
                      <Minimize2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* Local PiP Preview */}
                <div className="absolute bottom-4 right-4 h-36 w-24 sm:h-40 sm:w-28 rounded-2xl overflow-hidden bg-slate-800 border-2 border-white/25 shadow-xl flex items-center justify-center">
                  {localStream && !cameraOff && localStream.getVideoTracks().length > 0 ? (
                    <video
                      ref={localVideoRef}
                      autoPlay
                      muted
                      playsInline
                      className={`h-full w-full object-cover ${facingMode === 'user' ? 'scale-x-[-1]' : ''}`}
                    />
                  ) : (
                    <div className="text-slate-400 flex flex-col items-center gap-1 text-[10px]">
                      <VideoOff className="h-5 w-5" />
                      <span>Cam off</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Controls Bar */}
              <div className="px-4 py-4 bg-slate-900 border-t border-slate-800 flex items-center justify-center gap-3 sm:gap-4">
                <button
                  type="button"
                  onClick={call.toggleMute}
                  aria-label={muted ? 'Unmute microphone' : 'Mute microphone'}
                  className={`h-12 w-12 rounded-full flex items-center justify-center transition-colors ${
                    muted
                      ? 'bg-amber-400 text-slate-950'
                      : 'bg-slate-800 hover:bg-slate-700 text-white'
                  }`}
                >
                  {muted ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
                </button>
                <button
                  type="button"
                  onClick={call.toggleSpeaker}
                  aria-label={speakerMuted ? 'Unmute speaker' : 'Mute speaker'}
                  className={`h-12 w-12 rounded-full flex items-center justify-center transition-colors ${
                    speakerMuted
                      ? 'bg-amber-400 text-slate-950'
                      : 'bg-slate-800 hover:bg-slate-700 text-white'
                  }`}
                >
                  {speakerMuted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
                </button>
                <button
                  type="button"
                  onClick={call.toggleCamera}
                  aria-label={cameraOff ? 'Turn camera on' : 'Turn camera off'}
                  className={`h-12 w-12 rounded-full flex items-center justify-center transition-colors ${
                    cameraOff
                      ? 'bg-amber-400 text-slate-950'
                      : 'bg-slate-800 hover:bg-slate-700 text-white'
                  }`}
                >
                  {cameraOff ? <VideoOff className="h-5 w-5" /> : <Video className="h-5 w-5" />}
                </button>
                <button
                  type="button"
                  onClick={call.switchCamera}
                  aria-label="Flip camera"
                  className="h-12 w-12 rounded-full bg-slate-800 hover:bg-slate-700 text-white flex items-center justify-center transition-colors"
                >
                  <RefreshCw className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={call.endCall}
                  aria-label="End video call"
                  className="h-12 w-14 rounded-full bg-rose-600 hover:bg-rose-500 text-white flex items-center justify-center shadow-lg"
                >
                  <PhoneOff className="h-5 w-5" />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Active Audio Call (or Minimized Video Call) Floating Bar */}
      <AnimatePresence>
        {activeCall && (!isVideoCall || minimized) && (
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.96 }}
            className="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-[70] max-w-md w-[95%] rounded-2xl bg-[#0b1020] text-white border border-cyan-500/30 px-3.5 py-3 shadow-2xl flex items-center gap-2.5"
          >
            <AvatarBadge
              name={peerName}
              avatarId={peerAvatarId}
              photoUrl={peerPhotoUrl}
              size="md"
              ringMode={phase === 'connected' ? 'accent' : 'none'}
            />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold truncate">{peerName}</p>
              <p className="text-[11px] text-teal-300 font-mono tabular-nums flex items-center gap-1.5">
                <span className="truncate">
                  {phase === 'calling'
                    ? 'Calling… waiting'
                    : phase === 'connecting'
                      ? `Connecting ${isVideoCall ? 'video' : 'audio'}…`
                      : `${isVideoCall ? 'Video' : 'Voice'} · ${formatDuration(elapsedSec)}`}
                </span>
                <span className="inline-flex items-center gap-0.5 text-[10px] text-emerald-300 shrink-0">
                  <Lock className="h-2.5 w-2.5" /> E2EE
                </span>
              </p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {audioBlocked && (
                <button
                  type="button"
                  onClick={call.retryRemoteAudio}
                  className="px-2 py-1.5 rounded-xl bg-amber-400 text-slate-950 text-[10px] font-bold"
                >
                  Enable Audio
                </button>
              )}
              {isVideoCall && (
                <button
                  type="button"
                  onClick={() => setMinimized(false)}
                  aria-label="Expand video call"
                  className="h-10 w-10 rounded-full bg-indigo-600 hover:bg-indigo-500 text-white flex items-center justify-center"
                >
                  <Maximize2 className="h-4 w-4" />
                </button>
              )}
              <button
                type="button"
                onClick={call.toggleSpeaker}
                aria-label={speakerMuted ? 'Unmute speaker' : 'Mute speaker'}
                className={`h-10 w-10 rounded-full flex items-center justify-center transition-colors ${
                  speakerMuted
                    ? 'bg-amber-400 text-slate-950'
                    : 'bg-slate-800 hover:bg-slate-700 text-white'
                }`}
              >
                {speakerMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              </button>
              <button
                type="button"
                onClick={call.toggleMute}
                aria-label={muted ? 'Unmute microphone' : 'Mute microphone'}
                className={`h-10 w-10 rounded-full flex items-center justify-center transition-colors ${
                  muted
                    ? 'bg-amber-400 text-slate-950'
                    : 'bg-slate-800 hover:bg-slate-700 text-white'
                }`}
              >
                {muted ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
              </button>
              <button
                type="button"
                onClick={call.endCall}
                aria-label="End call"
                className="h-10 w-10 rounded-full bg-rose-600 hover:bg-rose-500 text-white flex items-center justify-center"
              >
                <PhoneOff className="h-4 w-4" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
