import React, { useCallback, useEffect, useState } from 'react';
import { RefreshCw, Trophy } from 'lucide-react';
import { playCorrect, playTap, playToneForGrid, playVictory, playWrong } from '../lib/sounds';

export type ExtraGameId =
  | 'binary'
  | 'elements'
  | 'roman'
  | 'prime'
  | 'angles'
  | 'synonyms'
  | 'antonyms'
  | 'spelling'
  | 'riddles'
  | 'fractions'
  | 'simon'
  | 'grid2048'
  | 'oddword'
  | 'planets'
  | 'countdown'
  | 'breath';

export type GameCategory = 'math' | 'words' | 'science' | 'speed';

export interface ExtraGameMeta {
  id: ExtraGameId;
  title: string;
  desc: string;
  emoji: string;
  category: GameCategory;
  tag: string;
}

export const EXTRA_GAMES_META: ExtraGameMeta[] = [
  { id: 'binary', title: 'Binary Blitz', desc: 'Convert binary bits into decimal', emoji: '💻', category: 'math', tag: 'CS' },
  { id: 'elements', title: 'Element Symbols', desc: 'Match periodic table symbols', emoji: '⚗️', category: 'science', tag: 'Chem' },
  { id: 'roman', title: 'Roman Numerals', desc: 'Decode classic Roman numbers', emoji: '🏛️', category: 'math', tag: 'Math' },
  { id: 'prime', title: 'Prime Hunter', desc: 'Identify prime vs composite numbers', emoji: '🔢', category: 'math', tag: 'Logic' },
  { id: 'angles', title: 'Angle Quiz', desc: 'Acute, right, obtuse, and reflex angles', emoji: '📐', category: 'math', tag: 'Geo' },
  { id: 'synonyms', title: 'Synonym Match', desc: 'Pick the closest meaning word', emoji: '📖', category: 'words', tag: 'Vocab' },
  { id: 'antonyms', title: 'Antonym Clash', desc: 'Find the sharpest opposite word', emoji: '↔️', category: 'words', tag: 'Vocab' },
  { id: 'spelling', title: 'Spell Bee', desc: 'Identify the correctly spelled word', emoji: '🐝', category: 'words', tag: 'English' },
  { id: 'riddles', title: 'Brain Riddles', desc: 'Solve lateral thinking riddles', emoji: '🧩', category: 'words', tag: 'Logic' },
  { id: 'fractions', title: 'Fraction Compare', desc: 'Pick the larger fraction value', emoji: '🥧', category: 'math', tag: 'Math' },
  { id: 'simon', title: 'Memory Sequence', desc: 'Recall and repeat color patterns', emoji: '🎨', category: 'speed', tag: 'Memory' },
  { id: 'grid2048', title: 'Mini 2048', desc: 'Merge matching powers of two', emoji: '🧱', category: 'math', tag: 'Math' },
  { id: 'oddword', title: 'Odd One Out', desc: 'Spot the term that breaks the category', emoji: '🔍', category: 'words', tag: 'Logic' },
  { id: 'planets', title: 'Solar Explorer', desc: 'Test knowledge of planets & moons', emoji: '🪐', category: 'science', tag: 'Space' },
  { id: 'countdown', title: 'Target 50 Math', desc: 'Combine numbers to reach the exact target', emoji: '🎯', category: 'speed', tag: 'Arithmetic' },
  { id: 'breath', title: 'Box Breathing Focus', desc: 'Guided 4-4-4-4 calm study reset', emoji: '🌿', category: 'science', tag: 'Focus' },
];

interface Props {
  gameId: ExtraGameId;
  onFinish: (gameKey: string, title: string, score: number, xp: number, coins: number) => void;
  onExit: () => void;
}

const ELEMENT_BANK = [
  { sym: 'H', name: 'Hydrogen', d: ['Helium', 'Hafnium', 'Holmium'] },
  { sym: 'He', name: 'Helium', d: ['Hydrogen', 'Hassium', 'Lead'] },
  { sym: 'O', name: 'Oxygen', d: ['Osmium', 'Gold', 'Ozone'] },
  { sym: 'C', name: 'Carbon', d: ['Calcium', 'Cobalt', 'Copper'] },
  { sym: 'N', name: 'Nitrogen', d: ['Neon', 'Nickel', 'Sodium'] },
  { sym: 'Na', name: 'Sodium', d: ['Nitrogen', 'Neon', 'Silver'] },
  { sym: 'K', name: 'Potassium', d: ['Krypton', 'Calcium', 'Iron'] },
  { sym: 'Fe', name: 'Iron', d: ['Fluorine', 'Fermium', 'Zinc'] },
  { sym: 'Au', name: 'Gold', d: ['Silver', 'Argon', 'Aluminum'] },
  { sym: 'Ag', name: 'Silver', d: ['Gold', 'Argon', 'Mercury'] },
  { sym: 'Cu', name: 'Copper', d: ['Carbon', 'Cobalt', 'Curium'] },
  { sym: 'Mg', name: 'Magnesium', d: ['Manganese', 'Mercury', 'Molybdenum'] },
  { sym: 'Zn', name: 'Zinc', d: ['Zirconium', 'Tin', 'Xenon'] },
  { sym: 'Hg', name: 'Mercury', d: ['Magnesium', 'Hydrogen', 'Helium'] },
  { sym: 'Pb', name: 'Lead', d: ['Platinum', 'Phosphorus', 'Boron'] },
];

const SYN_BANK = [
  { w: 'Rapid', a: 'Swift', d: ['Lazy', 'Dim', 'Quiet'] },
  { w: 'Brief', a: 'Short', d: ['Huge', 'Loud', 'Rough'] },
  { w: 'Ancient', a: 'Old', d: ['Tiny', 'Modern', 'Soft'] },
  { w: 'Brave', a: 'Courageous', d: ['Shy', 'Sleepy', 'Frail'] },
  { w: 'Bright', a: 'Luminous', d: ['Dull', 'Heavy', 'Slow'] },
  { w: 'Calm', a: 'Serene', d: ['Wild', 'Harsh', 'Fierce'] },
  { w: 'Clever', a: 'Ingenious', d: ['Clumsy', 'Boring', 'Simple'] },
  { w: 'Fragile', a: 'Delicate', d: ['Sturdy', 'Giant', 'Sharp'] },
  { w: 'Generous', a: 'Kind', d: ['Selfish', 'Stern', 'Cold'] },
  { w: 'Humble', a: 'Modest', d: ['Proud', 'Boastful', 'Loud'] },
  { w: 'Vivid', a: 'Vibrant', d: ['Faded', 'Plain', 'Pale'] },
  { w: 'Expand', a: 'Grow', d: ['Shrink', 'Hide', 'Freeze'] },
];

const ANT_BANK = [
  { w: 'Expand', a: 'Contract', d: ['Extend', 'Stretch', 'Inflate'] },
  { w: 'Victory', a: 'Defeat', d: ['Triumph', 'Prize', 'Medal'] },
  { w: 'Opaque', a: 'Transparent', d: ['Cloudy', 'Dark', 'Dense'] },
  { w: 'Scarce', a: 'Abundant', d: ['Rare', 'Empty', 'Thin'] },
  { w: 'Optimist', a: 'Pessimist', d: ['Dreamer', 'Helper', 'Leader'] },
  { w: 'Ascend', a: 'Descend', d: ['Climb', 'Rise', 'Float'] },
  { w: 'Polite', a: 'Rude', d: ['Gentle', 'Neat', 'Kind'] },
  { w: 'Complex', a: 'Simple', d: ['Tricky', 'Tangled', 'Deep'] },
  { w: 'Silent', a: 'Noisy', d: ['Still', 'Calm', 'Hushed'] },
  { w: 'Artificial', a: 'Natural', d: ['Plastic', 'Fake', 'Built'] },
  { w: 'Temporary', a: 'Permanent', d: ['Brief', 'Short', 'Quick'] },
  { w: 'Bitter', a: 'Sweet', d: ['Sour', 'Sharp', 'Dry'] },
];

const SPELL_BANK = [
  { a: 'Definitely', d: ['Definately', 'Definitly', 'Defiantly'] },
  { a: 'Separate', d: ['Seperate', 'Separete', 'Seprate'] },
  { a: 'Necessary', d: ['Neccessary', 'Necesary', 'Necessery'] },
  { a: 'Calendar', d: ['Calender', 'Calandar', 'Caledar'] },
  { a: 'Accommodation', d: ['Acommodation', 'Accomodation', 'Acomodation'] },
  { a: 'Privilege', d: ['Privelege', 'Priviledge', 'Privilage'] },
  { a: 'Rhythm', d: ['Rythm', 'Rhythem', 'Rhythim'] },
  { a: 'Embarrass', d: ['Embarass', 'Embarras', 'Emberrass'] },
  { a: 'Environment', d: ['Enviroment', 'Envirenment', 'Enviornment'] },
  { a: 'Government', d: ['Goverment', 'Governmant', 'Govornment'] },
  { a: 'Tomorrow', d: ['Tommorow', 'Tomorow', 'Tommorrow'] },
  { a: 'Receive', d: ['Recieve', 'Receeve', 'Recive'] },
];

const RIDDLE_BANK = [
  { q: 'I have keys that open no locks, space without rooms, and you can enter without going inside.', a: 'Keyboard', d: ['Map', 'Piano', 'Book'] },
  { q: 'What has hands and a face, yet can never hold anything or smile?', a: 'Clock', d: ['Robot', 'Mirror', 'Statue'] },
  { q: 'The more you take away from me, the bigger I become. What am I?', a: 'A hole', d: ['A cloud', 'A shadow', 'A river'] },
  { q: 'I speak without a mouth and hear without ears. I come alive with wind.', a: 'Echo', d: ['Radio', 'Flute', 'Thunder'] },
  { q: 'What gets wetter the more it dries?', a: 'Towel', d: ['Sponge', 'Umbrella', 'Soap'] },
  { q: 'I have cities but no houses, mountains but no trees, and water but no fish.', a: 'Map', d: ['Desert', 'Painting', 'Cloud'] },
  { q: 'What belongs to you, yet others use it more than you do?', a: 'Your name', d: ['Your pen', 'Your phone', 'Your shoes'] },
  { q: 'What can travel all around the world while staying in one corner?', a: 'Stamp', d: ['Compass', 'Globe', 'Coin'] },
];

const ODD_BANK = [
  { items: ['Mercury', 'Venus', 'Mars', 'Pluto'], a: 'Pluto', why: 'Dwarf planet' },
  { items: ['Apple', 'Mango', 'Carrot', 'Banana'], a: 'Carrot', why: 'Root vegetable' },
  { items: ['Square', 'Triangle', 'Circle', 'Rectangle'], a: 'Circle', why: 'No straight sides' },
  { items: ['Python', 'Java', 'HTML', 'Swift'], a: 'HTML', why: 'Markup, not programming language' },
  { items: ['Violin', 'Cello', 'Guitar', 'Flute'], a: 'Flute', why: 'Woodwind, not string' },
  { items: ['Dollar', 'Euro', 'Rupee', 'Meter'], a: 'Meter', why: 'Length unit, not currency' },
  { items: ['Oxygen', 'Iron', 'Gold', 'Silver'], a: 'Oxygen', why: 'Gas non-metal' },
  { items: ['Rose', 'Tulip', 'Oak', 'Lily'], a: 'Oak', why: 'Tree, not garden flower' },
];

const PLANET_BANK = [
  { q: 'Which planet has the most prominent ring system?', a: 'Saturn', d: ['Mars', 'Mercury', 'Venus'] },
  { q: 'Which planet is hottest due to a thick CO₂ atmosphere?', a: 'Venus', d: ['Mercury', 'Mars', 'Jupiter'] },
  { q: 'Which planet is known as the Red Planet?', a: 'Mars', d: ['Jupiter', 'Venus', 'Uranus'] },
  { q: 'Largest planet in our Solar System?', a: 'Jupiter', d: ['Saturn', 'Neptune', 'Earth'] },
  { q: 'Which planet orbits farthest from the Sun?', a: 'Neptune', d: ['Uranus', 'Saturn', 'Pluto'] },
  { q: 'Which planet spins nearly sideways (98° tilt)?', a: 'Uranus', d: ['Neptune', 'Mars', 'Venus'] },
  { q: 'Smallest and fastest-orbiting planet?', a: 'Mercury', d: ['Mars', 'Venus', 'Earth'] },
  { q: 'Natural satellite that controls Earth’s tides?', a: 'The Moon', d: ['Phobos', 'Titan', 'Europa'] },
];

const ROMAN_LIST: Array<[number, string]> = [
  [4, 'IV'], [7, 'VII'], [9, 'IX'], [12, 'XII'], [14, 'XIV'], [19, 'XIX'],
  [24, 'XXIV'], [29, 'XXIX'], [35, 'XXXV'], [40, 'XL'], [44, 'XLIV'], [49, 'XLIX'],
  [58, 'LVIII'], [64, 'LXIV'], [75, 'LXXV'], [90, 'XC'], [99, 'XCIX'], [150, 'CL'],
];

function shuffleArr<T>(arr: T[]): T[] {
  return [...arr].sort(() => Math.random() - 0.5);
}

interface McqQ {
  prompt: string;
  options: string[];
  answer: string;
  hint?: string;
}

function buildMcqRound(gameId: ExtraGameId): McqQ[] {
  const qs: McqQ[] = [];
  if (gameId === 'binary') {
    for (let i = 0; i < 6; i++) {
      const n = 2 + Math.floor(Math.random() * 30);
      const bin = n.toString(2);
      const opts = new Set<string>([String(n)]);
      while (opts.size < 4) {
        const fake = Math.max(1, n + Math.floor(Math.random() * 11) - 5);
        opts.add(String(fake));
      }
      qs.push({ prompt: `Binary ${bin} = ?`, options: shuffleArr([...opts]), answer: String(n), hint: 'Place values: 16, 8, 4, 2, 1' });
    }
  } else if (gameId === 'elements') {
    for (const el of shuffleArr(ELEMENT_BANK).slice(0, 6)) {
      qs.push({ prompt: `Symbol "${el.sym}" stands for:`, options: shuffleArr([el.name, ...el.d]), answer: el.name });
    }
  } else if (gameId === 'roman') {
    for (const [val, rom] of shuffleArr(ROMAN_LIST).slice(0, 6)) {
      const opts = new Set<string>([String(val)]);
      while (opts.size < 4) {
        opts.add(String(Math.max(1, val + Math.floor(Math.random() * 15) - 7)));
      }
      qs.push({ prompt: `Roman "${rom}" equals:`, options: shuffleArr([...opts]), answer: String(val) });
    }
  } else if (gameId === 'prime') {
    const isPrime = (n: number) => {
      if (n < 2) return false;
      for (let d = 2; d * d <= n; d++) if (n % d === 0) return false;
      return true;
    };
    const nums = shuffleArr([11, 12, 13, 15, 17, 18, 19, 21, 23, 25, 27, 29, 31, 33, 37, 39, 41, 49]).slice(0, 6);
    for (const n of nums) {
      qs.push({ prompt: `Is ${n} a prime number?`, options: ['Prime', 'Composite'], answer: isPrime(n) ? 'Prime' : 'Composite' });
    }
  } else if (gameId === 'angles') {
    const bank = [
      { deg: 35, ans: 'Acute' }, { deg: 75, ans: 'Acute' }, { deg: 90, ans: 'Right' },
      { deg: 120, ans: 'Obtuse' }, { deg: 155, ans: 'Obtuse' }, { deg: 180, ans: 'Straight' },
      { deg: 215, ans: 'Reflex' }, { deg: 300, ans: 'Reflex' },
    ];
    for (const b of shuffleArr(bank).slice(0, 6)) {
      qs.push({ prompt: `What type of angle is ${b.deg}°?`, options: ['Acute', 'Right', 'Obtuse', 'Straight', 'Reflex'].filter((o) => o === b.ans || o !== 'Straight').slice(0, 4).includes(b.ans) ? ['Acute', 'Right', 'Obtuse', 'Reflex'] : ['Acute', 'Right', 'Straight', 'Reflex'], answer: b.ans });
    }
  } else if (gameId === 'synonyms') {
    for (const s of shuffleArr(SYN_BANK).slice(0, 6)) {
      qs.push({ prompt: `Closest synonym for "${s.w}"?`, options: shuffleArr([s.a, ...s.d]), answer: s.a });
    }
  } else if (gameId === 'antonyms') {
    for (const s of shuffleArr(ANT_BANK).slice(0, 6)) {
      qs.push({ prompt: `Best opposite (antonym) of "${s.w}"?`, options: shuffleArr([s.a, ...s.d]), answer: s.a });
    }
  } else if (gameId === 'spelling') {
    for (const s of shuffleArr(SPELL_BANK).slice(0, 6)) {
      qs.push({ prompt: 'Pick the CORRECT spelling:', options: shuffleArr([s.a, ...s.d]), answer: s.a });
    }
  } else if (gameId === 'riddles') {
    for (const r of shuffleArr(RIDDLE_BANK).slice(0, 5)) {
      qs.push({ prompt: r.q, options: shuffleArr([r.a, ...r.d]), answer: r.a });
    }
  } else if (gameId === 'fractions') {
    for (let i = 0; i < 6; i++) {
      const a1 = 1 + Math.floor(Math.random() * 6);
      const b1 = a1 + 1 + Math.floor(Math.random() * 6);
      const a2 = 1 + Math.floor(Math.random() * 6);
      const b2 = a2 + 1 + Math.floor(Math.random() * 6);
      const v1 = a1 / b1;
      const v2 = a2 / b2;
      const ans = Math.abs(v1 - v2) < 0.001 ? 'Equal' : v1 > v2 ? `${a1}/${b1}` : `${a2}/${b2}`;
      qs.push({ prompt: `Which fraction is larger?`, options: [`${a1}/${b1}`, `${a2}/${b2}`, 'Equal'], answer: ans });
    }
  } else if (gameId === 'oddword') {
    for (const o of shuffleArr(ODD_BANK).slice(0, 6)) {
      qs.push({ prompt: 'Tap the ODD ONE OUT:', options: shuffleArr(o.items), answer: o.a, hint: `Hint: ${o.why}` });
    }
  } else if (gameId === 'planets') {
    for (const p of shuffleArr(PLANET_BANK).slice(0, 6)) {
      qs.push({ prompt: p.q, options: shuffleArr([p.a, ...p.d]), answer: p.a });
    }
  }
  return qs;
}

const MCQ_IDS = new Set<ExtraGameId>([
  'binary', 'elements', 'roman', 'prime', 'angles',
  'synonyms', 'antonyms', 'spelling', 'riddles', 'fractions',
  'oddword', 'planets',
]);

// --- Mini 2048 helpers ---
function spawnTile(grid: number[]): number[] {
  const empty = grid.map((v, i) => (v === 0 ? i : -1)).filter((i) => i >= 0);
  if (empty.length === 0) return grid;
  const next = [...grid];
  next[empty[Math.floor(Math.random() * empty.length)]] = Math.random() < 0.85 ? 2 : 4;
  return next;
}

function slideLine(line: number[]): { out: number[]; gain: number } {
  const nums = line.filter((n) => n !== 0);
  const out: number[] = [];
  let gain = 0;
  for (let i = 0; i < nums.length; i++) {
    if (nums[i] === nums[i + 1]) {
      const merged = nums[i] * 2;
      out.push(merged);
      gain += merged;
      i++;
    } else {
      out.push(nums[i]);
    }
  }
  while (out.length < 4) out.push(0);
  return { out, gain };
}

function move2048(grid: number[], dir: 'left' | 'right' | 'up' | 'down'): { next: number[]; gain: number; changed: boolean } {
  const next = new Array(16).fill(0);
  let gain = 0;
  for (let i = 0; i < 4; i++) {
    const idxs =
      dir === 'left' ? [i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 3]
        : dir === 'right' ? [i * 4 + 3, i * 4 + 2, i * 4 + 1, i * 4]
          : dir === 'up' ? [i, i + 4, i + 8, i + 12]
            : [i + 12, i + 8, i + 4, i];
    const line = idxs.map((ix) => grid[ix]);
    const res = slideLine(line);
    gain += res.gain;
    idxs.forEach((ix, k) => {
      next[ix] = res.out[k];
    });
  }
  const changed = next.some((v, i) => v !== grid[i]);
  return { next, gain, changed };
}

export function ExtraArcadeGames({ gameId, onFinish, onExit }: Props) {
  const meta = EXTRA_GAMES_META.find((m) => m.id === gameId)!;

  // --- Shared MCQ Engine (12 games) ---
  const [mcqQs, setMcqQs] = useState<McqQ[]>(() => (MCQ_IDS.has(gameId) ? buildMcqRound(gameId) : []));
  const [mcqIdx, setMcqIdx] = useState(0);
  const [mcqScore, setMcqScore] = useState(0);
  const [mcqPicked, setMcqPicked] = useState<string | null>(null);
  const [mcqDone, setMcqDone] = useState(false);

  // --- Color Echo (Simon) ---
  const [simonSeq, setSimonSeq] = useState<number[]>([]);
  const [simonStep, setSimonStep] = useState(0);
  const [simonLit, setSimonLit] = useState<number | null>(null);
  const [simonPhase, setSimonPhase] = useState<'idle' | 'show' | 'play' | 'over'>('idle');
  const [simonLevel, setSimonLevel] = useState(0);

  // --- Mini 2048 ---
  const [grid, setGrid] = useState<number[]>(() => spawnTile(spawnTile(new Array(16).fill(0))));
  const [g2048Score, setG2048Score] = useState(0);

  // --- Tic Tac Toe ---
  const [board, setBoard] = useState<Array<string | null>>(() => new Array(9).fill(null));
  const [tttMsg, setTttMsg] = useState('Your turn (X)');
  const [tttOver, setTttOver] = useState(false);

  // --- Rock Paper Scissors ---
  const [rpsScore, setRpsScore] = useState({ you: 0, bot: 0, rounds: 0, last: '' });

  // --- Target Rush ---
  const [rushTarget, setRushTarget] = useState(15);
  const [rushTiles, setRushTiles] = useState<number[]>([2, 5, 8, 6, 4, 9, 3, 7, 1]);
  const [rushPicked, setRushPicked] = useState<number[]>([]);
  const [rushScore, setRushScore] = useState(0);

  // --- Calm Breath 4-4-4-4 ---
  const [breathOn, setBreathOn] = useState(false);
  const [breathTick, setBreathTick] = useState(0);

  const startSimonRound = useCallback((baseSeq: number[]) => {
    const nextSeq = [...baseSeq, Math.floor(Math.random() * 4)];
    setSimonSeq(nextSeq);
    setSimonStep(0);
    setSimonPhase('show');
    nextSeq.forEach((pad, idx) => {
      window.setTimeout(() => {
        setSimonLit(pad);
        playToneForGrid(pad);
        window.setTimeout(() => setSimonLit(null), 320);
      }, 450 + idx * 540);
    });
    window.setTimeout(() => setSimonPhase('play'), 450 + nextSeq.length * 540);
  }, []);

  const do2048Move = useCallback((dir: 'left' | 'right' | 'up' | 'down') => {
    setGrid((prev) => {
      const res = move2048(prev, dir);
      if (!res.changed) return prev;
      playTap();
      if (res.gain > 0) setG2048Score((s) => s + res.gain);
      return spawnTile(res.next);
    });
  }, []);

  useEffect(() => {
    if (gameId !== 'grid2048') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') { e.preventDefault(); do2048Move('left'); }
      if (e.key === 'ArrowRight') { e.preventDefault(); do2048Move('right'); }
      if (e.key === 'ArrowUp') { e.preventDefault(); do2048Move('up'); }
      if (e.key === 'ArrowDown') { e.preventDefault(); do2048Move('down'); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [gameId, do2048Move]);

  useEffect(() => {
    if (gameId !== 'breath' || !breathOn) return;
    const id = window.setInterval(() => setBreathTick((t) => t + 1), 1000);
    return () => window.clearInterval(id);
  }, [gameId, breathOn]);

  const checkWinner = (b: Array<string | null>) => {
    const lines = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
    for (const [a, c, d] of lines) {
      if (b[a] && b[a] === b[c] && b[a] === b[d]) return b[a];
    }
    return b.every(Boolean) ? 'draw' : null;
  };

  // Render header wrapper
  const renderShell = (children: React.ReactNode) => (
    <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="text-2xl">{meta.emoji}</span>
          <div>
            <h3 className="font-display text-base font-extrabold">{meta.title}</h3>
            <p className="text-xs text-slate-500">{meta.desc}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onExit}
          className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold hover:bg-slate-200 dark:hover:bg-slate-700"
        >
          ← Arcade
        </button>
      </div>
      {children}
    </div>
  );

  // 1) Shared MCQ Renderer
  if (MCQ_IDS.has(gameId)) {
    const cur = mcqQs[mcqIdx];
    const restart = () => {
      setMcqQs(buildMcqRound(gameId));
      setMcqIdx(0);
      setMcqScore(0);
      setMcqPicked(null);
      setMcqDone(false);
    };
    const pick = (opt: string) => {
      if (mcqPicked || !cur) return;
      setMcqPicked(opt);
      const ok = opt === cur.answer;
      const nextScore = ok ? mcqScore + 1 : mcqScore;
      if (ok) { playCorrect(); setMcqScore(nextScore); } else { playWrong(); }
      window.setTimeout(() => {
        if (mcqIdx + 1 >= mcqQs.length) {
          setMcqDone(true);
          playVictory();
          onFinish(gameId, meta.title, nextScore, 15 + nextScore * 6, 8 + nextScore * 4);
        } else {
          setMcqIdx((i) => i + 1);
          setMcqPicked(null);
        }
      }, 650);
    };

    return renderShell(
      mcqDone ? (
        <div className="py-6 text-center space-y-3">
          <Trophy className="h-10 w-10 text-amber-500 mx-auto" />
          <p className="font-display text-xl font-extrabold">Score: {mcqScore} / {mcqQs.length}</p>
          <p className="text-xs text-slate-500">+{15 + mcqScore * 6} XP · +{8 + mcqScore * 4} Coins earned!</p>
          <button type="button" onClick={restart} className="px-5 py-2.5 rounded-xl madss-gradient text-white text-xs font-bold inline-flex items-center gap-1.5">
            <RefreshCw className="h-3.5 w-3.5" /> Play Again
          </button>
        </div>
      ) : cur ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500">
            <span>Question {mcqIdx + 1} / {mcqQs.length}</span>
            <span className="text-emerald-600 dark:text-emerald-400">Score: {mcqScore}</span>
          </div>
          <div className="rounded-2xl bg-slate-50 dark:bg-slate-950 p-5 text-center border border-slate-200/70 dark:border-slate-800">
            <p className="font-display text-lg font-extrabold">{cur.prompt}</p>
            {cur.hint && mcqPicked && <p className="text-[11px] text-slate-500 mt-1">{cur.hint}</p>}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {cur.options.map((opt) => {
              const chosen = mcqPicked === opt;
              const isAns = opt === cur.answer;
              const cls = !mcqPicked
                ? 'bg-slate-50 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 border-slate-200 dark:border-slate-700'
                : isAns
                  ? 'bg-emerald-500 text-white border-emerald-600'
                  : chosen
                    ? 'bg-rose-500 text-white border-rose-600'
                    : 'bg-slate-50 dark:bg-slate-900 opacity-50 border-slate-200 dark:border-slate-800';
              return (
                <button key={opt} type="button" onClick={() => pick(opt)} className={`p-3.5 rounded-2xl border text-sm font-bold transition ${cls}`}>
                  {opt}
                </button>
              );
            })}
          </div>
        </div>
      ) : null
    );
  }

  // 2) Color Echo (Simon)
  if (gameId === 'simon') {
    const pads = ['bg-rose-500', 'bg-sky-500', 'bg-emerald-500', 'bg-amber-400'];
    const handlePad = (idx: number) => {
      if (simonPhase !== 'play') return;
      setSimonLit(idx);
      playToneForGrid(idx);
      window.setTimeout(() => setSimonLit(null), 180);
      if (simonSeq[simonStep] !== idx) {
        playWrong();
        setSimonPhase('over');
        onFinish('simon', meta.title, simonLevel, 10 + simonLevel * 8, 6 + simonLevel * 4);
        return;
      }
      if (simonStep + 1 >= simonSeq.length) {
        const nextLvl = simonLevel + 1;
        setSimonLevel(nextLvl);
        playCorrect();
        setSimonPhase('show');
        window.setTimeout(() => startSimonRound(simonSeq), 450);
      } else {
        setSimonStep((s) => s + 1);
      }
    };
    return renderShell(
      <div className="space-y-4 text-center">
        <p className="text-xs font-bold text-slate-500">
          {simonPhase === 'idle' ? 'Tap Start & repeat the color order' : simonPhase === 'show' ? 'Watch carefully…' : simonPhase === 'play' ? 'Your turn!' : `Game Over! Reached Round ${simonLevel}`}
        </p>
        <div className="grid grid-cols-2 gap-3 max-w-xs mx-auto">
          {pads.map((color, idx) => (
            <button
              key={color}
              type="button"
              onClick={() => handlePad(idx)}
              className={`h-24 rounded-2xl transition-all ${color} ${simonLit === idx ? 'scale-105 brightness-125 ring-4 ring-white shadow-xl' : 'opacity-80 hover:opacity-100'}`}
            />
          ))}
        </div>
        {(simonPhase === 'idle' || simonPhase === 'over') && (
          <button type="button" onClick={() => { setSimonLevel(0); startSimonRound([]); }} className="px-5 py-2.5 rounded-xl madss-gradient text-white text-xs font-bold">
            {simonPhase === 'idle' ? 'Start Echo' : 'Play Again'}
          </button>
        )}
      </div>
    );
  }

  // 3) Mini 2048
  if (gameId === 'grid2048') {
    const colorOf = (n: number) =>
      n === 0 ? 'bg-slate-100 dark:bg-slate-800/70 text-transparent'
        : n <= 4 ? 'bg-amber-100 dark:bg-amber-900/60 text-amber-900 dark:text-amber-100'
          : n <= 16 ? 'bg-orange-300 text-white'
            : n <= 64 ? 'bg-rose-500 text-white'
              : 'bg-indigo-600 text-white';
    return renderShell(
      <div className="space-y-4">
        <div className="flex items-center justify-between text-xs font-bold">
          <span className="text-slate-500">Use Arrow keys or buttons below</span>
          <span className="text-amber-600 dark:text-amber-400">Score: {g2048Score}</span>
        </div>
        <div className="grid grid-cols-4 gap-2 max-w-xs mx-auto p-2 rounded-2xl bg-slate-200/70 dark:bg-slate-950">
          {grid.map((v, i) => (
            <div key={i} className={`h-16 rounded-xl flex items-center justify-center font-display text-lg font-extrabold transition ${colorOf(v)}`}>
              {v || '0'}
            </div>
          ))}
        </div>
        <div className="flex items-center justify-center gap-2">
          {(['left', 'up', 'down', 'right'] as const).map((d) => (
            <button key={d} type="button" onClick={() => do2048Move(d)} className="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold capitalize hover:bg-indigo-100">
              {d}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              if (g2048Score >= 20) onFinish('grid2048', meta.title, g2048Score, 20, 12);
              setGrid(spawnTile(spawnTile(new Array(16).fill(0))));
              setG2048Score(0);
            }}
            className="px-3 py-2 rounded-xl madss-gradient text-white text-xs font-bold"
          >
            Claim & Reset
          </button>
        </div>
      </div>
    );
  }

  // 4) Other quiz engines below

  // 6) Target Sum Rush
  if (gameId === 'countdown') {
    const sum = rushPicked.reduce((a, ix) => a + rushTiles[ix], 0);
    const toggle = (ix: number) => {
      const next = rushPicked.includes(ix) ? rushPicked.filter((x) => x !== ix) : [...rushPicked, ix];
      const nextSum = next.reduce((a, k) => a + rushTiles[k], 0);
      setRushPicked(next);
      if (nextSum === rushTarget) {
        playCorrect();
        const sc = rushScore + 1;
        setRushScore(sc);
        setRushPicked([]);
        const tiles = Array.from({ length: 9 }, () => 1 + Math.floor(Math.random() * 9));
        setRushTiles(tiles);
        setRushTarget(tiles[0] + tiles[4] + (Math.random() < 0.5 ? tiles[8] : 0));
        if (sc % 3 === 0) onFinish('countdown', meta.title, sc, 20, 12);
      } else if (nextSum > rushTarget) {
        playWrong();
        setRushPicked([]);
      } else {
        playTap();
      }
    };
    return renderShell(
      <div className="space-y-4 text-center">
        <div className="flex items-center justify-around text-sm font-extrabold">
          <span>Target: <span className="text-indigo-600 dark:text-teal-300 text-lg">{rushTarget}</span></span>
          <span>Sum: {sum}</span>
          <span className="text-emerald-600">Solved: {rushScore}</span>
        </div>
        <div className="grid grid-cols-3 gap-2.5 max-w-[240px] mx-auto">
          {rushTiles.map((v, ix) => (
            <button
              key={ix}
              type="button"
              onClick={() => toggle(ix)}
              className={`h-16 rounded-2xl text-xl font-extrabold transition ${
                rushPicked.includes(ix) ? 'madss-gradient text-white scale-105' : 'bg-slate-100 dark:bg-slate-800 hover:bg-indigo-100'
              }`}
            >
              {v}
            </button>
          ))}
        </div>
      </div>
    );
  }

  // 7) Guided Box Breathing 4-4-4-4
  const phaseIdx = Math.floor((breathTick % 16) / 4);
  const phaseNames = ['Inhale slowly', 'Hold breath', 'Exhale gently', 'Rest calm'];
  const secs = 4 - (breathTick % 4);
  return renderShell(
    <div className="py-6 text-center space-y-5">
      <div
        className={`h-32 w-32 mx-auto rounded-full flex flex-col items-center justify-center transition-all duration-1000 border-4 ${
          phaseIdx === 0 || phaseIdx === 1
            ? 'scale-110 bg-teal-500/20 border-teal-500'
            : 'scale-90 bg-indigo-500/15 border-indigo-400'
        }`}
      >
        <span className="text-3xl font-extrabold tabular-nums">{breathOn ? secs : '4'}</span>
        <span className="text-[11px] font-bold">{breathOn ? phaseNames[phaseIdx] : 'Ready'}</span>
      </div>
      <div className="flex justify-center gap-2">
        <button type="button" onClick={() => setBreathOn((v) => !v)} className="px-5 py-2.5 rounded-xl madss-gradient text-white text-xs font-bold">
          {breathOn ? 'Pause' : 'Start 4-4-4-4'}
        </button>
        <button
          type="button"
          onClick={() => {
            setBreathOn(false);
            setBreathTick(0);
            onFinish('breath', meta.title, 1, 15, 8);
          }}
          className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold"
        >
          Finish & Claim XP
        </button>
      </div>
    </div>
  );
}
