// XP Rank progression + 115+ Coin Shop items (Frames, Badges, Power-Ups, Banners, Sound Packs)
// XP = earned from studying/missions -> raises Level & unlocks Prestige Ranks (free)
// Coins = spent in the Shop on real cosmetics, banners, sound packs & study power-ups

import { computeLevelFromXp, getXpRequiredForLevel } from './types';
import { ENTRY_ANIMATIONS } from './entryAnimations';
import { isValidMorkId, MORK_BUDDIES } from './morkCatalog';

export const OWNER_ADMIN_EMAIL = 'madssofficial69@gmail.com';
export const DEVELOPER_EMAIL = OWNER_ADMIN_EMAIL;
export const DEVELOPER_EMAILS = [OWNER_ADMIN_EMAIL] as const;

export function isDeveloperEmail(email?: string | null): boolean {
  if (typeof email !== 'string') return false;
  return email.trim().toLowerCase() === OWNER_ADMIN_EMAIL;
}

/** True only when the account carries the verified developer flag (`isDeveloper: true`) or verified developer badge. */
export function isDeveloperUser(
  user?: { isDeveloper?: boolean | null; equippedBadge?: string | null } | null
): boolean {
  return Boolean(user?.isDeveloper === true || user?.equippedBadge === 'developer');
}

/** Owner Super Admin email — holds Ban User, Ban Email/Gmail, Make Admin, & Report Notifications. */
export function isSuperAdminEmail(email?: string | null): boolean {
  if (typeof email !== 'string') return false;
  return email.trim().toLowerCase() === OWNER_ADMIN_EMAIL;
}

/** Emails with Unlimited Coins & Leaderboard Jumping from anywhere to everywhere. */
export const PERK_UNLIMITED_COIN_EMAILS = [
  'madssofficial69@gmail.com',
  'deepsaiofficial@gmail.com',
  'samplay356@gmail.com',
] as const;

export function hasUnlimitedCoinsEmail(email?: string | null): boolean {
  if (typeof email !== 'string') return false;
  const normalized = email.trim().toLowerCase();
  return (PERK_UNLIMITED_COIN_EMAILS as readonly string[]).includes(normalized);
}

export function canJumpLeaderboardEmail(email?: string | null): boolean {
  return hasUnlimitedCoinsEmail(email);
}

export function isAdminEmail(email?: string | null): boolean {
  return isSuperAdminEmail(email);
}

/** True only when account email is the Owner Super Admin or explicitly granted `isAdmin: true` by Owner. */
export function isAdminUser(
  user?: { isAdmin?: boolean | null; email?: string | null; displayName?: string | null } | null,
  email?: string | null
): boolean {
  return Boolean(
    user?.isAdmin === true ||
    isSuperAdminEmail(email) ||
    isSuperAdminEmail(user?.email)
  );
}

/** True when user has unlimited coins (Owner, granted Admin, deepsaiofficial@gmail.com, or samplay356@gmail.com). */
export function hasUnlimitedCoinsUser(
  user?: { isAdmin?: boolean | null; email?: string | null; displayName?: string | null } | null,
  email?: string | null
): boolean {
  return Boolean(
    isAdminUser(user, email) ||
    hasUnlimitedCoinsEmail(email) ||
    hasUnlimitedCoinsEmail(user?.email)
  );
}

/** True when user can jump to any rank on the leaderboard. */
export function canJumpLeaderboardUser(
  user?: { isAdmin?: boolean | null; email?: string | null; displayName?: string | null } | null,
  email?: string | null
): boolean {
  return Boolean(
    hasUnlimitedCoinsUser(user, email) ||
    canJumpLeaderboardEmail(email) ||
    canJumpLeaderboardEmail(user?.email)
  );
}

/** Format coin balances cleanly (shows ∞ Unlimited for perk/admin accounts). */
export function formatCoins(coins?: number | null, unlimited = false): string {
  if (unlimited) return '∞ Unlimited';
  const safe = Math.max(0, Math.round(Number(coins) || 0));
  return safe.toLocaleString();
}

/** Verified teachers and admins can moderate class posts, chats, announcements, homework, and reports. */
export function canModerate(
  user?: { role?: string | null; isAdmin?: boolean | null; email?: string | null } | null,
  email?: string | null
): boolean {
  return Boolean(user?.role === 'teacher' || isAdminUser(user, email));
}

export const TOTAL_LEVELS = 100;

export interface XpRank {
  minLevel: number;
  title: string;
  badge: string;
  accent: string;
}

export interface LevelMilestone {
  level: number;
  xpRequired: number;
  rankTitle: string;
  badge: string;
  accent: string;
}

export const XP_RANKS: XpRank[] = [
  { minLevel: 1, title: 'Freshman Spark', badge: '🌱', accent: 'text-emerald-600 dark:text-emerald-400' },
  { minLevel: 5, title: 'Curious Learner', badge: '📘', accent: 'text-sky-600 dark:text-sky-400' },
  { minLevel: 10, title: 'Focus Builder', badge: '⚡', accent: 'text-indigo-600 dark:text-indigo-400' },
  { minLevel: 15, title: 'Quiz Strategist', badge: '🧠', accent: 'text-violet-600 dark:text-violet-400' },
  { minLevel: 20, title: 'Honor Scholar', badge: '🏅', accent: 'text-amber-600 dark:text-amber-400' },
  { minLevel: 25, title: 'Campus Mentor', badge: '🌟', accent: 'text-teal-600 dark:text-teal-400' },
  { minLevel: 30, title: 'Silver Prodigy', badge: '🥈', accent: 'text-slate-600 dark:text-slate-300' },
  { minLevel: 35, title: 'Idea Architect', badge: '🧩', accent: 'text-cyan-600 dark:text-cyan-400' },
  { minLevel: 40, title: 'Logic Master', badge: '♟️', accent: 'text-blue-600 dark:text-blue-400' },
  { minLevel: 45, title: 'Gold Tactician', badge: '🥇', accent: 'text-amber-500 dark:text-amber-300' },
  { minLevel: 50, title: 'Half-Century Ace', badge: '🎯', accent: 'text-rose-600 dark:text-rose-400' },
  { minLevel: 55, title: 'Quantum Thinker', badge: '🔬', accent: 'text-indigo-500 dark:text-indigo-300' },
  { minLevel: 60, title: 'Diamond Scholar', badge: '💎', accent: 'text-sky-500 dark:text-sky-300' },
  { minLevel: 65, title: 'Nova Trailblazer', badge: '☄️', accent: 'text-orange-600 dark:text-orange-400' },
  { minLevel: 70, title: 'Grandmaster Mind', badge: '👑', accent: 'text-yellow-600 dark:text-yellow-300' },
  { minLevel: 75, title: 'Apex Sage', badge: '🦉', accent: 'text-emerald-700 dark:text-emerald-300' },
  { minLevel: 80, title: 'Cosmic Innovator', badge: '🌌', accent: 'text-purple-600 dark:text-purple-400' },
  { minLevel: 85, title: 'Mythic Visionary', badge: '🔮', accent: 'text-fuchsia-600 dark:text-fuchsia-400' },
  { minLevel: 90, title: 'MADSS Titan', badge: '🏆', accent: 'text-rose-500 dark:text-rose-300' },
  { minLevel: 100, title: 'Centurion Legend', badge: '🚀', accent: 'text-amber-500 dark:text-amber-300' },
];

export function getXpRank(level: number): XpRank {
  const clamped = Math.min(TOTAL_LEVELS, Math.max(1, Math.floor(level || 1)));
  let current = XP_RANKS[0];
  for (const r of XP_RANKS) {
    if (clamped >= r.minLevel) current = r;
  }
  return current;
}

export function getNextXpRank(level: number): XpRank | null {
  const clamped = Math.min(TOTAL_LEVELS, Math.max(1, Math.floor(level || 1)));
  for (const r of XP_RANKS) {
    if (clamped < r.minLevel) return r;
  }
  return null;
}

export const ALL_LEVELS: LevelMilestone[] = Array.from({ length: TOTAL_LEVELS }, (_, idx) => {
  const lvl = idx + 1;
  const rank = getXpRank(lvl);
  return {
    level: lvl,
    xpRequired: getXpRequiredForLevel(lvl),
    rankTitle: rank.title,
    badge: rank.badge,
    accent: rank.accent,
  };
});

export function getRankForXp(xp: number): {
  current: { title: string; emoji: string; minXp: number };
  next: { title: string; emoji: string; minXp: number } | null;
} {
  const level = computeLevelFromXp(xp ?? 0);
  const cur = getXpRank(level);
  const nxt = getNextXpRank(level);
  return {
    current: { title: cur.title, emoji: cur.badge, minXp: getXpRequiredForLevel(cur.minLevel) },
    next: nxt ? { title: nxt.title, emoji: nxt.badge, minXp: getXpRequiredForLevel(nxt.minLevel) } : null,
  };
}

export type ShopCategory = 'frame' | 'badge' | 'powerup' | 'banner' | 'soundpack' | 'entry' | 'mork';
export type ShopRarity = 'common' | 'rare' | 'epic' | 'legendary';

export interface ShopItem {
  id: string;
  name: string;
  description: string;
  category: ShopCategory;
  rarity: ShopRarity;
  price: number;
  emoji: string;
  previewClass: string;
  consumable?: boolean;
  exclusive?: boolean;
  effect?: {
    kind: 'hints' | 'xp-boost' | 'streak-freeze' | 'xp-elixir' | 'bundle';
    amount: number;
    label: string;
  };
}

export const DEVELOPER_BADGE: ShopItem = {
  id: 'developer',
  name: 'Developer',
  description: 'Exclusive verified creator badge awarded to the official MADSSAPP development team.',
  category: 'badge',
  rarity: 'legendary',
  price: 0,
  emoji: '🛠️',
  exclusive: true,
  previewClass: 'from-amber-400 via-indigo-500 to-cyan-400',
};

// 35 Distinct Avatar Frames (keeping original 5 IDs first)
const FRAME_ITEMS: ShopItem[] = [
  { id: 'aurora', name: 'Aurora Ring', description: 'Glowing indigo-to-cyan avatar border.', category: 'frame', rarity: 'rare', price: 45, emoji: '🌈', previewClass: 'ring-2 ring-indigo-500 ring-offset-2 ring-offset-white dark:ring-offset-slate-900 shadow-[0_0_12px_rgba(99,102,241,0.5)]' },
  { id: 'gold-crown', name: 'Golden Halo', description: 'Shimmering golden frame for top savers.', category: 'frame', rarity: 'epic', price: 90, emoji: '✨', previewClass: 'ring-2 ring-amber-400 ring-offset-2 ring-offset-white dark:ring-offset-slate-900 shadow-[0_0_14px_rgba(251,191,36,0.65)]' },
  { id: 'emerald-halo', name: 'Emerald Glow', description: 'Fresh calm green ring around your photo.', category: 'frame', rarity: 'common', price: 60, emoji: '💚', previewClass: 'ring-2 ring-emerald-500 ring-offset-2 ring-offset-white dark:ring-offset-slate-900 shadow-[0_0_12px_rgba(16,185,129,0.5)]' },
  { id: 'cyber-pulse', name: 'Cyber Pulse', description: 'Electric violet-rose border vibe.', category: 'frame', rarity: 'epic', price: 110, emoji: '⚡', previewClass: 'ring-2 ring-fuchsia-500 ring-offset-2 ring-offset-white dark:ring-offset-slate-900 shadow-[0_0_14px_rgba(217,70,239,0.6)]' },
  { id: 'royal-fire', name: 'Solar Flare', description: 'Bold sunset orange & crimson prestige ring.', category: 'frame', rarity: 'legendary', price: 140, emoji: '🔥', previewClass: 'ring-2 ring-orange-500 ring-offset-2 ring-offset-white dark:ring-offset-slate-900 shadow-[0_0_16px_rgba(249,115,22,0.7)]' },
  { id: 'frame-sky-breeze', name: 'Sky Breeze', description: 'Light airy cerulean glow ring.', category: 'frame', rarity: 'common', price: 25, emoji: '☁️', previewClass: 'ring-2 ring-sky-400 ring-offset-2 ring-offset-white dark:ring-offset-slate-900 shadow-[0_0_10px_rgba(56,189,248,0.45)]' },
  { id: 'frame-mint-frost', name: 'Mint Frost', description: 'Crisp mint-ice avatar halo.', category: 'frame', rarity: 'common', price: 25, emoji: '🍃', previewClass: 'ring-2 ring-teal-400 ring-offset-2 ring-offset-white dark:ring-offset-slate-900 shadow-[0_0_10px_rgba(45,212,191,0.45)]' },
  { id: 'frame-peach-blush', name: 'Peach Blush', description: 'Warm pastel coral framing.', category: 'frame', rarity: 'common', price: 30, emoji: '🍑', previewClass: 'ring-2 ring-rose-300 ring-offset-2 ring-offset-white dark:ring-offset-slate-900 shadow-[0_0_10px_rgba(253,164,175,0.5)]' },
  { id: 'frame-slate-chrome', name: 'Slate Chrome', description: 'Minimal brushed titanium outline.', category: 'frame', rarity: 'common', price: 30, emoji: '🩶', previewClass: 'ring-2 ring-slate-400 ring-offset-2 ring-offset-white dark:ring-offset-slate-900' },
  { id: 'frame-lemon-pop', name: 'Lemon Pop', description: 'Bright sunny citrus border.', category: 'frame', rarity: 'common', price: 35, emoji: '🍋', previewClass: 'ring-2 ring-yellow-400 ring-offset-2 ring-offset-white dark:ring-offset-slate-900 shadow-[0_0_10px_rgba(250,204,21,0.5)]' },
  { id: 'frame-lavender-mist', name: 'Lavender Mist', description: 'Soft dreamy purple halo.', category: 'frame', rarity: 'common', price: 35, emoji: '🪻', previewClass: 'ring-2 ring-purple-400 ring-offset-2 ring-offset-white dark:ring-offset-slate-900 shadow-[0_0_11px_rgba(192,132,252,0.5)]' },
  { id: 'frame-ocean-deep', name: 'Ocean Deep', description: 'Rich deep-sea cobalt ring.', category: 'frame', rarity: 'rare', price: 50, emoji: '🌊', previewClass: 'ring-2 ring-blue-600 ring-offset-2 ring-offset-white dark:ring-offset-slate-900 shadow-[0_0_12px_rgba(37,99,235,0.55)]' },
  { id: 'frame-ruby-spark', name: 'Ruby Spark', description: 'Sharp jewel-red brilliance.', category: 'frame', rarity: 'rare', price: 55, emoji: '💎', previewClass: 'ring-2 ring-red-500 ring-offset-2 ring-offset-white dark:ring-offset-slate-900 shadow-[0_0_13px_rgba(239,68,68,0.55)]' },
  { id: 'frame-neon-lime', name: 'Neon Lime', description: 'High-energy gamer lime outline.', category: 'frame', rarity: 'rare', price: 55, emoji: '💚', previewClass: 'ring-2 ring-lime-400 ring-offset-2 ring-offset-white dark:ring-offset-slate-900 shadow-[0_0_14px_rgba(163,230,53,0.65)]' },
  { id: 'frame-cherry-blossom', name: 'Cherry Blossom', description: 'Spring sakura pink glow.', category: 'frame', rarity: 'rare', price: 60, emoji: '🌸', previewClass: 'ring-2 ring-pink-400 ring-offset-2 ring-offset-white dark:ring-offset-slate-900 shadow-[0_0_13px_rgba(244,114,182,0.55)]' },
  { id: 'frame-arctic-ice', name: 'Arctic Ice', description: 'Glowing frosted glacier ring.', category: 'frame', rarity: 'rare', price: 65, emoji: '🧊', previewClass: 'ring-2 ring-cyan-300 ring-offset-2 ring-offset-white dark:ring-offset-slate-900 shadow-[0_0_14px_rgba(103,232,249,0.7)]' },
  { id: 'frame-forest-jade', name: 'Forest Jade', description: 'Deep ancient woodland green.', category: 'frame', rarity: 'rare', price: 65, emoji: '🌲', previewClass: 'ring-2 ring-emerald-700 ring-offset-2 ring-offset-white dark:ring-offset-slate-900 shadow-[0_0_12px_rgba(4,120,87,0.55)]' },
  { id: 'frame-amber-honey', name: 'Amber Honey', description: 'Sweet warm golden-orange ring.', category: 'frame', rarity: 'rare', price: 70, emoji: '🍯', previewClass: 'ring-2 ring-amber-500 ring-offset-2 ring-offset-white dark:ring-offset-slate-900 shadow-[0_0_13px_rgba(245,158,11,0.55)]' },
  { id: 'frame-royal-indigo', name: 'Royal Indigo', description: 'Deep midnight-indigo aura.', category: 'frame', rarity: 'rare', price: 70, emoji: '👑', previewClass: 'ring-2 ring-indigo-700 ring-offset-2 ring-offset-white dark:ring-offset-slate-900 shadow-[0_0_14px_rgba(67,56,202,0.6)]' },
  { id: 'frame-cotton-candy', name: 'Cotton Candy', description: 'Playful pink-cyan pastel pop.', category: 'frame', rarity: 'rare', price: 75, emoji: '🍭', previewClass: 'ring-[3px] ring-pink-300 ring-offset-2 ring-offset-cyan-100 dark:ring-offset-cyan-950 shadow-[0_0_14px_rgba(244,114,182,0.6)]' },
  { id: 'frame-plasma-cyan', name: 'Plasma Cyan', description: 'Laser-bright electric cyan edge.', category: 'frame', rarity: 'epic', price: 95, emoji: '🔬', previewClass: 'ring-[3px] ring-cyan-400 ring-offset-2 ring-offset-slate-900 shadow-[0_0_16px_rgba(34,211,238,0.8)]' },
  { id: 'frame-amethyst-royal', name: 'Amethyst Glow', description: 'Vibrant violet crystal ring.', category: 'frame', rarity: 'epic', price: 100, emoji: '🔮', previewClass: 'ring-[3px] ring-violet-500 ring-offset-2 ring-offset-white dark:ring-offset-slate-900 shadow-[0_0_16px_rgba(139,92,246,0.75)]' },
  { id: 'frame-sunset-gold', name: 'Sunset Gold', description: 'Warm coral-gold evening rim.', category: 'frame', rarity: 'epic', price: 105, emoji: '🌅', previewClass: 'ring-[3px] ring-orange-400 ring-offset-2 ring-offset-amber-100 dark:ring-offset-rose-950 shadow-[0_0_16px_rgba(251,146,60,0.7)]' },
  { id: 'frame-toxic-neon', name: 'Bio Volt', description: 'Super-charged green lab glow.', category: 'frame', rarity: 'epic', price: 115, emoji: '🧪', previewClass: 'ring-[3px] ring-emerald-400 ring-offset-2 ring-offset-slate-900 shadow-[0_0_18px_rgba(52,211,153,0.8)]' },
  { id: 'frame-obsidian-edge', name: 'Obsidian Edge', description: 'Sleek stealth-dark ring.', category: 'frame', rarity: 'epic', price: 120, emoji: '🖤', previewClass: 'ring-[3px] ring-slate-800 dark:ring-slate-200 ring-offset-2 ring-offset-indigo-200 dark:ring-offset-indigo-950 shadow-[0_0_14px_rgba(30,41,59,0.7)]' },
  { id: 'frame-crimson-nova', name: 'Crimson Nova', description: 'Blazing scarlet star border.', category: 'frame', rarity: 'epic', price: 125, emoji: '☄️', previewClass: 'ring-[3px] ring-rose-600 ring-offset-2 ring-offset-white dark:ring-offset-slate-900 shadow-[0_0_18px_rgba(225,29,72,0.75)]' },
  { id: 'frame-synthwave', name: 'Synthwave 84', description: 'Retro magenta & neon night glow.', category: 'frame', rarity: 'epic', price: 130, emoji: '🕹️', previewClass: 'ring-[3px] ring-fuchsia-400 ring-offset-2 ring-offset-indigo-900 shadow-[0_0_18px_rgba(232,121,249,0.85)]' },
  { id: 'frame-copper-forge', name: 'Copper Forge', description: 'Warm metallic bronze sheen.', category: 'frame', rarity: 'rare', price: 80, emoji: '🛡️', previewClass: 'ring-[3px] ring-amber-700 ring-offset-2 ring-offset-amber-50 dark:ring-offset-slate-900 shadow-[0_0_12px_rgba(180,83,9,0.55)]' },
  { id: 'frame-starlight', name: 'Starlight Prism', description: 'Radiant sky-indigo star glow.', category: 'frame', rarity: 'legendary', price: 165, emoji: '🌠', previewClass: 'ring-[3px] ring-sky-300 ring-offset-2 ring-offset-indigo-600 shadow-[0_0_20px_rgba(125,211,252,0.9)]' },
  { id: 'frame-dragon-gold', name: 'Dragon Gold', description: 'Legendary burnished gold aura.', category: 'frame', rarity: 'legendary', price: 190, emoji: '🐉', previewClass: 'ring-[3px] ring-yellow-300 ring-offset-2 ring-offset-red-600 shadow-[0_0_20px_rgba(253,224,71,0.9)]' },
  { id: 'frame-galaxy-core', name: 'Galaxy Core', description: 'Deep cosmic violet-cyan vortex.', category: 'frame', rarity: 'legendary', price: 210, emoji: '🌌', previewClass: 'ring-[3px] ring-purple-400 ring-offset-2 ring-offset-blue-900 shadow-[0_0_22px_rgba(192,132,252,0.9)]' },
  { id: 'frame-phoenix', name: 'Phoenix Wing', description: 'Blazing amber-rose rebirth ring.', category: 'frame', rarity: 'legendary', price: 230, emoji: '🦅', previewClass: 'ring-[3px] ring-orange-400 ring-offset-2 ring-offset-rose-700 shadow-[0_0_22px_rgba(251,146,60,0.95)]' },
  { id: 'frame-infinity', name: 'Infinity Diamond', description: 'Crisp crystal diamond prestige rim.', category: 'frame', rarity: 'legendary', price: 260, emoji: '💠', previewClass: 'ring-[3px] ring-cyan-200 ring-offset-2 ring-offset-indigo-800 shadow-[0_0_24px_rgba(165,243,252,0.95)]' },
  { id: 'frame-supernova', name: 'Supernova Crown', description: 'Bursting neon gold-pink energy.', category: 'frame', rarity: 'legendary', price: 300, emoji: '💫', previewClass: 'ring-[3px] ring-amber-300 ring-offset-2 ring-offset-fuchsia-600 shadow-[0_0_24px_rgba(252,211,77,0.95)]' },
  { id: 'frame-madss-titan', name: 'MADSS Titan', description: 'Ultimate collector rainbow halo.', category: 'frame', rarity: 'legendary', price: 380, emoji: '🏆', previewClass: 'ring-[4px] ring-teal-300 ring-offset-2 ring-offset-indigo-700 shadow-[0_0_26px_rgba(94,234,212,0.95)]' },
];

// 40 Distinct Profile Badges (keeping original 5 IDs first) + Developer exclusive badge
const BADGE_ITEMS: ShopItem[] = [
  { id: 'quiz-whiz', name: 'Quiz Whiz', description: 'Display the 🧠 Quiz Whiz badge beside your name.', category: 'badge', rarity: 'common', price: 35, emoji: '🧠', previewClass: 'from-violet-600 to-indigo-600' },
  { id: 'rocket-brain', name: 'Rocket Mind', description: 'Flash the 🚀 Rocket Mind title in chat & feed.', category: 'badge', rarity: 'rare', price: 50, emoji: '🚀', previewClass: 'from-sky-500 to-blue-600' },
  { id: 'kind-heart', name: 'Kind Helper', description: 'Show the 💖 Kind Helper community badge.', category: 'badge', rarity: 'common', price: 40, emoji: '💖', previewClass: 'from-rose-500 to-pink-500' },
  { id: 'night-owl', name: 'Study Owl', description: 'Wear the 🦉 Study Owl crest on your profile.', category: 'badge', rarity: 'rare', price: 65, emoji: '🦉', previewClass: 'from-indigo-700 to-slate-700' },
  { id: 'code-ninja', name: 'Code Ninja', description: 'Unlock the 💻 Code Ninja creator badge.', category: 'badge', rarity: 'epic', price: 100, emoji: '💻', previewClass: 'from-teal-500 to-emerald-600' },
  { id: 'badge-bookworm', name: 'Bookworm', description: 'Loves chapters, notes & stories.', category: 'badge', rarity: 'common', price: 20, emoji: '📚', previewClass: 'from-amber-500 to-orange-500' },
  { id: 'badge-early-bird', name: 'Early Bird', description: 'First to class and sharp at dawn.', category: 'badge', rarity: 'common', price: 25, emoji: '🐦', previewClass: 'from-sky-400 to-cyan-500' },
  { id: 'badge-sunshine', name: 'Sunshine', description: 'Always bringing bright positive vibes.', category: 'badge', rarity: 'common', price: 25, emoji: '☀️', previewClass: 'from-yellow-400 to-amber-500' },
  { id: 'badge-math-pro', name: 'Math Wizard', description: 'Solves equations like magic.', category: 'badge', rarity: 'common', price: 30, emoji: '➕', previewClass: 'from-blue-600 to-indigo-600' },
  { id: 'badge-artist', name: 'Sketch Star', description: 'Creative soul of the studio.', category: 'badge', rarity: 'common', price: 30, emoji: '🎨', previewClass: 'from-pink-500 to-fuchsia-500' },
  { id: 'badge-music-lover', name: 'Beat Maker', description: 'Studies best with rhythm and lo-fi.', category: 'badge', rarity: 'common', price: 30, emoji: '🎧', previewClass: 'from-purple-500 to-indigo-500' },
  { id: 'badge-green-thumb', name: 'Eco Hero', description: 'Protects nature & green habits.', category: 'badge', rarity: 'common', price: 35, emoji: '🌿', previewClass: 'from-emerald-500 to-lime-500' },
  { id: 'badge-coffee-break', name: 'Chill Vibes', description: 'Cool, calm, and collected.', category: 'badge', rarity: 'common', price: 35, emoji: '🧋', previewClass: 'from-amber-600 to-stone-600' },
  { id: 'badge-pizza-fan', name: 'Pizza Crew', description: 'Fueling group study nights.', category: 'badge', rarity: 'common', price: 35, emoji: '🍕', previewClass: 'from-orange-500 to-red-500' },
  { id: 'badge-cat-friend', name: 'Purr Genius', description: 'Curious, agile, and clever.', category: 'badge', rarity: 'common', price: 40, emoji: '🐱', previewClass: 'from-rose-400 to-orange-400' },
  { id: 'badge-gamer', name: 'Game Champ', description: 'Top scorer in EduGames Hub.', category: 'badge', rarity: 'rare', price: 50, emoji: '🎮', previewClass: 'from-violet-600 to-fuchsia-600' },
  { id: 'badge-chemist', name: 'Lab Star', description: 'Master of reactions & elements.', category: 'badge', rarity: 'rare', price: 55, emoji: '🧪', previewClass: 'from-teal-500 to-cyan-600' },
  { id: 'badge-astronaut', name: 'Star Walker', description: 'Dreaming beyond our galaxy.', category: 'badge', rarity: 'rare', price: 60, emoji: '🧑‍🚀', previewClass: 'from-indigo-800 to-blue-600' },
  { id: 'badge-historian', name: 'Time Keeper', description: 'Knows every ancient empire.', category: 'badge', rarity: 'rare', price: 55, emoji: '🏛️', previewClass: 'from-amber-700 to-yellow-600' },
  { id: 'badge-geo-explorer', name: 'Globe Trotter', description: 'Knows every map & capital.', category: 'badge', rarity: 'rare', price: 55, emoji: '🌍', previewClass: 'from-cyan-600 to-emerald-600' },
  { id: 'badge-bio-scout', name: 'Bio Scout', description: 'Cells, DNA, and life science pro.', category: 'badge', rarity: 'rare', price: 60, emoji: '🧬', previewClass: 'from-emerald-600 to-teal-600' },
  { id: 'badge-econ-mind', name: 'Coin Boss', description: 'Smart saver & wallet planner.', category: 'badge', rarity: 'rare', price: 65, emoji: '📈', previewClass: 'from-green-600 to-emerald-700' },
  { id: 'badge-writer', name: 'Word Smith', description: 'Crafts memorable essays & poems.', category: 'badge', rarity: 'rare', price: 60, emoji: '✍️', previewClass: 'from-slate-600 to-indigo-600' },
  { id: 'badge-athlete', name: 'Track Star', description: 'Strong body, sharper mind.', category: 'badge', rarity: 'rare', price: 60, emoji: '🏃', previewClass: 'from-orange-500 to-amber-500' },
  { id: 'badge-soccer', name: 'Goal Getter', description: 'Team player on & off the pitch.', category: 'badge', rarity: 'rare', price: 55, emoji: '⚽', previewClass: 'from-green-500 to-teal-500' },
  { id: 'badge-cricket', name: 'Six Hitter', description: 'Crushing targets every match.', category: 'badge', rarity: 'rare', price: 60, emoji: '🏏', previewClass: 'from-blue-600 to-sky-500' },
  { id: 'badge-chess', name: 'Chess Tactician', description: 'Thinks 5 moves ahead.', category: 'badge', rarity: 'epic', price: 95, emoji: '♟️', previewClass: 'from-slate-800 to-amber-600' },
  { id: 'badge-detective', name: 'Clue Hunter', description: 'Solves tough logic riddles fast.', category: 'badge', rarity: 'epic', price: 90, emoji: '🕵️', previewClass: 'from-stone-700 to-amber-700' },
  { id: 'badge-robot-maker', name: 'Bot Builder', description: 'Engineering future inventions.', category: 'badge', rarity: 'epic', price: 105, emoji: '🤖', previewClass: 'from-cyan-600 to-indigo-600' },
  { id: 'badge-fire-streak', name: 'Unstoppable', description: 'Never breaks a study streak.', category: 'badge', rarity: 'epic', price: 110, emoji: '🔥', previewClass: 'from-orange-600 to-rose-600' },
  { id: 'badge-speed-runner', name: 'Speed Thinker', description: 'Fastest fingers in the quiz.', category: 'badge', rarity: 'epic', price: 115, emoji: '⚡', previewClass: 'from-yellow-500 to-orange-500' },
  { id: 'badge-film-director', name: 'Clip Director', description: 'Creates viral study reels.', category: 'badge', rarity: 'epic', price: 120, emoji: '🎬', previewClass: 'from-fuchsia-600 to-rose-600' },
  { id: 'badge-peace-maker', name: 'Kindness Captain', description: 'Makes campus welcoming.', category: 'badge', rarity: 'epic', price: 105, emoji: '🕊️', previewClass: 'from-sky-500 to-teal-400' },
  { id: 'badge-lightning-brain', name: 'Einstein Mode', description: 'Pure curiosity and genius.', category: 'badge', rarity: 'legendary', price: 165, emoji: '💡', previewClass: 'from-amber-400 to-indigo-600' },
  { id: 'badge-crown-scholar', name: 'Royal Scholar', description: 'Prestige title of excellence.', category: 'badge', rarity: 'legendary', price: 185, emoji: '👑', previewClass: 'from-yellow-500 to-purple-600' },
  { id: 'badge-diamond-mind', name: 'Diamond Mind', description: 'Rare sparkling study elite.', category: 'badge', rarity: 'legendary', price: 215, emoji: '💎', previewClass: 'from-cyan-400 to-blue-700' },
  { id: 'badge-galaxy-legend', name: 'Cosmic Legend', description: 'Shines brightest in the school.', category: 'badge', rarity: 'legendary', price: 240, emoji: '🌌', previewClass: 'from-indigo-600 to-fuchsia-600' },
  { id: 'badge-phoenix-rise', name: 'Rising Phoenix', description: 'Turns tough exams into wins.', category: 'badge', rarity: 'legendary', price: 260, emoji: '🦅', previewClass: 'from-red-500 to-amber-500' },
  { id: 'badge-dragon-sage', name: 'Dragon Sage', description: 'Ancient wisdom meets hustle.', category: 'badge', rarity: 'legendary', price: 290, emoji: '🐉', previewClass: 'from-emerald-600 to-amber-500' },
  { id: 'badge-unicorn-vip', name: 'Mythic VIP', description: 'Ultra-rare rainbow supporter.', category: 'badge', rarity: 'legendary', price: 350, emoji: '🦄', previewClass: 'from-pink-500 via-purple-500 to-cyan-400' },
];

// 15 Functional Power-Ups & Boosters (consumable with real effects)
const POWERUP_ITEMS: ShopItem[] = [
  { id: 'quiz-hint-pack', name: '3× Quiz 50/50 Hints', description: 'Remove 2 wrong choices inside any quiz (3 uses).', category: 'powerup', rarity: 'common', price: 25, emoji: '💡', previewClass: 'from-amber-400 to-orange-500', consumable: true, effect: { kind: 'hints', amount: 3, label: '+3 Hints' } },
  { id: 'powerup-hint-single', name: 'Quick Single Hint', description: 'Instant +1 50/50 quiz hint for a tough round.', category: 'powerup', rarity: 'common', price: 10, emoji: '🔍', previewClass: 'from-sky-400 to-blue-500', consumable: true, effect: { kind: 'hints', amount: 1, label: '+1 Hint' } },
  { id: 'powerup-hint-mega', name: '10× Quiz Hint Mega Pack', description: 'Stock up with 10 50/50 quiz hints at a discount.', category: 'powerup', rarity: 'rare', price: 70, emoji: '🎯', previewClass: 'from-indigo-500 to-cyan-500', consumable: true, effect: { kind: 'hints', amount: 10, label: '+10 Hints' } },
  { id: 'powerup-hint-ultra', name: '25× Exam Hint Vault', description: 'Ultimate exam prep stash of 25 quiz hints.', category: 'powerup', rarity: 'epic', price: 150, emoji: '🧰', previewClass: 'from-violet-600 to-indigo-700', consumable: true, effect: { kind: 'hints', amount: 25, label: '+25 Hints' } },
  { id: 'xp-boost-1h', name: '2× XP Boost (1h)', description: 'Double all XP earned from quizzes & games for 1 hour.', category: 'powerup', rarity: 'rare', price: 40, emoji: '⚡', previewClass: 'from-indigo-500 to-violet-600', consumable: true, effect: { kind: 'xp-boost', amount: 60, label: '1h 2× XP' } },
  { id: 'powerup-xp-3h', name: '2× XP Boost (3h)', description: 'Triple-length double XP study marathon.', category: 'powerup', rarity: 'epic', price: 95, emoji: '🚀', previewClass: 'from-fuchsia-500 to-indigo-600', consumable: true, effect: { kind: 'xp-boost', amount: 180, label: '3h 2× XP' } },
  { id: 'powerup-xp-6h', name: '2× XP Weekend Pass (6h)', description: 'Six full hours of double XP progression.', category: 'powerup', rarity: 'epic', price: 160, emoji: '🔥', previewClass: 'from-orange-500 to-rose-600', consumable: true, effect: { kind: 'xp-boost', amount: 360, label: '6h 2× XP' } },
  { id: 'powerup-xp-24h', name: '2× XP Full-Day Pass', description: '24 straight hours of double XP on everything.', category: 'powerup', rarity: 'legendary', price: 280, emoji: '🌟', previewClass: 'from-amber-400 to-rose-500', consumable: true, effect: { kind: 'xp-boost', amount: 1440, label: '24h 2× XP' } },
  { id: 'powerup-freeze-1', name: 'Streak Freeze (1×)', description: 'Protect your study streak if you miss a day.', category: 'powerup', rarity: 'rare', price: 45, emoji: '🧊', previewClass: 'from-cyan-400 to-sky-600', consumable: true, effect: { kind: 'streak-freeze', amount: 1, label: '+1 Freeze' } },
  { id: 'powerup-freeze-3', name: 'Streak Shield Pack (3×)', description: 'Keep your streak safe for 3 busy days.', category: 'powerup', rarity: 'epic', price: 115, emoji: '🛡️', previewClass: 'from-blue-500 to-cyan-500', consumable: true, effect: { kind: 'streak-freeze', amount: 3, label: '+3 Freezes' } },
  { id: 'powerup-elixir-sm', name: 'XP Spark Sip (+50 XP)', description: 'Instant +50 XP boost to climb levels faster.', category: 'powerup', rarity: 'common', price: 35, emoji: '🧪', previewClass: 'from-emerald-400 to-teal-500', consumable: true, effect: { kind: 'xp-elixir', amount: 50, label: '+50 XP' } },
  { id: 'powerup-elixir-md', name: 'XP Focus Flask (+120 XP)', description: 'Instant +120 XP surge toward your next rank.', category: 'powerup', rarity: 'rare', price: 75, emoji: '⚗️', previewClass: 'from-teal-500 to-indigo-500', consumable: true, effect: { kind: 'xp-elixir', amount: 120, label: '+120 XP' } },
  { id: 'powerup-elixir-lg', name: 'XP Super Nova (+250 XP)', description: 'Massive +250 XP instant level jump elixir.', category: 'powerup', rarity: 'epic', price: 140, emoji: '💥', previewClass: 'from-violet-500 to-pink-500', consumable: true, effect: { kind: 'xp-elixir', amount: 250, label: '+250 XP' } },
  { id: 'powerup-starter-bundle', name: 'Study Starter Bundle', description: '5 Hints + 1h 2× XP + 1 Streak Freeze!', category: 'powerup', rarity: 'epic', price: 90, emoji: '🎁', previewClass: 'from-rose-500 to-amber-500', consumable: true, effect: { kind: 'bundle', amount: 1, label: 'Starter Pack' } },
  { id: 'powerup-pro-bundle', name: 'Exam Master Bundle', description: '15 Hints + 3h 2× XP + 2 Freezes + 150 XP!', category: 'powerup', rarity: 'legendary', price: 240, emoji: '👑', previewClass: 'from-amber-400 via-fuchsia-500 to-indigo-600', consumable: true, effect: { kind: 'bundle', amount: 2, label: 'Master Pack' } },
];

// 15 Unlockable Profile Banners (real profile headers in Settings/Profile)
const BANNER_SHOP_ITEMS: ShopItem[] = [
  { id: 'banner-neon-tokyo', name: 'Neon Tokyo', description: 'Electric magenta-blue skyline gradient.', category: 'banner', rarity: 'rare', price: 55, emoji: '🗼', previewClass: 'from-fuchsia-700 via-indigo-700 to-cyan-500' },
  { id: 'banner-mango-shake', name: 'Mango Shake', description: 'Bright sunny tropical gold-orange fade.', category: 'banner', rarity: 'common', price: 30, emoji: '🥭', previewClass: 'from-amber-400 via-orange-400 to-yellow-300' },
  { id: 'banner-berry-soda', name: 'Berry Soda', description: 'Sparkling strawberry-grape banner.', category: 'banner', rarity: 'common', price: 35, emoji: '🍓', previewClass: 'from-rose-500 via-pink-500 to-purple-600' },
  { id: 'banner-mint-lagoon', name: 'Mint Lagoon', description: 'Calm tropical teal-emerald lagoon.', category: 'banner', rarity: 'common', price: 35, emoji: '🏝️', previewClass: 'from-emerald-500 via-teal-400 to-cyan-400' },
  { id: 'banner-storm-cloud', name: 'Storm Cloud', description: 'Moody indigo-slate thunder header.', category: 'banner', rarity: 'rare', price: 45, emoji: '⛈️', previewClass: 'from-slate-800 via-indigo-900 to-slate-600' },
  { id: 'banner-sakura-sky', name: 'Sakura Sky', description: 'Soft pink petals over pale blue sky.', category: 'banner', rarity: 'rare', price: 55, emoji: '🌸', previewClass: 'from-pink-300 via-rose-400 to-sky-400' },
  { id: 'banner-lava-lamp', name: 'Lava Lamp', description: 'Fiery glowing crimson-amber flow.', category: 'banner', rarity: 'rare', price: 60, emoji: '🌋', previewClass: 'from-red-700 via-orange-600 to-amber-400' },
  { id: 'banner-aurora-borealis', name: 'Aurora Borealis', description: 'Arctic green-teal-violet night sky.', category: 'banner', rarity: 'epic', price: 95, emoji: '🌌', previewClass: 'from-emerald-500 via-teal-600 to-indigo-900' },
  { id: 'banner-cyber-grid', name: 'Cyber Matrix', description: 'Neon green & dark obsidian horizon.', category: 'banner', rarity: 'epic', price: 105, emoji: '💾', previewClass: 'from-slate-950 via-emerald-900 to-lime-500' },
  { id: 'banner-desert-dunes', name: 'Desert Dunes', description: 'Golden sunset sands & terracotta.', category: 'banner', rarity: 'rare', price: 50, emoji: '🏜️', previewClass: 'from-amber-600 via-orange-500 to-rose-400' },
  { id: 'banner-royal-velvet', name: 'Royal Velvet', description: 'Plush plum-burgundy luxury banner.', category: 'banner', rarity: 'epic', price: 110, emoji: '🎭', previewClass: 'from-purple-950 via-fuchsia-800 to-rose-600' },
  { id: 'banner-deep-space', name: 'Deep Nebula', description: 'Cosmic indigo, pink & starlight blue.', category: 'banner', rarity: 'epic', price: 120, emoji: '🪐', previewClass: 'from-slate-950 via-indigo-800 to-fuchsia-600' },
  { id: 'banner-golden-hour', name: 'Golden Hour', description: 'Warm sunlit peach & bright gold.', category: 'banner', rarity: 'epic', price: 100, emoji: '🌇', previewClass: 'from-amber-300 via-orange-400 to-pink-500' },
  { id: 'banner-ocean-prism', name: 'Ocean Prism', description: 'Glowing aqua, cobalt & seafoam.', category: 'banner', rarity: 'legendary', price: 165, emoji: '🐬', previewClass: 'from-blue-700 via-cyan-500 to-teal-300' },
  { id: 'banner-mythic-rainbow', name: 'Mythic Rainbow', description: 'Full-spectrum celebratory pride sky.', category: 'banner', rarity: 'legendary', price: 220, emoji: '🌈', previewClass: 'from-rose-500 via-amber-400 via-emerald-400 to-indigo-600' },
];

// 10 Sound Packs (unlockable in shop & switchable in Settings -> Sound Effects)
const SOUNDPACK_ITEMS: ShopItem[] = [
  { id: 'sound-chime', name: 'Crystal Chime Pack', description: 'Airy bell-like tones for every tap & win.', category: 'soundpack', rarity: 'common', price: 30, emoji: '🔔', previewClass: 'from-sky-400 to-indigo-500' },
  { id: 'sound-bamboo', name: 'Bamboo Zen Pack', description: 'Gentle wooden marimba-inspired clicks.', category: 'soundpack', rarity: 'common', price: 35, emoji: '🎋', previewClass: 'from-emerald-500 to-teal-600' },
  { id: 'sound-bubble', name: 'Bubble Pop Pack', description: 'Playful bouncy water-drop pop SFX.', category: 'soundpack', rarity: 'rare', price: 50, emoji: '🫧', previewClass: 'from-cyan-400 to-blue-500' },
  { id: 'sound-laser', name: 'Cosmic Laser Pack', description: 'Snappy sci-fi synth sweeps & bleeps.', category: 'soundpack', rarity: 'rare', price: 65, emoji: '🛸', previewClass: 'from-violet-600 to-cyan-500' },
  { id: 'sound-pixel', name: 'Pixel Quest Pack', description: 'Classic bouncy 16-bit adventure audio.', category: 'soundpack', rarity: 'rare', price: 70, emoji: '👾', previewClass: 'from-fuchsia-500 to-amber-500' },
  { id: 'sound-piano', name: 'Warm Piano Pack', description: 'Soft harmonic electric-piano chimes.', category: 'soundpack', rarity: 'epic', price: 95, emoji: '🎹', previewClass: 'from-slate-700 to-amber-600' },
  { id: 'sound-funk', name: 'Funky Beat Pack', description: 'Upbeat punchy bass-pop interactions.', category: 'soundpack', rarity: 'epic', price: 110, emoji: '🎸', previewClass: 'from-orange-500 to-pink-600' },
  { id: 'sound-sparkle', name: 'Magic Sparkle Pack', description: 'Glittering high harmonic fairy chimes.', category: 'soundpack', rarity: 'epic', price: 120, emoji: '✨', previewClass: 'from-pink-400 to-indigo-500' },
  { id: 'sound-cyber', name: 'Hyper Cyber Pack', description: 'Bold futuristic synth fanfare pack.', category: 'soundpack', rarity: 'legendary', price: 160, emoji: '🤖', previewClass: 'from-cyan-500 to-fuchsia-600' },
  { id: 'sound-royal', name: 'Royal Brass Pack', description: 'Majestic golden fanfare chords.', category: 'soundpack', rarity: 'legendary', price: 200, emoji: '🎺', previewClass: 'from-amber-400 to-red-600' },
];

// 50 Purchasable Profile Entry Animations
const ENTRY_SHOP_ITEMS: ShopItem[] = ENTRY_ANIMATIONS.map((e) => ({
  id: e.id,
  name: e.name,
  description: e.description,
  category: 'entry',
  rarity: e.rarity,
  price: e.price,
  emoji: e.emoji,
  previewClass: e.previewClass,
}));

// 12 Handcrafted 3D Mork AI Skins (neko is starter free; 11 unlockable with Coins)
export const MORK_SHOP_ITEMS: ShopItem[] = MORK_BUDDIES.map((b) => ({
  id: `mork-${b.id}`,
  name: b.id === 'neko' ? 'Neko-Mork (Starter)' : b.name,
  description: b.tagline,
  category: 'mork',
  rarity: b.rarity,
  price: b.price,
  emoji: b.emoji,
  previewClass: b.swatch,
}));

export const VALID_MORK_IDS = {
  has: (id: string) => isValidMorkId(id),
};

export const SHOP_ITEMS: ShopItem[] = [
  ...MORK_SHOP_ITEMS,
  ...ENTRY_SHOP_ITEMS,
  ...FRAME_ITEMS,
  ...BADGE_ITEMS,
  ...POWERUP_ITEMS,
  ...BANNER_SHOP_ITEMS,
  ...SOUNDPACK_ITEMS,
];

export const ALL_BADGE_ITEMS: ShopItem[] = [DEVELOPER_BADGE, ...BADGE_ITEMS];

export const VALID_FRAME_IDS = new Set(['none', ...FRAME_ITEMS.map((i) => i.id)]);
export const VALID_BADGE_IDS = new Set(['none', 'developer', ...BADGE_ITEMS.map((i) => i.id)]);
export const VALID_ENTRY_IDS = new Set(['none', ...ENTRY_SHOP_ITEMS.map((i) => i.id)]);
export const VALID_BANNER_SHOP_IDS = new Set(BANNER_SHOP_ITEMS.map((i) => i.id));
export const VALID_SOUNDPACK_IDS = new Set(SOUNDPACK_ITEMS.map((i) => i.id));

/** New Year 2x EXP Week lasts 7 full days starting Jan 1 (Jan 1 00:00 -> Jan 8 00:00). */
export function isNewYearDoubleXpWeek(now: Date = new Date()): boolean {
  const month = now.getMonth() + 1;
  const day = now.getDate();
  return month === 1 && day >= 1 && day <= 7;
}

export function getNewYearDoubleXpEndMs(now: Date = new Date()): number {
  const year = now.getFullYear();
  return new Date(year, 0, 8, 0, 0, 0).getTime();
}

export const RARITY_STYLES: Record<ShopRarity, { label: string; chip: string; order: number }> = {
  common: {
    label: 'Common',
    chip: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
    order: 1,
  },
  rare: {
    label: 'Rare',
    chip: 'bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-300',
    order: 2,
  },
  epic: {
    label: 'Epic',
    chip: 'bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300',
    order: 3,
  },
  legendary: {
    label: 'Legendary',
    chip: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300',
    order: 4,
  },
};

export function getFrameOption(frameId?: string): ShopItem | null {
  if (!frameId || frameId === 'none') return null;
  return FRAME_ITEMS.find((i) => i.id === frameId) ?? null;
}

export function getBadgeOption(badgeId?: string): ShopItem | null {
  if (!badgeId || badgeId === 'none') return null;
  if (badgeId === 'developer') return DEVELOPER_BADGE;
  return BADGE_ITEMS.find((i) => i.id === badgeId) ?? null;
}

export function getBannerShopOption(bannerId?: string): ShopItem | null {
  if (!bannerId) return null;
  return BANNER_SHOP_ITEMS.find((i) => i.id === bannerId) ?? null;
}
