// Apex Companion Beasts & Evolution (persisted locally + synced to user/member Firestore profile).
// 10 dangerous Apex species × 4 evolution stages + 6 combat/tactical accessories.

export type ApexSpeciesId =
  | 'cerberus'
  | 'trex'
  | 'basilisk'
  | 'raptor'
  | 'kraken'
  | 'wyvern'
  | 'panther'
  | 'scorpion'
  | 'shark'
  | 'tiger';

export type PetSpeciesId = ApexSpeciesId;

export type PetAccessoryId =
  | 'none'
  | 'fang-mask'
  | 'plasma-horn'
  | 'laser-scanner'
  | 'obsidian-spikes'
  | 'inferno-halo'
  | 'apex-crown';

export interface PetSpecies {
  id: ApexSpeciesId;
  name: string;
  emoji: string;
  gradient: string;
  primary: string;
  accent: string;
  neonColor: string;
  trait: string;
  abilityTitle: string;
  abilityDesc: string;
  abilityStat: string;
  entryEmoteName: string;
  entryEmoteDesc: string;
  entryEmoteClass: string;
  roarTag: string;
  unlockCost?: number; // undefined/0 = free starter beast
}

export interface PetAccessory {
  id: PetAccessoryId;
  name: string;
  emoji: string;
  cost: number;
}

export interface PetState {
  speciesId: ApexSpeciesId;
  nickname: string;
  petXp: number;
  hunger: number; // 0-100
  happiness: number; // 0-100
  lastInteractedAt: number;
  feedsCount: number;
  unlockedSpecies: ApexSpeciesId[];
  unlockedAccessories: PetAccessoryId[];
  equippedAccessory: PetAccessoryId;
}

export const LEGACY_PET_MAP: Record<string, ApexSpeciesId> = {
  fox: 'cerberus',
  owl: 'raptor',
  cat: 'panther',
  dragon: 'wyvern',
  axolotl: 'kraken',
  panda: 'trex',
  wolf: 'tiger',
  phoenix: 'basilisk',
  turtle: 'shark',
  bunny: 'scorpion',
};

export const LEGACY_ACCESSORY_MAP: Record<string, PetAccessoryId> = {
  none: 'none',
  bow: 'fang-mask',
  scarf: 'obsidian-spikes',
  shades: 'laser-scanner',
  visor: 'plasma-horn',
  halo: 'inferno-halo',
  crown: 'apex-crown',
};

export const PET_SPECIES: PetSpecies[] = [
  {
    id: 'cerberus',
    name: 'Hellhound Cerberus',
    emoji: '🐺',
    gradient: 'from-rose-700 via-red-600 to-orange-500',
    primary: '#dc2626',
    accent: '#fb923c',
    neonColor: '#f43f5e',
    trait: 'Triple-Threat',
    abilityTitle: 'Hellfire Pounce',
    abilityDesc: 'Ignites profile border on lookup & doubles Boss Raid combo focus.',
    abilityStat: '+18% Strike Power',
    entryEmoteName: 'Inferno Fang Slash',
    entryEmoteDesc: 'Tears onto the board in a blaze of crimson embers.',
    entryEmoteClass: 'madss-pet-emote-inferno',
    roarTag: 'KRAAA-ROAR!!',
  },
  {
    id: 'raptor',
    name: 'Cyber Raptor',
    emoji: '🦅',
    gradient: 'from-cyan-600 via-blue-700 to-indigo-800',
    primary: '#0891b2',
    accent: '#22d3ee',
    neonColor: '#22d3ee',
    trait: 'Tactical Lock',
    abilityTitle: 'Sonic Dive Scan',
    abilityDesc: 'Locks onto targets with high-voltage radar sweep & sharp quiz recall.',
    abilityStat: '+20% Scan Reflex',
    entryEmoteName: 'Plasma Dive Drop',
    entryEmoteDesc: 'Drops from orbit trailing electric cyan shockwaves.',
    entryEmoteClass: 'madss-pet-emote-lightning',
    roarTag: 'SKREEE-ZAP!',
  },
  {
    id: 'panther',
    name: 'Shadow Panther',
    emoji: '🐆',
    gradient: 'from-slate-900 via-violet-800 to-fuchsia-600',
    primary: '#312e81',
    accent: '#c084fc',
    neonColor: '#c084fc',
    trait: 'Phantom Strike',
    abilityTitle: 'Void Ambush',
    abilityDesc: 'Phases through darkness with razor claws & ultra-calm focus.',
    abilityStat: '+22% Stealth Crit',
    entryEmoteName: 'Void Claw Ambush',
    entryEmoteDesc: 'Materializes from violet shadow with dual claw trails.',
    entryEmoteClass: 'madss-pet-emote-slash',
    roarTag: 'SHHHH-GRRR!',
  },
  {
    id: 'wyvern',
    name: 'Infernal Wyvern',
    emoji: '🐉',
    gradient: 'from-emerald-600 via-teal-700 to-slate-900',
    primary: '#059669',
    accent: '#facc15',
    neonColor: '#10b981',
    trait: 'Apex Dragon',
    abilityTitle: 'Plasma Breath',
    abilityDesc: 'Unleashes scorching emerald dragonfire across the obsidian stage.',
    abilityStat: '+25% Boss Fury',
    entryEmoteName: 'Dragonstorm Descent',
    entryEmoteDesc: 'Slams down with wingbeat shockwaves and golden sparks.',
    entryEmoteClass: 'madss-pet-emote-inferno',
    roarTag: 'VROOOOAAAR!!',
  },
  {
    id: 'kraken',
    name: 'Abyssal Kraken',
    emoji: '🐙',
    gradient: 'from-blue-900 via-cyan-600 to-emerald-500',
    primary: '#0369a1',
    accent: '#38bdf8',
    neonColor: '#38bdf8',
    trait: 'Deep Surge',
    abilityTitle: 'Tidal Crush',
    abilityDesc: 'Sends glowing abyssal bioluminescence waves to guard daily streaks.',
    abilityStat: '+19% Streak Shield',
    entryEmoteName: 'Maelstrom Surge',
    entryEmoteDesc: 'Erupts from deep-sea pressure vortex in cyan mist.',
    entryEmoteClass: 'madss-pet-emote-abyssal',
    roarTag: 'BLUUUURGH!!',
  },
  {
    id: 'trex',
    name: 'Obsidian T-Rex',
    emoji: '🦖',
    gradient: 'from-stone-900 via-amber-700 to-red-600',
    primary: '#44403c',
    accent: '#f59e0b',
    neonColor: '#f59e0b',
    trait: 'Apex Titan',
    abilityTitle: 'Seismic Stomp',
    abilityDesc: 'Shakes the obsidian profile board on impact with molten gold tremors.',
    abilityStat: '+28% Heavy Impact',
    entryEmoteName: 'Meteor Jaw Slam',
    entryEmoteDesc: 'Crashes onto the stage with seismic screen-shake.',
    entryEmoteClass: 'madss-pet-emote-inferno',
    roarTag: 'THWOMP-ROAR!!',
    unlockCost: 30,
  },
  {
    id: 'tiger',
    name: 'Bloodfang Tiger',
    emoji: '🐯',
    gradient: 'from-orange-600 via-red-600 to-slate-900',
    primary: '#ea580c',
    accent: '#fef08a',
    neonColor: '#fb7185',
    trait: 'Saber Blitz',
    abilityTitle: 'Razor Fang Dash',
    abilityDesc: 'Strikes first in 2-Player duels & charges arena speed.',
    abilityStat: '+24% Blitz Speed',
    entryEmoteName: 'Crimson Pounce',
    entryEmoteDesc: 'Lunges diagonally leaving blazing tiger claw streaks.',
    entryEmoteClass: 'madss-pet-emote-slash',
    roarTag: 'RAAAWR!!',
    unlockCost: 40,
  },
  {
    id: 'basilisk',
    name: 'Venom Basilisk',
    emoji: '🐍',
    gradient: 'from-lime-600 via-emerald-700 to-slate-950',
    primary: '#15803d',
    accent: '#a3e635',
    neonColor: '#a3e635',
    trait: 'Toxic Gaze',
    abilityTitle: 'Neon Venom Fang',
    abilityDesc: 'Paralyses rival bots with toxic lime laser glare.',
    abilityStat: '+21% Bot Counter',
    entryEmoteName: 'Venom Coil Strike',
    entryEmoteDesc: 'Uncoils in toxic neon green spiral lightning.',
    entryEmoteClass: 'madss-pet-emote-venom',
    roarTag: 'HSSSSSS-SNAP!',
    unlockCost: 50,
  },
  {
    id: 'shark',
    name: 'Cyber Great White',
    emoji: '🦈',
    gradient: 'from-slate-800 via-sky-600 to-cyan-400',
    primary: '#0284c7',
    accent: '#e2e8f0',
    neonColor: '#06b6d4',
    trait: 'Apex Fin',
    abilityTitle: 'Hydro Torpedo',
    abilityDesc: 'Slices cleanly through tough quizzes with cold steel precision.',
    abilityStat: '+20% Steady Lock',
    entryEmoteName: 'Titanium Breach',
    entryEmoteDesc: 'Breaches upward in chrome water-jet shockwaves.',
    entryEmoteClass: 'madss-pet-emote-abyssal',
    roarTag: 'CHOMP-BZZT!',
    unlockCost: 35,
  },
  {
    id: 'scorpion',
    name: 'Volt Scorpion',
    emoji: '🦂',
    gradient: 'from-purple-900 via-amber-500 to-yellow-400',
    primary: '#7e22ce',
    accent: '#fde047',
    neonColor: '#facc15',
    trait: 'High Voltage',
    abilityTitle: 'Arc Stinger',
    abilityDesc: 'Overcharges your profile card with snapping yellow plasma arcs.',
    abilityStat: '+23% Volt Surge',
    entryEmoteName: 'Thunder Sting Drop',
    entryEmoteDesc: 'Stabs down with high-voltage golden arc lightning.',
    entryEmoteClass: 'madss-pet-emote-lightning',
    roarTag: 'ZAP-CLACK!!',
    unlockCost: 45,
  },
];

export const PET_ACCESSORIES: PetAccessory[] = [
  { id: 'none', name: 'None', emoji: '⭕', cost: 0 },
  { id: 'fang-mask', name: 'Cyber Fang-Mask', emoji: '👹', cost: 20 },
  { id: 'obsidian-spikes', name: 'Obsidian Spikes', emoji: '🗡️', cost: 25 },
  { id: 'laser-scanner', name: 'Laser Eye-Scanner', emoji: '🎯', cost: 30 },
  { id: 'plasma-horn', name: 'Plasma Horn', emoji: '⚡', cost: 40 },
  { id: 'inferno-halo', name: 'Inferno Halo', emoji: '🔥', cost: 55 },
  { id: 'apex-crown', name: 'Apex Crown', emoji: '👑', cost: 75 },
];

export const PET_STAGES = [
  { stage: 1, label: 'Hatchling', minXp: 0 },
  { stage: 2, label: 'Predator', minXp: 50 },
  { stage: 3, label: 'Warlord', minXp: 180 },
  { stage: 4, label: 'Apex Sovereign', minXp: 420 },
] as const;

const FREE_SPECIES: ApexSpeciesId[] = ['cerberus', 'raptor', 'panther', 'wyvern', 'kraken'];
const STORAGE_PREFIX = 'madss_avatar_pet_';

export function normalizePetSpeciesId(raw?: string | null): ApexSpeciesId {
  if (!raw) return 'cerberus';
  if (PET_SPECIES.some((s) => s.id === raw)) return raw as ApexSpeciesId;
  if (LEGACY_PET_MAP[raw]) return LEGACY_PET_MAP[raw];
  return 'cerberus';
}

export function normalizePetAccessoryId(raw?: string | null): PetAccessoryId {
  if (!raw) return 'none';
  if (PET_ACCESSORIES.some((a) => a.id === raw)) return raw as PetAccessoryId;
  if (LEGACY_ACCESSORY_MAP[raw]) return LEGACY_ACCESSORY_MAP[raw];
  return 'none';
}

export function getPetStageInfo(petXp: number) {
  let current: (typeof PET_STAGES)[number] = PET_STAGES[0];
  let next: (typeof PET_STAGES)[number] | null = PET_STAGES[1];
  for (let i = 0; i < PET_STAGES.length; i++) {
    if (petXp >= PET_STAGES[i].minXp) {
      current = PET_STAGES[i];
      next = PET_STAGES[i + 1] ?? null;
    }
  }
  const span = next ? next.minXp - current.minXp : 1;
  const pct = next ? Math.min(100, Math.round(((petXp - current.minXp) / span) * 100)) : 100;
  return { ...current, next, pct };
}

export function getPetSpecies(id?: string | null): PetSpecies {
  const norm = normalizePetSpeciesId(id);
  return PET_SPECIES.find((s) => s.id === norm) ?? PET_SPECIES[0];
}

export function getPetMood(pet: PetState): { label: string; emoji: string; sleepy: boolean } {
  const hoursIdle = (Date.now() - pet.lastInteractedAt) / 3_600_000;
  if (hoursIdle >= 18) return { label: 'Prowl Mode', emoji: '🌑', sleepy: true };
  if (pet.hunger < 30) return { label: 'Bloodthirsty', emoji: '🩸', sleepy: false };
  if (pet.happiness >= 85) return { label: 'Overcharged', emoji: '⚡', sleepy: false };
  if (pet.happiness >= 55) return { label: 'Locked In', emoji: '🔥', sleepy: false };
  return { label: 'Hunting', emoji: '👁️', sleepy: false };
}

export function loadPetState(uid: string): PetState {
  const fallback: PetState = {
    speciesId: 'cerberus',
    nickname: 'Rex-Zero',
    petXp: 65,
    hunger: 85,
    happiness: 90,
    lastInteractedAt: Date.now(),
    feedsCount: 0,
    unlockedSpecies: [...FREE_SPECIES],
    unlockedAccessories: ['none'],
    equippedAccessory: 'none',
  };
  if (!uid) return fallback;
  try {
    const raw = window.localStorage.getItem(`${STORAGE_PREFIX}${uid}`);
    if (!raw) return fallback;
    const p = JSON.parse(raw) as Partial<PetState> & { speciesId?: string; equippedAccessory?: string };
    const elapsedHours = Math.max(0, (Date.now() - Number(p.lastInteractedAt ?? Date.now())) / 3_600_000);
    const mappedUnlockedSp = Array.isArray(p.unlockedSpecies)
      ? p.unlockedSpecies.map((s) => normalizePetSpeciesId(s))
      : [];
    const unlockedSp = Array.from(new Set([...FREE_SPECIES, ...mappedUnlockedSp])) as ApexSpeciesId[];
    const mappedUnlockedAcc = Array.isArray(p.unlockedAccessories)
      ? p.unlockedAccessories.map((a) => normalizePetAccessoryId(a))
      : [];
    const unlockedAcc = Array.from(new Set(['none', ...mappedUnlockedAcc])) as PetAccessoryId[];
    const mappedEquip = normalizePetAccessoryId(p.equippedAccessory);
    return {
      speciesId: normalizePetSpeciesId(p.speciesId),
      nickname: typeof p.nickname === 'string' && p.nickname.trim() ? p.nickname.slice(0, 18) : 'Rex-Zero',
      petXp: Math.max(50, Number(p.petXp ?? 65)),
      hunger: Math.max(15, Math.min(100, Math.round(Number(p.hunger ?? 85) - elapsedHours * 1.2))),
      happiness: Math.max(20, Math.min(100, Math.round(Number(p.happiness ?? 90) - elapsedHours * 0.8))),
      lastInteractedAt: Number(p.lastInteractedAt ?? Date.now()),
      feedsCount: Number(p.feedsCount ?? 0),
      unlockedSpecies: unlockedSp,
      unlockedAccessories: unlockedAcc,
      equippedAccessory: unlockedAcc.includes(mappedEquip) ? mappedEquip : 'none',
    };
  } catch {
    return fallback;
  }
}

export function savePetState(uid: string, pet: PetState): void {
  if (!uid) return;
  try {
    window.localStorage.setItem(`${STORAGE_PREFIX}${uid}`, JSON.stringify(pet));
  } catch {
    // ignore
  }
}

export function buildPetSvgDataUrl(pet: {
  speciesId: string;
  petXp?: number;
  stageOverride?: number;
  equippedAccessory?: string;
}): string {
  const species = getPetSpecies(pet.speciesId);
  const stageNum = pet.stageOverride ?? getPetStageInfo(pet.petXp ?? 65).stage;
  const accId = normalizePetAccessoryId(pet.equippedAccessory);

  const aura =
    stageNum >= 3
      ? `<circle cx="50" cy="54" r="44" fill="none" stroke="${species.neonColor}" stroke-width="2" stroke-dasharray="7 4" opacity="0.9"/>
         <circle cx="50" cy="54" r="40" fill="none" stroke="${species.accent}" stroke-width="1.2" opacity="0.5"/>`
      : '';

  // Fierce sharp silhouettes by species
  let silhouette = '';
  switch (species.id) {
    case 'cerberus':
      silhouette = `<polygon points="18,46 14,18 33,34" fill="${species.primary}" stroke="#fff" stroke-width="1.2"/>
        <polygon points="82,46 86,18 67,34" fill="${species.primary}" stroke="#fff" stroke-width="1.2"/>
        <polygon points="30,24 50,15 70,24 76,56 64,78 50,84 36,78 24,56" fill="#0f172a" stroke="${species.neonColor}" stroke-width="2"/>
        <path d="M28 42 L40 48 L32 58 Z M72 42 L60 48 L68 58 Z" fill="${species.primary}"/>`;
      break;
    case 'trex':
      silhouette = `<polygon points="22,32 38,16 66,18 82,36 74,64 60,82 32,78 22,56" fill="#1c1917" stroke="${species.accent}" stroke-width="2.2"/>
        <polygon points="36,16 42,8 48,17 55,9 61,18" fill="${species.accent}"/>`;
      break;
    case 'basilisk':
      silhouette = `<polygon points="50,14 82,36 72,72 50,86 28,72 18,36" fill="#052e16" stroke="${species.neonColor}" stroke-width="2.2"/>
        <polygon points="16,42 8,28 28,32 M84,42 92,28 72,32" fill="${species.accent}"/>`;
      break;
    case 'raptor':
      silhouette = `<polygon points="14,40 30,22 50,16 70,22 86,40 68,78 50,84 32,78" fill="#082f49" stroke="${species.neonColor}" stroke-width="2"/>
        <polygon points="44,54 50,74 56,54" fill="${species.accent}"/>`;
      break;
    case 'kraken':
      silhouette = `<path d="M26,48 C22,20 78,20 74,48 L82,78 L66,68 L58,84 L50,70 L42,84 L34,68 L18,78 Z" fill="#0c4a6e" stroke="${species.neonColor}" stroke-width="2"/>`;
      break;
    case 'wyvern':
      silhouette = `<polygon points="8,24 30,36 22,60" fill="${species.primary}" stroke="${species.accent}" stroke-width="1.3"/>
        <polygon points="92,24 70,36 78,60" fill="${species.primary}" stroke="${species.accent}" stroke-width="1.3"/>
        <polygon points="30,26 50,14 70,26 72,60 50,84 28,60" fill="#064e3b" stroke="${species.accent}" stroke-width="2"/>`;
      break;
    case 'shark':
      silhouette = `<polygon points="50,12 62,32 82,48 68,78 50,84 32,78 18,48 38,32" fill="#0f172a" stroke="${species.neonColor}" stroke-width="2.2"/>
        <path d="M26 58 L36 62 M74 58 L64 62 M28 65 L37 68 M72 65 L63 68" stroke="#22d3ee" stroke-width="2"/>`;
      break;
    case 'scorpion':
      silhouette = `<path d="M50,12 C76,12 80,32 62,40" fill="none" stroke="${species.accent}" stroke-width="5" stroke-linecap="round"/>
        <polygon points="62,38 56,30 68,32" fill="#ef4444"/>
        <polygon points="24,36 50,24 76,36 74,70 50,84 26,70" fill="#1e1b4b" stroke="${species.neonColor}" stroke-width="2"/>`;
      break;
    case 'tiger':
    case 'panther':
    default:
      silhouette = `<polygon points="22,38 24,18 42,30" fill="${species.primary}" stroke="${species.neonColor}" stroke-width="1.5"/>
        <polygon points="78,38 76,18 58,30" fill="${species.primary}" stroke="${species.neonColor}" stroke-width="1.5"/>
        <polygon points="28,30 50,22 72,30 76,60 58,82 42,82 24,60" fill="#0f172a" stroke="${species.neonColor}" stroke-width="2.2"/>
        <path d="M30 44 L40 46 M70 44 L60 46" stroke="${species.accent}" stroke-width="2.4" stroke-linecap="round"/>`;
      break;
  }

  // Fierce glowing angled predator eyes + razor fangs
  const eyes = `<polygon points="33,44 46,48 44,53 34,50" fill="${species.neonColor}"/>
    <polygon points="67,44 54,48 56,53 66,50" fill="${species.neonColor}"/>
    <circle cx="41" cy="49" r="1.5" fill="#ffffff"/>
    <circle cx="59" cy="49" r="1.5" fill="#ffffff"/>`;

  const jaws = `<path d="M37 64 L50 61 L63 64 L59 73 L41 73 Z" fill="#020617" stroke="${species.accent}" stroke-width="1.2"/>
    <polygon points="40,64 43,71 46,64" fill="#ffffff"/>
    <polygon points="54,64 57,71 60,64" fill="#ffffff"/>
    <polygon points="47,63 50,69 53,63" fill="#e2e8f0"/>`;

  let accSvg = '';
  if (accId === 'apex-crown' || (stageNum === 4 && accId === 'none')) {
    accSvg = `<polygon points="33,24 39,10 46,19 50,6 54,19 61,10 67,24" fill="#facc15" stroke="#ea580c" stroke-width="1.4"/>`;
  } else if (accId === 'inferno-halo') {
    accSvg = `<ellipse cx="50" cy="14" rx="19" ry="4.5" fill="none" stroke="#f97316" stroke-width="3"/><ellipse cx="50" cy="14" rx="19" ry="4.5" fill="none" stroke="#fde047" stroke-width="1.2"/>`;
  } else if (accId === 'fang-mask') {
    accSvg = `<polygon points="33,61 50,56 67,61 63,79 50,85 37,79" fill="#991b1b" opacity="0.88" stroke="#f43f5e" stroke-width="1.5"/>
      <polygon points="39,65 43,75 46,65 M54,65 57,75 61,65" fill="#fff"/>`;
  } else if (accId === 'obsidian-spikes') {
    accSvg = `<polygon points="18,52 8,44 20,62 M82,52 92,44 80,62 M24,70 12,76 28,78 M76,70 88,76 72,78" fill="#0f172a" stroke="${species.neonColor}" stroke-width="1.3"/>`;
  } else if (accId === 'laser-scanner') {
    accSvg = `<rect x="51" y="42" width="19" height="12" rx="3" fill="rgba(239,68,68,0.45)" stroke="#ef4444" stroke-width="1.8"/><circle cx="60" cy="48" r="2.2" fill="#fef08a"/>`;
  } else if (accId === 'plasma-horn') {
    accSvg = `<polygon points="50,24 44,4 56,4" fill="#22d3ee" stroke="#ffffff" stroke-width="1.2"/>`;
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
    <defs>
      <radialGradient id="apexbg" cx="50%" cy="45%" r="58%">
        <stop offset="0%" stop-color="${species.neonColor}" stop-opacity="0.42"/>
        <stop offset="70%" stop-color="#060913" stop-opacity="0.95"/>
        <stop offset="100%" stop-color="#020617" stop-opacity="1"/>
      </radialGradient>
    </defs>
    <circle cx="50" cy="52" r="47" fill="url(#apexbg)"/>
    ${aura}
    ${silhouette}
    ${eyes}
    ${jaws}
    ${accSvg}
  </svg>`;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
