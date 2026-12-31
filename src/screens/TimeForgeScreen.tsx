import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Clock,
  Headphones,
  Hourglass,
  Lock,
  Play,
  Sparkles,
  Square,
  Trash2,
  Unlock,
  Volume2,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import {
  CAPSULE_MOODS,
  createTimeCapsule,
  deleteTimeCapsule,
  formatCountdown,
  loadCapsules,
  openTimeCapsule,
  type CapsuleMood,
  type TimeCapsule,
} from '../lib/timeForge';
import {
  DECOY_STUDY_NOTES,
  isGhostModeEnabled,
  verifyGhostPin,
} from '../lib/ghostVault';
import { playTap, playVaultLock, playVaultUnlock, playWrong } from '../lib/sounds';

interface AmbientNodes {
  ctx: AudioContext;
  master: GainNode;
  rain: GainNode;
  wind: GainNode;
  pad: GainNode;
  brown: GainNode;
}

const PRESET_OFFSETS: Array<{ label: string; ms: number }> = [
  { label: '2 Min (Try it!)', ms: 2 * 60 * 1000 },
  { label: 'Tomorrow', ms: 24 * 60 * 60 * 1000 },
  { label: '1 Week', ms: 7 * 24 * 60 * 60 * 1000 },
  { label: '1 Month', ms: 30 * 24 * 60 * 60 * 1000 },
  { label: '6 Months', ms: 180 * 24 * 60 * 60 * 1000 },
  { label: '1 Year', ms: 365 * 24 * 60 * 60 * 1000 },
];

const QUICK_IDEAS: Array<{ label: string; title: string; text: string; mood: CapsuleMood }> = [
  {
    label: 'Exam Goal',
    title: 'After Exams',
    text: 'I worked hard for this exam. Hope I stayed calm, slept well, and feel proud of my effort.',
    mood: 'focused',
  },
  {
    label: 'Future Win',
    title: 'One Thing to Celebrate',
    text: 'Hey future me, remember to celebrate the small progress you made this week.',
    mood: 'proud',
  },
  {
    label: 'Note to Self',
    title: 'A Quick Reminder',
    text: 'Slow down, drink some water, and trust that things usually turn out better than worry predicts.',
    mood: 'hopeful',
  },
];

const SOUND_PRESETS: Array<{ label: string; rain: number; wind: number; pad: number; brown: number }> = [
  { label: 'Rainy Day', rain: 65, wind: 20, pad: 15, brown: 10 },
  { label: 'Calm Forest', rain: 10, wind: 60, pad: 35, brown: 0 },
  { label: 'Deep Study', rain: 20, wind: 0, pad: 25, brown: 55 },
  { label: 'Soft Mix', rain: 35, wind: 25, pad: 40, brown: 20 },
];

export function TimeForgeScreen() {
  const { profile } = useAuth();
  const uid = profile?.uid ?? 'guest';

  const [tab, setTab] = useState<'vault' | 'soundscape'>('vault');
  const [lockState, setLockState] = useState<'locked' | 'real' | 'cover'>(() =>
    isGhostModeEnabled(uid) ? 'locked' : 'real'
  );
  const [pinEntry, setPinEntry] = useState('');
  const [pinError, setPinError] = useState('');
  const [capsules, setCapsules] = useState<TimeCapsule[]>(() => loadCapsules(uid));
  const [nowMs, setNowMs] = useState(() => Date.now());

  // Composer
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [mood, setMood] = useState<CapsuleMood>('hopeful');
  const [offsetIdx, setOffsetIdx] = useState(0);
  const [sealing, setSealing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [justSealedId, setJustSealedId] = useState<string | null>(null);

  // Unlock reveal modal
  const [opened, setOpened] = useState<{ capsule: TimeCapsule; body: string } | null>(null);

  // Focus Sounds state (pure browser audio — works offline)
  const audioRef = useRef<AmbientNodes | null>(null);
  const [mixerOn, setMixerOn] = useState(false);
  const [rainVol, setRainVol] = useState(40);
  const [windVol, setWindVol] = useState(25);
  const [padVol, setPadVol] = useState(35);
  const [brownVol, setBrownVol] = useState(20);
  const [focusSec, setFocusSec] = useState(25 * 60);
  const [timerRunning, setTimerRunning] = useState(false);

  useEffect(() => {
    setCapsules(loadCapsules(uid));
    setLockState(isGhostModeEnabled(uid) ? 'locked' : 'real');
  }, [uid]);

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setFocusSec((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          playVaultUnlock();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.ctx.close().catch(() => {});
        audioRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    const n = audioRef.current;
    if (!n) return;
    const t = n.ctx.currentTime;
    n.rain.gain.setTargetAtTime((rainVol / 100) * 0.25, t, 0.15);
    n.wind.gain.setTargetAtTime((windVol / 100) * 0.2, t, 0.15);
    n.pad.gain.setTargetAtTime((padVol / 100) * 0.14, t, 0.2);
    n.brown.gain.setTargetAtTime((brownVol / 100) * 0.3, t, 0.15);
  }, [rainVol, windVol, padVol, brownVol]);

  const startOrToggleSound = (forceStart = false) => {
    if (mixerOn && !forceStart) {
      playTap();
      if (audioRef.current) {
        audioRef.current.ctx.close().catch(() => {});
        audioRef.current = null;
      }
      setMixerOn(false);
      return;
    }
    if (mixerOn && forceStart) return;

    playTap();
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;

    const ctx = new Ctx();
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.85, ctx.currentTime);
    master.connect(ctx.destination);

    const bufLen = ctx.sampleRate * 2;
    const whiteBuf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
    const white = whiteBuf.getChannelData(0);
    const brownBuf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
    const brown = brownBuf.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufLen; i++) {
      const w = Math.random() * 2 - 1;
      white[i] = w;
      brown[i] = (lastOut + 0.02 * w) / 1.02;
      lastOut = brown[i];
      brown[i] *= 3.2;
    }

    const rainSrc = ctx.createBufferSource();
    rainSrc.buffer = whiteBuf;
    rainSrc.loop = true;
    const rainFilter = ctx.createBiquadFilter();
    rainFilter.type = 'bandpass';
    rainFilter.frequency.value = 1800;
    rainFilter.Q.value = 0.6;
    const rainGain = ctx.createGain();
    rainGain.gain.value = (rainVol / 100) * 0.25;
    rainSrc.connect(rainFilter).connect(rainGain).connect(master);
    rainSrc.start();

    const windSrc = ctx.createBufferSource();
    windSrc.buffer = whiteBuf;
    windSrc.loop = true;
    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'lowpass';
    windFilter.frequency.value = 340;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.14;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 180;
    lfo.connect(lfoGain).connect(windFilter.frequency);
    lfo.start();
    const windGain = ctx.createGain();
    windGain.gain.value = (windVol / 100) * 0.2;
    windSrc.connect(windFilter).connect(windGain).connect(master);
    windSrc.start();

    const brownSrc = ctx.createBufferSource();
    brownSrc.buffer = brownBuf;
    brownSrc.loop = true;
    const brownGain = ctx.createGain();
    brownGain.gain.value = (brownVol / 100) * 0.3;
    brownSrc.connect(brownGain).connect(master);
    brownSrc.start();

    const padGain = ctx.createGain();
    padGain.gain.value = (padVol / 100) * 0.14;
    const padFilter = ctx.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.value = 520;
    [130.81, 196.0, 293.66].forEach((freq) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      osc.connect(padFilter);
      osc.start();
    });
    padFilter.connect(padGain).connect(master);

    audioRef.current = { ctx, master, rain: rainGain, wind: windGain, pad: padGain, brown: brownGain };
    setMixerOn(true);
  };

  const handleSeal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) {
      setError('Please write a short note first.');
      return;
    }
    setSealing(true);
    setError(null);
    try {
      const unlockAtMs = Date.now() + PRESET_OFFSETS[offsetIdx].ms;
      const cap = await createTimeCapsule(uid, title, message.trim(), mood, unlockAtMs);
      setCapsules(loadCapsules(uid));
      setTitle('');
      setMessage('');
      setJustSealedId(cap.id);
      playVaultLock();
      window.setTimeout(() => setJustSealedId(null), 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save letter.');
    } finally {
      setSealing(false);
    }
  };

  const handleOpen = async (cap: TimeCapsule) => {
    setError(null);
    try {
      const body = await openTimeCapsule(uid, cap);
      setCapsules(loadCapsules(uid));
      setOpened({ capsule: cap, body });
      playVaultUnlock();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not open this letter.');
    }
  };

  const readyCount = capsules.filter((c) => nowMs >= c.unlockAtMs && !c.openedAtMs).length;

  const handlePinUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setPinError('');
    const result = await verifyGhostPin(uid, pinEntry);
    if (result === 'real') {
      playVaultUnlock();
      setLockState('real');
      setPinEntry('');
    } else if (result === 'decoy') {
      playTap();
      setLockState('cover');
      setPinEntry('');
    } else {
      playWrong();
      setPinError('Wrong PIN. Try again.');
    }
  };

  if (lockState === 'locked') {
    return (
      <div className="max-w-md mx-auto py-10">
        <form
          onSubmit={handlePinUnlock}
          className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-7 space-y-4 shadow-xl text-center"
        >
          <div className="h-14 w-14 rounded-2xl bg-indigo-50 dark:bg-indigo-950/70 text-indigo-600 dark:text-teal-300 flex items-center justify-center mx-auto">
            <Lock className="h-7 w-7" />
          </div>
          <div>
            <h1 className="font-display text-xl font-extrabold">Enter Your Secret PIN</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              This page is locked for privacy. Type your PIN to open your Time Capsules.
            </p>
          </div>
          <input
            type="password"
            inputMode="numeric"
            value={pinEntry}
            onChange={(e) => setPinEntry(e.target.value)}
            placeholder="••••"
            autoFocus
            className="w-full min-h-[48px] rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 px-4 text-center text-xl font-mono tracking-widest"
          />
          {pinError && <p className="text-xs font-semibold text-rose-500">{pinError}</p>}
          <button
            type="submit"
            className="w-full min-h-[46px] rounded-xl madss-gradient text-sm font-extrabold text-white"
          >
            Unlock
          </button>
          <p className="text-[11px] text-slate-400">
            Change or turn off this PIN anytime inside Settings.
          </p>
        </form>
      </div>
    );
  }

  if (lockState === 'cover') {
    return (
      <div className="max-w-3xl mx-auto space-y-4 pb-10">
        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 flex items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-xl font-extrabold">Study Notes</h1>
            <p className="text-xs text-slate-500">Quick formulas saved on this device</p>
          </div>
          <button
            type="button"
            onClick={() => {
              playVaultLock();
              setLockState('locked');
            }}
            className="min-h-[36px] px-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold inline-flex items-center gap-1"
          >
            <Lock className="h-3.5 w-3.5" /> Lock
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {DECOY_STUDY_NOTES.map((n) => (
            <div key={n.title} className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 space-y-1.5">
              <h2 className="font-display text-sm font-bold">{n.title}</h2>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{n.body}</p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-5 pb-10">
      {/* Simple, Friendly Header */}
      <div className="rounded-3xl bg-gradient-to-br from-slate-950 via-indigo-950 to-teal-900 text-white p-6 shadow-xl">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5 max-w-xl">
            <h1 className="font-display text-2xl sm:text-3xl font-black tracking-tight flex items-center gap-2">
              <Sparkles className="h-6 w-6 text-teal-300 shrink-0" />
              Time Capsules &amp; Focus Sounds
            </h1>
            <p className="text-xs sm:text-sm text-indigo-100/85 leading-relaxed">
              Write notes for your future self that unlock later, or play calm background sounds while you study.
            </p>
          </div>
          {isGhostModeEnabled(uid) && (
            <button
              type="button"
              onClick={() => {
                playVaultLock();
                setLockState('locked');
              }}
              className="min-h-[36px] px-3.5 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-bold text-white inline-flex items-center gap-1.5"
            >
              <Lock className="h-3.5 w-3.5" /> Lock Page
            </button>
          )}
        </div>

        <div className="mt-5 inline-flex p-1 rounded-2xl bg-black/30 border border-white/10">
          <button
            type="button"
            onClick={() => {
              playTap();
              setTab('vault');
            }}
            className={`min-h-[36px] px-4 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition ${
              tab === 'vault' ? 'bg-white text-slate-900 shadow-sm' : 'text-white/80 hover:text-white'
            }`}
          >
            <Hourglass className="h-3.5 w-3.5" />
            Future Letters
            {readyCount > 0 && (
              <span className="ml-1 px-1.5 py-0.5 rounded-full bg-emerald-500 text-white text-[10px]">
                {readyCount}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => {
              playTap();
              setTab('soundscape');
            }}
            className={`min-h-[36px] px-4 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition ${
              tab === 'soundscape' ? 'bg-white text-slate-900 shadow-sm' : 'text-white/80 hover:text-white'
            }`}
          >
            <Headphones className="h-3.5 w-3.5" />
            Focus Sounds
          </button>
        </div>
      </div>

      {tab === 'vault' ? (
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
          {/* Simple 3-Step Composer */}
          <form
            onSubmit={handleSeal}
            className="lg:col-span-2 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 space-y-4 h-fit"
          >
            <div>
              <h2 className="font-display text-base font-extrabold">Write a Future Letter</h2>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Saved privately on your device until the date you pick.
              </p>
            </div>

            {/* Quick Idea Starters */}
            <div className="flex flex-wrap gap-1.5">
              {QUICK_IDEAS.map((idea) => (
                <button
                  key={idea.label}
                  type="button"
                  onClick={() => {
                    playTap();
                    setTitle(idea.title);
                    setMessage(idea.text);
                    setMood(idea.mood);
                  }}
                  className="px-2.5 py-1 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-teal-300 text-[11px] font-bold hover:brightness-95"
                >
                  + {idea.label}
                </button>
              ))}
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-500">1. Short title (optional)</label>
              <input
                type="text"
                maxLength={72}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., After Final Exams"
                className="w-full min-h-[40px] rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 px-3 text-xs"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-500">2. Your note</label>
              <textarea
                rows={4}
                maxLength={2000}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Dear future me..."
                className="w-full rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 p-3 text-xs leading-relaxed"
              />
            </div>

            <div className="space-y-1.5">
              <p className="text-[11px] font-bold text-slate-500">3. When should it open?</p>
              <div className="grid grid-cols-3 gap-1.5">
                {PRESET_OFFSETS.map((p, idx) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => {
                      playTap();
                      setOffsetIdx(idx);
                    }}
                    className={`py-2 px-1 rounded-xl text-[11px] font-bold border transition ${
                      offsetIdx === idx
                        ? 'bg-teal-600 text-white border-teal-600'
                        : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <p className="text-[11px] font-bold text-slate-500">Mood tag</p>
              <div className="flex flex-wrap gap-1.5">
                {CAPSULE_MOODS.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMood(m.id)}
                    className={`px-2.5 py-1 rounded-xl text-[11px] font-bold border transition ${
                      mood === m.id
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    {m.emoji} {m.label}
                  </button>
                ))}
              </div>
            </div>

            {error && <p className="text-xs font-semibold text-rose-600 dark:text-rose-400">{error}</p>}

            <button
              type="submit"
              disabled={sealing}
              className="w-full min-h-[44px] rounded-2xl madss-gradient text-white text-xs font-extrabold inline-flex items-center justify-center gap-2 shadow-sm disabled:opacity-60"
            >
              <Lock className="h-4 w-4" />
              {sealing ? 'Locking...' : 'Lock Letter'}
            </button>
          </form>

          {/* Saved Letters List */}
          <div className="lg:col-span-3 space-y-3">
            <h2 className="font-display text-base font-extrabold flex items-center justify-between">
              <span>Your Locked Letters ({capsules.length})</span>
              <span className="text-[11px] font-semibold text-slate-500">Private to this device</span>
            </h2>

            {capsules.length === 0 ? (
              <div className="rounded-3xl bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 p-10 text-center space-y-2">
                <Hourglass className="h-8 w-8 mx-auto text-indigo-400" />
                <p className="text-sm font-bold">No letters yet</p>
                <p className="text-xs text-slate-500">
                  Pick a quick idea on the left and tap <strong>2 Min (Try it!)</strong> to test your first Future Letter.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {capsules.map((cap) => {
                  const moodDef = CAPSULE_MOODS.find((m) => m.id === cap.mood) ?? CAPSULE_MOODS[0];
                  const remaining = cap.unlockAtMs - nowMs;
                  const unlocked = remaining <= 0;
                  const totalSpan = Math.max(1, cap.unlockAtMs - cap.createdAtMs);
                  const pct = Math.min(100, Math.max(4, Math.round(((nowMs - cap.createdAtMs) / totalSpan) * 100)));

                  return (
                    <motion.div
                      key={cap.id}
                      layout
                      initial={{ opacity: 0, y: 8 }}
                      animate={{
                        opacity: 1,
                        y: 0,
                        scale: justSealedId === cap.id ? [1, 1.03, 1] : 1,
                      }}
                      className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 flex flex-col justify-between gap-3"
                    >
                      <div className="space-y-1.5">
                        <span
                          className={`inline-block rounded-full bg-gradient-to-r ${moodDef.color} px-2 py-0.5 text-[10px] font-bold text-white`}
                        >
                          {moodDef.emoji} {moodDef.label}
                        </span>
                        <h3 className="text-sm font-extrabold truncate">{cap.title}</h3>
                        <p className="text-[11px] text-slate-500">
                          {unlocked ? 'Ready to read!' : `Opens ${new Date(cap.unlockAtMs).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}`}
                        </p>
                        {/* Simple Progress Bar */}
                        <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden mt-1">
                          <div
                            className={`h-full rounded-full transition-all ${unlocked ? 'bg-emerald-500' : 'bg-indigo-500'}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                        <span className={`text-[11px] font-bold inline-flex items-center gap-1 ${unlocked ? 'text-emerald-600 dark:text-emerald-400' : 'text-indigo-600 dark:text-indigo-300'}`}>
                          {unlocked ? <Unlock className="h-3.5 w-3.5" /> : <Clock className="h-3.5 w-3.5" />}
                          {unlocked ? 'Ready!' : formatCountdown(remaining)}
                        </span>
                        <div className="flex items-center gap-1.5">
                          {unlocked && (
                            <button
                              type="button"
                              onClick={() => handleOpen(cap)}
                              className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-extrabold"
                            >
                              {cap.openedAtMs ? 'Read Again' : 'Open Letter'}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              playTap();
                              setCapsules(deleteTimeCapsule(uid, cap.id));
                            }}
                            className="h-7 w-7 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-400 hover:text-rose-500 flex items-center justify-center"
                            aria-label="Delete letter"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Simple Focus Sounds & Study Timer */
        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-lg font-extrabold flex items-center gap-2">
                <Volume2 className="h-5 w-5 text-teal-500" />
                Calm Focus Sounds
              </h2>
              <p className="text-xs text-slate-500">
                Pick a mood preset or adjust the sliders. Works offline with zero ads.
              </p>
            </div>
            <button
              type="button"
              onClick={() => startOrToggleSound(false)}
              className={`min-h-[42px] px-5 rounded-2xl text-xs font-extrabold inline-flex items-center gap-2 shadow-sm transition ${
                mixerOn
                  ? 'bg-rose-600 hover:bg-rose-500 text-white'
                  : 'madss-gradient text-white'
              }`}
            >
              {mixerOn ? <Square className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              {mixerOn ? 'Stop Sounds' : 'Play Sounds'}
            </button>
          </div>

          {/* One-Tap Mood Presets */}
          <div className="flex flex-wrap gap-2">
            {SOUND_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => {
                  setRainVol(preset.rain);
                  setWindVol(preset.wind);
                  setPadVol(preset.pad);
                  setBrownVol(preset.brown);
                  startOrToggleSound(true);
                }}
                className="px-3.5 py-2 rounded-xl bg-teal-50 dark:bg-teal-950/50 border border-teal-200/80 dark:border-teal-800 text-xs font-bold text-teal-700 dark:text-teal-300 hover:brightness-95"
              >
                {preset.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {[
              { label: 'Rain', value: rainVol, set: setRainVol },
              { label: 'Wind', value: windVol, set: setWindVol },
              { label: 'Soft Music', value: padVol, set: setPadVol },
              { label: 'White Noise', value: brownVol, set: setBrownVol },
            ].map((ch) => (
              <div
                key={ch.label}
                className="rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800 p-4 space-y-2"
              >
                <div className="flex items-center justify-between text-xs font-bold">
                  <span>{ch.label}</span>
                  <span className="tabular-nums text-teal-600 dark:text-teal-400">{ch.value}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={ch.value}
                  onChange={(e) => ch.set(Number(e.target.value))}
                  className="w-full accent-teal-500"
                />
              </div>
            ))}
          </div>

          {/* Simple Study Timer */}
          <div className="rounded-2xl bg-gradient-to-r from-indigo-50 to-teal-50 dark:from-indigo-950/40 dark:to-teal-950/40 border border-indigo-200/60 dark:border-indigo-800/50 p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-indigo-600 dark:text-teal-300">
                Study Timer
              </p>
              <p className="font-display text-3xl font-black tabular-nums mt-0.5">
                {String(Math.floor(focusSec / 60)).padStart(2, '0')}:
                {String(focusSec % 60).padStart(2, '0')}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {[15, 25, 45].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => {
                    setTimerRunning(false);
                    setFocusSec(m * 60);
                    playTap();
                  }}
                  className="px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold"
                >
                  {m}m
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  playTap();
                  setTimerRunning((r) => !r);
                }}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-extrabold"
              >
                {timerRunning ? 'Pause' : 'Start Timer'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Unlocked Letter Modal */}
      <AnimatePresence>
        {opened && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4"
            role="dialog"
            aria-modal="true"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 18 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.92 }}
              transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
              className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border border-emerald-400/50 shadow-2xl p-6 space-y-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 dark:bg-emerald-950/70 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                    <Unlock className="h-3 w-3" /> Letter Unlocked
                  </span>
                  <h3 className="mt-2 font-display text-xl font-black">{opened.capsule.title}</h3>
                  <p className="text-[11px] text-slate-500">
                    Written on {new Date(opened.capsule.createdAtMs).toLocaleDateString()}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setOpened(null)}
                  className="h-8 w-8 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-4 text-sm leading-relaxed whitespace-pre-wrap">
                {opened.body}
              </div>
              <button
                type="button"
                onClick={() => setOpened(null)}
                className="w-full min-h-[42px] rounded-2xl madss-gradient text-white text-xs font-extrabold"
              >
                Close
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
