import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import {
  Box,
  Brain,
  CarFront,
  CheckCircle2,
  Crown,
  Eye,
  Flame,
  Gamepad2,
  Globe,
  GraduationCap,
  Grid3x3,
  Heart,
  HelpCircle,
  Keyboard,
  Play,
  RefreshCw,
  Smile,
  Sparkles,
  Timer,
  TrendingUp,
  Trophy,
  UserPlus,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { logHistoryEvent } from '../lib/activityHistory';
import {
  playCoin,
  playCorrect,
  playMatch,
  playStartGame,
  playTap,
  playToneForGrid,
  playVictory,
  playWheelTick,
  playWrong,
} from '../lib/sounds';

import {
  EXTRA_GAMES_META,
  ExtraArcadeGames,
  type ExtraGameId,
  type GameCategory,
} from './ExtraArcadeGames';
import { ARCADE_100_META } from '../data/arcade100Catalog';
import { Arcade100Engines } from './Arcade100Engines';
import { CLASSIC_100_GAMES, CLASSIC_CATEGORIES, type ClassicCategory } from '../data/classic100Catalog';
import { Classic100Engines } from './Classic100Engines';
import { TWO_PLAYER_100_GAMES, TWO_PLAYER_CATEGORIES, type TwoPlayerCategory } from '../data/twoPlayer100Catalog';
import { TwoPlayer100Engines, type TwoPlayerPlayStyle } from './TwoPlayer100Engines';
import type { ClassMember } from '../lib/types';
import { RealWorldCoachPanel } from './RealWorldCoachPanel';
import { GameBotCoachBanner } from './GameBotCoachBanner';
import { EduKnowledgeBar, getEduDomainForGame } from './EduChallengeModal';

const BUILTIN_EDU_TITLES: Record<string, string> = {
  math: 'Math Blitz',
  matcher: 'Concept Matcher',
  scramble: 'Word Scramble',
  truefalse: 'True / False Sprint',
  memory: 'Memory Grid',
  typing: 'Speed Typing',
  emoji: 'Emoji Riddle Quest',
  stroop: 'Color Stroop Sprint',
  sequence: 'Sequence Logic',
  flags: 'Flag & Capital Blitz',
  hangman: 'Hang-Word Rescue',
};

import { QuizArenaMP } from './QuizArenaMP';
import { Racing3DGame } from './Racing3DGame';
import { GameViewportShell } from './GameViewportShell';
import { useGameInvites } from '../contexts/GameInviteContext';

type GameWay = 'edu' | 'classic' | '2p' | 'mp';
type GameId = string;

const EXTRA_GAME_IDS = new Set<string>(EXTRA_GAMES_META.map((m) => m.id));
const ARCADE_100_IDS = new Set<string>(ARCADE_100_META.map((m) => m.id));

const BEST_SCORE_PREFIX = 'madssapp_game_best_';
const WHEEL_DATE_KEY = 'madss_daily_wheel_date';

function getTodayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function readBest(game: string): number {
  try {
    return Number(window.localStorage.getItem(`${BEST_SCORE_PREFIX}${game}`) || '0');
  } catch {
    return 0;
  }
}

function saveBest(game: string, score: number): number {
  const prev = readBest(game);
  const next = Math.max(prev, score);
  try {
    window.localStorage.setItem(`${BEST_SCORE_PREFIX}${game}`, String(next));
  } catch {
    // ignore storage issues
  }
  return next;
}

function shuffle<T>(arr: T[]): T[] {
  return [...arr].sort(() => Math.random() - 0.5);
}

// ---------- Game Banks ----------
const MATCHER_DECKS: Array<{ name: string; pairs: Array<{ key: string; term: string; def: string }> }> = [
  {
    name: 'Biology & Science',
    pairs: [
      { key: 'mito', term: 'Mitochondria', def: 'Powerhouse of the cell' },
      { key: 'chloro', term: 'Chlorophyll', def: 'Captures sunlight in leaves' },
      { key: 'osmosis', term: 'Osmosis', def: 'Water crossing a membrane' },
      { key: 'evap', term: 'Evaporation', def: 'Liquid turning to vapor' },
      { key: 'atom', term: 'Atom', def: 'Basic unit of matter' },
      { key: 'gravity', term: 'Gravity', def: 'Pulls mass toward Earth' },
    ],
  },
  {
    name: 'Space Explorer',
    pairs: [
      { key: 'mars', term: 'Mars', def: 'The Red Planet' },
      { key: 'saturn', term: 'Saturn', def: 'Famous icy ring system' },
      { key: 'jupiter', term: 'Jupiter', def: 'Largest solar system planet' },
      { key: 'venus', term: 'Venus', def: 'Hottest planet in orbit' },
      { key: 'comet', term: 'Comet', def: 'Ice ball with glowing tail' },
      { key: 'nebula', term: 'Nebula', def: 'Giant star-forming cloud' },
    ],
  },
  {
    name: 'Coding Basics',
    pairs: [
      { key: 'algo', term: 'Algorithm', def: 'Step-by-step recipe' },
      { key: 'loop', term: 'Loop', def: 'Repeats actions automatically' },
      { key: 'bug', term: 'Bug', def: 'Mistake hiding in code' },
      { key: 'stack', term: 'Stack', def: 'Last-In, First-Out list' },
      { key: 'bool', term: 'Boolean', def: 'True or False value' },
      { key: 'api', term: 'API', def: 'Bridge letting apps talk' },
    ],
  },
];

const SCRAMBLE_WORDS = [
  { word: 'GALAXY', hint: 'A huge system of stars and dust' },
  { word: 'FRACTION', hint: 'A part of a whole written with a slash' },
  { word: 'VOLCANO', hint: 'Mountain that erupts with lava' },
  { word: 'ECOSYSTEM', hint: 'Living and non-living things interacting' },
  { word: 'TRIANGLE', hint: 'Three-sided polygon' },
  { word: 'OXYGEN', hint: 'Gas humans breathe to survive' },
  { word: 'COMPASS', hint: 'Tool that always points north' },
  { word: 'ECLIPSE', hint: 'When the Moon blocks the Sun' },
  { word: 'GRAVITY', hint: 'Force keeping us on Earth' },
  { word: 'QUANTUM', hint: 'Smallest discrete amount in physics' },
  { word: 'NEUTRON', hint: 'Neutral particle inside an atom' },
  { word: 'BATTERY', hint: 'Stores chemical energy for power' },
  { word: 'CIRCUIT', hint: 'Closed loop for electric current' },
  { word: 'GLACIER', hint: 'Slow-moving giant river of ice' },
  { word: 'EQUATOR', hint: 'Imaginary 0° latitude line' },
  { word: 'RAINBOW', hint: 'Spectrum of light after rain' },
  { word: 'BROWSER', hint: 'App used to open websites' },
  { word: 'ARCHIVE', hint: 'Collection of saved history' },
  { word: 'CRYSTAL', hint: 'Solid with repeating lattice pattern' },
  { word: 'COMET', hint: 'Icy visitor orbiting the Sun' },
  { word: 'SYMPHONY', hint: 'Grand piece of orchestral music' },
  { word: 'FOSSIL', hint: 'Ancient life preserved in rock' },
  { word: 'JOURNAL', hint: 'Notebook for daily thoughts' },
  { word: 'MAGNET', hint: 'Attracts iron with north & south poles' },
];

const TF_FACTS = [
  { q: 'Sound travels faster in water than in air.', a: true, exp: 'Molecules are packed closer together in water.' },
  { q: 'Venus is the closest planet to the Sun.', a: false, exp: 'Mercury is closest; Venus is the hottest.' },
  { q: 'An octopus has three hearts.', a: true, exp: 'Two pump blood to gills, one to the body.' },
  { q: 'Zero is an odd number.', a: false, exp: 'Zero is divisible by 2, so it is even.' },
  { q: 'Light takes about 8 minutes to reach Earth from the Sun.', a: true, exp: 'At ~300,000 km/s it travels 150 million km.' },
  { q: 'Bats are blind.', a: false, exp: 'Bats can see well; they also use echolocation.' },
  { q: 'The human body has 206 adult bones.', a: true, exp: 'Babies have more, and some fuse as we grow.' },
  { q: 'Penguins live naturally in the Arctic.', a: false, exp: 'Wild penguins live in the Southern Hemisphere.' },
  { q: 'DNA stands for Deoxyribonucleic Acid.', a: true, exp: 'It carries genetic instructions for life.' },
  { q: 'Gold has the chemical symbol Gd.', a: false, exp: 'Gold is Au (from Latin aurum).' },
  { q: 'Honey never spoils when kept sealed.', a: true, exp: 'Its acidity and low water keep microbes away.' },
  { q: 'Bananas are berries botanically.', a: true, exp: 'Botanically bananas qualify as true berries!' },
  { q: 'Lightning is cooler than the surface of the Sun.', a: false, exp: 'Lightning reaches ~30,000°C — 5× hotter!' },
  { q: 'Sharks have bones made of steel.', a: false, exp: 'Shark skeletons are light, flexible cartilage.' },
  { q: 'Octopuses have blue blood.', a: true, exp: 'Copper-based hemocyanin makes it blue.' },
  { q: 'Antarctica is the largest desert on Earth.', a: true, exp: 'Deserts are defined by low rainfall, not heat.' },
  { q: 'A group of flamingos is called a flamboyance.', a: true, exp: 'One of nature’s coolest collective nouns.' },
  { q: 'Diamond and graphite are both pure carbon.', a: true, exp: 'Same element, different atomic lattice.' },
  { q: 'Sound travels effortlessly through space vacuum.', a: false, exp: 'Sound waves need a medium like air or water.' },
  { q: 'Jupiter is the smallest gas giant.', a: false, exp: 'Jupiter is the largest planet in our solar system.' },
  { q: 'Water boils at a lower temperature on high mountains.', a: true, exp: 'Lower atmospheric pressure lowers boiling point.' },
  { q: 'Your brain builds new connections every time you practice.', a: true, exp: 'That superpower is called neuroplasticity!' },
  { q: 'Dolphins are fish.', a: false, exp: 'Dolphins are warm-blooded mammals that breathe air.' },
  { q: 'Chlorophyll gives leaves their green color.', a: true, exp: 'It absorbs red/blue light and reflects green.' },
];

const TYPING_SENTENCES = [
  'Curiosity sparks discovery and turns hard topics into exciting adventures.',
  'Great programmers break big puzzles into tiny, testable building blocks.',
  'Sunlight feeds plants through chlorophyll while releasing crisp oxygen.',
  'Consistency beats intensity when building a winning daily study streak.',
  'End-to-end encryption locks private messages so only friends can read them.',
  'Every wrong answer is just a helpful clue pointing closer to mastery.',
  'The speed of light zooms nearly three hundred thousand kilometers per second.',
  'Learning with music, visuals, and games makes memory stick twice as fast.',
];

const EMOJI_RIDDLES = [
  { emojis: '🍎⬇️🌍', answer: 'GRAVITY', hint: 'Isaac Newton famously discovered it' },
  { emojis: '☀️🌿💨', answer: 'PHOTOSYNTHESIS', hint: 'How plants make food from sunlight' },
  { emojis: '💻🐛🔍', answer: 'DEBUGGING', hint: 'Hunting mistakes inside code' },
  { emojis: '🌙⬛☀️', answer: 'ECLIPSE', hint: 'Sky event when shadows line up' },
  { emojis: '💧☁️🌧️', answer: 'WATER CYCLE', hint: 'Evaporation, condensation, rain' },
  { emojis: '🌋🔥🪨', answer: 'VOLCANO', hint: 'Mountain that erupts molten lava' },
  { emojis: '🔒💬🔑', answer: 'ENCRYPTION', hint: 'Keeps private chats secret' },
  { emojis: '🚀🔴🪐', answer: 'MARS', hint: 'Earth’s rusty red neighbor' },
  { emojis: '🧲🧭⬆️', answer: 'COMPASS', hint: 'Always points north for explorers' },
  { emojis: '⚡💡🔋', answer: 'ELECTRICITY', hint: 'Powers your phone and lights' },
  { emojis: '🧬🔬🧫', answer: 'BIOLOGY', hint: 'The science of living things' },
  { emojis: '🎨🎬✨', answer: 'STUDIO', hint: 'Where posters and clips are born' },
];

const WHEEL_SEGMENTS = [
  { label: '+15 XP', xp: 15, coins: 0, color: '#6366f1' },
  { label: '+8 Coins', xp: 0, coins: 8, color: '#f59e0b' },
  { label: '+25 XP', xp: 25, coins: 0, color: '#0d9488' },
  { label: '+12 Coins', xp: 0, coins: 12, color: '#ec4899' },
  { label: '+20 XP · 5c', xp: 20, coins: 5, color: '#8b5cf6' },
  { label: '+30 XP!', xp: 30, coins: 8, color: '#10b981' },
  { label: '+10 Coins', xp: 0, coins: 10, color: '#3b82f6' },
  { label: 'JACKPOT!', xp: 45, coins: 22, color: '#f97316' },
];

function makeMathProblem(level: number) {
  const ops = level >= 3 ? ['+', '-', '×', '÷'] : level >= 2 ? ['+', '-', '×'] : ['+', '-'];
  const op = ops[Math.floor(Math.random() * ops.length)];
  const max = Math.min(95, 22 + level * 9);
  let a = Math.floor(Math.random() * max) + 6;
  let b = Math.floor(Math.random() * max) + 6;
  let answer = 0;
  if (op === '+') answer = a + b;
  else if (op === '-') {
    if (b > a) [a, b] = [b, a];
    answer = a - b;
  } else if (op === '×') {
    a = Math.floor(Math.random() * (10 + Math.min(8, level * 2))) + 4;
    b = Math.floor(Math.random() * 11) + 3;
    answer = a * b;
  } else {
    b = Math.floor(Math.random() * 11) + 2;
    answer = Math.floor(Math.random() * (10 + Math.min(8, level * 2))) + 2;
    a = b * answer;
  }
  const opts = new Set<number>([answer]);
  while (opts.size < 4) {
    const delta = Math.floor(Math.random() * 5) + 1;
    const candidate = answer + (Math.random() > 0.5 ? delta : -delta);
    if (candidate >= 0) opts.add(candidate);
  }
  return {
    label: `${a} ${op} ${b} = ?`,
    answer,
    options: shuffle(Array.from(opts)),
  };
}

function scrambleWord(word: string): string {
  const chars = word.split('');
  let out = word;
  for (let i = 0; i < 8 && out === word; i++) {
    out = shuffle(chars).join('');
  }
  return out;
}

export function EduGamesHub({
  members = [],
}: {
  members?: ClassMember[];
} = {}) {
  const { awardXpAndCoins } = useAuth();
  const { openInviteModal } = useGameInvites();
  const [way, setWay] = useState<GameWay>('edu');
  const [activeMpGame, setActiveMpGame] = useState<'none' | 'quizarena'>('none');
  const [racingMode, setRacingMode] = useState<'bots' | 'friends'>('bots');
  const [game, setGame] = useState<GameId>('menu');
  const [gameCategory, setGameCategory] = useState<'all' | GameCategory>('all');
  const [gameQuery, setGameQuery] = useState('');
  const [eduLimit, setEduLimit] = useState(120);
  const [classicCat, setClassicCat] = useState<'All' | ClassicCategory>('All');
  const [classicQuery, setClassicQuery] = useState('');
  const [classicLimit, setClassicLimit] = useState(120);
  const [activeClassicId, setActiveClassicId] = useState<string | null>(null);
  const [twoPCat, setTwoPCat] = useState<'All' | TwoPlayerCategory>('All');
  const [twoPQuery, setTwoPQuery] = useState('');
  const [twoPLimit, setTwoPLimit] = useState(120);
  const [active2pGame, setActive2pGame] = useState<{ id: string; mode: TwoPlayerPlayStyle } | null>(null);
  const [sportsCoachOpen, setSportsCoachOpen] = useState(false);
  const [rewardBanner, setRewardBanner] = useState<string | null>(null);
  const [eduBoostActive, setEduBoostActive] = useState(false);
  const [previewGame, setPreviewGame] = useState<{
    id: string;
    title: string;
    desc: string;
    emoji: string;
    category: string;
    accent?: string;
    gradient?: string;
    best?: number;
    howToPlay: string;
    controls: string;
    highlights?: string[];
    onPlay: () => void;
    onPlayLabel?: string;
    onPlayFriend?: () => void;
    onInvite?: () => void;
  } | null>(null);

  // ---------- Daily Lucky Study Wheel ----------
  const [wheelSpunToday, setWheelSpunToday] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(WHEEL_DATE_KEY) === getTodayKey();
    } catch {
      return false;
    }
  });
  const [wheelSpinning, setWheelSpinning] = useState(false);
  const [wheelAngle, setWheelAngle] = useState(0);
  const [wheelResult, setWheelResult] = useState<string | null>(null);

  const giveReward = async (xp: number, coins: number, gameTitle: string, scoreSummary: string) => {
    const allIds = [
      'math', 'matcher', 'scramble', 'truefalse', 'memory', 'typing',
      'emoji', 'stroop', 'sequence', 'flags', 'hangman',
      ...EXTRA_GAMES_META.map((m) => m.id),
      ...ARCADE_100_META.map((m) => m.id),
    ];
    const daySeed = getTodayKey().split('-').reduce((acc, part) => acc + Number(part), 0);
    const isFeatured = allIds[daySeed % allIds.length] === game;
    const scaledXp = Math.max(0, Math.round(xp * 0.55));
    const scaledCoins = Math.max(0, Math.round(coins * 0.5));
    const eduMult = eduBoostActive ? 2 : 1;
    const finalXp = (isFeatured ? Math.round(scaledXp * 1.5) : scaledXp) * eduMult;
    const finalCoins = (isFeatured ? Math.round(scaledCoins * 1.5) : scaledCoins) * eduMult;
    setEduBoostActive(false);
    logHistoryEvent({
      category: 'game',
      title: `${gameTitle}${isFeatured ? ' (1.5× Featured)' : ''}${eduMult === 2 ? ' (2× Study Boost)' : ''}`,
      subtitle: scoreSummary,
      meta: `+${finalXp} XP · +${finalCoins} Coins`,
    });
    try {
      await awardXpAndCoins(finalXp, finalCoins);
      playCoin();
      setRewardBanner(
        `+${finalXp} XP · +${finalCoins} Coins${isFeatured ? ' (1.5× Featured!)' : ''}${eduMult === 2 ? ' · 2× Study Boost!' : ''} earned!`
      );
    } catch {
      setRewardBanner('Round complete!');
    }
  };

  const spinWheel = () => {
    if (wheelSpinning || wheelSpunToday) return;
    setWheelSpinning(true);
    setWheelResult(null);
    playTap();

    const winIndex = Math.floor(Math.random() * WHEEL_SEGMENTS.length);
    const sliceDeg = 360 / WHEEL_SEGMENTS.length;
    const targetDeg = 360 * 5 + (360 - winIndex * sliceDeg - sliceDeg / 2);
    setWheelAngle((prev) => prev + targetDeg);

    let tickCount = 0;
    const tickTimer = window.setInterval(() => {
      tickCount++;
      playWheelTick();
      if (tickCount >= 12) window.clearInterval(tickTimer);
    }, 180);

    window.setTimeout(async () => {
      window.clearInterval(tickTimer);
      setWheelSpinning(false);
      setWheelSpunToday(true);
      try {
        window.localStorage.setItem(WHEEL_DATE_KEY, getTodayKey());
      } catch {
        // ignore
      }
      const prize = WHEEL_SEGMENTS[winIndex];
      playVictory();
      setWheelResult(`Won ${prize.label}!`);
      await giveReward(prize.xp, prize.coins, 'Daily Lucky Study Wheel', `Landed on ${prize.label}`);
    }, 2800);
  };

  // ---------- 1. Math Blitz ----------
  const [mScore, setMScore] = useState(0);
  const [mCombo, setMCombo] = useState(0);
  const [mTime, setMTime] = useState(32);
  const [mRunning, setMRunning] = useState(false);
  const [mProblem, setMProblem] = useState(() => makeMathProblem(1));

  useEffect(() => {
    if (game !== 'math' || !mRunning) return;
    const id = window.setInterval(() => {
      setMTime((t) => {
        if (t <= 1) {
          setMRunning(false);
          playVictory();
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [game, mRunning]);

  useEffect(() => {
    if (game === 'math' && !mRunning && mTime === 0) {
      saveBest('math', mScore);
      void giveReward(Math.max(10, mScore * 6), Math.max(5, mScore * 3), 'Math Blitz', `Score ${mScore}`);
    }
  }, [game, mRunning, mTime]);

  const startMath = () => {
    playTap();
    setRewardBanner(null);
    setMScore(0);
    setMCombo(0);
    setMTime(32);
    setMProblem(makeMathProblem(1));
    setMRunning(true);
    setGame('math');
  };

  const pickMath = (val: number) => {
    if (!mRunning) return;
    if (val === mProblem.answer) {
      playCorrect();
      const nextScore = mScore + 1 + (mCombo >= 2 ? 1 : 0);
      setMScore(nextScore);
      setMCombo((c) => c + 1);
      setMProblem(makeMathProblem(1 + Math.floor(nextScore / 4)));
    } else {
      playWrong();
      setMCombo(0);
      setMProblem(makeMathProblem(1 + Math.floor(mScore / 4)));
    }
  };

  // ---------- 2. Concept Matcher (3 Rotating Decks) ----------
  interface MatchCard {
    uid: string;
    pairKey: string;
    text: string;
    kind: 'term' | 'def';
  }
  const [deckName, setDeckName] = useState(MATCHER_DECKS[0].name);
  const [pairCount, setPairCount] = useState(MATCHER_DECKS[0].pairs.length);
  const [cards, setCards] = useState<MatchCard[]>([]);
  const [flipped, setFlipped] = useState<string[]>([]);
  const [matched, setMatched] = useState<string[]>([]);
  const [moves, setMoves] = useState(0);

  const startMatcher = () => {
    playTap();
    setRewardBanner(null);
    const chosenDeck = MATCHER_DECKS[Math.floor(Math.random() * MATCHER_DECKS.length)];
    setDeckName(chosenDeck.name);
    setPairCount(chosenDeck.pairs.length);
    const deck: MatchCard[] = [];
    chosenDeck.pairs.forEach((p) => {
      deck.push({ uid: `${p.key}_t`, pairKey: p.key, text: p.term, kind: 'term' });
      deck.push({ uid: `${p.key}_d`, pairKey: p.key, text: p.def, kind: 'def' });
    });
    setCards(shuffle(deck));
    setFlipped([]);
    setMatched([]);
    setMoves(0);
    setGame('matcher');
  };

  const tapCard = (card: MatchCard) => {
    if (matched.includes(card.pairKey) || flipped.includes(card.uid) || flipped.length === 2) return;
    playTap();
    const nextFlipped = [...flipped, card.uid];
    setFlipped(nextFlipped);

    if (nextFlipped.length === 2) {
      setMoves((mv) => mv + 1);
      const first = cards.find((c) => c.uid === nextFlipped[0]);
      if (first && first.pairKey === card.pairKey) {
        playMatch();
        const nextMatched = [...matched, card.pairKey];
        setMatched(nextMatched);
        setFlipped([]);
        if (nextMatched.length === pairCount) {
          playVictory();
          const scoreVal = Math.max(10, 100 - moves * 4);
          saveBest('matcher', scoreVal);
          void giveReward(45, 25, `Concept Matcher (${deckName})`, `Finished in ${moves + 1} moves`);
        }
      } else {
        window.setTimeout(() => {
          playWrong();
          setFlipped([]);
        }, 620);
      }
    }
  };

  // ---------- 3. Word Scramble (Shuffled 8-word round from 24+) ----------
  const [wsRound, setWsRound] = useState(() => shuffle(SCRAMBLE_WORDS).slice(0, 8));
  const [wsIdx, setWsIdx] = useState(0);
  const [wsShuffled, setWsShuffled] = useState('');
  const [wsInput, setWsInput] = useState('');
  const [wsScore, setWsScore] = useState(0);
  const [wsMsg, setWsMsg] = useState<string | null>(null);
  const [wsDone, setWsDone] = useState(false);

  const startScramble = () => {
    playTap();
    setRewardBanner(null);
    const round = shuffle(SCRAMBLE_WORDS).slice(0, 8);
    setWsRound(round);
    setWsIdx(0);
    setWsShuffled(scrambleWord(round[0].word));
    setWsInput('');
    setWsScore(0);
    setWsMsg(null);
    setWsDone(false);
    setGame('scramble');
  };

  const checkScramble = (e: React.FormEvent) => {
    e.preventDefault();
    const target = wsRound[wsIdx];
    if (!target) return;
    if (wsInput.trim().toUpperCase() === target.word) {
      playCorrect();
      const nextScore = wsScore + 1;
      setWsScore(nextScore);
      setWsMsg(`Yes! ${target.word} 🎉`);
      window.setTimeout(() => {
        if (wsIdx + 1 < wsRound.length) {
          setWsIdx(wsIdx + 1);
          setWsShuffled(scrambleWord(wsRound[wsIdx + 1].word));
          setWsInput('');
          setWsMsg(null);
        } else {
          setWsDone(true);
          playVictory();
          saveBest('scramble', nextScore);
          void giveReward(nextScore * 8, nextScore * 5, 'Word Scramble', `${nextScore}/${wsRound.length} solved`);
        }
      }, 620);
    } else {
      playWrong();
      setWsMsg('Almost! Check the hint and try again.');
    }
  };

  const skipScramble = () => {
    playTap();
    if (wsIdx + 1 < wsRound.length) {
      setWsIdx(wsIdx + 1);
      setWsShuffled(scrambleWord(wsRound[wsIdx + 1].word));
      setWsInput('');
      setWsMsg(null);
    } else {
      setWsDone(true);
      saveBest('scramble', wsScore);
      void giveReward(Math.max(10, wsScore * 8), Math.max(5, wsScore * 5), 'Word Scramble', `${wsScore}/${wsRound.length} solved`);
    }
  };

  // ---------- 4. True / False Sprint (Shuffled 10 from 24+) ----------
  const [tfRound, setTfRound] = useState(() => shuffle(TF_FACTS).slice(0, 10));
  const [tfIdx, setTfIdx] = useState(0);
  const [tfScore, setTfScore] = useState(0);
  const [tfLives, setTfLives] = useState(2);
  const [tfFeedback, setTfFeedback] = useState<string | null>(null);
  const [tfDone, setTfDone] = useState(false);

  const startTf = () => {
    playTap();
    setRewardBanner(null);
    setTfRound(shuffle(TF_FACTS).slice(0, 10));
    setTfIdx(0);
    setTfScore(0);
    setTfLives(2);
    setTfFeedback(null);
    setTfDone(false);
    setGame('truefalse');
  };

  const answerTf = (guess: boolean) => {
    if (tfFeedback || tfDone) return;
    const item = tfRound[tfIdx];
    const ok = guess === item.a;
    let nextLives = tfLives;
    let nextScore = tfScore;
    if (ok) {
      playCorrect();
      nextScore = tfScore + 1;
      setTfScore(nextScore);
      setTfFeedback(`Correct! ${item.exp}`);
    } else {
      playWrong();
      nextLives = tfLives - 1;
      setTfLives(nextLives);
      setTfFeedback(`Oops! ${item.exp}`);
    }
    window.setTimeout(() => {
      if (nextLives <= 0 || tfIdx + 1 >= tfRound.length) {
        setTfDone(true);
        playVictory();
        saveBest('truefalse', nextScore);
        void giveReward(Math.max(10, nextScore * 7), Math.max(5, nextScore * 4), 'True/False Sprint', `${nextScore}/${tfRound.length} right`);
      } else {
        setTfIdx((i) => i + 1);
        setTfFeedback(null);
      }
    }, 980);
  };

  // ---------- 5. Memory Grid (Glowing Simon Pattern Game) ----------
  const [memSeq, setMemSeq] = useState<number[]>([]);
  const [memUserIdx, setMemUserIdx] = useState(0);
  const [memLitTile, setMemLitTile] = useState<number | null>(null);
  const [memShowing, setMemShowing] = useState(false);
  const [memLevel, setMemLevel] = useState(1);
  const [memStatus, setMemStatus] = useState<'playing' | 'over'>('playing');

  const playPattern = (seq: number[]) => {
    setMemShowing(true);
    setMemUserIdx(0);
    seq.forEach((tile, i) => {
      window.setTimeout(() => {
        setMemLitTile(tile);
        playToneForGrid(tile);
      }, 320 + i * 380);
      window.setTimeout(() => {
        setMemLitTile(null);
      }, 320 + i * 380 + 210);
    });
    window.setTimeout(() => {
      setMemShowing(false);
    }, 320 + seq.length * 380 + 60);
  };

  const startMemory = () => {
    playTap();
    setRewardBanner(null);
    const first = [Math.floor(Math.random() * 9)];
    setMemSeq(first);
    setMemLevel(1);
    setMemStatus('playing');
    setGame('memory');
    window.setTimeout(() => playPattern(first), 260);
  };

  const tapMemoryTile = (tile: number) => {
    if (memShowing || memStatus !== 'playing') return;
    setMemLitTile(tile);
    playToneForGrid(tile);
    window.setTimeout(() => setMemLitTile(null), 180);

    if (tile === memSeq[memUserIdx]) {
      if (memUserIdx + 1 === memSeq.length) {
        playCorrect();
        const nextLevel = memLevel + 1;
        setMemLevel(nextLevel);
        const nextSeq = [...memSeq, Math.floor(Math.random() * 9)];
        setMemSeq(nextSeq);
        window.setTimeout(() => playPattern(nextSeq), 600);
      } else {
        setMemUserIdx((idx) => idx + 1);
      }
    } else {
      playWrong();
      setMemStatus('over');
      const cleared = Math.max(0, memLevel - 1);
      saveBest('memory', cleared);
      void giveReward(Math.max(12, cleared * 12), Math.max(6, cleared * 6), 'Memory Grid', `Reached level ${memLevel}`);
    }
  };

  // ---------- 6. Speed Typing Challenge ----------
  const [tpSentence, setTpSentence] = useState(TYPING_SENTENCES[0]);
  const [tpInput, setTpInput] = useState('');
  const [tpStartedAt, setTpStartedAt] = useState<number | null>(null);
  const [tpResult, setTpResult] = useState<{ wpm: number; accuracy: number } | null>(null);
  const tpInputRef = useRef<HTMLInputElement | null>(null);

  const startTyping = () => {
    playTap();
    setRewardBanner(null);
    setTpSentence(TYPING_SENTENCES[Math.floor(Math.random() * TYPING_SENTENCES.length)]);
    setTpInput('');
    setTpStartedAt(null);
    setTpResult(null);
    setGame('typing');
    window.setTimeout(() => tpInputRef.current?.focus(), 120);
  };

  const handleTypingChange = (val: string) => {
    if (tpResult) return;
    const now = Date.now();
    const start = tpStartedAt ?? now;
    if (!tpStartedAt) setTpStartedAt(now);
    setTpInput(val);

    if (val.length >= tpSentence.length) {
      const elapsedMin = Math.max(0.05, (now - start) / 60_000);
      const words = tpSentence.trim().split(/\s+/).length;
      const wpm = Math.round(words / elapsedMin);
      let correctChars = 0;
      for (let i = 0; i < tpSentence.length; i++) {
        if (val[i] === tpSentence[i]) correctChars++;
      }
      const accuracy = Math.round((correctChars / tpSentence.length) * 100);
      setTpResult({ wpm, accuracy });
      playVictory();
      saveBest('typing', wpm);
      void giveReward(Math.max(15, Math.round(wpm * 0.8)), Math.max(8, Math.round(accuracy * 0.25)), 'Speed Typing', `${wpm} WPM · ${accuracy}% accuracy`);
    }
  };

  // ---------- 7. Emoji Riddle Quest ----------
  const [emRound, setEmRound] = useState(() => shuffle(EMOJI_RIDDLES).slice(0, 6));
  const [emIdx, setEmIdx] = useState(0);
  const [emInput, setEmInput] = useState('');
  const [emScore, setEmScore] = useState(0);
  const [emMsg, setEmMsg] = useState<string | null>(null);
  const [emDone, setEmDone] = useState(false);

  const startEmoji = () => {
    playTap();
    setRewardBanner(null);
    setEmRound(shuffle(EMOJI_RIDDLES).slice(0, 6));
    setEmIdx(0);
    setEmInput('');
    setEmScore(0);
    setEmMsg(null);
    setEmDone(false);
    setGame('emoji');
  };

  const checkEmoji = (e: React.FormEvent) => {
    e.preventDefault();
    const target = emRound[emIdx];
    if (!target) return;
    if (emInput.trim().toUpperCase() === target.answer) {
      playCorrect();
      const nextScore = emScore + 1;
      setEmScore(nextScore);
      setEmMsg(`Nailed it! ${target.answer} ✨`);
      window.setTimeout(() => {
        if (emIdx + 1 < emRound.length) {
          setEmIdx((i) => i + 1);
          setEmInput('');
          setEmMsg(null);
        } else {
          setEmDone(true);
          playVictory();
          saveBest('emoji', nextScore);
          void giveReward(nextScore * 12, nextScore * 7, 'Emoji Riddle Quest', `${nextScore}/${emRound.length} solved`);
        }
      }, 650);
    } else {
      playWrong();
      setEmMsg('Not quite! Check the hint below.');
    }
  };

  const skipEmoji = () => {
    playTap();
    if (emIdx + 1 < emRound.length) {
      setEmIdx((i) => i + 1);
      setEmInput('');
      setEmMsg(null);
    } else {
      setEmDone(true);
      saveBest('emoji', emScore);
      void giveReward(Math.max(10, emScore * 12), Math.max(5, emScore * 7), 'Emoji Riddle Quest', `${emScore}/${emRound.length} solved`);
    }
  };

  // ---------- 8. Color Stroop Sprint ----------
  const STROOP_COLORS = [
    { name: 'RED', tw: 'text-red-500' },
    { name: 'BLUE', tw: 'text-blue-500' },
    { name: 'GREEN', tw: 'text-emerald-500' },
    { name: 'GOLD', tw: 'text-amber-500' },
  ];
  const makeStroopQ = () => {
    const word = STROOP_COLORS[Math.floor(Math.random() * STROOP_COLORS.length)];
    const ink = STROOP_COLORS[Math.floor(Math.random() * STROOP_COLORS.length)];
    return { word: word.name, inkName: ink.name, inkClass: ink.tw };
  };
  const [stQ, setStQ] = useState(makeStroopQ);
  const [stIdx, setStIdx] = useState(0);
  const [stScore, setStScore] = useState(0);
  const [stDone, setStDone] = useState(false);

  const startStroop = () => {
    playStartGame();
    setRewardBanner(null);
    setStIdx(0);
    setStScore(0);
    setStDone(false);
    setStQ(makeStroopQ());
    setGame('stroop');
  };

  const pickStroop = (choice: string) => {
    if (stDone) return;
    const ok = choice === stQ.inkName;
    const nextScore = ok ? stScore + 1 : stScore;
    if (ok) playCorrect(); else playWrong();
    setStScore(nextScore);
    if (stIdx + 1 >= 8) {
      setStDone(true);
      playVictory();
      saveBest('stroop', nextScore);
      void giveReward(Math.max(12, nextScore * 8), Math.max(6, nextScore * 4), 'Color Stroop Sprint', `${nextScore}/8 right`);
    } else {
      setStIdx((i) => i + 1);
      setStQ(makeStroopQ());
    }
  };

  // ---------- 10. Number Sequence Logic ----------
  const makeSeqQ = () => {
    const type = Math.floor(Math.random() * 3);
    if (type === 0) {
      const a = 2 + Math.floor(Math.random() * 9);
      const d = 3 + Math.floor(Math.random() * 7);
      const seq = [a, a + d, a + d * 2, a + d * 3];
      const ans = a + d * 4;
      return { seq, ans, hint: 'Constant addition step', opts: shuffle([ans, ans + d, ans + 1, Math.max(1, ans - 2)]) };
    }
    if (type === 1) {
      const a = 1 + Math.floor(Math.random() * 4);
      const seq = [a, a * 2, a * 4, a * 8];
      const ans = a * 16;
      return { seq, ans, hint: 'Multiplying pattern', opts: shuffle([ans, a * 12, ans + a, a * 10]) };
    }
    const a = 1 + Math.floor(Math.random() * 4);
    const b = a + 1 + Math.floor(Math.random() * 3);
    const c = a + b;
    const d = b + c;
    const e = c + d;
    return { seq: [a, b, c, d], ans: e, hint: 'Add the previous two numbers', opts: shuffle([e, e + 2, e - 1, d + 1]) };
  };
  const [sqQ, setSqQ] = useState(makeSeqQ);
  const [sqIdx, setSqIdx] = useState(0);
  const [sqScore, setSqScore] = useState(0);
  const [sqDone, setSqDone] = useState(false);

  const startSequence = () => {
    playStartGame();
    setRewardBanner(null);
    setSqIdx(0);
    setSqScore(0);
    setSqDone(false);
    setSqQ(makeSeqQ());
    setGame('sequence');
  };

  const pickSequence = (val: number) => {
    if (sqDone) return;
    const ok = val === sqQ.ans;
    const nextScore = ok ? sqScore + 1 : sqScore;
    if (ok) playCorrect(); else playWrong();
    setSqScore(nextScore);
    if (sqIdx + 1 >= 6) {
      setSqDone(true);
      playVictory();
      saveBest('sequence', nextScore);
      void giveReward(Math.max(15, nextScore * 10), Math.max(8, nextScore * 5), 'Number Sequence Logic', `${nextScore}/6 solved`);
    } else {
      setSqIdx((i) => i + 1);
      setSqQ(makeSeqQ());
    }
  };

  // ---------- 11. Flag & Capital Blitz ----------
  const FLAGS_BANK = [
    { flag: '🇮🇳', country: 'India', capital: 'New Delhi' },
    { flag: '🇯🇵', country: 'Japan', capital: 'Tokyo' },
    { flag: '🇫🇷', country: 'France', capital: 'Paris' },
    { flag: '🇩🇪', country: 'Germany', capital: 'Berlin' },
    { flag: '🇮🇹', country: 'Italy', capital: 'Rome' },
    { flag: '🇪🇸', country: 'Spain', capital: 'Madrid' },
    { flag: '🇦🇺', country: 'Australia', capital: 'Canberra' },
    { flag: '🇨🇦', country: 'Canada', capital: 'Ottawa' },
    { flag: '🇧🇷', country: 'Brazil', capital: 'Brasilia' },
    { flag: '🇬🇧', country: 'United Kingdom', capital: 'London' },
    { flag: '🇰🇷', country: 'South Korea', capital: 'Seoul' },
    { flag: '🇪🇬', country: 'Egypt', capital: 'Cairo' },
  ];
  const [fgRound, setFgRound] = useState(() => shuffle(FLAGS_BANK).slice(0, 6));
  const [fgIdx, setFgIdx] = useState(0);
  const [fgScore, setFgScore] = useState(0);
  const [fgDone, setFgDone] = useState(false);

  const startFlags = () => {
    playStartGame();
    setRewardBanner(null);
    setFgRound(shuffle(FLAGS_BANK).slice(0, 6));
    setFgIdx(0);
    setFgScore(0);
    setFgDone(false);
    setGame('flags');
  };

  const pickFlagCapital = (cap: string) => {
    if (fgDone) return;
    const item = fgRound[fgIdx];
    const ok = cap === item.capital;
    const nextScore = ok ? fgScore + 1 : fgScore;
    if (ok) playCorrect(); else playWrong();
    setFgScore(nextScore);
    if (fgIdx + 1 >= fgRound.length) {
      setFgDone(true);
      playVictory();
      saveBest('flags', nextScore);
      void giveReward(Math.max(12, nextScore * 10), Math.max(6, nextScore * 5), 'Flag & Capital Blitz', `${nextScore}/${fgRound.length}`);
    } else {
      setFgIdx((i) => i + 1);
    }
  };

  // ---------- 12. Hang-Word Rescue ----------
  const [hmWord, setHmWord] = useState(SCRAMBLE_WORDS[0]);
  const [hmGuessed, setHmGuessed] = useState<string[]>([]);
  const [hmWrong, setHmWrong] = useState(0);
  const hmMaxWrong = 5;
  const hmWon = hmWord.word.split('').every((ch) => hmGuessed.includes(ch));
  const hmLost = hmWrong >= hmMaxWrong;

  const startHangman = () => {
    playStartGame();
    setRewardBanner(null);
    setHmWord(SCRAMBLE_WORDS[Math.floor(Math.random() * SCRAMBLE_WORDS.length)]);
    setHmGuessed([]);
    setHmWrong(0);
    setGame('hangman');
  };

  const guessHmLetter = (ch: string) => {
    if (hmWon || hmLost || hmGuessed.includes(ch)) return;
    const next = [...hmGuessed, ch];
    setHmGuessed(next);
    if (hmWord.word.includes(ch)) {
      playCorrect();
      if (hmWord.word.split('').every((c) => next.includes(c))) {
        playVictory();
        const score = Math.max(10, (hmMaxWrong - hmWrong) * 20);
        saveBest('hangman', score);
        void giveReward(40, 22, 'Hang-Word Rescue', `Rescued ${hmWord.word}!`);
      }
    } else {
      playWrong();
      setHmWrong((w) => w + 1);
    }
  };

  if (game === 'racing3d') {
    return (
      <GameViewportShell
        title="Nitro Circuit 3D Racing"
        accentColor="cyan"
        autoLandscape={false}
        onInvite={() => openInviteModal({ presetGameId: 'racing3d' })}
        onExit={() => {
          playTap();
          setGame('menu');
        }}
      >
        <Racing3DGame
          initialMode={racingMode}
          onExit={() => {
            playTap();
            setGame('menu');
          }}
        />
      </GameViewportShell>
    );
  }

  // ---------- Menu View (30 Games!) ----------
  if (game === 'menu') {
    const baseGames: Array<{
      id: string;
      title: string;
      desc: string;
      icon: React.ComponentType<{ className?: string }>;
      emoji?: string;
      category: GameCategory;
      gradient: string;
      best: number;
      start: () => void;
    }> = [
      { id: 'math', title: 'Math Blitz', desc: '45-second rapid mental math with combos', icon: Zap, category: 'math', gradient: 'from-indigo-600 to-blue-500', best: readBest('math'), start: startMath },
      { id: 'matcher', title: 'Concept Matcher', desc: '3 rotating decks: Science, Space & Coding', icon: Brain, category: 'science', gradient: 'from-teal-600 to-emerald-500', best: readBest('matcher'), start: startMatcher },
      { id: 'scramble', title: 'Word Scramble', desc: '24+ STEM & school words shuffled fresh', icon: Gamepad2, category: 'words', gradient: 'from-amber-500 to-orange-500', best: readBest('scramble'), start: startScramble },
      { id: 'truefalse', title: 'True / False Sprint', desc: '3 lives, 24+ fun facts every round', icon: Flame, category: 'science', gradient: 'from-rose-500 to-purple-600', best: readBest('truefalse'), start: startTf },
      { id: 'memory', title: 'Memory Grid', desc: 'Follow glowing sound patterns & level up', icon: Grid3x3, category: 'speed', gradient: 'from-fuchsia-600 to-indigo-600', best: readBest('memory'), start: startMemory },
      { id: 'typing', title: 'Speed Typing', desc: 'Test your WPM & accuracy on fun quotes', icon: Keyboard, category: 'speed', gradient: 'from-cyan-600 to-blue-600', best: readBest('typing'), start: startTyping },
      { id: 'emoji', title: 'Emoji Riddle Quest', desc: 'Crack clever emoji clues & win streaks', icon: Smile, category: 'words', gradient: 'from-amber-600 to-orange-700', best: readBest('emoji'), start: startEmoji },
      { id: 'stroop', title: 'Color Stroop Sprint', desc: 'Pick the INK color, ignore the sneaky word!', icon: Eye, category: 'speed', gradient: 'from-slate-700 to-slate-900', best: readBest('stroop'), start: startStroop },
      { id: 'sequence', title: 'Sequence Logic', desc: 'Crack fresh arithmetic & Fibonacci patterns', icon: TrendingUp, category: 'math', gradient: 'from-blue-700 to-indigo-800', best: readBest('sequence'), start: startSequence },
      { id: 'flags', title: 'Flag & Capital Blitz', desc: 'Match world flags to their capital cities', icon: Globe, category: 'science', gradient: 'from-teal-700 to-emerald-800', best: readBest('flags'), start: startFlags },
      { id: 'hangman', title: 'Hang-Word Rescue', desc: 'Guess hidden STEM words in 5 tries!', icon: HelpCircle, category: 'words', gradient: 'from-amber-700 to-stone-800', best: readBest('hangman'), start: startHangman },
    ];

    const extraGradients: Record<GameCategory, string> = {
      math: 'from-blue-700 to-indigo-800',
      words: 'from-amber-600 to-orange-700',
      science: 'from-teal-700 to-emerald-800',
      speed: 'from-slate-700 to-slate-900',
    };

    const allGames = [
      ...baseGames,
      ...EXTRA_GAMES_META.map((m) => ({
        id: m.id,
        title: m.title,
        desc: m.desc,
        icon: Sparkles,
        emoji: m.emoji,
        category: m.category,
        gradient: extraGradients[m.category],
        best: readBest(m.id),
        start: () => {
          playStartGame();
          setRewardBanner(null);
          setGame(m.id);
        },
      })),
      ...ARCADE_100_META.map((m) => ({
        id: m.id,
        title: m.title,
        desc: m.desc,
        icon: Sparkles,
        emoji: m.emoji,
        category: m.category,
        gradient: extraGradients[m.category],
        best: readBest(m.id),
        start: () => {
          playStartGame();
          setRewardBanner(null);
          setGame(m.id);
        },
      })),
    ];

    const q = gameQuery.trim().toLowerCase();
    const visibleGames = allGames.filter((g) => {
      if (gameCategory !== 'all' && g.category !== gameCategory) return false;
      if (q && !g.title.toLowerCase().includes(q) && !g.desc.toLowerCase().includes(q)) return false;
      return true;
    });

    const conicStops = WHEEL_SEGMENTS.map((seg, i) => {
      const start = (i * 100) / WHEEL_SEGMENTS.length;
      const end = ((i + 1) * 100) / WHEEL_SEGMENTS.length;
      return `${seg.color} ${start}% ${end}%`;
    }).join(', ');

    const daySeed = getTodayKey()
      .split('-')
      .reduce((acc, part) => acc + Number(part), 0);
    const featuredGame = allGames[daySeed % allGames.length];

    const wayTabs: Array<{
      id: GameWay;
      title: string;
      count: string;
      emoji: string;
      icon: React.ComponentType<{ className?: string }>;
    }> = [
      { id: 'edu', title: 'Edu Games', count: `${allGames.length} Games`, emoji: '📚', icon: Gamepad2 },
      { id: 'classic', title: 'Strategy Classics', count: `${CLASSIC_100_GAMES.length} Games`, emoji: '♟️', icon: Crown },
      { id: '2p', title: '2-Player Study Duels', count: `${TWO_PLAYER_100_GAMES.length} Games`, emoji: '🤝', icon: Users },
      { id: 'mp', title: 'Live Quiz Arena', count: 'Up to 20 Students', emoji: '🌐', icon: Users },
    ];

    const renderWayBar = () => (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
        {wayTabs.map((w) => {
          const active = way === w.id;
          return (
            <button
              key={w.id}
              type="button"
              onClick={() => {
                playTap();
                setWay(w.id);
                setActiveClassicId(null);
                setActive2pGame(null);
                setActiveMpGame('none');
              }}
              className={`rounded-2xl p-3 text-left border transition-colors flex items-center gap-2.5 cursor-pointer ${
                active
                  ? 'bg-slate-900 dark:bg-blue-700 text-white border-transparent shadow-sm'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-blue-500'
              }`}
            >
              <div
                className={`h-9 w-9 rounded-xl flex items-center justify-center shrink-0 text-lg ${
                  active ? 'bg-white/15 text-white' : 'bg-slate-100 dark:bg-slate-800'
                }`}
              >
                <span aria-hidden="true">{w.emoji}</span>
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold truncate">{w.title}</p>
                <p className={`text-[10px] font-medium ${active ? 'text-white/80' : 'text-slate-500 dark:text-slate-400'}`}>
                  {w.count}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    );

    // ---- DEDICATED LIVE MULTIPLAYER HUB ----
    if (way === 'mp') {
      if (activeMpGame === 'quizarena') {
        return (
          <GameViewportShell
            title="Live Quiz Arena (20P)"
            accentColor="cyan"
            scrollable
            autoLandscape={false}
            onInvite={() => openInviteModal({ presetGameId: 'quizarena' })}
            onExit={() => setActiveMpGame('none')}
          >
            <QuizArenaMP
              onInvitePlayers={(_id, room) => openInviteModal({ presetGameId: 'quizarena', presetRoomId: room })}
              onClose={() => setActiveMpGame('none')}
            />
          </GameViewportShell>
        );
      }

      return (
        <div className="space-y-4">
          {renderWayBar()}

          <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5 text-white flex flex-wrap items-center justify-between gap-3 shadow-sm">
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold flex items-center gap-2">
                <span>🏎️</span> Nitro Circuit 3D · Same-Server Multiplayer
              </h2>
              <p className="text-xs text-slate-300 mt-0.5">
                Realistic 3D supercars, nitro boosts, AI rivals or race live with invited classmates on the same WebSocket server.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  playStartGame();
                  setRacingMode('bots');
                  setGame('racing3d');
                }}
                className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-extrabold cursor-pointer"
              >
                Race AI Bots
              </button>
              <button
                type="button"
                onClick={() => {
                  playStartGame();
                  setRacingMode('friends');
                  setGame('racing3d');
                }}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-extrabold cursor-pointer"
              >
                Race Friends (Server)
              </button>
              <button
                type="button"
                onClick={() => openInviteModal({ presetGameId: 'racing3d' })}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white text-xs font-bold cursor-pointer"
              >
                Invite Friend
              </button>
            </div>
          </div>

          <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5 text-white flex flex-wrap items-center justify-between gap-3 shadow-sm">
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold flex items-center gap-2">
                <span>🌐</span> Live Classroom Quiz Arena
              </h2>
              <p className="text-xs text-slate-300 mt-0.5">
                Host 1v1 duels, team battles, or class tournaments (up to 20 students) in Science, Math, Tech &amp; World.
              </p>
            </div>
            <button
              type="button"
              onClick={() => openInviteModal({ presetGameId: 'quizarena' })}
              className="px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-600 text-white text-xs font-bold cursor-pointer"
            >
              Invite Classmates
            </button>
          </div>
          <button
            type="button"
            onClick={() => {
              playStartGame();
              setActiveMpGame('quizarena');
            }}
            className="w-full rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-blue-600 p-6 text-left shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4 cursor-pointer transition-colors"
          >
            <div className="flex items-start gap-4">
              <div className="h-14 w-14 rounded-2xl bg-blue-700 text-white flex items-center justify-center text-3xl shrink-0">
                ⚡
              </div>
              <div>
                <p className="text-[11px] font-semibold text-blue-700 dark:text-blue-400">
                  Real-Time Multiplayer · 1v1 · Team · Class Tournament
                </p>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white mt-0.5">
                  Quiz Battle Arena (20P)
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 max-w-xl leading-relaxed">
                  Create or join a room with a 6-digit code. Practice Science, Mathematics, Computing, and Geography with live leaderboards and streak scoring.
                </p>
              </div>
            </div>
            <span className="px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold shrink-0 text-center">
              Open Quiz Arena →
            </span>
          </button>
        </div>
      );
    }

    // ---- WAY 2: STRATEGY & LOGIC CLASSICS ----
    if (way === 'classic') {
      if (activeClassicId) {
        const classicTitle = CLASSIC_100_GAMES.find((c) => c.id === activeClassicId)?.title || activeClassicId;
        return (
          <GameViewportShell
            title={classicTitle}
            accentColor="amber"
            scrollable
            autoLandscape={false}
            onExit={() => setActiveClassicId(null)}
          >
            <div className="space-y-3 text-slate-900 dark:text-white">
              {rewardBanner && (
                <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 px-4 py-2.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                  {rewardBanner}
                </div>
              )}
              <EduKnowledgeBar
                titleOrCategory={classicTitle}
                boostUnlocked={eduBoostActive}
                onUnlockBoost={(xp) => {
                  setEduBoostActive(true);
                  void awardXpAndCoins(xp, 8).catch(() => {});
                }}
              />
              <Classic100Engines
                gameId={activeClassicId}
                onFinish={(gameKey, title, score, xp, coins) => {
                  saveBest(gameKey, score);
                  void giveReward(xp, coins, title, `Score ${score}`);
                }}
                onExit={() => setActiveClassicId(null)}
              />
            </div>
          </GameViewportShell>
        );
      }

      const cq = classicQuery.trim().toLowerCase();
      const filteredClassics = CLASSIC_100_GAMES.filter((item) => {
        if (classicCat !== 'All' && item.category !== classicCat) return false;
        if (cq && !item.title.toLowerCase().includes(cq) && !item.desc.toLowerCase().includes(cq)) return false;
        return true;
      });
      const shownClassics = filteredClassics.slice(0, classicLimit);

      return (
        <div className="space-y-4">
          {renderWayBar()}
          {sportsCoachOpen && (
            <RealWorldCoachPanel compact onClose={() => setSportsCoachOpen(false)} />
          )}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold">
                {CLASSIC_100_GAMES.length} Classic Board, Sports &amp; Puzzle Games
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Chess, Ludo, Carrom, Cricket, Football, Checkers, 2048, Sudoku, Minesweeper &amp; more.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  playTap();
                  setSportsCoachOpen((o) => !o);
                }}
                className={`min-h-[38px] px-3 rounded-xl text-xs font-extrabold shrink-0 inline-flex items-center gap-1.5 transition ${
                  sportsCoachOpen
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'bg-indigo-600 hover:bg-indigo-500 text-white'
                }`}
              >
                <GraduationCap className="h-3.5 w-3.5" />
                {sportsCoachOpen ? 'Hide Sports Coach' : 'Real-World Sports Coach'}
              </button>
              <button
                type="button"
                onClick={() => {
                  const pick = CLASSIC_100_GAMES[Math.floor(Math.random() * CLASSIC_100_GAMES.length)];
                  if (pick) {
                    playStartGame();
                    setRewardBanner(null);
                    setActiveClassicId(pick.id);
                  }
                }}
                className="min-h-[38px] px-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold shrink-0"
              >
                Surprise Me
              </button>
              <input
                type="search"
                value={classicQuery}
                onChange={(e) => {
                  setClassicQuery(e.target.value);
                  setClassicLimit(24);
                }}
                placeholder="Search classics…"
                className="w-full sm:w-52 min-h-[38px] rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-3 text-xs focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {CLASSIC_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  playTap();
                  setClassicCat(cat);
                  setClassicLimit(24);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                  classicCat === cat
                    ? 'madss-gradient text-white shadow-sm'
                    : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                {cat === 'All' ? `All (${CLASSIC_100_GAMES.length})` : cat}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5" style={{ contentVisibility: 'auto' }}>
            {shownClassics.map((item) => {
              const best = readBest(item.id);
              const edu = getEduDomainForGame(item.title);
              return (
                <div
                  key={item.id}
                  onClick={() => {
                    playStartGame();
                    setRewardBanner(null);
                    setActiveClassicId(item.id);
                  }}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      playStartGame();
                      setRewardBanner(null);
                      setActiveClassicId(item.id);
                    }
                  }}
                  className="madss-card-lift cursor-pointer rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 text-left hover:border-indigo-400 dark:hover:border-teal-500 transition-all space-y-2.5 flex flex-col justify-between"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <div
                        className="h-11 w-11 rounded-2xl flex items-center justify-center text-xl text-white shadow-sm"
                        style={{ backgroundColor: item.accent }}
                      >
                        {item.emoji}
                      </div>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-lg bg-indigo-50 dark:bg-slate-800 text-indigo-700 dark:text-cyan-300">
                        {edu.subject}
                      </span>
                    </div>
                    <div>
                      <h3 className="font-display text-sm font-bold">{item.title}</h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2">{item.desc}</p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <span className="text-xs font-bold text-indigo-600 dark:text-teal-300">
                      Play →
                    </span>
                    <div className="flex items-center gap-1.5">
                      {best > 0 && (
                        <span className="text-[11px] font-bold font-mono text-amber-600 dark:text-amber-400 flex items-center gap-1">
                          <Trophy className="h-3.5 w-3.5" /> {best}
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          playTap();
                          setPreviewGame({
                            id: item.id,
                            title: item.title,
                            desc: item.desc,
                            emoji: item.emoji,
                            category: `Classic · ${edu.subject}`,
                            accent: item.accent,
                            best,
                            howToPlay: item.desc,
                            controls: 'Tap / click or keyboard arrows depending on game mode.',
                            onPlay: () => {
                              setPreviewGame(null);
                              playStartGame();
                              setRewardBanner(null);
                              setActiveClassicId(item.id);
                            },
                            onInvite: () => {
                              setPreviewGame(null);
                              openInviteModal({ presetGameId: item.id, presetGameTitle: item.title });
                            },
                          });
                        }}
                        className="h-7 px-2 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-[10px] font-bold inline-flex items-center gap-1 transition-colors"
                      >
                        <Eye className="h-3 w-3" />
                        Preview
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          openInviteModal({ presetGameId: item.id, presetGameTitle: item.title });
                        }}
                        className="h-7 px-2 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-[10px] font-extrabold inline-flex items-center gap-1 transition-colors"
                      >
                        <UserPlus className="h-3 w-3" />
                        Friend
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {filteredClassics.length > shownClassics.length && (
            <div className="flex items-center justify-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  playTap();
                  setClassicLimit((n) => n + 24);
                }}
                className="min-h-[40px] px-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-bold hover:border-indigo-400"
              >
                Show 24 More ({filteredClassics.length - shownClassics.length} left)
              </button>
              <button
                type="button"
                onClick={() => {
                  playTap();
                  setClassicLimit(filteredClassics.length);
                }}
                className="min-h-[40px] px-4 rounded-xl bg-indigo-600 text-white text-xs font-bold"
              >
                Show All ({filteredClassics.length})
              </button>
            </div>
          )}
        </div>
      );
    }

    // ---- WAY 4: 100 TWO-PLAYER + TEACH & PLAY BOT GAMES ----
    if (way === '2p') {
      if (active2pGame) {
        const twoPTitle = TWO_PLAYER_100_GAMES.find((t) => t.id === active2pGame.id)?.title || active2pGame.id;
        return (
          <GameViewportShell
            title={twoPTitle}
            accentColor="emerald"
            scrollable
            autoLandscape={false}
            onExit={() => setActive2pGame(null)}
          >
            <div className="space-y-3 text-slate-900 dark:text-white">
              {rewardBanner && (
                <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 px-4 py-2.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                  {rewardBanner}
                </div>
              )}
              <EduKnowledgeBar
                titleOrCategory={twoPTitle}
                boostUnlocked={eduBoostActive}
                onUnlockBoost={(xp) => {
                  setEduBoostActive(true);
                  void awardXpAndCoins(xp, 8).catch(() => {});
                }}
              />
              <TwoPlayer100Engines
                gameId={active2pGame.id}
                initialMode={active2pGame.mode}
                onFinish={(gameKey, title, score, xp, coins) => {
                  saveBest(gameKey, score);
                  void giveReward(xp, coins, title, `Score ${score}`);
                }}
                onExit={() => setActive2pGame(null)}
              />
            </div>
          </GameViewportShell>
        );
      }

      const tq = twoPQuery.trim().toLowerCase();
      const filtered2p = TWO_PLAYER_100_GAMES.filter((item) => {
        if (twoPCat !== 'All' && item.category !== twoPCat) return false;
        if (tq && !item.title.toLowerCase().includes(tq) && !item.desc.toLowerCase().includes(tq)) return false;
        return true;
      });
      const shown2p = filtered2p.slice(0, twoPLimit);

      return (
        <div className="space-y-4">
          {renderWayBar()}
          {sportsCoachOpen && (
            <RealWorldCoachPanel compact onClose={() => setSportsCoachOpen(false)} />
          )}
          <div className="rounded-2xl bg-indigo-50/80 dark:bg-indigo-950/40 border border-indigo-200/80 dark:border-indigo-800/70 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-extrabold flex items-center gap-2">
                <GraduationCap className="h-5 w-5 text-indigo-600 dark:text-cyan-300" />
                {TWO_PLAYER_100_GAMES.length} 2-Player Games · Teach &amp; Play Coach Bot
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                Every game runs on Phone &amp; PC — practice with live Bot Coach move explanations or learn Real-World Sports rules!
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  playTap();
                  setSportsCoachOpen((o) => !o);
                }}
                className={`min-h-[38px] px-3 rounded-xl text-xs font-extrabold shrink-0 inline-flex items-center gap-1.5 transition ${
                  sportsCoachOpen
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'bg-indigo-600 hover:bg-indigo-500 text-white'
                }`}
              >
                <GraduationCap className="h-3.5 w-3.5" />
                {sportsCoachOpen ? 'Hide Sports Coach' : 'Teach Real-World Sports'}
              </button>
              <input
                type="search"
                value={twoPQuery}
                onChange={(e) => {
                  setTwoPQuery(e.target.value);
                  setTwoPLimit(24);
                }}
                placeholder="Search 100 duels…"
                className="w-full sm:w-52 min-h-[38px] rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-3 text-xs focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {TWO_PLAYER_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  playTap();
                  setTwoPCat(cat);
                  setTwoPLimit(24);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                  twoPCat === cat
                    ? 'madss-gradient text-white shadow-sm'
                    : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                {cat === 'All' ? `All (${TWO_PLAYER_100_GAMES.length})` : cat}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5" style={{ contentVisibility: 'auto' }}>
            {shown2p.map((item) => (
              <div
                key={item.id}
                className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 flex flex-col justify-between gap-3"
              >
                <div className="space-y-2">
                  <div className="flex items-center gap-2.5">
                    <div
                      className="h-10 w-10 rounded-2xl flex items-center justify-center text-lg text-white shrink-0"
                      style={{ backgroundColor: item.accent }}
                    >
                      {item.emoji}
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-display text-sm font-bold truncate">{item.title}</h3>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1">{item.desc}</p>
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      playTap();
                      setPreviewGame({
                        id: item.id,
                        title: item.title,
                        desc: item.desc,
                        emoji: item.emoji,
                        category: `2-Player · ${item.category}`,
                        accent: item.accent,
                        howToPlay: item.desc,
                        controls: 'Play live vs Bot Coach, pass-and-play on one device, or invite a friend online.',
                        onPlay: () => {
                          setPreviewGame(null);
                          playStartGame();
                          setRewardBanner(null);
                          setActive2pGame({ id: item.id, mode: 'coach' });
                        },
                        onPlayLabel: 'Play vs Bot',
                        onPlayFriend: () => {
                          setPreviewGame(null);
                          playStartGame();
                          setRewardBanner(null);
                          setActive2pGame({ id: item.id, mode: 'local' });
                        },
                        onInvite: () => {
                          setPreviewGame(null);
                          openInviteModal({ presetGameId: item.id, presetGameTitle: item.title });
                        },
                      });
                    }}
                    className="min-h-[38px] px-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-[10px] font-bold inline-flex items-center justify-center gap-1"
                  >
                    <Eye className="h-3.5 w-3.5 shrink-0" />
                    View
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playStartGame();
                      setRewardBanner(null);
                      setActive2pGame({ id: item.id, mode: 'coach' });
                    }}
                    className="min-h-[38px] px-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-[10px] font-extrabold inline-flex items-center justify-center gap-1"
                  >
                    <GraduationCap className="h-3.5 w-3.5 shrink-0" />
                    Bot
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playStartGame();
                      setRewardBanner(null);
                      setActive2pGame({ id: item.id, mode: 'local' });
                    }}
                    className="min-h-[38px] px-1.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-[10px] font-extrabold inline-flex items-center justify-center gap-1"
                  >
                    <Users className="h-3.5 w-3.5 shrink-0" />
                    2P
                  </button>
                  <button
                    type="button"
                    onClick={() => openInviteModal({ presetGameId: item.id, presetGameTitle: item.title })}
                    className="min-h-[38px] px-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-extrabold inline-flex items-center justify-center gap-1"
                  >
                    <UserPlus className="h-3.5 w-3.5 shrink-0" />
                    Invite
                  </button>
                </div>
              </div>
            ))}
          </div>

          {filtered2p.length > shown2p.length && (
            <div className="flex items-center justify-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  playTap();
                  setTwoPLimit((n) => n + 24);
                }}
                className="min-h-[40px] px-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-bold hover:border-indigo-400"
              >
                Show 24 More ({filtered2p.length - shown2p.length} left)
              </button>
              <button
                type="button"
                onClick={() => {
                  playTap();
                  setTwoPLimit(filtered2p.length);
                }}
                className="min-h-[40px] px-4 rounded-xl bg-indigo-600 text-white text-xs font-bold"
              >
                Show All ({filtered2p.length})
              </button>
            </div>
          )}
        </div>
      );
    }

    const shownEduGames = visibleGames.slice(0, eduLimit);

    return (
      <div className="space-y-5">
        {renderWayBar()}

        {/* Nitro Circuit 3D Racing Spotlight */}
        <div className="rounded-3xl bg-gradient-to-r from-slate-950 via-cyan-950 to-indigo-950 border border-cyan-500/35 p-5 sm:p-6 text-white shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="h-12 w-12 rounded-2xl bg-cyan-500/20 border border-cyan-400/40 text-cyan-300 flex items-center justify-center shrink-0">
              <CarFront className="h-6 w-6" />
            </div>
            <div className="min-w-0 space-y-1">
              <p className="text-[11px] font-bold text-cyan-300">
                Fullscreen 3D Showroom · 10 Vehicles · Solo &amp; Friends
              </p>
              <h3 className="font-display text-xl font-extrabold truncate">
                Nitro Circuit 3D Racing
              </h3>
              <p className="text-xs text-slate-300">
                Supercar GT, Sky Hover Jet, Monster Truck, Formula GP, Cyber Pickup, Dune Buggy, Neon Moto, Muscle V8, Rally WRC &amp; Star Jet.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                playTap();
                setPreviewGame({
                  id: 'racing3d',
                  title: 'Nitro Circuit 3D Racing',
                  desc: 'Smooth, zero-lag fullscreen 3D garage showroom with 10 distinct vehicles, fixed steering, drift physics, nitro boosts, F1 start lights, and multiplayer.',
                  emoji: '🏎️',
                  category: '3D Arcade Racing · Fullscreen',
                  gradient: 'from-slate-950 via-cyan-900 to-indigo-900',
                  highlights: ['Supercar GT', 'Sky Hover Jet', 'Monster Truck', 'Formula GP', 'Cyber Pickup', 'Dune Buggy', 'Neon Moto', 'Muscle V8', 'Rally WRC', 'Star Jet'],
                  howToPlay: 'Pick any of the 10 rides in the live 3D showroom, pick paint color & lap count, then race AI rivals or invite friends online.',
                  controls: 'WASD / Arrows to drive · Space for Nitro · Shift to Drift · C to switch camera · Auto-Turn & Auto-Gas toggles built in.',
                  onPlay: () => {
                    setPreviewGame(null);
                    playStartGame();
                    setRacingMode('bots');
                    setGame('racing3d');
                  },
                  onPlayLabel: 'Open Fullscreen 3D',
                  onInvite: () => {
                    setPreviewGame(null);
                    playStartGame();
                    setRacingMode('friends');
                    setGame('racing3d');
                  },
                });
              }}
              className="min-h-[42px] px-3.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Eye className="h-4 w-4" />
              Preview
            </button>
            <button
              type="button"
              onClick={() => {
                playStartGame();
                setRacingMode('bots');
                setGame('racing3d');
              }}
              className="min-h-[42px] px-4 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-xs font-extrabold inline-flex items-center gap-1.5"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              Play 3D →
            </button>
            <button
              type="button"
              onClick={() => {
                playStartGame();
                setRacingMode('friends');
                setGame('racing3d');
              }}
              className="min-h-[42px] px-3.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-emerald-200 text-xs font-bold"
            >
              Friends
            </button>
          </div>
        </div>

        {/* Daily Featured Educational Game */}
        {featuredGame && (
          <div className="rounded-2xl bg-gradient-to-r from-slate-800 to-blue-900 p-4 sm:p-5 text-white shadow-sm flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-0.5 min-w-0">
              <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider">
                <Trophy className="h-3 w-3" /> Game of the Day · 1.5× Rewards · Pro Hardcore
              </span>
              <h3 className="font-display text-lg font-extrabold truncate">{featuredGame.title}</h3>
              <p className="text-xs text-white/90 truncate">{featuredGame.desc}</p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  const randomGame = allGames[Math.floor(Math.random() * allGames.length)];
                  randomGame?.start();
                }}
                className="min-h-[40px] px-3.5 rounded-xl bg-white/20 hover:bg-white/30 text-white text-xs font-bold"
              >
                Surprise Me
              </button>
              <button
                type="button"
                onClick={() => openInviteModal({ presetGameId: featuredGame.id, presetGameTitle: featuredGame.title })}
                className="min-h-[40px] px-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold inline-flex items-center gap-1"
              >
                <UserPlus className="h-3.5 w-3.5" />
                Invite
              </button>
              <button
                type="button"
                onClick={featuredGame.start}
                className="min-h-[40px] px-4 rounded-xl bg-white text-orange-600 text-xs font-extrabold shadow-sm hover:bg-amber-50"
              >
                Play Featured →
              </button>
            </div>
          </div>
        )}

        {/* Daily Lucky Study Wheel */}
        <div className="rounded-3xl bg-gradient-to-br from-indigo-950 via-purple-900 to-teal-900 text-white p-5 flex flex-col sm:flex-row items-center gap-5 shadow-md overflow-hidden">
          <div className="relative h-36 w-36 shrink-0 flex items-center justify-center">
            <div className="absolute -top-2 left-1/2 -translate-x-1/2 z-10 w-0 h-0 border-l-[10px] border-l-transparent border-r-[10px] border-r-transparent border-t-[16px] border-t-amber-300 drop-shadow" />
            <div
              className="h-32 w-32 rounded-full border-4 border-white/80 shadow-xl transition-transform duration-[2800ms] ease-out flex items-center justify-center"
              style={{
                background: `conic-gradient(${conicStops})`,
                transform: `rotate(${wheelAngle}deg)`,
              }}
            >
              <div className="h-8 w-8 rounded-full bg-white text-indigo-900 font-black text-xs flex items-center justify-center shadow">
                ★
              </div>
            </div>
          </div>

          <div className="flex-1 text-center sm:text-left space-y-2">
            <h2 className="font-display text-lg font-extrabold flex items-center justify-center sm:justify-start gap-2">
              <Sparkles className="h-5 w-5 text-amber-300" />
              Daily Lucky Study Wheel
            </h2>
            <p className="text-xs text-white/80">
              Spin once every day to win bonus XP, Coins, or the Jackpot!
            </p>
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3 pt-1">
              <button
                type="button"
                disabled={wheelSpinning || wheelSpunToday}
                onClick={spinWheel}
                className="min-h-[42px] px-6 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold disabled:opacity-55 transition-colors"
              >
                {wheelSpinning ? 'Spinning…' : wheelSpunToday ? 'Come Back Tomorrow' : 'Spin Free Now!'}
              </button>
              {wheelResult && (
                <span className="text-xs font-bold text-amber-200">{wheelResult}</span>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold">{allGames.length} Educational Games</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Math drills, science &amp; CS quizzes, vocabulary, memory, logic puzzles, and strategy classics.
            </p>
          </div>
          <input
            type="search"
            value={gameQuery}
            onChange={(e) => setGameQuery(e.target.value)}
            placeholder={`Search ${allGames.length} games…`}
            className="w-full sm:w-56 min-h-[38px] rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-3 text-xs focus:outline-none focus:ring-2 focus:ring-teal-500/40"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'all', label: `All (${allGames.length})` },
              { id: 'math', label: 'Math & Logic' },
              { id: 'words', label: 'Words & Riddles' },
              { id: 'science', label: 'Science & GK' },
              { id: 'speed', label: 'Speed & Memory' },
            ] as Array<{ id: 'all' | GameCategory; label: string }>
          ).map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                playTap();
                setGameCategory(cat.id);
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                gameCategory === cat.id
                  ? 'madss-gradient text-white shadow-sm'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5" style={{ contentVisibility: 'auto' }}>
          {shownEduGames.map((g) => {
            const Icon = g.icon;
            const edu = getEduDomainForGame(g.title);
            return (
              <div
                key={g.id}
                role="button"
                tabIndex={0}
                onClick={g.start}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    g.start();
                  }
                }}
                className="madss-card-lift cursor-pointer rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 text-left hover:border-indigo-400 dark:hover:border-teal-500 transition-all space-y-3 flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className={`h-11 w-11 rounded-2xl bg-gradient-to-br ${g.gradient} text-white flex items-center justify-center shadow-sm`}>
                      {g.emoji ? <span className="text-xl">{g.emoji}</span> : <Icon className="h-5 w-5" />}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-lg bg-indigo-50 dark:bg-slate-800 text-indigo-700 dark:text-cyan-300">
                        {edu.subject}
                      </span>
                      {g.best > 0 && (
                        <span className="text-[11px] font-bold font-mono text-amber-600 dark:text-amber-400 flex items-center gap-1">
                          <Trophy className="h-3.5 w-3.5" />
                          {g.id === 'typing' ? `${g.best} WPM` : g.best}
                        </span>
                      )}
                    </div>
                  </div>
                  <div>
                    <h3 className="font-display text-sm font-bold">{g.title}</h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{g.desc}</p>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-block text-xs font-bold text-indigo-600 dark:text-teal-300">
                    Play →
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        playTap();
                        setPreviewGame({
                          id: g.id,
                          title: g.title,
                          desc: g.desc,
                          emoji: g.emoji || '🎮',
                          category: `Edu · ${edu.subject}`,
                          gradient: g.gradient,
                          best: g.best,
                          howToPlay: g.desc,
                          controls: 'Tap answers on screen or use keyboard shortcuts during the round.',
                          onPlay: () => {
                            setPreviewGame(null);
                            g.start();
                          },
                          onInvite: () => {
                            setPreviewGame(null);
                            openInviteModal({ presetGameId: g.id, presetGameTitle: g.title });
                          },
                        });
                      }}
                      className="h-7 px-2 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-[10px] font-bold inline-flex items-center gap-1 transition-colors"
                    >
                      <Eye className="h-3 w-3" />
                      Preview
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        openInviteModal({ presetGameId: g.id, presetGameTitle: g.title });
                      }}
                      className="h-7 px-2 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-[10px] font-extrabold inline-flex items-center gap-1 transition-colors"
                    >
                      <UserPlus className="h-3 w-3" />
                      Friend
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {visibleGames.length > shownEduGames.length && (
          <div className="flex items-center justify-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                playTap();
                setEduLimit((n) => n + 24);
              }}
              className="min-h-[40px] px-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-bold hover:border-indigo-400"
            >
              Show 24 More ({visibleGames.length - shownEduGames.length} left)
            </button>
            <button
              type="button"
              onClick={() => {
                playTap();
                setEduLimit(visibleGames.length);
              }}
              className="min-h-[40px] px-4 rounded-xl bg-indigo-600 text-white text-xs font-bold"
            >
              Show All ({visibleGames.length})
            </button>
          </div>
        )}

        {/* Fullscreen Game Preview Modal */}
        {previewGame && (
          <div
            className="fixed inset-0 z-[120] bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-6"
            onClick={() => setPreviewGame(null)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label={`Preview ${previewGame.title}`}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-3xl max-h-[92dvh] overflow-y-auto rounded-[28px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl flex flex-col"
            >
              <div
                className={`relative p-6 sm:p-10 text-white flex flex-col justify-between min-h-[220px] sm:min-h-[270px] rounded-t-[27px] ${
                  previewGame.gradient ? `bg-gradient-to-br ${previewGame.gradient}` : ''
                }`}
                style={!previewGame.gradient && previewGame.accent ? { backgroundColor: previewGame.accent } : undefined}
              >
                <div className="flex items-start justify-between gap-4">
                  <span className="text-xs font-bold tracking-wide text-white/90">
                    {previewGame.category}
                    {previewGame.best && previewGame.best > 0 ? ` · Best ${previewGame.best}` : ''}
                  </span>
                  <button
                    type="button"
                    onClick={() => setPreviewGame(null)}
                    aria-label="Close preview"
                    className="h-9 w-9 rounded-full bg-black/30 hover:bg-black/50 flex items-center justify-center text-white transition"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <div className="mt-6 flex flex-col sm:flex-row sm:items-end gap-5">
                  <div className="h-20 w-20 sm:h-24 sm:w-24 rounded-3xl bg-white/15 backdrop-blur-sm border border-white/25 flex items-center justify-center text-5xl sm:text-6xl shadow-lg shrink-0">
                    {previewGame.emoji}
                  </div>
                  <div className="space-y-1.5 min-w-0">
                    <h2 className="font-display text-2xl sm:text-3xl font-black leading-tight">
                      {previewGame.title}
                    </h2>
                    <p className="text-sm text-white/90 max-w-xl leading-relaxed">
                      {previewGame.desc}
                    </p>
                  </div>
                </div>
              </div>

              <div className="p-5 sm:p-6 space-y-5">
                {previewGame.highlights && previewGame.highlights.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Included Vehicles
                    </p>
                    <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                      {previewGame.highlights.join(' · ')}
                    </p>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/70 p-4 space-y-1">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-indigo-600 dark:text-cyan-300">
                      How to Play
                    </p>
                    <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                      {previewGame.howToPlay}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/70 p-4 space-y-1">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-300">
                      Controls
                    </p>
                    <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                      {previewGame.controls}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={previewGame.onPlay}
                    className="flex-1 min-w-[160px] min-h-[48px] px-6 rounded-2xl madss-gradient hover:brightness-110 text-white text-sm font-extrabold shadow-md inline-flex items-center justify-center gap-2 transition"
                  >
                    <Play className="h-4 w-4 fill-current" />
                    {previewGame.onPlayLabel || 'Play Now'}
                  </button>
                  {previewGame.onPlayFriend && (
                    <button
                      type="button"
                      onClick={previewGame.onPlayFriend}
                      className="min-h-[48px] px-5 rounded-2xl bg-teal-600 hover:bg-teal-500 text-white text-sm font-bold inline-flex items-center justify-center gap-2"
                    >
                      <Users className="h-4 w-4" />
                      2P Local
                    </button>
                  )}
                  {previewGame.onInvite && (
                    <button
                      type="button"
                      onClick={previewGame.onInvite}
                      className="min-h-[48px] px-5 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-bold inline-flex items-center justify-center gap-2"
                    >
                      <UserPlus className="h-4 w-4" />
                      Play with Friend
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setPreviewGame(null)}
                    className="min-h-[48px] px-4 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-sm font-semibold"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  if (ARCADE_100_IDS.has(game)) {
    const arcadeMeta = ARCADE_100_META.find((m) => m.id === game);
    return (
      <GameViewportShell
        title={arcadeMeta?.title || 'Arcade'}
        accentColor="violet"
        scrollable
        autoLandscape={false}
        onExit={() => {
          playTap();
          setGame('menu');
        }}
      >
        <div className="space-y-3 text-slate-900 dark:text-white">
          {rewardBanner && (
            <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 px-4 py-2.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
              {rewardBanner}
            </div>
          )}
          <GameBotCoachBanner gameId={game} mode="edu" title={arcadeMeta?.title} />
          <EduKnowledgeBar
            titleOrCategory={arcadeMeta?.title || game}
            boostUnlocked={eduBoostActive}
            onUnlockBoost={(xp) => {
              setEduBoostActive(true);
              void awardXpAndCoins(xp, 8).catch(() => {});
            }}
          />
          <Arcade100Engines
            gameId={game}
            onFinish={(gameKey, title, score, xp, coins) => {
              saveBest(gameKey, score);
              void giveReward(xp, coins, title, `Score ${score}`);
            }}
            onExit={() => {
              playTap();
              setGame('menu');
            }}
          />
        </div>
      </GameViewportShell>
    );
  }

  if (EXTRA_GAME_IDS.has(game)) {
    const extraMeta = EXTRA_GAMES_META.find((m) => m.id === game);
    return (
      <GameViewportShell
        title={extraMeta?.title || 'Mini-Game'}
        accentColor="cyan"
        scrollable
        autoLandscape={false}
        onExit={() => {
          playTap();
          setGame('menu');
        }}
      >
        <div className="space-y-3 text-slate-900 dark:text-white">
          {rewardBanner && (
            <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 px-4 py-2.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
              {rewardBanner}
            </div>
          )}
          <GameBotCoachBanner gameId={game} mode="edu" title={extraMeta?.title} />
          <EduKnowledgeBar
            titleOrCategory={extraMeta?.title || game}
            boostUnlocked={eduBoostActive}
            onUnlockBoost={(xp) => {
              setEduBoostActive(true);
              void awardXpAndCoins(xp, 8).catch(() => {});
            }}
          />
          <ExtraArcadeGames
            gameId={game as ExtraGameId}
            onFinish={(gameKey, title, score, xp, coins) => {
              saveBest(gameKey, score);
              void giveReward(xp, coins, title, `Score ${score}`);
            }}
            onExit={() => {
              playTap();
              setGame('menu');
            }}
          />
        </div>
      </GameViewportShell>
    );
  }

  return (
    <GameViewportShell
      title={BUILTIN_EDU_TITLES[game] || 'Edu Game'}
      accentColor="emerald"
      scrollable
      autoLandscape={false}
      onExit={() => {
        playTap();
        setMRunning(false);
        setGame('menu');
      }}
    >
      <div className="rounded-3xl bg-white dark:bg-slate-900 text-slate-900 dark:text-white border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 space-y-5">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              playTap();
              setMRunning(false);
              setGame('menu');
            }}
            className="text-xs font-semibold text-slate-500 hover:text-slate-900 dark:hover:text-white"
          >
            ← All Games
          </button>
          {rewardBanner && (
            <span className="text-xs font-bold text-teal-600 dark:text-teal-400">{rewardBanner}</span>
          )}
        </div>

      <GameBotCoachBanner gameId={game} mode="edu" title={BUILTIN_EDU_TITLES[game]} />
      <EduKnowledgeBar
        titleOrCategory={BUILTIN_EDU_TITLES[game] || game}
        boostUnlocked={eduBoostActive}
        onUnlockBoost={(xp) => {
          setEduBoostActive(true);
          void awardXpAndCoins(xp, 8).catch(() => {});
        }}
      />

      {/* 1. Math Blitz */}
      {game === 'math' && (
        mRunning ? (
          <div className="space-y-5 text-center">
            <div className="flex items-center justify-between text-xs font-bold tabular-nums">
              <span className="inline-flex items-center gap-1 text-rose-500">
                <Timer className="h-4 w-4" />
                {mTime}s
              </span>
              <span className="text-indigo-700 dark:text-teal-300">
                Score {mScore} {mCombo >= 2 ? `· ${mCombo}x 🔥` : ''}
              </span>
            </div>
            <div className="py-8 rounded-3xl bg-slate-50 dark:bg-slate-950 font-display text-4xl font-extrabold tracking-tight">
              {mProblem.label}
            </div>
            <div className="grid grid-cols-2 gap-3">
              {mProblem.options.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => pickMath(opt)}
                  className="min-h-[60px] rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-indigo-500 dark:hover:border-teal-400 font-display text-2xl font-bold transition-colors active:scale-95"
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="py-8 text-center space-y-4">
            <Trophy className="mx-auto h-12 w-12 text-amber-500" />
            <h3 className="font-display text-2xl font-extrabold">Final Score: {mScore}</h3>
            <p className="text-xs text-slate-500">Best: {readBest('math')}</p>
            <button type="button" onClick={startMath} className="min-h-[44px] px-6 rounded-xl madss-gradient text-white text-sm font-semibold inline-flex items-center gap-1.5">
              <RefreshCw className="h-4 w-4" /> Play Again
            </button>
          </div>
        )
      )}

      {/* 2. Concept Matcher */}
      {game === 'matcher' && (
        matched.length === pairCount ? (
          <div className="py-8 text-center space-y-4">
            <CheckCircle2 className="mx-auto h-12 w-12 text-teal-500" />
            <h3 className="font-display text-2xl font-extrabold">Matched {deckName} in {moves} Moves!</h3>
            <button type="button" onClick={startMatcher} className="min-h-[44px] px-6 rounded-xl madss-gradient text-white text-sm font-semibold inline-flex items-center gap-1.5">
              <RefreshCw className="h-4 w-4" /> Play New Deck
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center justify-between text-xs font-bold tabular-nums">
              <span>{deckName} · {matched.length}/{pairCount}</span>
              <span>Moves: {moves}</span>
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
              {cards.map((c) => {
                const isRevealed = flipped.includes(c.uid) || matched.includes(c.pairKey);
                const isMatched = matched.includes(c.pairKey);
                return (
                  <button
                    key={c.uid}
                    type="button"
                    onClick={() => tapCard(c)}
                    className={`min-h-[84px] rounded-2xl p-2.5 text-xs font-semibold flex items-center justify-center text-center transition-all border ${
                      isMatched
                        ? 'bg-teal-50 dark:bg-teal-950/50 border-teal-400 text-teal-800 dark:text-teal-200'
                        : isRevealed
                          ? 'bg-indigo-50 dark:bg-indigo-950/50 border-indigo-400 text-indigo-900 dark:text-indigo-100'
                          : 'madss-gradient text-white border-transparent'
                    }`}
                  >
                    {isRevealed ? c.text : '?'}
                  </button>
                );
              })}
            </div>
          </div>
        )
      )}

      {/* 3. Word Scramble */}
      {game === 'scramble' && (
        wsDone ? (
          <div className="py-8 text-center space-y-4">
            <Trophy className="mx-auto h-12 w-12 text-amber-500" />
            <h3 className="font-display text-2xl font-extrabold">Solved {wsScore} / {wsRound.length} Words!</h3>
            <button type="button" onClick={startScramble} className="min-h-[44px] px-6 rounded-xl madss-gradient text-white text-sm font-semibold inline-flex items-center gap-1.5">
              <RefreshCw className="h-4 w-4" /> Fresh Words
            </button>
          </div>
        ) : (
          <form onSubmit={checkScramble} className="space-y-4 text-center">
            <div className="flex items-center justify-between text-xs font-bold tabular-nums">
              <span>Word {wsIdx + 1} / {wsRound.length}</span>
              <span>Score {wsScore}</span>
            </div>
            <div className="py-6 rounded-3xl bg-slate-50 dark:bg-slate-950 space-y-2">
              <p className="font-display text-3xl sm:text-4xl font-extrabold tracking-[0.22em] pl-[0.22em] text-indigo-700 dark:text-teal-300">
                {wsShuffled}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">Hint: {wsRound[wsIdx]?.hint}</p>
            </div>
            <input
              type="text"
              value={wsInput}
              onChange={(e) => setWsInput(e.target.value)}
              placeholder="Type the unscrambled word…"
              className="w-full max-w-sm mx-auto min-h-[48px] rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 px-4 text-center font-bold uppercase tracking-widest"
            />
            {wsMsg && <p className="text-xs font-semibold text-teal-600 dark:text-teal-400">{wsMsg}</p>}
            <div className="flex justify-center gap-3">
              <button type="button" onClick={skipScramble} className="min-h-[42px] px-5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold">Skip</button>
              <button type="submit" className="min-h-[42px] px-6 rounded-xl madss-gradient text-white text-xs font-semibold">Check Word</button>
            </div>
          </form>
        )
      )}

      {/* 4. True / False Sprint */}
      {game === 'truefalse' && (
        tfDone ? (
          <div className="py-8 text-center space-y-4">
            <Trophy className="mx-auto h-12 w-12 text-amber-500" />
            <h3 className="font-display text-2xl font-extrabold">Score: {tfScore} / {tfRound.length}</h3>
            <button type="button" onClick={startTf} className="min-h-[44px] px-6 rounded-xl madss-gradient text-white text-sm font-semibold inline-flex items-center gap-1.5">
              <RefreshCw className="h-4 w-4" /> Play Again
            </button>
          </div>
        ) : (
          <div className="space-y-5 text-center">
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="inline-flex items-center gap-1">
                {Array.from({ length: 3 }).map((_, i) => (
                  <Heart key={i} className={`h-4 w-4 ${i < tfLives ? 'text-rose-500 fill-rose-500' : 'text-slate-300 dark:text-slate-700'}`} />
                ))}
              </span>
              <span className="tabular-nums">{tfIdx + 1}/{tfRound.length} · Score {tfScore}</span>
            </div>
            <div className="py-8 px-5 rounded-3xl bg-slate-50 dark:bg-slate-950 font-display text-xl font-bold leading-snug">
              {tfRound[tfIdx]?.q}
            </div>
            {tfFeedback ? (
              <p className="text-xs font-semibold text-indigo-700 dark:text-teal-300">{tfFeedback}</p>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                <button type="button" onClick={() => answerTf(true)} className="min-h-[56px] rounded-2xl bg-teal-600 hover:bg-teal-500 text-white font-display text-lg font-bold active:scale-95">TRUE ✓</button>
                <button type="button" onClick={() => answerTf(false)} className="min-h-[56px] rounded-2xl bg-rose-500 hover:bg-rose-400 text-white font-display text-lg font-bold active:scale-95">FALSE ✕</button>
              </div>
            )}
          </div>
        )
      )}

      {/* 5. Memory Grid */}
      {game === 'memory' && (
        memStatus === 'over' ? (
          <div className="py-8 text-center space-y-4">
            <Trophy className="mx-auto h-12 w-12 text-amber-500" />
            <h3 className="font-display text-2xl font-extrabold">Cleared {Math.max(0, memLevel - 1)} Levels!</h3>
            <p className="text-xs text-slate-500">Best: {readBest('memory')}</p>
            <button type="button" onClick={startMemory} className="min-h-[44px] px-6 rounded-xl madss-gradient text-white text-sm font-semibold inline-flex items-center gap-1.5">
              <RefreshCw className="h-4 w-4" /> Try Again
            </button>
          </div>
        ) : (
          <div className="space-y-5 text-center">
            <div className="flex items-center justify-between text-xs font-bold">
              <span>Level {memLevel} · Length {memSeq.length}</span>
              <span className="text-indigo-600 dark:text-teal-300">{memShowing ? 'Watch the pattern…' : 'Your turn! Repeat it'}</span>
            </div>
            <div className="max-w-xs mx-auto grid grid-cols-3 gap-3">
              {Array.from({ length: 9 }).map((_, idx) => {
                const lit = memLitTile === idx;
                const colors = [
                  'bg-rose-500', 'bg-amber-400', 'bg-emerald-500',
                  'bg-cyan-500', 'bg-indigo-500', 'bg-fuchsia-500',
                  'bg-orange-500', 'bg-teal-500', 'bg-violet-500',
                ];
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={memShowing}
                    onClick={() => tapMemoryTile(idx)}
                    className={`aspect-square rounded-2xl transition-all duration-150 ${
                      lit
                        ? `${colors[idx]} scale-105 shadow-lg ring-4 ring-white/70`
                        : 'bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700'
                    }`}
                  />
                );
              })}
            </div>
          </div>
        )
      )}

      {/* 6. Speed Typing Challenge */}
      {game === 'typing' && (
        tpResult ? (
          <div className="py-8 text-center space-y-4">
            <Trophy className="mx-auto h-12 w-12 text-amber-500" />
            <h3 className="font-display text-3xl font-extrabold">{tpResult.wpm} WPM</h3>
            <p className="text-sm text-slate-500">Accuracy: {tpResult.accuracy}% · Best: {readBest('typing')} WPM</p>
            <button type="button" onClick={startTyping} className="min-h-[44px] px-6 rounded-xl madss-gradient text-white text-sm font-semibold inline-flex items-center gap-1.5">
              <RefreshCw className="h-4 w-4" /> New Quote
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-xs font-semibold text-slate-500">Type the sentence below as fast and accurately as you can:</p>
            <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-950 font-mono text-sm sm:text-base leading-relaxed">
              {tpSentence.split('').map((ch, idx) => {
                const typed = tpInput[idx];
                const cls =
                  typed === undefined
                    ? 'text-slate-400'
                    : typed === ch
                      ? 'text-emerald-600 dark:text-emerald-400 font-bold'
                      : 'text-rose-500 bg-rose-100 dark:bg-rose-950/60';
                return <span key={idx} className={cls}>{ch}</span>;
              })}
            </div>
            <input
              ref={tpInputRef}
              type="text"
              value={tpInput}
              onChange={(e) => handleTypingChange(e.target.value)}
              placeholder="Start typing here to begin the timer…"
              className="w-full min-h-[48px] rounded-xl bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 px-4 font-mono text-sm"
            />
          </div>
        )
      )}

      {/* 7. Emoji Riddle Quest */}
      {game === 'emoji' && (
        emDone ? (
          <div className="py-8 text-center space-y-4">
            <Trophy className="mx-auto h-12 w-12 text-amber-500" />
            <h3 className="font-display text-2xl font-extrabold">Cracked {emScore} / {emRound.length} Riddles!</h3>
            <button type="button" onClick={startEmoji} className="min-h-[44px] px-6 rounded-xl madss-gradient text-white text-sm font-semibold inline-flex items-center gap-1.5">
              <RefreshCw className="h-4 w-4" /> More Riddles
            </button>
          </div>
        ) : (
          <form onSubmit={checkEmoji} className="space-y-4 text-center">
            <div className="flex items-center justify-between text-xs font-bold tabular-nums">
              <span>Riddle {emIdx + 1} / {emRound.length}</span>
              <span>Score {emScore}</span>
            </div>
            <div className="py-8 rounded-3xl bg-slate-50 dark:bg-slate-950 space-y-2">
              <p className="text-5xl tracking-widest">{emRound[emIdx]?.emojis}</p>
              <p className="text-xs text-slate-500">Hint: {emRound[emIdx]?.hint}</p>
            </div>
            <input
              type="text"
              value={emInput}
              onChange={(e) => setEmInput(e.target.value)}
              placeholder="Guess the word or phrase…"
              className="w-full max-w-sm mx-auto min-h-[48px] rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 px-4 text-center font-bold uppercase tracking-wider"
            />
            {emMsg && <p className="text-xs font-semibold text-teal-600 dark:text-teal-400">{emMsg}</p>}
            <div className="flex justify-center gap-3">
              <button type="button" onClick={skipEmoji} className="min-h-[42px] px-5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold">Skip</button>
              <button type="submit" className="min-h-[42px] px-6 rounded-xl madss-gradient text-white text-xs font-semibold">Check Guess</button>
            </div>
          </form>
        )
      )}

      {/* 8. Color Stroop Sprint */}
      {game === 'stroop' && (
        stDone ? (
          <div className="py-8 text-center space-y-4">
            <Trophy className="mx-auto h-12 w-12 text-amber-500" />
            <h3 className="font-display text-2xl font-extrabold">Scored {stScore} / 8!</h3>
            <button type="button" onClick={startStroop} className="min-h-[44px] px-6 rounded-xl madss-gradient text-white text-sm font-semibold">Play Again</button>
          </div>
        ) : (
          <div className="space-y-4 text-center">
            <p className="text-xs font-bold text-slate-500">Round {stIdx + 1}/8 · Tap the INK COLOR (not the word!)</p>
            <div className="rounded-3xl bg-slate-50 dark:bg-slate-950 py-10">
              <p className={`font-display text-5xl font-black tracking-wider ${stQ.inkClass}`}>{stQ.word}</p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {STROOP_COLORS.map((c) => (
                <button key={c.name} type="button" onClick={() => pickStroop(c.name)} className="min-h-[52px] rounded-2xl border border-slate-200 dark:border-slate-700 font-extrabold text-sm hover:border-indigo-500">
                  {c.name}
                </button>
              ))}
            </div>
          </div>
        )
      )}

      {/* 10. Number Sequence Logic */}
      {game === 'sequence' && (
        sqDone ? (
          <div className="py-8 text-center space-y-4">
            <Trophy className="mx-auto h-12 w-12 text-amber-500" />
            <h3 className="font-display text-2xl font-extrabold">Solved {sqScore} / 6 Patterns!</h3>
            <button type="button" onClick={startSequence} className="min-h-[44px] px-6 rounded-xl madss-gradient text-white text-sm font-semibold">More Patterns</button>
          </div>
        ) : (
          <div className="space-y-4 text-center">
            <p className="text-xs font-bold text-slate-500">Puzzle {sqIdx + 1}/6 · Hint: {sqQ.hint}</p>
            <div className="rounded-3xl bg-slate-50 dark:bg-slate-950 py-8 font-mono text-3xl font-extrabold">
              {sqQ.seq.join(' , ')} , <span className="text-indigo-600 dark:text-teal-300">?</span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {sqQ.opts.map((opt) => (
                <button key={opt} type="button" onClick={() => pickSequence(opt)} className="min-h-[52px] rounded-2xl border border-slate-200 dark:border-slate-700 font-mono text-xl font-bold hover:border-indigo-500">
                  {opt}
                </button>
              ))}
            </div>
          </div>
        )
      )}

      {/* 11. Flag & Capital Blitz */}
      {game === 'flags' && (
        fgDone ? (
          <div className="py-8 text-center space-y-4">
            <Trophy className="mx-auto h-12 w-12 text-amber-500" />
            <h3 className="font-display text-2xl font-extrabold">Matched {fgScore} / {fgRound.length}!</h3>
            <button type="button" onClick={startFlags} className="min-h-[44px] px-6 rounded-xl madss-gradient text-white text-sm font-semibold">New Flags</button>
          </div>
        ) : (() => {
          const item = fgRound[fgIdx];
          const distractors = shuffle(FLAGS_BANK.filter((f) => f.capital !== item.capital)).slice(0, 3).map((f) => f.capital);
          const choices = shuffle([item.capital, ...distractors]);
          return (
            <div className="space-y-4 text-center">
              <p className="text-xs font-bold text-slate-500">Flag {fgIdx + 1}/{fgRound.length} · Score {fgScore}</p>
              <div className="rounded-3xl bg-slate-50 dark:bg-slate-950 py-8 space-y-1">
                <p className="text-6xl">{item.flag}</p>
                <p className="text-sm font-extrabold">{item.country}</p>
                <p className="text-xs text-slate-500">What is the capital city?</p>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {choices.map((cap) => (
                  <button key={cap} type="button" onClick={() => pickFlagCapital(cap)} className="min-h-[50px] rounded-2xl border border-slate-200 dark:border-slate-700 text-xs font-bold hover:border-indigo-500">
                    {cap}
                  </button>
                ))}
              </div>
            </div>
          );
        })()
      )}

      {/* 12. Hang-Word Rescue */}
      {game === 'hangman' && (
        <div className="space-y-4 text-center">
          <div className="flex items-center justify-between text-xs font-bold">
            <span>Wrong guesses: {hmWrong} / {hmMaxWrong}</span>
            <span className="text-slate-500">Hint: {hmWord.hint}</span>
          </div>
          <div className="rounded-3xl bg-slate-50 dark:bg-slate-950 py-7 font-mono text-3xl sm:text-4xl font-extrabold tracking-[0.25em]">
            {hmWord.word.split('').map((ch, i) => (
              <span key={i}>{hmGuessed.includes(ch) || hmLost ? ch : '_'}</span>
            ))}
          </div>
          {(hmWon || hmLost) ? (
            <div className="space-y-3">
              <p className={`text-sm font-extrabold ${hmWon ? 'text-emerald-600' : 'text-rose-500'}`}>
                {hmWon ? `You rescued ${hmWord.word}! 🎉` : `Word was ${hmWord.word}!`}
              </p>
              <button type="button" onClick={startHangman} className="min-h-[44px] px-6 rounded-xl madss-gradient text-white text-sm font-semibold">
                Play Again
              </button>
            </div>
          ) : (
            <div className="flex flex-wrap justify-center gap-1.5">
              {'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map((ch) => {
                const used = hmGuessed.includes(ch);
                const hit = used && hmWord.word.includes(ch);
                return (
                  <button
                    key={ch}
                    type="button"
                    disabled={used}
                    onClick={() => guessHmLetter(ch)}
                    className={`h-9 w-9 rounded-lg text-xs font-extrabold transition ${
                      used
                        ? hit
                          ? 'bg-emerald-500 text-white'
                          : 'bg-rose-200 dark:bg-rose-950/60 text-rose-500 opacity-60'
                        : 'bg-slate-100 dark:bg-slate-800 hover:bg-indigo-100'
                    }`}
                  >
                    {ch}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
      </div>
    </GameViewportShell>
  );
}
