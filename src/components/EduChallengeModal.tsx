import React, { useEffect, useMemo, useState } from 'react';
import { BookOpen, CheckCircle2, GraduationCap, Lightbulb, Sparkles, X, Zap } from 'lucide-react';
import { getLocalQuizQuestions, type QuizQuestion } from '../lib/quizBank';
import {
  playComboChime,
  playEduPowerUp,
  playEduQuestionOpen,
  playTap,
  playWrong,
} from '../lib/sounds';
import { triggerHaptic } from '../lib/devicePrefs';

const CHALLENGE_SUBJECTS = [
  'Math',
  'Science',
  'Physics',
  'Coding',
  'Logic & Puzzles',
  'English',
  'Geography',
  'Astronomy',
] as const;

export const EDU_MICRO_FACTS: Record<string, string[]> = {
  Math: [
    'Every interior angle sum of a flat triangle is always 180°.',
    '29 is prime because only 1 and 29 divide it cleanly.',
    'Multiplying percentages: 25% of a number is simply dividing by 4.',
  ],
  Physics: [
    'Kinetic energy grows with the square of speed (KE = ½mv²) — braking distance quadruples when speed doubles!',
    'Earth’s gravity accelerates falling objects at ~9.8 m/s² near the surface.',
    'Angles of incidence and reflection are equal — key to banking billiard & pong shots.',
  ],
  Coding: [
    'Binary search cuts a sorted list in half each step, finding items in O(log n) time.',
    'Stacks follow LIFO (Last-In, First-Out) — just like undo history.',
    'Breaking big problems into small pure functions stops bugs before they spread.',
  ],
  Science: [
    'Mitochondria convert nutrients into usable cellular ATP energy.',
    'Sunlight + CO₂ + water inside chlorophyll yields glucose and fresh oxygen.',
    'Diamond and pencil graphite are both pure carbon arranged in different crystal lattices.',
  ],
  Geography: [
    'Antarctica is the world’s largest desert because deserts are measured by low rainfall, not heat.',
    'The Equator sits at 0° latitude and divides Earth into Northern and Southern Hemispheres.',
  ],
  Astronomy: [
    'Sunlight takes ~8 minutes and 20 seconds to cross 150 million km to Earth.',
    'Jupiter’s massive gravity acts like a cosmic shield deflecting stray comets.',
  ],
  English: [
    'Reading 20 minutes daily exposes learners to over 1.8 million words a year.',
    'Active recall — testing yourself instead of rereading — boosts memory retention by 2×.',
  ],
  'Logic & Puzzles': [
    'Spotting invariants (what stays unchanged during a move) unlocks tough strategy puzzles.',
    'Chunking items into groups of 3–4 multiplies working memory capacity.',
  ],
};

export interface EduDomainInfo {
  subject: string;
  skillLabel: string;
  fact: string;
}

export function getEduDomainForGame(titleOrCategory: string): EduDomainInfo {
  const s = titleOrCategory.toLowerCase();
  let subject = 'Logic & Puzzles';
  let skillLabel = 'Critical Thinking & Strategy';

  if (/(race|drive|drift|speed|turbo|pong|hoop|bowl|carrom|hockey|runner|hop|parkour|obby)/.test(s)) {
    subject = 'Physics';
    skillLabel = 'Velocity, Momentum & Angles';
  } else if (/(math|calc|fraction|prime|roman|2048|sudoku|sequence|target|countdown|number)/.test(s)) {
    subject = 'Math';
    skillLabel = 'Mental Arithmetic & Patterns';
  } else if (/(craft|voxel|stack|prism|maze|chess|checkers|reversi|connect|mines|mastermind|hanoi|nonogram)/.test(s)) {
    subject = 'Logic & Puzzles';
    skillLabel = '3D Geometry & Spatial Logic';
  } else if (/(code|cyber|binary|blaster|strike|hack|tunnel|laser|warp)/.test(s)) {
    subject = 'Coding';
    skillLabel = 'Algorithms & Reaction Focus';
  } else if (/(planet|solar|astro|space|cosmic|star|moon|galaxy)/.test(s)) {
    subject = 'Astronomy';
    skillLabel = 'Planetary & Orbital Science';
  } else if (/(word|spell|synonym|antonym|typing|hang|emoji|riddle|odd)/.test(s)) {
    subject = 'English';
    skillLabel = 'Vocabulary & Comprehension';
  } else if (/(flag|capital|geo|world|town|island|harbor)/.test(s)) {
    subject = 'Geography';
    skillLabel = 'World Geography & Ecosystems';
  } else if (/(element|bio|chem|fire|battle|science|true)/.test(s)) {
    subject = 'Science';
    skillLabel = 'STEM Core & Rapid Recall';
  }

  const facts = EDU_MICRO_FACTS[subject] ?? EDU_MICRO_FACTS.Science;
  const seed = titleOrCategory.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  return {
    subject,
    skillLabel,
    fact: facts[seed % facts.length],
  };
}

interface EduChallengeModalProps {
  open: boolean;
  title?: string;
  rewardLabel?: string;
  defaultSubject?: string;
  grade?: string;
  overWebGL?: boolean;
  onClose: () => void;
  onSolved: (xpReward: number, streak: number) => void;
}

export function EduChallengeModal({
  open,
  title = 'Knowledge Power-Up',
  rewardLabel = 'Unlock 2× Boost & +15 Bonus XP',
  defaultSubject = 'Science',
  grade = 'Grades 7-8',
  overWebGL = false,
  onClose,
  onSolved,
}: EduChallengeModalProps) {
  const initialSubj = useMemo(
    () =>
      (CHALLENGE_SUBJECTS as readonly string[]).includes(defaultSubject)
        ? defaultSubject
        : 'Science',
    [defaultSubject]
  );

  const [subject, setSubject] = useState<string>(initialSubj);
  const [question, setQuestion] = useState<QuizQuestion | null>(null);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [streak, setStreak] = useState(0);
  const [usedStems, setUsedStems] = useState<string[]>([]);

  const loadQuestion = (subj: string, stems: string[]) => {
    const picked = getLocalQuizQuestions(subj, grade, 1, stems)[0];
    if (picked) {
      setQuestion(picked);
      setSelectedIdx(null);
      setUsedStems((prev) => [...prev.slice(-18), picked.question]);
    }
  };

  useEffect(() => {
    if (!open) return;
    setSubject(initialSubj);
    loadQuestion(initialSubj, usedStems);
    playEduQuestionOpen();
    triggerHaptic(10);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialSubj]);

  if (!open || !question) return null;

  const answered = selectedIdx !== null;
  const isCorrect = answered && selectedIdx === question.correctIndex;

  const handleChoose = (idx: number) => {
    if (answered) return;
    setSelectedIdx(idx);
    if (idx === question.correctIndex) {
      const nextStreak = streak + 1;
      setStreak(nextStreak);
      playComboChime(nextStreak);
      playEduPowerUp();
      triggerHaptic(24);
    } else {
      setStreak(0);
      playWrong();
      triggerHaptic(35);
    }
  };

  const handleClaim = () => {
    const xp = 15 + Math.min(20, streak * 5);
    onSolved(xp, streak);
    onClose();
  };

  return (
    <div
      className={`fixed inset-0 z-[120] flex items-center justify-center p-4 ${
        overWebGL ? 'bg-slate-950/92' : 'bg-slate-950/80 backdrop-blur-sm'
      }`}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="madss-modal-pop w-full max-w-md rounded-3xl border border-cyan-400/45 bg-slate-950 text-white p-5 shadow-2xl space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-cyan-300">
              <GraduationCap className="h-3.5 w-3.5" />
              {title} · {streak > 0 ? `${streak}× Study Streak` : 'Study Challenge'}
            </p>
            <h3 className="font-display text-base font-extrabold text-white mt-0.5">{rewardLabel}</h3>
          </div>
          <button
            type="button"
            onClick={() => {
              playTap();
              onClose();
            }}
            aria-label="Close study challenge"
            className="h-8 w-8 rounded-xl bg-slate-800 hover:bg-slate-700 flex items-center justify-center shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Subject Quick-Switch */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 madss-no-scrollbar">
          {CHALLENGE_SUBJECTS.map((subj) => (
            <button
              key={subj}
              type="button"
              onClick={() => {
                playTap();
                setSubject(subj);
                loadQuestion(subj, usedStems);
              }}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap shrink-0 transition-colors ${
                subject === subj
                  ? 'bg-cyan-400 text-slate-950'
                  : 'bg-slate-900 border border-slate-700 text-slate-300 hover:border-cyan-500/60'
              }`}
            >
              {subj}
            </button>
          ))}
        </div>

        {/* Question Body */}
        <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-4 space-y-3">
          <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-400">
            <span>{question.subject}</span>
            <span>{question.grade}</span>
          </div>
          <p className="text-sm sm:text-base font-bold leading-snug text-white">
            {question.question}
          </p>

          <div className="grid grid-cols-1 gap-2">
            {question.options.map((opt, idx) => {
              const picked = selectedIdx === idx;
              const right = idx === question.correctIndex;
              let btnCls =
                'bg-slate-950 border-slate-700 hover:border-cyan-400 text-slate-100';
              if (answered) {
                if (right) {
                  btnCls = 'bg-emerald-600/25 border-emerald-400 text-emerald-200';
                } else if (picked) {
                  btnCls = 'bg-rose-600/25 border-rose-400 text-rose-200';
                } else {
                  btnCls = 'bg-slate-950/50 border-slate-800 text-slate-500';
                }
              }
              return (
                <button
                  key={`${question.id}-${idx}`}
                  type="button"
                  disabled={answered}
                  onClick={() => handleChoose(idx)}
                  className={`min-h-[44px] px-3.5 py-2 rounded-xl border text-left text-xs font-bold flex items-center justify-between gap-2 transition-colors ${btnCls}`}
                >
                  <span>{opt}</span>
                  {answered && right && <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* Explanation & Action */}
        {answered && (
          <div
            className={`rounded-2xl border p-3 text-xs space-y-2 ${
              isCorrect
                ? 'bg-emerald-950/60 border-emerald-500/45 text-emerald-200'
                : 'bg-amber-950/55 border-amber-500/45 text-amber-200'
            }`}
          >
            <p className="font-semibold flex items-start gap-1.5">
              <Lightbulb className="h-4 w-4 shrink-0 mt-0.5 text-amber-300" />
              <span>{question.explanation}</span>
            </p>
            <div className="flex items-center gap-2 pt-1">
              {isCorrect ? (
                <button
                  type="button"
                  onClick={handleClaim}
                  className="flex-1 min-h-[40px] px-4 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 text-slate-950 text-xs font-black inline-flex items-center justify-center gap-1.5 shadow-lg"
                >
                  <Zap className="h-4 w-4 fill-slate-950" />
                  Claim Boost (+{15 + Math.min(20, streak * 5)} XP)
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    playTap();
                    loadQuestion(subject, usedStems);
                  }}
                  className="flex-1 min-h-[40px] px-4 rounded-xl bg-amber-400 text-slate-950 text-xs font-black inline-flex items-center justify-center gap-1.5"
                >
                  <Sparkles className="h-4 w-4" />
                  Try Next Question
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

interface EduKnowledgeBarProps {
  titleOrCategory: string;
  boostUnlocked: boolean;
  onUnlockBoost: (xpEarned: number) => void;
}

export function EduKnowledgeBar({
  titleOrCategory,
  boostUnlocked,
  onUnlockBoost,
}: EduKnowledgeBarProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const info = useMemo(() => getEduDomainForGame(titleOrCategory), [titleOrCategory]);

  return (
    <>
      <div className="rounded-2xl bg-indigo-50/90 dark:bg-slate-900/95 border border-indigo-200/80 dark:border-cyan-500/35 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <div className="h-8 w-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
            <BookOpen className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-extrabold text-indigo-800 dark:text-cyan-300 truncate">
              {info.subject} · {info.skillLabel}
            </p>
            <p className="text-[11px] text-slate-600 dark:text-slate-300 truncate">
              {info.fact}
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={boostUnlocked}
          onClick={() => setModalOpen(true)}
          className={`min-h-[36px] px-3 rounded-xl text-[11px] font-extrabold inline-flex items-center gap-1.5 shrink-0 transition ${
            boostUnlocked
              ? 'bg-emerald-500/20 border border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
              : 'madss-gradient text-white shadow-sm hover:brightness-110'
          }`}
        >
          <Zap className="h-3.5 w-3.5" />
          {boostUnlocked ? '2× Study Boost Active' : 'Study Boost (2× XP)'}
        </button>
      </div>

      <EduChallengeModal
        open={modalOpen}
        title={`${info.subject} Study Boost`}
        rewardLabel="Answer 1 question right to activate 2× Game XP & Bonus Rewards!"
        defaultSubject={info.subject}
        onClose={() => setModalOpen(false)}
        onSolved={(xp) => onUnlockBoost(xp)}
      />
    </>
  );
}
