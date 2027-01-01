import React, { useEffect, useRef, useState } from 'react';
import {
  Coins,
  Compass,
  FlaskConical,
  MessageCircle,
  Minimize2,
  Send,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { formatCoins } from '../lib/rewards';
import {
  playCoin,
  playMorkDizzy,
  playMorkGiggle,
  playSuccessFanfare,
  playSwitch,
  playTap,
} from '../lib/sounds';
import { speakClean, stopSpeech } from '../lib/speech';
import {
  getMorkBuddy,
  isValidMorkId,
  MORK_BUDDIES,
  Mork3DBuddyCanvas,
  type MorkBuddyId,
  type MorkBuddyRarity,
  type MorkFeeling,
} from './Mork3DBuddyCanvas';

const BUDDY_STORAGE_KEY = 'madss_mork_selected_buddy';

export interface MorkCompanionProps {
  activeTab: string;
  userName?: string;
  userLevel?: number;
  pendingPrompt?: string | null;
  onClearPendingPrompt?: () => void;
  onNavigateTab: (tab: string) => void;
  onOpenFullGuide: () => void;
}

const TAB_GUIDE_TIPS: Record<string, { title: string; tip: string; quickPrompt: string; feeling: MorkFeeling }> = {
  home: {
    title: 'Home Overview',
    tip: 'Welcome back! Check your streak, Verified badge, and jump straight into 3D Games or Science LAB.',
    quickPrompt: 'Give me a 1-sentence study motivation tip.',
    feeling: 'happy',
  },
  lab: {
    title: 'Science LAB 3D',
    tip: 'Try the new 3D Chemistry Reaction Chamber! Mix Volcano Fizz, Sodium + Water, or Acid + Base and watch it fizz in 3D.',
    quickPrompt: 'Explain one cool Physics, Chemistry, or Biology fact simply.',
    feeling: 'excited',
  },
  schoolessentials: {
    title: 'School Essentials',
    tip: 'All your study tools—Planner, Focus Timer, Audio Briefs, Quizzes, and Science LAB—live neatly together here.',
    quickPrompt: 'Give me one fast focus technique for exams.',
    feeling: 'guide',
  },
  schoolwork: {
    title: 'School Work',
    tip: 'Your homework tasks and class announcements stay cleanly organized right here.',
    quickPrompt: 'How should I plan my homework so I finish fast?',
    feeling: 'guide',
  },
  ai: {
    title: 'Mork Studio',
    tip: 'Welcome to my studio! Talk in English or Indian languages, switch personas, or create art together.',
    quickPrompt: 'What fun things can we learn together today?',
    feeling: 'love',
  },
  learn: {
    title: 'Learn & Games',
    tip: 'Level up with math drills, science quizzes, strategy classics, and the live classroom quiz arena.',
    quickPrompt: 'Which brain game improves memory the fastest?',
    feeling: 'happy',
  },
  chats: {
    title: 'Chats & Calls',
    tip: 'Message friends, share Momentos, or start a live 3D challenge directly from chat.',
    quickPrompt: 'Suggest a fun icebreaker question for a friend chat.',
    feeling: 'happy',
  },
};

const DEFAULT_TIP = {
  title: 'Mork Companion',
  tip: "I'm Mork, your floating 3D anime buddy! Move your mouse near me, shake me gently, or tap to chat.",
  quickPrompt: 'Share a surprising science fact in one sentence.',
  feeling: 'idle' as MorkFeeling,
};

const FEELING_BUBBLE: Partial<Record<MorkFeeling, string>> = {
  love: '💖 Yay! Hi!',
  dizzy: '💫 Whoa! So dizzy!',
  excited: '✨ Let’s go!',
  thinking: '🤔 Hmm...',
};

export function MorkCompanion({
  activeTab,
  userName,
  userLevel = 1,
  pendingPrompt,
  onClearPendingPrompt,
  onNavigateTab,
  onOpenFullGuide,
}: MorkCompanionProps) {
  const { profile, privateData, isAdmin, purchaseShopItem, equipCosmetic } = useAuth();
  const [open, setOpen] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const [feeling, setFeeling] = useState<MorkFeeling>('idle');
  const [drawerTab, setDrawerTab] = useState<'chat' | 'buddies'>('chat');
  const [question, setQuestion] = useState('');
  const [reply, setReply] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [buddyBusyId, setBuddyBusyId] = useState<string | null>(null);
  const [buddyMsg, setBuddyMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [speaking, setSpeaking] = useState(false);
  const [reactionTag, setReactionTag] = useState<string | null>(null);
  const [pos, setPos] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [buddySearch, setBuddySearch] = useState('');
  const [buddyRarity, setBuddyRarity] = useState<'all' | MorkBuddyRarity>('all');
  const [buddyPage, setBuddyPage] = useState(1);
  const [selectedBuddy, setSelectedBuddy] = useState<MorkBuddyId>(() => {
    try {
      const saved = localStorage.getItem(BUDDY_STORAGE_KEY);
      if (saved && isValidMorkId(saved)) {
        return saved;
      }
    } catch {
      // ignore
    }
    return 'neko';
  });

  const dragRef = useRef<{ active: boolean; startY: number; startX: number; origX: number; origY: number; moved: boolean }>({
    active: false,
    startY: 0,
    startX: 0,
    origX: 0,
    origY: 0,
    moved: false,
  });
  const lastShakeRef = useRef<{ x: number; t: number; count: number; lastTrigger: number }>({
    x: 0,
    t: 0,
    count: 0,
    lastTrigger: 0,
  });
  const dragShakeRef = useRef<{ x: number; y: number; t: number; vx: number; reversals: number }>({
    x: 0,
    y: 0,
    t: 0,
    vx: 0,
    reversals: 0,
  });
  const shakeIndexRef = useRef(0);

  const unlockedSet = new Set(privateData?.unlockedItems ?? []);
  const isBuddyUnlocked = (id: MorkBuddyId) =>
    id === 'neko' || isAdmin || unlockedSet.has(`mork-${id}`) || profile?.equippedMork === id;

  const preferredId = (profile?.equippedMork || selectedBuddy) as MorkBuddyId;
  const effectiveBuddyId: MorkBuddyId = isBuddyUnlocked(preferredId) ? preferredId : 'neko';
  const activeBuddy = getMorkBuddy(effectiveBuddyId);
  const info = TAB_GUIDE_TIPS[activeTab] ?? DEFAULT_TIP;

  const showReaction = (nextFeeling: MorkFeeling, ms = 1800, customLabel?: string) => {
    setFeeling(nextFeeling);
    const label = customLabel ?? FEELING_BUBBLE[nextFeeling] ?? null;
    if (label) setReactionTag(label);
    window.setTimeout(() => {
      setReactionTag(null);
      setFeeling((curr) => (curr === nextFeeling ? 'idle' : curr));
    }, ms);
  };

  const SHAKE_EXPRESSIONS: Array<{ feeling: MorkFeeling; bubble: string; sound: 'dizzy' | 'giggle' }> = [
    { feeling: 'dizzy', bubble: '💫 Whoa! So dizzy!', sound: 'dizzy' },
    { feeling: 'excited', bubble: '✨ Wheeeee! Faster!', sound: 'giggle' },
    { feeling: 'love', bubble: '💖 Aww ticklish hehe!', sound: 'giggle' },
    { feeling: 'happy', bubble: '😄 Yay! Having so much fun!', sound: 'giggle' },
    { feeling: 'dizzy', bubble: '🌀 Spinning around!', sound: 'dizzy' },
    { feeling: 'excited', bubble: '🚀 Hyper turbo boost!', sound: 'giggle' },
    { feeling: 'thinking', bubble: '😲 Wheee! Recalibrating!', sound: 'giggle' },
  ];

  const triggerShakeReaction = (customMs = 2200) => {
    const now = Date.now();
    if (now - lastShakeRef.current.lastTrigger < 900) return;
    lastShakeRef.current.lastTrigger = now;
    const expr = SHAKE_EXPRESSIONS[shakeIndexRef.current % SHAKE_EXPRESSIONS.length];
    shakeIndexRef.current += 1;
    if (expr.sound === 'dizzy') {
      playMorkDizzy();
    } else {
      playMorkGiggle();
    }
    showReaction(expr.feeling, customMs, expr.bubble);
  };

  // React smoothly when tab changes
  useEffect(() => {
    setReply(null);
    showReaction(info.feeling, 1500);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  // Shake detection (cursor hover shake OR phone shake)
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const now = performance.now();
      const dx = e.clientX - lastShakeRef.current.x;
      if (now - lastShakeRef.current.t < 280 && Math.abs(dx) > 42) {
        lastShakeRef.current.count += 1;
        if (lastShakeRef.current.count >= 2) {
          lastShakeRef.current.count = 0;
          triggerShakeReaction(2200);
        }
      } else if (now - lastShakeRef.current.t > 380) {
        lastShakeRef.current.count = 0;
      }
      lastShakeRef.current.x = e.clientX;
      lastShakeRef.current.t = now;
    };

    const onMotion = (e: DeviceMotionEvent) => {
      const acc = e.accelerationIncludingGravity;
      if (!acc) return;
      const mag = Math.abs(acc.x ?? 0) + Math.abs(acc.y ?? 0) + Math.abs(acc.z ?? 0);
      if (mag > 24) triggerShakeReaction(2500);
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('devicemotion', onMotion, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('devicemotion', onMotion);
    };
  }, []);

  // Allow Lab / Screens to ask Mork directly
  useEffect(() => {
    if (!pendingPrompt) return;
    setMinimized(false);
    setOpen(true);
    setDrawerTab('chat');
    setQuestion(pendingPrompt);
    void askMork(pendingPrompt);
    onClearPendingPrompt?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingPrompt]);

  const askMork = async (textToAsk: string) => {
    const clean = textToAsk.trim();
    if (!clean || busy) return;
    setBusy(true);
    setFeeling('thinking');
    setReply(null);
    try {
      const res = await fetch('/api/ai/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          stream: false,
          mode: 'chat',
          length: 'short',
          persona: 'bestie',
          subject: activeTab === 'lab' ? 'Science' : 'General',
          messages: [{ role: 'user', text: clean }],
        }),
      });
      const data = (await res.json()) as { reply?: string; error?: string };
      const answer = data.reply?.trim() || data.error || "I'm right here! Try asking again in a second.";
      setReply(answer);
      playMorkGiggle();
      showReaction('happy', 1800);
      setQuestion('');
    } catch {
      setReply("I couldn't reach the cloud right now, try opening Mork Studio or asking again.");
      setFeeling('idle');
    } finally {
      setBusy(false);
    }
  };

  const toggleSpeak = () => {
    const text = reply || info.tip;
    if (speaking) {
      stopSpeech();
      setSpeaking(false);
      setFeeling('idle');
      return;
    }
    setSpeaking(true);
    setFeeling('talking');
    void speakClean(text, {
      onEnd: () => {
        setSpeaking(false);
        setFeeling('idle');
      },
      onError: () => {
        setSpeaking(false);
        setFeeling('idle');
      },
    });
  };

  const onPointerDown = (e: React.PointerEvent) => {
    dragRef.current = {
      active: true,
      startY: e.clientY,
      startX: e.clientX,
      origX: pos.x,
      origY: pos.y,
      moved: false,
    };
    dragShakeRef.current = {
      x: e.clientX,
      y: e.clientY,
      t: performance.now(),
      vx: 0,
      reversals: 0,
    };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    if (Math.abs(dy) > 5 || Math.abs(dx) > 5) {
      dragRef.current.moved = true;
    }
    setPos({
      x: dragRef.current.origX + dx,
      y: dragRef.current.origY + dy,
    });

    // Detect fast back-and-forth shake while dragging buddy
    const now = performance.now();
    const dt = Math.max(1, now - dragShakeRef.current.t);
    const vx = (e.clientX - dragShakeRef.current.x) / dt;
    if (Math.abs(vx) > 0.35) {
      if (Math.sign(vx) !== Math.sign(dragShakeRef.current.vx) && dragShakeRef.current.vx !== 0) {
        dragShakeRef.current.reversals += 1;
        if (dragShakeRef.current.reversals >= 2) {
          dragShakeRef.current.reversals = 0;
          triggerShakeReaction(2400);
        }
      }
      dragShakeRef.current.vx = vx;
    }
    dragShakeRef.current.x = e.clientX;
    dragShakeRef.current.y = e.clientY;
    dragShakeRef.current.t = now;
  };

  const onPointerUp = (e: React.PointerEvent) => {
    if (!dragRef.current.active) return;
    dragRef.current.active = false;
    if (dragRef.current.moved) {
      return;
    }
    playMorkGiggle();
    if (minimized) {
      setMinimized(false);
      setOpen(true);
    } else {
      setOpen((prev) => !prev);
      showReaction('love', 1500);
    }
  };

  const selectOrBuyBuddy = async (id: MorkBuddyId) => {
    const def = getMorkBuddy(id);
    setBuddyMsg(null);
    if (isBuddyUnlocked(id)) {
      playSwitch();
      setSelectedBuddy(id);
      try {
        localStorage.setItem(BUDDY_STORAGE_KEY, id);
      } catch {
        // ignore
      }
      if (profile) {
        void equipCosmetic('mork', id);
      }
      showReaction('excited', 1600);
      setBuddyMsg({ ok: true, text: `${def.name} equipped!` });
      return;
    }

    setBuddyBusyId(id);
    const res = await purchaseShopItem(`mork-${id}`);
    setBuddyBusyId(null);
    if (res.ok) {
      playCoin();
      playSuccessFanfare();
      setSelectedBuddy(id);
      try {
        localStorage.setItem(BUDDY_STORAGE_KEY, id);
      } catch {
        // ignore
      }
      showReaction('excited', 1800);
    } else {
      playTap();
    }
    setBuddyMsg({ ok: res.ok, text: res.message });
  };

  if (minimized) {
    return (
      <button
        type="button"
        onClick={() => {
          playMorkGiggle();
          setMinimized(false);
          setOpen(true);
        }}
        title="Summon 3D Mork Buddy"
        aria-label="Summon 3D Mork Buddy"
        className={`fixed bottom-20 right-5 lg:bottom-5 lg:right-5 z-40 h-12 w-12 rounded-full bg-gradient-to-br ${activeBuddy.swatch} text-white shadow-xl flex items-center justify-center hover:scale-110 transition-transform`}
      >
        <Sparkles className="h-5 w-5" />
      </button>
    );
  }

  return (
    <div
      style={{ transform: `translate3d(${pos.x}px, ${pos.y}px, 0)` }}
      className="fixed bottom-20 right-5 lg:bottom-5 lg:right-5 z-40 flex flex-col gap-2 items-end"
    >
      {open && (
        <div className="w-[min(332px,calc(100vw-24px))] rounded-3xl bg-white dark:bg-[#0d1424] border border-slate-200 dark:border-cyan-500/35 shadow-2xl overflow-hidden text-slate-900 dark:text-slate-100">
          {/* Header */}
          <div className={`flex items-center justify-between gap-2 px-3.5 py-2.5 bg-gradient-to-r ${activeBuddy.swatch} text-white`}>
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-lg">{activeBuddy.emoji}</span>
              <div className="min-w-0">
                <p className="text-xs font-extrabold leading-tight truncate">
                  {activeBuddy.name} · Lv.{userLevel}
                </p>
                <p className="text-[10px] text-white/90 truncate">
                  {busy ? 'Thinking…' : info.title}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={toggleSpeak}
                aria-label={speaking ? 'Stop Mork voice' : 'Listen to Mork'}
                className="h-7 w-7 rounded-lg bg-black/20 hover:bg-black/30 flex items-center justify-center text-white"
              >
                {speaking ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
              </button>
              <button
                type="button"
                onClick={() => {
                  stopSpeech();
                  setSpeaking(false);
                  setOpen(false);
                }}
                aria-label="Close Mork bubble"
                className="h-7 w-7 rounded-lg bg-black/20 hover:bg-black/30 flex items-center justify-center text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Drawer Tabs */}
          <div className="grid grid-cols-2 gap-1 p-1.5 bg-slate-100 dark:bg-slate-900/90 border-b border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => {
                playTap();
                setDrawerTab('chat');
              }}
              className={`h-8 rounded-xl text-[11px] font-bold transition-colors ${
                drawerTab === 'chat'
                  ? 'bg-white dark:bg-slate-800 text-blue-700 dark:text-cyan-300 shadow-sm'
                  : 'text-slate-500'
              }`}
            >
              Chat &amp; Guide
            </button>
            <button
              type="button"
              onClick={() => {
                playTap();
                setDrawerTab('buddies');
              }}
              className={`h-8 rounded-xl text-[11px] font-bold transition-colors ${
                drawerTab === 'buddies'
                  ? 'bg-white dark:bg-slate-800 text-blue-700 dark:text-cyan-300 shadow-sm'
                  : 'text-slate-500'
              }`}
            >
              3D Buddies ({MORK_BUDDIES.filter((b) => isBuddyUnlocked(b.id)).length}/{MORK_BUDDIES.length})
            </button>
          </div>

          {drawerTab === 'chat' ? (
            <div className="p-3.5 space-y-3">
              <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-200 whitespace-pre-wrap">
                {reply ? reply : `Hi${userName ? ` ${userName.split(' ')[0]}` : ''}! ${info.tip}`}
              </p>

              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    playSwitch();
                    onNavigateTab('learn');
                    setOpen(false);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-blue-50 dark:hover:bg-slate-700 px-2.5 py-1.5 text-[11px] font-semibold"
                >
                  <Sparkles className="h-3 w-3 text-blue-600 dark:text-blue-300" />
                  Edu Games
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playSwitch();
                    onNavigateTab('lab');
                    setOpen(false);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-cyan-50 dark:hover:bg-cyan-950/60 px-2.5 py-1.5 text-[11px] font-semibold"
                >
                  <FlaskConical className="h-3 w-3 text-cyan-500" />
                  3D LAB
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playSwitch();
                    onOpenFullGuide();
                    setOpen(false);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-slate-100 dark:bg-slate-800 px-2.5 py-1.5 text-[11px] font-semibold"
                >
                  <Compass className="h-3 w-3 text-indigo-500" />
                  Tour
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playSwitch();
                    onNavigateTab('ai');
                    setOpen(false);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-slate-100 dark:bg-slate-800 px-2.5 py-1.5 text-[11px] font-semibold"
                >
                  <MessageCircle className="h-3 w-3 text-emerald-500" />
                  Studio
                </button>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void askMork(question || info.quickPrompt);
                }}
                className="flex items-center gap-1.5"
              >
                <input
                  type="text"
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder="Ask Mork anything…"
                  className="flex-1 min-w-0 h-9 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 px-3 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-cyan-500"
                />
                <button
                  type="submit"
                  disabled={busy}
                  aria-label="Send question to Mork"
                  className={`h-9 w-9 shrink-0 rounded-xl bg-gradient-to-br ${activeBuddy.swatch} text-white flex items-center justify-center hover:opacity-90 disabled:opacity-50`}
                >
                  <Send className="h-3.5 w-3.5" />
                </button>
              </form>
            </div>
          ) : (
            (() => {
              const bq = buddySearch.trim().toLowerCase();
              const filtered = MORK_BUDDIES.filter((b) => {
                if (buddyRarity !== 'all' && b.rarity !== buddyRarity) return false;
                if (bq && !`${b.name} ${b.tagline} ${b.earStyle}`.toLowerCase().includes(bq)) return false;
                return true;
              });
              const pageSize = 12;
              const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
              const safePage = Math.min(buddyPage, totalPages);
              const slice = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

              return (
                <div className="p-3 space-y-2">
                  <div className="flex items-center justify-between rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-800/60 px-2.5 py-1.5 text-[11px] font-bold">
                    <span className="text-slate-600 dark:text-slate-300">
                      {MORK_BUDDIES.length} 3D Buddies
                    </span>
                    <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-300">
                      <Coins className="h-3.5 w-3.5" />
                      {formatCoins(profile?.coins ?? 0, isAdmin)}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={buddySearch}
                      onChange={(e) => {
                        setBuddySearch(e.target.value);
                        setBuddyPage(1);
                      }}
                      placeholder={`Search ${MORK_BUDDIES.length} buddies...`}
                      className="flex-1 min-w-0 h-8 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 px-2.5 text-[11px] text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-cyan-500"
                    />
                    <select
                      value={buddyRarity}
                      onChange={(e) => {
                        setBuddyRarity(e.target.value as 'all' | MorkBuddyRarity);
                        setBuddyPage(1);
                      }}
                      aria-label="Filter buddies by rarity"
                      className="h-8 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 px-2 text-[11px] font-bold text-slate-700 dark:text-slate-200"
                    >
                      <option value="all">All</option>
                      <option value="common">Common</option>
                      <option value="rare">Rare</option>
                      <option value="epic">Epic</option>
                      <option value="legendary">Legendary</option>
                    </select>
                  </div>

                  {buddyMsg && (
                    <p
                      className={`rounded-lg px-2.5 py-1.5 text-[11px] font-bold ${
                        buddyMsg.ok
                          ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                          : 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300'
                      }`}
                    >
                      {buddyMsg.text}
                    </p>
                  )}

                  <div className="grid grid-cols-2 gap-2 max-h-56 overflow-y-auto pr-0.5">
                    {slice.map((b) => {
                      const unlocked = isBuddyUnlocked(b.id);
                      const active = effectiveBuddyId === b.id;
                      const canAfford = isAdmin || (profile?.coins ?? 0) >= b.price;
                      return (
                        <button
                          key={b.id}
                          type="button"
                          disabled={buddyBusyId === b.id}
                          onClick={() => void selectOrBuyBuddy(b.id)}
                          className={`rounded-2xl p-2 text-left border transition-colors ${
                            active
                              ? 'border-cyan-400 bg-cyan-50/70 dark:bg-cyan-950/40 shadow-sm'
                              : unlocked
                                ? 'border-slate-200 dark:border-slate-800 hover:border-cyan-400/60 bg-slate-50/70 dark:bg-slate-950/50'
                                : canAfford
                                  ? 'border-amber-300/80 dark:border-amber-700/60 bg-amber-50/30 dark:bg-amber-950/20 hover:border-amber-400'
                                  : 'border-slate-200/70 dark:border-slate-800/70 opacity-75'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className={`h-7 w-7 rounded-xl bg-gradient-to-br ${b.swatch} flex items-center justify-center text-sm shadow-sm`}>
                              {b.emoji}
                            </span>
                            {!unlocked ? (
                              <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-400/25 text-amber-800 dark:text-amber-200 px-1.5 py-0.5 text-[9px] font-extrabold">
                                <Coins className="h-2.5 w-2.5" /> {b.price}
                              </span>
                            ) : active ? (
                              <span className="rounded-full bg-cyan-500 text-white px-1.5 py-0.5 text-[9px] font-bold">
                                Active
                              </span>
                            ) : (
                              <span className="rounded-full bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 px-1.5 py-0.5 text-[9px] font-bold">
                                Equip
                              </span>
                            )}
                          </div>
                          <p className="mt-1 text-[10.5px] font-extrabold truncate">{b.name}</p>
                          <p className="text-[9.5px] text-slate-500 truncate">{b.tagline}</p>
                        </button>
                      );
                    })}
                  </div>

                  {totalPages > 1 && (
                    <div className="flex items-center justify-between pt-1 text-[11px] font-bold">
                      <button
                        type="button"
                        disabled={safePage <= 1}
                        onClick={() => setBuddyPage((p) => Math.max(1, p - 1))}
                        className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 disabled:opacity-40"
                      >
                        Prev
                      </button>
                      <span className="text-slate-500 tabular-nums">
                        Page {safePage} / {totalPages} ({filtered.length})
                      </span>
                      <button
                        type="button"
                        disabled={safePage >= totalPages}
                        onClick={() => setBuddyPage((p) => Math.min(totalPages, p + 1))}
                        className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 disabled:opacity-40"
                      >
                        Next
                      </button>
                    </div>
                  )}
                </div>
              );
            })()
          )}

          <button
            type="button"
            onClick={() => {
              stopSpeech();
              setSpeaking(false);
              setOpen(false);
              setMinimized(true);
            }}
            className="w-full py-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-center gap-1 text-[10px] font-medium text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
          >
            <Minimize2 className="h-3 w-3" />
            Tuck Mork away
          </button>
        </div>
      )}

      {/* Floating feeling bubble (reacts without touching!) */}
      {reactionTag && !open && (
        <div className="rounded-full bg-slate-900/90 text-white px-3 py-1 text-[11px] font-extrabold shadow-lg border border-cyan-400/50 animate-bounce">
          {reactionTag}
        </div>
      )}

      {/* Floating 3D Anime Buddy Trigger */}
      <button
        type="button"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerEnter={() => {
          if (!open && feeling === 'idle') {
            showReaction('love', 1400);
          }
        }}
        aria-label="Interact with 3D Mork AI Buddy"
        title="Hover, shake cursor, or tap Mork!"
        className="relative flex items-center justify-center rounded-full cursor-grab active:cursor-grabbing hover:scale-105 transition-transform touch-none drop-shadow-[0_12px_24px_rgba(56,189,248,0.45)]"
      >
        <Mork3DBuddyCanvas buddyId={effectiveBuddyId} feeling={feeling} size={84} />
      </button>
    </div>
  );
}
