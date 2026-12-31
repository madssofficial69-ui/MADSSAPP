import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BookOpen,
  Building2,
  CalendarDays,
  ChevronRight,
  Clapperboard,
  Coins,
  Compass,
  Film,
  Flame,
  Gamepad2,
  GraduationCap,
  Headphones,
  HeartPulse,
  Home,
  Hourglass,
  Lock,
  MessageCircle,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Swords,
  UserCircle,
  Volume2,
  VolumeX,
  Wallet,
  X,
} from 'lucide-react';
import { playCoin, playLevelUp, playSwitch, playTap, playVictory } from '../lib/sounds';
import { speakClean, stopSpeech } from '../lib/speech';
import { SparkLabFooter } from './SparkLabFooter';

export const NEO_TOUR_STORAGE_PREFIX = 'madss_neo_tour_done_';

export function hasCompletedNeoTour(uid?: string): boolean {
  if (!uid) return true;
  try {
    return window.localStorage.getItem(`${NEO_TOUR_STORAGE_PREFIX}${uid}`) === '1';
  } catch {
    return false;
  }
}

export function markNeoTourDone(uid?: string) {
  if (!uid) return;
  try {
    window.localStorage.setItem(`${NEO_TOUR_STORAGE_PREFIX}${uid}`, '1');
  } catch {
    // ignore
  }
}

interface TourStep {
  id: string;
  title: string;
  message: string;
  tip: string;
  mood: 'wave' | 'happy' | 'smart' | 'shield' | 'star';
  arrowDir: 'none' | 'left' | 'down' | 'up' | 'right';
  arrowLabel: string;
  targetTab?: string;
}

const TOUR_STEPS: TourStep[] = [
  {
    id: 'welcome',
    title: "Hi! I'm Mork — Your Full App Guide",
    message:
      'Welcome to MADSSAPP ("All in one, its perfect and fun!"). I can walk you through every feature step-by-step with arrows and sound — or tap "All Features" above to jump anywhere anytime.',
    tip: 'Finish this short tour to collect +50 Coins & +40 XP for free.',
    mood: 'wave',
    arrowDir: 'none',
    arrowLabel: '',
  },
  {
    id: 'home',
    title: 'Home, Streaks & Daily Missions',
    message:
      'Your Home tab shows today’s homework, school updates, streak counter, and simple daily missions. Check in once a day to earn Coins and XP.',
    tip: 'Open Home first every morning so you never lose your streak.',
    mood: 'happy',
    arrowDir: 'left',
    arrowLabel: 'Home tab',
    targetTab: 'home',
  },
  {
    id: 'neo',
    title: 'Mork AI: Chat, Talk, Images & Videos',
    message:
      'Ask Mork anything — homework steps, coding help, summaries, or translations. Use Mork Live to talk out loud, or create up to 3 free AI images and 3 free short videos every day.',
    tip: 'Pick your mood style like Bestie, Coach, Coder, or Exam Pro.',
    mood: 'smart',
    arrowDir: 'left',
    arrowLabel: 'Mork AI tab',
    targetTab: 'ai',
  },
  {
    id: 'chats',
    title: 'Private Encrypted Chats & Voice Calls',
    message:
      'Message friends 1-on-1 or in groups with automatic device-level encryption. You can also start voice calls, share photos, or turn on disappearing messages.',
    tip: 'Nobody outside your chat can read your locked messages.',
    mood: 'shield',
    arrowDir: 'down',
    arrowLabel: 'Chats tab',
    targetTab: 'chats',
  },
  {
    id: 'feed',
    title: 'Campus Feed, Join & 24-Hour Stories',
    message:
      'Share posts, polls, moods, notes, or short clips. Tap "Join" on friends to connect, and post 24-hour Stories with custom fonts, stickers, and privacy choices.',
    tip: 'Use the Privacy selector on every post or story to pick who sees it.',
    mood: 'happy',
    arrowDir: 'left',
    arrowLabel: 'Feed & Stories',
    targetTab: 'feed',
  },
  {
    id: 'learn',
    title: 'Learn Hub, Quizzes & Games',
    message:
      'Study 18 subjects with fresh quizzes (Easy, Medium, Hard & Timed Blitz), spin the Daily Lucky Wheel, play educational games, and climb up to Level 100.',
    tip: 'Spend your Coins on quiz hints, XP boosts, frames, and sound packs.',
    mood: 'star',
    arrowDir: 'left',
    arrowLabel: 'Learn Hub',
    targetTab: 'learn',
  },
  {
    id: 'video_hubs',
    title: 'Tape (1 Min) & Video (30 Min)',
    message:
      'Inside the More tab you’ll find two video hubs: Tape for fast 1-minute vertical clips, and Video for full lessons and talks up to 30 minutes long.',
    tip: 'Choose Public, Mutual Joins, or Only Me before sharing any video.',
    mood: 'happy',
    arrowDir: 'down',
    arrowLabel: 'More → Tape & Video',
    targetTab: 'more_hub',
  },
  {
    id: 'schoolwork_audio',
    title: 'School Work & Audio Briefs',
    message:
      'Open School Work inside More to check Homework, Class Announcements, Planner, and Teachers in one simple place. Audio Briefs turns topics into crisp 2-host spoken lessons.',
    tip: 'Great for keeping your Home screen clean and organized.',
    mood: 'smart',
    arrowDir: 'down',
    arrowLabel: 'More → School Work & Audio Briefs',
    targetTab: 'schoolwork',
  },
  {
    id: 'timeforge',
    title: 'Time Capsules & Focus Sounds',
    message:
      'Write Future Letters to yourself, lock them until a chosen date, and open them when the timer ends. Switch to Focus Sounds for calm rain, forest, and study timers offline.',
    tip: 'Try the "2 Min" option first to see how locking and unlocking works.',
    mood: 'shield',
    arrowDir: 'down',
    arrowLabel: 'More → Time Capsules',
    targetTab: 'timeforge',
  },
  {
    id: 'drops_boss',
    title: 'Invisible Drops & Squad Boss Raid',
    message:
      'Send a burn-after-read secret note with Invisible Drops that vanishes right after it’s opened. Team up with friends in Squad Boss Raid to beat quiz bosses together.',
    tip: 'Every correct raid answer chips down the boss HP for your whole squad.',
    mood: 'star',
    arrowDir: 'down',
    arrowLabel: 'More → Drops & Boss Raid',
    targetTab: 'secretdrops',
  },
  {
    id: 'avatar_pets_offline',
    title: 'Avatar Studio, Pets & Offline Game',
    message:
      'Open Profile & Shop to customize your avatar, care for your study pets, and unlock themes. Lose internet? Study Sprint lets you practice flashcards and mental math offline anytime.',
    tip: 'You can also launch Study Sprint directly from the More tab.',
    mood: 'happy',
    arrowDir: 'down',
    arrowLabel: 'More → Profile & Study Sprint',
    targetTab: 'more',
  },
  {
    id: 'life_school',
    title: 'School, Planner, Teachers, Wallet & Health',
    message:
      'Everything for everyday life sits neatly in More: Organization for homework, Planner for timetables, Teachers chat, Wallet for savings logs, Health for water/sleep/mood, and Search to find IDs.',
    tip: 'Check History anytime to review past Mork threads and activity.',
    mood: 'smart',
    arrowDir: 'down',
    arrowLabel: 'More Hub tools',
    targetTab: 'more_hub',
  },
  {
    id: 'settings_privacy',
    title: 'Settings: Permissions, PIN Lock & Audio',
    message:
      'In Settings you control Microphone, Camera, Notifications, Location, Clipboard, Auto-Play, Simple Motion, Sound Packs, Privacy toggles, and a simple Secret Lock PIN for your Time Capsules.',
    tip: 'You can replay this guide anytime from Settings or the More tab!',
    mood: 'shield',
    arrowDir: 'up',
    arrowLabel: 'Ready to go!',
    targetTab: 'settings',
  },
];

type GuideCategory = 'all' | 'core' | 'ai_study' | 'fun_social' | 'privacy_tools';

interface GuideFeatureCard {
  id: string;
  label: string;
  desc: string;
  category: Exclude<GuideCategory, 'all'>;
  tab: string;
  icon: React.ComponentType<{ className?: string }>;
  tone: string;
}

const ALL_FEATURES: GuideFeatureCard[] = [
  { id: 'home', label: 'Home & Missions', desc: 'Daily check-ins, streaks, tasks & updates.', category: 'core', tab: 'home', icon: Home, tone: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-300' },
  { id: 'chats', label: 'Encrypted Chats & Calls', desc: 'Private 1-on-1 & group messaging plus voice calls.', category: 'core', tab: 'chats', icon: MessageCircle, tone: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-300' },
  { id: 'feed', label: 'Feed & 24h Stories', desc: 'Posts, polls, clips, Join requests & Stories.', category: 'fun_social', tab: 'feed', icon: Sparkles, tone: 'bg-pink-50 text-pink-600 dark:bg-pink-950/60 dark:text-pink-300' },
  { id: 'search', label: 'Search & Join', desc: 'Find people by name or private User ID.', category: 'core', tab: 'search', icon: Search, tone: 'bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-300' },
  { id: 'ai', label: 'Mork AI & Live Voice', desc: 'Smart tutor, live talk, 3 images & 3 videos/day.', category: 'ai_study', tab: 'ai', icon: Sparkles, tone: 'bg-violet-50 text-violet-600 dark:bg-violet-950/60 dark:text-violet-300' },
  { id: 'schoolwork', label: 'School Work', desc: 'Homework, announcements, planner & teachers in one tab.', category: 'ai_study', tab: 'schoolwork', icon: GraduationCap, tone: 'bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-300' },
  { id: 'podcasts', label: 'Audio Briefs', desc: 'Short, natural 2-host spoken explainers.', category: 'ai_study', tab: 'podcasts', icon: Headphones, tone: 'bg-teal-50 text-teal-600 dark:bg-teal-950/60 dark:text-teal-300' },
  { id: 'learn', label: 'Learn, Quizzes & Games', desc: '18 subjects, timed blitz & educational games.', category: 'ai_study', tab: 'learn', icon: BookOpen, tone: 'bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-300' },
  { id: 'tape', label: 'Tape (1-Min Videos)', desc: 'Watch, like & share short vertical videos.', category: 'fun_social', tab: 'tape', icon: Clapperboard, tone: 'bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-300' },
  { id: 'video', label: 'Video (Up to 30 Min)', desc: 'Full lessons, tutorials & long-form videos.', category: 'fun_social', tab: 'video', icon: Film, tone: 'bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-300' },
  { id: 'bossraid', label: 'Squad Boss Raid', desc: 'Team up with friends for co-op quiz battles.', category: 'fun_social', tab: 'bossraid', icon: Swords, tone: 'bg-orange-50 text-orange-600 dark:bg-orange-950/60 dark:text-orange-300' },
  { id: 'runner', label: 'Study Sprint (Offline)', desc: 'Offline flashcards & mental math practice.', category: 'fun_social', tab: 'runner', icon: Gamepad2, tone: 'bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300' },
  { id: 'more', label: 'Avatar Studio, Pets & Shop', desc: 'Custom avatars, 10 living pets & coin shop.', category: 'fun_social', tab: 'more', icon: UserCircle, tone: 'bg-fuchsia-50 text-fuchsia-600 dark:bg-fuchsia-950/60 dark:text-fuchsia-300' },
  { id: 'timeforge', label: 'Time Capsules & Focus Sounds', desc: 'Future letters & calm offline study mixer.', category: 'privacy_tools', tab: 'timeforge', icon: Hourglass, tone: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-300' },
  { id: 'secretdrops', label: 'Invisible Drops', desc: 'Secret notes that burn right after being read.', category: 'privacy_tools', tab: 'secretdrops', icon: Flame, tone: 'bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-300' },
  { id: 'organization', label: 'Organization', desc: 'Classes, school updates & homework board.', category: 'ai_study', tab: 'organization', icon: Building2, tone: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-300' },
  { id: 'planner', label: 'Planner', desc: 'Weekly timetable, reminders & study tasks.', category: 'privacy_tools', tab: 'planner', icon: CalendarDays, tone: 'bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-300' },
  { id: 'teachers', label: 'Teachers', desc: 'Ask doubts & message educators directly.', category: 'ai_study', tab: 'teachers', icon: GraduationCap, tone: 'bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-300' },
  { id: 'wallet', label: 'Wallet', desc: 'Simple pocket-money & savings tracker.', category: 'privacy_tools', tab: 'wallet', icon: Wallet, tone: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-300' },
  { id: 'health', label: 'Health', desc: 'Track water, sleep hours & daily mood.', category: 'privacy_tools', tab: 'health', icon: HeartPulse, tone: 'bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-300' },
  { id: 'settings', label: 'Settings & Permissions', desc: 'Mic, camera, notifications, PIN lock & SFX.', category: 'privacy_tools', tab: 'settings', icon: Settings, tone: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200' },
  { id: 'pin', label: 'Secret Lock PIN', desc: 'Optional real PIN + cover notes PIN for capsules.', category: 'privacy_tools', tab: 'settings', icon: Lock, tone: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200' },
  { id: 'privacy', label: 'Privacy Shield', desc: 'Private ID, read receipts, blur & key backup.', category: 'privacy_tools', tab: 'settings', icon: ShieldCheck, tone: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-300' },
];

const CATEGORIES: Array<{ id: GuideCategory; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'core', label: 'Core' },
  { id: 'ai_study', label: 'AI & Study' },
  { id: 'fun_social', label: 'Fun & Video' },
  { id: 'privacy_tools', label: 'Privacy & Tools' },
];

function NeoCharacter({ mood }: { mood: TourStep['mood'] }) {
  const eyeColor = mood === 'shield' ? '#34d399' : mood === 'star' ? '#fbbf24' : '#38bdf8';
  return (
    <motion.div
      animate={{ y: [0, -5, 0] }}
      transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
      className="relative mx-auto h-24 w-24 shrink-0 flex items-center justify-center"
      aria-hidden="true"
    >
      <div className="absolute inset-2 rounded-full bg-gradient-to-br from-indigo-500/35 via-cyan-400/25 to-teal-400/35 blur-xl" />
      <svg viewBox="0 0 120 120" className="relative h-24 w-24 drop-shadow-md">
        <line x1="60" y1="22" x2="60" y2="10" stroke="#38bdf8" strokeWidth="4" strokeLinecap="round" />
        <motion.circle
          cx="60"
          cy="9"
          r="5"
          fill="#fbbf24"
          animate={{ scale: [1, 1.35, 1], opacity: [0.85, 1, 0.85] }}
          transition={{ duration: 1.6, repeat: Infinity }}
        />
        <rect x="13" y="48" width="10" height="22" rx="5" fill="#4f46e5" />
        <rect x="97" y="48" width="10" height="22" rx="5" fill="#4f46e5" />
        <rect x="22" y="24" width="76" height="66" rx="26" fill="url(#neoBodyGrad)" stroke="#ffffff" strokeWidth="3" />
        <rect x="31" y="37" width="58" height="36" rx="16" fill="#0f172a" />
        <motion.ellipse
          cx="47"
          cy="52"
          rx="5.5"
          ry="7"
          fill={eyeColor}
          animate={{ scaleY: [1, 1, 0.15, 1] }}
          transition={{ duration: 3.4, repeat: Infinity, times: [0, 0.88, 0.94, 1] }}
        />
        <motion.ellipse
          cx="73"
          cy="52"
          rx="5.5"
          ry="7"
          fill={eyeColor}
          animate={{ scaleY: [1, 1, 0.15, 1] }}
          transition={{ duration: 3.4, repeat: Infinity, times: [0, 0.88, 0.94, 1] }}
        />
        {mood === 'smart' ? (
          <path d="M51 64 Q60 70 69 64" stroke="#38bdf8" strokeWidth="3" fill="none" strokeLinecap="round" />
        ) : mood === 'star' ? (
          <path d="M48 62 Q60 73 72 62 Z" fill="#fbbf24" />
        ) : (
          <path d="M50 63 Q60 71 70 63" stroke="#5eead4" strokeWidth="3.2" fill="none" strokeLinecap="round" />
        )}
        {mood === 'wave' && (
          <motion.g
            style={{ originX: '104px', originY: '92px' }}
            animate={{ rotate: [0, 18, -10, 18, 0] }}
            transition={{ duration: 1.5, repeat: Infinity }}
          >
            <circle cx="105" cy="88" r="9" fill="#0ea5e9" stroke="#fff" strokeWidth="2.5" />
          </motion.g>
        )}
        <rect x="38" y="96" width="44" height="16" rx="8" fill="#1e293b" stroke="#38bdf8" strokeWidth="1.5" />
        <text x="60" y="108" textAnchor="middle" fill="#e0f2fe" fontSize="9.5" fontWeight="800" letterSpacing="1.0">
          MORK
        </text>
        <defs>
          <linearGradient id="neoBodyGrad" x1="20" y1="20" x2="100" y2="95" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#6366f1" />
            <stop offset="55%" stopColor="#0ea5e9" />
            <stop offset="100%" stopColor="#14b8a6" />
          </linearGradient>
        </defs>
      </svg>
    </motion.div>
  );
}

interface NeoTutorialModalProps {
  open: boolean;
  onClose: (completed: boolean) => void;
  onNavigateTab?: (tabId: string) => void;
  onClaimWelcomeBonus?: () => Promise<void>;
}

export function NeoTutorialModal({
  open,
  onClose,
  onNavigateTab,
  onClaimWelcomeBonus,
}: NeoTutorialModalProps) {
  const [mode, setMode] = useState<'tour' | 'directory'>('tour');
  const [stepIdx, setStepIdx] = useState(0);
  const [bonusClaimed, setBonusClaimed] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [category, setCategory] = useState<GuideCategory>('all');
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (open) {
      setMode('tour');
      setStepIdx(0);
      setCategory('all');
      setQuery('');
      setSpeaking(false);
      playLevelUp();
    } else {
      stopSpeech();
      setSpeaking(false);
    }
  }, [open]);

  const filteredFeatures = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ALL_FEATURES.filter((item) => {
      if (category !== 'all' && item.category !== category) return false;
      if (!q) return true;
      return item.label.toLowerCase().includes(q) || item.desc.toLowerCase().includes(q);
    });
  }, [category, query]);

  if (!open) return null;

  const step = TOUR_STEPS[stepIdx];
  const isFirst = stepIdx === 0;
  const isLast = stepIdx === TOUR_STEPS.length - 1;

  const toggleReadStep = () => {
    if (speaking) {
      stopSpeech();
      setSpeaking(false);
      return;
    }
    setSpeaking(true);
    void speakClean(`${step.title}. ${step.message}`, {
      onEnd: () => setSpeaking(false),
      onError: () => setSpeaking(false),
    });
  };

  const handleNext = () => {
    stopSpeech();
    setSpeaking(false);
    if (isLast) {
      playVictory();
      if (!bonusClaimed && onClaimWelcomeBonus) {
        setBonusClaimed(true);
        void onClaimWelcomeBonus().then(() => playCoin());
      }
      onClose(true);
      return;
    }
    const nextIdx = stepIdx + 1;
    setStepIdx(nextIdx);
    playSwitch();
    const nextStep = TOUR_STEPS[nextIdx];
    if (nextStep.targetTab && onNavigateTab) {
      onNavigateTab(nextStep.targetTab);
    }
  };

  const handlePrev = () => {
    if (isFirst) return;
    stopSpeech();
    setSpeaking(false);
    const prevIdx = stepIdx - 1;
    setStepIdx(prevIdx);
    playTap();
    const prevStep = TOUR_STEPS[prevIdx];
    if (prevStep.targetTab && onNavigateTab) {
      onNavigateTab(prevStep.targetTab);
    }
  };

  const handleSkip = () => {
    stopSpeech();
    setSpeaking(false);
    playTap();
    onClose(false);
  };

  const handleJumpFeature = (tab: string) => {
    stopSpeech();
    setSpeaking(false);
    playSwitch();
    if (onNavigateTab) onNavigateTab(tab);
    onClose(false);
  };

  const ArrowIcon =
    step.arrowDir === 'left'
      ? ArrowLeft
      : step.arrowDir === 'right'
        ? ArrowRight
        : step.arrowDir === 'up'
          ? ArrowUp
          : ArrowDown;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[70] bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
      >
        {/* Floating Directional Arrow Guide (Tour mode only) */}
        {mode === 'tour' && step.arrowDir !== 'none' && (
          <motion.div
            key={step.id + '-arrow'}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{
              opacity: 1,
              scale: 1,
              x: step.arrowDir === 'left' ? [0, -10, 0] : step.arrowDir === 'right' ? [0, 10, 0] : 0,
              y: step.arrowDir === 'down' ? [0, 10, 0] : step.arrowDir === 'up' ? [0, -10, 0] : 0,
            }}
            transition={{ duration: 1.1, repeat: Infinity, ease: 'easeInOut' }}
            className={`hidden md:flex items-center gap-2 fixed z-[72] px-3.5 py-2 rounded-2xl bg-amber-400 text-slate-950 text-xs font-extrabold shadow-lg ${
              step.arrowDir === 'left'
                ? 'left-64 top-1/2 -translate-y-1/2'
                : step.arrowDir === 'down'
                  ? 'bottom-20 left-1/2 -translate-x-1/2'
                  : 'top-6 right-8'
            }`}
          >
            <ArrowIcon className="h-4 w-4 shrink-0" />
            <span>{step.arrowLabel}</span>
          </motion.div>
        )}

        <motion.div
          key={mode}
          initial={{ opacity: 0, scale: 0.96, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: -8 }}
          transition={{ duration: 0.16 }}
          className={`relative w-full ${
            mode === 'directory' ? 'max-w-2xl max-h-[88vh]' : 'max-w-md max-h-[92vh]'
          } flex flex-col rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-2xl overflow-hidden`}
        >
          {/* Header Row */}
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
            <div className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-800 p-0.5">
              <button
                type="button"
                onClick={() => {
                  playTap();
                  setMode('tour');
                }}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition ${
                  mode === 'tour'
                    ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-teal-300 shadow-sm'
                    : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                Guided Tour ({stepIdx + 1}/{TOUR_STEPS.length})
              </button>
              <button
                type="button"
                onClick={() => {
                  stopSpeech();
                  setSpeaking(false);
                  playTap();
                  setMode('directory');
                }}
                className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-[11px] font-bold transition ${
                  mode === 'directory'
                    ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-teal-300 shadow-sm'
                    : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                <Compass className="h-3.5 w-3.5" />
                All Features ({ALL_FEATURES.length})
              </button>
            </div>
            <button
              type="button"
              onClick={handleSkip}
              aria-label="Close guide"
              className="inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              Skip
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          {mode === 'tour' ? (
            <div className="overflow-y-auto py-4 space-y-4">
              <div className="flex items-center justify-center relative">
                <NeoCharacter mood={step.mood} />
                <button
                  type="button"
                  onClick={toggleReadStep}
                  className={`absolute right-0 top-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-bold transition ${
                    speaking
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/60'
                  }`}
                >
                  {speaking ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
                  {speaking ? 'Stop' : 'Listen'}
                </button>
              </div>

              <div className="text-center space-y-2">
                <h2 className="font-display text-lg sm:text-xl font-extrabold tracking-tight">{step.title}</h2>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {step.message}
                </p>
                <p className="rounded-2xl bg-indigo-50 dark:bg-indigo-950/50 px-3.5 py-2 text-xs font-semibold text-indigo-700 dark:text-teal-300">
                  {step.tip}
                </p>
              </div>

              {/* Compact Progress Bar + Jump Dots */}
              <div className="flex flex-wrap items-center justify-center gap-1.5 pt-1">
                {TOUR_STEPS.map((s, idx) => (
                  <button
                    key={s.id}
                    type="button"
                    aria-label={`Go to step ${idx + 1}: ${s.title}`}
                    onClick={() => {
                      stopSpeech();
                      setSpeaking(false);
                      setStepIdx(idx);
                      playTap();
                      if (s.targetTab && onNavigateTab) onNavigateTab(s.targetTab);
                    }}
                    className={`h-2 rounded-full transition-all ${
                      idx === stepIdx
                        ? 'w-6 bg-indigo-600 dark:bg-teal-400'
                        : idx < stepIdx
                          ? 'w-2 bg-indigo-300 dark:bg-teal-700'
                          : 'w-2 bg-slate-200 dark:bg-slate-700'
                    }`}
                  />
                ))}
              </div>

              {/* Actions */}
              <div className="flex items-center gap-2 pt-1">
                {!isFirst ? (
                  <button
                    type="button"
                    onClick={handlePrev}
                    className="min-h-[44px] px-4 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold hover:bg-slate-200 dark:hover:bg-slate-700"
                  >
                    Back
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleSkip}
                    className="min-h-[44px] px-4 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                  >
                    Skip
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleNext}
                  className="flex-1 min-h-[44px] rounded-xl madss-gradient text-white text-sm font-bold inline-flex items-center justify-center gap-1.5 shadow-sm hover:opacity-95"
                >
                  {isLast ? (
                    <>
                      <Coins className="h-4 w-4 text-amber-300" />
                      Claim +50 Coins &amp; Start
                    </>
                  ) : isFirst ? (
                    <>
                      Start Tour
                      <ChevronRight className="h-4 w-4" />
                    </>
                  ) : (
                    <>
                      Next
                      <ChevronRight className="h-4 w-4" />
                    </>
                  )}
                </button>
              </div>
            </div>
          ) : (
            <div className="flex-1 min-h-0 flex flex-col pt-3 space-y-3">
              {/* Search & Category Filter */}
              <div className="space-y-2">
                <div className="relative">
                  <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search any feature (e.g. Tape, PIN, Quiz, Pets)..."
                    className="w-full min-h-[40px] pl-9 pr-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs outline-none focus:border-indigo-500"
                  />
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {CATEGORIES.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        playTap();
                        setCategory(cat.id);
                      }}
                      className={`px-3 py-1.5 rounded-xl text-[11px] font-bold transition ${
                        category === cat.id
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Feature Grid */}
              <div className="flex-1 overflow-y-auto pr-1 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {filteredFeatures.map((feat) => {
                  const Icon = feat.icon;
                  return (
                    <button
                      key={feat.id}
                      type="button"
                      onClick={() => handleJumpFeature(feat.tab)}
                      className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 hover:border-indigo-400 dark:hover:border-teal-500 p-3 flex items-start gap-2.5 text-left transition"
                    >
                      <div className={`h-9 w-9 rounded-xl flex items-center justify-center shrink-0 ${feat.tone}`}>
                        <Icon className="h-4 w-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-extrabold truncate">{feat.label}</p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug mt-0.5">
                          {feat.desc}
                        </p>
                      </div>
                      <ChevronRight className="h-4 w-4 text-slate-400 shrink-0 mt-1" />
                    </button>
                  );
                })}
                {filteredFeatures.length === 0 && (
                  <p className="sm:col-span-2 text-center py-8 text-xs text-slate-500">
                    No matching features found. Try clearing your search.
                  </p>
                )}
              </div>
            </div>
          )}

          <div className="pt-2.5 mt-2 border-t border-slate-100 dark:border-slate-800 text-center">
            <SparkLabFooter />
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
