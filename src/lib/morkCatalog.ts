// Curated 112-buddy 3D Mork AI Catalog: 12 flagship forms + 100 distinct themed skins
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
  archetypeLabel: string;
}

export const MORK_ARCHETYPE_LABELS: Record<MorkEarStyle, { label: string; emoji: string }> = {
  cat: { label: 'Cat', emoji: '😺' },
  mecha: { label: 'Mecha', emoji: '🤖' },
  dragon: { label: 'Dragon', emoji: '🐉' },
  orbit: { label: 'Astral', emoji: '🪐' },
  ninja: { label: 'Ninja', emoji: '🥷' },
  fox: { label: 'Fox', emoji: '🦊' },
  angel: { label: 'Angel', emoji: '🪽' },
  crown: { label: 'Monarch', emoji: '👑' },
  panda: { label: 'Panda', emoji: '🐼' },
  bunny: { label: 'Bunny', emoji: '🐰' },
  petal: { label: 'Sprite', emoji: '🌸' },
  wing: { label: 'Valkyrie', emoji: '❄️' },
};

// 12 flagship starter/core handcrafted buddies — one distinct 3D silhouette per archetype
export const CORE_BUDDIES: MorkBuddyDef[] = [
  {
    id: 'neko',
    name: 'Neko-Mork',
    minLevel: 1,
    price: 0,
    emoji: '😺',
    tagline: 'Bell collar, whiskers & swinging tail',
    rarity: 'common',
    finish: 'gloss',
    bodyHex: 0xf8fafc,
    accentHex: 0x38bdf8,
    eyeHex: 0x06b6d4,
    haloHex: 0x6366f1,
    swatch: 'from-cyan-400 to-indigo-600',
    earStyle: 'cat',
    archetypeLabel: 'Cat',
  },
  {
    id: 'mecha',
    name: 'Titan Mecha',
    minLevel: 1,
    price: 220,
    emoji: '🤖',
    tagline: 'Armored helmet, V-fin & twin jetpack',
    rarity: 'epic',
    finish: 'metallic',
    bodyHex: 0x334155,
    accentHex: 0x38bdf8,
    eyeHex: 0x22d3ee,
    haloHex: 0xf59e0b,
    swatch: 'from-slate-600 via-sky-500 to-cyan-400',
    earStyle: 'mecha',
    archetypeLabel: 'Mecha',
  },
  {
    id: 'drake',
    name: 'Inferno Drake',
    minLevel: 1,
    price: 380,
    emoji: '🐉',
    tagline: 'Horned snout, bat wings & flame tail',
    rarity: 'legendary',
    finish: 'neon',
    bodyHex: 0x2a1019,
    accentHex: 0xf97316,
    eyeHex: 0xfacc15,
    haloHex: 0xef4444,
    swatch: 'from-rose-700 via-orange-600 to-amber-400',
    earStyle: 'dragon',
    archetypeLabel: 'Dragon',
  },
  {
    id: 'astral',
    name: 'Nebula Astral',
    minLevel: 1,
    price: 480,
    emoji: '🪐',
    tagline: 'Floating phantom cloak & Saturn rings',
    rarity: 'legendary',
    finish: 'neon',
    bodyHex: 0x0f172a,
    accentHex: 0xc084fc,
    eyeHex: 0x38bdf8,
    haloHex: 0xf472b6,
    swatch: 'from-violet-600 via-fuchsia-500 to-cyan-400',
    earStyle: 'orbit',
    archetypeLabel: 'Astral',
  },
  {
    id: 'ninja',
    name: 'Cyber Shinobi',
    minLevel: 1,
    price: 260,
    emoji: '🥷',
    tagline: 'Slit visor, billowing scarf & shuriken',
    rarity: 'epic',
    finish: 'metallic',
    bodyHex: 0x1e293b,
    accentHex: 0x22d3ee,
    eyeHex: 0x38bdf8,
    haloHex: 0x818cf8,
    swatch: 'from-slate-800 via-cyan-600 to-indigo-600',
    earStyle: 'ninja',
    archetypeLabel: 'Ninja',
  },
  {
    id: 'kitsune',
    name: 'Volt Kitsune',
    minLevel: 1,
    price: 210,
    emoji: '🦊',
    tagline: 'Tall fox ears & 3 glowing shrine tails',
    rarity: 'rare',
    finish: 'gloss',
    bodyHex: 0xfefce8,
    accentHex: 0xfacc15,
    eyeHex: 0xf97316,
    haloHex: 0xfde047,
    swatch: 'from-amber-400 to-orange-500',
    earStyle: 'fox',
    archetypeLabel: 'Fox',
  },
  {
    id: 'seraph',
    name: 'Radiant Seraph',
    minLevel: 1,
    price: 420,
    emoji: '🪽',
    tagline: 'Double halo, angel wings & robe',
    rarity: 'legendary',
    finish: 'crystal',
    bodyHex: 0xf8fafc,
    accentHex: 0xfbbf24,
    eyeHex: 0x38bdf8,
    haloHex: 0xfde047,
    swatch: 'from-amber-300 via-yellow-200 to-sky-400',
    earStyle: 'angel',
    archetypeLabel: 'Angel',
  },
  {
    id: 'phoenix',
    name: 'Solar Monarch',
    minLevel: 1,
    price: 360,
    emoji: '👑',
    tagline: 'Jeweled crown, royal cape & orb',
    rarity: 'legendary',
    finish: 'neon',
    bodyHex: 0x1e1b2e,
    accentHex: 0xf97316,
    eyeHex: 0xfacc15,
    haloHex: 0xef4444,
    swatch: 'from-red-500 via-orange-500 to-amber-400',
    earStyle: 'crown',
    archetypeLabel: 'Monarch',
  },
  {
    id: 'panda',
    name: 'Zen Panda',
    minLevel: 1,
    price: 120,
    emoji: '🐼',
    tagline: 'Round eye-patches & bamboo leaf',
    rarity: 'common',
    finish: 'matte',
    bodyHex: 0xf8fafc,
    accentHex: 0x10b981,
    eyeHex: 0x34d399,
    haloHex: 0x14b8a6,
    swatch: 'from-emerald-400 to-teal-600',
    earStyle: 'panda',
    archetypeLabel: 'Panda',
  },
  {
    id: 'usagi',
    name: 'Turbo Usagi',
    minLevel: 1,
    price: 160,
    emoji: '🐰',
    tagline: 'Floppy ears, hover board & pom tail',
    rarity: 'rare',
    finish: 'gloss',
    bodyHex: 0xfdf4ff,
    accentHex: 0xd946ef,
    eyeHex: 0x38bdf8,
    haloHex: 0xf0abfc,
    swatch: 'from-fuchsia-400 to-violet-600',
    earStyle: 'bunny',
    archetypeLabel: 'Bunny',
  },
  {
    id: 'sakura',
    name: 'Sakura Sprite',
    minLevel: 1,
    price: 180,
    emoji: '🌸',
    tagline: 'Flower crown, petal skirt & blossoms',
    rarity: 'rare',
    finish: 'crystal',
    bodyHex: 0xfff1f2,
    accentHex: 0xf472b6,
    eyeHex: 0xec4899,
    haloHex: 0xfda4af,
    swatch: 'from-pink-400 to-rose-500',
    earStyle: 'petal',
    archetypeLabel: 'Sprite',
  },
  {
    id: 'valkyrie',
    name: 'Frost Valkyrie',
    minLevel: 1,
    price: 310,
    emoji: '❄️',
    tagline: 'Prism armor, crystal shards & wings',
    rarity: 'epic',
    finish: 'crystal',
    bodyHex: 0xf0f9ff,
    accentHex: 0x7dd3fc,
    eyeHex: 0x2563eb,
    haloHex: 0x38bdf8,
    swatch: 'from-sky-300 to-blue-600',
    earStyle: 'wing',
    archetypeLabel: 'Valkyrie',
  },
];

// 100 Additional Curated Skins (10 Distinct Themes × 10 Distinct Combinations = 100 Skins)
const SKIN_THEMES: ReadonlyArray<{
  prefix: string;
  body: number;
  accent: number;
  eye: number;
  halo: number;
  swatch: string;
  finish: MorkFinishType;
  rarity: MorkBuddyRarity;
}> = [
  { prefix: 'Hyper', body: 0x090d16, accent: 0x06b6d4, eye: 0x22d3ee, halo: 0x3b82f6, swatch: 'from-cyan-500 to-blue-700', finish: 'neon', rarity: 'legendary' },
  { prefix: 'Crimson', body: 0x1c0f13, accent: 0xef4444, eye: 0xfca5a5, halo: 0xf97316, swatch: 'from-red-600 to-rose-700', finish: 'metallic', rarity: 'epic' },
  { prefix: 'Solaris', body: 0xfffbeb, accent: 0xf59e0b, eye: 0xea580c, halo: 0xfde047, swatch: 'from-amber-400 to-orange-500', finish: 'gloss', rarity: 'rare' },
  { prefix: 'Emerald', body: 0x052e16, accent: 0x22c55e, eye: 0xa3e635, halo: 0x10b981, swatch: 'from-emerald-500 to-green-700', finish: 'crystal', rarity: 'epic' },
  { prefix: 'Omega', body: 0x18181b, accent: 0xfacc15, eye: 0xfef08a, halo: 0xd97706, swatch: 'from-yellow-400 to-amber-600', finish: 'metallic', rarity: 'legendary' },
  { prefix: 'Glacier', body: 0xe0f2fe, accent: 0x38bdf8, eye: 0x0284c7, halo: 0x7dd3fc, swatch: 'from-sky-300 to-cyan-500', finish: 'crystal', rarity: 'rare' },
  { prefix: 'Abyss', body: 0x131126, accent: 0xa855f7, eye: 0xe879f9, halo: 0x6366f1, swatch: 'from-purple-600 to-indigo-800', finish: 'neon', rarity: 'legendary' },
  { prefix: 'Sakura', body: 0xfff1f2, accent: 0xf472b6, eye: 0xe11d48, halo: 0xfbcfe8, swatch: 'from-pink-400 to-rose-500', finish: 'gloss', rarity: 'common' },
  { prefix: 'Stealth', body: 0x1e293b, accent: 0x94a3b8, eye: 0x38bdf8, halo: 0x475569, swatch: 'from-slate-600 to-slate-800', finish: 'matte', rarity: 'common' },
  { prefix: 'Plasma', body: 0x1f122b, accent: 0xe879f9, eye: 0x22d3ee, halo: 0xf43f5e, swatch: 'from-fuchsia-500 to-pink-600', finish: 'neon', rarity: 'epic' },
];

const SKIN_ARCHETYPES: ReadonlyArray<{
  suffix: string;
  earStyle: MorkEarStyle;
  emoji: string;
  tagline: string;
  basePrice: number;
}> = [
  { suffix: 'Neko', earStyle: 'cat', emoji: '😺', tagline: 'Cyber cat w/ bell & tail', basePrice: 80 },
  { suffix: 'Mecha', earStyle: 'mecha', emoji: '🤖', tagline: 'Armored bot w/ jetpack', basePrice: 210 },
  { suffix: 'Drake', earStyle: 'dragon', emoji: '🐉', tagline: 'Winged dragon w/ horns', basePrice: 320 },
  { suffix: 'Astral', earStyle: 'orbit', emoji: '🪐', tagline: 'Phantom cloak w/ rings', basePrice: 340 },
  { suffix: 'Shinobi', earStyle: 'ninja', emoji: '🥷', tagline: 'Slit visor & shuriken', basePrice: 230 },
  { suffix: 'Kitsune', earStyle: 'fox', emoji: '🦊', tagline: '3 glowing shrine tails', basePrice: 190 },
  { suffix: 'Seraph', earStyle: 'angel', emoji: '🪽', tagline: 'Double halo & wings', basePrice: 360 },
  { suffix: 'Monarch', earStyle: 'crown', emoji: '👑', tagline: 'Jeweled crown & orb', basePrice: 290 },
  { suffix: 'Panda', earStyle: 'panda', emoji: '🐼', tagline: 'Round ears & bamboo', basePrice: 110 },
  { suffix: 'Valkyrie', earStyle: 'wing', emoji: '❄️', tagline: 'Prism shards & wings', basePrice: 260 },
];

const EXTRA_100_BUDDIES: MorkBuddyDef[] = Array.from({ length: 100 }, (_, i) => {
  const theme = SKIN_THEMES[i % SKIN_THEMES.length];
  const arch = SKIN_ARCHETYPES[Math.floor(i / SKIN_THEMES.length) % SKIN_ARCHETYPES.length];
  const id = `s${String(i + 1).padStart(3, '0')}`;
  const price = Math.round((arch.basePrice + (i % 5) * 20) / 10) * 10;
  return {
    id,
    name: `${theme.prefix} ${arch.suffix}`,
    minLevel: 1,
    price,
    emoji: arch.emoji,
    tagline: `${theme.finish.toUpperCase()} · ${arch.tagline}`,
    rarity: theme.rarity,
    finish: theme.finish,
    bodyHex: theme.body,
    accentHex: theme.accent,
    eyeHex: theme.eye,
    haloHex: theme.halo,
    swatch: theme.swatch,
    earStyle: arch.earStyle,
    archetypeLabel: MORK_ARCHETYPE_LABELS[arch.earStyle].label,
  };
});

// 12 core + 100 themed = 112 total distinct 3D AI skins
export const MORK_BUDDIES: MorkBuddyDef[] = [...CORE_BUDDIES, ...EXTRA_100_BUDDIES];

const BUDDY_BY_ID = new Map<string, MorkBuddyDef>(MORK_BUDDIES.map((b) => [b.id, b]));

export function getMorkBuddy(id: string): MorkBuddyDef {
  const clean = (id || '').replace(/^mork-/, '');
  return BUDDY_BY_ID.get(clean) ?? CORE_BUDDIES[0];
}

export function isValidMorkId(id: string): boolean {
  const clean = (id || '').replace(/^mork-/, '');
  return BUDDY_BY_ID.has(clean);
}
