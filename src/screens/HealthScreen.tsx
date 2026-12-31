import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Droplets,
  Footprints,
  Minus,
  Moon,
  Plus,
  Save,
  Smile,
} from 'lucide-react';
import {
  collection,
  doc,
  onSnapshot,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { useAuth } from '../contexts/AuthContext';
import {
  getTodayDateKey,
  type HealthLog,
  type HealthMood,
} from '../lib/types';
import { playCorrect, playTap } from '../lib/sounds';

const MOODS: { id: HealthMood; emoji: string }[] = [
  { id: 'Energized', emoji: '⚡' },
  { id: 'Happy', emoji: '😊' },
  { id: 'Calm', emoji: '😌' },
  { id: 'Tired', emoji: '😴' },
  { id: 'Stressed', emoji: '😓' },
];

const WATER_GOAL = 8;

export function HealthScreen() {
  const { profile } = useAuth();
  const uid = profile?.uid ?? '';
  const todayKey = getTodayDateKey();

  const [logs, setLogs] = useState<HealthLog[]>([]);
  const [water, setWater] = useState(0);
  const [sleep, setSleep] = useState(8);
  const [activeMin, setActiveMin] = useState(30);
  const [steps, setSteps] = useState(0);
  const [mood, setMood] = useState<HealthMood>('Happy');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [hydratedToday, setHydratedToday] = useState(false);

  useEffect(() => {
    if (!uid) {
      setLogs([]);
      return;
    }
    const ref = collection(db, 'users', uid, 'healthLogs');
    const unsub = onSnapshot(
      ref,
      (snap) => {
        const list = snap.docs.map((d) => d.data() as HealthLog);
        setLogs(list);
        const today = list.find((l) => l.dateKey === todayKey);
        if (today && !hydratedToday) {
          setWater(today.waterGlasses);
          setSleep(today.sleepHours);
          setActiveMin(today.activeMinutes);
          setSteps(today.steps);
          setMood(today.mood);
          setNote(today.note);
          setHydratedToday(true);
        }
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, `users/${uid}/healthLogs`);
        setError('Could not load your wellness logs right now.');
      }
    );
    return unsub;
  }, [uid, todayKey, hydratedToday]);

  const saveLog = async (overrides?: Partial<HealthLog>) => {
    if (!uid) return;
    setSaving(true);
    setError(null);
    const payload = {
      dateKey: todayKey,
      waterGlasses: Math.max(0, Math.min(40, Math.round(overrides?.waterGlasses ?? water))),
      sleepHours: Math.max(0, Math.min(24, Number((overrides?.sleepHours ?? sleep).toFixed(1)))),
      activeMinutes: Math.max(0, Math.min(1440, Math.round(overrides?.activeMinutes ?? activeMin))),
      steps: Math.max(0, Math.min(200000, Math.round(overrides?.steps ?? steps))),
      mood: overrides?.mood ?? mood,
      note: (overrides?.note ?? note).trim().slice(0, 240),
      updatedAt: serverTimestamp(),
    };
    try {
      await setDoc(doc(db, 'users', uid, 'healthLogs', todayKey), payload);
      setHydratedToday(true);
      setSavedNotice('Saved for today!');
      window.setTimeout(() => setSavedNotice(null), 1800);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${uid}/healthLogs/${todayKey}`);
      setError('Could not save your wellness check-in.');
    } finally {
      setSaving(false);
    }
  };

  const bumpWater = (delta: number) => {
    const next = Math.max(0, Math.min(40, water + delta));
    setWater(next);
    if (delta > 0 && next === WATER_GOAL) playCorrect();
    else playTap();
    saveLog({ waterGlasses: next });
  };

  const bumpActive = (delta: number) => {
    const next = Math.max(0, Math.min(1440, activeMin + delta));
    setActiveMin(next);
    playTap();
    saveLog({ activeMinutes: next });
  };

  const last7 = useMemo(() => {
    return [...logs]
      .sort((a, b) => b.dateKey.localeCompare(a.dateKey))
      .slice(0, 7);
  }, [logs]);

  const averages = useMemo(() => {
    if (last7.length === 0) return { water: 0, sleep: 0, active: 0, steps: 0 };
    const sum = last7.reduce(
      (acc, l) => ({
        water: acc.water + l.waterGlasses,
        sleep: acc.sleep + l.sleepHours,
        active: acc.active + l.activeMinutes,
        steps: acc.steps + l.steps,
      }),
      { water: 0, sleep: 0, active: 0, steps: 0 }
    );
    return {
      water: Number((sum.water / last7.length).toFixed(1)),
      sleep: Number((sum.sleep / last7.length).toFixed(1)),
      active: Math.round(sum.active / last7.length),
      steps: Math.round(sum.steps / last7.length),
    };
  }, [last7]);

  const waterPct = Math.min(100, Math.round((water / WATER_GOAL) * 100));

  return (
    <div className="max-w-4xl mx-auto space-y-5 pb-10">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight">Health Track</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Daily water, sleep, movement, and mood check-in · {todayKey}
          </p>
        </div>
        {savedNotice && (
          <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
            ✓ {savedNotice}
          </span>
        )}
      </div>

      {error && (
        <div className="rounded-2xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 px-4 py-2.5 text-xs text-rose-700 dark:text-rose-300">
          {error}
        </div>
      )}

      {/* Water + Active Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2 text-sm font-bold">
              <Droplets className="h-5 w-5 text-sky-500" />
              Water Intake
            </span>
            <span className="font-mono text-sm font-extrabold text-sky-600 dark:text-sky-400 tabular-nums">
              {water} / {WATER_GOAL} glasses
            </span>
          </div>
          <div className="h-3 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-sky-500 to-teal-400 transition-all duration-300"
              style={{ width: `${waterPct}%` }}
            />
          </div>
          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => bumpWater(-1)}
              className="min-h-[42px] min-w-[42px] rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center hover:bg-slate-200 dark:hover:bg-slate-700"
              aria-label="Remove one glass"
            >
              <Minus className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => bumpWater(1)}
              className="flex-1 min-h-[42px] rounded-xl bg-sky-500 hover:bg-sky-400 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5"
            >
              <Plus className="h-4 w-4" />
              Add 1 Glass
            </button>
          </div>
        </div>

        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2 text-sm font-bold">
              <Activity className="h-5 w-5 text-emerald-500" />
              Active Minutes
            </span>
            <span className="font-mono text-sm font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums">
              {activeMin} min
            </span>
          </div>
          <div className="flex flex-wrap gap-2 pt-2">
            {[10, 15, 30].map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => bumpActive(m)}
                className="flex-1 min-h-[40px] rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/70 text-xs font-bold hover:bg-emerald-100"
              >
                +{m}m
              </button>
            ))}
            <button
              type="button"
              onClick={() => bumpActive(-10)}
              className="min-h-[40px] px-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-500"
            >
              −10m
            </button>
          </div>
        </div>
      </div>

      {/* Sleep, Steps, Mood & Note */}
      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="space-y-1.5 block">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
              <Moon className="h-4 w-4 text-indigo-500" />
              Sleep Hours
            </span>
            <input
              type="number"
              min={0}
              max={24}
              step={0.5}
              value={sleep}
              onChange={(e) => setSleep(Number(e.target.value) || 0)}
              className="w-full min-h-[42px] rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 px-3.5 text-sm font-mono"
            />
          </label>
          <label className="space-y-1.5 block">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
              <Footprints className="h-4 w-4 text-amber-500" />
              Steps Walked
            </span>
            <input
              type="number"
              min={0}
              max={200000}
              step={100}
              value={steps}
              onChange={(e) => setSteps(Number(e.target.value) || 0)}
              className="w-full min-h-[42px] rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 px-3.5 text-sm font-mono"
            />
          </label>
        </div>

        <div className="space-y-2">
          <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
            <Smile className="h-4 w-4 text-teal-500" />
            How are you feeling today?
          </span>
          <div className="grid grid-cols-5 gap-2">
            {MOODS.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setMood(m.id)}
                className={`min-h-[58px] rounded-2xl flex flex-col items-center justify-center gap-1 border text-[11px] font-semibold transition-all ${
                  mood === m.id
                    ? 'madss-gradient text-white border-transparent shadow-sm'
                    : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                <span className="text-lg">{m.emoji}</span>
                <span>{m.id}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
            Quick Wellness Note (optional)
          </span>
          <textarea
            rows={2}
            maxLength={240}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="How did today go? Energy levels, sports, or rest reminder…"
            className="w-full rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 px-3.5 py-2.5 text-sm resize-none"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-[11px] text-slate-400">
            For general student habit tracking only — not medical advice.
          </p>
          <button
            type="button"
            disabled={saving}
            onClick={() => saveLog()}
            className="min-h-[42px] px-5 rounded-xl madss-gradient text-white text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            {saving ? 'Saving…' : 'Save Check-In'}
          </button>
        </div>
      </div>

      {/* 7-Day Averages */}
      {last7.length > 0 && (
        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 space-y-3">
          <h2 className="font-display text-sm font-bold">
            Recent {last7.length}-Day Average
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
            <div className="rounded-2xl bg-sky-50/70 dark:bg-sky-950/30 p-3">
              <p className="text-[11px] font-medium text-sky-700 dark:text-sky-300">Water</p>
              <p className="font-display text-lg font-extrabold tabular-nums mt-0.5">{averages.water} gl</p>
            </div>
            <div className="rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/30 p-3">
              <p className="text-[11px] font-medium text-indigo-700 dark:text-indigo-300">Sleep</p>
              <p className="font-display text-lg font-extrabold tabular-nums mt-0.5">{averages.sleep} h</p>
            </div>
            <div className="rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 p-3">
              <p className="text-[11px] font-medium text-emerald-700 dark:text-emerald-300">Active</p>
              <p className="font-display text-lg font-extrabold tabular-nums mt-0.5">{averages.active} m</p>
            </div>
            <div className="rounded-2xl bg-amber-50/70 dark:bg-amber-950/30 p-3">
              <p className="text-[11px] font-medium text-amber-700 dark:text-amber-300">Steps</p>
              <p className="font-display text-lg font-extrabold tabular-nums mt-0.5">{averages.steps.toLocaleString()}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
