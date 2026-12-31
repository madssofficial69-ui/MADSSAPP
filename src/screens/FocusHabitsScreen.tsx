import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Flame,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Target,
  Trash2,
  Wind,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { getTodayDateKey } from '../lib/types';
import { playCoin, playStarChime, playTap } from '../lib/sounds';

interface Habit {
  id: string;
  label: string;
  emoji: string;
  streak: number;
  lastDoneDate: string;
}

const HABITS_KEY = 'madss_daily_habits_v1';

const DEFAULT_HABITS: Habit[] = [
  { id: 'study', label: 'Deep Study (30m)', emoji: '📚', streak: 0, lastDoneDate: '' },
  { id: 'water', label: 'Drink 8 Glasses', emoji: '💧', streak: 0, lastDoneDate: '' },
  { id: 'move', label: 'Move / Workout', emoji: '⚡', streak: 0, lastDoneDate: '' },
  { id: 'read', label: 'Read 10 Pages', emoji: '🌙', streak: 0, lastDoneDate: '' },
];

function loadHabits(): Habit[] {
  try {
    const raw = window.localStorage.getItem(HABITS_KEY);
    if (!raw) return DEFAULT_HABITS;
    const parsed = JSON.parse(raw) as Habit[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_HABITS;
  } catch {
    return DEFAULT_HABITS;
  }
}

const TIMER_MODES = [
  { id: 'sprint', label: 'Sprint 15m', sec: 15 * 60 },
  { id: 'focus', label: 'Focus 25m', sec: 25 * 60 },
  { id: 'flow', label: 'Flow 45m', sec: 45 * 60 },
  { id: 'break', label: 'Break 5m', sec: 5 * 60 },
] as const;

const BREATH_PHASES = ['Inhale', 'Hold', 'Exhale', 'Hold'] as const;

export function FocusHabitsScreen() {
  const { awardXpAndCoins } = useAuth();
  const today = getTodayDateKey();

  const [habits, setHabits] = useState<Habit[]>(loadHabits);
  const [newHabitLabel, setNewHabitLabel] = useState('');

  // Focus Ring Timer
  const [modeId, setModeId] = useState<(typeof TIMER_MODES)[number]['id']>('focus');
  const totalSec = useMemo(
    () => TIMER_MODES.find((m) => m.id === modeId)?.sec ?? 25 * 60,
    [modeId]
  );
  const [secondsLeft, setSecondsLeft] = useState(totalSec);
  const [running, setRunning] = useState(false);

  // Box Breathing 4-4-4-4
  const [breathing, setBreathing] = useState(false);
  const [breathTick, setBreathTick] = useState(0);

  useEffect(() => {
    try {
      window.localStorage.setItem(HABITS_KEY, JSON.stringify(habits));
    } catch {
      // ignore
    }
  }, [habits]);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          playStarChime(1);
          void awardXpAndCoins(25, 12).catch(() => {});
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, awardXpAndCoins]);

  useEffect(() => {
    if (!breathing) {
      setBreathTick(0);
      return;
    }
    const id = window.setInterval(() => {
      setBreathTick((t) => {
        const next = t + 1;
        if (next % 4 === 0) playStarChime(Math.floor(next / 4));
        return next;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [breathing]);

  const selectMode = (id: (typeof TIMER_MODES)[number]['id']) => {
    playTap();
    setRunning(false);
    setModeId(id);
    const next = TIMER_MODES.find((m) => m.id === id)?.sec ?? 25 * 60;
    setSecondsLeft(next);
  };

  const toggleHabit = (id: string) => {
    setHabits((prev) =>
      prev.map((h) => {
        if (h.id !== id) return h;
        const doneToday = h.lastDoneDate === today;
        if (doneToday) {
          playTap();
          return { ...h, lastDoneDate: '', streak: Math.max(0, h.streak - 1) };
        }
        playCoin();
        void awardXpAndCoins(10, 5).catch(() => {});
        return { ...h, lastDoneDate: today, streak: h.streak + 1 };
      })
    );
  };

  const addHabit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newHabitLabel.trim();
    if (!cleaned) return;
    playTap();
    setHabits((prev) => [
      ...prev,
      { id: `h-${Date.now()}`, label: cleaned.slice(0, 42), emoji: '✨', streak: 0, lastDoneDate: '' },
    ]);
    setNewHabitLabel('');
  };

  const removeHabit = (id: string) => {
    playTap();
    setHabits((prev) => prev.filter((h) => h.id !== id));
  };

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const pct = totalSec > 0 ? ((totalSec - secondsLeft) / totalSec) * 100 : 0;
  const ringRadius = 74;
  const ringCirc = 2 * Math.PI * ringRadius;
  const ringOffset = ringCirc * (1 - pct / 100);

  const doneCount = habits.filter((h) => h.lastDoneDate === today).length;
  const breathPhase = BREATH_PHASES[Math.floor(breathTick / 4) % 4];
  const breathSec = 4 - (breathTick % 4);

  return (
    <div className="max-w-5xl mx-auto space-y-5 pb-10">
      <div>
        <h1 className="font-display text-2xl font-extrabold tracking-tight flex items-center gap-2">
          <Target className="h-6 w-6 text-cyan-500" />
          Focus &amp; Habits
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Daily streaks, deep focus timer, and 4-4-4-4 calm breathing in one quiet space.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Deep Focus Timer Card */}
        <section className="rounded-2xl bg-[#0b1020] border border-cyan-500/25 p-6 text-white flex flex-col items-center justify-between gap-5 shadow-xl">
          <div className="flex flex-wrap justify-center gap-1.5">
            {TIMER_MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => selectMode(m.id)}
                className={`h-8 px-3 rounded-lg text-xs font-bold transition ${
                  modeId === m.id
                    ? 'bg-cyan-500 text-slate-950'
                    : 'bg-white/10 text-slate-300 hover:bg-white/15'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <div className="relative h-48 w-48 flex items-center justify-center">
            <svg className="h-48 w-48 -rotate-90" viewBox="0 0 180 180">
              <circle
                cx="90"
                cy="90"
                r={ringRadius}
                stroke="rgba(148,163,184,0.16)"
                strokeWidth="10"
                fill="none"
              />
              <circle
                cx="90"
                cy="90"
                r={ringRadius}
                stroke="#06b6d4"
                strokeWidth="10"
                strokeLinecap="round"
                fill="none"
                strokeDasharray={ringCirc}
                strokeDashoffset={ringOffset}
                className="transition-all duration-500"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-mono text-4xl font-extrabold tabular-nums tracking-tight">
                {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
              </span>
              <span className="text-[11px] text-cyan-300 mt-1">
                {running ? 'Stay focused' : 'Ready'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                playTap();
                if (secondsLeft === 0) setSecondsLeft(totalSec);
                setRunning((r) => !r);
              }}
              className="h-11 px-6 rounded-xl madss-gradient text-white text-xs font-extrabold inline-flex items-center gap-1.5"
            >
              {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 fill-current" />}
              {running ? 'Pause' : 'Start Focus'}
            </button>
            <button
              type="button"
              onClick={() => {
                playTap();
                setRunning(false);
                setSecondsLeft(totalSec);
              }}
              aria-label="Reset timer"
              className="h-11 w-11 rounded-xl bg-white/10 hover:bg-white/15 flex items-center justify-center"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>
        </section>

        {/* Daily Habit Streaks Card */}
        <section className="rounded-2xl bg-white dark:bg-[#0d1424] border border-slate-200 dark:border-slate-800 p-5 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-extrabold">Daily Habits</h2>
            <span className="text-xs font-mono font-bold text-cyan-600 dark:text-cyan-400 tabular-nums">
              {doneCount}/{habits.length} today
            </span>
          </div>

          <div className="space-y-2 flex-1">
            {habits.map((h) => {
              const done = h.lastDoneDate === today;
              return (
                <div
                  key={h.id}
                  className={`rounded-xl border px-3.5 py-2.5 flex items-center gap-3 transition ${
                    done
                      ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-700/60'
                      : 'bg-slate-50 dark:bg-[#070b14] border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => toggleHabit(h.id)}
                    aria-label={`Toggle ${h.label}`}
                    className={`h-7 w-7 rounded-lg flex items-center justify-center border shrink-0 transition ${
                      done
                        ? 'bg-emerald-500 border-emerald-500 text-white'
                        : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700'
                    }`}
                  >
                    {done && <Check className="h-4 w-4 stroke-[3]" />}
                  </button>
                  <span className="text-sm">{h.emoji}</span>
                  <span
                    className={`flex-1 text-xs font-bold truncate ${
                      done ? 'line-through text-slate-500' : 'text-slate-900 dark:text-slate-100'
                    }`}
                  >
                    {h.label}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] font-mono font-bold text-amber-500 tabular-nums">
                    <Flame className="h-3 w-3" />
                    {h.streak}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeHabit(h.id)}
                    aria-label={`Delete ${h.label}`}
                    className="text-slate-400 hover:text-rose-500 p-1"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })}
          </div>

          <form onSubmit={addHabit} className="flex gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <input
              type="text"
              maxLength={42}
              value={newHabitLabel}
              onChange={(e) => setNewHabitLabel(e.target.value)}
              placeholder="Add custom habit…"
              className="flex-1 h-10 rounded-xl bg-slate-50 dark:bg-[#070b14] border border-slate-200 dark:border-slate-700 px-3 text-xs"
            />
            <button
              type="submit"
              className="h-10 px-3.5 rounded-xl madss-gradient text-white text-xs font-bold inline-flex items-center gap-1 shrink-0"
            >
              <Plus className="h-3.5 w-3.5" /> Add
            </button>
          </form>
        </section>
      </div>

      {/* Box Breathing 4-4-4-4 Calm Strip */}
      <section className="rounded-2xl bg-white dark:bg-[#0d1424] border border-slate-200 dark:border-slate-800 p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="h-11 w-11 rounded-xl bg-cyan-500/12 text-cyan-500 flex items-center justify-center shrink-0">
            <Wind className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-sm font-extrabold">
              {breathing ? `${breathPhase} · ${breathSec}s` : 'Box Breathing Reset (4-4-4-4)'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {breathing
                ? 'Follow the calm chime cycle to reset stress and sharpen focus.'
                : 'A quick 1-minute breathing guide with soft audio chimes.'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            playTap();
            setBreathing((b) => !b);
          }}
          className={`h-10 px-5 rounded-xl text-xs font-extrabold transition ${
            breathing
              ? 'bg-rose-500 text-white'
              : 'bg-cyan-500 text-slate-950 hover:bg-cyan-400'
          }`}
        >
          {breathing ? 'Stop Guide' : 'Start Breathing'}
        </button>
      </section>
    </div>
  );
}
