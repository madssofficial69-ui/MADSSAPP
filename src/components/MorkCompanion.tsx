import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Coins,
  Compass,
  FlaskConical,
  Heart,
  MessageCircle,
  Minimize2,
  RotateCw,
  Send,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { MORK_ARCHETYPE_LABELS, type MorkEarStyle } from '../lib/morkCatalog';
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
import { isCustomizationUnlocked, isAiCustomizationAttempt, CUSTOMIZATION_LOCKED_REPLY } from '../lib/customizationLock';
import { generateClientAiReply } from '../lib/freeAiClient';
import {
  getMorkBuddy,
  isValidMorkId,
  MORK_BUDDIES,
  Mork3DBuddyCanvas,
  type MorkBuddyId,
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

interface BuddyChatMsg {
  id: string;
  role: 'user' | 'bot';
  text: string;
}

const TAB_GUIDE_TIPS: Record<string, { title: string; tip: string; quickPrompt: string; feeling: MorkFeeling }> = {
  home: {
    title: 'Home Overview',
    tip: 'Ready to crush today? Try spinning me, tap a quick prompt, or browse my 112 3D buddy skins!',
    quickPrompt: 'Give me a 1-sentence study motivation tip.',
    feeling: 'happy',
  },
  lab: {
    title: 'Science LAB 3D',
    tip: 'Mix real reactions in 3D or ask me to explain any experiment simply for your grade!',
    quickPrompt: 'Explain one cool Physics, Chemistry, or Biology fact simply.',
    feeling: 'excited',
  },
  schoolessentials: {
    title: 'School Essentials',
    tip: 'Planner, Focus Timer, Audio Briefs, Quizzes & Science LAB are all right here.',
    quickPrompt: 'Give me one fast focus technique for exams.',
    feeling: 'guide',
  },
  schoolwork: {
    title: 'School Work',
    tip: 'Need help finishing homework faster? Ask me to break any topic into simple steps!',
    quickPrompt: 'How should I plan my homework so I finish fast?',
    feeling: 'guide',
  },
  ai: {
    title: 'Mork Studio',
    tip: 'Ask anything, generate art/videos, or switch between all 112 distinct 3D buddy skins.',
    quickPrompt: 'What fun things can we learn together today?',
    feeling: 'love',
  },
  learn: {
    title: 'Learn & Games',
    tip: 'Race 10 supercars, challenge friends, or warm up your brain with quick quizzes!',
    quickPrompt: 'Which brain game improves memory the fastest?',
    feeling: 'happy',
  },
  chats: {
    title: 'Chats & Calls',
    tip: 'Message friends, share GIFs, or send me a question whenever you need a quick idea.',
    quickPrompt: 'Suggest a fun icebreaker question for a friend chat.',
    feeling: 'happy',
  },
};

const DEFAULT_TIP = {
  title: 'Mork Companion',
  tip: "I'm your 3D AI buddy! Tap a reaction, ask me anything, or switch between 112 distinct 3D skins.",
  quickPrompt: 'Share a surprising science fact in one sentence.',
  feeling: 'idle' as MorkFeeling,
};

const FEELING_BUBBLE: Partial<Record<MorkFeeling, string>> = {
  love: '💖 Yay! Thanks!',
  dizzy: '💫 Whoa! So dizzy!',
  excited: '✨ Let’s go!',
  happy: '😄 Hehe!',
  thinking: '🤔 Thinking...',
};

const QUICK_PROMPTS = [
  { label: '⚡ Fact', prompt: 'Share one mind-blowing science fact in 1 short sentence.' },
  { label: '😂 Joke', prompt: 'Tell me one short clean student joke.' },
  { label: '🧠 Quiz', prompt: 'Ask me one quick fun trivia question and wait for my answer.' },
  { label: '📚 Tip', prompt: 'Give me one fast memory trick for studying.' },
] as const;


export function MorkCompanion({
  activeTab,
  userName,
  userLevel = 1,
  pendingPrompt,
  onClearPendingPrompt,
  onNavigateTab,
  onOpenFullGuide,
}: MorkCompanionProps) {
  const { profile, privateData, isAdmin, hasUnlimitedCoins, purchaseShopItem, equipCosmetic } = useAuth();
  const [open, setOpen] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const [feeling, setFeeling] = useState<MorkFeeling>('idle');
  const [spinSeed, setSpinSeed] = useState(0);
  const [drawerTab, setDrawerTab] = useState<'chat' | 'buddies'>('chat');
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState<BuddyChatMsg[]>([]);
  const [busy, setBusy] = useState(false);
  const [buddyBusyId, setBuddyBusyId] = useState<string | null>(null);
  const [buddyMsg, setBuddyMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [speaking, setSpeaking] = useState(false);
  const [reactionTag, setReactionTag] = useState<string | null>(null);
  const [pos, setPos] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [buddyArch, setBuddyArch] = useState<'all' | MorkEarStyle>('all');
  const [buddyQuery, setBuddyQuery] = useState('');
  const [previewBuddyId, setPreviewBuddyId] = useState<MorkBuddyId | null>(null);
  const [selectedBuddy, setSelectedBuddy] = useState<MorkBuddyId>(() => {
    try {
      const saved = localStorage.getItem(BUDDY_STORAGE_KEY);
      if (saved && isValidMorkId(saved)) return saved;
    } catch {
      // ignore
    }
    return 'neko';
  });

  const chatScrollRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<{ active: boolean; startY: number; startX: number; origX: number; origY: number; moved: boolean }>({
    active: false,
    startY: 0,
    startX: 0,
    origX: 0,
    origY: 0,
    moved: false,
  });
  const lastShakeRef = useRef<{ lastTrigger: number }>({ lastTrigger: 0 });
  const motionShakeRef = useRef<{ mag: number; peaks: number; lastPeakMs: number }>({
    mag: 0,
    peaks: 0,
    lastPeakMs: 0,
  });
  const dragShakeRef = useRef<{ x: number; y: number; t: number; vx: number; reversals: number }>({
    x: 0,
    y: 0,
    t: 0,
    vx: 0,
    reversals: 0,
  });
  const shakeIndexRef = useRef(0);

  const unlockedSet = useMemo(() => new Set(privateData?.unlockedItems ?? []), [privateData?.unlockedItems]);
  const isBuddyUnlocked = (id: MorkBuddyId) =>
    id === 'neko' || hasUnlimitedCoins || unlockedSet.has(`mork-${id}`) || profile?.equippedMork === id;

  // Keep selectedBuddy aligned with valid cloud profile skin when profile loads
  useEffect(() => {
    const cloudId = profile?.equippedMork;
    if (cloudId && isValidMorkId(cloudId) && isBuddyUnlocked(cloudId)) {
      setSelectedBuddy(cloudId);
      try {
        localStorage.setItem(BUDDY_STORAGE_KEY, cloudId);
      } catch {
        // ignore
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile?.equippedMork]);

  const effectiveBuddyId: MorkBuddyId =
    isValidMorkId(selectedBuddy) && isBuddyUnlocked(selectedBuddy)
      ? selectedBuddy
      : profile?.equippedMork && isValidMorkId(profile.equippedMork) && isBuddyUnlocked(profile.equippedMork)
        ? profile.equippedMork
        : 'neko';
  const activeBuddy = getMorkBuddy(effectiveBuddyId);
  const previewDef = getMorkBuddy(previewBuddyId ?? effectiveBuddyId);
  const info = TAB_GUIDE_TIPS[activeTab] ?? DEFAULT_TIP;

  const lastBotReply = useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i].role === 'bot') return messages[i].text;
    }
    return null;
  }, [messages]);

  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [messages, busy, open, drawerTab]);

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
    { feeling: 'love', bubble: '💖 Ticklish hehe!', sound: 'giggle' },
    { feeling: 'happy', bubble: '😄 Yay! Fun!', sound: 'giggle' },
    { feeling: 'dizzy', bubble: '🌀 Spinning!', sound: 'dizzy' },
    { feeling: 'excited', bubble: '🚀 Turbo boost!', sound: 'giggle' },
  ];

  const triggerShakeReaction = (customMs = 2200) => {
    const now = Date.now();
    if (now - lastShakeRef.current.lastTrigger < 900) return;
    lastShakeRef.current.lastTrigger = now;
    const expr = SHAKE_EXPRESSIONS[shakeIndexRef.current % SHAKE_EXPRESSIONS.length];
    shakeIndexRef.current += 1;
    if (expr.sound === 'dizzy') playMorkDizzy();
    else playMorkGiggle();
    showReaction(expr.feeling, customMs, expr.bubble);
  };

  const triggerPlayAction = (kind: 'wave' | 'spin' | 'love' | 'hype' | 'dizzy') => {
    if (kind === 'spin') {
      playSwitch();
      setSpinSeed((s) => s + 1);
      showReaction('excited', 1400, '🌀 360° Spin!');
    } else if (kind === 'love') {
      playMorkGiggle();
      showReaction('love', 1800, '💖 Besties!');
    } else if (kind === 'hype') {
      playSuccessFanfare();
      setSpinSeed((s) => s + 1);
      showReaction('excited', 1800, '🔥 Lets GO!');
    } else if (kind === 'dizzy') {
      playMorkDizzy();
      showReaction('dizzy', 2000, '💫 Woah!');
    } else {
      playMorkGiggle();
      showReaction('happy', 1600, '👋 Hi there!');
    }
  };

  // Real physical phone shake detection (requires 2 sharp acceleration deltas within 500ms)
  useEffect(() => {
    const onMotion = (e: DeviceMotionEvent) => {
      const acc = e.accelerationIncludingGravity;
      if (!acc) return;
      const mag = Math.hypot(acc.x ?? 0, acc.y ?? 0, acc.z ?? 0);
      const prev = motionShakeRef.current.mag;
      motionShakeRef.current.mag = mag;
      if (prev === 0) return;
      const delta = Math.abs(mag - prev);
      if (delta > 16) {
        const now = performance.now();
        if (now - motionShakeRef.current.lastPeakMs < 500) {
          motionShakeRef.current.peaks += 1;
          if (motionShakeRef.current.peaks >= 2) {
            motionShakeRef.current.peaks = 0;
            triggerShakeReaction(2300);
          }
        } else {
          motionShakeRef.current.peaks = 1;
        }
        motionShakeRef.current.lastPeakMs = now;
      }
    };
    window.addEventListener('devicemotion', onMotion, { passive: true });
    return () => window.removeEventListener('devicemotion', onMotion);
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
    setQuestion('');
    const userMsg: BuddyChatMsg = { id: `u-${Date.now()}`, role: 'user', text: clean };
    const nextHistory = [...messages.slice(-7), userMsg];
    setMessages(nextHistory);

    const unlocked = isCustomizationUnlocked();
    if (!unlocked && isAiCustomizationAttempt(clean)) {
      setMessages((prev) => [...prev.slice(-11), { id: `b-${Date.now()}`, role: 'bot', text: CUSTOMIZATION_LOCKED_REPLY }]);
      setBusy(false);
      setFeeling('idle');
      return;
    }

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
          customizerUnlocked: unlocked,
          messages: nextHistory.map((m) => ({
            role: m.role === 'user' ? 'user' : 'assistant',
            text: m.text,
          })),
        }),
      });
      const ct = res.headers.get('content-type') || '';
      if (!res.ok || !ct.includes('application/json')) {
        const localAnswer = generateClientAiReply(clean, { buddyName: activeBuddy.name });
        setMessages((prev) => [...prev.slice(-11), { id: `b-${Date.now()}`, role: 'bot', text: localAnswer }]);
        playMorkGiggle();
        showReaction('happy', 1800);
        return;
      }
      const data = (await res.json()) as { reply?: string; error?: string };
      const answer =
        data.reply?.trim() ||
        generateClientAiReply(clean, { buddyName: activeBuddy.name });
      setMessages((prev) => [...prev.slice(-11), { id: `b-${Date.now()}`, role: 'bot', text: answer }]);
      playMorkGiggle();
      showReaction('happy', 1800);
    } catch {
      const fallbackAnswer = generateClientAiReply(clean, { buddyName: activeBuddy.name });
      setMessages((prev) => [
        ...prev.slice(-11),
        { id: `b-${Date.now()}`, role: 'bot', text: fallbackAnswer },
      ]);
      playMorkGiggle();
      showReaction('happy', 1800);
    } finally {
      setBusy(false);
    }
  };

  const toggleSpeak = () => {
    const text = lastBotReply || info.tip;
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
    dragShakeRef.current = { x: e.clientX, y: e.clientY, t: performance.now(), vx: 0, reversals: 0 };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    if (Math.abs(dy) > 5 || Math.abs(dx) > 5) dragRef.current.moved = true;
    setPos({ x: dragRef.current.origX + dx, y: dragRef.current.origY + dy });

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

  const onPointerUp = () => {
    if (!dragRef.current.active) return;
    dragRef.current.active = false;
    if (dragRef.current.moved) return;
    playMorkGiggle();
    if (minimized) {
      setMinimized(false);
      setOpen(true);
    } else {
      setOpen((prev) => !prev);
      showReaction('love', 1400);
    }
  };

  const selectOrBuyBuddy = async (id: MorkBuddyId) => {
    const def = getMorkBuddy(id);
    setBuddyMsg(null);
    if (isBuddyUnlocked(id)) {
      playSwitch();
      setSelectedBuddy(id);
      setPreviewBuddyId(id);
      setSpinSeed((s) => s + 1);
      try {
        localStorage.setItem(BUDDY_STORAGE_KEY, id);
      } catch {
        // ignore
      }
      if (profile) {
        setBuddyBusyId(id);
        const synced = await equipCosmetic('mork', id).catch(() => false);
        setBuddyBusyId(null);
        setBuddyMsg({
          ok: true,
          text: synced ? `${def.name} equipped!` : `${def.name} equipped locally (syncing later)`,
        });
      } else {
        setBuddyMsg({ ok: true, text: `${def.name} equipped!` });
      }
      showReaction('excited', 1600, `${def.emoji} Equipped!`);
      return;
    }

    setBuddyBusyId(id);
    const res = await purchaseShopItem(`mork-${id}`);
    setBuddyBusyId(null);
    if (res.ok) {
      playCoin();
      playSuccessFanfare();
      setSelectedBuddy(id);
      setPreviewBuddyId(id);
      setSpinSeed((s) => s + 1);
      try {
        localStorage.setItem(BUDDY_STORAGE_KEY, id);
      } catch {
        // ignore
      }
      showReaction('excited', 1800, `${def.emoji} Unlocked!`);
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
      className="fixed bottom-20 right-4 lg:bottom-5 lg:right-5 z-40 flex flex-col gap-2 items-end"
    >
      {open && (
        <div className="w-[min(352px,calc(100vw-24px))] rounded-3xl bg-white dark:bg-[#0b1120] border border-slate-200 dark:border-cyan-500/35 shadow-2xl overflow-hidden text-slate-900 dark:text-slate-100">
          {/* Header */}
          <div className={`flex items-center justify-between gap-2 px-3.5 py-2.5 bg-gradient-to-r ${activeBuddy.swatch} text-white`}>
            <div className="flex items-center gap-2 min-w-0">
              <span className="h-8 w-8 rounded-xl bg-black/20 flex items-center justify-center text-lg shrink-0">
                {activeBuddy.emoji}
              </span>
              <div className="min-w-0">
                <p className="text-xs font-extrabold leading-tight truncate">
                  {activeBuddy.name} · <span className="text-white/85">{activeBuddy.archetypeLabel}</span>
                </p>
                <p className="text-[10px] text-white/90 truncate">
                  {busy ? 'Thinking…' : `Lv.${userLevel} · ${info.title}`}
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
              Chat &amp; Play
            </button>
            <button
              type="button"
              onClick={() => {
                playTap();
                setDrawerTab('buddies');
                setPreviewBuddyId(effectiveBuddyId);
              }}
              className={`h-8 rounded-xl text-[11px] font-bold transition-colors ${
                drawerTab === 'buddies'
                  ? 'bg-white dark:bg-slate-800 text-blue-700 dark:text-cyan-300 shadow-sm'
                  : 'text-slate-500'
              }`}
            >
              3D Skins ({MORK_BUDDIES.length})
            </button>
          </div>

          {drawerTab === 'chat' ? (
            <div className="p-3 space-y-2.5">
              {/* Interactive Expression / Play Bar */}
              <div className="flex items-center justify-between gap-1 rounded-2xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 p-1">
                {(
                  [
                    { id: 'wave', label: '👋 Hi' },
                    { id: 'spin', label: '🌀 Spin' },
                    { id: 'love', label: '💖 Pet' },
                    { id: 'hype', label: '🔥 Hype' },
                    { id: 'dizzy', label: '💫 Dizzy' },
                  ] as const
                ).map((act) => (
                  <button
                    key={act.id}
                    type="button"
                    onClick={() => triggerPlayAction(act.id)}
                    className="flex-1 rounded-xl py-1.5 text-[10.5px] font-bold text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800 hover:shadow-sm transition active:scale-95"
                  >
                    {act.label}
                  </button>
                ))}
              </div>

              {/* Scrollable Multi-Turn Mini-Chat */}
              <div
                ref={chatScrollRef}
                className="max-h-44 min-h-[96px] overflow-y-auto space-y-2 pr-1"
              >
                {messages.length === 0 ? (
                  <div className="rounded-2xl bg-slate-100/90 dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 px-3 py-2.5 text-xs leading-relaxed text-slate-700 dark:text-slate-200">
                    Hey{userName ? ` ${userName.split(' ')[0]}` : ''}! {info.tip}
                  </div>
                ) : (
                  messages.map((m) => (
                    <div
                      key={m.id}
                      className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-[88%] rounded-2xl px-3 py-2 text-[11.5px] leading-relaxed whitespace-pre-wrap ${
                          m.role === 'user'
                            ? `bg-gradient-to-br ${activeBuddy.swatch} text-white font-medium`
                            : 'bg-slate-100 dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 text-slate-800 dark:text-slate-100'
                        }`}
                      >
                        {m.text}
                      </div>
                    </div>
                  ))
                )}
                {busy && (
                  <div className="flex justify-start">
                    <div className="rounded-2xl bg-slate-100 dark:bg-slate-900 px-3 py-2 text-[11px] font-semibold text-slate-500 animate-pulse">
                      Thinking…
                    </div>
                  </div>
                )}
              </div>

              {/* One-tap Smart AI Prompts */}
              <div className="flex flex-wrap gap-1.5">
                {QUICK_PROMPTS.map((q) => (
                  <button
                    key={q.label}
                    type="button"
                    disabled={busy}
                    onClick={() => void askMork(q.prompt)}
                    className="rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-cyan-50 dark:hover:bg-cyan-950/50 border border-transparent hover:border-cyan-400/40 px-2.5 py-1 text-[10.5px] font-bold transition disabled:opacity-50"
                  >
                    {q.label}
                  </button>
                ))}
              </div>

              {/* Quick App Navigation */}
              <div className="flex flex-wrap gap-1.5 pt-1 border-t border-slate-100 dark:border-slate-800/80">
                <button
                  type="button"
                  onClick={() => {
                    playSwitch();
                    onNavigateTab('learn');
                    setOpen(false);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-slate-100/80 dark:bg-slate-800/80 hover:bg-blue-50 dark:hover:bg-slate-700 px-2 py-1 text-[10.5px] font-semibold"
                >
                  <Sparkles className="h-3 w-3 text-blue-600 dark:text-blue-300" />
                  Games
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playSwitch();
                    onNavigateTab('lab');
                    setOpen(false);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-slate-100/80 dark:bg-slate-800/80 hover:bg-cyan-50 dark:hover:bg-cyan-950/60 px-2 py-1 text-[10.5px] font-semibold"
                >
                  <FlaskConical className="h-3 w-3 text-cyan-500" />
                  3D Lab
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playSwitch();
                    onOpenFullGuide();
                    setOpen(false);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-slate-100/80 dark:bg-slate-800/80 px-2 py-1 text-[10.5px] font-semibold"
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
                  className="inline-flex items-center gap-1 rounded-lg bg-slate-100/80 dark:bg-slate-800/80 px-2 py-1 text-[10.5px] font-semibold"
                >
                  <MessageCircle className="h-3 w-3 text-emerald-500" />
                  Studio
                </button>
                {messages.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setMessages([])}
                    className="ml-auto text-[10px] font-semibold text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 px-1.5"
                  >
                    Clear
                  </button>
                )}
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
              const previewUnlocked = isBuddyUnlocked(previewDef.id);
              const previewActive = effectiveBuddyId === previewDef.id;
              const previewCanAfford = hasUnlimitedCoins || (profile?.coins ?? 0) >= previewDef.price;

              return (
                <div className="p-3 space-y-2.5">
                  {/* Live 3D Showcase Stage */}
                  <div className="relative rounded-2xl bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 border border-slate-700/80 p-2.5 flex items-center gap-3 overflow-hidden">
                    <div
                      className={`pointer-events-none absolute -left-6 -bottom-6 h-28 w-28 rounded-full bg-gradient-to-br ${previewDef.swatch} opacity-35 blur-2xl`}
                    />
                    <div className="relative shrink-0 h-[108px] w-[108px] flex items-center justify-center">
                      <Mork3DBuddyCanvas
                        buddyId={previewDef.id}
                        feeling={feeling === 'idle' ? 'happy' : feeling}
                        size={108}
                        spinTrigger={spinSeed}
                      />
                    </div>
                    <div className="relative min-w-0 flex-1 space-y-1.5 text-white">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className={`px-1.5 py-0.5 rounded-md bg-gradient-to-r ${previewDef.swatch} text-[9px] font-black uppercase tracking-wide`}>
                          {MORK_ARCHETYPE_LABELS[previewDef.earStyle].label}
                        </span>
                        <span className="text-[9px] font-bold uppercase text-slate-300">
                          {previewDef.finish}
                        </span>
                      </div>
                      <p className="text-xs font-extrabold truncate">{previewDef.name}</p>
                      <p className="text-[10px] text-slate-300 leading-snug line-clamp-2">
                        {previewDef.tagline}
                      </p>
                      <div className="flex items-center gap-1.5 pt-0.5">
                        <button
                          type="button"
                          disabled={buddyBusyId === previewDef.id || (!previewUnlocked && !previewCanAfford)}
                          onClick={() => void selectOrBuyBuddy(previewDef.id)}
                          className={`flex-1 min-h-[28px] rounded-lg px-2.5 text-[10.5px] font-extrabold transition ${
                            previewActive
                              ? 'bg-emerald-500 text-slate-950'
                              : previewUnlocked
                                ? 'bg-cyan-400 hover:bg-cyan-300 text-slate-950'
                                : 'bg-amber-400 hover:bg-amber-300 text-slate-950 disabled:opacity-45'
                          }`}
                        >
                          {buddyBusyId === previewDef.id
                            ? 'Saving…'
                            : previewActive
                              ? '✓ Equipped'
                              : previewUnlocked
                                ? 'Equip Skin'
                                : isAdmin
                                  ? 'Unlock ∞'
                                  : `Unlock · ${previewDef.price}🪙`}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            playSwitch();
                            setSpinSeed((s) => s + 1);
                          }}
                          title="Spin 3D model"
                          className="h-7 w-7 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center text-white"
                        >
                          <RotateCw className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => triggerPlayAction('love')}
                          title="Pet buddy"
                          className="h-7 w-7 rounded-lg bg-white/10 hover:bg-rose-500/40 flex items-center justify-center text-rose-300"
                        >
                          <Heart className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Coin Balance Bar */}
                  <div className="flex items-center justify-between rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-800/60 px-2.5 py-1 text-[10.5px] font-bold">
                    <span className="text-slate-600 dark:text-slate-300">
                      {MORK_BUDDIES.length} Unique 3D Skins
                    </span>
                    <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-300">
                      <Coins className="h-3 w-3" />
                      {formatCoins(profile?.coins ?? 0, isAdmin)}
                    </span>
                  </div>

                  {/* Fast Filter Pills + Search */}
                  <div className="flex gap-1 overflow-x-auto pb-0.5 no-scrollbar">
                    <button
                      type="button"
                      onClick={() => {
                        playTap();
                        setBuddyArch('all');
                      }}
                      className={`shrink-0 rounded-lg px-2 py-1 text-[10px] font-bold transition ${
                        buddyArch === 'all'
                          ? 'bg-cyan-500 text-slate-950'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      All ({MORK_BUDDIES.length})
                    </button>
                    {(Object.keys(MORK_ARCHETYPE_LABELS) as MorkEarStyle[]).map((key) => {
                      const infoChip = MORK_ARCHETYPE_LABELS[key];
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => {
                            playTap();
                            setBuddyArch(key);
                          }}
                          className={`shrink-0 rounded-lg px-2 py-1 text-[10px] font-bold transition ${
                            buddyArch === key
                              ? 'bg-cyan-500 text-slate-950'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {infoChip.emoji} {infoChip.label}
                        </button>
                      );
                    })}
                  </div>

                  <input
                    type="text"
                    value={buddyQuery}
                    onChange={(e) => setBuddyQuery(e.target.value)}
                    placeholder="Search 112 skins (Hyper, Dragon, Sakura...)"
                    className="w-full h-8 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 px-2.5 text-[11px] text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-cyan-500"
                  />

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

                  {/* Filtered 112 Skins Grid */}
                  <div className="grid grid-cols-2 gap-1.5 max-h-56 overflow-y-auto pr-0.5">
                    {MORK_BUDDIES.filter((b) => {
                      if (buddyArch !== 'all' && b.earStyle !== buddyArch) return false;
                      const q = buddyQuery.trim().toLowerCase();
                      if (q && !`${b.name} ${b.archetypeLabel} ${b.finish}`.toLowerCase().includes(q)) return false;
                      return true;
                    }).map((b) => {
                      const unlocked = isBuddyUnlocked(b.id);
                      const active = effectiveBuddyId === b.id;
                      const previewing = previewDef.id === b.id;
                      return (
                        <button
                          key={b.id}
                          type="button"
                          onClick={() => {
                            playTap();
                            setPreviewBuddyId(b.id);
                            setSpinSeed((s) => s + 1);
                            if (unlocked && !active) {
                              void selectOrBuyBuddy(b.id);
                            }
                          }}
                          className={`rounded-xl p-2 text-left border transition-colors ${
                            active
                              ? 'border-emerald-400 bg-emerald-50/70 dark:bg-emerald-950/35 ring-1 ring-emerald-400/50'
                              : previewing
                                ? 'border-cyan-400 bg-cyan-50/80 dark:bg-cyan-950/50 ring-1 ring-cyan-400/50'
                                : 'border-slate-200 dark:border-slate-800 hover:border-cyan-400/60 bg-slate-50/70 dark:bg-slate-950/50'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className={`h-6 w-6 rounded-lg bg-gradient-to-br ${b.swatch} flex items-center justify-center text-xs shadow-sm`}>
                              {b.emoji}
                            </span>
                            {active ? (
                              <span className="rounded-full bg-emerald-500 text-slate-950 px-1.5 py-0.5 text-[8.5px] font-black">
                                On
                              </span>
                            ) : unlocked ? (
                              <span className="rounded-full bg-cyan-500/20 text-cyan-700 dark:text-cyan-300 px-1.5 py-0.5 text-[8.5px] font-bold">
                                Own
                              </span>
                            ) : (
                              <span className="rounded-full bg-amber-400/25 text-amber-800 dark:text-amber-200 px-1.5 py-0.5 text-[8.5px] font-extrabold">
                                {hasUnlimitedCoins ? '∞' : b.price}
                              </span>
                            )}
                          </div>
                          <p className="mt-1 text-[10px] font-extrabold truncate">{b.name}</p>
                          <p className="text-[9px] text-slate-500 truncate">{b.archetypeLabel} · {b.finish}</p>
                        </button>
                      );
                    })}
                  </div>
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

      {/* Floating feeling bubble (only shown when actively reacting to user interaction) */}
      {reactionTag && !open && (
        <div className="rounded-full bg-slate-900/90 text-white px-3 py-1 text-[11px] font-extrabold shadow-lg border border-cyan-400/50 animate-bounce">
          {reactionTag}
        </div>
      )}

      {/* Floating 3D Buddy Trigger with soft theme glow */}
      <button
        type="button"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        aria-label="Interact with 3D Mork AI Buddy"
        title={`${activeBuddy.name} (${activeBuddy.archetypeLabel}) — Drag to move, shake to play, tap to chat`}
        className="group relative flex items-center justify-center rounded-full cursor-grab active:cursor-grabbing hover:scale-105 transition-transform touch-none"
      >
        <span
          className={`pointer-events-none absolute inset-2 rounded-full bg-gradient-to-br ${activeBuddy.swatch} opacity-25 blur-xl group-hover:opacity-45 transition-opacity`}
        />
        <span className="relative drop-shadow-[0_12px_22px_rgba(15,23,42,0.38)]">
          <Mork3DBuddyCanvas
            buddyId={effectiveBuddyId}
            feeling={feeling}
            size={92}
            spinTrigger={spinSeed}
            paused={open && drawerTab === 'buddies'}
          />
        </span>
        {!open && (
          <span className="pointer-events-none absolute -top-2 opacity-0 group-hover:opacity-100 transition-opacity rounded-full bg-slate-950/90 text-white px-2 py-0.5 text-[9.5px] font-extrabold whitespace-nowrap shadow-md">
            {activeBuddy.name}
          </span>
        )}
      </button>
    </div>
  );
}
