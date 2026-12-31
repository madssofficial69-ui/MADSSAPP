import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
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
  History,
  Home,
  Hourglass,
  Images,
  MessageCircle,
  Moon,
  Search,
  Settings,
  Sun,
  Swords,
  Target,
  Volume2,
  VolumeX,
  Wallet,
  X,
} from 'lucide-react';
import { playSwitch, playTap } from '../lib/sounds';

export interface CommandItem {
  id: string;
  label: string;
  desc: string;
  category: 'Navigate' | 'Create & Play' | 'Quick Action';
  icon: React.ComponentType<{ className?: string }>;
  keywords?: string;
  run: () => void;
}

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  onNavigate: (tab: string) => void;
  isDark: boolean;
  onToggleTheme: () => void;
  soundOn: boolean;
  onToggleSound: () => void;
  onOpenGuide: () => void;
}

export function CommandPalette({
  open,
  onClose,
  onNavigate,
  isDark,
  onToggleTheme,
  soundOn,
  onToggleSound,
  onOpenGuide,
}: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const items = useMemo<CommandItem[]>(() => {
    const go = (tab: string) => () => {
      playSwitch();
      onNavigate(tab);
      onClose();
    };
    return [
      { id: 'home', label: 'Home', desc: 'Daily overview, streaks & missions', category: 'Navigate', icon: Home, run: go('home') },
      { id: 'schoolwork', label: 'School Work', desc: 'Homework tasks & class announcements', category: 'Navigate', icon: GraduationCap, keywords: 'homework announcements class tasks', run: go('schoolwork') },
      { id: 'lab', label: 'Science LAB', desc: 'Interactive Physics, Chemistry & Biology lab', category: 'Navigate', icon: FlaskConical, keywords: 'physics chemistry biology science periodic dna microscope circuit', run: go('lab') },
      { id: 'ai', label: 'Mork AI', desc: 'Your interactive companion, chat & voice', category: 'Navigate', icon: Bot, keywords: 'assistant talk mork ai', run: go('ai') },
      { id: 'chats', label: 'Chats & Calls', desc: 'Messages, voice & video calls', category: 'Navigate', icon: MessageCircle, keywords: 'dm message phone', run: go('chats') },
      { id: 'feed', label: 'Feed & Stories', desc: 'Posts, updates & stories', category: 'Navigate', icon: Compass, run: go('feed') },
      { id: 'learn', label: 'Learn & Games', desc: 'Unique arcade, classic, 2P & quiz games', category: 'Navigate', icon: Gamepad2, keywords: 'games arcade classic chess', run: go('learn') },
      { id: 'gallery', label: 'My Gallery Vault', desc: 'Your posts, stories, tapes, videos & studio art', category: 'Navigate', icon: Images, keywords: 'photos media saved archive', run: go('gallery') },
      { id: 'futurelab', label: 'Coach & Focus Studio', desc: 'Study coach, focus timer & cheat-sheets', category: 'Create & Play', icon: GraduationCap, keywords: 'coach focus timer cheat sheets', run: go('futurelab') },
      { id: 'habits', label: 'Focus & Habits', desc: 'Daily streaks, timer & breathing', category: 'Create & Play', icon: Target, keywords: 'pomodoro focus meditate', run: go('habits') },
      { id: 'tape', label: 'Tape', desc: 'Short vertical videos (1m)', category: 'Create & Play', icon: Clapperboard, run: go('tape') },
      { id: 'video', label: 'Video', desc: 'Full lessons & talks (30m)', category: 'Create & Play', icon: Film, run: go('video') },
      { id: 'podcasts', label: 'Audio Briefs', desc: '2-host voice explainers', category: 'Create & Play', icon: Headphones, run: go('podcasts') },
      { id: 'runner', label: 'Study Sprint (Offline)', desc: 'Offline flashcards & rapid math practice', category: 'Create & Play', icon: Gamepad2, run: go('runner') },
      { id: 'bossraid', label: 'Squad Boss Raid', desc: 'Co-op quiz battles', category: 'Create & Play', icon: Swords, run: go('bossraid') },
      { id: 'secretdrops', label: 'Secret Drops', desc: 'Burn-after-read messages', category: 'Create & Play', icon: Flame, run: go('secretdrops') },
      { id: 'timeforge', label: 'Time Capsules', desc: 'Future notes & focus sounds', category: 'Create & Play', icon: Hourglass, run: go('timeforge') },
      { id: 'planner', label: 'Planner', desc: 'Timetable & tasks', category: 'Navigate', icon: CalendarDays, run: go('planner') },
      { id: 'organization', label: 'Organization', desc: 'Schools & classrooms', category: 'Navigate', icon: Building2, run: go('organization') },
      { id: 'wallet', label: 'Wallet', desc: 'Track spending & savings', category: 'Navigate', icon: Wallet, run: go('wallet') },
      { id: 'health', label: 'Health', desc: 'Water, sleep & mood log', category: 'Navigate', icon: HeartPulse, run: go('health') },
      { id: 'history', label: 'History', desc: 'Past Mork chats & activity', category: 'Navigate', icon: History, run: go('history') },
      { id: 'settings', label: 'Settings', desc: 'Permissions, PIN & sound packs', category: 'Navigate', icon: Settings, run: go('settings') },
      {
        id: 'theme',
        label: isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode',
        desc: 'Toggle app appearance',
        category: 'Quick Action',
        icon: isDark ? Sun : Moon,
        keywords: 'theme dark light color',
        run: () => {
          playTap();
          onToggleTheme();
          onClose();
        },
      },
      {
        id: 'sound',
        label: soundOn ? 'Mute Sound Effects' : 'Unmute Sound Effects',
        desc: 'Toggle Web Audio SFX',
        category: 'Quick Action',
        icon: soundOn ? VolumeX : Volume2,
        keywords: 'audio sfx volume',
        run: () => {
          onToggleSound();
          onClose();
        },
      },
      {
        id: 'guide',
        label: 'Open Mork Guide',
        desc: 'Interactive walkthrough of every feature',
        category: 'Quick Action',
        icon: Search,
        keywords: 'help tour tutorial',
        run: () => {
          playTap();
          onClose();
          onOpenGuide();
        },
      },
    ];
  }, [isDark, soundOn, onNavigate, onClose, onToggleTheme, onToggleSound, onOpenGuide]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (i) =>
        i.label.toLowerCase().includes(q) ||
        i.desc.toLowerCase().includes(q) ||
        (i.keywords && i.keywords.toLowerCase().includes(q)) ||
        i.category.toLowerCase().includes(q)
    );
  }, [items, query]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIdx(0);
      window.setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [open]);

  useEffect(() => {
    setActiveIdx(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIdx((i) => Math.min(filtered.length - 1, i + 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIdx((i) => Math.max(0, i - 1));
      } else if (e.key === 'Enter' && filtered[activeIdx]) {
        e.preventDefault();
        filtered[activeIdx].run();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, filtered, activeIdx, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[95] bg-slate-950/70 flex items-start justify-center pt-[12vh] px-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-2xl bg-white dark:bg-[#0d1424] border border-slate-200 dark:border-slate-700/80 shadow-2xl overflow-hidden"
      >
        <div className="flex items-center gap-3 px-4 py-3 border-b border-slate-100 dark:border-slate-800">
          <Search className="h-4 w-4 text-cyan-500 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to any feature, game, or action…"
            className="flex-1 bg-transparent text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close command palette"
            className="h-7 w-7 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-500 flex items-center justify-center hover:text-slate-900 dark:hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="max-h-[55vh] overflow-y-auto p-2 space-y-0.5">
          {filtered.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-500">
              No matching feature found for &ldquo;{query}&rdquo;.
            </p>
          ) : (
            filtered.map((item, idx) => {
              const Icon = item.icon;
              const active = idx === activeIdx;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setActiveIdx(idx)}
                  onClick={item.run}
                  className={`w-full px-3 py-2.5 rounded-xl flex items-center gap-3 text-left transition-colors ${
                    active
                      ? 'bg-cyan-500/12 dark:bg-cyan-500/20 text-slate-950 dark:text-white'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                  }`}
                >
                  <div
                    className={`h-8 w-8 rounded-lg flex items-center justify-center shrink-0 ${
                      active
                        ? 'bg-cyan-500 text-slate-950'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold truncate">{item.label}</p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{item.desc}</p>
                  </div>
                  <span className="hidden sm:inline text-[10px] font-medium text-slate-400">
                    {item.category}
                  </span>
                  {active && <ArrowRight className="h-3.5 w-3.5 text-cyan-500 shrink-0" />}
                </button>
              );
            })
          )}
        </div>

        <div className="px-4 py-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[10px] text-slate-400 font-mono">
          <span>↑↓ Navigate · Enter Open</span>
          <span>Esc Close</span>
        </div>
      </div>
    </div>
  );
}
