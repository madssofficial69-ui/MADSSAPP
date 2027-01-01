import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Award,
  Bot,
  CheckCircle2,
  Coins,
  Flame,
  Gamepad2,
  Layers,
  Lightbulb,
  Music2,
  Palette,
  RefreshCw,
  RotateCw,
  ShoppingBag,
  Shuffle,
  Sparkles,
  Timer,
  Trophy,
  Wrench,
  XCircle,
  Zap,
} from 'lucide-react';
import { collection, limit, onSnapshot, query, where } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { useAuth } from '../contexts/AuthContext';
import { AvatarBadge } from '../components/AvatarBadge';
import { MemberProfileModal } from '../components/MemberProfileModal';
import { MemberBadgeChips } from '../components/DeveloperBadge';
import { BandMusicStudio } from '../components/BandMusicStudio';
import { CreativeStudio } from '../components/CreativeStudio';
import { EduGamesHub } from '../components/EduGamesHub';
import { RewardsShopPanel } from '../components/RewardsShopPanel';
import { StudyToolkitPanel } from '../components/StudyToolkitPanel';
import { getRankForXp } from '../lib/rewards';
import { logHistoryEvent } from '../lib/activityHistory';
import { playCoin, playCorrect, playTap, playVictory, playWrong } from '../lib/sounds';
import {
  clearSeenQuizStems,
  getLocalQuizQuestions,
  loadSeenQuizStems,
  QUIZ_GRADES,
  QUIZ_SUBJECTS,
  recordSeenQuizStems,
  type QuizQuestion,
} from '../lib/quizBank';
import { generateClientFreeFlashcards, generateClientFreeQuiz } from '../lib/freeAiClient';
import type { Chat, ClassMember, FeedPost, UserProfile } from '../lib/types';

interface LearnScreenProps {
  members: ClassMember[];
  posts: FeedPost[];
  chats?: Chat[];
  onStartDmWith?: (uid: string) => void;
  onOpenAiBuddy?: () => void;
}

interface Flashcard {
  id: string;
  front: string;
  back: string;
  tip: string;
}

type LearnSubTab = 'quizzes' | 'games' | 'flashcards' | 'music' | 'studio' | 'toolkit' | 'shop' | 'leaderboard';

export function LearnScreen({ members, posts, chats = [], onStartDmWith, onOpenAiBuddy }: LearnScreenProps) {
  const {
    profile,
    privateData,
    hasUnlimitedCoins,
    canJumpLeaderboard,
    jumpLeaderboardPosition,
    awardXpAndCoins,
    consumeQuizHint,
    toggleBlockUser,
  } = useAuth();
  const uid = profile?.uid ?? '';
  const classId = profile?.classId ?? '';
  const blockedSet = useMemo(() => new Set(privateData?.blockedUserIds ?? []), [privateData?.blockedUserIds]);
  const quizHints = privateData?.quizHints ?? 0;
  const boostActive = (privateData?.xpBoostUntilMs ?? 0) > Date.now();

  const [subTab, setSubTab] = useState<LearnSubTab>(() => {
    try {
      const requested = window.sessionStorage.getItem('madss_learn_subtab') as LearnSubTab | null;
      if (requested) {
        window.sessionStorage.removeItem('madss_learn_subtab');
        return requested;
      }
    } catch {
      // ignore
    }
    return 'quizzes';
  });

  // ---------- Quiz State ----------
  const [quizSubject, setQuizSubject] = useState<string>('Science');
  const [quizGrade, setQuizGrade] = useState<string>('Grades 7-8');
  const [quizDifficulty, setQuizDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium');
  const [quizCount, setQuizCount] = useState<number>(5);
  const [aiTopic, setAiTopic] = useState('');
  const [aiQuizLoading, setAiQuizLoading] = useState(false);
  const [aiQuizError, setAiQuizError] = useState<string | null>(null);
  const [activeQuestions, setActiveQuestions] = useState<QuizQuestion[] | null>(null);
  const [qIdx, setQIdx] = useState(0);
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);
  const [eliminatedOpts, setEliminatedOpts] = useState<number[]>([]);
  const [seenCount, setSeenCount] = useState<number>(() => loadSeenQuizStems().length);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [blitzMode, setBlitzMode] = useState(false);
  const [blitzTimeLeft, setBlitzTimeLeft] = useState(15);
  const [answerHistory, setAnswerHistory] = useState<Array<{ q: QuizQuestion; picked: number | null }>>([]);
  const [quizFinished, setQuizFinished] = useState(false);
  const [rewardNote, setRewardNote] = useState<string | null>(null);

  // ---------- Flashcards State ----------
  const [fcSubject, setFcSubject] = useState('Science');
  const [fcGrade, setFcGrade] = useState('Grades 7-8');
  const [fcTopic, setFcTopic] = useState('');
  const [fcLoading, setFcLoading] = useState(false);
  const [fcError, setFcError] = useState<string | null>(null);
  const [cards, setCards] = useState<Flashcard[]>([]);
  const [fcIdx, setFcIdx] = useState(0);
  const [fcFlipped, setFcFlipped] = useState(false);
  const [fcKnown, setFcKnown] = useState<string[]>([]);
  const [fcReward, setFcReward] = useState<string | null>(null);

  // ---------- Leaderboard State ----------
  const [leaderUsers, setLeaderUsers] = useState<UserProfile[]>([]);
  const [leaderLoading, setLeaderLoading] = useState(false);
  const [leaderMetric, setLeaderMetric] = useState<'xp' | 'coins' | 'streak' | 'level'>('xp');
  const [leaderSearch, setLeaderSearch] = useState('');
  const [viewingMember, setViewingMember] = useState<ClassMember | null>(null);
  const [jumpTargetRank, setJumpTargetRank] = useState<number>(1);
  const [jumpBusy, setJumpBusy] = useState(false);
  const [jumpNotice, setJumpNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!classId || !uid) {
      setLeaderUsers([]);
      return;
    }
    setLeaderLoading(true);
    const q = query(collection(db, 'users'), where('classId', '==', classId), limit(60));
    const unsub = onSnapshot(
      q,
      (snap) => {
        setLeaderUsers(snap.docs.map((d) => d.data() as UserProfile));
        setLeaderLoading(false);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'users');
        setLeaderLoading(false);
      }
    );
    return unsub;
  }, [classId, uid]);

  const rankedUsers = useMemo(() => {
    const q = leaderSearch.trim().toLowerCase();
    return [...leaderUsers]
      .filter((u) => !q || u.displayName.toLowerCase().includes(q) || (u.grade ?? '').toLowerCase().includes(q))
      .sort((a, b) => {
        if (leaderMetric === 'coins') return (b.coins ?? 0) - (a.coins ?? 0);
        if (leaderMetric === 'streak') return (b.streak ?? 0) - (a.streak ?? 0);
        if (leaderMetric === 'level') return (b.level ?? 1) - (a.level ?? 1) || (b.xp ?? 0) - (a.xp ?? 0);
        return (b.xp ?? 0) - (a.xp ?? 0);
      });
  }, [leaderUsers, leaderMetric, leaderSearch]);

  const myRank = rankedUsers.findIndex((u) => u.uid === uid) + 1;

  // ---------- Quiz Handlers ----------
  const startLocalQuiz = () => {
    setAiQuizError(null);
    const seen = loadSeenQuizStems();
    const qs = getLocalQuizQuestions(quizSubject, quizGrade, quizCount, seen);
    recordSeenQuizStems(qs);
    setSeenCount(loadSeenQuizStems().length);
    setActiveQuestions(qs);
    setQIdx(0);
    setSelectedOpt(null);
    setEliminatedOpts([]);
    setScore(0);
    setCombo(0);
    setBlitzTimeLeft(15);
    setAnswerHistory([]);
    setQuizFinished(false);
    setRewardNote(null);
  };

  const startAiQuiz = async () => {
    setAiQuizLoading(true);
    setAiQuizError(null);
    const seen = loadSeenQuizStems();
    const subjectName = quizSubject === 'True/False' ? 'General Knowledge' : quizSubject;
    let questions: QuizQuestion[] | null = null;
    try {
      const resp = await fetch('/api/ai/quiz', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject: subjectName,
          grade: quizGrade,
          topic: aiTopic.trim(),
          difficulty: quizDifficulty,
          count: quizCount,
          excludeQuestions: seen.slice(-40),
        }),
      });
      const ct = resp.headers.get('content-type') || '';
      const data = ct.includes('application/json') ? await resp.json().catch(() => ({})) : {};
      if (resp.ok && Array.isArray(data.questions) && data.questions.length > 0) {
        questions = data.questions;
      }
    } catch {
      // use local free quiz engine below
    }

    if (!questions) {
      questions = generateClientFreeQuiz(subjectName, quizGrade, aiTopic.trim(), quizCount, seen.slice(-40));
    }

    recordSeenQuizStems(questions);
    setSeenCount(loadSeenQuizStems().length);
    setActiveQuestions(questions);
    setQIdx(0);
    setSelectedOpt(null);
    setEliminatedOpts([]);
    setScore(0);
    setCombo(0);
    setBlitzTimeLeft(15);
    setAnswerHistory([]);
    setQuizFinished(false);
    setRewardNote(null);
    setAiQuizLoading(false);
  };

  const handleUseFiftyFifty = async () => {
    if (!activeQuestions || selectedOpt !== null || eliminatedOpts.length > 0 || quizHints <= 0) return;
    const current = activeQuestions[qIdx];
    if (!current || current.options.length <= 2) return;
    const wrongIndices = current.options
      .map((_, i) => i)
      .filter((i) => i !== current.correctIndex)
      .sort(() => Math.random() - 0.5)
      .slice(0, Math.min(2, current.options.length - 2));
    try {
      const ok = await consumeQuizHint();
      if (ok) {
        playTap();
        setEliminatedOpts(wrongIndices);
      }
    } catch {
      // ignore if consume failed
    }
  };

  // 15-second Blitz timer per question
  useEffect(() => {
    if (!blitzMode || !activeQuestions || quizFinished || selectedOpt !== null) return;
    setBlitzTimeLeft(15);
    const id = window.setInterval(() => {
      setBlitzTimeLeft((t) => {
        if (t <= 1) {
          window.clearInterval(id);
          const current = activeQuestions[qIdx];
          if (current) {
            playWrong();
            setSelectedOpt(-1);
            setCombo(0);
            setAnswerHistory((prev) => [...prev, { q: current, picked: null }]);
          }
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [blitzMode, activeQuestions, qIdx, quizFinished, selectedOpt]);

  const handlePickAnswer = (idx: number) => {
    if (!activeQuestions || selectedOpt !== null || eliminatedOpts.includes(idx)) return;
    setSelectedOpt(idx);
    const current = activeQuestions[qIdx];
    setAnswerHistory((prev) => [...prev, { q: current, picked: idx }]);
    if (idx === current.correctIndex) {
      playCorrect();
      setScore((s) => s + 1);
      setCombo((c) => c + 1);
    } else {
      playWrong();
      setCombo(0);
    }
  };

  const handleNextQuestion = async () => {
    if (!activeQuestions) return;
    if (qIdx + 1 < activeQuestions.length) {
      playTap();
      setQIdx((i) => i + 1);
      setSelectedOpt(null);
      setEliminatedOpts([]);
      setBlitzTimeLeft(15);
    } else {
      setQuizFinished(true);
      playVictory();
      const blitzBonus = blitzMode ? Math.max(5, score * 3) : 0;
      const baseXp = Math.max(6, score * 11) + blitzBonus;
      const earnedCoins = Math.max(3, score * 5) + (blitzMode ? 5 : 0);
      const finalXp = boostActive ? baseXp * 2 : baseXp;
      logHistoryEvent({
        category: 'quiz',
        title: `${quizSubject}${blitzMode ? ' Blitz' : ''} Quiz (${quizGrade})`,
        subtitle: `Scored ${score} / ${activeQuestions.length}`,
        meta: `+${finalXp} XP · +${earnedCoins} Coins`,
      });
      try {
        await awardXpAndCoins(baseXp, earnedCoins);
        playCoin();
        setRewardNote(
          `+${finalXp} XP${boostActive ? ' (2× Boost!)' : ''}${blitzMode ? ' (incl. Blitz bonus)' : ''} · +${earnedCoins} Coins added!`
        );
      } catch {
        setRewardNote('Quiz complete!');
      }
    }
  };

  // ---------- Flashcards Handlers ----------
  const generateFlashcards = async () => {
    if (!fcTopic.trim() || fcLoading) return;
    setFcLoading(true);
    setFcError(null);
    setFcReward(null);
    let nextCards: Flashcard[] | null = null;
    try {
      const resp = await fetch('/api/ai/flashcards', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject: fcSubject,
          grade: fcGrade,
          topic: fcTopic.trim(),
          count: 6,
        }),
      });
      const ct = resp.headers.get('content-type') || '';
      const data = ct.includes('application/json') ? await resp.json().catch(() => ({})) : {};
      if (resp.ok && Array.isArray(data.cards) && data.cards.length > 0) {
        nextCards = data.cards;
      }
    } catch {
      // use free client flashcards fallback below
    }

    if (!nextCards) {
      nextCards = generateClientFreeFlashcards(fcTopic.trim(), 6).map((c) => ({
        id: c.id,
        front: c.front,
        back: c.back,
        tip: c.hint ?? 'Review key cause & effect.',
      }));
    }

    setCards(nextCards);
    setFcIdx(0);
    setFcFlipped(false);
    setFcKnown([]);
    setFcLoading(false);
  };

  const markCard = async (known: boolean) => {
    const current = cards[fcIdx];
    if (!current) return;
    const nextKnown = known && !fcKnown.includes(current.id) ? [...fcKnown, current.id] : fcKnown;
    setFcKnown(nextKnown);
    setFcFlipped(false);

    if (fcIdx + 1 < cards.length) {
      setFcIdx((i) => i + 1);
    } else if (known && nextKnown.length === cards.length) {
      logHistoryEvent({
        category: 'quiz',
        title: `Flashcards: ${fcTopic.trim() || fcSubject}`,
        subtitle: `Mastered all ${cards.length} cards (${fcGrade})`,
        meta: '+18 XP · +8 Coins',
      });
      try {
        await awardXpAndCoins(18, 8);
        setFcReward('Deck mastered! +18 XP · +8 Coins earned!');
      } catch {
        setFcReward('Deck mastered!');
      }
    } else {
      setFcIdx(0);
    }
  };

  const shuffleDeck = () => {
    setCards((prev) => [...prev].sort(() => Math.random() - 0.5));
    setFcIdx(0);
    setFcFlipped(false);
  };

  const openProfileForUser = (u: UserProfile) => {
    const found = members.find((m) => m.uid === u.uid);
    setViewingMember(
      found ?? {
        uid: u.uid,
        displayName: u.displayName,
        avatarId: u.avatarId,
        photoUrl: u.photoUrl,
        bannerId: u.bannerId,
        bio: u.bio,
        statusText: u.statusText,
        statusEmoji: u.statusEmoji,
        accentColor: u.accentColor,
        pronouns: u.pronouns,
        favoriteSubject: u.favoriteSubject,
        role: u.role,
        joinCode: 'MADSS',
      }
    );
  };

  return (
    <div className="max-w-4xl mx-auto space-y-5 pb-10">
      {/* Header + 5-Tab Bar */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="font-display text-2xl font-extrabold tracking-tight">Learn & Create</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Educational Games, 18 Subjects, Studio, Shop &amp; Rankings
            </p>
          </div>
          {onOpenAiBuddy && (
            <button
              type="button"
              onClick={onOpenAiBuddy}
              className="min-h-[40px] px-4 rounded-xl madss-gradient text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm hover:opacity-95"
            >
              <Bot className="h-4 w-4" />
              Ask Mork
            </button>
          )}
        </div>

        <div className="flex items-center gap-1 p-1 rounded-2xl bg-slate-100 dark:bg-slate-800/80 overflow-x-auto">
          {(
            [
              { id: 'quizzes', label: 'Quizzes', icon: Award },
              { id: 'games', label: 'Games', icon: Gamepad2 },
              { id: 'music', label: 'Music', icon: Music2 },
              { id: 'flashcards', label: 'Cards', icon: Layers },
              { id: 'studio', label: 'Studio', icon: Palette },
              { id: 'toolkit', label: 'Toolkit', icon: Wrench },
              { id: 'shop', label: 'Shop', icon: ShoppingBag },
              { id: 'leaderboard', label: 'Rankings', icon: Trophy },
            ] as const
          ).map((t) => {
            const Icon = t.icon;
            const active = subTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  playTap();
                  setSubTab(t.id);
                }}
                className={`flex-1 min-w-[72px] min-h-[40px] px-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1 transition-all whitespace-nowrap ${
                  active
                    ? 'bg-white dark:bg-slate-900 text-indigo-700 dark:text-teal-300 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* ---------- QUIZZES TAB ---------- */}
      {subTab === 'quizzes' && (
        <AnimatePresence mode="wait">
          {!activeQuestions ? (
            <motion.div
              key="quiz-setup"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-6 space-y-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="font-display text-lg font-bold">Choose Your Quiz</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Fresh questions every round · XP builds Ranks, Coins unlock Shop gear.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {boostActive && (
                    <span className="inline-flex items-center gap-1 rounded-lg bg-amber-400 text-slate-950 px-2 py-1 text-[10px] font-extrabold">
                      <Zap className="h-3 w-3" />
                      2× XP Boost
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1 rounded-lg bg-teal-50 dark:bg-teal-950/50 px-2 py-1 text-[10px] font-semibold text-teal-700 dark:text-teal-300">
                    Fresh mode · {seenCount} played
                    {seenCount > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          clearSeenQuizStems();
                          setSeenCount(0);
                          playTap();
                        }}
                        className="ml-1 underline hover:text-teal-900 dark:hover:text-teal-100"
                      >
                        Reset
                      </button>
                    )}
                  </span>
                </div>
              </div>

              <div>
                <span className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-2">
                  Subject
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {QUIZ_SUBJECTS.map((subj) => (
                    <button
                      key={subj}
                      type="button"
                      onClick={() => setQuizSubject(subj)}
                      className={`min-h-[46px] rounded-2xl text-sm font-semibold border transition-all ${
                        quizSubject === subj
                          ? 'madss-gradient text-white border-transparent shadow-sm'
                          : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-teal-600'
                      }`}
                    >
                      {subj}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-2">
                  Grade Level
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
                  {QUIZ_GRADES.map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setQuizGrade(g)}
                      className={`min-h-[40px] rounded-xl text-xs font-semibold border transition-colors ${
                        quizGrade === g
                          ? 'border-teal-500 bg-teal-50 dark:bg-teal-950/40 text-teal-800 dark:text-teal-200'
                          : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                      }`}
                    >
                      {g}
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-1 flex flex-col sm:flex-row gap-3">
                <button
                  type="button"
                  onClick={() => {
                    playTap();
                    setBlitzMode((b) => !b);
                  }}
                  className={`min-h-[48px] px-4 rounded-xl text-xs font-extrabold border inline-flex items-center justify-center gap-1.5 transition-colors ${
                    blitzMode
                      ? 'bg-rose-500 text-white border-rose-500'
                      : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  <Timer className="h-4 w-4" />
                  {blitzMode ? '15s Blitz ON (+Bonus)' : '15s Blitz Mode'}
                </button>
                <button
                  type="button"
                  onClick={startLocalQuiz}
                  className="flex-1 min-h-[48px] rounded-xl madss-gradient text-white text-sm font-semibold hover:opacity-95 transition-opacity"
                >
                  Start {blitzMode ? 'Blitz ' : 'Quick '}Quiz
                </button>
              </div>

              {/* Smarter AI Custom Topic Quiz Generator */}
              <div className="pt-5 border-t border-slate-100 dark:border-slate-800 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-xs font-semibold text-indigo-700 dark:text-teal-300">
                    <Sparkles className="h-4 w-4 text-amber-500" />
                    Generate a Custom AI Quiz
                  </span>
                  <div className="flex items-center gap-1.5">
                    {(['easy', 'medium', 'hard'] as const).map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => setQuizDifficulty(d)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold capitalize ${
                          quizDifficulty === d
                            ? 'bg-indigo-600 text-white dark:bg-teal-500 dark:text-slate-950'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        {d}
                      </button>
                    ))}
                    <select
                      aria-label="Question count"
                      value={quizCount}
                      onChange={(e) => setQuizCount(Number(e.target.value))}
                      className="rounded-lg bg-slate-100 dark:bg-slate-800 px-2 py-1 text-[11px] font-semibold"
                    >
                      <option value={5}>5 Qs</option>
                      <option value={7}>7 Qs</option>
                      <option value={10}>10 Qs</option>
                    </select>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    maxLength={80}
                    value={aiTopic}
                    onChange={(e) => setAiTopic(e.target.value)}
                    placeholder="Optional topic (e.g. Fractions, Solar System, World War II)…"
                    className="flex-1 min-h-[44px] rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 px-3.5 text-sm"
                  />
                  <button
                    type="button"
                    disabled={aiQuizLoading}
                    onClick={startAiQuiz}
                    className="min-h-[44px] rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 px-5 text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap disabled:opacity-60"
                  >
                    <Sparkles className="h-4 w-4" />
                    {aiQuizLoading ? 'Generating…' : 'Create AI Quiz'}
                  </button>
                </div>
                {aiQuizError && (
                  <div className="rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/70 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs text-rose-700 dark:text-rose-300">{aiQuizError}</p>
                    <button
                      type="button"
                      onClick={startLocalQuiz}
                      className="text-xs font-bold text-indigo-700 dark:text-teal-300 hover:underline whitespace-nowrap"
                    >
                      Play Quick Quiz
                    </button>
                  </div>
                )}
              </div>
            </motion.div>
          ) : quizFinished ? (
            <motion.div
              key="quiz-done"
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-8 text-center space-y-4"
            >
              <div className="mx-auto h-16 w-16 rounded-2xl bg-amber-100 dark:bg-amber-950/50 flex items-center justify-center">
                <Trophy className="h-8 w-8 text-amber-500" />
              </div>
              <h2 className="font-display text-2xl font-extrabold">
                You scored {score} / {activeQuestions.length}
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                {score === activeQuestions.length
                  ? 'Perfect round! Outstanding mastery.'
                  : score >= Math.ceil(activeQuestions.length * 0.7)
                    ? 'Great job! Keep that momentum going.'
                    : 'Nice practice! Review the explanations and try again.'}
              </p>
              {rewardNote && (
                <p className="text-xs font-semibold text-teal-600 dark:text-teal-400">{rewardNote}</p>
              )}
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setActiveQuestions(null)}
                  className="min-h-[44px] rounded-xl bg-slate-100 dark:bg-slate-800 px-5 text-sm font-semibold hover:bg-slate-200 dark:hover:bg-slate-700"
                >
                  Choose Another
                </button>
                <button
                  type="button"
                  onClick={startLocalQuiz}
                  className="min-h-[44px] rounded-xl madss-gradient px-5 text-sm font-semibold text-white inline-flex items-center gap-1.5"
                >
                  <RefreshCw className="h-4 w-4" />
                  Play Again
                </button>
                {onOpenAiBuddy && score < activeQuestions.length && (
                  <button
                    type="button"
                    onClick={onOpenAiBuddy}
                    className="min-h-[44px] rounded-xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 px-4 text-xs font-extrabold text-indigo-700 dark:text-teal-300 inline-flex items-center gap-1.5"
                  >
                    <Bot className="h-4 w-4" />
                    Ask Mork to Explain
                  </button>
                )}
              </div>

              {answerHistory.length > 0 && (
                <div className="pt-4 border-t border-slate-100 dark:border-slate-800 text-left space-y-2 max-h-72 overflow-y-auto">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                    Question Review ({answerHistory.length})
                  </h3>
                  {answerHistory.map((item, idx) => {
                    const right = item.picked === item.q.correctIndex;
                    return (
                      <div
                        key={item.q.id + idx}
                        className={`rounded-2xl border p-3 text-xs space-y-1 ${
                          right
                            ? 'border-emerald-200 bg-emerald-50/50 dark:border-emerald-900/50 dark:bg-emerald-950/20'
                            : 'border-rose-200 bg-rose-50/50 dark:border-rose-900/50 dark:bg-rose-950/20'
                        }`}
                      >
                        <p className="font-bold text-slate-800 dark:text-slate-100">
                          {idx + 1}. {item.q.question}
                        </p>
                        <p className={right ? 'text-emerald-700 dark:text-emerald-300 font-semibold' : 'text-rose-600 dark:text-rose-300 font-semibold'}>
                          {item.picked === null
                            ? 'Time ran out'
                            : `Your answer: ${item.q.options[item.picked]}`}
                          {!right && ` · Right: ${item.q.options[item.q.correctIndex]}`}
                        </p>
                        <p className="text-slate-600 dark:text-slate-400">{item.q.explanation}</p>
                      </div>
                    );
                  })}
                </div>
              )}
            </motion.div>
          ) : (
            (() => {
              const current = activeQuestions[qIdx];
              const pct = Math.round(((qIdx + 1) / activeQuestions.length) * 100);
              return (
                <motion.div
                  key={current.id}
                  initial={{ opacity: 0, x: 16 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -16 }}
                  className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-6 space-y-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="flex items-center gap-2">
                      <span>
                        {current.subject} · {current.grade}
                      </span>
                      {boostActive && (
                        <span className="inline-flex items-center gap-0.5 rounded-md bg-amber-400 text-slate-950 px-1.5 py-0.5 text-[10px] font-extrabold">
                          <Zap className="h-2.5 w-2.5" />
                          2× XP
                        </span>
                      )}
                    </span>
                    <div className="flex items-center gap-2">
                      {selectedOpt === null && current.options.length >= 4 && (
                        <button
                          type="button"
                          disabled={quizHints <= 0 || eliminatedOpts.length > 0}
                          onClick={handleUseFiftyFifty}
                          className="min-h-[28px] px-2.5 rounded-lg bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 text-[11px] font-bold inline-flex items-center gap-1 disabled:opacity-40"
                          title={quizHints > 0 ? 'Remove 2 wrong options' : 'Buy 50/50 Hints in the Coin Shop'}
                        >
                          <Lightbulb className="h-3 w-3" />
                          50/50 ({quizHints})
                        </button>
                      )}
                      {blitzMode && selectedOpt === null && (
                        <span className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 font-mono text-[11px] font-extrabold tabular-nums ${blitzTimeLeft <= 5 ? 'bg-rose-500 text-white' : 'bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-300'}`}>
                          <Timer className="h-3 w-3" />
                          {blitzTimeLeft}s
                        </span>
                      )}
                      <span className="font-mono tabular-nums font-semibold">
                        {qIdx + 1} / {activeQuestions.length} · Score {score}
                        {combo >= 2 ? ` · ${combo}x` : ''}
                      </span>
                    </div>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full madss-gradient rounded-full transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <h2 className="font-display text-xl font-bold leading-snug">{current.question}</h2>
                  <div className="space-y-2.5">
                    {current.options.map((opt, idx) => {
                      const answered = selectedOpt !== null;
                      const eliminated = eliminatedOpts.includes(idx);
                      const isCorrect = idx === current.correctIndex;
                      const isPicked = idx === selectedOpt;
                      let cls =
                        'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950/60 hover:border-indigo-400';
                      if (eliminated && !answered) {
                        cls = 'border-slate-200/40 dark:border-slate-800 opacity-30 line-through cursor-not-allowed';
                      } else if (answered) {
                        if (isCorrect) {
                          cls =
                            'border-teal-500 bg-teal-50 dark:bg-teal-950/40 text-teal-900 dark:text-teal-100';
                        } else if (isPicked) {
                          cls =
                            'border-rose-500 bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-100';
                        } else {
                          cls = 'border-slate-200/60 dark:border-slate-800 opacity-60';
                        }
                      }
                      return (
                        <button
                          key={idx}
                          type="button"
                          disabled={answered || eliminated}
                          onClick={() => handlePickAnswer(idx)}
                          className={`w-full min-h-[50px] rounded-2xl border px-4 py-3 text-left text-sm font-medium flex items-center justify-between gap-3 transition-colors ${cls}`}
                        >
                          <span>{opt}</span>
                          {answered && isCorrect && (
                            <CheckCircle2 className="h-5 w-5 text-teal-600 dark:text-teal-400 shrink-0" />
                          )}
                          {answered && isPicked && !isCorrect && (
                            <XCircle className="h-5 w-5 text-rose-500 shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                  {selectedOpt !== null && (
                    <div className="rounded-2xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200/80 dark:border-slate-800 p-4 space-y-3">
                      <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                        {selectedOpt === -1
                          ? "Time's up!"
                          : selectedOpt === current.correctIndex
                            ? 'Correct!'
                            : 'Not quite!'}
                      </p>
                      <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                        {current.explanation}
                      </p>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        {onOpenAiBuddy && selectedOpt !== current.correctIndex ? (
                          <button
                            type="button"
                            onClick={onOpenAiBuddy}
                            className="text-xs font-bold text-indigo-600 dark:text-teal-300 inline-flex items-center gap-1 hover:underline"
                          >
                            <Bot className="h-3.5 w-3.5" />
                            Ask Mork to explain
                          </button>
                        ) : (
                          <span />
                        )}
                        <button
                          type="button"
                          onClick={handleNextQuestion}
                          className="min-h-[40px] rounded-xl madss-gradient px-5 text-xs font-semibold text-white"
                        >
                          {qIdx + 1 < activeQuestions.length ? 'Next Question' : 'See Results'}
                        </button>
                      </div>
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => setActiveQuestions(null)}
                    className="text-xs font-medium text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                  >
                    Exit quiz
                  </button>
                </motion.div>
              );
            })()
          )}
        </AnimatePresence>
      )}

      {/* ---------- FLASHCARDS TAB ---------- */}
      {subTab === 'flashcards' && (
        <section className="space-y-5">
          <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 space-y-4">
            <div>
              <h2 className="font-display text-lg font-bold">AI Flashcard Studio</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Type any topic to create an instant interactive flip-card deck.
              </p>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <select
                value={fcSubject}
                onChange={(e) => setFcSubject(e.target.value)}
                className="min-h-[42px] rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 px-3 text-xs font-semibold"
              >
                {QUIZ_SUBJECTS.filter((s) => s !== 'True/False').map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
              <select
                value={fcGrade}
                onChange={(e) => setFcGrade(e.target.value)}
                className="min-h-[42px] rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 px-3 text-xs font-semibold"
              >
                {QUIZ_GRADES.map((g) => (
                  <option key={g} value={g}>{g}</option>
                ))}
              </select>
              <input
                type="text"
                maxLength={80}
                value={fcTopic}
                onChange={(e) => setFcTopic(e.target.value)}
                placeholder="Topic (e.g. Human Heart, Fractions)…"
                className="col-span-2 min-h-[42px] rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 px-3.5 text-sm"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={fcLoading || !fcTopic.trim()}
                onClick={generateFlashcards}
                className="min-h-[44px] px-5 rounded-xl madss-gradient text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
              >
                <Sparkles className="h-4 w-4" />
                {fcLoading ? 'Creating deck…' : 'Generate AI Flashcards'}
              </button>
              {cards.length > 0 && (
                <button
                  type="button"
                  onClick={shuffleDeck}
                  className="min-h-[44px] px-4 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <Shuffle className="h-3.5 w-3.5" />
                  Shuffle
                </button>
              )}
            </div>
            {fcError && <p className="text-xs text-rose-600 dark:text-rose-400">{fcError}</p>}
            {fcReward && <p className="text-xs font-semibold text-teal-600 dark:text-teal-400">{fcReward}</p>}
          </div>

          {cards.length > 0 && cards[fcIdx] && (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>
                  Card {fcIdx + 1} of {cards.length}
                </span>
                <span className="font-semibold text-teal-600 dark:text-teal-400">
                  Mastered: {fcKnown.length} / {cards.length}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setFcFlipped((f) => !f)}
                className={`w-full min-h-[240px] rounded-3xl p-8 text-center flex flex-col items-center justify-center gap-3 shadow-md transition-all border ${
                  fcFlipped
                    ? 'bg-white dark:bg-slate-900 border-teal-400 dark:border-teal-600'
                    : 'madss-gradient text-white border-transparent'
                }`}
              >
                <span
                  className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                    fcFlipped ? 'text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/50' : 'text-white bg-slate-950/35'
                  }`}
                >
                  {fcFlipped ? 'Answer' : 'Question · Tap to flip'}
                </span>
                <p className="font-display text-xl sm:text-2xl font-bold leading-snug max-w-xl">
                  {fcFlipped ? cards[fcIdx].back : cards[fcIdx].front}
                </p>
                {fcFlipped && cards[fcIdx].tip && (
                  <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mt-2">
                    💡 Tip: {cards[fcIdx].tip}
                  </p>
                )}
                <RotateCw className={`h-4 w-4 mt-2 ${fcFlipped ? 'text-slate-400' : 'text-white/70'}`} />
              </button>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => markCard(false)}
                  className="min-h-[46px] rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-amber-50 dark:hover:bg-amber-950/40 text-sm font-semibold text-slate-700 dark:text-slate-200"
                >
                  Review Again
                </button>
                <button
                  type="button"
                  onClick={() => markCard(true)}
                  className="min-h-[46px] rounded-2xl bg-teal-600 hover:bg-teal-500 text-sm font-semibold text-white"
                >
                  Got It! ✓
                </button>
              </div>
            </div>
          )}
        </section>
      )}

      {/* ---------- EDUCATIONAL GAMES TAB ---------- */}
      {subTab === 'games' && <EduGamesHub members={members} />}

      {/* ---------- BANDLAB-STYLE MUSIC STUDIO TAB ---------- */}
      {subTab === 'music' && (
        <BandMusicStudio members={members} chats={chats} onStartDmWith={onStartDmWith} />
      )}

      {/* ---------- CREATIVE STUDIO TAB (Poster PNG + Motion Clip WebM) ---------- */}
      {subTab === 'studio' && <CreativeStudio grade={quizGrade} />}

      {/* ---------- STUDY TOOLKIT TAB (Pomodoro, Calc, Converter, Formulas) ---------- */}
      {subTab === 'toolkit' && <StudyToolkitPanel />}

      {/* ---------- COIN SHOP & XP RANKS TAB ---------- */}
      {subTab === 'shop' && <RewardsShopPanel />}

      {/* ---------- LEADERBOARD TAB ---------- */}
      {subTab === 'leaderboard' && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold">Class Leaderboard</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Real rankings synced live from Firestore
                {myRank > 0 ? ` · You are #${myRank}` : ''}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="search"
                value={leaderSearch}
                onChange={(e) => setLeaderSearch(e.target.value)}
                placeholder="Search classmate..."
                className="h-9 px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
              />
              <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80">
                {(
                  [
                    { id: 'xp', label: 'Total XP', icon: Trophy },
                    { id: 'level', label: 'Level', icon: Award },
                    { id: 'coins', label: 'Coins', icon: Coins },
                    { id: 'streak', label: 'Streak', icon: Flame },
                  ] as const
                ).map((m) => {
                  const Icon = m.icon;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setLeaderMetric(m.id)}
                      className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1 ${
                        leaderMetric === m.id
                          ? 'bg-white dark:bg-slate-900 text-indigo-700 dark:text-teal-300 shadow-sm'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      {m.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {canJumpLeaderboard && rankedUsers.length > 0 && (
            <div className="rounded-2xl bg-gradient-to-r from-indigo-950/90 via-slate-900 to-teal-950/90 border border-cyan-400/35 p-4 text-white space-y-3 shadow-md">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Zap className="h-4 w-4 text-cyan-300" />
                  <span className="text-xs font-extrabold tracking-tight text-cyan-200">
                    Leaderboard Teleporter · Jump Anywhere to Everywhere
                  </span>
                </div>
                <span className="text-[11px] font-bold text-slate-300">
                  Current Rank: {myRank > 0 ? `#${myRank}` : 'Unranked'} / {rankedUsers.length}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={jumpBusy}
                  onClick={async () => {
                    setJumpBusy(true);
                    setJumpNotice(null);
                    try {
                      await jumpLeaderboardPosition(
                        1,
                        rankedUsers.map((u) => ({
                          uid: u.uid,
                          xp: u.xp ?? 0,
                          level: u.level ?? 1,
                          coins: u.coins ?? 0,
                          streak: u.streak ?? 0,
                        })),
                        leaderMetric
                      );
                      playVictory();
                      setJumpNotice('Jumped to #1 (Top Spot)!');
                    } catch (err) {
                      setJumpNotice(err instanceof Error ? err.message : 'Jump failed');
                    } finally {
                      setJumpBusy(false);
                    }
                  }}
                  className="min-h-[34px] px-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-[11px] font-extrabold disabled:opacity-50"
                >
                  Jump to #1 (Top)
                </button>
                <button
                  type="button"
                  disabled={jumpBusy}
                  onClick={async () => {
                    const mid = Math.max(1, Math.ceil(rankedUsers.length / 2));
                    setJumpBusy(true);
                    setJumpNotice(null);
                    try {
                      await jumpLeaderboardPosition(
                        mid,
                        rankedUsers.map((u) => ({
                          uid: u.uid,
                          xp: u.xp ?? 0,
                          level: u.level ?? 1,
                          coins: u.coins ?? 0,
                          streak: u.streak ?? 0,
                        })),
                        leaderMetric
                      );
                      playTap();
                      setJumpNotice(`Jumped to #${mid} (Middle)!`);
                    } catch (err) {
                      setJumpNotice(err instanceof Error ? err.message : 'Jump failed');
                    } finally {
                      setJumpBusy(false);
                    }
                  }}
                  className="min-h-[34px] px-3 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/35 border border-cyan-400/50 text-cyan-200 text-[11px] font-extrabold disabled:opacity-50"
                >
                  Jump to Middle (#{Math.max(1, Math.ceil(rankedUsers.length / 2))})
                </button>
                <button
                  type="button"
                  disabled={jumpBusy}
                  onClick={async () => {
                    const bottom = Math.max(1, rankedUsers.length);
                    setJumpBusy(true);
                    setJumpNotice(null);
                    try {
                      await jumpLeaderboardPosition(
                        bottom,
                        rankedUsers.map((u) => ({
                          uid: u.uid,
                          xp: u.xp ?? 0,
                          level: u.level ?? 1,
                          coins: u.coins ?? 0,
                          streak: u.streak ?? 0,
                        })),
                        leaderMetric
                      );
                      playTap();
                      setJumpNotice(`Jumped to #${bottom} (Bottom)!`);
                    } catch (err) {
                      setJumpNotice(err instanceof Error ? err.message : 'Jump failed');
                    } finally {
                      setJumpBusy(false);
                    }
                  }}
                  className="min-h-[34px] px-3 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-[11px] font-extrabold disabled:opacity-50"
                >
                  Jump to Bottom (#{rankedUsers.length})
                </button>
                <div className="flex items-center gap-1.5 ml-auto">
                  <select
                    value={Math.min(rankedUsers.length, Math.max(1, jumpTargetRank))}
                    onChange={(e) => setJumpTargetRank(Number(e.target.value) || 1)}
                    aria-label="Target leaderboard rank"
                    className="h-9 rounded-xl bg-slate-950 border border-cyan-500/40 px-2.5 text-xs font-bold text-white"
                  >
                    {rankedUsers.map((ru, i) => (
                      <option key={ru.uid} value={i + 1}>
                        #{i + 1} ({ru.displayName})
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={jumpBusy}
                    onClick={async () => {
                      const target = Math.min(rankedUsers.length, Math.max(1, jumpTargetRank));
                      setJumpBusy(true);
                      setJumpNotice(null);
                      try {
                        await jumpLeaderboardPosition(
                          target,
                          rankedUsers.map((u) => ({
                            uid: u.uid,
                            xp: u.xp ?? 0,
                            level: u.level ?? 1,
                            coins: u.coins ?? 0,
                            streak: u.streak ?? 0,
                          })),
                          leaderMetric
                        );
                        playVictory();
                        setJumpNotice(`Teleported to Rank #${target}!`);
                      } catch (err) {
                        setJumpNotice(err instanceof Error ? err.message : 'Jump failed');
                      } finally {
                        setJumpBusy(false);
                      }
                    }}
                    className="min-h-[36px] px-3.5 rounded-xl bg-gradient-to-r from-cyan-400 to-teal-400 text-slate-950 text-xs font-black disabled:opacity-50"
                  >
                    {jumpBusy ? 'Jumping…' : 'Jump Now'}
                  </button>
                </div>
              </div>
              {jumpNotice && (
                <p className="text-[11px] font-bold text-emerald-300">✓ {jumpNotice}</p>
              )}
            </div>
          )}

          {leaderLoading ? (
            <div className="space-y-2.5">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-16 rounded-2xl bg-slate-200/70 dark:bg-slate-800 animate-pulse" />
              ))}
            </div>
          ) : rankedUsers.length === 0 ? (
            <div className="rounded-3xl bg-white dark:bg-slate-900 border border-dashed border-slate-200 dark:border-slate-800 p-8 text-center text-sm text-slate-500">
              No classmates ranked yet. Complete daily missions or quizzes to appear here!
            </div>
          ) : (
            <>
              <div className="grid grid-cols-3 gap-2.5 sm:gap-4 items-end pt-2">
                {[1, 0, 2].map((rankIdx) => {
                  const user = rankedUsers[rankIdx];
                  if (!user) return <div key={rankIdx} />;
                  const val =
                    leaderMetric === 'coins'
                      ? user.coins
                      : leaderMetric === 'streak'
                        ? user.streak
                        : leaderMetric === 'level'
                          ? user.level
                          : user.xp;
                  const unit =
                    leaderMetric === 'coins' ? 'coins' : leaderMetric === 'streak' ? 'd' : leaderMetric === 'level' ? 'Lv' : 'XP';
                  const isFirst = rankIdx === 0;
                  return (
                    <button
                      key={user.uid}
                      type="button"
                      onClick={() => openProfileForUser(user)}
                      className={`rounded-3xl border p-4 text-center flex flex-col items-center transition-transform hover:-translate-y-0.5 ${
                        isFirst
                          ? 'madss-gradient text-white border-transparent shadow-md py-6'
                          : 'bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800'
                      }`}
                    >
                      <span
                        className={`text-xs font-extrabold mb-2 ${
                          isFirst ? 'rounded-full bg-slate-950/35 px-2.5 py-0.5 text-white' : 'text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        #{rankIdx + 1}
                      </span>
                      <AvatarBadge
                        name={user.displayName}
                        avatarId={user.avatarId}
                        photoUrl={user.photoUrl}
                        frameId={user.equippedFrame}
                        size={isFirst ? 'lg' : 'md'}
                        ringMode={isFirst ? 'accent' : 'none'}
                      />
                      <p className="mt-2 text-xs sm:text-sm font-bold truncate max-w-full">
                        {user.displayName}
                      </p>
                      <p
                        className={`text-xs font-mono tabular-nums mt-0.5 font-bold ${
                          isFirst ? 'text-white drop-shadow-xs' : 'text-indigo-700 dark:text-teal-300'
                        }`}
                      >
                        {leaderMetric === 'coins' && (val >= 900000000 || (user.uid === uid && hasUnlimitedCoins)) ? '∞' : val.toLocaleString()} {unit}
                      </p>
                    </button>
                  );
                })}
              </div>

              <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
                {rankedUsers.map((user, idx) => {
                  const isMe = user.uid === uid;
                  const rankTitle = getRankForXp(user.xp ?? 0).current;
                  const val =
                    leaderMetric === 'coins'
                      ? user.coins
                      : leaderMetric === 'streak'
                        ? user.streak
                        : leaderMetric === 'level'
                          ? user.level
                          : user.xp;
                  const unit =
                    leaderMetric === 'coins'
                      ? 'coins'
                      : leaderMetric === 'streak'
                        ? 'days'
                        : leaderMetric === 'level'
                          ? 'Lvl'
                          : 'XP';
                  return (
                    <button
                      key={user.uid}
                      type="button"
                      onClick={() => openProfileForUser(user)}
                      className={`w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left transition-colors ${
                        isMe
                          ? 'bg-indigo-50/75 dark:bg-indigo-950/35'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-7 text-sm font-bold font-mono tabular-nums text-slate-500 dark:text-slate-400">
                          {idx + 1}
                        </span>
                        <AvatarBadge
                          name={user.displayName}
                          avatarId={user.avatarId}
                          photoUrl={user.photoUrl}
                          frameId={user.equippedFrame}
                          statusEmoji={user.statusEmoji}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <p className="text-sm font-semibold truncate">
                              {user.displayName}
                              {isMe ? ' (You)' : ''}
                            </p>
                            <MemberBadgeChips
                              equippedBadge={user.equippedBadge}
                              isDeveloper={user.isDeveloper}
                              compact
                            />
                          </div>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {rankTitle.emoji} {rankTitle.title} · Lv {user.level}
                          </p>
                        </div>
                      </div>
                      <span className="text-sm font-bold font-mono tabular-nums text-indigo-700 dark:text-teal-300 shrink-0">
                        {leaderMetric === 'coins' && (val >= 900000000 || (isMe && hasUnlimitedCoins)) ? '∞' : val.toLocaleString()} {unit}
                      </span>
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </section>
      )}

      {/* Member Profile Modal */}
      <AnimatePresence>
        {viewingMember && (
          <MemberProfileModal
            member={viewingMember}
            posts={posts}
            isMe={viewingMember.uid === uid}
            isBlocked={blockedSet.has(viewingMember.uid)}
            onClose={() => setViewingMember(null)}
            onMessage={onStartDmWith}
            onToggleBlock={(targetUid) => {
              toggleBlockUser(targetUid).catch(() => {});
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
