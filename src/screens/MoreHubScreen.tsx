import React from 'react';
import {
  BookMarked,
  Box,
  ChevronRight,
  Clapperboard,
  Film,
  Flame,
  FlaskConical,
  Gamepad2,
  GraduationCap,
  HeartPulse,
  HelpCircle,
  History,
  Hourglass,
  Images,
  Menu,
  Search,
  Settings,
  ShieldCheck,
  Swords,
  Wallet,
} from 'lucide-react';
import { playTap } from '../lib/sounds';
import { useAuth } from '../contexts/AuthContext';

export type MoreHubTarget =
  | 'lab'
  | 'schoolwork'
  | 'schoolessentials'
  | 'gallery'
  | 'futurelab'
  | 'habits'
  | 'runner'
  | 'secretdrops'
  | 'bossraid'
  | 'podcasts'
  | 'tape'
  | 'video'
  | 'timeforge'
  | 'organization'
  | 'planner'
  | 'teachers'
  | 'wallet'
  | 'health'
  | 'search'
  | 'history'
  | 'settings'
  | 'admin'
  | 'more';

interface MoreHubScreenProps {
  pendingFollowCount: number;
  onSelect: (tab: MoreHubTarget) => void;
  onReplayTour: () => void;
}

const OTHER_ITEMS: Array<{
  id: MoreHubTarget;
  label: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
  tone: string;
}> = [
  { id: 'runner', label: 'Study Sprint', desc: 'Offline flashcards & math', icon: Gamepad2, tone: 'text-sky-700 dark:text-sky-300 bg-sky-50 dark:bg-sky-950/60' },
  { id: 'bossraid', label: 'Squad Boss Raid', desc: 'Co-op quiz battles', icon: Swords, tone: 'text-orange-600 dark:text-orange-300 bg-orange-50 dark:bg-orange-950/60' },
  { id: 'secretdrops', label: 'Invisible Drops', desc: 'Burn-after-read notes', icon: Flame, tone: 'text-rose-600 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/60' },
  { id: 'search', label: 'Search', desc: 'Find IDs & join friends', icon: Search, tone: 'text-teal-600 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60' },
  { id: 'wallet', label: 'Wallet', desc: 'Money & savings log', icon: Wallet, tone: 'text-emerald-600 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60' },
  { id: 'health', label: 'Health', desc: 'Water, sleep & mood', icon: HeartPulse, tone: 'text-rose-600 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/60' },
  { id: 'history', label: 'History', desc: 'Mork chats & activity', icon: History, tone: 'text-violet-600 dark:text-violet-300 bg-violet-50 dark:bg-violet-950/60' },
  { id: 'settings', label: 'Settings', desc: 'Privacy, PIN & sounds', icon: Settings, tone: 'text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800' },
  { id: 'teachers', label: 'Teachers', desc: 'Directory & updates', icon: ShieldCheck, tone: 'text-amber-600 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/60' },
  { id: 'more', label: 'Profile & Shop', desc: 'Avatar, pets & coins', icon: Menu, tone: 'text-fuchsia-600 dark:text-fuchsia-300 bg-fuchsia-50 dark:bg-fuchsia-950/60' },
];

export function MoreHubScreen({
  pendingFollowCount,
  onSelect,
  onReplayTour,
}: MoreHubScreenProps) {
  const { isAdmin } = useAuth();
  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight">More</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Quick access to School Essentials, School Work, Science Lab, Media &amp; Profile.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            playTap();
            onReplayTour();
          }}
          className="min-h-[38px] px-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-slate-50 dark:hover:bg-slate-800"
        >
          <HelpCircle className="h-4 w-4 text-blue-600 dark:text-cyan-300" />
          App Guide
        </button>
      </div>

      {isAdmin && (
        <button
          type="button"
          onClick={() => {
            playTap();
            onSelect('admin');
          }}
          className="w-full rounded-2xl bg-gradient-to-r from-slate-900 via-amber-950 to-slate-900 border border-amber-400/50 p-4 text-left text-white flex items-center justify-between gap-3 hover:brightness-110 transition"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-10 w-10 rounded-xl bg-amber-400/20 text-amber-300 flex items-center justify-center shrink-0">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-extrabold text-amber-200">Admin Console</p>
              <p className="text-xs text-slate-300 truncate">
                ∞ Unlimited Coins · Donate coins · Ban/Unban users · Email bans &amp; Live banner
              </p>
            </div>
          </div>
          <ChevronRight className="h-4 w-4 text-amber-300 shrink-0" />
        </button>
      )}

      {/* Study Shortcuts: School Essentials (all study tools) + School Work (homework board) */}
      <section className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <button
          type="button"
          onClick={() => {
            playTap();
            onSelect('schoolessentials');
          }}
          className="madss-card-lift rounded-2xl bg-gradient-to-br from-blue-700 via-blue-600 to-indigo-700 border border-blue-400/50 p-5 text-left text-white hover:brightness-105 transition"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="h-10 w-10 rounded-xl bg-white/20 flex items-center justify-center">
              <GraduationCap className="h-5 w-5 text-white" />
            </div>
            <span className="text-[10px] font-bold uppercase tracking-wider bg-slate-950/30 px-2.5 py-1 rounded-lg">
              All Study Tools
            </span>
          </div>
          <h2 className="mt-3 font-display text-lg font-extrabold">School Essentials</h2>
          <p className="mt-1 text-xs text-blue-100/90">
            Planner, Teachers, Classes, Focus Timer, Audio Briefs, Coach Studio &amp; Science LAB.
          </p>
        </button>

        <button
          type="button"
          onClick={() => {
            playTap();
            onSelect('schoolwork');
          }}
          className="madss-card-lift rounded-2xl bg-white dark:bg-slate-900 border border-blue-200 dark:border-blue-900/70 p-5 text-left hover:border-blue-500 transition-colors"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="h-10 w-10 rounded-xl bg-blue-100 dark:bg-blue-950/70 text-blue-700 dark:text-blue-300 flex items-center justify-center">
              <BookMarked className="h-5 w-5" />
            </div>
            <span className="text-[10px] font-bold uppercase tracking-wider bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 px-2.5 py-1 rounded-lg">
              Homework Board
            </span>
          </div>
          <h2 className="mt-3 font-display text-lg font-extrabold text-slate-900 dark:text-white">
            School Work
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Daily homework tasks and class announcements board only.
          </p>
        </button>
      </section>

      {/* Main Highlights */}
      <section className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <button
          type="button"
          onClick={() => {
            playTap();
            onSelect('lab');
          }}
          className="group rounded-2xl bg-gradient-to-br from-blue-700 via-cyan-700 to-teal-700 border border-cyan-400/45 p-5 text-left text-white hover:brightness-105 transition"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="h-10 w-10 rounded-xl bg-white/20 flex items-center justify-center">
              <FlaskConical className="h-5 w-5 text-white" />
            </div>
            <span className="text-[10px] font-bold uppercase tracking-wider bg-slate-950/30 px-2.5 py-1 rounded-lg">
              Grades 1–12
            </span>
          </div>
          <h2 className="mt-3 font-display text-lg font-extrabold">Science LAB</h2>
          <p className="mt-1 text-xs text-cyan-50/90">
            Animated Physics, Mix-Anything Chemistry &amp; Biology experiments tailored to your grade.
          </p>
        </button>

        <button
          type="button"
          onClick={() => {
            playTap();
            onSelect('gallery');
          }}
          className="group rounded-2xl bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 border border-blue-500/45 p-5 text-left text-white hover:brightness-110 transition"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="h-10 w-10 rounded-xl bg-cyan-500/20 flex items-center justify-center">
              <Images className="h-5 w-5 text-cyan-300" />
            </div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-200 bg-cyan-500/20 px-2.5 py-1 rounded-lg">
              My Vault
            </span>
          </div>
          <h2 className="mt-3 font-display text-lg font-extrabold">My Gallery &amp; Cards</h2>
          <p className="mt-1 text-xs text-slate-300">
            Your posts, Momentos, Mood notes, Tapes, Videos, Saved items &amp; Special Animal Cards.
          </p>
        </button>

        <button
          type="button"
          onClick={() => {
            playTap();
            onSelect('tape');
          }}
          className="madss-card-lift rounded-2xl bg-gradient-to-br from-rose-500 to-orange-500 p-4 text-left text-white hover:brightness-105 transition"
        >
          <div className="flex items-center justify-between">
            <Clapperboard className="h-5 w-5" />
            <span className="text-[11px] font-bold bg-white/20 px-2 py-0.5 rounded-lg">1 min</span>
          </div>
          <h2 className="mt-2.5 font-display text-base font-extrabold">Tape</h2>
          <p className="text-xs text-white/85">Scrollable study shorts</p>
        </button>

        <button
          type="button"
          onClick={() => {
            playTap();
            onSelect('video');
          }}
          className="rounded-2xl bg-gradient-to-br from-indigo-600 to-blue-600 p-4 text-left text-white hover:brightness-105 transition"
        >
          <div className="flex items-center justify-between">
            <Film className="h-5 w-5" />
            <span className="text-[11px] font-bold bg-white/20 px-2 py-0.5 rounded-lg">30 min</span>
          </div>
          <h2 className="mt-2.5 font-display text-base font-extrabold">Video</h2>
          <p className="text-xs text-white/85">Lessons &amp; longer clips</p>
        </button>

        <button
          type="button"
          onClick={() => {
            playTap();
            onSelect('timeforge');
          }}
          className="sm:col-span-2 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 flex items-center gap-3 text-left hover:border-blue-500 transition-colors"
        >
          <div className="h-10 w-10 rounded-xl bg-teal-100 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 flex items-center justify-center shrink-0">
            <Hourglass className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold">Time Capsules &amp; Sounds</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">Future notes &amp; calm sounds</p>
          </div>
          <ChevronRight className="h-4 w-4 text-slate-400 shrink-0" />
        </button>
      </section>

      {/* Everything Else */}
      <section className="space-y-3">
        <h2 className="font-display text-sm font-bold text-slate-600 dark:text-slate-300">
          More Tools
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {OTHER_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  playTap();
                  onSelect(item.id);
                }}
                className="madss-card-lift rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-3.5 flex items-center gap-3 text-left hover:border-blue-400 dark:hover:border-cyan-500 transition-colors"
              >
                <div className={`h-9 w-9 rounded-xl flex items-center justify-center shrink-0 ${item.tone}`}>
                  <Icon className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold flex items-center gap-1.5">
                    {item.label}
                    {item.id === 'search' && pendingFollowCount > 0 && (
                      <span className="px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-bold tabular-nums">
                        {pendingFollowCount}
                      </span>
                    )}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{item.desc}</p>
                </div>
                <ChevronRight className="h-4 w-4 text-slate-400 shrink-0" />
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
