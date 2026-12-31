import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Film,
  Flame,
  Layers,
  MessageCircle,
  Music2,
  Play,
  RotateCcw,
  Send,
  Shuffle,
  Sliders,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  collection,
  doc,
  serverTimestamp,
  setDoc,
  writeBatch,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useAuth } from '../contexts/AuthContext';
import {
  generateId,
  getDmKey,
  type Chat,
  type ClassMember,
} from '../lib/types';
import { playTap } from '../lib/sounds';

interface BandMusicStudioProps {
  members: ClassMember[];
  chats: Chat[];
  onStartDmWith?: (uid: string) => void;
}

const STEPS = 16;

type DrumId = 'kick' | 'snare' | 'hihat' | 'clap';
type TrackId = DrumId | 'bass' | 'lead';

interface StudioPreset {
  id: string;
  label: string;
  bpm: number;
  swing: number;
  scale: ScaleId;
  title: string;
  drums: Record<DrumId, boolean[]>;
  bass: (number | null)[];
  lead: (number | null)[];
}

type ScaleId = 'c_min_pent' | 'c_major' | 'd_dorian' | 'f_lydian';

const SCALES: Record<ScaleId, { label: string; rootHz: number; semitones: number[]; names: string[] }> = {
  c_min_pent: {
    label: 'C Minor Pentatonic',
    rootHz: 261.63,
    semitones: [0, 3, 5, 7, 10, 12],
    names: ['C4', 'Eb4', 'F4', 'G4', 'Bb4', 'C5'],
  },
  c_major: {
    label: 'C Major Bright',
    rootHz: 261.63,
    semitones: [0, 2, 4, 7, 9, 12],
    names: ['C4', 'D4', 'E4', 'G4', 'A4', 'C5'],
  },
  d_dorian: {
    label: 'D Dorian Chill',
    rootHz: 293.66,
    semitones: [0, 2, 3, 5, 7, 10],
    names: ['D4', 'E4', 'F4', 'G4', 'A4', 'C5'],
  },
  f_lydian: {
    label: 'F Lydian Dream',
    rootHz: 349.23,
    semitones: [0, 2, 4, 6, 7, 11],
    names: ['F4', 'G4', 'A4', 'B4', 'C5', 'E5'],
  },
};

function makeEmptyBools(): boolean[] {
  return Array.from({ length: STEPS }, () => false);
}

function makeEmptyNotes(): (number | null)[] {
  return Array.from({ length: STEPS }, () => null);
}

const STUDIO_PRESETS: StudioPreset[] = [
  {
    id: 'lofi',
    label: 'Lo-Fi Chill',
    bpm: 84,
    swing: 18,
    scale: 'd_dorian',
    title: 'Midnight Study Tape',
    drums: {
      kick: [true, false, false, false, false, false, true, false, true, false, false, true, false, false, false, false],
      snare: [false, false, false, false, true, false, false, false, false, false, false, false, true, false, false, true],
      hihat: [true, false, true, true, true, false, true, false, true, false, true, true, true, false, true, false],
      clap: [false, false, false, false, false, false, false, false, false, false, false, false, true, false, false, false],
    },
    bass: [0, null, null, 0, null, null, 2, null, 3, null, null, 2, null, null, 1, null],
    lead: [4, null, 2, null, 3, null, null, 4, 5, null, 3, null, 2, null, 0, null],
  },
  {
    id: 'trap',
    label: 'Trap 808',
    bpm: 132,
    swing: 6,
    scale: 'c_min_pent',
    title: 'Neon 808 Bounce',
    drums: {
      kick: [true, false, false, true, false, false, false, false, true, false, true, false, false, false, true, false],
      snare: [false, false, false, false, false, false, false, false, true, false, false, false, false, false, false, false],
      hihat: [true, true, true, true, true, true, true, false, true, true, true, true, true, true, true, true],
      clap: [false, false, false, false, true, false, false, false, false, false, false, false, true, false, false, false],
    },
    bass: [0, null, null, 0, null, null, 1, null, 0, null, 3, null, null, null, 2, null],
    lead: [null, null, 4, null, null, 3, null, 2, null, null, 5, null, 3, null, null, 1],
  },
  {
    id: 'synthwave',
    label: 'Synthwave',
    bpm: 112,
    swing: 0,
    scale: 'f_lydian',
    title: 'Starlight Drive',
    drums: {
      kick: [true, false, false, false, true, false, false, false, true, false, false, false, true, false, false, false],
      snare: [false, false, false, false, true, false, false, false, false, false, false, false, true, false, false, false],
      hihat: [false, false, true, false, false, false, true, false, false, false, true, false, false, false, true, false],
      clap: [false, false, false, false, true, false, false, false, false, false, false, false, true, false, false, true],
    },
    bass: [0, 0, null, 0, 2, 2, null, 2, 3, 3, null, 3, 4, 4, null, 1],
    lead: [0, null, 2, null, 4, null, 5, null, 4, null, 3, null, 2, null, 4, null],
  },
  {
    id: 'afro',
    label: 'Afro Groove',
    bpm: 106,
    swing: 12,
    scale: 'c_major',
    title: 'Golden Campus Riddim',
    drums: {
      kick: [true, false, false, true, false, false, true, false, false, false, true, false, false, false, false, false],
      snare: [false, false, false, false, true, false, false, true, false, false, false, false, true, false, false, false],
      hihat: [true, false, true, false, true, false, true, false, true, false, true, false, true, false, true, true],
      clap: [false, false, true, false, false, false, true, false, false, false, true, false, false, false, true, false],
    },
    bass: [0, null, null, 2, null, null, 3, null, 0, null, null, 4, null, null, 2, null],
    lead: [2, null, 4, null, 3, null, 5, null, 4, null, 2, null, 1, null, 0, null],
  },
];

const TRACK_META: Array<{ id: TrackId; label: string; color: string; pill: string }> = [
  { id: 'kick', label: 'Kick 808', color: 'bg-rose-500', pill: 'text-rose-300' },
  { id: 'snare', label: 'Snare Snap', color: 'bg-amber-400', pill: 'text-amber-300' },
  { id: 'hihat', label: 'Hi-Hat', color: 'bg-cyan-400', pill: 'text-cyan-300' },
  { id: 'clap', label: 'Clap', color: 'bg-fuchsia-400', pill: 'text-fuchsia-300' },
  { id: 'bass', label: 'Bass Synth', color: 'bg-emerald-400', pill: 'text-emerald-300' },
  { id: 'lead', label: 'Lead Keys', color: 'bg-indigo-400', pill: 'text-indigo-300' },
];

// Schedule single synthesized note/hit onto any BaseAudioContext (realtime or offline)
function triggerTrackSound(
  ctx: BaseAudioContext,
  dest: AudioNode,
  track: TrackId,
  when: number,
  vol: number,
  freqHz?: number
) {
  if (vol <= 0.01) return;

  if (track === 'kick') {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(145, when);
    osc.frequency.exponentialRampToValueAtTime(42, when + 0.14);
    g.gain.setValueAtTime(0.85 * vol, when);
    g.gain.exponentialRampToValueAtTime(0.001, when + 0.28);
    osc.connect(g);
    g.connect(dest);
    osc.start(when);
    osc.stop(when + 0.3);
    return;
  }

  if (track === 'snare') {
    // Crisp body + burst noise
    const osc = ctx.createOscillator();
    const og = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(190, when);
    osc.frequency.exponentialRampToValueAtTime(95, when + 0.09);
    og.gain.setValueAtTime(0.35 * vol, when);
    og.gain.exponentialRampToValueAtTime(0.001, when + 0.12);
    osc.connect(og);
    og.connect(dest);
    osc.start(when);
    osc.stop(when + 0.14);

    const len = Math.floor(ctx.sampleRate * 0.14);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.28));
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(1100, when);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.45 * vol, when);
    ng.gain.exponentialRampToValueAtTime(0.001, when + 0.14);
    noise.connect(hp);
    hp.connect(ng);
    ng.connect(dest);
    noise.start(when);
    return;
  }

  if (track === 'hihat') {
    const len = Math.floor(ctx.sampleRate * 0.055);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.25));
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(6200, when);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.28 * vol, when);
    g.gain.exponentialRampToValueAtTime(0.001, when + 0.055);
    noise.connect(hp);
    hp.connect(g);
    g.connect(dest);
    noise.start(when);
    return;
  }

  if (track === 'clap') {
    const len = Math.floor(ctx.sampleRate * 0.16);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const burst = (i < len * 0.08 || (i > len * 0.12 && i < len * 0.2)) ? 1 : 0.65;
      ch[i] = (Math.random() * 2 - 1) * burst * Math.exp(-i / (len * 0.34));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1750, when);
    bp.Q.setValueAtTime(1.4, when);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.45 * vol, when);
    g.gain.exponentialRampToValueAtTime(0.001, when + 0.16);
    noise.connect(bp);
    bp.connect(g);
    g.connect(dest);
    noise.start(when);
    return;
  }

  if (track === 'bass') {
    const f = (freqHz ?? 130.81) * 0.5;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(f, when);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(620, when);
    filter.frequency.exponentialRampToValueAtTime(220, when + 0.22);
    g.gain.setValueAtTime(0.38 * vol, when);
    g.gain.exponentialRampToValueAtTime(0.001, when + 0.26);
    osc.connect(filter);
    filter.connect(g);
    g.connect(dest);
    osc.start(when);
    osc.stop(when + 0.28);
    return;
  }

  // Lead synth
  const f = freqHz ?? 261.63;
  const osc = ctx.createOscillator();
  const osc2 = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = 'triangle';
  osc2.type = 'sine';
  osc.frequency.setValueAtTime(f, when);
  osc2.frequency.setValueAtTime(f * 1.003, when);
  g.gain.setValueAtTime(0.001, when);
  g.gain.linearRampToValueAtTime(0.28 * vol, when + 0.015);
  g.gain.exponentialRampToValueAtTime(0.001, when + 0.34);
  osc.connect(g);
  osc2.connect(g);
  g.connect(dest);
  osc.start(when);
  osc2.start(when);
  osc.stop(when + 0.36);
  osc2.stop(when + 0.36);
}

function encodeWavBlob(buffer: AudioBuffer): Blob {
  const numChannels = 1;
  const sampleRate = buffer.sampleRate;
  const samples = buffer.getChannelData(0);
  const dataBytes = samples.length * 2;
  const arrayBuffer = new ArrayBuffer(44 + dataBytes);
  const view = new DataView(arrayBuffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataBytes, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * numChannels * 2, true);
  view.setUint16(32, numChannels * 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, dataBytes, true);

  let offset = 44;
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    offset += 2;
  }
  return new Blob([arrayBuffer], { type: 'audio/wav' });
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(new Error('Could not convert audio/video data.'));
    r.readAsDataURL(blob);
  });
}

export function BandMusicStudio({ members, chats, onStartDmWith }: BandMusicStudioProps) {
  const { profile, awardXpAndCoins } = useAuth();
  const uid = profile?.uid ?? '';
  const classId = profile?.classId ?? '';

  const [trackTitle, setTrackTitle] = useState(STUDIO_PRESETS[0].title);
  const [bpm, setBpm] = useState(STUDIO_PRESETS[0].bpm);
  const [swing, setSwing] = useState(STUDIO_PRESETS[0].swing);
  const [scale, setScale] = useState<ScaleId>(STUDIO_PRESETS[0].scale);
  const [drums, setDrums] = useState<Record<DrumId, boolean[]>>(() => ({
    kick: [...STUDIO_PRESETS[0].drums.kick],
    snare: [...STUDIO_PRESETS[0].drums.snare],
    hihat: [...STUDIO_PRESETS[0].drums.hihat],
    clap: [...STUDIO_PRESETS[0].drums.clap],
  }));
  const [bass, setBass] = useState<(number | null)[]>(() => [...STUDIO_PRESETS[0].bass]);
  const [lead, setLead] = useState<(number | null)[]>(() => [...STUDIO_PRESETS[0].lead]);

  const [muted, setMuted] = useState<Record<TrackId, boolean>>({
    kick: false,
    snare: false,
    hihat: false,
    clap: false,
    bass: false,
    lead: false,
  });
  const [soloTrack, setSoloTrack] = useState<TrackId | null>(null);
  const [volumes, setVolumes] = useState<Record<TrackId, number>>({
    kick: 0.95,
    snare: 0.85,
    hihat: 0.7,
    clap: 0.75,
    bass: 0.85,
    lead: 0.8,
  });

  const [playing, setPlaying] = useState(false);
  const [currentStep, setCurrentStep] = useState<number>(-1);
  const [selectedSynthPitch, setSelectedSynthPitch] = useState(0);

  // Share / Export state
  const [shareOpen, setShareOpen] = useState<'tape' | 'feed' | 'chat' | null>(null);
  const [selectedChatTarget, setSelectedChatTarget] = useState<string>('');
  const [shareBusy, setShareBusy] = useState(false);
  const [shareStatus, setShareStatus] = useState<string | null>(null);
  const [shareError, setShareError] = useState<string | null>(null);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const timerRef = useRef<number | null>(null);
  const stepRef = useRef(0);

  // Keep latest state accessible to playback interval without restarting interval
  const stateRef = useRef({
    bpm,
    swing,
    scale,
    drums,
    bass,
    lead,
    muted,
    soloTrack,
    volumes,
  });
  stateRef.current = { bpm, swing, scale, drums, bass, lead, muted, soloTrack, volumes };

  const getAudioCtx = useCallback(() => {
    if (!audioCtxRef.current) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      audioCtxRef.current = new AC();
    }
    if (audioCtxRef.current.state === 'suspended') {
      void audioCtxRef.current.resume();
    }
    return audioCtxRef.current;
  }, []);

  const stopPlayback = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setPlaying(false);
    setCurrentStep(-1);
  }, []);

  const isTrackAudible = useCallback(
    (id: TrackId, curMuted = muted, curSolo = soloTrack) => {
      if (curSolo) return curSolo === id && !curMuted[id];
      return !curMuted[id];
    },
    [muted, soloTrack]
  );

  const scaleHz = useCallback((scaleId: ScaleId, noteIdx: number) => {
    const sc = SCALES[scaleId];
    const semi = sc.semitones[noteIdx % sc.semitones.length];
    return sc.rootHz * Math.pow(2, semi / 12);
  }, []);

  useEffect(() => {
    if (!playing) return;
    const ctx = getAudioCtx();
    let cancelled = false;
    stepRef.current = 0;

    const scheduleStep = () => {
      if (cancelled) return;
      const st = stateRef.current;
      const step = stepRef.current;
      setCurrentStep(step);

      const now = ctx.currentTime + 0.01;
      (['kick', 'snare', 'hihat', 'clap'] as DrumId[]).forEach((d) => {
        if (st.drums[d][step] && isTrackAudible(d, st.muted, st.soloTrack)) {
          triggerTrackSound(ctx, ctx.destination, d, now, st.volumes[d]);
        }
      });

      const bassNote = st.bass[step];
      if (bassNote !== null && isTrackAudible('bass', st.muted, st.soloTrack)) {
        triggerTrackSound(ctx, ctx.destination, 'bass', now, st.volumes.bass, scaleHz(st.scale, bassNote));
      }

      const leadNote = st.lead[step];
      if (leadNote !== null && isTrackAudible('lead', st.muted, st.soloTrack)) {
        triggerTrackSound(ctx, ctx.destination, 'lead', now, st.volumes.lead, scaleHz(st.scale, leadNote));
      }

      const base16thMs = (60_000 / st.bpm) / 4;
      const swingOffset = step % 2 === 0 ? (st.swing / 100) * base16thMs * 0.6 : -(st.swing / 100) * base16thMs * 0.6;
      const nextDelay = Math.max(45, base16thMs + swingOffset);

      stepRef.current = (step + 1) % STEPS;
      timerRef.current = window.setTimeout(scheduleStep, nextDelay);
    };

    scheduleStep();

    return () => {
      cancelled = true;
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [playing, getAudioCtx, isTrackAudible, scaleHz]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      audioCtxRef.current?.close().catch(() => {});
    };
  }, []);

  const applyPreset = (p: StudioPreset) => {
    playTap();
    setTrackTitle(p.title);
    setBpm(p.bpm);
    setSwing(p.swing);
    setScale(p.scale);
    setDrums({
      kick: [...p.drums.kick],
      snare: [...p.drums.snare],
      hihat: [...p.drums.hihat],
      clap: [...p.drums.clap],
    });
    setBass([...p.bass]);
    setLead([...p.lead]);
  };

  const randomizeGroove = () => {
    playTap();
    setDrums({
      kick: Array.from({ length: STEPS }, (_, i) => i % 4 === 0 || (i % 4 === 2 && Math.random() > 0.55)),
      snare: Array.from({ length: STEPS }, (_, i) => i === 4 || i === 12 || (Math.random() > 0.85)),
      hihat: Array.from({ length: STEPS }, (_, i) => i % 2 === 0 || Math.random() > 0.5),
      clap: Array.from({ length: STEPS }, (_, i) => i === 4 || i === 12),
    });
    setBass(Array.from({ length: STEPS }, (_, i) => (i % 2 === 0 && Math.random() > 0.45 ? Math.floor(Math.random() * 4) : null)));
    setLead(Array.from({ length: STEPS }, () => (Math.random() > 0.6 ? Math.floor(Math.random() * 6) : null)));
  };

  const clearPattern = () => {
    playTap();
    setDrums({
      kick: makeEmptyBools(),
      snare: makeEmptyBools(),
      hihat: makeEmptyBools(),
      clap: makeEmptyBools(),
    });
    setBass(makeEmptyNotes());
    setLead(makeEmptyNotes());
  };

  const auditionPad = (track: TrackId, noteIdx?: number) => {
    const ctx = getAudioCtx();
    const hz = noteIdx !== undefined ? scaleHz(scale, noteIdx) : undefined;
    triggerTrackSound(ctx, ctx.destination, track, ctx.currentTime + 0.005, volumes[track], hz);
  };

  const toggleDrumStep = (id: DrumId, idx: number) => {
    setDrums((prev) => {
      const next = [...prev[id]];
      next[idx] = !next[idx];
      if (next[idx]) auditionPad(id);
      return { ...prev, [id]: next };
    });
  };

  const toggleSynthStep = (which: 'bass' | 'lead', idx: number) => {
    const setter = which === 'bass' ? setBass : setLead;
    setter((prev) => {
      const next = [...prev];
      if (next[idx] === null) {
        next[idx] = selectedSynthPitch;
        auditionPad(which, selectedSynthPitch);
      } else if (next[idx] !== selectedSynthPitch) {
        next[idx] = selectedSynthPitch;
        auditionPad(which, selectedSynthPitch);
      } else {
        next[idx] = null;
      }
      return next;
    });
  };

  // Offline render 1-bar or 2-bar WAV cleanly (< 330KB dataUrl for Firestore chat attachments)
  const renderOfflineWav = async (bars: 1 | 2 = 2): Promise<{ blob: Blob; dataUrl: string; durationSec: number }> => {
    const totalSteps = STEPS * bars;
    const stepDurSec = 60 / bpm / 4;
    // Keep sample rate compact (16000Hz mono) when encoding for Firestore messages so 2 bars stay under ~220KB
    const sampleRate = bars === 2 && stepDurSec * totalSteps > 5.5 ? 12000 : 16000;
    const durationSec = Math.max(1.8, stepDurSec * totalSteps + 0.35);
    const offline = new OfflineAudioContext(1, Math.ceil(sampleRate * durationSec), sampleRate);

    for (let s = 0; s < totalSteps; s++) {
      const stepIdx = s % STEPS;
      const swingShift = s % 2 === 1 ? (swing / 100) * stepDurSec * 0.6 : 0;
      const when = 0.03 + s * stepDurSec + swingShift;
      (['kick', 'snare', 'hihat', 'clap'] as DrumId[]).forEach((d) => {
        if (drums[d][stepIdx] && isTrackAudible(d)) {
          triggerTrackSound(offline, offline.destination, d, when, volumes[d]);
        }
      });
      const bn = bass[stepIdx];
      if (bn !== null && isTrackAudible('bass')) {
        triggerTrackSound(offline, offline.destination, 'bass', when, volumes.bass, scaleHz(scale, bn));
      }
      const ln = lead[stepIdx];
      if (ln !== null && isTrackAudible('lead')) {
        triggerTrackSound(offline, offline.destination, 'lead', when, volumes.lead, scaleHz(scale, ln));
      }
    }

    const rendered = await offline.startRendering();
    const blob = encodeWavBlob(rendered);
    const dataUrl = await blobToDataUrl(blob);
    return { blob, dataUrl, durationSec: Math.round(durationSec) };
  };

  // Render an animated vertical audio visualizer .webm reel + cover thumbnail sized for Firestore rules
  const renderVisualizerReelWebm = async (): Promise<{
    videoDataUrl: string;
    thumbnailDataUrl: string;
    durationSec: number;
  }> => {
    const mimeCandidates = ['video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4'];
    const mimeType = mimeCandidates.find((m) => typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported?.(m)) || 'video/webm';

    const w = 360;
    const h = 640;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas unavailable.');

    const ac = getAudioCtx();
    const streamDest = ac.createMediaStreamDestination();
    const canvasStream = canvas.captureStream(14);
    const combined = new MediaStream([
      ...canvasStream.getVideoTracks(),
      ...streamDest.stream.getAudioTracks(),
    ]);

    const recorder = new MediaRecorder(combined, {
      mimeType,
      videoBitsPerSecond: 290_000,
      audioBitsPerSecond: 48_000,
    });
    const chunks: BlobPart[] = [];
    recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) chunks.push(e.data);
    };

    const done = new Promise<Blob>((resolve, reject) => {
      recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType }));
      recorder.onerror = () => reject(new Error('Could not record music reel.'));
    });

    const stepSec = 60 / bpm / 4;
    const totalSteps = Math.min(32, Math.max(16, Math.round(5.2 / stepSec)));
    const totalMs = Math.min(6200, Math.max(2600, Math.round(totalSteps * stepSec * 1000)));
    const durationSec = Math.max(2, Math.round(totalMs / 1000));

    recorder.start(100);
    const baseAudioTime = ac.currentTime + 0.05;
    for (let s = 0; s < totalSteps; s++) {
      const idx = s % STEPS;
      const when = baseAudioTime + s * stepSec;
      (['kick', 'snare', 'hihat', 'clap'] as DrumId[]).forEach((d) => {
        if (drums[d][idx] && isTrackAudible(d)) {
          triggerTrackSound(ac, streamDest, d, when, volumes[d]);
        }
      });
      const bn = bass[idx];
      if (bn !== null && isTrackAudible('bass')) {
        triggerTrackSound(ac, streamDest, 'bass', when, volumes.bass, scaleHz(scale, bn));
      }
      const ln = lead[idx];
      if (ln !== null && isTrackAudible('lead')) {
        triggerTrackSound(ac, streamDest, 'lead', when, volumes.lead, scaleHz(scale, ln));
      }
    }

    let capturedThumb = '';
    const startMs = performance.now();
    await new Promise<void>((resolve) => {
      const drawFrame = () => {
        const elapsed = performance.now() - startMs;
        const p = Math.min(1, elapsed / totalMs);
        const curStep = Math.floor((elapsed / (stepSec * 1000)) % STEPS);

        const grad = ctx.createLinearGradient(0, 0, w, h);
        grad.addColorStop(0, '#090d1f');
        grad.addColorStop(0.5, '#1e1b4b');
        grad.addColorStop(1, '#0f172a');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);

        // Golden vinyl disc glow
        const pulse = drums.kick[curStep] ? 1.1 : 1.0;
        ctx.fillStyle = 'rgba(245, 158, 11, 0.16)';
        ctx.beginPath();
        ctx.arc(w / 2, h * 0.34, 98 * pulse, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#0f172a';
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(w / 2, h * 0.34, 70, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.font = '800 32px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('🎵', w / 2, h * 0.34 + 10);

        // Equalizer bars
        const barCount = 16;
        const bw = 12;
        const gap = 6;
        const startX = (w - (barCount * bw + (barCount - 1) * gap)) / 2;
        for (let b = 0; b < barCount; b++) {
          const active = b === curStep;
          const hitBoost = (drums.kick[b] ? 28 : 0) + (bass[b] !== null ? 24 : 0) + (lead[b] !== null ? 30 : 0);
          const bh = 18 + hitBoost + (active ? 32 : 8) * Math.abs(Math.sin(elapsed * 0.008 + b));
          ctx.fillStyle = active ? '#fbbf24' : '#38bdf8';
          ctx.beginPath();
          ctx.roundRect(startX + b * (bw + gap), h * 0.62 - bh / 2, bw, bh, 5);
          ctx.fill();
        }

        ctx.fillStyle = '#ffffff';
        ctx.font = '800 22px system-ui, sans-serif';
        ctx.fillText(trackTitle.slice(0, 26) || 'MADSS Beat', w / 2, h * 0.76);
        ctx.fillStyle = '#cbd5e1';
        ctx.font = '600 13px ui-monospace, monospace';
        ctx.fillText(`${bpm} BPM · ${SCALES[scale].label}`, w / 2, h * 0.81);
        ctx.fillStyle = '#fbbf24';
        ctx.font = '700 11px system-ui, sans-serif';
        ctx.fillText(`MADE IN MEHTAMEDIA MUSIC STUDIO`, w / 2, h * 0.88);

        if (!capturedThumb && p >= 0.25) {
          capturedThumb = canvas.toDataURL('image/jpeg', 0.75);
        }

        if (elapsed >= totalMs) {
          resolve();
        } else {
          window.setTimeout(drawFrame, 1000 / 14);
        }
      };
      drawFrame();
    });

    recorder.stop();
    const blob = await done;
    canvasStream.getTracks().forEach((t) => t.stop());
    streamDest.stream.getTracks().forEach((t) => t.stop());

    const rawUrl = await blobToDataUrl(blob);
    // Normalize MIME header to match firestore.rules ^data:video/(webm|mp4);base64,.+$
    const videoDataUrl = rawUrl.replace(/^data:video\/(webm|mp4)[^;]*;base64,/, 'data:video/$1;base64,');
    if (videoDataUrl.length > 720_000) {
      throw new Error('Rendered track reel is too large. Try raising BPM slightly and retry.');
    }
    return {
      videoDataUrl,
      thumbnailDataUrl: capturedThumb || canvas.toDataURL('image/jpeg', 0.72),
      durationSec,
    };
  };

  const handleDownloadWav = async () => {
    setShareError(null);
    setShareStatus(null);
    setShareBusy(true);
    try {
      const { blob } = await renderOfflineWav(2);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${(trackTitle || 'madss_beat').replace(/[^a-z0-9_-]+/gi, '_').toLowerCase()}.wav`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);
      setShareStatus('WAV track downloaded cleanly!');
    } catch (err) {
      setShareError(err instanceof Error ? err.message : 'Could not render WAV track.');
    } finally {
      setShareBusy(false);
    }
  };

  const handleShareToTape = async () => {
    if (!profile || !classId || !uid) return;
    stopPlayback();
    setShareBusy(true);
    setShareError(null);
    setShareStatus(null);
    try {
      const { videoDataUrl, thumbnailDataUrl, durationSec } = await renderVisualizerReelWebm();
      const vidId = generateId('vid');
      await setDoc(doc(db, 'classes', classId, 'videos', vidId), {
        id: vidId,
        classId,
        kind: 'tape',
        authorId: uid,
        authorName: profile.displayName.slice(0, 40),
        authorAvatarId: profile.avatarId,
        authorPhotoUrl: profile.photoUrl ?? '',
        authorRole: profile.role,
        title: (trackTitle.trim() || 'Original Studio Beat').slice(0, 96),
        description: `Produced in MEHTAMEDIA Music Studio · ${bpm} BPM · ${SCALES[scale].label}`.slice(0, 580),
        category: 'Music',
        videoUrl: '',
        videoDataUrl,
        thumbnailDataUrl,
        durationSec: Math.max(1, Math.min(60, durationSec)),
        likedBy: [],
        savedBy: [],
        viewCount: 0,
        chapters: '',
        audience: 'everyone',
        createdAt: serverTimestamp(),
      });
      await awardXpAndCoins(18, 8).catch(() => {});
      setShareOpen(null);
      setShareStatus('Published to Tape (Reels)! Open Tape from the nav to watch & listen.');
    } catch (err) {
      setShareError(err instanceof Error ? err.message : 'Could not send track to Tape.');
    } finally {
      setShareBusy(false);
    }
  };

  const handleShareToFeed = async () => {
    if (!profile || !classId || !uid) return;
    stopPlayback();
    setShareBusy(true);
    setShareError(null);
    setShareStatus(null);
    try {
      const { videoDataUrl } = await renderVisualizerReelWebm();
      const postId = generateId('post');
      const now = serverTimestamp();
      await setDoc(doc(db, 'classes', classId, 'posts', postId), {
        id: postId,
        classId,
        category: 'post',
        isAnonymous: false,
        authorId: uid,
        authorName: profile.displayName.slice(0, 40),
        authorAvatarId: profile.avatarId,
        authorPhotoUrl: profile.photoUrl ?? '',
        authorRole: profile.role,
        caption: `🎵 Dropped a new studio beat: "${trackTitle.trim() || 'Untitled Beat'}" (${bpm} BPM · ${SCALES[scale].label})`,
        photoDataUrl: '',
        videoDataUrl,
        bgGradient: '',
        subjectTag: 'Music',
        locationTag: 'Music Studio',
        lostFoundStatus: 'none',
        pollQuestion: '',
        pollOptions: [],
        pollVotes: {},
        likedBy: [],
        commentCount: 0,
        solved: false,
        audience: 'everyone',
        createdAt: now,
        updatedAt: now,
      });
      await awardXpAndCoins(15, 6).catch(() => {});
      setShareOpen(null);
      setShareStatus('Shared directly to Class Feed!');
    } catch (err) {
      setShareError(err instanceof Error ? err.message : 'Could not share to Feed.');
    } finally {
      setShareBusy(false);
    }
  };

  const chatTargets = useMemo(() => {
    const out: Array<{ key: string; kind: 'chat' | 'dm'; id: string; label: string; sub: string }> = [];
    for (const c of chats) {
      if (c.type === 'announcement') continue;
      const label =
        c.type === 'dm'
          ? members.find((m) => c.participantIds.includes(m.uid) && m.uid !== uid)?.displayName ?? c.title
          : c.title;
      out.push({
        key: `chat:${c.id}`,
        kind: 'chat',
        id: c.id,
        label: label || 'Chat',
        sub: c.type === 'dm' ? 'Direct Chat' : c.type === 'group' ? 'Group' : 'Class Chat',
      });
    }
    for (const m of members) {
      if (m.uid === uid) continue;
      const dmKey = getDmKey(uid, m.uid);
      const already = chats.some((c) => c.dmKey === dmKey);
      if (!already) {
        out.push({
          key: `dm:${m.uid}`,
          kind: 'dm',
          id: m.uid,
          label: m.displayName,
          sub: 'Start DM',
        });
      }
    }
    return out;
  }, [chats, members, uid]);

  const handleSendToChat = async () => {
    if (!profile || !classId || !uid || !selectedChatTarget) return;
    stopPlayback();
    setShareBusy(true);
    setShareError(null);
    setShareStatus(null);
    try {
      // Ensure attachment stays well under Firestore 380,000-char base64 limit
      let { blob, dataUrl } = await renderOfflineWav(2);
      if (dataUrl.length > 350_000) {
        const compact = await renderOfflineWav(1);
        blob = compact.blob;
        dataUrl = compact.dataUrl;
      }

      const [kind, targetId] = selectedChatTarget.split(':');
      let chatId = targetId;
      const now = serverTimestamp();

      if (kind === 'dm') {
        const dmKey = getDmKey(uid, targetId);
        chatId = `dm_${dmKey}`;
        const existing = chats.find((c) => c.id === chatId || c.dmKey === dmKey);
        const peer = members.find((m) => m.uid === targetId);
        if (!existing) {
          await setDoc(doc(db, 'classes', classId, 'chats', chatId), {
            id: chatId,
            classId,
            type: 'dm',
            title: peer?.displayName ?? 'Classmate',
            description: '',
            createdBy: uid,
            participantIds: [uid, targetId],
            dmKey,
            lastMessageText: `🎵 ${trackTitle.trim() || 'Studio Beat'}`,
            lastMessageSenderId: uid,
            lastMessageAt: now,
            createdAt: now,
            updatedAt: now,
          });
        } else {
          chatId = existing.id;
        }
      }

      const safeFile = `${(trackTitle.trim() || 'studio_beat').replace(/[^a-z0-9_-]+/gi, '_').slice(0, 60)}.wav`;
      const msgId = generateId('msg');
      const batch = writeBatch(db);
      batch.set(doc(db, 'classes', classId, 'chats', chatId, 'messages', msgId), {
        id: msgId,
        chatId,
        classId,
        senderId: uid,
        senderName: profile.displayName.slice(0, 40),
        senderAvatarId: profile.avatarId,
        senderRole: profile.role,
        text: `🎵 ${trackTitle.trim() || 'Studio Beat'} (${bpm} BPM · ${SCALES[scale].label})`,
        photoDataUrl: '',
        msgKind: 'file',
        attachmentName: safeFile,
        attachmentType: 'audio/wav',
        attachmentSize: Math.min(495_000, blob.size),
        attachmentDataUrl: dataUrl,
        replyToId: '',
        replyToSender: '',
        replyToSnippet: '',
        reactions: {},
        readBy: [uid],
        deleted: false,
        createdAt: now,
        updatedAt: now,
      });
      batch.update(doc(db, 'classes', classId, 'chats', chatId), {
        lastMessageText: `🎵 ${trackTitle.trim() || 'Studio Beat'}`,
        lastMessageSenderId: uid,
        lastMessageAt: now,
        updatedAt: now,
      });
      await batch.commit();
      await awardXpAndCoins(10, 4).catch(() => {});

      const targetLabel = chatTargets.find((t) => t.key === selectedChatTarget)?.label ?? 'chat';
      setShareOpen(null);
      setShareStatus(`Sent "${trackTitle || 'Studio Beat'}" directly to ${targetLabel}!`);
      if (kind === 'dm' && onStartDmWith) {
        // Optional quick jump link shown cleanly in banner rather than jarring redirect
      }
    } catch (err) {
      setShareError(err instanceof Error ? err.message : 'Could not send track to chat.');
    } finally {
      setShareBusy(false);
    }
  };

  const activeScale = SCALES[scale];

  return (
    <div className="space-y-4">
      {/* Studio Transport & Header */}
      <section className="rounded-3xl bg-[#0b1022] border border-amber-400/30 text-white p-5 space-y-4 shadow-lg">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-11 w-11 rounded-2xl bg-gradient-to-br from-amber-400 to-rose-500 text-slate-950 flex items-center justify-center shrink-0">
              <Music2 className="h-6 w-6" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="font-display text-lg font-extrabold tracking-tight">Band Music Studio</h2>
                <span className="rounded-md bg-amber-400/20 border border-amber-300/40 px-2 py-0.5 text-[10px] font-bold text-amber-200">
                  DAW · 6 TRACKS
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                Build beats, layer bass &amp; lead melodies, then publish straight to Tape, Feed, or Chats
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                playTap();
                if (playing) stopPlayback();
                else setPlaying(true);
              }}
              className={`min-h-[42px] px-4 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 transition ${
                playing
                  ? 'bg-rose-500 hover:bg-rose-400 text-white'
                  : 'bg-amber-400 hover:bg-amber-300 text-slate-950'
              }`}
            >
              {playing ? <Square className="h-4 w-4 fill-current" /> : <Play className="h-4 w-4 fill-current" />}
              {playing ? 'Stop' : 'Play Loop'}
            </button>
            <button
              type="button"
              onClick={randomizeGroove}
              title="Randomize pattern"
              className="min-h-[42px] px-3 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Shuffle className="h-3.5 w-3.5" />
              Mix
            </button>
            <button
              type="button"
              onClick={clearPattern}
              title="Clear all tracks"
              className="min-h-[42px] px-3 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-bold inline-flex items-center gap-1.5"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Clear
            </button>
          </div>
        </div>

        {/* Title, BPM, Swing, Scale, Presets */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2 border-t border-white/10">
          <label className="block">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
              Track Title
            </span>
            <input
              type="text"
              maxLength={60}
              value={trackTitle}
              onChange={(e) => setTrackTitle(e.target.value)}
              placeholder="Name your track…"
              className="w-full min-h-[38px] rounded-xl bg-white/10 border border-white/15 px-3 text-xs font-bold text-white outline-none focus:border-amber-400"
            />
          </label>

          <div>
            <div className="flex justify-between text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
              <span>Tempo (BPM)</span>
              <span className="text-amber-300 font-mono tabular-nums">{bpm} BPM</span>
            </div>
            <input
              type="range"
              min={70}
              max={160}
              value={bpm}
              onChange={(e) => setBpm(Number(e.target.value))}
              className="w-full accent-amber-400"
            />
          </div>

          <div>
            <div className="flex justify-between text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
              <span>Groove Swing</span>
              <span className="text-cyan-300 font-mono tabular-nums">{swing}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={35}
              value={swing}
              onChange={(e) => setSwing(Number(e.target.value))}
              className="w-full accent-cyan-400"
            />
          </div>

          <label className="block">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
              Musical Scale
            </span>
            <select
              value={scale}
              onChange={(e) => setScale(e.target.value as ScaleId)}
              className="w-full min-h-[38px] rounded-xl bg-white/10 border border-white/15 px-2.5 text-xs font-bold text-white outline-none"
            >
              {(Object.keys(SCALES) as ScaleId[]).map((sid) => (
                <option key={sid} value={sid} className="bg-slate-900 text-white">
                  {SCALES[sid].label}
                </option>
              ))}
            </select>
          </label>
        </div>

        {/* Presets Row */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mr-1">
            Presets:
          </span>
          {STUDIO_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => applyPreset(p)}
              className="rounded-lg bg-white/10 hover:bg-amber-400 hover:text-slate-950 border border-white/15 px-2.5 py-1 text-[11px] font-bold transition-colors"
            >
              {p.label}
            </button>
          ))}
        </div>
      </section>

      {/* Active Note Palette & Live Audition Pads */}
      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1">
              <Sliders className="h-3.5 w-3.5" /> Synth Note Brush:
            </span>
            {activeScale.names.map((nName, idx) => (
              <button
                key={nName}
                type="button"
                onClick={() => {
                  setSelectedSynthPitch(idx);
                  auditionPad('lead', idx);
                }}
                className={`min-h-[34px] px-3 rounded-xl text-xs font-extrabold border transition ${
                  selectedSynthPitch === idx
                    ? 'bg-indigo-600 text-white border-indigo-500 shadow-xs'
                    : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:border-indigo-400'
                }`}
              >
                {nName}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-[10px] font-bold uppercase text-slate-400">Drum Pads:</span>
            {(['kick', 'snare', 'hihat', 'clap'] as DrumId[]).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => auditionPad(d)}
                className="min-h-[32px] px-2.5 rounded-lg bg-slate-900 dark:bg-slate-800 text-white text-[11px] font-bold hover:bg-amber-400 hover:text-slate-950 transition capitalize"
              >
                {d}
              </button>
            ))}
          </div>
        </div>

        {/* 6-Track 16-Step Sequencer Grid */}
        <div className="overflow-x-auto pb-1">
          <div className="min-w-[680px] space-y-2">
            {/* Step Beat Numbers */}
            <div className="grid grid-cols-[175px_repeat(16,minmax(0,1fr))] gap-1 items-center">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-1">
                Track · M / S / Vol
              </span>
              {Array.from({ length: STEPS }).map((_, sIdx) => (
                <div
                  key={sIdx}
                  className={`text-center text-[10px] font-mono font-bold rounded py-0.5 tabular-nums ${
                    currentStep === sIdx
                      ? 'bg-amber-400 text-slate-950'
                      : sIdx % 4 === 0
                        ? 'text-slate-700 dark:text-slate-200'
                        : 'text-slate-400'
                  }`}
                >
                  {sIdx + 1}
                </div>
              ))}
            </div>

            {TRACK_META.map((meta) => {
              const isDrum = meta.id === 'kick' || meta.id === 'snare' || meta.id === 'hihat' || meta.id === 'clap';
              const isMute = muted[meta.id];
              const isSolo = soloTrack === meta.id;

              return (
                <div
                  key={meta.id}
                  className={`grid grid-cols-[175px_repeat(16,minmax(0,1fr))] gap-1 items-center rounded-2xl px-1.5 py-1.5 border ${
                    isMute
                      ? 'bg-slate-50/60 dark:bg-slate-950/40 border-slate-200/50 dark:border-slate-800/60 opacity-60'
                      : 'bg-slate-50 dark:bg-slate-950 border-slate-200/80 dark:border-slate-800'
                  }`}
                >
                  {/* Track Header + Mute / Solo / Vol */}
                  <div className="flex items-center justify-between gap-1.5 pr-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className={`h-2.5 w-2.5 rounded-full shrink-0 ${meta.color}`} />
                      <span className="text-[11px] font-bold truncate">{meta.label}</span>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => setMuted((m) => ({ ...m, [meta.id]: !m[meta.id] }))}
                        aria-label={`Mute ${meta.label}`}
                        className={`h-6 w-6 rounded-md text-[10px] font-extrabold flex items-center justify-center ${
                          isMute ? 'bg-rose-500 text-white' : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {isMute ? <VolumeX className="h-3 w-3" /> : <Volume2 className="h-3 w-3" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => setSoloTrack((s) => (s === meta.id ? null : meta.id))}
                        aria-label={`Solo ${meta.label}`}
                        className={`h-6 w-6 rounded-md text-[10px] font-extrabold flex items-center justify-center ${
                          isSolo ? 'bg-amber-400 text-slate-950' : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        S
                      </button>
                      <input
                        type="range"
                        min={0.1}
                        max={1}
                        step={0.05}
                        value={volumes[meta.id]}
                        onChange={(e) => setVolumes((v) => ({ ...v, [meta.id]: Number(e.target.value) }))}
                        aria-label={`${meta.label} volume`}
                        className="w-10 accent-indigo-500"
                      />
                    </div>
                  </div>

                  {/* 16 Steps */}
                  {Array.from({ length: STEPS }).map((_, sIdx) => {
                    const isQuarterStart = sIdx % 4 === 0;
                    const isPlayhead = currentStep === sIdx;

                    if (isDrum) {
                      const active = drums[meta.id as DrumId][sIdx];
                      return (
                        <button
                          key={sIdx}
                          type="button"
                          onClick={() => toggleDrumStep(meta.id as DrumId, sIdx)}
                          className={`h-9 rounded-lg border transition-all ${
                            active
                              ? `${meta.color} border-transparent shadow-xs`
                              : isQuarterStart
                                ? 'bg-slate-200/80 dark:bg-slate-800 border-slate-300 dark:border-slate-700 hover:border-amber-400'
                                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-amber-400'
                          } ${isPlayhead ? 'ring-2 ring-amber-400 scale-[1.05]' : ''}`}
                          aria-label={`${meta.label} step ${sIdx + 1}`}
                        />
                      );
                    }

                    const noteArr = meta.id === 'bass' ? bass : lead;
                    const noteIdx = noteArr[sIdx];
                    const noteLabel = noteIdx !== null ? activeScale.names[noteIdx]?.replace(/\d/, '') : '';
                    return (
                      <button
                        key={sIdx}
                        type="button"
                        onClick={() => toggleSynthStep(meta.id as 'bass' | 'lead', sIdx)}
                        className={`h-9 rounded-lg border text-[10px] font-extrabold transition-all flex items-center justify-center ${
                          noteIdx !== null
                            ? `${meta.color} text-slate-950 border-transparent shadow-xs`
                            : isQuarterStart
                              ? 'bg-slate-200/80 dark:bg-slate-800 border-slate-300 dark:border-slate-700 hover:border-indigo-400'
                              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-indigo-400'
                        } ${isPlayhead ? 'ring-2 ring-amber-400 scale-[1.05]' : ''}`}
                        aria-label={`${meta.label} step ${sIdx + 1}`}
                      >
                        {noteLabel}
                      </button>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Direct Publish / Share Dock */}
      <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-base font-extrabold">Publish &amp; Direct Send</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Send your beat straight to Tape (Reels), Class Feed, any Chat/DM, or download WAV
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <button
            type="button"
            disabled={shareBusy}
            onClick={() => {
              playTap();
              setShareOpen(shareOpen === 'tape' ? null : 'tape');
              setShareError(null);
            }}
            className="min-h-[46px] rounded-2xl bg-gradient-to-r from-rose-500 to-amber-500 hover:brightness-105 text-white text-xs font-extrabold px-3 inline-flex items-center justify-center gap-1.5 shadow-sm disabled:opacity-50"
          >
            <Film className="h-4 w-4" />
            Send to Tape (Reels)
          </button>

          <button
            type="button"
            disabled={shareBusy}
            onClick={() => {
              playTap();
              setShareOpen(shareOpen === 'feed' ? null : 'feed');
              setShareError(null);
            }}
            className="min-h-[46px] rounded-2xl bg-gradient-to-r from-indigo-600 to-blue-600 hover:brightness-105 text-white text-xs font-extrabold px-3 inline-flex items-center justify-center gap-1.5 shadow-sm disabled:opacity-50"
          >
            <Flame className="h-4 w-4" />
            Post to Feed
          </button>

          <button
            type="button"
            disabled={shareBusy}
            onClick={() => {
              playTap();
              setShareOpen(shareOpen === 'chat' ? null : 'chat');
              setShareError(null);
              if (!selectedChatTarget && chatTargets.length > 0) {
                setSelectedChatTarget(chatTargets[0].key);
              }
            }}
            className="min-h-[46px] rounded-2xl bg-gradient-to-r from-teal-600 to-emerald-600 hover:brightness-105 text-white text-xs font-extrabold px-3 inline-flex items-center justify-center gap-1.5 shadow-sm disabled:opacity-50"
          >
            <MessageCircle className="h-4 w-4" />
            Send to Chat
          </button>

          <button
            type="button"
            disabled={shareBusy}
            onClick={handleDownloadWav}
            className="min-h-[46px] rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-900 dark:text-white text-xs font-extrabold px-3 inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
          >
            <Download className="h-4 w-4" />
            Save WAV
          </button>
        </div>

        {/* Confirm / Pick Target Panels */}
        {shareOpen === 'tape' && (
          <div className="rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/70 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs">
              <p className="font-bold text-rose-900 dark:text-rose-200">
                Render &amp; publish "{trackTitle || 'Original Beat'}" as a vertical visualizer Reel on Tape?
              </p>
              <p className="text-rose-700/80 dark:text-rose-300/80 mt-0.5">
                Renders a real animated audio+video clip in ~4 seconds (+18 XP, +8 Coins).
              </p>
            </div>
            <button
              type="button"
              disabled={shareBusy}
              onClick={handleShareToTape}
              className="min-h-[40px] px-4 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-extrabold inline-flex items-center gap-1.5 disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" />
              {shareBusy ? 'Rendering Reel…' : 'Publish to Tape'}
            </button>
          </div>
        )}

        {shareOpen === 'feed' && (
          <div className="rounded-2xl bg-indigo-50 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800/70 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs">
              <p className="font-bold text-indigo-900 dark:text-indigo-200">
                Post "{trackTitle || 'Original Beat'}" directly to the Class Feed?
              </p>
              <p className="text-indigo-700/80 dark:text-indigo-300/80 mt-0.5">
                Classmates can play, like, and comment right from Feed (+15 XP, +6 Coins).
              </p>
            </div>
            <button
              type="button"
              disabled={shareBusy}
              onClick={handleShareToFeed}
              className="min-h-[40px] px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-extrabold inline-flex items-center gap-1.5 disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" />
              {shareBusy ? 'Posting Beat…' : 'Post to Feed'}
            </button>
          </div>
        )}

        {shareOpen === 'chat' && (
          <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/70 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-bold text-emerald-900 dark:text-emerald-200 flex items-center gap-1.5">
                <Layers className="h-3.5 w-3.5" />
                Pick a Class Chat, Group, or Classmate DM to send your playable WAV track:
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <select
                value={selectedChatTarget}
                onChange={(e) => setSelectedChatTarget(e.target.value)}
                className="flex-1 min-h-[42px] rounded-xl bg-white dark:bg-slate-900 border border-emerald-300 dark:border-emerald-800 px-3 text-xs font-bold"
              >
                {chatTargets.length === 0 ? (
                  <option value="">No chats available yet</option>
                ) : (
                  chatTargets.map((t) => (
                    <option key={t.key} value={t.key}>
                      {t.label} ({t.sub})
                    </option>
                  ))
                )}
              </select>
              <button
                type="button"
                disabled={shareBusy || !selectedChatTarget}
                onClick={handleSendToChat}
                className="min-h-[42px] px-5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" />
                {shareBusy ? 'Sending Track…' : 'Send Audio'}
              </button>
            </div>
          </div>
        )}

        {shareStatus && (
          <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 px-4 py-2.5 text-xs font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{shareStatus}</span>
          </div>
        )}

        {shareError && (
          <div className="rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 px-4 py-2.5 text-xs font-bold text-rose-700 dark:text-rose-300">
            {shareError}
          </div>
        )}
      </section>
    </div>
  );
}
