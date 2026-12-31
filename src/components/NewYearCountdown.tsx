import React, { useEffect, useState } from 'react';
import { Calendar, PartyPopper, Sparkles, Zap } from 'lucide-react';
import { playVictory } from '../lib/sounds';

interface CountdownParts {
  targetYear: number;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  yearProgressPct: number;
  bonusWeekActive: boolean;
}

function computeCountdown(): CountdownParts {
  const now = new Date();
  const currentYear = now.getFullYear();
  const nowMs = now.getTime();
  const bonusWeekActive = now.getMonth() === 0 && now.getDate() >= 1 && now.getDate() <= 7;

  if (bonusWeekActive) {
    const bonusEndMs = new Date(currentYear, 0, 8, 0, 0, 0).getTime();
    const diffMs = Math.max(0, bonusEndMs - nowMs);
    const totalSec = Math.floor(diffMs / 1000);
    const weekSpan = 7 * 86400 * 1000;
    const elapsedPct = Math.min(100, Math.max(0, ((weekSpan - diffMs) / weekSpan) * 100));
    return {
      targetYear: currentYear,
      days: Math.floor(totalSec / 86400),
      hours: Math.floor((totalSec % 86400) / 3600),
      minutes: Math.floor((totalSec % 3600) / 60),
      seconds: totalSec % 60,
      yearProgressPct: elapsedPct,
      bonusWeekActive: true,
    };
  }

  const targetYear = currentYear + 1;
  const startOfYear = new Date(currentYear, 0, 1, 0, 0, 0).getTime();
  const nextYearMs = new Date(targetYear, 0, 1, 0, 0, 0).getTime();
  const diffMs = Math.max(0, nextYearMs - nowMs);
  const totalSec = Math.floor(diffMs / 1000);
  const yearSpan = Math.max(1, nextYearMs - startOfYear);
  const yearProgressPct = Math.min(100, Math.max(0, ((nowMs - startOfYear) / yearSpan) * 100));

  return {
    targetYear,
    days: Math.floor(totalSec / 86400),
    hours: Math.floor((totalSec % 86400) / 3600),
    minutes: Math.floor((totalSec % 3600) / 60),
    seconds: totalSec % 60,
    yearProgressPct,
    bonusWeekActive: false,
  };
}

export function NewYearCountdown() {
  const [time, setTime] = useState<CountdownParts>(() => computeCountdown());
  const [sparkActive, setSparkActive] = useState(false);

  useEffect(() => {
    const id = window.setInterval(() => {
      if (!document.hidden) {
        setTime(computeCountdown());
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const pad = (n: number) => String(n).padStart(2, '0');

  const triggerToastSpark = () => {
    playVictory();
    setSparkActive(true);
    window.setTimeout(() => setSparkActive(false), 1800);
  };

  return (
    <section
      aria-label={`New Year ${time.targetYear} Countdown`}
      className="relative overflow-hidden rounded-3xl bg-[#070a14] text-white border border-amber-400/35 shadow-lg p-5 sm:p-6"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-60"
        style={{
          background:
            'radial-gradient(circle at 88% 15%, rgba(251, 191, 36, 0.18), transparent 45%), radial-gradient(circle at 10% 85%, rgba(56, 189, 248, 0.12), transparent 45%)',
        }}
      />

      <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
        <div className="space-y-2 max-w-md">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400/15 border border-amber-300/35 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-[0.16em] text-amber-200">
              <Sparkles className="h-3.5 w-3.5 text-amber-300" />
              {time.bonusWeekActive ? `Happy New Year ${time.targetYear}` : `Countdown · ${time.targetYear}`}
            </span>
            <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/20 border border-emerald-400/40 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-emerald-300">
              <Zap className="h-3 w-3" />
              {time.bonusWeekActive ? '2× EXP Week Live (Jan 1–7)' : '2× EXP Week at Midnight'}
            </span>
          </div>

          <h2 className="font-display text-xl sm:text-2xl font-extrabold tracking-tight text-white">
            {time.bonusWeekActive ? (
              <>
                <span className="text-amber-300">2× EXP Week</span> Ends In
              </>
            ) : (
              <>
                Countdown to <span className="text-amber-300">{time.targetYear}</span>
              </>
            )}
          </h2>

          <p className="text-xs text-slate-300 leading-relaxed">
            {time.bonusWeekActive
              ? 'Enjoy double XP & 2× Coins on every 3D race, game, quiz, and study mission for 1 full week (Jan 1–7).'
              : 'Midnight unlocks 7 straight days of 2× EXP across every 3D race, study quest, and arcade game.'}
          </p>

          <div className="pt-1 space-y-1.5">
            <div className="flex items-center justify-between text-[10px] font-mono font-bold text-slate-400">
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3 w-3 text-amber-300" />
                {time.bonusWeekActive ? '7-Day 2× EXP Week Elapsed' : `${time.targetYear - 1} Progress`}
              </span>
              <span className="text-amber-300 tabular-nums">{time.yearProgressPct.toFixed(1)}%</span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
              <div
                style={{ width: `${time.yearProgressPct}%` }}
                className="h-full rounded-full bg-gradient-to-r from-amber-300 via-yellow-400 to-teal-300"
              />
            </div>
          </div>
        </div>

        {/* Precision Champagne-Gold 4-Unit Time Readout */}
        <div className="flex flex-col sm:items-end gap-3 shrink-0">
          <div className="grid grid-cols-4 gap-2 sm:gap-2.5">
            {[
              { label: 'Days', value: pad(time.days) },
              { label: 'Hours', value: pad(time.hours) },
              { label: 'Mins', value: pad(time.minutes) },
              { label: 'Secs', value: pad(time.seconds) },
            ].map((unit) => (
              <div
                key={unit.label}
                className="min-w-[66px] sm:min-w-[78px] rounded-2xl bg-[#0e1427] border border-amber-300/25 px-3 py-3 text-center shadow-inner"
              >
                <span className="block font-display text-2xl sm:text-3xl font-black tracking-tight tabular-nums text-amber-200">
                  {unit.value}
                </span>
                <span className="mt-0.5 block text-[9px] font-bold uppercase tracking-[0.16em] text-slate-400">
                  {unit.label}
                </span>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={triggerToastSpark}
            className={`self-start sm:self-end min-h-[36px] px-3.5 rounded-xl text-[11px] font-extrabold inline-flex items-center gap-1.5 transition ${
              sparkActive
                ? 'bg-amber-300 text-slate-950 scale-[1.03]'
                : 'bg-white/10 hover:bg-amber-400 hover:text-slate-950 text-amber-100 border border-amber-300/30'
            }`}
          >
            <PartyPopper className="h-3.5 w-3.5" />
            {sparkActive ? `Happy ${time.targetYear}!` : 'Celebrate 2× EXP Week'}
          </button>
        </div>
      </div>
    </section>
  );
}
