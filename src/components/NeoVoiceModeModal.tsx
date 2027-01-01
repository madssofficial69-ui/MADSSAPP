import React, { useEffect, useRef, useState } from 'react';
import { Globe, Mic, MicOff, PhoneOff, Send, Volume2 } from 'lucide-react';
import { playCallConnect, playCallEnd, playTap } from '../lib/sounds';
import { updateDevicePrefs } from '../lib/devicePrefs';
import {
  AI_LANGUAGE_BCP47,
  langToBcp47,
  rankVoices,
  speakClean,
  stopSpeech,
  stripForSpeech,
  waitForVoices,
} from '../lib/speech';
import { CUSTOMIZATION_LOCKED_REPLY, isAiCustomizationAttempt, isCustomizationUnlocked } from '../lib/customizationLock';
import { generateClientAiReply } from '../lib/freeAiClient';

type VoicePhase = 'idle' | 'listening' | 'thinking' | 'speaking';

interface NeoVoiceModeModalProps {
  open: boolean;
  onClose: () => void;
  persona: string;
  language?: string;
  onChangeLanguage?: (lang: string) => void;
}

interface SpeechRecLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((e: { results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onerror: ((e: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

const VOICE_SPEEDS = [
  { id: '1.0', label: '1.0×', rate: 1.0 },
  { id: '1.15', label: '1.15×', rate: 1.15 },
  { id: '1.3', label: '1.3×', rate: 1.3 },
] as const;

const VOICE_LANGUAGES = Object.keys(AI_LANGUAGE_BCP47);

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = String(reader.result || '');
      const idx = result.indexOf(',');
      resolve(idx >= 0 ? result.slice(idx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Could not read audio recording.'));
    reader.readAsDataURL(blob);
  });
}

export function NeoVoiceModeModal({
  open,
  onClose,
  persona,
  language = 'English',
  onChangeLanguage,
}: NeoVoiceModeModalProps) {
  const [phase, setPhase] = useState<VoicePhase>('idle');
  const [speedId, setSpeedId] = useState<(typeof VOICE_SPEEDS)[number]['id']>('1.15');
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [voiceName, setVoiceName] = useState('browser-instant');
  const [selectedLang, setSelectedLang] = useState(language);
  const [liveCaption, setLiveCaption] = useState('Tap the orb to talk, or type below.');
  const [typedPrompt, setTypedPrompt] = useState('');
  const [muted, setMuted] = useState(false);
  const [handsFree, setHandsFree] = useState(false);
  const [micNote, setMicNote] = useState('');
  const [clipRecordingMode, setClipRecordingMode] = useState(false);

  const recRef = useRef<SpeechRecLike | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const recordTimerRef = useRef<number | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const historyRef = useRef<Array<{ role: 'user' | 'assistant'; text: string }>>([]);
  const activeRef = useRef(open);
  const langRef = useRef(selectedLang);

  useEffect(() => {
    setSelectedLang(language);
    langRef.current = language;
  }, [language]);

  useEffect(() => {
    langRef.current = selectedLang;
  }, [selectedLang]);

  const stopActiveCapture = () => {
    if (recordTimerRef.current !== null) {
      window.clearTimeout(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    try {
      recRef.current?.stop();
    } catch {
      // ignore
    }
    recRef.current = null;

    try {
      if (recorderRef.current && recorderRef.current.state !== 'inactive') {
        recorderRef.current.stop();
      }
    } catch {
      // ignore
    }
    recorderRef.current = null;

    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => {
        try {
          t.stop();
        } catch {
          // ignore
        }
      });
      mediaStreamRef.current = null;
    }
    setClipRecordingMode(false);
  };

  useEffect(() => {
    activeRef.current = open;
    if (open) {
      playCallConnect();
      setPhase('idle');
      setMicNote('');
      setLiveCaption('Tap the orb to talk, or type below.');
      void waitForVoices(700, langToBcp47(language)).then((loaded) => {
        if (!activeRef.current) return;
        const ranked = rankVoices(loaded, 'any', langToBcp47(language)).slice(0, 12);
        setVoices(ranked);
      });
    } else {
      stopSpeech();
      stopActiveCapture();
    }
    return () => {
      stopSpeech();
      stopActiveCapture();
    };
  }, [open, language]);

  if (!open) return null;

  const rate = VOICE_SPEEDS.find((s) => s.id === speedId)?.rate ?? 1.15;

  const handleLangSelect = (nextLang: string) => {
    setSelectedLang(nextLang);
    langRef.current = nextLang;
    onChangeLanguage?.(nextLang);
    void waitForVoices(500, langToBcp47(nextLang)).then((loaded) => {
      if (!activeRef.current) return;
      setVoices(rankVoices(loaded, 'any', langToBcp47(nextLang)).slice(0, 12));
    });
  };

  const speakText = (text: string, activeLang: string) => {
    if (!activeRef.current) return;
    setPhase('speaking');
    void speakClean(text, {
      rate,
      pitch: 1.0,
      lang: activeLang,
      voiceName: voiceName !== 'cloud-neural' && voiceName !== 'browser-instant' ? voiceName : undefined,
      useCloudTts: voiceName === 'cloud-neural',
      onStart: () => {
        if (activeRef.current) setPhase('speaking');
      },
      onEnd: () => {
        if (!activeRef.current) return;
        setPhase('idle');
        if (handsFree && !muted) {
          window.setTimeout(() => {
            void startListening();
          }, 220);
        }
      },
      onError: () => {
        if (activeRef.current) setPhase('idle');
      },
    });
  };

  const askNeoVoice = async (spokenText: string) => {
    const cleanInput = spokenText.trim();
    if (!cleanInput) return;
    const activeLang = langRef.current || 'English';
    setPhase('thinking');
    setMicNote('');
    setLiveCaption(`You: ${cleanInput}`);
    historyRef.current = [...historyRef.current.slice(-8), { role: 'user', text: cleanInput }];

    const unlocked = isCustomizationUnlocked();
    if (!unlocked && isAiCustomizationAttempt(cleanInput)) {
      const blocked = stripForSpeech(CUSTOMIZATION_LOCKED_REPLY);
      historyRef.current = [...historyRef.current.slice(-8), { role: 'assistant', text: blocked }];
      setLiveCaption(blocked);
      speakText(blocked, activeLang);
      return;
    }

    try {
      const resp = await fetch('/api/ai/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: historyRef.current,
          persona,
          mode: 'voice',
          length: 'short',
          outputLang: activeLang,
          modelPref: 'neo-fast',
          customizerUnlocked: unlocked,
          stream: false,
        }),
      });
      const ct = resp.headers.get('content-type') || '';
      let rawReply = '';
      if (resp.ok && ct.includes('application/json')) {
        const data = await resp.json();
        rawReply = String(data.reply || '').trim();
      }
      if (!rawReply) {
        rawReply = generateClientAiReply(cleanInput, { buddyName: 'Mork', mode: 'voice' });
      }
      const cleanReply = stripForSpeech(rawReply).slice(0, 480) || 'Ask me anything about science, math, or coding!';
      historyRef.current = [...historyRef.current.slice(-8), { role: 'assistant', text: cleanReply }];
      setLiveCaption(cleanReply);
      speakText(cleanReply, activeLang);
    } catch {
      const localReply = stripForSpeech(generateClientAiReply(cleanInput, { buddyName: 'Mork', mode: 'voice' })).slice(0, 480);
      historyRef.current = [...historyRef.current.slice(-8), { role: 'assistant', text: localReply }];
      setLiveCaption(localReply);
      speakText(localReply, activeLang);
    }
  };

  const startMediaRecorderClip = (stream: MediaStream) => {
    if (typeof MediaRecorder === 'undefined') {
      stream.getTracks().forEach((t) => t.stop());
      setMicNote('Voice recording is unavailable in this browser. Please type below.');
      setPhase('idle');
      return;
    }

    const mimeCandidates = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'];
    const supportedMime = mimeCandidates.find((m) => MediaRecorder.isTypeSupported?.(m)) || '';
    const recorder = supportedMime ? new MediaRecorder(stream, { mimeType: supportedMime }) : new MediaRecorder(stream);

    chunksRef.current = [];
    mediaStreamRef.current = stream;
    recorderRef.current = recorder;
    setClipRecordingMode(true);
    setPhase('listening');
    setMicNote('');
    setLiveCaption(`Listening in ${langRef.current}… tap the orb when done`);

    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) {
        chunksRef.current.push(ev.data);
      }
    };

    recorder.onstop = async () => {
      if (recordTimerRef.current !== null) {
        window.clearTimeout(recordTimerRef.current);
        recordTimerRef.current = null;
      }
      setClipRecordingMode(false);
      stream.getTracks().forEach((t) => {
        try {
          t.stop();
        } catch {
          // ignore
        }
      });
      if (mediaStreamRef.current === stream) mediaStreamRef.current = null;

      if (!activeRef.current) return;
      const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
      chunksRef.current = [];
      if (blob.size < 600) {
        setMicNote('Did not hear speech. Tap again and speak closer to your mic.');
        setPhase('idle');
        return;
      }

      setPhase('thinking');
      setLiveCaption('Processing your voice…');
      try {
        const audioBase64 = await blobToBase64(blob);
        const resp = await fetch('/api/ai/transcribe', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            audioBase64,
            mimeType: blob.type || 'audio/webm',
            language: langRef.current,
          }),
        });
        const data = await resp.json().catch(() => ({}));
        const transcript = String(data.text || '').trim();
        if (!resp.ok || !transcript) {
          setMicNote(data.error || 'Could not catch speech clearly. Please speak again or type below.');
          setPhase('idle');
          return;
        }
        await askNeoVoice(transcript);
      } catch {
        setMicNote('Voice transcription hiccup. Tap again or type below.');
        setPhase('idle');
      }
    };

    recorder.start(200);
    recordTimerRef.current = window.setTimeout(() => {
      if (recorderRef.current && recorderRef.current.state === 'recording') {
        recorderRef.current.stop();
      }
    }, 6500);
  };

  const probeMicAccess = async (): Promise<MediaStream | null> => {
    if (!navigator.mediaDevices?.getUserMedia) return null;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      updateDevicePrefs({ micAllowed: true });
      return stream;
    } catch {
      return null;
    }
  };

  const startListening = async () => {
    if (muted || phase === 'thinking') return;
    stopSpeech();
    setMicNote('');

    // Verify live hardware mic access instead of trusting stale saved flags
    const probedStream = await probeMicAccess();
    if (!probedStream && typeof navigator.mediaDevices?.getUserMedia === 'function') {
      setMicNote('Browser blocked microphone permission. Click the lock/mic icon in the address bar to allow microphone, or type below.');
      setPhase('idle');
      return;
    }

    const SR =
      (window as unknown as { SpeechRecognition?: new () => SpeechRecLike }).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => SpeechRecLike }).webkitSpeechRecognition;

    if (!SR) {
      if (probedStream) {
        startMediaRecorderClip(probedStream);
      } else {
        setMicNote('Live microphone requires a modern browser. Type below and Mork will answer aloud!');
        setPhase('idle');
      }
      return;
    }

    // Keep track so if SpeechRecognition errors inside an iframe, we seamlessly fall back to MediaRecorder!
    let liveStream = probedStream;
    try {
      const rec = new SR();
      rec.continuous = false;
      rec.interimResults = true;
      rec.lang = langToBcp47(langRef.current);
      let finalTranscript = '';
      let fellBackToRecorder = false;

      rec.onresult = (event) => {
        let interim = '';
        for (let i = 0; i < event.results.length; i++) {
          const item = event.results[i];
          if (item.isFinal) finalTranscript += item[0].transcript;
          else interim += item[0].transcript;
        }
        const live = (finalTranscript || interim).trim();
        if (live) setLiveCaption(live);
      };

      rec.onerror = (ev) => {
        const code = ev?.error || '';
        if (
          liveStream &&
          (code === 'service-not-allowed' ||
            code === 'audio-capture' ||
            code === 'network' ||
            code === 'not-allowed')
        ) {
          fellBackToRecorder = true;
          try {
            rec.stop();
          } catch {
            // ignore
          }
          startMediaRecorderClip(liveStream);
          liveStream = null;
          return;
        }
        if (liveStream) {
          liveStream.getTracks().forEach((t) => t.stop());
          liveStream = null;
        }
        if (code === 'no-speech') {
          setMicNote('Did not hear speech. Tap the orb again and speak clearly.');
        } else if (code === 'not-allowed' || code === 'service-not-allowed') {
          setMicNote('Browser speech service was blocked. Tap orb again or type below.');
        } else {
          setMicNote('Mic stopped. Tap again or type below.');
        }
        setPhase('idle');
      };

      rec.onend = () => {
        if (fellBackToRecorder) return;
        if (liveStream) {
          liveStream.getTracks().forEach((t) => t.stop());
          liveStream = null;
        }
        if (!activeRef.current) return;
        const clean = finalTranscript.trim();
        if (clean) void askNeoVoice(clean);
        else if (phase === 'listening') setPhase('idle');
      };

      recRef.current = rec;
      setLiveCaption(`Listening (${langRef.current})…`);
      setPhase('listening');
      rec.start();
    } catch {
      if (liveStream) {
        startMediaRecorderClip(liveStream);
      } else {
        setMicNote('Could not start speech listener here. Type below to hear Mork speak.');
        setPhase('idle');
      }
    }
  };

  const handleOrbClick = () => {
    playTap();
    if (phase === 'speaking') {
      stopSpeech();
      setPhase('idle');
    } else if (phase === 'listening') {
      if (clipRecordingMode && recorderRef.current && recorderRef.current.state !== 'inactive') {
        try {
          recorderRef.current.stop();
        } catch {
          setPhase('idle');
        }
      } else {
        try {
          recRef.current?.stop();
        } catch {
          setPhase('idle');
        }
      }
    } else if (phase === 'idle') {
      void startListening();
    }
  };

  const handleTypeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const txt = typedPrompt.trim();
    if (!txt || phase === 'thinking') return;
    setTypedPrompt('');
    void askNeoVoice(txt);
  };

  const handleClose = () => {
    playCallEnd();
    stopSpeech();
    stopActiveCapture();
    onClose();
  };

  const orbGradient =
    phase === 'listening'
      ? 'from-rose-500 via-pink-500 to-indigo-500 shadow-[0_0_80px_rgba(244,63,94,0.45)]'
      : phase === 'thinking'
        ? 'from-amber-400 via-orange-400 to-rose-400 shadow-[0_0_70px_rgba(251,191,36,0.4)]'
        : phase === 'speaking'
          ? 'from-cyan-400 via-teal-400 to-blue-500 shadow-[0_0_80px_rgba(34,211,238,0.5)]'
          : 'from-indigo-500 via-blue-600 to-teal-500 shadow-[0_0_50px_rgba(59,130,246,0.35)]';

  return (
    <div className="fixed inset-0 z-[95] overflow-y-auto overscroll-contain bg-[#040714]/98 text-white flex flex-col items-center justify-between gap-4 p-4 sm:p-5">
      <div className="w-full max-w-md flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-widest text-teal-300">
            Voice Mode
          </p>
          <h2 className="font-display text-lg font-extrabold">Mork Live</h2>
        </div>
        <div className="flex items-center gap-1.5">
          {VOICE_SPEEDS.map((vs) => (
            <button
              key={vs.id}
              type="button"
              onClick={() => setSpeedId(vs.id)}
              className={`px-2 py-1 rounded-lg text-[10px] font-bold transition ${
                speedId === vs.id ? 'bg-white text-slate-950' : 'bg-white/10 text-white/75'
              }`}
            >
              {vs.label}
            </button>
          ))}
        </div>
      </div>

      <div className="w-full max-w-md mt-2 grid grid-cols-2 gap-2">
        <label className="flex items-center gap-1.5 rounded-xl bg-white/8 border border-white/12 px-2.5 min-h-[36px]">
          <Globe className="h-3.5 w-3.5 text-teal-300 shrink-0" />
          <select
            value={selectedLang}
            onChange={(e) => handleLangSelect(e.target.value)}
            className="w-full bg-transparent text-[11px] font-semibold text-white outline-none"
            aria-label="Choose speaking language"
          >
            {VOICE_LANGUAGES.map((l) => (
              <option key={l} value={l} className="bg-slate-900 text-white">
                {l}
              </option>
            ))}
          </select>
        </label>

        <select
          value={voiceName}
          onChange={(e) => setVoiceName(e.target.value)}
          className="w-full min-h-[36px] rounded-xl bg-white/8 border border-white/12 px-2.5 text-[11px] text-white/90 outline-none"
          aria-label="Choose voice"
        >
          <option value="browser-instant" className="bg-slate-900 text-white">
            Instant HD Voice ({selectedLang})
          </option>
          <option value="cloud-neural" className="bg-slate-900 text-white">
            Cloud Neural Voice ({selectedLang})
          </option>
          {voices.map((v) => (
            <option key={v.name} value={v.name} className="bg-slate-900 text-white">
              {v.name} ({v.lang})
            </option>
          ))}
        </select>
      </div>

      {/* Central Orb */}
      <div className="flex flex-col items-center gap-5 my-auto w-full max-w-md">
        <button
          type="button"
          onClick={handleOrbClick}
          className={`relative h-44 w-44 rounded-full bg-gradient-to-br ${orbGradient} flex items-center justify-center transition-all duration-300 ${
            phase !== 'idle' ? 'neo-orb-pulse scale-105' : 'hover:scale-105'
          }`}
          aria-label="Talk to Mork"
        >
          <div className="h-28 w-28 rounded-full bg-white/18 backdrop-blur-md flex flex-col items-center justify-center px-2 text-center">
            {phase === 'speaking' ? (
              <Volume2 className="h-9 w-9 text-white animate-pulse" />
            ) : (
              <Mic className="h-9 w-9 text-white" />
            )}
            <span className="mt-1 text-[10px] font-extrabold uppercase tracking-wider leading-tight">
              {phase === 'idle'
                ? 'Tap to talk'
                : phase === 'speaking'
                  ? 'Stop'
                  : phase === 'listening' && clipRecordingMode
                    ? 'Tap to send'
                    : phase}
            </span>
          </div>
        </button>

        <p className="text-sm font-medium text-white/95 text-center leading-relaxed max-w-sm">
          {liveCaption}
        </p>
        {micNote && (
          <p className="text-[11px] text-amber-200/90 text-center bg-amber-500/15 border border-amber-400/25 rounded-xl px-3 py-1.5">
            {micNote}
          </p>
        )}
      </div>

      {/* Type-to-speak fallback + Controls */}
      <div className="w-full max-w-md space-y-3">
        <form onSubmit={handleTypeSubmit} className="flex gap-2">
          <input
            type="text"
            value={typedPrompt}
            onChange={(e) => setTypedPrompt(e.target.value)}
            placeholder={`Or type here in ${selectedLang} to hear Mork speak…`}
            className="flex-1 min-h-[42px] rounded-xl bg-white/10 border border-white/15 px-3.5 text-xs text-white placeholder:text-white/50 outline-none focus:border-teal-400"
          />
          <button
            type="submit"
            disabled={!typedPrompt.trim() || phase === 'thinking'}
            className="h-[42px] w-[42px] rounded-xl bg-teal-500 hover:bg-teal-400 disabled:opacity-40 flex items-center justify-center shrink-0"
            aria-label="Send message"
          >
            <Send className="h-4 w-4 text-slate-950" />
          </button>
        </form>

        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => {
              setMuted((m) => !m);
              if (!muted) {
                stopActiveCapture();
                setPhase('idle');
              }
            }}
            className={`h-12 w-12 rounded-full flex items-center justify-center transition ${
              muted ? 'bg-rose-500/30 border border-rose-400' : 'bg-white/10 hover:bg-white/20'
            }`}
            aria-label={muted ? 'Unmute mic' : 'Mute mic'}
          >
            {muted ? <MicOff className="h-5 w-5 text-rose-300" /> : <Mic className="h-5 w-5" />}
          </button>
          <button
            type="button"
            onClick={() => setHandsFree((h) => !h)}
            className={`min-h-[40px] px-4 rounded-full text-xs font-bold border transition ${
              handsFree
                ? 'border-teal-400/60 bg-teal-500/20 text-teal-200'
                : 'border-white/15 bg-white/5 text-white/70'
            }`}
          >
            Auto-listen: {handsFree ? 'ON' : 'OFF'}
          </button>
          <button
            type="button"
            onClick={handleClose}
            className="h-12 w-12 rounded-full bg-rose-600 hover:bg-rose-500 flex items-center justify-center"
            aria-label="Close voice mode"
          >
            <PhoneOff className="h-5 w-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
