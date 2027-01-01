import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BookMarked,
  BookOpen,
  Bot,
  Box,
  Check,
  Coins,
  Flame,
  FlaskConical,
  Megaphone,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { AvatarPetWidget } from '../components/AvatarPetWidget';
import { DailyPollSection } from '../components/DailyPollSection';
import { VerifiedBadge } from '../components/DeveloperBadge';
import { NewYearCountdown } from '../components/NewYearCountdown';
import {
  DEFAULT_HOME_CARD_ORDER,
  getDevicePrefs,
  subscribeDevicePrefs,
  type DevicePrefs,
} from '../lib/devicePrefs';
import { canModerate, formatCoins, getRankForXp, isNewYearDoubleXpWeek } from '../lib/rewards';
import {
  formatRoleLabel,
  getGreeting,
  getSectionOption,
  getXpIntoCurrentLevel,
  type Announcement,
  type DailyMission,
  type Homework,
} from '../lib/types';

interface HomeScreenProps {
  announcements: Announcement[];
  homework: Homework[];
  mission: DailyMission | null;
  onClaimMission: (missionId: string) => Promise<boolean>;
  onGoToChats: () => void;
  onOpenTab?: (tab: string) => void;
}

export function HomeScreen({
  announcements,
  homework,
  mission,
  onClaimMission,
  onGoToChats,
  onOpenTab,
}: HomeScreenProps) {
  const { profile, privateData, classroom, awardXpAndCoins } = useAuth();
  const isTeacher = canModerate(profile);

  const [actionError, setActionError] = useState<string | null>(null);
  const [claimingId, setClaimingId] = useState<string | null>(null);
  const [xpBreakdownOpen, setXpBreakdownOpen] = useState(false);
  const [devicePrefs, setDevicePrefs] = useState<DevicePrefs>(() => getDevicePrefs());

  useEffect(() => subscribeDevicePrefs(setDevicePrefs), []);

  const completedHwIds = useMemo(
    () => new Set(privateData?.completedHomeworkIds ?? []),
    [privateData?.completedHomeworkIds]
  );

  const pendingHomeworkCount = useMemo(
    () => homework.filter((item) => !completedHwIds.has(item.id)).length,
    [homework, completedHwIds]
  );

  const xp = profile?.xp ?? 0;
  const level = profile?.level ?? 1;
  const xpProgress = getXpIntoCurrentLevel(xp);
  const rankInfo = getRankForXp(xp);
  const newYearBoost = isNewYearDoubleXpWeek();
  const boostActive = newYearBoost || (privateData?.xpBoostUntilMs ?? 0) > Date.now();

  const missionsList = useMemo(
    () => [
      {
        id: 'read_announcement',
        title: 'Check class announcements',
        xp: 10,
        coins: 4,
        done: Boolean(mission?.checkedAnnouncements),
        claimed: Boolean(mission?.claimedIds?.includes('read_announcement')),
        tab: 'schoolwork',
      },
      {
        id: 'send_message',
        title: 'Post in a class chat',
        xp: 14,
        coins: 6,
        done: Boolean(mission?.sentMessage),
        claimed: Boolean(mission?.claimedIds?.includes('send_message')),
        tab: 'chats',
      },
      {
        id: 'finish_homework',
        title: 'Complete a homework item',
        xp: 20,
        coins: 10,
        done: Boolean(mission?.completedHomework),
        claimed: Boolean(mission?.claimedIds?.includes('finish_homework')),
        tab: 'schoolwork',
      },
    ],
    [mission]
  );

  const handleClaim = async (m: (typeof missionsList)[number]) => {
    setClaimingId(m.id);
    setActionError(null);
    try {
      const claimed = await onClaimMission(m.id);
      if (claimed) {
        await awardXpAndCoins(m.xp, m.coins);
      }
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not claim mission reward.');
    } finally {
      setClaimingId(null);
    }
  };

  const quickLaunch = [
    {
      id: 'lab',
      title: 'Science LAB',
      subtitle: 'Physics, Chemistry & Biology experiments',
      icon: FlaskConical,
      accent: 'from-cyan-600 to-teal-500',
      badge: 'Phy · Chem · Bio',
    },
    {
      id: 'schoolwork',
      title: 'School Work',
      subtitle: `${pendingHomeworkCount} homework · ${announcements.length} notices`,
      icon: BookMarked,
      accent: 'from-indigo-600 to-blue-600',
      badge: isTeacher ? 'Manage' : 'Board',
    },
    {
      id: 'learn',
      title: 'Music Studio, Games & Quizzes',
      subtitle: 'BandLab-style beat DAW, arcade & subjects',
      icon: Box,
      accent: 'from-slate-700 to-slate-900',
      badge: 'Create',
    },
    {
      id: 'ai',
      title: 'Mork AI Studio',
      subtitle: 'Chat, voice, Indian languages & media',
      icon: Bot,
      accent: 'from-emerald-600 to-cyan-600',
      badge: 'Free AI',
    },
  ];

  const cardOrder = devicePrefs.homeCardOrder.length > 0
    ? devicePrefs.homeCardOrder
    : DEFAULT_HOME_CARD_ORDER;
  const hiddenSet = new Set(devicePrefs.hiddenHomeCards);

  const sectionNodes: Record<string, React.ReactNode> = {
    hero: (
      <section
        key="hero"
        className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-blue-700 via-blue-600 to-indigo-700 border border-blue-400/50 text-white p-6 sm:p-7 shadow-lg"
      >
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5">
          <div className="min-w-0">
            <div className="text-xs sm:text-sm text-cyan-100/95 font-medium flex items-center gap-1.5 flex-wrap">
              <span>{classroom?.name || 'MADSSAPP'}</span>
              {(() => {
                const sec = getSectionOption(profile?.section);
                return (
                  <span className="inline-flex items-center gap-1 rounded-md bg-white/15 px-2 py-0.5 text-[11px] font-bold text-white">
                    <span className={`h-2 w-2 rounded-full ${sec.swatch}`} />
                    {sec.label}
                  </span>
                );
              })()}
              <span>· {formatRoleLabel(profile?.role)}</span>
            </div>
            <h1 className="mt-1 font-display text-2xl sm:text-3xl font-extrabold tracking-tight flex items-center gap-2 flex-wrap">
              <span className="truncate">{getGreeting()}, {profile?.displayName}</span>
              {profile?.isDeveloper && <VerifiedBadge compact label />}
            </h1>
            <p className="mt-1.5 text-sm text-blue-100/90">
              {pendingHomeworkCount === 0
                ? 'All caught up! Open the Science LAB or race friends in 3D.'
                : `${pendingHomeworkCount} homework ${pendingHomeworkCount === 1 ? 'task' : 'tasks'} ready inside School Work.`}
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onOpenTab?.('lab')}
              className="min-h-[44px] rounded-xl bg-white text-slate-950 hover:bg-cyan-50 px-4 py-2.5 text-sm font-bold transition-colors inline-flex items-center gap-2 whitespace-nowrap"
            >
              <FlaskConical className="h-4 w-4 text-cyan-700" />
              Open LAB
            </button>
            <button
              type="button"
              onClick={onGoToChats}
              className="min-h-[44px] rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 px-4 py-2.5 text-sm font-bold transition-colors whitespace-nowrap"
            >
              Chats
            </button>
          </div>
        </div>

        {/* XP Level Progress (click for Breakdown Modal) */}
        <button
          type="button"
          onClick={() => setXpBreakdownOpen(true)}
          className="relative z-10 mt-6 pt-5 border-t border-white/15 w-full text-left group cursor-pointer"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-blue-100 mb-2">
            <span className="font-semibold flex items-center gap-1.5">
              <span>{rankInfo.current.emoji}</span>
              <span>
                Level {level} · {rankInfo.current.title}
              </span>
              {boostActive && (
                <span className="rounded-md bg-amber-400 text-slate-950 px-1.5 py-0.5 text-[10px] font-extrabold">
                  {newYearBoost ? '🎉 2× New Year EXP' : '2× XP'}
                </span>
              )}
            </span>
            <span className="font-mono tabular-nums">
              {rankInfo.next
                ? `${xp} / ${rankInfo.next.minXp} XP to ${rankInfo.next.title}`
                : `${xpProgress} / 100 XP · Top Rank`}
            </span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-white/15 overflow-hidden">
            <div
              style={{ width: `${Math.min(100, xpProgress)}%` }}
              className="madss-xp-bar-fill h-full rounded-full bg-gradient-to-r from-amber-300 via-yellow-300 to-teal-300 transition-[width] duration-500 ease-out"
            />
          </div>
        </button>
      </section>
    ),
    countdown: <NewYearCountdown key="countdown" />,
    quick: (
      <section key="quick" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {quickLaunch.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => (onOpenTab ? onOpenTab(item.id) : onGoToChats())}
              className="group relative overflow-hidden rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/85 dark:border-slate-800 p-4 text-left hover:border-cyan-500/70 transition-colors flex flex-col justify-between min-h-[126px]"
            >
              <div className="flex items-start justify-between gap-2">
                <div className={`h-10 w-10 rounded-xl bg-gradient-to-br ${item.accent} text-white flex items-center justify-center shrink-0 shadow-xs`}>
                  <Icon className="h-5 w-5" />
                </div>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                  {item.badge}
                </span>
              </div>
              <div className="mt-3 flex items-end justify-between gap-2">
                <div className="min-w-0">
                  <h2 className="font-display text-sm font-extrabold text-slate-900 dark:text-white truncate">
                    {item.title}
                  </h2>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2">
                    {item.subtitle}
                  </p>
                </div>
                <ArrowRight className="h-4 w-4 text-slate-400 group-hover:text-cyan-600 dark:group-hover:text-cyan-300 shrink-0 transition-transform group-hover:translate-x-0.5" />
              </div>
            </button>
          );
        })}
      </section>
    ),
    notices: (
      <section key="notices" className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-medium">Total XP</span>
            <Trophy className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {xp}
          </p>
          <p className="mt-0.5 text-[10px] text-indigo-600 dark:text-indigo-400 font-semibold truncate">
            {rankInfo.current.emoji} {rankInfo.current.title}
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-medium">Coins</span>
            <Coins className="h-4 w-4 text-amber-500" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {formatCoins(profile?.coins ?? 0)}
          </p>
          <p className="mt-0.5 text-[10px] text-amber-600 dark:text-amber-400 font-semibold truncate">
            Frames, Entry FX &amp; SFX
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-medium">Streak</span>
            <Flame className="h-4 w-4 text-teal-600 dark:text-teal-400" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {profile?.streak ?? 0}{' '}
            <span className="text-sm font-medium text-slate-500 dark:text-slate-400">days</span>
          </p>
        </div>

        <button
          type="button"
          onClick={() => onOpenTab?.('schoolwork')}
          className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-cyan-500 p-4 text-left transition-colors"
        >
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-medium">School Work</span>
            <BookOpen className="h-4 w-4 text-blue-600 dark:text-blue-400" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {pendingHomeworkCount}
          </p>
          <p className="mt-0.5 text-[10px] text-blue-600 dark:text-cyan-400 font-semibold truncate flex items-center gap-1">
            <Megaphone className="h-3 w-3" /> {announcements.length} notices · Tap to open
          </p>
        </button>
      </section>
    ),
    pet: <AvatarPetWidget key="pet" />,
    missions: (
      <section
        key="missions"
        className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6"
      >
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="font-display text-lg font-bold">Daily Missions</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Complete quick steps to earn XP &amp; coins
            </p>
          </div>
          <Sparkles className="h-5 w-5 text-amber-500 shrink-0" />
        </div>

        <div className="space-y-3">
          {missionsList.map((m) => (
            <div
              key={m.id}
              className="rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/70 dark:border-slate-800 p-4 flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {m.title}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  +{m.xp} XP · +{m.coins} coins
                </p>
              </div>
              {m.claimed ? (
                <span className="shrink-0 inline-flex items-center gap-1 text-xs font-semibold text-teal-600 dark:text-teal-400">
                  <Check className="h-4 w-4" />
                  Done
                </span>
              ) : m.done ? (
                <button
                  type="button"
                  disabled={claimingId === m.id}
                  onClick={() => handleClaim(m)}
                  className="shrink-0 min-h-[38px] rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 px-3.5 text-xs font-bold transition-colors whitespace-nowrap disabled:opacity-60"
                >
                  {claimingId === m.id ? 'Saving…' : 'Claim'}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => (onOpenTab ? onOpenTab(m.tab) : onGoToChats())}
                  className="shrink-0 min-h-[38px] rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors whitespace-nowrap"
                >
                  Open
                </button>
              )}
            </div>
          ))}
        </div>
      </section>
    ),
    poll: (
      <DailyPollSection
        key="poll"
        onAskMork={onOpenTab ? (prompt) => onOpenTab('ai') : undefined}
      />
    ),
  };

  const visibleOrder = cardOrder.filter((id) => !hiddenSet.has(id) && sectionNodes[id]);

  return (
    <div className="space-y-6 pb-8">
      {actionError && (
        <div
          role="alert"
          className="rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 px-4 py-3 text-sm text-rose-700 dark:text-rose-300"
        >
          {actionError}
        </div>
      )}

      {visibleOrder.length === 0 ? (
        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-8 text-center space-y-2">
          <p className="text-sm font-bold">All Home cards are hidden</p>
          <p className="text-xs text-slate-500">Turn cards back on anytime in Settings → Home Screen Cards.</p>
          <button
            type="button"
            onClick={() => onOpenTab?.('settings')}
            className="mt-2 min-h-[38px] px-4 rounded-xl madss-gradient text-white text-xs font-bold"
          >
            Open Settings
          </button>
        </div>
      ) : (
        visibleOrder.map((id) => sectionNodes[id])
      )}
      {xpBreakdownOpen && (
        <div
          className="fixed inset-0 z-[95] bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setXpBreakdownOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="text-3xl">{rankInfo.current.emoji}</span>
                <div>
                  <h3 className="font-display text-lg font-extrabold">XP &amp; Rank Breakdown</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Level {level} · {rankInfo.current.title} · {xp.toLocaleString()} Total XP
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setXpBreakdownOpen(false)}
                className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold cursor-pointer"
              >
                Close
              </button>
            </div>

            <div className="space-y-2 text-xs">
              {[
                { label: '⚡ Current Total XP', val: `${xp.toLocaleString()} XP` },
                { label: '🪙 Wallet Coins', val: formatCoins(profile?.coins ?? 0) },
                { label: '🔥 Active Study Streak', val: `${profile?.streak ?? 0} days` },
                {
                  label: '✅ Daily Missions Completed',
                  val: `${missionsList.filter((m) => m.done).length} / ${missionsList.length}`,
                },
                { label: '🎯 Next Rank Target', val: rankInfo.next ? `${rankInfo.next.title} (${rankInfo.next.minXp} XP)` : 'Max Rank Reached!' },
                { label: '🚀 2× XP Booster', val: boostActive ? 'Active Now' : 'Inactive (Shop)' },
              ].map((row) => (
                <div
                  key={row.label}
                  className="flex items-center justify-between px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800"
                >
                  <span className="font-semibold text-slate-600 dark:text-slate-300">{row.label}</span>
                  <span className="font-black text-indigo-700 dark:text-cyan-300">{row.val}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
