import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { BookOpen, Calculator, CheckCircle2, RefreshCw, Trophy, WifiOff, X, XCircle } from 'lucide-react';
import { playCorrect, playTap, playVictory, playWrong } from '../lib/sounds';

type SprintMode = 'math' | 'flashcards';

interface FlashCard {
  subject: string;
  q: string;
  a: string;
  options: string[];
  fact: string;
}

const FLASHCARDS: FlashCard[] = [
  { subject: 'Science', q: 'What is the chemical symbol for Gold?', a: 'Au', options: ['Ag', 'Au', 'Gd', 'Fe'], fact: 'Au comes from the Latin word "aurum", meaning shining dawn.' },
  { subject: 'Biology', q: 'Which organelle produces ATP energy for the cell?', a: 'Mitochondria', options: ['Nucleus', 'Ribosome', 'Mitochondria', 'Lysosome'], fact: 'Mitochondria have their own small circular DNA.' },
  { subject: 'Physics', q: 'What is the SI unit of electrical resistance?', a: 'Ohm', options: ['Volt', 'Ampere', 'Ohm', 'Watt'], fact: 'Ohm’s Law states V = I × R.' },
  { subject: 'Geography', q: 'What is the capital city of Japan?', a: 'Tokyo', options: ['Osaka', 'Kyoto', 'Tokyo', 'Nagoya'], fact: 'Tokyo became Japan’s capital in 1868.' },
  { subject: 'Space', q: 'How long does sunlight take to reach Earth?', a: '8 minutes', options: ['8 seconds', '8 minutes', '45 minutes', '2 hours'], fact: 'Light travels at about 300,000 km per second.' },
  { subject: 'Chemistry', q: 'What is the pH of pure water at 25°C?', a: '7', options: ['0', '5', '7', '14'], fact: 'Values below 7 are acidic and above 7 are basic.' },
  { subject: 'Computing', q: 'What does CPU stand for?', a: 'Central Processing Unit', options: ['Central Processing Unit', 'Computer Power Utility', 'Core Program Unit', 'Control Panel Unit'], fact: 'The CPU executes arithmetic, logic, and control instructions.' },
  { subject: 'Math', q: 'Sum of interior angles of any triangle:', a: '180°', options: ['90°', '180°', '270°', '360°'], fact: 'An equilateral triangle has three equal 60° angles.' },
  { subject: 'History', q: 'In which year did India become independent?', a: '1947', options: ['1945', '1947', '1950', '1952'], fact: 'The Constitution of India came into effect on 26 January 1950.' },
  { subject: 'Physics', q: 'Which law explains why force equals mass × acceleration?', a: 'Newton’s 2nd Law', options: ['Newton’s 1st Law', 'Newton’s 2nd Law', 'Newton’s 3rd Law', 'Hooke’s Law'], fact: '1 Newton accelerates 1 kg by 1 m/s².' },
  { subject: 'Science', q: 'Which gas do plants absorb during photosynthesis?', a: 'Carbon Dioxide', options: ['Oxygen', 'Nitrogen', 'Carbon Dioxide', 'Helium'], fact: 'Plants release oxygen as a byproduct of photosynthesis.' },
  { subject: 'Math', q: 'What is the square root of 196?', a: '14', options: ['12', '13', '14', '16'], fact: '14 × 14 = 196.' },
];

interface MathQ {
  prompt: string;
  answer: number;
  options: number[];
}

function makeMathQ(streak: number): MathQ {
  const level = streak >= 6 ? 2 : 1;
  const ops = ['+', '-', '×'] as const;
  const op = ops[Math.floor(Math.random() * ops.length)];
  let a = 0;
  let b = 0;
  let answer = 0;
  if (op === '+') {
    a = 12 + Math.floor(Math.random() * (level === 2 ? 75 : 35));
    b = 8 + Math.floor(Math.random() * (level === 2 ? 60 : 30));
    answer = a + b;
  } else if (op === '-') {
    a = 20 + Math.floor(Math.random() * (level === 2 ? 80 : 45));
    b = 5 + Math.floor(Math.random() * Math.min(a - 2, 35));
    answer = a - b;
  } else {
    a = 3 + Math.floor(Math.random() * (level === 2 ? 12 : 9));
    b = 2 + Math.floor(Math.random() * (level === 2 ? 11 : 8));
    answer = a * b;
  }
  const set = new Set<number>([answer]);
  while (set.size < 4) {
    const delta = (Math.floor(Math.random() * 5) + 1) * (Math.random() > 0.5 ? 1 : -1);
    const cand = Math.max(0, answer + delta * (op === '×' ? Math.max(2, Math.floor(a / 2)) : 1));
    set.add(cand);
  }
  return {
    prompt: `${a} ${op} ${b} = ?`,
    answer,
    options: Array.from(set).sort(() => Math.random() - 0.5),
  };
}

const BEST_KEY = 'madss_offline_study_sprint_best_v1';

export function OfflineGame({ onClose, isOffline = false }: { onClose?: () => void; isOffline?: boolean }) {
  const [mode, setMode] = useState<SprintMode>('math');
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [answered, setAnswered] = useState(0);
  const [best, setBest] = useState<number>(() => {
    try {
      return Number(window.localStorage.getItem(BEST_KEY) || '0');
    } catch {
      return 0;
    }
  });
  const [mathQ, setMathQ] = useState<MathQ>(() => makeMathQ(0));
  const [cardIdx, setCardIdx] = useState(0);
  const [feedback, setFeedback] = useState<{ correct: boolean; text: string } | null>(null);

  const deck = useMemo(
    () => [...FLASHCARDS].sort(() => Math.random() - 0.5),
    [mode]
  );
  const currentCard = deck[cardIdx % deck.length];

  const recordScore = useCallback((nextScore: number) => {
    if (nextScore > best) {
      setBest(nextScore);
      try {
        window.localStorage.setItem(BEST_KEY, String(nextScore));
      } catch {
        // ignore storage errors
      }
    }
  }, [best]);

  useEffect(() => {
    if (!feedback) return;
    const t = window.setTimeout(() => {
      setFeedback(null);
      if (mode === 'math') {
        setMathQ(makeMathQ(streak));
      } else {
        setCardIdx((i) => i + 1);
      }
    }, mode === 'math' ? 650 : 1400);
    return () => window.clearTimeout(t);
  }, [feedback, mode, streak]);

  const handleMathPick = (val: number) => {
    if (feedback) return;
    const ok = val === mathQ.answer;
    setAnswered((n) => n + 1);
    if (ok) {
      const nextStreak = streak + 1;
      const nextScore = score + 10 + nextStreak * 2;
      setStreak(nextStreak);
      setScore(nextScore);
      recordScore(nextScore);
      if (nextStreak % 5 === 0) playVictory();
      else playCorrect();
      setFeedback({ correct: true, text: `Correct! ${mathQ.prompt.replace('?', String(mathQ.answer))}` });
    } else {
      playWrong();
      setStreak(0);
      setFeedback({ correct: false, text: `Answer: ${mathQ.answer}` });
    }
  };

  const handleCardPick = (opt: string) => {
    if (feedback) return;
    const ok = opt === currentCard.a;
    setAnswered((n) => n + 1);
    if (ok) {
      const nextStreak = streak + 1;
      const nextScore = score + 15 + nextStreak * 3;
      setStreak(nextStreak);
      setScore(nextScore);
      recordScore(nextScore);
      if (nextStreak % 5 === 0) playVictory();
      else playCorrect();
      setFeedback({ correct: true, text: `Correct · ${currentCard.fact}` });
    } else {
      playWrong();
      setStreak(0);
      setFeedback({ correct: false, text: `Correct: ${currentCard.a} · ${currentCard.fact}` });
    }
  };

  const resetSprint = () => {
    playTap();
    setScore(0);
    setStreak(0);
    setAnswered(0);
    setFeedback(null);
    setMathQ(makeMathQ(0));
    setCardIdx((i) => i + 1);
  };

  return (
    <div className="w-full rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-lg overflow-hidden">
      <div className="flex items-center justify-between px-5 py-4 bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-xl bg-slate-800 dark:bg-blue-700 text-white flex items-center justify-center shrink-0">
            <BookOpen className="h-4.5 w-4.5" />
          </div>
          <div>
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              Offline Study Sprint
              {isOffline && (
                <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-700 dark:text-amber-300">
                  <WifiOff className="h-3 w-3" /> Offline Mode
                </span>
              )}
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Practice mental math and core subject flashcards with zero internet needed.
            </p>
          </div>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={() => {
              playTap();
              onClose();
            }}
            aria-label="Close Study Sprint"
            className="h-8 w-8 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 flex items-center justify-center text-slate-500"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <div className="p-5 space-y-5">
        {/* Mode Switch & Metrics */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-800 p-1">
            <button
              type="button"
              onClick={() => {
                playTap();
                setMode('math');
                setFeedback(null);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                mode === 'math'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <Calculator className="h-3.5 w-3.5" /> Mental Math
            </button>
            <button
              type="button"
              onClick={() => {
                playTap();
                setMode('flashcards');
                setFeedback(null);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                mode === 'flashcards'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" /> Flashcards
            </button>
          </div>

          <div className="flex items-center gap-4 text-xs font-semibold tabular-nums text-slate-600 dark:text-slate-300">
            <span>Score <strong className="text-slate-900 dark:text-white">{score}</strong></span>
            <span>Streak <strong className="text-teal-700 dark:text-teal-300">{streak}</strong></span>
            <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-300">
              <Trophy className="h-3.5 w-3.5" /> {best}
            </span>
          </div>
        </div>

        {/* Practice Card */}
        {mode === 'math' ? (
          <div className="space-y-4">
            <div className="rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 py-10 px-4 text-center">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-2">
                Quick Arithmetic · Solved {answered}
              </p>
              <p className="font-mono text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white">
                {mathQ.prompt}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {mathQ.options.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  disabled={Boolean(feedback)}
                  onClick={() => handleMathPick(opt)}
                  className="min-h-[54px] rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-blue-600 dark:hover:border-blue-500 font-mono text-xl font-bold text-slate-900 dark:text-white transition-colors disabled:opacity-75 cursor-pointer"
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-6 text-center">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-blue-700 dark:text-blue-400 mb-2">
                {currentCard.subject} · Card {(cardIdx % deck.length) + 1} / {deck.length}
              </p>
              <p className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
                {currentCard.q}
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {currentCard.options.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  disabled={Boolean(feedback)}
                  onClick={() => handleCardPick(opt)}
                  className="min-h-[48px] px-4 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-blue-600 dark:hover:border-blue-500 text-sm font-semibold text-slate-900 dark:text-white transition-colors disabled:opacity-75 cursor-pointer"
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>
        )}

        {feedback && (
          <div
            className={`rounded-xl px-4 py-3 text-xs font-semibold flex items-start gap-2 border ${
              feedback.correct
                ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-200'
                : 'bg-rose-50 dark:bg-rose-950/40 border-rose-300 dark:border-rose-700 text-rose-800 dark:text-rose-200'
            }`}
          >
            {feedback.correct ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
            ) : (
              <XCircle className="h-4 w-4 shrink-0 mt-0.5" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}

        <div className="flex items-center justify-between pt-1">
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Progress saved locally on this device.
          </p>
          <button
            type="button"
            onClick={resetSprint}
            className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Reset Round
          </button>
        </div>
      </div>
    </div>
  );
}
