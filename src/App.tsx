import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Ban,
  BookMarked,
  BookOpenCheck,
  Bot,
  Box,
  Building2,
  CalendarDays,
  Clapperboard,
  Compass,
  Film,
  Flame,
  FlaskConical,
  Gamepad2,
  GraduationCap,
  Headphones,
  HeartPulse,
  HelpCircle,
  History,
  Home,
  Hourglass,
  Images,
  LayoutGrid,
  LogOut,
  Menu,
  MessageCircle,
  Moon,
  Search,
  Settings,
  ShieldCheck,
  Sun,
  Swords,
  Target,
  Volume2,
  VolumeX,
  Wallet,
  WifiOff,
  X,
} from 'lucide-react';
import { ThemeProvider, useTheme } from './contexts/ThemeContext';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { DeviceProvider, useDevice } from './contexts/DeviceContext';
import { SocialProvider, useSocial } from './contexts/SocialContext';
import { GameInviteProvider, useGameInvites } from './contexts/GameInviteContext';
import { LiveMultiplayerModal } from './components/LiveMultiplayerModal';
import { QuizArenaMP } from './components/QuizArenaMP';
import { Racing3DGame } from './components/Racing3DGame';
import { Classic100Engines } from './components/Classic100Engines';
import { TwoPlayer100Engines } from './components/TwoPlayer100Engines';
import { CLASSIC_100_GAMES } from './data/classic100Catalog';
import { TWO_PLAYER_100_GAMES } from './data/twoPlayer100Catalog';
import { RightEdgeScrollRail } from './components/RightEdgeScrollRail';
import { ConfettiBurst } from './components/ConfettiBurst';
import { FpsBadge, GameViewportShell, useFpsMeter } from './components/GameViewportShell';
import { getActiveFestival } from './lib/festivals';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AvatarBadge } from './components/AvatarBadge';
import { VerifiedBadge } from './components/DeveloperBadge';
import { AdminNotificationsBell } from './components/AdminNotificationsBell';
import { clearAppConfigBannerIfDirty } from './lib/moderation';
import { SparkLabFooter } from './components/SparkLabFooter';
import { APP_LOGO_SRC, SplashScreen } from './components/SplashScreen';
import { VoiceCallOverlay } from './components/VoiceCallOverlay';
import {
  hasCompletedNeoTour,
  markNeoTourDone,
  NeoTutorialModal,
} from './components/NeoTutorialModal';
import { useClassData } from './hooks/useClassData';
import {
  installAutoSoundEffects,
  isSoundEnabled,
  playScreenSwoosh,
  playSwitch,
  setSoundEnabled,
  subscribeSoundEnabled,
} from './lib/sounds';
import {
  applyFontSizePref,
  applyReduceMotionPref,
  getDevicePrefs,
  subscribeDevicePrefs,
  triggerHaptic,
  type DevicePrefs,
} from './lib/devicePrefs';
import type { AiSavedSession } from './lib/activityHistory';
import { formatRoleLabel, getSectionOption, isMemberOnline } from './lib/types';
import { AuthScreen } from './screens/AuthScreen';
import { HomeScreen } from './screens/HomeScreen';
import { AccountSetupModal } from './components/AccountSetupModal';
import { CommandPalette } from './components/CommandPalette';
import { MorkCompanion } from './components/MorkCompanion';
import { PetBattleArena3D, type PetFightOpponent } from './components/PetBattleArena3D';

const AiBuddyScreen = lazy(() => import('./screens/AiBuddyScreen').then((m) => ({ default: m.AiBuddyScreen })));
const PlannerScreen = lazy(() => import('./screens/PlannerScreen').then((m) => ({ default: m.PlannerScreen })));
const WalletScreen = lazy(() => import('./screens/WalletScreen').then((m) => ({ default: m.WalletScreen })));
const HealthScreen = lazy(() => import('./screens/HealthScreen').then((m) => ({ default: m.HealthScreen })));
const ChatsScreen = lazy(() => import('./screens/ChatsScreen').then((m) => ({ default: m.ChatsScreen })));
const TeachersScreen = lazy(() => import('./screens/TeachersScreen').then((m) => ({ default: m.TeachersScreen })));
const FeedScreen = lazy(() => import('./screens/FeedScreen').then((m) => ({ default: m.FeedScreen })));
const LearnScreen = lazy(() => import('./screens/LearnScreen').then((m) => ({ default: m.LearnScreen })));
const SearchScreen = lazy(() => import('./screens/SearchScreen').then((m) => ({ default: m.SearchScreen })));
const MoreScreen = lazy(() => import('./screens/MoreScreen').then((m) => ({ default: m.MoreScreen })));
const MoreHubScreen = lazy(() => import('./screens/MoreHubScreen').then((m) => ({ default: m.MoreHubScreen })));
const TapeScreen = lazy(() => import('./screens/TapeScreen').then((m) => ({ default: m.TapeScreen })));
const VideoScreen = lazy(() => import('./screens/VideoScreen').then((m) => ({ default: m.VideoScreen })));
const TimeForgeScreen = lazy(() => import('./screens/TimeForgeScreen').then((m) => ({ default: m.TimeForgeScreen })));
const OfflineGame = lazy(() => import('./components/OfflineGame').then((m) => ({ default: m.OfflineGame })));
const SecretDropsScreen = lazy(() => import('./screens/SecretDropsScreen').then((m) => ({ default: m.SecretDropsScreen })));
const BossRaidScreen = lazy(() => import('./screens/BossRaidScreen').then((m) => ({ default: m.BossRaidScreen })));
const PodcastStudio = lazy(() => import('./components/PodcastStudio').then((m) => ({ default: m.PodcastStudio })));
const HistoryScreen = lazy(() => import('./screens/HistoryScreen').then((m) => ({ default: m.HistoryScreen })));
const SettingsScreen = lazy(() => import('./screens/SettingsScreen').then((m) => ({ default: m.SettingsScreen })));
const OrganizationScreen = lazy(() => import('./screens/OrganizationScreen').then((m) => ({ default: m.OrganizationScreen })));
const FocusHabitsScreen = lazy(() => import('./screens/FocusHabitsScreen').then((m) => ({ default: m.FocusHabitsScreen })));
const GalleryScreen = lazy(() => import('./screens/GalleryScreen').then((m) => ({ default: m.GalleryScreen })));
const FutureLabScreen = lazy(() => import('./screens/FutureLabScreen').then((m) => ({ default: m.FutureLabScreen })));
const ScienceLabScreen = lazy(() => import('./components/ScienceLabScreen').then((m) => ({ default: m.ScienceLabScreen })));
const SchoolWorkScreen = lazy(() => import('./screens/SchoolWorkScreen').then((m) => ({ default: m.SchoolWorkScreen })));
const SchoolEssentialsScreen = lazy(() => import('./screens/SchoolEssentialsScreen').then((m) => ({ default: m.SchoolEssentialsScreen })));
const AdminScreen = lazy(() => import('./screens/AdminScreen').then((m) => ({ default: m.AdminScreen })));

type TabId =
  | 'home'
  | 'organization'
  | 'ai'
  | 'lab'
  | 'schoolwork'
  | 'schoolessentials'
  | 'planner'
  | 'learn'
  | 'wallet'
  | 'health'
  | 'chats'
  | 'teachers'
  | 'feed'
  | 'search'
  | 'history'
  | 'settings'
  | 'more_hub'
  | 'gallery'
  | 'futurelab'
  | 'tape'
  | 'video'
  | 'timeforge'
  | 'runner'
  | 'secretdrops'
  | 'bossraid'
  | 'habits'
  | 'podcasts'
  | 'admin'
  | 'more';

// Clean primary desktop navigation (everything else lives neatly inside "More")
const PRIMARY_NAV_ITEMS: { id: TabId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'ai', label: 'Mork', icon: Bot },
  { id: 'schoolessentials', label: 'School Essentials', icon: GraduationCap },
  { id: 'lab', label: 'LAB', icon: FlaskConical },
  { id: 'schoolwork', label: 'School Work', icon: BookMarked },
  { id: 'chats', label: 'Chats', icon: MessageCircle },
  { id: 'feed', label: 'Feed', icon: Compass },
  { id: 'learn', label: 'Learn', icon: BookOpenCheck },
  { id: 'more_hub', label: 'More', icon: LayoutGrid },
];

const MOBILE_PRIMARY_TABS: { id: TabId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'schoolessentials', label: 'School', icon: GraduationCap },
  { id: 'lab', label: 'LAB', icon: FlaskConical },
  { id: 'learn', label: 'Learn', icon: BookOpenCheck },
  { id: 'chats', label: 'Chats', icon: MessageCircle },
];

const MOBILE_MORE_ITEMS: { id: TabId; label: string; desc: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'feed', label: 'Feed', desc: 'Posts, stories & campus buzz', icon: Compass },
  { id: 'schoolwork', label: 'School Work', desc: 'Homework & announcements', icon: BookMarked },
  { id: 'ai', label: 'Mork Studio', desc: 'Full AI chat, voice & art', icon: Bot },
  { id: 'gallery', label: 'My Gallery', desc: 'Posts, Momentos, Moods & Cards', icon: Images },
  { id: 'futurelab', label: 'Coach Studio', desc: 'Study coach, focus & notes', icon: GraduationCap },
  { id: 'habits', label: 'Focus & Habits', desc: 'Streaks & focus ring', icon: Target },
  { id: 'runner', label: 'Study Sprint', desc: 'Offline flashcards & math', icon: Gamepad2 },
  { id: 'secretdrops', label: 'Secret Drops', desc: 'Burn-after-read ink', icon: Flame },
  { id: 'bossraid', label: 'Boss Raid', desc: 'Co-op squad battles', icon: Swords },
  { id: 'podcasts', label: 'Audio Briefs', desc: 'Crisp 2-host lessons', icon: Headphones },
  { id: 'tape', label: 'Tape', desc: '1-min vertical videos', icon: Clapperboard },
  { id: 'video', label: 'Video', desc: 'Long videos (max 30m)', icon: Film },
  { id: 'timeforge', label: 'Time Capsules', desc: 'Future letters & sounds', icon: Hourglass },
  { id: 'organization', label: 'Organization', desc: 'Schools & classes', icon: Building2 },
  { id: 'planner', label: 'Planner', desc: 'Timetable & tasks', icon: CalendarDays },
  { id: 'teachers', label: 'Teachers', desc: 'Talk to educators', icon: GraduationCap },
  { id: 'search', label: 'Search', desc: 'Find IDs & join', icon: Search },
  { id: 'wallet', label: 'Wallet', desc: 'Money & savings list', icon: Wallet },
  { id: 'health', label: 'Health', desc: 'Water, sleep & mood', icon: HeartPulse },
  { id: 'history', label: 'History', desc: 'Mork chats & activity', icon: History },
  { id: 'settings', label: 'Settings', desc: 'Permissions, PIN & SFX', icon: Settings },
  { id: 'more', label: 'Profile', desc: 'Character, pets & packs', icon: Menu },
];

const MORE_CHILD_TABS = new Set<TabId>([
  'more_hub',
  'schoolwork',
  'gallery',
  'futurelab',
  'habits',
  'runner',
  'secretdrops',
  'bossraid',
  'podcasts',
  'tape',
  'video',
  'timeforge',
  'organization',
  'planner',
  'teachers',
  'search',
  'wallet',
  'health',
  'history',
  'settings',
  'admin',
  'more',
]);

function AuthenticatedShell() {
  const { profile, privateData, classroom, isAdmin, awardXpAndCoins } = useAuth();
  const { follow, call } = useSocial();
  const { inviteModal, openInviteModal, closeInviteModal, activeLiveMatch, closeLiveMatch } = useGameInvites();
  const { isDark, toggleTheme } = useTheme();
  const device = useDevice();
  const [activeTab, setActiveTab] = useState<TabId>('home');
  const [moreDrawerOpen, setMoreDrawerOpen] = useState(false);
  const [dmTargetUid, setDmTargetUid] = useState<string | null>(null);
  const [restoreAiSession, setRestoreAiSession] = useState<AiSavedSession | null>(null);
  const [soundOn, setSoundOn] = useState<boolean>(() => isSoundEnabled());
  const [tourOpen, setTourOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [morkPrompt, setMorkPrompt] = useState<string | null>(null);
  const [tabHiddenBlur, setTabHiddenBlur] = useState(false);
  const [petFightModal, setPetFightModal] = useState<{ open: boolean; opponent: PetFightOpponent | null }>({
    open: false,
    opponent: null,
  });
  const pendingFollowCount = follow.incomingPending.length;

  useEffect(() => {
    const onOpenPetFight = (e: Event) => {
      const detail = (e as CustomEvent<PetFightOpponent | null>).detail ?? null;
      setPetFightModal({ open: true, opponent: detail });
    };
    window.addEventListener('madss:open-pet-fight', onOpenPetFight);
    return () => window.removeEventListener('madss:open-pet-fight', onOpenPetFight);
  }, []);
  const {
    members,
    announcements,
    homework,
    chats,
    stories,
    moodNotes,
    posts,
    unreadByChatId,
    unreadChatsCount,
    mission,
    loading,
    error,
    markMissionStep,
    claimMissionReward,
    markChatRead,
    sendDirectMessageToUser,
    sendMessageToChat,
  } = useClassData();

  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [devicePrefs, setDevicePrefs] = useState<DevicePrefs>(() => getDevicePrefs());
  const [levelUpBurst, setLevelUpBurst] = useState(0);
  const lastLevelRef = useRef<number | null>(null);
  const globalFps = useFpsMeter(devicePrefs.showGlobalFps);

  const bannerCleanupRanRef = useRef(false);
  useEffect(() => subscribeSoundEnabled(setSoundOn), []);
  useEffect(() => subscribeDevicePrefs(setDevicePrefs), []);
  useEffect(() => {
    if (!isAdmin || bannerCleanupRanRef.current) return;
    bannerCleanupRanRef.current = true;
    clearAppConfigBannerIfDirty().catch(() => {});
  }, [isAdmin]);

  useEffect(() => {
    if (!profile?.uid) return;
    const lvl = profile.level ?? 1;
    if (lastLevelRef.current === null) {
      lastLevelRef.current = lvl;
      return;
    }
    if (lvl > lastLevelRef.current) {
      lastLevelRef.current = lvl;
      setLevelUpBurst((n) => n + 1);
    } else if (lvl < lastLevelRef.current) {
      lastLevelRef.current = lvl;
    }
  }, [profile?.uid, profile?.level]);
  useEffect(() => {
    const onShortcut = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((p) => !p);
      }
    };
    window.addEventListener('keydown', onShortcut);
    return () => window.removeEventListener('keydown', onShortcut);
  }, []);
  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  // Auto-open interactive Mork tutorial for first-time users (with Skip button inside)
  useEffect(() => {
    if (!profile?.uid) return;
    if (!hasCompletedNeoTour(profile.uid)) {
      const t = window.setTimeout(() => setTourOpen(true), 600);
      return () => window.clearTimeout(t);
    }
  }, [profile?.uid]);

  // Privacy Screen Guard: blur app content when browser tab loses focus
  const guardEnabled = Boolean(privateData?.blurOnInactiveTab);
  useEffect(() => {
    if (!guardEnabled) {
      setTabHiddenBlur(false);
      return;
    }
    const onBlur = () => setTabHiddenBlur(true);
    const onFocus = () => setTabHiddenBlur(false);
    const onVis = () => setTabHiddenBlur(document.hidden);
    window.addEventListener('blur', onBlur);
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [guardEnabled]);

  const onlineCount = Math.max(
    profile ? 1 : 0,
    members.filter((m) => isMemberOnline(m, nowMs)).length
  );

  const switchTab = (tab: TabId) => {
    playSwitch();
    playScreenSwoosh();
    triggerHaptic(8);
    try {
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    } catch {
      // ignore scroll errors
    }
    setActiveTab(tab);
    setMoreDrawerOpen(false);
  };

  const handleStartDmWith = (targetUid: string) => {
    setDmTargetUid(targetUid);
    switchTab('chats');
  };

  const handleCloseTour = () => {
    if (profile?.uid) markNeoTourDone(profile.uid);
    setTourOpen(false);
  };

  const handleClaimWelcomeBonus = async () => {
    if (!profile?.uid) return;
    const key = `madss_neo_bonus_${profile.uid}`;
    try {
      if (window.localStorage.getItem(key) === '1') return;
      window.localStorage.setItem(key, '1');
    } catch {
      return;
    }
    await awardXpAndCoins(40, 50).catch(() => {});
  };

  return (
    <div
      data-layout={device.deviceType}
      className="madss-app-shell min-h-[100dvh] bg-[#f5f7fb] dark:bg-[#070b14] text-slate-900 dark:text-slate-100 flex"
    >
      {/* Optional global top-left FPS bar */}
      {devicePrefs.showGlobalFps && (
        <div className="fixed top-2 left-2 z-[120] pointer-events-none">
          <FpsBadge fps={globalFps} />
        </div>
      )}

      {/* Celebratory confetti burst on level-up */}
      <ConfettiBurst active={levelUpBurst > 0} onDone={() => setLevelUpBurst(0)} />

      {/* Privacy Guard Overlay */}
      {tabHiddenBlur && (
        <div className="fixed inset-0 z-[90] bg-slate-950/96 flex flex-col items-center justify-center text-white p-6 text-center pointer-events-none">
          <p className="font-display text-xl font-extrabold">MADSSAPP Privacy Guard</p>
          <p className="text-xs text-slate-300 mt-1">Content hidden while window is inactive.</p>
        </div>
      )}

      {/* Simplified Desktop Sidebar Rail */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-slate-200/80 dark:border-slate-800/85 bg-white dark:bg-[#0b1120] z-30">
        <div className="px-5 py-5 flex items-center gap-3 border-b border-slate-100 dark:border-slate-800/80">
          <div className="h-9 w-9 rounded-[24%] overflow-hidden bg-[#0a1d4f] shadow-sm shrink-0">
            <img
              src={APP_LOGO_SRC}
              alt="MADSSAPP logo"
              width={36}
              height={36}
              className="h-full w-full object-cover scale-[1.16]"
            />
          </div>
          <div className="min-w-0">
            <span className="font-display text-lg font-extrabold tracking-tight block leading-tight">MADSSAPP</span>
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 tabular-nums">
              {onlineCount} online
            </span>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1.5 overflow-y-auto">
          {PRIMARY_NAV_ITEMS.map((tab) => {
            const Icon = tab.icon;
            const active =
              activeTab === tab.id || (tab.id === 'more_hub' && MORE_CHILD_TABS.has(activeTab));
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => switchTab(tab.id)}
                className={`w-full min-h-[44px] px-3.5 rounded-xl flex items-center justify-between gap-3 text-sm font-semibold transition-colors ${
                  active
                    ? 'madss-gradient text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="h-4.5 w-4.5" />
                  <span>{tab.label}</span>
                </span>
                {tab.id === 'chats' && unreadChatsCount > 0 && (
                  <span
                    className={`min-w-[20px] h-5 px-1.5 rounded-full text-[11px] font-bold flex items-center justify-center tabular-nums ${
                      active ? 'bg-amber-400 text-slate-950' : 'bg-teal-600 text-white'
                    }`}
                  >
                    {unreadChatsCount}
                  </span>
                )}
                {tab.id === 'more_hub' && pendingFollowCount > 0 && (
                  <span
                    className={`min-w-[20px] h-5 px-1.5 rounded-full text-[11px] font-bold flex items-center justify-center tabular-nums ${
                      active ? 'bg-amber-400 text-slate-950' : 'bg-rose-500 text-white'
                    }`}
                  >
                    {pendingFollowCount}
                  </span>
                )}
              </button>
            );
          })}

          <div className="pt-4 mt-4 border-t border-slate-100 dark:border-slate-800/80 space-y-1">
            <p className="px-3.5 pb-1 text-[11px] font-medium text-slate-400 dark:text-slate-500">
              Vault, 3D &amp; Watch
            </p>
            <button
              type="button"
              onClick={() => switchTab('gallery')}
              className={`w-full min-h-[40px] px-3.5 rounded-xl flex items-center gap-3 text-sm font-semibold transition-colors ${
                activeTab === 'gallery'
                  ? 'madss-gradient text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80'
              }`}
            >
              <Images className="h-4 w-4" />
              <span>My Gallery</span>
            </button>
            <button
              type="button"
              onClick={() => switchTab('futurelab')}
              className={`w-full min-h-[40px] px-3.5 rounded-xl flex items-center gap-3 text-sm font-semibold transition-colors ${
                activeTab === 'futurelab'
                  ? 'bg-violet-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80'
              }`}
            >
              <GraduationCap className="h-4 w-4" />
              <span>Coach Studio</span>
            </button>
            <button
              type="button"
              onClick={() => switchTab('tape')}
              className={`w-full min-h-[40px] px-3.5 rounded-xl flex items-center gap-3 text-sm font-semibold transition-colors ${
                activeTab === 'tape'
                  ? 'bg-rose-500 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80'
              }`}
            >
              <Clapperboard className="h-4 w-4" />
              <span>Short Clips</span>
            </button>
            <button
              type="button"
              onClick={() => switchTab('video')}
              className={`w-full min-h-[40px] px-3.5 rounded-xl flex items-center gap-3 text-sm font-semibold transition-colors ${
                activeTab === 'video'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80'
              }`}
            >
              <Film className="h-4 w-4" />
              <span>Videos</span>
            </button>
          </div>
        </nav>

        <div className="p-3 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
          {isAdmin && (
            <button
              type="button"
              onClick={() => switchTab('admin')}
              className={`w-full min-h-[38px] px-3 rounded-xl flex items-center justify-center gap-1.5 text-xs font-extrabold transition-colors ${
                activeTab === 'admin'
                  ? 'bg-amber-500 text-slate-950 shadow-sm'
                  : 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-400/50 hover:bg-amber-500/25'
              }`}
            >
              <ShieldCheck className="h-4 w-4" />
              Admin Console
            </button>
          )}
          <AdminNotificationsBell />
          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            className="w-full min-h-[36px] px-3 rounded-xl flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-[#070b14] border border-slate-200/80 dark:border-slate-800 hover:border-cyan-500/60 transition-colors"
          >
            <span className="inline-flex items-center gap-1.5">
              <Search className="h-3.5 w-3.5 text-cyan-500" />
              Quick Jump
            </span>
            <span className="font-mono text-[10px] text-slate-400">⌘K</span>
          </button>

          <button
            type="button"
            onClick={() => setTourOpen(true)}
            className="w-full min-h-[36px] px-3 rounded-xl flex items-center justify-center gap-1.5 text-xs font-semibold text-indigo-600 dark:text-teal-300 bg-indigo-50/80 dark:bg-indigo-950/40 hover:bg-indigo-100 dark:hover:bg-indigo-950/70 transition-colors"
          >
            <HelpCircle className="h-3.5 w-3.5" />
            Mork Guide
          </button>

          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={toggleTheme}
              className="min-h-[36px] px-2.5 rounded-xl flex items-center justify-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-950/70 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              {isDark ? <Moon className="h-3.5 w-3.5 text-teal-400" /> : <Sun className="h-3.5 w-3.5 text-amber-500" />}
              <span>{isDark ? 'Dark' : 'Light'}</span>
            </button>
            <button
              type="button"
              onClick={() => setSoundEnabled(!soundOn)}
              className="min-h-[36px] px-2.5 rounded-xl flex items-center justify-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-950/70 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              {soundOn ? <Volume2 className="h-3.5 w-3.5 text-teal-500" /> : <VolumeX className="h-3.5 w-3.5 text-slate-400" />}
              <span>{soundOn ? 'Sound' : 'Muted'}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => switchTab('more')}
            className="w-full p-2.5 rounded-2xl bg-slate-50 dark:bg-slate-950/70 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2.5 text-left transition-colors"
          >
            <AvatarBadge
              name={profile?.displayName ?? 'U'}
              avatarId={profile?.avatarId}
              photoUrl={profile?.photoUrl}
              statusEmoji={profile?.statusEmoji}
              isOnline
              size="sm"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <p className="text-xs font-bold truncate">{profile?.displayName}</p>
                {profile?.isDeveloper && <VerifiedBadge compact />}
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {getSectionOption(profile?.section).label} · {formatRoleLabel(profile?.role)}
              </p>
            </div>
          </button>
        </div>
      </aside>

      {/* Main Content Wrapper */}
      <div className="flex-1 lg:pl-64 flex flex-col min-h-[100dvh] min-w-0">
        {/* Compact Mobile / Tablet Top Bar */}
        <header
          className={`lg:hidden sticky top-0 z-30 pt-safe px-safe bg-white dark:bg-[#0b1120] border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between ${
            device.isCompactHeight ? 'h-12 px-3' : device.isTablet ? 'h-16 px-6' : 'h-14 px-4'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-[24%] overflow-hidden bg-[#0a1d4f] shadow-xs">
              <img
                src={APP_LOGO_SRC}
                alt="MADSSAPP"
                width={32}
                height={32}
                className="h-full w-full object-cover scale-[1.16]"
              />
            </div>
            <span className="font-display text-base font-extrabold tracking-tight">MADSSAPP</span>
          </div>
          <div className="flex items-center gap-1">
            {isAdmin && (
              <button
                type="button"
                onClick={() => switchTab('admin')}
                aria-label="Open Admin Console"
                className="min-h-[34px] px-2.5 mr-0.5 flex items-center gap-1 rounded-xl bg-amber-500/20 border border-amber-400/50 text-amber-700 dark:text-amber-300 text-[11px] font-extrabold hover:bg-amber-500/30"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Admin</span>
              </button>
            )}
            <AdminNotificationsBell compact />
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              aria-label="Quick search and jump"
              className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Search className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              {isDark ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => switchTab('more')}
              aria-label="Open profile"
              className="rounded-xl ml-0.5"
            >
              <AvatarBadge
                name={profile?.displayName ?? 'U'}
                avatarId={profile?.avatarId}
                photoUrl={profile?.photoUrl}
                size="xs"
              />
            </button>
          </div>
        </header>

        {/* Main Scrollable Canvas */}
        <main
          className={`flex-1 w-full mx-auto px-safe ${
            device.isDesktop
              ? 'max-w-7xl px-6 py-6 pb-10'
              : device.isTablet
                ? 'max-w-5xl px-6 py-5 pb-[calc(var(--bottom-nav-height,4rem)+env(safe-area-inset-bottom,0px)+1.5rem)]'
                : device.isCompactHeight
                  ? 'max-w-full px-3 py-3 pb-[calc(var(--bottom-nav-height,3.25rem)+env(safe-area-inset-bottom,0px)+1rem)]'
                  : 'max-w-full px-3.5 py-4 pb-[calc(var(--bottom-nav-height,4rem)+env(safe-area-inset-bottom,0px)+1.5rem)]'
          }`}
        >
          {/* Clean Event Banner */}
          {(() => {
            const fest = getActiveFestival();
            return (
              <div
                className={`mb-4 rounded-2xl px-4 py-2.5 border border-white/15 bg-gradient-to-r ${fest.bannerGradient} bg-slate-900/5 dark:bg-slate-900/50 flex flex-wrap items-center justify-between gap-2`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="text-xl shrink-0">{fest.emoji}</span>
                  <div className="min-w-0">
                    <p className="text-xs font-black text-slate-900 dark:text-white truncate">
                      {fest.name} · <span className="text-cyan-700 dark:text-cyan-300">{fest.greeting}</span>
                    </p>
                  </div>
                </div>
                <span className="shrink-0 px-2.5 py-1 rounded-xl bg-amber-400/20 border border-amber-400/40 text-[10px] font-black text-amber-800 dark:text-amber-200">
                  {fest.xpMultiplier > 1 ? `${fest.xpMultiplier}× EXP Week` : fest.badge}
                </span>
              </div>
            );
          })()}

          <Suspense
            fallback={
              <div className="py-16 flex flex-col items-center justify-center gap-2 text-xs font-semibold text-slate-500">
                <span className="h-6 w-6 rounded-full border-2 border-indigo-200 dark:border-slate-700 border-t-indigo-600 dark:border-t-cyan-400 animate-spin" />
                Loading view…
              </div>
            }
          >
            <div
              key={activeTab}
              className={devicePrefs.reduceMotion || devicePrefs.lowEndMode ? '' : 'madss-screen-enter'}
            >
              {activeTab === 'home' && (
                <HomeScreen
                  announcements={announcements}
                  homework={homework}
                  mission={mission}
                  onClaimMission={claimMissionReward}
                  onGoToChats={() => switchTab('chats')}
                  onOpenTab={(t) => switchTab(t as TabId)}
                />
              )}
              {activeTab === 'schoolessentials' && (
                <SchoolEssentialsScreen onSelect={(target) => switchTab(target as TabId)} />
              )}
              {activeTab === 'lab' && (
                <ScienceLabScreen onAskMork={(prompt) => setMorkPrompt(prompt)} />
              )}
              {activeTab === 'schoolwork' && (
                <SchoolWorkScreen
                  announcements={announcements}
                  homework={homework}
                  mission={mission}
                  loading={loading}
                  error={error}
                  onMarkMissionStep={markMissionStep}
                />
              )}
              {activeTab === 'more_hub' && (
                <MoreHubScreen
                  pendingFollowCount={pendingFollowCount}
                  onSelect={(target) => switchTab(target as TabId)}
                  onReplayTour={() => setTourOpen(true)}
                />
              )}
              {activeTab === 'gallery' && (
                <GalleryScreen
                  posts={posts}
                  stories={stories}
                  onOpenTab={(t) => switchTab(t)}
                />
              )}
              {activeTab === 'futurelab' && <FutureLabScreen />}
              {activeTab === 'tape' && (
                <TapeScreen onBack={() => switchTab('more_hub')} onAskMork={(prompt) => setMorkPrompt(prompt)} />
              )}
              {activeTab === 'video' && (
                <VideoScreen onBack={() => switchTab('more_hub')} onAskMork={(prompt) => setMorkPrompt(prompt)} />
              )}
              {activeTab === 'timeforge' && <TimeForgeScreen />}
              {activeTab === 'runner' && (
                <div className="max-w-2xl mx-auto py-4">
                  <OfflineGame onClose={() => switchTab('more_hub')} />
                </div>
              )}
              {activeTab === 'habits' && <FocusHabitsScreen />}
              {activeTab === 'secretdrops' && <SecretDropsScreen members={members} />}
              {activeTab === 'bossraid' && <BossRaidScreen />}
              {activeTab === 'podcasts' && (
                <div className="max-w-3xl mx-auto pb-10">
                  <PodcastStudio />
                </div>
              )}
              {activeTab === 'organization' && <OrganizationScreen />}
              {activeTab === 'ai' && (
                <AiBuddyScreen
                  restoreSession={restoreAiSession}
                  onClearRestoreSession={() => setRestoreAiSession(null)}
                />
              )}
              {activeTab === 'planner' && <PlannerScreen />}
              {activeTab === 'wallet' && <WalletScreen />}
              {activeTab === 'health' && <HealthScreen />}
              {activeTab === 'chats' && (
                <ChatsScreen
                  members={members}
                  chats={chats}
                  stories={stories}
                  posts={posts}
                  unreadByChatId={unreadByChatId}
                  initialDmTargetUid={dmTargetUid}
                  onClearInitialDm={() => setDmTargetUid(null)}
                  onMarkChatRead={markChatRead}
                  onMarkMissionStep={markMissionStep}
                  onSendDirectMessage={sendDirectMessageToUser}
                  onSendToChat={sendMessageToChat}
                />
              )}
              {activeTab === 'teachers' && (
                <TeachersScreen
                  members={members}
                  announcements={announcements}
                  onStartDmWith={handleStartDmWith}
                  onSendDirectMessage={sendDirectMessageToUser}
                />
              )}
              {activeTab === 'feed' && (
                <FeedScreen
                  members={members}
                  stories={stories}
                  moodNotes={moodNotes}
                  posts={posts}
                  chats={chats}
                  onSendDirectMessage={sendDirectMessageToUser}
                  onSendToChat={sendMessageToChat}
                  onStartDmWith={handleStartDmWith}
                  onAskMork={(prompt) => setMorkPrompt(prompt)}
                />
              )}
              {activeTab === 'learn' && (
                <LearnScreen
                  members={members}
                  posts={posts}
                  chats={chats}
                  onStartDmWith={handleStartDmWith}
                  onOpenAiBuddy={() => switchTab('ai')}
                />
              )}
              {activeTab === 'search' && (
                <SearchScreen
                  members={members}
                  posts={posts}
                  announcements={announcements}
                  onStartDmWith={handleStartDmWith}
                />
              )}
              {activeTab === 'history' && (
                <HistoryScreen
                  onOpenAiSession={(session) => {
                    setRestoreAiSession(session);
                    switchTab('ai');
                  }}
                  onGoToAi={() => switchTab('ai')}
                />
              )}
              {activeTab === 'settings' && (
                <SettingsScreen
                  onOpenHistory={() => switchTab('history')}
                  onReplayTour={() => setTourOpen(true)}
                />
              )}
              {activeTab === 'admin' && isAdmin && <AdminScreen members={members} />}
              {activeTab === 'more' && (
                <MoreScreen
                  members={members}
                  posts={posts}
                  onOpenFeed={() => switchTab('feed')}
                  onOpenAdmin={() => switchTab('admin')}
                />
              )}
            </div>
          </Suspense>
          <footer className="mt-8 pt-4 border-t border-slate-200/70 dark:border-slate-800/70 text-center">
            <SparkLabFooter />
          </footer>
        </main>
      </div>

      {/* Mobile / Tablet Fixed 6-Slot Bottom Bar (5 Primary + More) */}
      <nav
        aria-label="Primary navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white dark:bg-[#0b1120] border-t border-slate-200/80 dark:border-slate-800 pb-safe px-safe"
      >
        <div className={`grid grid-cols-6 items-center ${device.isCompactHeight ? 'h-12' : device.isTablet ? 'h-16 max-w-3xl mx-auto' : 'h-16'}`}>
          {MOBILE_PRIMARY_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => switchTab(tab.id)}
                className={`relative min-h-[48px] flex flex-col items-center justify-center gap-0.5 transition-colors ${
                  active
                    ? 'text-indigo-700 dark:text-teal-300'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <div className="relative">
                  <Icon className="h-5 w-5" />
                  {tab.id === 'chats' && unreadChatsCount > 0 && (
                    <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-teal-600 text-white text-[9px] font-bold flex items-center justify-center tabular-nums">
                      {unreadChatsCount}
                    </span>
                  )}
                </div>
                <span className="text-[10px] font-semibold tracking-tight">{tab.label}</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setMoreDrawerOpen((o) => !o)}
            className={`relative min-h-[48px] flex flex-col items-center justify-center gap-0.5 transition-colors ${
              moreDrawerOpen || MORE_CHILD_TABS.has(activeTab)
                ? 'text-indigo-700 dark:text-teal-300'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <div className="relative">
              <LayoutGrid className="h-5 w-5" />
              {pendingFollowCount > 0 && (
                <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[9px] font-bold flex items-center justify-center tabular-nums">
                  {pendingFollowCount}
                </span>
              )}
            </div>
            <span className="text-[10px] font-semibold tracking-tight">More</span>
          </button>
        </div>
      </nav>

      {/* Mobile More Bottom Sheet */}
      <AnimatePresence>
        {moreDrawerOpen && (
          <div className="lg:hidden fixed inset-0 z-50 flex flex-col justify-end">
            <motion.button
              type="button"
              aria-label="Close more menu"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMoreDrawerOpen(false)}
              className="absolute inset-0 bg-slate-950/60"
            />
            <motion.div
              initial={{ y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 40, opacity: 0 }}
              transition={{ duration: 0.16 }}
              className="relative bg-white dark:bg-slate-900 rounded-t-3xl border-t border-slate-200 dark:border-slate-800 p-5 pb-8 space-y-4 max-h-[82vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-extrabold">More</h2>
                <button
                  type="button"
                  onClick={() => setMoreDrawerOpen(false)}
                  aria-label="Close"
                  className="h-8 w-8 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => switchTab('admin')}
                  className="w-full p-3 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 font-extrabold text-xs flex items-center justify-center gap-2 shadow-sm"
                >
                  <ShieldCheck className="h-4 w-4" />
                  Open Admin Console (∞ Coins · Ban Tools)
                </button>
              )}
              <div className="grid grid-cols-2 gap-2.5">
                {MOBILE_MORE_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = activeTab === item.id;
                  const isFeaturedVideo = item.id === 'tape' || item.id === 'video';
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => switchTab(item.id)}
                      className={`p-3.5 rounded-2xl border text-left flex items-center gap-3 transition-colors ${
                        active
                          ? 'madss-gradient text-white border-transparent'
                          : isFeaturedVideo
                            ? 'bg-indigo-50/70 dark:bg-indigo-950/40 border-indigo-200 dark:border-indigo-800/70'
                            : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800'
                      }`}
                    >
                      <div
                        className={`h-9 w-9 rounded-xl flex items-center justify-center shrink-0 ${
                          active
                            ? 'bg-white/20 text-white'
                            : item.id === 'tape'
                              ? 'bg-rose-500 text-white'
                              : item.id === 'video'
                                ? 'bg-indigo-600 text-white'
                                : 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-teal-300'
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold flex items-center gap-1.5">
                          {item.label}
                          {item.id === 'search' && pendingFollowCount > 0 && (
                            <span className="px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[9px] font-bold">
                              {pendingFollowCount}
                            </span>
                          )}
                        </p>
                        <p className={`text-[10px] truncate ${active ? 'text-white/80' : 'text-slate-500'}`}>
                          {item.desc}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Quick Command Palette (Ctrl / Cmd + K) */}
      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        onNavigate={(t) => switchTab(t as TabId)}
        isDark={isDark}
        onToggleTheme={toggleTheme}
        soundOn={soundOn}
        onToggleSound={() => setSoundEnabled(!soundOn)}
        onOpenGuide={() => setTourOpen(true)}
        members={members}
        currentUid={profile?.uid ?? ''}
        blockedIds={privateData?.blockedUserIds ?? []}
        onStartDmWith={handleStartDmWith}
      />

      {/* Interactive First-Time Mork Tutorial Modal */}
      <NeoTutorialModal
        open={tourOpen}
        onClose={handleCloseTour}
        onNavigateTab={(t) => switchTab(t as TabId)}
        onClaimWelcomeBonus={handleClaimWelcomeBonus}
      />

      {/* Persistent Floating Mork AI Character & Guide */}
      <MorkCompanion
        activeTab={activeTab}
        userName={profile?.displayName}
        userLevel={profile?.level ?? 1}
        pendingPrompt={morkPrompt}
        onClearPendingPrompt={() => setMorkPrompt(null)}
        onNavigateTab={(t) => switchTab(t as TabId)}
        onOpenFullGuide={() => setTourOpen(true)}
      />

      {/* Global Incoming / Active Two-Way Voice Call Overlay */}
      <VoiceCallOverlay call={call} myUid={profile?.uid ?? ''} />

      {/* Live Multiplayer Invite Modal */}
      <AnimatePresence>
        {inviteModal.open && (
          <LiveMultiplayerModal members={members} onClose={closeInviteModal} />
        )}
      </AnimatePresence>

      {/* Right-Edge Ergonomic Vertical Scroll Rail (Phone & PC) */}
      <RightEdgeScrollRail />

      {/* Global 3D Pet Fight Arena Overlay */}
      {petFightModal.open && (
        <PetBattleArena3D
          members={members}
          initialOpponent={petFightModal.opponent}
          onClose={() => setPetFightModal({ open: false, opponent: null })}
        />
      )}

      {/* Active Live Multiplayer Match Overlay (Fullscreen + 9:16 & 16:9 support) */}
      {activeLiveMatch && (
        activeLiveMatch.gameId === 'petfight' ? (
          <PetBattleArena3D
            members={members}
            roomId={activeLiveMatch.roomId}
            onClose={closeLiveMatch}
          />
        ) : activeLiveMatch.gameId === 'racing3d' ? (
          <GameViewportShell
            title={activeLiveMatch.gameTitle || 'Nitro Circuit 3D Racing'}
            accentColor="cyan"
            autoLandscape={false}
            onInvite={() =>
              openInviteModal({ presetGameId: 'racing3d', presetRoomId: activeLiveMatch.roomId })
            }
            onExit={closeLiveMatch}
          >
            <Racing3DGame
              initialRoomId={activeLiveMatch.roomId}
              initialMode="friends"
              onExit={closeLiveMatch}
            />
          </GameViewportShell>
        ) : CLASSIC_100_GAMES.some((g) => g.id === activeLiveMatch.gameId) ? (
          <GameViewportShell
            title={activeLiveMatch.gameTitle || 'Classic Match'}
            accentColor="amber"
            scrollable
            autoLandscape={false}
            onInvite={() =>
              openInviteModal({
                presetGameId: activeLiveMatch.gameId,
                presetGameTitle: activeLiveMatch.gameTitle,
                presetRoomId: activeLiveMatch.roomId,
              })
            }
            onExit={closeLiveMatch}
          >
            <Classic100Engines
              gameId={activeLiveMatch.gameId}
              onFinish={() => {}}
              onExit={closeLiveMatch}
            />
          </GameViewportShell>
        ) : TWO_PLAYER_100_GAMES.some((g) => g.id === activeLiveMatch.gameId) ? (
          <GameViewportShell
            title={activeLiveMatch.gameTitle || '2-Player Study Duel'}
            accentColor="emerald"
            scrollable
            autoLandscape={false}
            onInvite={() =>
              openInviteModal({
                presetGameId: activeLiveMatch.gameId,
                presetGameTitle: activeLiveMatch.gameTitle,
                presetRoomId: activeLiveMatch.roomId,
              })
            }
            onExit={closeLiveMatch}
          >
            <TwoPlayer100Engines
              gameId={activeLiveMatch.gameId}
              initialMode="local"
              onFinish={() => {}}
              onExit={closeLiveMatch}
            />
          </GameViewportShell>
        ) : (
          <GameViewportShell
            title={activeLiveMatch.gameTitle || 'Live Quiz Arena'}
            accentColor="cyan"
            scrollable
            autoLandscape={false}
            onInvite={() =>
              openInviteModal({
                presetGameId: activeLiveMatch.gameId || 'quizarena',
                presetGameTitle: activeLiveMatch.gameTitle,
                presetRoomId: activeLiveMatch.roomId,
              })
            }
            onExit={closeLiveMatch}
          >
            <QuizArenaMP
              roomId={activeLiveMatch.roomId}
              onInvitePlayers={(_id, room) =>
                openInviteModal({ presetGameId: 'quizarena', presetRoomId: room })
              }
              onClose={closeLiveMatch}
            />
          </GameViewportShell>
        )
      )}
    </div>
  );
}

function AppGate() {
  const { authReady, firebaseUser, profile, profileLoading, authError, logout } = useAuth();
  const [splashDone, setSplashDone] = useState(false);
  const [isOffline, setIsOffline] = useState(() =>
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );
  const [offlineGameOpen, setOfflineGameOpen] = useState(false);

  useEffect(() => {
    applyReduceMotionPref();
    applyFontSizePref();
    const cleanupSounds = installAutoSoundEffects();
    const timer = window.setTimeout(() => setSplashDone(true), 420);
    const goOffline = () => {
      setIsOffline(true);
      setOfflineGameOpen(true);
    };
    const goOnline = () => {
      setIsOffline(false);
      setOfflineGameOpen(false);
    };
    window.addEventListener('offline', goOffline);
    window.addEventListener('online', goOnline);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('offline', goOffline);
      window.removeEventListener('online', goOnline);
      cleanupSounds();
    };
  }, []);

  const showSplash = !splashDone || !authReady || (Boolean(firebaseUser) && profileLoading && !profile);

  const needsSetupFlag = Boolean(
    firebaseUser?.uid &&
      (() => {
        try {
          return window.localStorage.getItem(`madss_needs_setup_${firebaseUser.uid}`) === '1';
        } catch {
          return false;
        }
      })()
  );
  const [setupDoneTick, setSetupDoneTick] = useState(0);

  let content: React.ReactNode;
  if (!firebaseUser) {
    content = <AuthScreen />;
  } else if (authError && !profile) {
    content = (
      <div className="min-h-screen flex items-center justify-center p-6 bg-[#f5f7fb] dark:bg-[#070b14]">
        <div className="max-w-md w-full rounded-3xl bg-white dark:bg-[#0d1424] border border-rose-200 dark:border-rose-800 p-6 text-center">
          <h1 className="font-display text-lg font-bold text-rose-700 dark:text-rose-300">
            Could not load profile
          </h1>
          <p className="mt-2 text-xs text-slate-600 dark:text-slate-400 break-words">{authError}</p>
          <div className="mt-5 pt-3 border-t border-slate-100 dark:border-slate-800 text-center">
            <SparkLabFooter />
          </div>
        </div>
      </div>
    );
  } else if (!profile || !profile.classId) {
    content = (
      <div className="min-h-screen bg-[#f5f7fb] dark:bg-[#070b14] flex flex-col items-center justify-center gap-3 p-6">
        <div className="h-16 w-16 rounded-[26%] overflow-hidden bg-[#0a1d4f] shadow-md">
          <img
            src={APP_LOGO_SRC}
            alt="MADSSAPP"
            width={64}
            height={64}
            className="h-full w-full object-cover"
          />
        </div>
        <span className="h-5 w-5 rounded-full border-2 border-indigo-200 dark:border-slate-700 border-t-indigo-600 dark:border-t-cyan-400 animate-spin" />
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Opening MADSSAPP…</p>
        <div className="mt-4">
          <SparkLabFooter />
        </div>
      </div>
    );
  } else if (profile.banned === true) {
    content = (
      <div className="min-h-screen flex items-center justify-center p-6 bg-[#f5f7fb] dark:bg-[#070b14]">
        <div className="max-w-md w-full rounded-3xl madss-obsidian-board p-7 text-center text-white space-y-4">
          <div className="mx-auto h-14 w-14 rounded-2xl bg-rose-500/20 border border-rose-400/50 flex items-center justify-center text-rose-300">
            <Ban className="h-7 w-7" />
          </div>
          <h1 className="font-display text-xl font-extrabold text-rose-300">
            Account Suspended
          </h1>
          <p className="text-xs text-slate-300 leading-relaxed">
            Your MADSSAPP account has been permanently suspended for violating community rules.
          </p>
          {profile.banReason && (
            <div className="rounded-2xl bg-rose-950/50 border border-rose-500/40 px-4 py-3 text-xs text-rose-200">
              <span className="font-bold uppercase tracking-wider text-[10px] text-rose-400 block mb-0.5">
                Reason
              </span>
              {profile.banReason}
            </div>
          )}
          <button
            type="button"
            onClick={() => logout()}
            className="w-full min-h-[44px] rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-extrabold inline-flex items-center justify-center gap-2 transition-colors"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </button>
        </div>
      </div>
    );
  } else if (needsSetupFlag && setupDoneTick >= 0) {
    content = (
      <AccountSetupModal
        onComplete={() => {
          try {
            window.localStorage.removeItem(`madss_needs_setup_${firebaseUser.uid}`);
          } catch {
            // ignore
          }
          setSetupDoneTick((n) => n + 1);
        }}
      />
    );
  } else {
    content = (
      <SocialProvider>
        <GameInviteProvider>
          <AuthenticatedShell />
        </GameInviteProvider>
      </SocialProvider>
    );
  }

  return (
    <>
      {authReady && content}
      {isOffline && !offlineGameOpen && (
        <button
          type="button"
          onClick={() => setOfflineGameOpen(true)}
          className="fixed bottom-20 left-1/2 -translate-x-1/2 z-[90] inline-flex items-center gap-2 rounded-full bg-slate-950 text-white border border-amber-400/50 px-4 py-2 text-xs font-bold shadow-xl"
        >
          <WifiOff className="h-3.5 w-3.5 text-amber-400" />
          Offline · Open Study Sprint
        </button>
      )}
      {offlineGameOpen && (
        <div className="fixed inset-0 z-[100] bg-slate-950/85 flex items-center justify-center p-4">
          <Suspense fallback={<div className="text-xs text-white font-bold">Loading Study Sprint…</div>}>
            <OfflineGame
              isOffline={isOffline}
              onClose={() => setOfflineGameOpen(false)}
            />
          </Suspense>
        </div>
      )}
      <AnimatePresence>{showSplash && <SplashScreen />}</AnimatePresence>
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <DeviceProvider>
        <ThemeProvider>
          <AuthProvider>
            <AppGate />
          </AuthProvider>
        </ThemeProvider>
      </DeviceProvider>
    </ErrorBoundary>
  );
}
