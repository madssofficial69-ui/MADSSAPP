// Local + DM-shareable challenge engine for the 3D Arena games.
// Supports personal bests, win/loss streaks, deterministic challenge codes,
// and formatted DM challenge invites using the existing direct-message pipeline.

export type ArenaGameId =
  | 'racer'
  | 'stacker'
  | 'blaster'
  | 'tunnel'
  | 'pong3d'
  | 'maze3d'
  | 'bowling3d'
  | 'hoops3d'
  | 'runner3d'
  | 'breaker3d';

export interface ArenaGameMeta {
  id: ArenaGameId;
  shortCode: string;
  name: string;
  tagline: string;
  unit: string;
  accent: string;
  controls: string;
  goalHint: string;
}

export const ARENA_GAMES: ArenaGameMeta[] = [
  {
    id: 'racer',
    shortCode: 'CYB',
    name: 'Cyber Racer 3D',
    tagline: 'Dodge barriers, collect crystals, hit warp boosts',
    unit: 'pts',
    accent: '#06b6d4',
    controls: '← / → or A / D · Tap sides',
    goalHint: 'Survive longer as speed ramps up',
  },
  {
    id: 'stacker',
    shortCode: 'SKY',
    name: 'Sky Stacker 3D',
    tagline: 'Drop moving slabs cleanly to build a towering spire',
    unit: 'floors',
    accent: '#6366f1',
    controls: 'Space / Click / Tap to drop',
    goalHint: 'Exact drops trigger golden combo streaks',
  },
  {
    id: 'blaster',
    shortCode: 'ORB',
    name: 'Orbit Blaster 3D',
    tagline: 'Rotate your turret and blast incoming meteor waves',
    unit: 'pts',
    accent: '#f59e0b',
    controls: 'Aim & Click / Tap or Space to fire',
    goalHint: 'Chain hits quickly for 2×–5× multipliers',
  },
  {
    id: 'tunnel',
    shortCode: 'TUN',
    name: 'Neon Tunnel 3D',
    tagline: 'Orbit a 360° warp tube past spinning laser gates',
    unit: 'pts',
    accent: '#ec4899',
    controls: '← / → or A / D · Hold/Tap sides to orbit',
    goalHint: 'Grab cyan energy rings inside clear sectors',
  },
  {
    id: 'pong3d',
    shortCode: 'PNG',
    name: 'Hyper Pong 3D',
    tagline: 'Defend the holographic court against an adaptive cyber AI',
    unit: 'pts',
    accent: '#10b981',
    controls: 'Move mouse / Drag or ← / → to slide paddle',
    goalHint: 'Build fast rallies & smash angled returns',
  },
  {
    id: 'maze3d',
    shortCode: 'MAZ',
    name: 'Crystal Maze 3D',
    tagline: 'Glide across a cyber grid, grab crystals & evade sentinels',
    unit: 'pts',
    accent: '#a855f7',
    controls: 'WASD / Arrows or Tap Quadrant',
    goalHint: 'Clear every crystal to advance to faster waves',
  },
  {
    id: 'bowling3d',
    shortCode: 'BWL',
    name: 'Cosmic Bowling 3D',
    tagline: 'Line up aim sweep & bowl glowing strikes down a 3D neon lane',
    unit: 'pts',
    accent: '#ef4444',
    controls: '← / → aim · Space / Tap BOWL',
    goalHint: 'Hit the center pocket for 10-pin strikes',
  },
  {
    id: 'hoops3d',
    shortCode: 'HPS',
    name: 'Cyber Hoops 3D',
    tagline: 'Time your shot arc & sink clean 3D swishes before rounds end',
    unit: 'pts',
    accent: '#f97316',
    controls: 'Space / Click / Tap SHOOT',
    goalHint: 'Release when aim arc glows emerald green',
  },
  {
    id: 'runner3d',
    shortCode: 'HOP',
    name: 'Solar Hop 3D',
    tagline: 'Leap across rising 3D energy platforms before they drift past',
    unit: 'pts',
    accent: '#eab308',
    controls: '← / → move · Space / Tap to jump',
    goalHint: 'Land center-on-pad for streak bonus points',
  },
  {
    id: 'breaker3d',
    shortCode: 'BRK',
    name: 'Prism Breaker 3D',
    tagline: 'Bounce an energy sphere to shatter floating 3D prism walls',
    unit: 'pts',
    accent: '#14b8a6',
    controls: 'Move / Drag / ← → paddle',
    goalHint: 'Chain brick hits to clear the prism matrix',
  },
];

export interface ArenaChallenge {
  id: string;
  code: string;
  gameId: ArenaGameId;
  variantId?: string;
  challengerUid: string;
  challengerName: string;
  targetScore: number;
  targetUid?: string;
  targetName?: string;
  note?: string;
  createdAtMs: number;
  status: 'open' | 'won' | 'lost';
  myBestAttempt?: number;
}

export interface ArenaStats {
  bests: Record<ArenaGameId, number>;
  variantBests: Record<string, number>;
  wins: number;
  losses: number;
  streak: number;
  bestStreak: number;
  totalMatches: number;
  challenges: ArenaChallenge[];
}

const STATS_KEY = 'madss_arena3d_stats_v1';

const EMPTY_BESTS: Record<ArenaGameId, number> = {
  racer: 0,
  stacker: 0,
  blaster: 0,
  tunnel: 0,
  pong3d: 0,
  maze3d: 0,
  bowling3d: 0,
  hoops3d: 0,
  runner3d: 0,
  breaker3d: 0,
};

const DEFAULT_STATS: ArenaStats = {
  bests: { ...EMPTY_BESTS },
  variantBests: {},
  wins: 0,
  losses: 0,
  streak: 0,
  bestStreak: 0,
  totalMatches: 0,
  challenges: [],
};

export function loadArenaStats(): ArenaStats {
  if (typeof window === 'undefined') {
    return { ...DEFAULT_STATS, bests: { ...EMPTY_BESTS }, variantBests: {}, challenges: [] };
  }
  try {
    const raw = window.localStorage.getItem(STATS_KEY);
    if (!raw) {
      return { ...DEFAULT_STATS, bests: { ...EMPTY_BESTS }, variantBests: {}, challenges: [] };
    }
    const parsed = JSON.parse(raw) as Partial<ArenaStats>;
    const variantBests: Record<string, number> = {};
    if (parsed.variantBests && typeof parsed.variantBests === 'object') {
      Object.entries(parsed.variantBests).forEach(([k, v]) => {
        const n = Number(v);
        if (Number.isFinite(n) && n > 0) variantBests[k] = n;
      });
    }
    return {
      bests: {
        racer: Number(parsed.bests?.racer ?? 0),
        stacker: Number(parsed.bests?.stacker ?? 0),
        blaster: Number(parsed.bests?.blaster ?? 0),
        tunnel: Number(parsed.bests?.tunnel ?? 0),
        pong3d: Number(parsed.bests?.pong3d ?? 0),
        maze3d: Number(parsed.bests?.maze3d ?? 0),
        bowling3d: Number(parsed.bests?.bowling3d ?? 0),
        hoops3d: Number(parsed.bests?.hoops3d ?? 0),
        runner3d: Number(parsed.bests?.runner3d ?? 0),
        breaker3d: Number(parsed.bests?.breaker3d ?? 0),
      },
      variantBests,
      wins: Number(parsed.wins ?? 0),
      losses: Number(parsed.losses ?? 0),
      streak: Number(parsed.streak ?? 0),
      bestStreak: Number(parsed.bestStreak ?? 0),
      totalMatches: Number(parsed.totalMatches ?? 0),
      challenges: Array.isArray(parsed.challenges) ? parsed.challenges.slice(0, 40) : [],
    };
  } catch {
    return { ...DEFAULT_STATS, bests: { ...EMPTY_BESTS }, variantBests: {}, challenges: [] };
  }
}

export function saveArenaStats(stats: ArenaStats): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STATS_KEY, JSON.stringify(stats));
  } catch {
    // ignore storage quota errors
  }
}

export function generateChallengeCode(gameId: ArenaGameId, targetScore: number): string {
  const meta = ARENA_GAMES.find((g) => g.id === gameId) ?? ARENA_GAMES[0];
  const scorePart = Math.max(1, Math.round(targetScore));
  const rand = Math.floor(100 + Math.random() * 900);
  return `${meta.shortCode}-${scorePart}-${rand}`;
}

export function parseChallengeCode(raw: string): { gameId: ArenaGameId; targetScore: number; code: string } | null {
  const cleaned = raw.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');
  const match = cleaned.match(/\b(CYB|SKY|ORB|TUN|PNG|MAZ|BWL|HPS|HOP|BRK)-(\d{1,6})-(\d{2,4})\b/);
  if (!match) return null;
  const prefix = match[1];
  const score = Number(match[2]);
  if (!Number.isFinite(score) || score <= 0) return null;
  const prefixMap: Record<string, ArenaGameId> = {
    CYB: 'racer',
    SKY: 'stacker',
    ORB: 'blaster',
    TUN: 'tunnel',
    PNG: 'pong3d',
    MAZ: 'maze3d',
    BWL: 'bowling3d',
    HPS: 'hoops3d',
    HOP: 'runner3d',
    BRK: 'breaker3d',
  };
  const gameId: ArenaGameId = prefixMap[prefix] ?? 'racer';
  return { gameId, targetScore: score, code: match[0] };
}

export function formatChallengeInvite(params: {
  gameId: ArenaGameId;
  gameTitle?: string;
  code: string;
  targetScore: number;
  challengerName: string;
  note?: string;
}): string {
  const meta = ARENA_GAMES.find((g) => g.id === params.gameId) ?? ARENA_GAMES[0];
  const label = params.gameTitle || meta.name;
  const extra = params.note?.trim() ? `\n"${params.note.trim().slice(0, 120)}"` : '';
  return `3D ARENA CHALLENGE [${params.code}]\n${params.challengerName} challenges you to beat ${params.targetScore} ${meta.unit} in ${label}!${extra}\nOpen Learn → Games → 3D Arena and paste code ${params.code} to play!`;
}

export function recordArenaRun(
  gameId: ArenaGameId,
  score: number,
  activeChallengeId?: string | null,
  variantId?: string
): {
  stats: ArenaStats;
  isNewBest: boolean;
  challengeResult: 'won' | 'lost' | null;
} {
  const prev = loadArenaStats();
  const cleanScore = Math.max(0, Math.round(score));
  const vKey = variantId || gameId;
  const prevVariantBest = prev.variantBests[vKey] ?? prev.bests[gameId] ?? 0;
  const isNewBest = cleanScore > prevVariantBest;
  const next: ArenaStats = {
    ...prev,
    bests: {
      ...prev.bests,
      [gameId]: Math.max(prev.bests[gameId] ?? 0, cleanScore),
    },
    variantBests: {
      ...prev.variantBests,
      [vKey]: Math.max(prevVariantBest, cleanScore),
    },
    totalMatches: prev.totalMatches + 1,
    challenges: [...prev.challenges],
  };

  let challengeResult: 'won' | 'lost' | null = null;
  if (activeChallengeId) {
    const idx = next.challenges.findIndex((c) => c.id === activeChallengeId);
    if (idx !== -1) {
      const ch = next.challenges[idx];
      const won = cleanScore > ch.targetScore;
      challengeResult = won ? 'won' : 'lost';
      next.challenges[idx] = {
        ...ch,
        status: won ? 'won' : 'lost',
        myBestAttempt: Math.max(ch.myBestAttempt ?? 0, cleanScore),
      };
      if (won) {
        next.wins += 1;
        next.streak += 1;
        next.bestStreak = Math.max(next.bestStreak, next.streak);
      } else {
        next.losses += 1;
        next.streak = 0;
      }
    }
  }

  saveArenaStats(next);
  return { stats: next, isNewBest, challengeResult };
}

export function upsertLocalChallenge(ch: ArenaChallenge): ArenaStats {
  const prev = loadArenaStats();
  const existingIdx = prev.challenges.findIndex((c) => c.code === ch.code);
  const list = [...prev.challenges];
  if (existingIdx >= 0) {
    list[existingIdx] = ch;
  } else {
    list.unshift(ch);
  }
  const next: ArenaStats = {
    ...prev,
    challenges: list.slice(0, 40),
  };
  saveArenaStats(next);
  return next;
}
