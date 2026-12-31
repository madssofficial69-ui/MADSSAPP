import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  BookOpen,
  Check,
  GraduationCap,
  Headphones,
  Pause,
  Pin,
  Play,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { RealWorldCoachPanel } from '../components/RealWorldCoachPanel';
import { playCoin, playCorrect, playSwitch, playTap, playVictory } from '../lib/sounds';

type StudioTab = 'coach' | 'focus' | 'sheets';
type SoundscapeId = 'rain' | 'pad' | 'ocean' | 'wind';

interface CheatCard {
  id: string;
  title: string;
  category: string;
  notes: string;
  pinned?: boolean;
}

const CHEAT_STORAGE_KEY = 'madss_cheat_cards';

const STARTER_CARDS: CheatCard[] = [
  {
    id: 'starter-sports',
    title: 'Cricket & Football Must-Knows',
    category: 'Sports',
    pinned: true,
    notes:
      'Cricket: 6 legal balls/over · No-ball gives +1 & Free Hit · LBW only if pitching in line / outside off & hitting stumps.\nFootball: Inside-box foul = Penalty Kick · Offside checked at moment teammate kicks.',
  },
  {
    id: 'starter-math',
    title: 'Fast Geometry & Algebra',
    category: 'Math',
    notes:
      'Pythagoras: a² + b² = c²\nCircle Area: πr² · Circumference: 2πr\nQuadratic Roots: (-b ± √(b² - 4ac)) / 2a',
  },
  {
    id: 'starter-focus',
    title: '2-Minute Exam Reset Routine',
    category: 'Study',
    notes:
      '1. Read every question twice and underline numbers.\n2. Solve easy 1-mark questions first for momentum.\n3. Check units, signs (+/-), and last line answers.',
  },
];

const SOUNDSCAPES: Array<{ id: SoundscapeId; label: string; desc: string; emoji: string }> = [
  { id: 'rain', label: 'Soft Rain', desc: 'Gentle filtered rain patter', emoji: '🌧️' },
  { id: 'pad', label: 'Warm Focus Pad', desc: 'Calm ambient chord drone', emoji: '🎹' },
  { id: 'ocean', label: 'Ocean Waves', desc: 'Slow rolling coastal surf', emoji: '🌊' },
  { id: 'wind', label: 'Forest Wind', desc: 'Soft airy pine breeze', emoji: '🍃' },
];

function loadCheatCards(): CheatCard[] {
  try {
    const raw = window.localStorage.getItem(CHEAT_STORAGE_KEY);
    if (!raw) return STARTER_CARDS;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : STARTER_CARDS;
  } catch {
    return STARTER_CARDS;
  }
}

export function FutureLabScreen() {
  const { awardXpAndCoins } = useAuth();
  const [tab, setTab] = useState<StudioTab>('coach');

  // ---- Focus Sprint Timer ----
  const [sprintMinutes, setSprintMinutes] = useState<10 | 25 | 45>(25);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [completedMsg, setCompletedMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          setRunning(false);
          playVictory();
          void awardXpAndCoins(15, 10).catch(() => {});
          setCompletedMsg('Focus sprint complete! +15 XP & +10 Coins earned.');
          return sprintMinutes * 60;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, sprintMinutes, awardXpAndCoins]);

  const selectSprintDuration = (mins: 10 | 25 | 45) => {
    playTap();
    setRunning(false);
    setSprintMinutes(mins);
    setSecondsLeft(mins * 60);
    setCompletedMsg(null);
  };

  // ---- Ambient Soundscape WebAudio Engine ----
  const [activeSound, setActiveSound] = useState<SoundscapeId | null>(null);
  const [volume, setVolume] = useState(0.35);
  const audioRef = useRef<{
    ctx: AudioContext;
    gain: GainNode;
    stopAll: () => void;
  } | null>(null);

  const stopAmbient = () => {
    if (audioRef.current) {
      try {
        audioRef.current.stopAll();
        void audioRef.current.ctx.close();
      } catch {
        // ignore close errors
      }
      audioRef.current = null;
    }
    setActiveSound(null);
  };

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.gain.gain.setTargetAtTime(volume * 0.35, audioRef.current.ctx.currentTime, 0.08);
    }
  }, [volume]);

  useEffect(() => () => stopAmbient(), []);

  const toggleSoundscape = (id: SoundscapeId) => {
    playTap();
    if (activeSound === id) {
      stopAmbient();
      return;
    }
    stopAmbient();

    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const masterGain = ctx.createGain();
    masterGain.gain.value = volume * 0.35;
    masterGain.connect(ctx.destination);

    const stopCallbacks: Array<() => void> = [];

    if (id === 'rain' || id === 'ocean' || id === 'wind') {
      // Reusable stereo-smooth noise buffer
      const bufferSize = ctx.sampleRate * 2;
      const noiseBuf = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        lastOut = (lastOut + 0.03 * white) / 1.03;
        data[i] = lastOut * 2.8;
      }
      const noiseSrc = ctx.createBufferSource();
      noiseSrc.buffer = noiseBuf;
      noiseSrc.loop = true;

      const filter = ctx.createBiquadFilter();
      if (id === 'rain') {
        filter.type = 'bandpass';
        filter.frequency.value = 1150;
        filter.Q.value = 0.7;
      } else if (id === 'ocean') {
        filter.type = 'lowpass';
        filter.frequency.value = 420;
        const lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();
        lfo.frequency.value = 0.14;
        lfoGain.gain.value = 260;
        lfo.connect(lfoGain);
        lfoGain.connect(filter.frequency);
        lfo.start();
        stopCallbacks.push(() => lfo.stop());
      } else {
        filter.type = 'bandpass';
        filter.frequency.value = 540;
        filter.Q.value = 1.6;
        const lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();
        lfo.frequency.value = 0.22;
        lfoGain.gain.value = 190;
        lfo.connect(lfoGain);
        lfoGain.connect(filter.frequency);
        lfo.start();
        stopCallbacks.push(() => lfo.stop());
      }

      noiseSrc.connect(filter);
      filter.connect(masterGain);
      noiseSrc.start();
      stopCallbacks.push(() => noiseSrc.stop());
    } else if (id === 'pad') {
      const freqs = [220, 277.18, 329.63, 440];
      freqs.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const subGain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = f;
        subGain.gain.value = idx === 0 ? 0.22 : 0.12;
        osc.connect(subGain);
        subGain.connect(masterGain);
        osc.start();
        stopCallbacks.push(() => osc.stop());
      });
    }

    audioRef.current = {
      ctx,
      gain: masterGain,
      stopAll: () => stopCallbacks.forEach((fn) => { try { fn(); } catch { /* noop */ } }),
    };
    setActiveSound(id);
  };

  // ---- Pocket Cheat-Sheets ----
  const [cards, setCards] = useState<CheatCard[]>(loadCheatCards);
  const [cardQuery, setCardQuery] = useState('');
  const [newTitle, setNewTitle] = useState('');
  const [newCat, setNewCat] = useState('Study');
  const [newNotes, setNewNotes] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const persistCards = (next: CheatCard[]) => {
    setCards(next);
    try {
      window.localStorage.setItem(CHEAT_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  };

  const addCheatCard = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newNotes.trim()) return;
    playCorrect();
    const created: CheatCard = {
      id: `card-${Date.now()}`,
      title: newTitle.trim(),
      category: newCat.trim() || 'General',
      notes: newNotes.trim(),
      pinned: false,
    };
    persistCards([created, ...cards]);
    setNewTitle('');
    setNewNotes('');
  };

  const togglePin = (id: string) => {
    playTap();
    persistCards(cards.map((c) => (c.id === id ? { ...c, pinned: !c.pinned } : c)));
  };

  const deleteCard = (id: string) => {
    playTap();
    persistCards(cards.filter((c) => c.id !== id));
  };

  const copyCard = (card: CheatCard) => {
    playTap();
    navigator.clipboard?.writeText(`${card.title}\n${card.notes}`).catch(() => {});
    setCopiedId(card.id);
    window.setTimeout(() => setCopiedId(null), 1500);
  };

  const visibleCards = useMemo(() => {
    const q = cardQuery.trim().toLowerCase();
    return [...cards]
      .filter(
        (c) =>
          !q ||
          c.title.toLowerCase().includes(q) ||
          c.category.toLowerCase().includes(q) ||
          c.notes.toLowerCase().includes(q)
      )
      .sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)));
  }, [cards, cardQuery]);

  const minsStr = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secsStr = String(secondsLeft % 60).padStart(2, '0');
  const totalSecs = sprintMinutes * 60;
  const pct = Math.round(((totalSecs - secondsLeft) / totalSecs) * 100);

  return (
    <div className="max-w-5xl mx-auto space-y-5 pb-10">
      {/* Header */}
      <div className="rounded-3xl madss-gradient p-5 text-white shadow-md flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="h-12 w-12 rounded-2xl bg-white/20 flex items-center justify-center shrink-0">
            <GraduationCap className="h-6 w-6" />
          </div>
          <div>
            <h1 className="font-display text-xl sm:text-2xl font-extrabold tracking-tight">
              Coach &amp; Focus Studio
            </h1>
            <p className="text-xs text-white/85">
              Learn real-world sports &amp; games, lock into distraction-free focus sprints, and keep pocket study sheets.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'coach', label: 'Sports Coach', icon: GraduationCap },
              { id: 'focus', label: 'Focus & Sounds', icon: Headphones },
              { id: 'sheets', label: 'Cheat-Sheets', icon: Bookmark },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  playSwitch();
                  setTab(item.id);
                }}
                className={`min-h-[38px] px-3.5 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 transition ${
                  active
                    ? 'bg-white text-indigo-700 shadow-sm'
                    : 'bg-white/15 hover:bg-white/25 text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: REAL-WORLD SPORTS & GAMES COACH */}
      {tab === 'coach' && <RealWorldCoachPanel />}

      {/* TAB 2: FOCUS SPRINT TIMER + AMBIENT SOUNDSCAPES */}
      {tab === 'focus' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 space-y-5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-extrabold">Focus Sprint Timer</h2>
                <p className="text-xs text-slate-500">Finish a sprint to earn +15 XP &amp; +10 Coins</p>
              </div>
              <div className="flex gap-1.5">
                {([10, 25, 45] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => selectSprintDuration(m)}
                    className={`px-2.5 py-1.5 rounded-xl text-xs font-extrabold transition ${
                      sprintMinutes === m
                        ? 'madss-gradient text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {m}m
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-3xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-6 text-center space-y-4">
              <div className="font-mono text-5xl sm:text-6xl font-extrabold tracking-tight tabular-nums">
                {minsStr}:{secsStr}
              </div>
              <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full madss-gradient transition-all duration-500"
                  style={{ width: `${pct}%` }}
                />
              </div>
              <div className="flex items-center justify-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    playTap();
                    setCompletedMsg(null);
                    setRunning((r) => !r);
                  }}
                  className="min-h-[44px] px-6 rounded-2xl madss-gradient text-white text-xs font-extrabold inline-flex items-center gap-2 shadow-sm"
                >
                  {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                  {running ? 'Pause Sprint' : 'Start Focus Sprint'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playTap();
                    setRunning(false);
                    setSecondsLeft(sprintMinutes * 60);
                  }}
                  className="min-h-[44px] px-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset
                </button>
              </div>
              {completedMsg && (
                <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                  {completedMsg}
                </p>
              )}
            </div>
          </section>

          <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-extrabold">Ambient Focus Sounds</h2>
                <p className="text-xs text-slate-500">Zero-lag synthesized study &amp; calm soundscapes</p>
              </div>
              {activeSound && (
                <button
                  type="button"
                  onClick={() => {
                    playTap();
                    stopAmbient();
                  }}
                  className="px-3 py-1.5 rounded-xl bg-rose-100 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 text-xs font-extrabold inline-flex items-center gap-1"
                >
                  <VolumeX className="h-3.5 w-3.5" /> Stop
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {SOUNDSCAPES.map((sc) => {
                const active = activeSound === sc.id;
                return (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => toggleSoundscape(sc.id)}
                    className={`rounded-2xl p-3.5 border text-left transition flex items-center gap-3 ${
                      active
                        ? 'madss-gradient text-white border-transparent shadow-sm'
                        : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 hover:border-indigo-400'
                    }`}
                  >
                    <span className="text-2xl shrink-0">{sc.emoji}</span>
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold">{sc.label}</p>
                      <p className={`text-[10px] ${active ? 'text-white/85' : 'text-slate-500'}`}>
                        {active ? 'Playing now — tap to mute' : sc.desc}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-3.5 flex items-center gap-3">
              <Volume2 className="h-4 w-4 text-indigo-600 dark:text-cyan-300 shrink-0" />
              <span className="text-xs font-bold shrink-0">Volume</span>
              <input
                type="range"
                min={0.05}
                max={1}
                step={0.05}
                value={volume}
                onChange={(e) => setVolume(Number(e.target.value))}
                className="flex-1 accent-indigo-600"
              />
              <span className="text-xs font-mono font-bold w-10 text-right">
                {Math.round(volume * 100)}%
              </span>
            </div>
          </section>
        </div>
      )}

      {/* TAB 3: POCKET CHEAT-SHEETS */}
      {tab === 'sheets' && (
        <div className="space-y-4">
          <form
            onSubmit={addCheatCard}
            className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-base font-extrabold flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-indigo-600 dark:text-cyan-300" />
                Save a Quick Cheat-Sheet Card
              </h2>
              <span className="text-[11px] font-semibold text-slate-500">
                Stored offline on your device
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <input
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Title (e.g., Badminton Rules or Chemistry Formulas)"
                className="sm:col-span-2 min-h-[40px] rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 px-3 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
              />
              <input
                type="text"
                value={newCat}
                onChange={(e) => setNewCat(e.target.value)}
                placeholder="Tag (Sports, Math…)"
                className="min-h-[40px] rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 px-3 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
              />
            </div>

            <textarea
              rows={3}
              value={newNotes}
              onChange={(e) => setNewNotes(e.target.value)}
              placeholder="Write key formulas, sport rules, or exam bullet points…"
              className="w-full rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-3 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
            />

            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="submit"
                disabled={!newTitle.trim() || !newNotes.trim()}
                className="min-h-[40px] px-4 rounded-xl madss-gradient text-white text-xs font-extrabold inline-flex items-center gap-1.5 disabled:opacity-50"
              >
                <Plus className="h-4 w-4" />
                Save Card
              </button>

              <div className="relative w-full sm:w-60">
                <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={cardQuery}
                  onChange={(e) => setCardQuery(e.target.value)}
                  placeholder="Search saved sheets…"
                  className="w-full min-h-[38px] pl-8 pr-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs focus:outline-none"
                />
              </div>
            </div>
          </form>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {visibleCards.map((card) => (
              <div
                key={card.id}
                className={`rounded-3xl bg-white dark:bg-slate-900 border p-4 flex flex-col justify-between gap-3 ${
                  card.pinned
                    ? 'border-indigo-400 dark:border-cyan-500/60 shadow-sm'
                    : 'border-slate-200/80 dark:border-slate-800'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="inline-block text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-cyan-300">
                        {card.category}
                      </span>
                      <h3 className="font-display text-sm font-extrabold mt-1">{card.title}</h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => togglePin(card.id)}
                      aria-label={card.pinned ? 'Unpin card' : 'Pin card'}
                      className={`h-8 w-8 rounded-xl flex items-center justify-center shrink-0 ${
                        card.pinned
                          ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-300'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-400'
                      }`}
                    >
                      <Pin className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 whitespace-pre-line leading-relaxed">
                    {card.notes}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => copyCard(card)}
                    className="text-[11px] font-bold text-indigo-600 dark:text-cyan-300 inline-flex items-center gap-1"
                  >
                    {copiedId === card.id ? <Check className="h-3.5 w-3.5" /> : <Sparkles className="h-3.5 w-3.5" />}
                    {copiedId === card.id ? 'Copied!' : 'Copy Notes'}
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteCard(card.id)}
                    className="text-[11px] font-bold text-rose-600 dark:text-rose-400 inline-flex items-center gap-1"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
