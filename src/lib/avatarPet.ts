// Apex Companion Beasts, 3D Avatar Customization, Movesets & Battle Stats.
// 24 distinct 3D Apex species × 4 evolution stages × 6 combat moves × 13 3D accessories + finishes/auras.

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
  | 'tiger'
  | 'phoenix'
  | 'hydra'
  | 'golem'
  | 'kitsune'
  | 'pegasus'
  | 'yeti'
  | 'mantis'
  | 'griffin'
  | 'leviathan'
  | 'anubis'
  | 'fenrir'
  | 'valkyr'
  | 'behemoth'
  | 'specter';

export type PetSpeciesId = ApexSpeciesId;

export type PetAccessoryId =
  | 'none'
  | 'fang-mask'
  | 'plasma-horn'
  | 'laser-scanner'
  | 'obsidian-spikes'
  | 'inferno-halo'
  | 'apex-crown'
  | 'cyber-wings'
  | 'battle-cape'
  | 'twin-blades'
  | 'thunder-aura'
  | 'shoulder-gun'
  | 'samurai-helm';

export type PetFinishId = 'default' | 'metallic' | 'neon' | 'crystal' | 'matte';
export type PetAuraId = 'none' | 'flame' | 'electric' | 'frost' | 'void' | 'sakura' | 'royal';
export type AvatarMoodId = 'brave' | 'hype' | 'calm' | 'fierce';
export type AvatarAccessoryId = 'none' | 'crown' | 'halo' | 'visor' | 'wings' | 'cape';

export type PetElement =
  | 'Fire'
  | 'Storm'
  | 'Shadow'
  | 'Dragon'
  | 'Water'
  | 'Earth'
  | 'Venom'
  | 'Ice'
  | 'Nature'
  | 'Solar'
  | 'Crystal'
  | 'Wind';

export type PetMoveKind = 'melee' | 'ranged' | 'shield' | 'heal' | 'ultimate';
export type PetMoveAnimStyle = 'lunge' | 'beam' | 'slam' | 'storm' | 'shield' | 'heal';

export interface PetMove {
  id: string;
  name: string;
  emoji: string;
  kind: PetMoveKind;
  power: number; // damage for attacks, shield/heal value for defense
  energyCost: number; // 0 for basic attack (generates +22 energy)
  energyGain?: number;
  cooldown: number; // turns
  accuracy: number; // 0..1
  color: string;
  animStyle: PetMoveAnimStyle;
  desc: string;
}

export interface PetBattleStats {
  hp: number;
  atk: number;
  def: number;
  spd: number;
}

export interface PetSpecies {
  id: ApexSpeciesId;
  name: string;
  emoji: string;
  element: PetElement;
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
  baseStats: PetBattleStats;
  moves: PetMove[];
}

export interface PetAccessory {
  id: PetAccessoryId;
  name: string;
  emoji: string;
  cost: number;
}

export interface PetFinishOption {
  id: PetFinishId;
  name: string;
  desc: string;
  swatch: string;
}

export interface PetAuraOption {
  id: PetAuraId;
  name: string;
  emoji: string;
  color: string;
}

export interface PetColorPreset {
  id: string;
  name: string;
  primary: string;
  accent: string;
  neon: string;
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
  // Deep 3D pet customization (stored locally)
  customPrimary?: string;
  customAccent?: string;
  customNeon?: string;
  finish: PetFinishId;
  aura: PetAuraId;
  // 3D Trainer Avatar customization (displayed beside pet in 3D & battles)
  avatarMood: AvatarMoodId;
  avatarColor?: string;
  avatarAccessory: AvatarAccessoryId;
  // Battle record
  wins: number;
  losses: number;
  battleStreak: number;
}

export const PET_FINISH_OPTIONS: PetFinishOption[] = [
  { id: 'default', name: 'Classic', desc: 'Balanced armor', swatch: 'from-slate-500 to-slate-700' },
  { id: 'metallic', name: 'Chrome', desc: 'Mirror steel', swatch: 'from-zinc-200 via-slate-400 to-zinc-700' },
  { id: 'neon', name: 'Neon', desc: 'Glowing core', swatch: 'from-cyan-400 via-fuchsia-500 to-amber-400' },
  { id: 'crystal', name: 'Crystal', desc: 'Glass gem', swatch: 'from-sky-300 via-indigo-400 to-purple-400' },
  { id: 'matte', name: 'Stealth', desc: 'Tactical matte', swatch: 'from-stone-700 to-stone-950' },
];

export const PET_AURA_OPTIONS: PetAuraOption[] = [
  { id: 'none', name: 'None', emoji: '⭕', color: '#64748b' },
  { id: 'flame', name: 'Inferno', emoji: '🔥', color: '#f97316' },
  { id: 'electric', name: 'Volt', emoji: '⚡', color: '#facc15' },
  { id: 'frost', name: 'Frost', emoji: '❄️', color: '#38bdf8' },
  { id: 'void', name: 'Void', emoji: '🌀', color: '#a855f7' },
  { id: 'sakura', name: 'Sakura', emoji: '🌸', color: '#f472b6' },
  { id: 'royal', name: 'Royal', emoji: '👑', color: '#eab308' },
];

export const PET_COLOR_PRESETS: PetColorPreset[] = [
  { id: 'default', name: 'Default', primary: '', accent: '', neon: '' },
  { id: 'cyber', name: 'Cyber', primary: '#0284c7', accent: '#22d3ee', neon: '#00ffff' },
  { id: 'magma', name: 'Magma', primary: '#b91c1c', accent: '#fb923c', neon: '#ff4500' },
  { id: 'gold', name: 'Omega Gold', primary: '#ca8a04', accent: '#fef08a', neon: '#facc15' },
  { id: 'void', name: 'Shadow', primary: '#312e81', accent: '#c084fc', neon: '#d946ef' },
  { id: 'emerald', name: 'Venom', primary: '#047857', accent: '#a3e635', neon: '#22c55e' },
  { id: 'ice', name: 'Glacier', primary: '#0369a1', accent: '#e0f2fe', neon: '#7dd3fc' },
  { id: 'sakura', name: 'Blossom', primary: '#be185d', accent: '#fbcfe8', neon: '#f472b6' },
];

export const AVATAR_ACCESSORIES: { id: AvatarAccessoryId; name: string; emoji: string }[] = [
  { id: 'none', name: 'None', emoji: '⭕' },
  { id: 'crown', name: 'Crown', emoji: '👑' },
  { id: 'halo', name: 'Halo', emoji: '✨' },
  { id: 'visor', name: 'Visor', emoji: '🕶️' },
  { id: 'wings', name: 'Wings', emoji: '🪽' },
  { id: 'cape', name: 'Cape', emoji: '🦸' },
];

export const AVATAR_MOODS: { id: AvatarMoodId; name: string; emoji: string }[] = [
  { id: 'brave', name: 'Brave', emoji: '🛡️' },
  { id: 'hype', name: 'Hype', emoji: '🔥' },
  { id: 'calm', name: 'Calm', emoji: '🧘' },
  { id: 'fierce', name: 'Fierce', emoji: '⚡' },
];

export const LEGACY_PET_MAP: Record<string, ApexSpeciesId> = {
  fox: 'kitsune',
  owl: 'griffin',
  cat: 'panther',
  dragon: 'wyvern',
  axolotl: 'kraken',
  panda: 'yeti',
  wolf: 'cerberus',
  phoenix: 'phoenix',
  turtle: 'golem',
  bunny: 'mantis',
};

export const LEGACY_ACCESSORY_MAP: Record<string, PetAccessoryId> = {
  none: 'none',
  bow: 'fang-mask',
  scarf: 'battle-cape',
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
    element: 'Fire',
    gradient: 'from-rose-700 via-red-600 to-orange-500',
    primary: '#dc2626',
    accent: '#fb923c',
    neonColor: '#f43f5e',
    trait: 'Triple-Threat',
    abilityTitle: 'Hellfire Pounce',
    abilityDesc: 'Ignites profile border on lookup & boosts Boss Raid combo focus.',
    abilityStat: '+18% Strike Power',
    entryEmoteName: 'Inferno Fang Slash',
    entryEmoteDesc: 'Tears onto the board in a blaze of crimson embers.',
    entryEmoteClass: 'madss-pet-emote-inferno',
    roarTag: 'KRAAA-ROAR!!',
    baseStats: { hp: 165, atk: 34, def: 22, spd: 26 },
    moves: [
      { id: 'cb-bite', name: 'Triple Fang', emoji: '🦷', kind: 'melee', power: 24, energyCost: 0, energyGain: 25, cooldown: 0, accuracy: 0.96, color: '#f97316', animStyle: 'lunge', desc: 'Rapid three-jaw lunge.' },
      { id: 'cb-flame', name: 'Hellfire Breath', emoji: '🔥', kind: 'ranged', power: 36, energyCost: 26, cooldown: 1, accuracy: 0.92, color: '#ef4444', animStyle: 'beam', desc: 'Scorching crimson flame stream.' },
      { id: 'cb-guard', name: 'Ember Guard', emoji: '🛡️', kind: 'shield', power: 34, energyCost: 18, cooldown: 2, accuracy: 1, color: '#fb923c', animStyle: 'shield', desc: 'Raises a blazing magma shield.' },
      { id: 'cb-siphon', name: 'Soul Cinder', emoji: '❤️‍🔥', kind: 'heal', power: 30, energyCost: 22, cooldown: 2, accuracy: 1, color: '#fb7185', animStyle: 'heal', desc: 'Absorbs volcanic embers to heal.' },
      { id: 'cb-rush', name: 'Magma Rush', emoji: '☄️', kind: 'melee', power: 46, energyCost: 38, cooldown: 2, accuracy: 0.94, color: '#ea580c', animStyle: 'lunge', desc: 'Blazing triple-head charge.' },
      { id: 'cb-ult', name: 'Inferno Cataclysm', emoji: '🌋', kind: 'ultimate', power: 60, energyCost: 60, cooldown: 3, accuracy: 0.95, color: '#f43f5e', animStyle: 'slam', desc: 'Volcanic leap shattering the arena.' },
    ],
  },
  {
    id: 'raptor',
    name: 'Cyber Raptor',
    emoji: '🦅',
    element: 'Storm',
    gradient: 'from-cyan-600 via-blue-700 to-indigo-800',
    primary: '#0891b2',
    accent: '#22d3ee',
    neonColor: '#22d3ee',
    trait: 'Tactical Lock',
    abilityTitle: 'Sonic Dive Scan',
    abilityDesc: 'Locks onto targets with high-voltage radar sweep & sharp recall.',
    abilityStat: '+20% Scan Reflex',
    entryEmoteName: 'Plasma Dive Drop',
    entryEmoteDesc: 'Drops from orbit trailing electric cyan shockwaves.',
    entryEmoteClass: 'madss-pet-emote-lightning',
    roarTag: 'SKREEE-ZAP!',
    baseStats: { hp: 150, atk: 33, def: 20, spd: 36 },
    moves: [
      { id: 'rp-talon', name: 'Turbo Talon', emoji: '⚔️', kind: 'melee', power: 23, energyCost: 0, energyGain: 26, cooldown: 0, accuracy: 0.98, color: '#22d3ee', animStyle: 'lunge', desc: 'Blazing fast dive slash.' },
      { id: 'rp-laser', name: 'Radar Beam', emoji: '📡', kind: 'ranged', power: 35, energyCost: 24, cooldown: 1, accuracy: 0.95, color: '#38bdf8', animStyle: 'beam', desc: 'Precision cyan optic beam.' },
      { id: 'rp-evade', name: 'Aero Barrier', emoji: '🛡️', kind: 'shield', power: 32, energyCost: 16, cooldown: 2, accuracy: 1, color: '#06b6d4', animStyle: 'shield', desc: 'Swirling wind barrier.' },
      { id: 'rp-nano', name: 'Nano Repair', emoji: '🔋', kind: 'heal', power: 28, energyCost: 20, cooldown: 2, accuracy: 1, color: '#34d399', animStyle: 'heal', desc: 'Cybernetic self-repair pulse.' },
      { id: 'rp-sonic', name: 'Mach Dive', emoji: '🦅', kind: 'melee', power: 45, energyCost: 36, cooldown: 2, accuracy: 0.96, color: '#0ea5e9', animStyle: 'lunge', desc: 'Supersonic aerial blitz.' },
      { id: 'rp-ult', name: 'Orbital Strike', emoji: '⚡', kind: 'ultimate', power: 57, energyCost: 56, cooldown: 3, accuracy: 0.96, color: '#67e8f9', animStyle: 'storm', desc: 'Calls down twin cyber bolts.' },
    ],
  },
  {
    id: 'panther',
    name: 'Shadow Panther',
    emoji: '🐆',
    element: 'Shadow',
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
    baseStats: { hp: 148, atk: 36, def: 19, spd: 37 },
    moves: [
      { id: 'pn-claw', name: 'Night Claw', emoji: '🐾', kind: 'melee', power: 25, energyCost: 0, energyGain: 25, cooldown: 0, accuracy: 0.96, color: '#c084fc', animStyle: 'lunge', desc: 'Swift shadow swipe.' },
      { id: 'pn-orb', name: 'Void Bolt', emoji: '🔮', kind: 'ranged', power: 34, energyCost: 25, cooldown: 1, accuracy: 0.94, color: '#a855f7', animStyle: 'beam', desc: 'Dark plasma lance.' },
      { id: 'pn-veil', name: 'Phantom Veil', emoji: '🌑', kind: 'shield', power: 32, energyCost: 18, cooldown: 2, accuracy: 1, color: '#d946ef', animStyle: 'shield', desc: 'Phases behind shadow armor.' },
      { id: 'pn-drain', name: 'Umbra Drain', emoji: '💜', kind: 'heal', power: 30, energyCost: 22, cooldown: 2, accuracy: 1, color: '#e879f9', animStyle: 'heal', desc: 'Recovers strength from twilight.' },
      { id: 'pn-blitz', name: 'Dusk Combo', emoji: '🗡️', kind: 'melee', power: 47, energyCost: 38, cooldown: 2, accuracy: 0.95, color: '#9333ea', animStyle: 'lunge', desc: 'Five-hit shadow flurry.' },
      { id: 'pn-ult', name: 'Eclipse Rend', emoji: '💥', kind: 'ultimate', power: 61, energyCost: 60, cooldown: 3, accuracy: 0.92, color: '#e879f9', animStyle: 'lunge', desc: 'Lethal teleporting finisher.' },
    ],
  },
  {
    id: 'wyvern',
    name: 'Infernal Wyvern',
    emoji: '🐉',
    element: 'Dragon',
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
    baseStats: { hp: 170, atk: 35, def: 24, spd: 28 },
    moves: [
      { id: 'wy-snap', name: 'Dragon Bite', emoji: '🦷', kind: 'melee', power: 24, energyCost: 0, energyGain: 24, cooldown: 0, accuracy: 0.95, color: '#10b981', animStyle: 'lunge', desc: 'Crushing jaw strike.' },
      { id: 'wy-fire', name: 'Emerald Flame', emoji: '🔥', kind: 'ranged', power: 38, energyCost: 28, cooldown: 1, accuracy: 0.92, color: '#34d399', animStyle: 'beam', desc: 'Roaring dragonfire beam.' },
      { id: 'wy-scale', name: 'Gold Scales', emoji: '🛡️', kind: 'shield', power: 36, energyCost: 20, cooldown: 2, accuracy: 1, color: '#facc15', animStyle: 'shield', desc: 'Hardens armored wings.' },
      { id: 'wy-heart', name: 'Dragon Surge', emoji: '💚', kind: 'heal', power: 32, energyCost: 22, cooldown: 2, accuracy: 1, color: '#4ade80', animStyle: 'heal', desc: 'Stirs ancient draconic vitality.' },
      { id: 'wy-gale', name: 'Wing Tempest', emoji: '🌪️', kind: 'ranged', power: 48, energyCost: 40, cooldown: 2, accuracy: 0.94, color: '#2dd4bf', animStyle: 'storm', desc: 'Searing emerald vortex.' },
      { id: 'wy-ult', name: 'Dragon Meteor', emoji: '☄️', kind: 'ultimate', power: 62, energyCost: 60, cooldown: 3, accuracy: 0.93, color: '#fbbf24', animStyle: 'slam', desc: 'Sky-drop shockwave impact.' },
    ],
  },
  {
    id: 'kraken',
    name: 'Abyssal Kraken',
    emoji: '🐙',
    element: 'Water',
    gradient: 'from-blue-900 via-cyan-600 to-emerald-500',
    primary: '#0369a1',
    accent: '#38bdf8',
    neonColor: '#38bdf8',
    trait: 'Deep Surge',
    abilityTitle: 'Tidal Crush',
    abilityDesc: 'Sends glowing abyssal bioluminescence waves to guard streaks.',
    abilityStat: '+19% Streak Shield',
    entryEmoteName: 'Maelstrom Surge',
    entryEmoteDesc: 'Erupts from deep-sea pressure vortex in cyan mist.',
    entryEmoteClass: 'madss-pet-emote-abyssal',
    roarTag: 'BLUUUURGH!!',
    baseStats: { hp: 185, atk: 29, def: 28, spd: 20 },
    moves: [
      { id: 'kr-whip', name: 'Tentacle Lash', emoji: '🌊', kind: 'melee', power: 22, energyCost: 0, energyGain: 25, cooldown: 0, accuracy: 0.96, color: '#38bdf8', animStyle: 'lunge', desc: 'Heavy whip slam.' },
      { id: 'kr-jet', name: 'Hydro Cannon', emoji: '💧', kind: 'ranged', power: 34, energyCost: 25, cooldown: 1, accuracy: 0.94, color: '#0ea5e9', animStyle: 'beam', desc: 'High-pressure ocean jet.' },
      { id: 'kr-shell', name: 'Coral Shell', emoji: '🛡️', kind: 'shield', power: 38, energyCost: 20, cooldown: 2, accuracy: 1, color: '#7dd3fc', animStyle: 'shield', desc: 'Deep-sea armor barrier.' },
      { id: 'kr-heal', name: 'Abyssal Mend', emoji: '💚', kind: 'heal', power: 36, energyCost: 24, cooldown: 2, accuracy: 1, color: '#10b981', animStyle: 'heal', desc: 'Restores health with deep tide.' },
      { id: 'kr-crush', name: 'Tidal Slam', emoji: '🐙', kind: 'melee', power: 44, energyCost: 38, cooldown: 2, accuracy: 0.95, color: '#0284c7', animStyle: 'slam', desc: 'Eight-arm crushing impact.' },
      { id: 'kr-ult', name: 'Maelstrom Surge', emoji: '🌀', kind: 'ultimate', power: 56, energyCost: 58, cooldown: 3, accuracy: 0.96, color: '#22d3ee', animStyle: 'storm', desc: 'Devastating whirlpool strike.' },
    ],
  },
  {
    id: 'trex',
    name: 'Obsidian T-Rex',
    emoji: '🦖',
    element: 'Earth',
    gradient: 'from-stone-900 via-amber-700 to-red-600',
    primary: '#44403c',
    accent: '#f59e0b',
    neonColor: '#f59e0b',
    trait: 'Apex Titan',
    abilityTitle: 'Seismic Stomp',
    abilityDesc: 'Shakes the obsidian board on impact with molten gold tremors.',
    abilityStat: '+28% Heavy Impact',
    entryEmoteName: 'Meteor Jaw Slam',
    entryEmoteDesc: 'Crashes onto the stage with seismic screen-shake.',
    entryEmoteClass: 'madss-pet-emote-inferno',
    roarTag: 'THWOMP-ROAR!!',
    unlockCost: 30,
    baseStats: { hp: 192, atk: 37, def: 27, spd: 18 },
    moves: [
      { id: 'tx-bite', name: 'Crusher Jaw', emoji: '🦴', kind: 'melee', power: 26, energyCost: 0, energyGain: 24, cooldown: 0, accuracy: 0.93, color: '#f59e0b', animStyle: 'lunge', desc: 'Bone-crushing chomp.' },
      { id: 'tx-stomp', name: 'Quake Stomp', emoji: '🪨', kind: 'ranged', power: 37, energyCost: 27, cooldown: 1, accuracy: 0.92, color: '#d97706', animStyle: 'slam', desc: 'Shockwave tremor blast.' },
      { id: 'tx-armor', name: 'Obsidian Hide', emoji: '🛡️', kind: 'shield', power: 40, energyCost: 22, cooldown: 2, accuracy: 1, color: '#fbbf24', animStyle: 'shield', desc: 'Reinforces stone scales.' },
      { id: 'tx-feast', name: 'Apex Feast', emoji: '🍖', kind: 'heal', power: 32, energyCost: 22, cooldown: 2, accuracy: 1, color: '#4ade80', animStyle: 'heal', desc: 'Restores Titan stamina.' },
      { id: 'tx-tail', name: 'Meteor Tail', emoji: '🦖', kind: 'melee', power: 49, energyCost: 40, cooldown: 2, accuracy: 0.93, color: '#b45309', animStyle: 'slam', desc: 'Ground-cracking tail sweep.' },
      { id: 'tx-ult', name: 'Extinction Roar', emoji: '☄️', kind: 'ultimate', power: 64, energyCost: 62, cooldown: 3, accuracy: 0.92, color: '#ef4444', animStyle: 'slam', desc: 'Seismic arena-wide drop.' },
    ],
  },
  {
    id: 'tiger',
    name: 'Bloodfang Tiger',
    emoji: '🐯',
    element: 'Fire',
    gradient: 'from-orange-600 via-red-600 to-slate-900',
    primary: '#ea580c',
    accent: '#fef08a',
    neonColor: '#fb7185',
    trait: 'Saber Blitz',
    abilityTitle: 'Razor Fang Dash',
    abilityDesc: 'Strikes first in duels & charges arena speed.',
    abilityStat: '+24% Blitz Speed',
    entryEmoteName: 'Crimson Pounce',
    entryEmoteDesc: 'Lunges diagonally leaving blazing tiger claw streaks.',
    entryEmoteClass: 'madss-pet-emote-slash',
    roarTag: 'RAAAWR!!',
    unlockCost: 40,
    baseStats: { hp: 158, atk: 37, def: 20, spd: 34 },
    moves: [
      { id: 'tg-slash', name: 'Saber Slash', emoji: '🗡️', kind: 'melee', power: 25, energyCost: 0, energyGain: 25, cooldown: 0, accuracy: 0.96, color: '#fb7185', animStyle: 'lunge', desc: 'Blazing claw combo.' },
      { id: 'tg-rush', name: 'Crimson Surge', emoji: '🔥', kind: 'ranged', power: 36, energyCost: 26, cooldown: 1, accuracy: 0.94, color: '#ea580c', animStyle: 'lunge', desc: 'Fiery tiger dash.' },
      { id: 'tg-roar', name: 'Battle Roar', emoji: '🛡️', kind: 'shield', power: 32, energyCost: 16, cooldown: 2, accuracy: 1, color: '#facc15', animStyle: 'shield', desc: 'Intimidating guard stance.' },
      { id: 'tg-focus', name: 'Primal Focus', emoji: '❤️‍🔥', kind: 'heal', power: 30, energyCost: 22, cooldown: 2, accuracy: 1, color: '#f43f5e', animStyle: 'heal', desc: 'Mends wounds with fierce spirit.' },
      { id: 'tg-fang', name: 'Twin Sabers', emoji: '🐯', kind: 'melee', power: 47, energyCost: 38, cooldown: 2, accuracy: 0.95, color: '#fb923c', animStyle: 'lunge', desc: 'Double crimson fang rend.' },
      { id: 'tg-ult', name: 'Bloodfang Blitz', emoji: '💥', kind: 'ultimate', power: 60, energyCost: 58, cooldown: 3, accuracy: 0.94, color: '#f43f5e', animStyle: 'lunge', desc: 'Devastating saber pounce.' },
    ],
  },
  {
    id: 'basilisk',
    name: 'Venom Basilisk',
    emoji: '🐍',
    element: 'Venom',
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
    baseStats: { hp: 160, atk: 33, def: 23, spd: 30 },
    moves: [
      { id: 'bs-fang', name: 'Venom Bite', emoji: '🐍', kind: 'melee', power: 23, energyCost: 0, energyGain: 25, cooldown: 0, accuracy: 0.97, color: '#a3e635', animStyle: 'lunge', desc: 'Quick toxic snap.' },
      { id: 'bs-gaze', name: 'Acid Beam', emoji: '🧪', kind: 'ranged', power: 36, energyCost: 26, cooldown: 1, accuracy: 0.94, color: '#84cc16', animStyle: 'beam', desc: 'Neon green venom laser.' },
      { id: 'bs-coil', name: 'Scale Coil', emoji: '🛡️', kind: 'shield', power: 34, energyCost: 18, cooldown: 2, accuracy: 1, color: '#65a30d', animStyle: 'shield', desc: 'Tightens armored emerald coils.' },
      { id: 'bs-shed', name: 'Molting Mend', emoji: '💚', kind: 'heal', power: 34, energyCost: 22, cooldown: 2, accuracy: 1, color: '#22c55e', animStyle: 'heal', desc: 'Regenerates armored scales.' },
      { id: 'bs-lash', name: 'Viper Whip', emoji: '⚡', kind: 'melee', power: 45, energyCost: 36, cooldown: 2, accuracy: 0.96, color: '#4ade80', animStyle: 'lunge', desc: 'High-speed tail strike.' },
      { id: 'bs-ult', name: 'Biohazard Storm', emoji: '☠️', kind: 'ultimate', power: 58, energyCost: 58, cooldown: 3, accuracy: 0.95, color: '#bef264', animStyle: 'storm', desc: 'Rain of toxic neon bolts.' },
    ],
  },
  {
    id: 'shark',
    name: 'Cyber Great White',
    emoji: '🦈',
    element: 'Water',
    gradient: 'from-slate-800 via-sky-600 to-cyan-400',
    primary: '#0284c7',
    accent: '#e2e8f0',
    neonColor: '#06b6d4',
    trait: 'Apex Fin',
    abilityTitle: 'Hydro Torpedo',
    abilityDesc: 'Slices cleanly through tough quizzes with steel precision.',
    abilityStat: '+20% Steady Lock',
    entryEmoteName: 'Titanium Breach',
    entryEmoteDesc: 'Breaches upward in chrome water-jet shockwaves.',
    entryEmoteClass: 'madss-pet-emote-abyssal',
    roarTag: 'CHOMP-BZZT!',
    unlockCost: 35,
    baseStats: { hp: 172, atk: 34, def: 24, spd: 29 },
    moves: [
      { id: 'sh-bite', name: 'Steel Jaw', emoji: '🦈', kind: 'melee', power: 24, energyCost: 0, energyGain: 25, cooldown: 0, accuracy: 0.96, color: '#38bdf8', animStyle: 'lunge', desc: 'Titanium chomp dash.' },
      { id: 'sh-torp', name: 'Hydro Torpedo', emoji: '🚀', kind: 'ranged', power: 37, energyCost: 26, cooldown: 1, accuracy: 0.94, color: '#06b6d4', animStyle: 'beam', desc: 'Pressurized water blast.' },
      { id: 'sh-hull', name: 'Chrome Hull', emoji: '🛡️', kind: 'shield', power: 36, energyCost: 18, cooldown: 2, accuracy: 1, color: '#e2e8f0', animStyle: 'shield', desc: 'Locks titanium plating.' },
      { id: 'sh-tide', name: 'Tidal Refresh', emoji: '💧', kind: 'heal', power: 30, energyCost: 22, cooldown: 2, accuracy: 1, color: '#22d3ee', animStyle: 'heal', desc: 'Cools turbines in ocean spray.' },
      { id: 'sh-fin', name: 'Razor Fin', emoji: '⚔️', kind: 'melee', power: 46, energyCost: 38, cooldown: 2, accuracy: 0.95, color: '#0ea5e9', animStyle: 'lunge', desc: 'Chrome fin jet-slice.' },
      { id: 'sh-ult', name: 'Tsunami Breach', emoji: '🌊', kind: 'ultimate', power: 59, energyCost: 58, cooldown: 3, accuracy: 0.94, color: '#22d3ee', animStyle: 'slam', desc: 'Massive hydro slam.' },
    ],
  },
  {
    id: 'scorpion',
    name: 'Volt Scorpion',
    emoji: '🦂',
    element: 'Storm',
    gradient: 'from-purple-900 via-amber-500 to-yellow-400',
    primary: '#7e22ce',
    accent: '#fde047',
    neonColor: '#facc15',
    trait: 'High Voltage',
    abilityTitle: 'Arc Stinger',
    abilityDesc: 'Overcharges your profile card with snapping plasma arcs.',
    abilityStat: '+23% Volt Surge',
    entryEmoteName: 'Thunder Sting Drop',
    entryEmoteDesc: 'Stabs down with high-voltage golden arc lightning.',
    entryEmoteClass: 'madss-pet-emote-lightning',
    roarTag: 'ZAP-CLACK!!',
    unlockCost: 45,
    baseStats: { hp: 162, atk: 35, def: 26, spd: 27 },
    moves: [
      { id: 'sc-pin', name: 'Arc Pincer', emoji: '⚡', kind: 'melee', power: 23, energyCost: 0, energyGain: 25, cooldown: 0, accuracy: 0.96, color: '#facc15', animStyle: 'lunge', desc: 'Electric claw snap.' },
      { id: 'sc-sting', name: 'Plasma Sting', emoji: '🦂', kind: 'ranged', power: 36, energyCost: 26, cooldown: 1, accuracy: 0.94, color: '#a855f7', animStyle: 'beam', desc: 'High-volt tail laser.' },
      { id: 'sc-shell', name: 'Volt Shell', emoji: '🛡️', kind: 'shield', power: 36, energyCost: 18, cooldown: 2, accuracy: 1, color: '#fde047', animStyle: 'shield', desc: 'Electrified carapace wall.' },
      { id: 'sc-charge', name: 'Cell Recharge', emoji: '🔋', kind: 'heal', power: 30, energyCost: 22, cooldown: 2, accuracy: 1, color: '#4ade80', animStyle: 'heal', desc: 'Diverts plasma to repair armor.' },
      { id: 'sc-vice', name: 'Dual Clamp', emoji: '💥', kind: 'melee', power: 46, energyCost: 38, cooldown: 2, accuracy: 0.95, color: '#eab308', animStyle: 'slam', desc: 'Crushing twin-pincer shock.' },
      { id: 'sc-ult', name: 'Gigavolt Storm', emoji: '🌩️', kind: 'ultimate', power: 59, energyCost: 58, cooldown: 3, accuracy: 0.95, color: '#facc15', animStyle: 'storm', desc: 'Overloaded lightning storm.' },
    ],
  },
  // 8 NEW APEX 3D PETS (Total: 18!)
  {
    id: 'phoenix',
    name: 'Solar Phoenix',
    emoji: '🔥',
    element: 'Solar',
    gradient: 'from-amber-500 via-orange-600 to-rose-600',
    primary: '#f97316',
    accent: '#fef08a',
    neonColor: '#fbbf24',
    trait: 'Reborn Flame',
    abilityTitle: 'Supernova Wing',
    abilityDesc: 'Radiates healing solar fire & boosts victory coin drops.',
    abilityStat: '+24% Solar Surge',
    entryEmoteName: 'Sunflare Rebirth',
    entryEmoteDesc: 'Explodes out of golden ash with burning feathers.',
    entryEmoteClass: 'madss-pet-emote-inferno',
    roarTag: 'KRIII-FLARE!!',
    unlockCost: 60,
    baseStats: { hp: 168, atk: 36, def: 22, spd: 33 },
    moves: [
      { id: 'ph-wing', name: 'Flame Wing', emoji: '🪶', kind: 'melee', power: 24, energyCost: 0, energyGain: 25, cooldown: 0, accuracy: 0.97, color: '#fb923c', animStyle: 'lunge', desc: 'Sweeping fire feather arc.' },
      { id: 'ph-beam', name: 'Solar Flare', emoji: '☀️', kind: 'ranged', power: 38, energyCost: 27, cooldown: 1, accuracy: 0.94, color: '#facc15', animStyle: 'beam', desc: 'Blinding beam of sunfire.' },
      { id: 'ph-aegis', name: 'Sunburst Aura', emoji: '🛡️', kind: 'shield', power: 34, energyCost: 18, cooldown: 2, accuracy: 1, color: '#fbbf24', animStyle: 'shield', desc: 'Blazing corona barrier.' },
      { id: 'ph-heal', name: 'Ash Rebirth', emoji: '✨', kind: 'heal', power: 38, energyCost: 24, cooldown: 2, accuracy: 1, color: '#fde047', animStyle: 'heal', desc: 'Restores HP in golden light.' },
      { id: 'ph-plume', name: 'Phoenix Rush', emoji: '🔥', kind: 'melee', power: 48, energyCost: 38, cooldown: 2, accuracy: 0.96, color: '#f97316', animStyle: 'lunge', desc: 'Blazing skyward strike.' },
      { id: 'ph-ult', name: 'Supernova Dive', emoji: '💥', kind: 'ultimate', power: 62, energyCost: 60, cooldown: 3, accuracy: 0.95, color: '#f97316', animStyle: 'storm', desc: 'Blazing sky explosion.' },
    ],
  },
  {
    id: 'hydra',
    name: 'Volt Hydra',
    emoji: '🐲',
    element: 'Storm',
    gradient: 'from-indigo-700 via-blue-600 to-cyan-400',
    primary: '#3730a3',
    accent: '#22d3ee',
    neonColor: '#60a5fa',
    trait: 'Tri-Arc Heads',
    abilityTitle: 'Storm Barrage',
    abilityDesc: 'Three lightning dragon heads lock down every arena duel.',
    abilityStat: '+27% Chain Volt',
    entryEmoteName: 'Tempest Awakening',
    entryEmoteDesc: 'Three thunderheads rise inside crackling cobalt arcs.',
    entryEmoteClass: 'madss-pet-emote-lightning',
    roarTag: 'ZAP-ROOOAR!!',
    unlockCost: 75,
    baseStats: { hp: 184, atk: 36, def: 25, spd: 25 },
    moves: [
      { id: 'hy-snap', name: 'Tri-Zap Snap', emoji: '⚡', kind: 'melee', power: 25, energyCost: 0, energyGain: 25, cooldown: 0, accuracy: 0.95, color: '#60a5fa', animStyle: 'lunge', desc: 'Triple electric strike.' },
      { id: 'hy-arc', name: 'Cobalt Breath', emoji: '🌀', kind: 'ranged', power: 39, energyCost: 28, cooldown: 1, accuracy: 0.93, color: '#22d3ee', animStyle: 'beam', desc: 'Twin plasma arc beam.' },
      { id: 'hy-wall', name: 'Storm Scales', emoji: '🛡️', kind: 'shield', power: 36, energyCost: 18, cooldown: 2, accuracy: 1, color: '#93c5fd', animStyle: 'shield', desc: 'Charged lightning barrier.' },
      { id: 'hy-reg', name: 'Hydra Regen', emoji: '💚', kind: 'heal', power: 36, energyCost: 24, cooldown: 2, accuracy: 1, color: '#38bdf8', animStyle: 'heal', desc: 'Regrows armored scales.' },
      { id: 'hy-chain', name: 'Tri-Bolt Surge', emoji: '🌩️', kind: 'ranged', power: 49, energyCost: 40, cooldown: 2, accuracy: 0.95, color: '#3b82f6', animStyle: 'storm', desc: 'Three heads fire together.' },
      { id: 'hy-ult', name: 'Thunder Cataclysm', emoji: '💥', kind: 'ultimate', power: 63, energyCost: 60, cooldown: 3, accuracy: 0.94, color: '#818cf8', animStyle: 'storm', desc: 'Rains chain lightning.' },
    ],
  },
  {
    id: 'golem',
    name: 'Crystal Golem',
    emoji: '💎',
    element: 'Crystal',
    gradient: 'from-fuchsia-700 via-purple-700 to-cyan-600',
    primary: '#7c3aed',
    accent: '#67e8f9',
    neonColor: '#e879f9',
    trait: 'Diamond Core',
    abilityTitle: 'Prism Fortress',
    abilityDesc: 'Deflects heavy boss strikes with floating prism shards.',
    abilityStat: '+32% Defense Wall',
    entryEmoteName: 'Geode Crash',
    entryEmoteDesc: 'Crystal slabs assemble and slam down in bright violet light.',
    entryEmoteClass: 'madss-pet-emote-abyssal',
    roarTag: 'KRONG-THOOM!',
    unlockCost: 65,
    baseStats: { hp: 205, atk: 32, def: 34, spd: 16 },
    moves: [
      { id: 'gl-fist', name: 'Prism Punch', emoji: '💎', kind: 'melee', power: 24, energyCost: 0, energyGain: 24, cooldown: 0, accuracy: 0.95, color: '#e879f9', animStyle: 'lunge', desc: 'Crystal boulder fist.' },
      { id: 'gl-ray', name: 'Refract Beam', emoji: '🌈', kind: 'ranged', power: 35, energyCost: 26, cooldown: 1, accuracy: 0.96, color: '#67e8f9', animStyle: 'beam', desc: 'Focused prism laser.' },
      { id: 'gl-wall', name: 'Diamond Guard', emoji: '🛡️', kind: 'shield', power: 48, energyCost: 22, cooldown: 2, accuracy: 1, color: '#a78bfa', animStyle: 'shield', desc: 'Unbreakable crystal dome.' },
      { id: 'gl-mend', name: 'Geode Pulse', emoji: '✨', kind: 'heal', power: 34, energyCost: 22, cooldown: 2, accuracy: 1, color: '#38bdf8', animStyle: 'heal', desc: 'Rebuilds fractured crystal core.' },
      { id: 'gl-crush', name: 'Titan Hammer', emoji: '🪨', kind: 'melee', power: 47, energyCost: 38, cooldown: 2, accuracy: 0.94, color: '#c084fc', animStyle: 'slam', desc: 'Two-handed prism slam.' },
      { id: 'gl-ult', name: 'Crystal Quake', emoji: '💠', kind: 'ultimate', power: 61, energyCost: 60, cooldown: 3, accuracy: 0.95, color: '#c084fc', animStyle: 'slam', desc: 'Shattering geode slam.' },
    ],
  },
  {
    id: 'kitsune',
    name: 'Nine-Tail Kitsune',
    emoji: '🦊',
    element: 'Solar',
    gradient: 'from-rose-500 via-pink-600 to-amber-400',
    primary: '#fff1f2',
    accent: '#fb7185',
    neonColor: '#f472b6',
    trait: 'Spirit Flame',
    abilityTitle: 'Foxfire Waltz',
    abilityDesc: 'Dances with orbiting spirit orbs for rapid critical streaks.',
    abilityStat: '+26% Crit Charm',
    entryEmoteName: 'Sakura Foxfire',
    entryEmoteDesc: 'Fan of nine glowing tails bursts in pink starlight.',
    entryEmoteClass: 'madss-pet-emote-slash',
    roarTag: 'KYUU-SHINN!!',
    unlockCost: 70,
    baseStats: { hp: 156, atk: 35, def: 22, spd: 36 },
    moves: [
      { id: 'kt-orb', name: 'Foxfire Dart', emoji: '🔮', kind: 'ranged', power: 24, energyCost: 0, energyGain: 25, cooldown: 0, accuracy: 0.98, color: '#f472b6', animStyle: 'beam', desc: 'Homing spirit wisp.' },
      { id: 'kt-tail', name: 'Nine-Tail Whip', emoji: '🦊', kind: 'melee', power: 36, energyCost: 26, cooldown: 1, accuracy: 0.95, color: '#fb7185', animStyle: 'lunge', desc: 'Flurry of glowing tails.' },
      { id: 'kt-veil', name: 'Mirage Charm', emoji: '🛡️', kind: 'shield', power: 34, energyCost: 18, cooldown: 2, accuracy: 1, color: '#fda4af', animStyle: 'shield', desc: 'Spinning sakura petal shield.' },
      { id: 'kt-mend', name: 'Spirit Bloom', emoji: '🌸', kind: 'heal', power: 36, energyCost: 22, cooldown: 2, accuracy: 1, color: '#f9a8d4', animStyle: 'heal', desc: 'Blossom aura heals HP.' },
      { id: 'kt-waltz', name: 'Starlight Waltz', emoji: '💫', kind: 'ranged', power: 47, energyCost: 38, cooldown: 2, accuracy: 0.96, color: '#ec4899', animStyle: 'storm', desc: 'Orbiting spirit orb barrage.' },
      { id: 'kt-ult', name: 'Celestial Foxfire', emoji: '✨', kind: 'ultimate', power: 61, energyCost: 58, cooldown: 3, accuracy: 0.96, color: '#fde047', animStyle: 'storm', desc: 'Shower of spirit fire.' },
    ],
  },
  {
    id: 'pegasus',
    name: 'Storm Pegasus',
    emoji: '🦄',
    element: 'Wind',
    gradient: 'from-sky-400 via-indigo-500 to-purple-600',
    primary: '#e0f2fe',
    accent: '#38bdf8',
    neonColor: '#818cf8',
    trait: 'Sky Sovereign',
    abilityTitle: 'Gale Charge',
    abilityDesc: 'Soars above traps and empowers every team challenge.',
    abilityStat: '+25% Air Speed',
    entryEmoteName: 'Cloudbreak Gallop',
    entryEmoteDesc: 'Tears down from storm clouds trailing shimmering stars.',
    entryEmoteClass: 'madss-pet-emote-lightning',
    roarTag: 'NEIGH-THOOM!',
    unlockCost: 55,
    baseStats: { hp: 164, atk: 32, def: 23, spd: 38 },
    moves: [
      { id: 'pg-hoof', name: 'Sky Hoof', emoji: '⚡', kind: 'melee', power: 23, energyCost: 0, energyGain: 26, cooldown: 0, accuracy: 0.98, color: '#7dd3fc', animStyle: 'lunge', desc: 'Lightning-fast hoof kick.' },
      { id: 'pg-horn', name: 'Starlight Horn', emoji: '🌟', kind: 'ranged', power: 35, energyCost: 25, cooldown: 1, accuracy: 0.96, color: '#818cf8', animStyle: 'beam', desc: 'Arcane horn beam.' },
      { id: 'pg-wind', name: 'Zephyr Guard', emoji: '🛡️', kind: 'shield', power: 36, energyCost: 18, cooldown: 2, accuracy: 1, color: '#bae6fd', animStyle: 'shield', desc: 'Protective cyclone ring.' },
      { id: 'pg-breeze', name: 'Cloud Mend', emoji: '☁️', kind: 'heal', power: 32, energyCost: 22, cooldown: 2, accuracy: 1, color: '#a5f3fc', animStyle: 'heal', desc: 'Restores energy in sky mist.' },
      { id: 'pg-lance', name: 'Aero Charge', emoji: '🦄', kind: 'melee', power: 46, energyCost: 36, cooldown: 2, accuracy: 0.97, color: '#60a5fa', animStyle: 'lunge', desc: 'Comet-speed horn dash.' },
      { id: 'pg-ult', name: 'Tempest Gallop', emoji: '🌪️', kind: 'ultimate', power: 58, energyCost: 56, cooldown: 3, accuracy: 0.96, color: '#38bdf8', animStyle: 'storm', desc: 'Thunderous sky dive.' },
    ],
  },
  {
    id: 'yeti',
    name: 'Frost Yeti',
    emoji: '🦍',
    element: 'Ice',
    gradient: 'from-cyan-300 via-sky-600 to-slate-900',
    primary: '#bae6fd',
    accent: '#0284c7',
    neonColor: '#38bdf8',
    trait: 'Blizzard Brute',
    abilityTitle: 'Glacier Smash',
    abilityDesc: 'Freezes rival momentum with massive icy gauntlets.',
    abilityStat: '+26% Chill Guard',
    entryEmoteName: 'Avalanche Slam',
    entryEmoteDesc: 'Drops ice boulders and frost rings across the stage.',
    entryEmoteClass: 'madss-pet-emote-abyssal',
    roarTag: 'GROOOWW-CRACK!',
    unlockCost: 45,
    baseStats: { hp: 190, atk: 35, def: 29, spd: 19 },
    moves: [
      { id: 'yt-bash', name: 'Frost Fist', emoji: '🧊', kind: 'melee', power: 25, energyCost: 0, energyGain: 24, cooldown: 0, accuracy: 0.94, color: '#7dd3fc', animStyle: 'lunge', desc: 'Heavy frozen uppercut.' },
      { id: 'yt-beam', name: 'Subzero Breath', emoji: '❄️', kind: 'ranged', power: 36, energyCost: 27, cooldown: 1, accuracy: 0.93, color: '#38bdf8', animStyle: 'beam', desc: 'Blizzard ice blast.' },
      { id: 'yt-ice', name: 'Permafrost Wall', emoji: '🛡️', kind: 'shield', power: 42, energyCost: 20, cooldown: 2, accuracy: 1, color: '#e0f2fe', animStyle: 'shield', desc: 'Thick glacial armor.' },
      { id: 'yt-chill', name: 'Glacier Heal', emoji: '💎', kind: 'heal', power: 32, energyCost: 22, cooldown: 2, accuracy: 1, color: '#67e8f9', animStyle: 'heal', desc: 'Seals cracks with solid frost.' },
      { id: 'yt-pound', name: 'Yeti Slam', emoji: '🦍', kind: 'melee', power: 48, energyCost: 38, cooldown: 2, accuracy: 0.93, color: '#0284c7', animStyle: 'slam', desc: 'Crushing frozen hammer drop.' },
      { id: 'yt-ult', name: 'Avalanche Drop', emoji: '🏔️', kind: 'ultimate', power: 62, energyCost: 60, cooldown: 3, accuracy: 0.93, color: '#0ea5e9', animStyle: 'slam', desc: 'Colossal glacier smash.' },
    ],
  },
  {
    id: 'mantis',
    name: 'Blade Mantis',
    emoji: '🦗',
    element: 'Nature',
    gradient: 'from-lime-500 via-emerald-600 to-teal-900',
    primary: '#16a34a',
    accent: '#bef264',
    neonColor: '#4ade80',
    trait: 'Scythe Edge',
    abilityTitle: 'Razor Scythe',
    abilityDesc: 'Slices through armor with laser-sharp emerald twin blades.',
    abilityStat: '+29% Armor Pierce',
    entryEmoteName: 'Emerald Cross Cut',
    entryEmoteDesc: 'Crisscrossing plasma scythes carve glowing X trails.',
    entryEmoteClass: 'madss-pet-emote-venom',
    roarTag: 'SHING-KRRK!',
    unlockCost: 50,
    baseStats: { hp: 152, atk: 38, def: 20, spd: 37 },
    moves: [
      { id: 'mn-cut', name: 'Scythe Slash', emoji: '🗡️', kind: 'melee', power: 26, energyCost: 0, energyGain: 25, cooldown: 0, accuracy: 0.97, color: '#4ade80', animStyle: 'lunge', desc: 'Twin plasma blade cut.' },
      { id: 'mn-wave', name: 'Leaf Razor', emoji: '🍃', kind: 'ranged', power: 36, energyCost: 26, cooldown: 1, accuracy: 0.95, color: '#bef264', animStyle: 'beam', desc: 'Spinning blade wave.' },
      { id: 'mn-guard', name: 'Chitin Parry', emoji: '🛡️', kind: 'shield', power: 32, energyCost: 16, cooldown: 2, accuracy: 1, color: '#22c55e', animStyle: 'shield', desc: 'Crisp defensive parry.' },
      { id: 'mn-sip', name: 'Nectar Mend', emoji: '🌿', kind: 'heal', power: 30, energyCost: 22, cooldown: 2, accuracy: 1, color: '#86efac', animStyle: 'heal', desc: 'Nature pulse restores HP.' },
      { id: 'mn-rend', name: 'Twin Cleave', emoji: '🦗', kind: 'melee', power: 48, energyCost: 38, cooldown: 2, accuracy: 0.96, color: '#16a34a', animStyle: 'lunge', desc: 'Double armor-piercing slash.' },
      { id: 'mn-ult', name: 'X-Scythe Fury', emoji: '⚔️', kind: 'ultimate', power: 62, energyCost: 58, cooldown: 3, accuracy: 0.94, color: '#a3e635', animStyle: 'lunge', desc: 'Hyper-speed blade combo.' },
    ],
  },
  {
    id: 'griffin',
    name: 'Obsidian Griffin',
    emoji: '🦁',
    element: 'Wind',
    gradient: 'from-amber-600 via-slate-800 to-indigo-900',
    primary: '#1e293b',
    accent: '#fbbf24',
    neonColor: '#f59e0b',
    trait: 'Royal Apex',
    abilityTitle: 'Gilded Dive',
    abilityDesc: 'Combines lion ferocity with golden eagle aerial command.',
    abilityStat: '+25% Royal Might',
    entryEmoteName: 'Sovereign Sky Dive',
    entryEmoteDesc: 'Crashes down in golden shockwaves and dark feathers.',
    entryEmoteClass: 'madss-pet-emote-inferno',
    roarTag: 'KRAAA-ROAR!!',
    unlockCost: 65,
    baseStats: { hp: 175, atk: 35, def: 26, spd: 30 },
    moves: [
      { id: 'gr-claw', name: 'Royal Talon', emoji: '🦅', kind: 'melee', power: 24, energyCost: 0, energyGain: 25, cooldown: 0, accuracy: 0.97, color: '#fbbf24', animStyle: 'lunge', desc: 'Gold-armored claw strike.' },
      { id: 'gr-gale', name: 'Aegis Gale', emoji: '🌪️', kind: 'ranged', power: 36, energyCost: 26, cooldown: 1, accuracy: 0.94, color: '#f59e0b', animStyle: 'beam', desc: 'Razor gust beam.' },
      { id: 'gr-ward', name: 'Lion Aegis', emoji: '🛡️', kind: 'shield', power: 38, energyCost: 18, cooldown: 2, accuracy: 1, color: '#fde047', animStyle: 'shield', desc: 'Golden winged barrier.' },
      { id: 'gr-crest', name: 'Sovereign Will', emoji: '✨', kind: 'heal', power: 32, energyCost: 22, cooldown: 2, accuracy: 1, color: '#fcd34d', animStyle: 'heal', desc: 'Rallies royal stamina.' },
      { id: 'gr-pounce', name: 'Gilded Pounce', emoji: '🦁', kind: 'melee', power: 47, energyCost: 38, cooldown: 2, accuracy: 0.95, color: '#d97706', animStyle: 'lunge', desc: 'Winged lion ambush.' },
      { id: 'gr-ult', name: 'Sovereign Dive', emoji: '👑', kind: 'ultimate', power: 62, energyCost: 60, cooldown: 3, accuracy: 0.95, color: '#facc15', animStyle: 'slam', desc: 'Imperial aerial crash.' },
    ],
  },
  // 6 NEW APEX 3D PETS (Total: 24!)
  {
    id: 'leviathan',
    name: 'Tidal Leviathan',
    emoji: '🌊',
    element: 'Water',
    gradient: 'from-blue-700 via-cyan-600 to-teal-400',
    primary: '#0284c7',
    accent: '#5eead4',
    neonColor: '#22d3ee',
    trait: 'Abyssal King',
    abilityTitle: 'Tsunami Coil',
    abilityDesc: 'Unleashes surging ocean pressure & bolsters squad energy.',
    abilityStat: '+27% Tide Power',
    entryEmoteName: 'Oceanic Surge',
    entryEmoteDesc: 'Coils upward through glowing aqua mist and sea-crown rings.',
    entryEmoteClass: 'madss-pet-emote-abyssal',
    roarTag: 'KRAAA-SPLASH!!',
    unlockCost: 75,
    baseStats: { hp: 186, atk: 35, def: 26, spd: 28 },
    moves: [
      { id: 'lv-snap', name: 'Sea Serpent Bite', emoji: '🦷', kind: 'melee', power: 25, energyCost: 0, energyGain: 25, cooldown: 0, accuracy: 0.96, color: '#22d3ee', animStyle: 'lunge', desc: 'Coiling ocean fang strike.' },
      { id: 'lv-beam', name: 'Abyssal Ray', emoji: '🌊', kind: 'ranged', power: 38, energyCost: 27, cooldown: 1, accuracy: 0.94, color: '#06b6d4', animStyle: 'beam', desc: 'High-pressure aqua laser.' },
      { id: 'lv-wall', name: 'Riptide Barrier', emoji: '🛡️', kind: 'shield', power: 38, energyCost: 19, cooldown: 2, accuracy: 1, color: '#5eead4', animStyle: 'shield', desc: 'Spinning whirlpool defense.' },
      { id: 'lv-mend', name: 'Deep Tide Mend', emoji: '💧', kind: 'heal', power: 36, energyCost: 23, cooldown: 2, accuracy: 1, color: '#34d399', animStyle: 'heal', desc: 'Ocean waters heal wounds.' },
      { id: 'lv-coil', name: 'Vortex Crush', emoji: '🌀', kind: 'melee', power: 48, energyCost: 39, cooldown: 2, accuracy: 0.95, color: '#0ea5e9', animStyle: 'slam', desc: 'Crushing serpentine slam.' },
      { id: 'lv-ult', name: 'Tidal Cataclysm', emoji: '🔱', kind: 'ultimate', power: 63, energyCost: 60, cooldown: 3, accuracy: 0.95, color: '#2dd4bf', animStyle: 'storm', desc: 'Summons abyssal monsoon.' },
    ],
  },
  {
    id: 'anubis',
    name: 'Solar Anubis',
    emoji: '🏺',
    element: 'Solar',
    gradient: 'from-amber-500 via-yellow-600 to-slate-900',
    primary: '#1e1b4b',
    accent: '#facc15',
    neonColor: '#fbbf24',
    trait: 'Sun Guardian',
    abilityTitle: 'Pharaoh Judgment',
    abilityDesc: 'Commands golden desert lightning and solar spear strikes.',
    abilityStat: '+28% Sun Crit',
    entryEmoteName: 'Pyramid Ascent',
    entryEmoteDesc: 'Appears beneath a blazing sun-disc in golden sandstorm sparks.',
    entryEmoteClass: 'madss-pet-emote-inferno',
    roarTag: 'RA-THOOOOM!!',
    unlockCost: 80,
    baseStats: { hp: 174, atk: 37, def: 26, spd: 32 },
    moves: [
      { id: 'an-slash', name: 'Sun Spear', emoji: '🔱', kind: 'melee', power: 25, energyCost: 0, energyGain: 25, cooldown: 0, accuracy: 0.97, color: '#fbbf24', animStyle: 'lunge', desc: 'Golden halberd thrust.' },
      { id: 'an-ray', name: 'Sun Disc Beam', emoji: '☀️', kind: 'ranged', power: 37, energyCost: 26, cooldown: 1, accuracy: 0.95, color: '#facc15', animStyle: 'beam', desc: 'Blazing solar judgment ray.' },
      { id: 'an-aegis', name: 'Pharaoh Ward', emoji: '🛡️', kind: 'shield', power: 38, energyCost: 18, cooldown: 2, accuracy: 1, color: '#fde047', animStyle: 'shield', desc: 'Ancient golden pyramid shield.' },
      { id: 'an-ankh', name: 'Ankh Blessing', emoji: '✨', kind: 'heal', power: 34, energyCost: 22, cooldown: 2, accuracy: 1, color: '#fb923c', animStyle: 'heal', desc: 'Restores health with sun aura.' },
      { id: 'an-sand', name: 'Dune Tempest', emoji: '🌪️', kind: 'ranged', power: 48, energyCost: 38, cooldown: 2, accuracy: 0.94, color: '#eab308', animStyle: 'storm', desc: 'Spinning golden sandstorm.' },
      { id: 'an-ult', name: 'Judgment of Ra', emoji: '🌞', kind: 'ultimate', power: 63, energyCost: 60, cooldown: 3, accuracy: 0.95, color: '#f59e0b', animStyle: 'slam', desc: 'Colossal solar pillar strike.' },
    ],
  },
  {
    id: 'fenrir',
    name: 'Glacier Fenrir',
    emoji: '❄️',
    element: 'Ice',
    gradient: 'from-sky-500 via-blue-700 to-indigo-950',
    primary: '#0369a1',
    accent: '#e0f2fe',
    neonColor: '#7dd3fc',
    trait: 'Permafrost Fang',
    abilityTitle: 'Ragnarok Howl',
    abilityDesc: 'Splits the arena with crystal ice claws & rapid frost speed.',
    abilityStat: '+29% Frost Speed',
    entryEmoteName: 'Winter Fang Rush',
    entryEmoteDesc: 'Shatters frost crystals across the floor on arrival.',
    entryEmoteClass: 'madss-pet-emote-slash',
    roarTag: 'AWOOOO-CRACK!!',
    unlockCost: 70,
    baseStats: { hp: 168, atk: 37, def: 23, spd: 36 },
    moves: [
      { id: 'fn-fang', name: 'Frost Fang', emoji: '🦷', kind: 'melee', power: 25, energyCost: 0, energyGain: 26, cooldown: 0, accuracy: 0.97, color: '#7dd3fc', animStyle: 'lunge', desc: 'Freezing lupine bite.' },
      { id: 'fn-shard', name: 'Ice Lance', emoji: '❄️', kind: 'ranged', power: 37, energyCost: 26, cooldown: 1, accuracy: 0.95, color: '#38bdf8', animStyle: 'beam', desc: 'Piercing frost spear.' },
      { id: 'fn-cloak', name: 'Glacier Coat', emoji: '🛡️', kind: 'shield', power: 34, energyCost: 18, cooldown: 2, accuracy: 1, color: '#bae6fd', animStyle: 'shield', desc: 'Crystalline frost plating.' },
      { id: 'fn-howl', name: 'Winter Howl', emoji: '🐺', kind: 'heal', power: 30, energyCost: 21, cooldown: 2, accuracy: 1, color: '#67e8f9', animStyle: 'heal', desc: 'Bitter wind heals stamina.' },
      { id: 'fn-claw', name: 'Blizzard Rend', emoji: '⚔️', kind: 'melee', power: 48, energyCost: 38, cooldown: 2, accuracy: 0.96, color: '#0ea5e9', animStyle: 'lunge', desc: 'Hypersonic ice claw flurry.' },
      { id: 'fn-ult', name: 'Ragnarok Freeze', emoji: '🏔️', kind: 'ultimate', power: 62, energyCost: 58, cooldown: 3, accuracy: 0.95, color: '#38bdf8', animStyle: 'storm', desc: 'Devastating absolute-zero storm.' },
    ],
  },
  {
    id: 'valkyr',
    name: 'Tempest Valkyr',
    emoji: '⚔️',
    element: 'Wind',
    gradient: 'from-violet-600 via-indigo-600 to-cyan-500',
    primary: '#4f46e5',
    accent: '#c4b5fd',
    neonColor: '#38bdf8',
    trait: 'Sky Paladin',
    abilityTitle: 'Aether Lance',
    abilityDesc: 'Dashes on glowing storm wings with pinpoint blade precision.',
    abilityStat: '+27% Sky Reflex',
    entryEmoteName: 'Valkyrie Descent',
    entryEmoteDesc: 'Drops gracefully amid twin halos and razor gale arcs.',
    entryEmoteClass: 'madss-pet-emote-lightning',
    roarTag: 'CHING-WHOOOSH!!',
    unlockCost: 85,
    baseStats: { hp: 164, atk: 36, def: 24, spd: 37 },
    moves: [
      { id: 'vk-slash', name: 'Gale Blade', emoji: '⚔️', kind: 'melee', power: 24, energyCost: 0, energyGain: 26, cooldown: 0, accuracy: 0.98, color: '#38bdf8', animStyle: 'lunge', desc: 'Lightning-swift sword arc.' },
      { id: 'vk-beam', name: 'Aether Lance', emoji: '🌟', kind: 'ranged', power: 37, energyCost: 26, cooldown: 1, accuracy: 0.96, color: '#818cf8', animStyle: 'beam', desc: 'Piercing sky-energy spear.' },
      { id: 'vk-shield', name: 'Seraph Aegis', emoji: '🛡️', kind: 'shield', power: 38, energyCost: 18, cooldown: 2, accuracy: 1, color: '#c4b5fd', animStyle: 'shield', desc: 'Twin-wing energy barrier.' },
      { id: 'vk-grace', name: 'Sky Blessing', emoji: '✨', kind: 'heal', power: 34, energyCost: 22, cooldown: 2, accuracy: 1, color: '#67e8f9', animStyle: 'heal', desc: 'Halo light restores health.' },
      { id: 'vk-blitz', name: 'Tempest Waltz', emoji: '🪽', kind: 'melee', power: 47, energyCost: 38, cooldown: 2, accuracy: 0.97, color: '#6366f1', animStyle: 'lunge', desc: 'Spinning winged dive slash.' },
      { id: 'vk-ult', name: 'Heavensfall', emoji: '🌩️', kind: 'ultimate', power: 62, energyCost: 58, cooldown: 3, accuracy: 0.96, color: '#22d3ee', animStyle: 'storm', desc: 'Calls down celestial tempest.' },
    ],
  },
  {
    id: 'behemoth',
    name: 'Magma Behemoth',
    emoji: '🌋',
    element: 'Earth',
    gradient: 'from-stone-900 via-red-700 to-orange-500',
    primary: '#7c2d12',
    accent: '#fb923c',
    neonColor: '#f97316',
    trait: 'Molten Juggernaut',
    abilityTitle: 'Caldera Crush',
    abilityDesc: 'Built like an erupting volcano with unstoppable armor & horns.',
    abilityStat: '+34% Armor Plate',
    entryEmoteName: 'Volcanic Eruption',
    entryEmoteDesc: 'Tears up magma plates and molten horn arcs.',
    entryEmoteClass: 'madss-pet-emote-inferno',
    roarTag: 'BOOOOM-GRRR!!',
    unlockCost: 90,
    baseStats: { hp: 210, atk: 36, def: 34, spd: 16 },
    moves: [
      { id: 'bh-ram', name: 'Magma Horn', emoji: '🐂', kind: 'melee', power: 26, energyCost: 0, energyGain: 24, cooldown: 0, accuracy: 0.94, color: '#f97316', animStyle: 'lunge', desc: 'Charging molten horn slam.' },
      { id: 'bh-lava', name: 'Lava Geyser', emoji: '🌋', kind: 'ranged', power: 37, energyCost: 27, cooldown: 1, accuracy: 0.93, color: '#ef4444', animStyle: 'beam', desc: 'Blasts superheated magma.' },
      { id: 'bh-plate', name: 'Basalt Fortress', emoji: '🛡️', kind: 'shield', power: 50, energyCost: 22, cooldown: 2, accuracy: 1, color: '#fb923c', animStyle: 'shield', desc: 'Molten rock shell blocks hits.' },
      { id: 'bh-core', name: 'Core Recharge', emoji: '❤️‍🔥', kind: 'heal', power: 36, energyCost: 24, cooldown: 2, accuracy: 1, color: '#f59e0b', animStyle: 'heal', desc: 'Draws heat to seal armor.' },
      { id: 'bh-slam', name: 'Tectonic Smash', emoji: '🪨', kind: 'melee', power: 50, energyCost: 40, cooldown: 2, accuracy: 0.94, color: '#dc2626', animStyle: 'slam', desc: 'Colossal earth-shaker blow.' },
      { id: 'bh-ult', name: 'Doomsday Caldera', emoji: '☄️', kind: 'ultimate', power: 65, energyCost: 62, cooldown: 3, accuracy: 0.94, color: '#f97316', animStyle: 'slam', desc: 'Erupts the entire arena floor.' },
    ],
  },
  {
    id: 'specter',
    name: 'Void Specter',
    emoji: '👻',
    element: 'Shadow',
    gradient: 'from-slate-950 via-purple-900 to-emerald-500',
    primary: '#1e1b4b',
    accent: '#a855f7',
    neonColor: '#34d399',
    trait: 'Phantom Reaper',
    abilityTitle: 'Soul Harvest',
    abilityDesc: 'Phases effortlessly past blocks with twin void moons & scythe.',
    abilityStat: '+31% Void Crit',
    entryEmoteName: 'Phantom Rift',
    entryEmoteDesc: 'Glides through a neon emerald rift trailing dark moons.',
    entryEmoteClass: 'madss-pet-emote-venom',
    roarTag: 'WOOOOO-SHING!!',
    unlockCost: 95,
    baseStats: { hp: 162, atk: 40, def: 21, spd: 38 },
    moves: [
      { id: 'sp-scythe', name: 'Reaper Slash', emoji: '🌙', kind: 'melee', power: 26, energyCost: 0, energyGain: 26, cooldown: 0, accuracy: 0.97, color: '#34d399', animStyle: 'lunge', desc: 'Phantom scythe cleave.' },
      { id: 'sp-bolt', name: 'Spectral Ray', emoji: '🔮', kind: 'ranged', power: 38, energyCost: 26, cooldown: 1, accuracy: 0.95, color: '#a855f7', animStyle: 'beam', desc: 'Eerie void energy laser.' },
      { id: 'sp-phase', name: 'Ghost Phase', emoji: '🛡️', kind: 'shield', power: 34, energyCost: 17, cooldown: 2, accuracy: 1, color: '#c084fc', animStyle: 'shield', desc: 'Turns ethereal to dodge hits.' },
      { id: 'sp-drain', name: 'Soul Siphon', emoji: '💚', kind: 'heal', power: 36, energyCost: 22, cooldown: 2, accuracy: 1, color: '#10b981', animStyle: 'heal', desc: 'Absorbs drifting spirit orbs.' },
      { id: 'sp-rift', name: 'Astral Rend', emoji: '⚔️', kind: 'melee', power: 50, energyCost: 39, cooldown: 2, accuracy: 0.95, color: '#2dd4bf', animStyle: 'lunge', desc: 'Teleports behind rival defense.' },
      { id: 'sp-ult', name: 'Oblivion Eclipse', emoji: '🌑', kind: 'ultimate', power: 65, energyCost: 60, cooldown: 3, accuracy: 0.95, color: '#34d399', animStyle: 'storm', desc: 'Summons total void collapse.' },
    ],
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
  // 6 new 3D accessories
  { id: 'cyber-wings', name: 'Cyber Wings', emoji: '🪽', cost: 65 },
  { id: 'battle-cape', name: 'Battle Cape', emoji: '🦸', cost: 45 },
  { id: 'twin-blades', name: 'Twin Katanas', emoji: '⚔️', cost: 60 },
  { id: 'thunder-aura', name: 'Volt Rings', emoji: '💫', cost: 50 },
  { id: 'shoulder-gun', name: 'Rail Cannon', emoji: '🔫', cost: 70 },
  { id: 'samurai-helm', name: 'Samurai Helm', emoji: '🪖', cost: 55 },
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

export function getEffectivePetColors(
  speciesId: string,
  overrides?: { customPrimary?: string; customAccent?: string; customNeon?: string }
): { primary: string; accent: string; neon: string } {
  const spec = getPetSpecies(speciesId);
  return {
    primary: overrides?.customPrimary && /^#[0-9a-fA-F]{6}$/.test(overrides.customPrimary) ? overrides.customPrimary : spec.primary,
    accent: overrides?.customAccent && /^#[0-9a-fA-F]{6}$/.test(overrides.customAccent) ? overrides.customAccent : spec.accent,
    neon: overrides?.customNeon && /^#[0-9a-fA-F]{6}$/.test(overrides.customNeon) ? overrides.customNeon : spec.neonColor,
  };
}

export function computePetBattleStats(speciesId: string, stage = 2, accessoryId: PetAccessoryId = 'none', wins = 0): PetBattleStats {
  const spec = getPetSpecies(speciesId);
  const stageMult = 1 + (Math.max(1, Math.min(4, stage)) - 1) * 0.14;
  const winBonus = Math.min(15, Math.floor(wins / 2));
  const accAtk =
    accessoryId === 'twin-blades' || accessoryId === 'shoulder-gun'
      ? 6
      : accessoryId === 'fang-mask' || accessoryId === 'plasma-horn'
        ? 4
        : accessoryId === 'apex-crown'
          ? 5
          : 0;
  const accDef =
    accessoryId === 'samurai-helm' || accessoryId === 'obsidian-spikes'
      ? 5
      : accessoryId === 'battle-cape' || accessoryId === 'inferno-halo'
        ? 3
        : 0;
  const accSpd = accessoryId === 'cyber-wings' || accessoryId === 'thunder-aura' ? 5 : 0;
  return {
    hp: Math.round(spec.baseStats.hp * stageMult) + winBonus * 3,
    atk: Math.round(spec.baseStats.atk * stageMult) + accAtk + winBonus,
    def: Math.round(spec.baseStats.def * stageMult) + accDef,
    spd: Math.round(spec.baseStats.spd * stageMult) + accSpd,
  };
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
    finish: 'default',
    aura: 'none',
    avatarMood: 'brave',
    avatarAccessory: 'none',
    wins: 0,
    losses: 0,
    battleStreak: 0,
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
    const finish: PetFinishId = PET_FINISH_OPTIONS.some((f) => f.id === p.finish) ? (p.finish as PetFinishId) : 'default';
    const aura: PetAuraId = PET_AURA_OPTIONS.some((a) => a.id === p.aura) ? (p.aura as PetAuraId) : 'none';
    const avatarMood: AvatarMoodId = AVATAR_MOODS.some((m) => m.id === p.avatarMood) ? (p.avatarMood as AvatarMoodId) : 'brave';
    const avatarAccessory: AvatarAccessoryId = AVATAR_ACCESSORIES.some((a) => a.id === p.avatarAccessory)
      ? (p.avatarAccessory as AvatarAccessoryId)
      : 'none';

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
      customPrimary: typeof p.customPrimary === 'string' ? p.customPrimary : '',
      customAccent: typeof p.customAccent === 'string' ? p.customAccent : '',
      customNeon: typeof p.customNeon === 'string' ? p.customNeon : '',
      finish,
      aura,
      avatarMood,
      avatarColor: typeof p.avatarColor === 'string' ? p.avatarColor : '',
      avatarAccessory,
      wins: Math.max(0, Number(p.wins ?? 0)),
      losses: Math.max(0, Number(p.losses ?? 0)),
      battleStreak: Math.max(0, Number(p.battleStreak ?? 0)),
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
  customPrimary?: string;
  customAccent?: string;
  customNeon?: string;
}): string {
  const species = getPetSpecies(pet.speciesId);
  const cols = getEffectivePetColors(species.id, pet);
  const stageNum = pet.stageOverride ?? getPetStageInfo(pet.petXp ?? 65).stage;
  const accId = normalizePetAccessoryId(pet.equippedAccessory);

  const aura =
    stageNum >= 3
      ? `<circle cx="50" cy="54" r="44" fill="none" stroke="${cols.neon}" stroke-width="2" stroke-dasharray="7 4" opacity="0.9"/>
         <circle cx="50" cy="54" r="40" fill="none" stroke="${cols.accent}" stroke-width="1.2" opacity="0.5"/>`
      : '';

  let silhouette = '';
  switch (species.id) {
    case 'cerberus':
      silhouette = `<polygon points="18,46 14,18 33,34" fill="${cols.primary}" stroke="#fff" stroke-width="1.2"/>
        <polygon points="82,46 86,18 67,34" fill="${cols.primary}" stroke="#fff" stroke-width="1.2"/>
        <polygon points="30,24 50,15 70,24 76,56 64,78 50,84 36,78 24,56" fill="#0f172a" stroke="${cols.neon}" stroke-width="2"/>
        <path d="M28 42 L40 48 L32 58 Z M72 42 L60 48 L68 58 Z" fill="${cols.primary}"/>`;
      break;
    case 'trex':
      silhouette = `<polygon points="22,32 38,16 66,18 82,36 74,64 60,82 32,78 22,56" fill="#1c1917" stroke="${cols.accent}" stroke-width="2.2"/>
        <polygon points="36,16 42,8 48,17 55,9 61,18" fill="${cols.accent}"/>`;
      break;
    case 'basilisk':
      silhouette = `<polygon points="50,14 82,36 72,72 50,86 28,72 18,36" fill="#052e16" stroke="${cols.neon}" stroke-width="2.2"/>
        <polygon points="16,42 8,28 28,32 M84,42 92,28 72,32" fill="${cols.accent}"/>`;
      break;
    case 'raptor':
      silhouette = `<polygon points="14,40 30,22 50,16 70,22 86,40 68,78 50,84 32,78" fill="#082f49" stroke="${cols.neon}" stroke-width="2"/>
        <polygon points="44,54 50,74 56,54" fill="${cols.accent}"/>`;
      break;
    case 'kraken':
      silhouette = `<path d="M26,48 C22,20 78,20 74,48 L82,78 L66,68 L58,84 L50,70 L42,84 L34,68 L18,78 Z" fill="#0c4a6e" stroke="${cols.neon}" stroke-width="2"/>`;
      break;
    case 'wyvern':
    case 'hydra':
      silhouette = `<polygon points="8,24 30,36 22,60" fill="${cols.primary}" stroke="${cols.accent}" stroke-width="1.3"/>
        <polygon points="92,24 70,36 78,60" fill="${cols.primary}" stroke="${cols.accent}" stroke-width="1.3"/>
        <polygon points="30,26 50,14 70,26 72,60 50,84 28,60" fill="#0f172a" stroke="${cols.accent}" stroke-width="2"/>`;
      break;
    case 'phoenix':
    case 'griffin':
      silhouette = `<polygon points="6,18 32,34 18,64" fill="${cols.primary}" stroke="${cols.neon}" stroke-width="1.6"/>
        <polygon points="94,18 68,34 82,64" fill="${cols.primary}" stroke="${cols.neon}" stroke-width="1.6"/>
        <polygon points="32,26 50,12 68,26 72,58 50,82 28,58" fill="${cols.primary}" stroke="${cols.accent}" stroke-width="2"/>`;
      break;
    case 'kitsune':
      silhouette = `<polygon points="22,42 16,12 40,28" fill="${cols.primary}" stroke="${cols.neon}" stroke-width="1.8"/>
        <polygon points="78,42 84,12 60,28" fill="${cols.primary}" stroke="${cols.neon}" stroke-width="1.8"/>
        <polygon points="26,32 50,22 74,32 76,58 50,84 24,58" fill="${cols.primary}" stroke="${cols.accent}" stroke-width="2"/>`;
      break;
    case 'golem':
      silhouette = `<polygon points="50,10 80,30 82,68 50,88 18,68 20,30" fill="${cols.primary}" stroke="${cols.neon}" stroke-width="2.4"/>
        <polygon points="34,26 50,16 66,26 50,40" fill="${cols.accent}" opacity="0.8"/>`;
      break;
    case 'pegasus':
      silhouette = `<polygon points="10,22 30,36 18,58" fill="${cols.accent}" opacity="0.85"/>
        <polygon points="90,22 70,36 82,58" fill="${cols.accent}" opacity="0.85"/>
        <polygon points="50,6 45,28 55,28" fill="${cols.neon}"/>
        <polygon points="28,32 50,22 72,32 68,72 50,84 32,72" fill="${cols.primary}" stroke="${cols.neon}" stroke-width="2"/>`;
      break;
    case 'mantis':
      silhouette = `<path d="M22,68 L10,36 L34,42 M78,68 L90,36 L66,42" fill="none" stroke="${cols.accent}" stroke-width="4" stroke-linecap="round"/>
        <polygon points="28,28 50,18 72,28 60,82 40,82" fill="${cols.primary}" stroke="${cols.neon}" stroke-width="2"/>`;
      break;
    case 'yeti':
      silhouette = `<polygon points="22,30 34,14 66,14 78,30 82,68 64,84 36,84 18,68" fill="${cols.primary}" stroke="${cols.accent}" stroke-width="2.4"/>`;
      break;
    case 'shark':
      silhouette = `<polygon points="50,12 62,32 82,48 68,78 50,84 32,78 18,48 38,32" fill="#0f172a" stroke="${cols.neon}" stroke-width="2.2"/>
        <path d="M26 58 L36 62 M74 58 L64 62 M28 65 L37 68 M72 65 L63 68" stroke="${cols.accent}" stroke-width="2"/>`;
      break;
    case 'scorpion':
      silhouette = `<path d="M50,12 C76,12 80,32 62,40" fill="none" stroke="${cols.accent}" stroke-width="5" stroke-linecap="round"/>
        <polygon points="62,38 56,30 68,32" fill="#ef4444"/>
        <polygon points="24,36 50,24 76,36 74,70 50,84 26,70" fill="#1e1b4b" stroke="${cols.neon}" stroke-width="2"/>`;
      break;
    case 'leviathan':
      silhouette = `<path d="M22,38 C20,16 80,16 78,38 L70,74 C56,88 44,88 30,74 Z" fill="${cols.primary}" stroke="${cols.neon}" stroke-width="2.2"/>
        <polygon points="34,20 42,8 50,18 58,8 66,20" fill="${cols.accent}"/>`;
      break;
    case 'anubis':
      silhouette = `<polygon points="26,42 22,8 40,28" fill="${cols.primary}" stroke="${cols.accent}" stroke-width="1.8"/>
        <polygon points="74,42 78,8 60,28" fill="${cols.primary}" stroke="${cols.accent}" stroke-width="1.8"/>
        <circle cx="50" cy="20" r="10" fill="none" stroke="${cols.neon}" stroke-width="2"/>
        <polygon points="30,30 50,22 70,30 64,80 50,86 36,80" fill="${cols.primary}" stroke="${cols.accent}" stroke-width="2"/>`;
      break;
    case 'fenrir':
      silhouette = `<polygon points="20,44 16,14 38,30" fill="${cols.primary}" stroke="${cols.neon}" stroke-width="1.6"/>
        <polygon points="80,44 84,14 62,30" fill="${cols.primary}" stroke="${cols.neon}" stroke-width="1.6"/>
        <polygon points="28,28 50,18 72,28 76,60 50,84 24,60" fill="#0c4a6e" stroke="${cols.accent}" stroke-width="2.2"/>`;
      break;
    case 'valkyr':
      silhouette = `<polygon points="8,16 32,34 16,62" fill="${cols.accent}" opacity="0.88"/>
        <polygon points="92,16 68,34 84,62" fill="${cols.accent}" opacity="0.88"/>
        <polygon points="32,24 50,12 68,24 68,72 50,84 32,72" fill="${cols.primary}" stroke="${cols.neon}" stroke-width="2"/>`;
      break;
    case 'behemoth':
      silhouette = `<path d="M22,34 C10,16 24,10 34,26 M78,34 C90,16 76,10 66,26" fill="none" stroke="${cols.accent}" stroke-width="5" stroke-linecap="round"/>
        <polygon points="24,28 50,18 76,28 82,68 50,86 18,68" fill="${cols.primary}" stroke="${cols.neon}" stroke-width="2.4"/>`;
      break;
    case 'specter':
      silhouette = `<path d="M24,78 C20,34 32,14 50,14 C68,14 80,34 76,78 L64,70 L50,84 L36,70 Z" fill="${cols.primary}" stroke="${cols.neon}" stroke-width="2.2"/>`;
      break;
    case 'tiger':
    case 'panther':
    default:
      silhouette = `<polygon points="22,38 24,18 42,30" fill="${cols.primary}" stroke="${cols.neon}" stroke-width="1.5"/>
        <polygon points="78,38 76,18 58,30" fill="${cols.primary}" stroke="${cols.neon}" stroke-width="1.5"/>
        <polygon points="28,30 50,22 72,30 76,60 58,82 42,82 24,60" fill="#0f172a" stroke="${cols.neon}" stroke-width="2.2"/>
        <path d="M30 44 L40 46 M70 44 L60 46" stroke="${cols.accent}" stroke-width="2.4" stroke-linecap="round"/>`;
      break;
  }

  const eyes = `<polygon points="33,44 46,48 44,53 34,50" fill="${cols.neon}"/>
    <polygon points="67,44 54,48 56,53 66,50" fill="${cols.neon}"/>
    <circle cx="41" cy="49" r="1.5" fill="#ffffff"/>
    <circle cx="59" cy="49" r="1.5" fill="#ffffff"/>`;

  const jaws = `<path d="M37 64 L50 61 L63 64 L59 73 L41 73 Z" fill="#020617" stroke="${cols.accent}" stroke-width="1.2"/>
    <polygon points="40,64 43,71 46,64" fill="#ffffff"/>
    <polygon points="54,64 57,71 60,64" fill="#ffffff"/>
    <polygon points="47,63 50,69 53,63" fill="#e2e8f0"/>`;

  let accSvg = '';
  if (accId === 'apex-crown' || (stageNum === 4 && accId === 'none')) {
    accSvg = `<polygon points="33,24 39,10 46,19 50,6 54,19 61,10 67,24" fill="#facc15" stroke="#ea580c" stroke-width="1.4"/>`;
  } else if (accId === 'inferno-halo' || accId === 'thunder-aura') {
    accSvg = `<ellipse cx="50" cy="14" rx="19" ry="4.5" fill="none" stroke="${accId === 'thunder-aura' ? '#facc15' : '#f97316'}" stroke-width="3"/><ellipse cx="50" cy="14" rx="19" ry="4.5" fill="none" stroke="#fff" stroke-width="1"/>`;
  } else if (accId === 'fang-mask') {
    accSvg = `<polygon points="33,61 50,56 67,61 63,79 50,85 37,79" fill="#991b1b" opacity="0.88" stroke="#f43f5e" stroke-width="1.5"/>
      <polygon points="39,65 43,75 46,65 M54,65 57,75 61,65" fill="#fff"/>`;
  } else if (accId === 'obsidian-spikes') {
    accSvg = `<polygon points="18,52 8,44 20,62 M82,52 92,44 80,62 M24,70 12,76 28,78 M76,70 88,76 72,78" fill="#0f172a" stroke="${cols.neon}" stroke-width="1.3"/>`;
  } else if (accId === 'laser-scanner') {
    accSvg = `<rect x="51" y="42" width="19" height="12" rx="3" fill="rgba(239,68,68,0.45)" stroke="#ef4444" stroke-width="1.8"/><circle cx="60" cy="48" r="2.2" fill="#fef08a"/>`;
  } else if (accId === 'plasma-horn') {
    accSvg = `<polygon points="50,24 44,4 56,4" fill="#22d3ee" stroke="#ffffff" stroke-width="1.2"/>`;
  } else if (accId === 'samurai-helm') {
    accSvg = `<path d="M24,28 L50,12 L76,28 L72,34 L28,34 Z" fill="#1e293b" stroke="#facc15" stroke-width="1.6"/><path d="M40,22 L50,6 L60,22" fill="none" stroke="#facc15" stroke-width="2"/>`;
  } else if (accId === 'cyber-wings') {
    accSvg = `<polygon points="6,30 26,42 14,66" fill="${cols.neon}" opacity="0.55"/><polygon points="94,30 74,42 86,66" fill="${cols.neon}" opacity="0.55"/>`;
  } else if (accId === 'twin-blades') {
    accSvg = `<line x1="12" y1="86" x2="88" y2="12" stroke="#e2e8f0" stroke-width="3"/><line x1="88" y1="86" x2="12" y2="12" stroke="#e2e8f0" stroke-width="3"/>`;
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
    <defs>
      <radialGradient id="apexbg" cx="50%" cy="45%" r="58%">
        <stop offset="0%" stop-color="${cols.neon}" stop-opacity="0.42"/>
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
