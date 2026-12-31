// Procedural 520-buddy 3D Mork AI Catalog (zero lag, O(1) lookup)
export type MorkEarStyle =
  | 'cat'
  | 'panda'
  | 'petal'
  | 'fox'
  | 'ninja'
  | 'wing'
  | 'crown'
  | 'orbit'
  | 'dragon'
  | 'mecha'
  | 'bunny'
  | 'angel';

export type MorkBuddyRarity = 'common' | 'rare' | 'epic' | 'legendary';
export type MorkFinishType = 'gloss' | 'metallic' | 'neon' | 'crystal' | 'matte';

export interface MorkBuddyDef {
  id: string;
  name: string;
  minLevel: number;
  price: number;
  emoji: string;
  tagline: string;
  rarity: MorkBuddyRarity;
  finish: MorkFinishType;
  bodyHex: number;
  accentHex: number;
  eyeHex: number;
  haloHex: number;
  swatch: string;
  earStyle: MorkEarStyle;
}

const CORE_BUDDIES: MorkBuddyDef[] = [
  {
    id: 'neko',
    name: 'Neko-Mork',
    minLevel: 1,
    price: 0,
    emoji: '😺',
    tagline: 'Starter cyber-cat buddy',
    rarity: 'common',
    finish: 'gloss',
    bodyHex: 0xf8fafc,
    accentHex: 0x38bdf8,
    eyeHex: 0x06b6d4,
    haloHex: 0x6366f1,
    swatch: 'from-cyan-400 to-indigo-600',
    earStyle: 'cat',
  },
  {
    id: 'panda',
    name: 'Zen Panda Mork',
    minLevel: 1,
    price: 120,
    emoji: '🐼',
    tagline: 'Chill bamboo scholar',
    rarity: 'common',
    finish: 'matte',
    bodyHex: 0xf8fafc,
    accentHex: 0x10b981,
    eyeHex: 0x34d399,
    haloHex: 0x14b8a6,
    swatch: 'from-emerald-400 to-teal-600',
    earStyle: 'panda',
  },
  {
    id: 'sakura',
    name: 'Sakura Sprite',
    minLevel: 1,
    price: 180,
    emoji: '🌸',
    tagline: 'Blossom anime spirit',
    rarity: 'rare',
    finish: 'crystal',
    bodyHex: 0xfff1f2,
    accentHex: 0xf472b6,
    eyeHex: 0xec4899,
    haloHex: 0xfda4af,
    swatch: 'from-pink-400 to-rose-500',
    earStyle: 'petal',
  },
  {
    id: 'kitsune',
    name: 'Volt Kitsune',
    minLevel: 1,
    price: 250,
    emoji: '🦊',
    tagline: 'Electric fox guardian',
    rarity: 'rare',
    finish: 'gloss',
    bodyHex: 0xfefce8,
    accentHex: 0xfacc15,
    eyeHex: 0xf97316,
    haloHex: 0xfde047,
    swatch: 'from-amber-400 to-orange-500',
    earStyle: 'fox',
  },
  {
    id: 'ninja',
    name: 'Cyber Ninja Mork',
    minLevel: 1,
    price: 360,
    emoji: '🥷',
    tagline: 'Stealth neon shinobi',
    rarity: 'epic',
    finish: 'metallic',
    bodyHex: 0x1e293b,
    accentHex: 0x22d3ee,
    eyeHex: 0x38bdf8,
    haloHex: 0x818cf8,
    swatch: 'from-slate-800 via-cyan-600 to-indigo-600',
    earStyle: 'ninja',
  },
  {
    id: 'valkyrie',
    name: 'Frost Valkyrie',
    minLevel: 1,
    price: 480,
    emoji: '❄️',
    tagline: 'Crystal sky angel',
    rarity: 'epic',
    finish: 'crystal',
    bodyHex: 0xf0f9ff,
    accentHex: 0x7dd3fc,
    eyeHex: 0x2563eb,
    haloHex: 0x38bdf8,
    swatch: 'from-sky-300 to-blue-600',
    earStyle: 'wing',
  },
  {
    id: 'phoenix',
    name: 'Solar Phoenix',
    minLevel: 1,
    price: 680,
    emoji: '🔥',
    tagline: 'Blazing star sovereign',
    rarity: 'legendary',
    finish: 'neon',
    bodyHex: 0x1e1b2e,
    accentHex: 0xf97316,
    eyeHex: 0xfacc15,
    haloHex: 0xef4444,
    swatch: 'from-red-500 via-orange-500 to-amber-400',
    earStyle: 'crown',
  },
  {
    id: 'astral',
    name: 'Nebula Astral',
    minLevel: 1,
    price: 950,
    emoji: '🌌',
    tagline: 'Cosmic galaxy deity',
    rarity: 'legendary',
    finish: 'neon',
    bodyHex: 0x0f172a,
    accentHex: 0xc084fc,
    eyeHex: 0x38bdf8,
    haloHex: 0xf472b6,
    swatch: 'from-violet-600 via-fuchsia-500 to-cyan-400',
    earStyle: 'orbit',
  },
];

const THEMES = [
  { prefix: 'Aero', body: 0xf0f9ff, accent: 0x0ea5e9, eye: 0x38bdf8, halo: 0x0284c7, swatch: 'from-sky-400 to-blue-600', emoji: '🩵' },
  { prefix: 'Blaze', body: 0x1c1917, accent: 0xf97316, eye: 0xfacc15, halo: 0xef4444, swatch: 'from-orange-500 to-red-600', emoji: '🔥' },
  { prefix: 'Cherry', body: 0xfff1f2, accent: 0xf43f5e, eye: 0xfb7185, halo: 0xe11d48, swatch: 'from-rose-400 to-pink-600', emoji: '🍒' },
  { prefix: 'Emerald', body: 0xecfdf5, accent: 0x10b981, eye: 0x34d399, halo: 0x059669, swatch: 'from-emerald-400 to-teal-600', emoji: '💚' },
  { prefix: 'Gold', body: 0x18181b, accent: 0xfbbf24, eye: 0xfde047, halo: 0xd97706, swatch: 'from-amber-400 to-yellow-600', emoji: '👑' },
  { prefix: 'Glacier', body: 0xe0f2fe, accent: 0x22d3ee, eye: 0x67e8f9, halo: 0x06b6d4, swatch: 'from-cyan-300 to-sky-500', emoji: '🧊' },
  { prefix: 'Obsidian', body: 0x0f172a, accent: 0x6366f1, eye: 0x22d3ee, halo: 0x818cf8, swatch: 'from-slate-800 to-indigo-700', emoji: '🖤' },
  { prefix: 'Lavender', body: 0xf5f3ff, accent: 0xa855f7, eye: 0xc084fc, halo: 0x9333ea, swatch: 'from-purple-400 to-violet-600', emoji: '🪻' },
  { prefix: 'Lime', body: 0xf7fee7, accent: 0x84cc16, eye: 0xa3e635, halo: 0x65a30d, swatch: 'from-lime-400 to-emerald-600', emoji: '⚡' },
  { prefix: 'Magenta', body: 0x1f122b, accent: 0xe879f9, eye: 0xf472b6, halo: 0xd946ef, swatch: 'from-fuchsia-500 to-purple-700', emoji: '🔮' },
  { prefix: 'Solar', body: 0xfffbeb, accent: 0xf59e0b, eye: 0xfb923c, halo: 0xeab308, swatch: 'from-yellow-400 to-orange-500', emoji: '☀️' },
  { prefix: 'Crimson', body: 0x18181b, accent: 0xef4444, eye: 0xf87171, halo: 0xdc2626, swatch: 'from-red-600 to-rose-700', emoji: '♦️' },
  { prefix: 'Mint', body: 0xf0fdfa, accent: 0x2dd4bf, eye: 0x14b8a6, halo: 0x0d9488, swatch: 'from-teal-300 to-emerald-500', emoji: '🍃' },
  { prefix: 'Cobalt', body: 0x0b132b, accent: 0x3b82f6, eye: 0x60a5fa, halo: 0x2563eb, swatch: 'from-blue-600 to-indigo-800', emoji: '💎' },
  { prefix: 'Peach', body: 0xfff7ed, accent: 0xfb923c, eye: 0xfdba74, halo: 0xf97316, swatch: 'from-orange-300 to-rose-400', emoji: '🍑' },
  { prefix: 'Titanium', body: 0xe2e8f0, accent: 0x475569, eye: 0x38bdf8, halo: 0x0ea5e9, swatch: 'from-slate-400 to-slate-700', emoji: '🤖' },
] as const;

const ARCHETYPES: ReadonlyArray<{
  suffix: string;
  earStyle: MorkEarStyle;
  tagline: string;
  emoji: string;
  basePrice: number;
}> = [
  { suffix: 'Neko', earStyle: 'cat', tagline: 'Agile cyber-cat companion', emoji: '🐱', basePrice: 60 },
  { suffix: 'Panda', earStyle: 'panda', tagline: 'Calm bamboo study guard', emoji: '🐼', basePrice: 75 },
  { suffix: 'Sprite', earStyle: 'petal', tagline: 'Petal halo aura bot', emoji: '🌸', basePrice: 95 },
  { suffix: 'Kitsune', earStyle: 'fox', tagline: 'Twin-ear fox tactician', emoji: '🦊', basePrice: 120 },
  { suffix: 'Shinobi', earStyle: 'ninja', tagline: 'Stealth visor speed runner', emoji: '🥷', basePrice: 150 },
  { suffix: 'Valkyrie', earStyle: 'wing', tagline: 'Skywing glider guardian', emoji: '🦅', basePrice: 190 },
  { suffix: 'Monarch', earStyle: 'crown', tagline: 'Royal crown prestige AI', emoji: '👑', basePrice: 260 },
  { suffix: 'Astral', earStyle: 'orbit', tagline: 'Orbital starfield sentinel', emoji: '🪐', basePrice: 320 },
  { suffix: 'Drake', earStyle: 'dragon', tagline: 'Horned dragon flame AI', emoji: '🐉', basePrice: 280 },
  { suffix: 'Mecha', earStyle: 'mecha', tagline: 'Twin-crest precision unit', emoji: '🦾', basePrice: 210 },
  { suffix: 'Usagi', earStyle: 'bunny', tagline: 'Turbo hop cyber bunny', emoji: '🐰', basePrice: 110 },
  { suffix: 'Seraph', earStyle: 'angel', tagline: 'Radiant winged mentor', emoji: '🪽', basePrice: 360 },
];

const EDITIONS: ReadonlyArray<{
  label: string;
  finish: MorkFinishType;
  rarity: MorkBuddyRarity;
  priceMult: number;
}> = [
  { label: 'Core', finish: 'gloss', rarity: 'common', priceMult: 1 },
  { label: 'Chrome', finish: 'metallic', rarity: 'rare', priceMult: 1.45 },
  { label: 'Prism', finish: 'crystal', rarity: 'epic', priceMult: 2.1 },
  { label: 'Hyper', finish: 'neon', rarity: 'legendary', priceMult: 3.0 },
];

// Generate 512 procedural unique buddies (16 themes x 12 archetypes x 3+ variants = 512; total 520 with 8 core buddies)
const PROCEDURAL_BUDDIES: MorkBuddyDef[] = Array.from({ length: 512 }, (_, idx) => {
  const num = idx + 1;
  const theme = THEMES[idx % THEMES.length];
  const arch = ARCHETYPES[Math.floor(idx / THEMES.length) % ARCHETYPES.length];
  const ed = EDITIONS[Math.floor(idx / (THEMES.length * 4)) % EDITIONS.length];
  const markNum = Math.floor(idx / (THEMES.length * ARCHETYPES.length)) + 1;
  const id = `m${String(num).padStart(3, '0')}`;
  const markTag = markNum > 1 ? ` Mk.${markNum}` : '';
  const price = Math.max(50, Math.round((arch.basePrice * ed.priceMult + (idx % 7) * 15) / 10) * 10);

  return {
    id,
    name: `${theme.prefix} ${arch.suffix}${markTag}`,
    minLevel: 1,
    price,
    emoji: num % 3 === 0 ? theme.emoji : arch.emoji,
    tagline: `${ed.label} ${arch.tagline} (#${num})`,
    rarity: ed.rarity,
    finish: ed.finish,
    bodyHex: theme.body,
    accentHex: theme.accent,
    eyeHex: theme.eye,
    haloHex: theme.halo,
    swatch: theme.swatch,
    earStyle: arch.earStyle,
  };
});

export const MORK_BUDDIES: MorkBuddyDef[] = [...CORE_BUDDIES, ...PROCEDURAL_BUDDIES];

const BUDDY_BY_ID = new Map<string, MorkBuddyDef>(MORK_BUDDIES.map((b) => [b.id, b]));

export function getMorkBuddy(id: string): MorkBuddyDef {
  const clean = (id || '').replace(/^mork-/, '');
  return BUDDY_BY_ID.get(clean) ?? CORE_BUDDIES[0];
}

export function isValidMorkId(id: string): boolean {
  const clean = (id || '').replace(/^mork-/, '');
  return BUDDY_BY_ID.has(clean);
}
