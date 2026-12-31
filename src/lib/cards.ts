// Special Animals ("Apex Fauna") Collectible Card System
// 5 themed packs (100 coins -> 6 cards per pack), 6 rarity tiers with near-impossible top odds,
// unique per-pack animal pools with rare crossover spawns, and local per-user binder persistence.

export type CardRarity =
  | 'common'
  | 'uncommon'
  | 'rare'
  | 'ultra-rare'
  | 'hyper-special'
  | 'legendary';

export type PackThemeId =
  | 'pack-apex-land'
  | 'pack-abyss-trench'
  | 'pack-sky-inferno'
  | 'pack-venom-bio'
  | 'pack-cosmic-vault';

export interface SpecialCard {
  id: string;
  code: string;
  name: string;
  species: string;
  element: 'Inferno' | 'Cyber' | 'Abyss' | 'Venom' | 'Storm' | 'Void';
  rarity: CardRarity;
  primaryPacks: PackThemeId[];
  atk: number;
  spd: number;
  iq: number;
  ability: string;
  lore: string;
  primaryColor: string;
  accentColor: string;
  silhouette: 'fang' | 'rex' | 'serpent' | 'wing' | 'krak' | 'arach' | 'horn' | 'cyber';
}

export interface CardPackDef {
  id: PackThemeId;
  name: string;
  tagline: string;
  costCoins: number;
  cardsPerPack: number;
  emoji: string;
  gradient: string;
  borderGlow: string;
}

export const CARD_PACK_COST = 100;
export const CARDS_PER_PACK = 6;

export const CARD_RARITY_META: Record<
  CardRarity,
  {
    label: string;
    oddsPercent: number;
    oddsLabel: string;
    badgeClass: string;
    frameBorder: string;
    glowCss: string;
    order: number;
  }
> = {
  common: {
    label: 'Common',
    oddsPercent: 55.05,
    oddsLabel: '55.05%',
    badgeClass: 'bg-slate-700 text-slate-100 border-slate-500/60',
    frameBorder: '#64748b',
    glowCss: '0 0 14px rgba(100,116,139,0.4)',
    order: 1,
  },
  uncommon: {
    label: 'Uncommon',
    oddsPercent: 27.0,
    oddsLabel: '27.0%',
    badgeClass: 'bg-emerald-700 text-emerald-100 border-emerald-400/60',
    frameBorder: '#10b981',
    glowCss: '0 0 18px rgba(16,185,129,0.55)',
    order: 2,
  },
  rare: {
    label: 'Rare',
    oddsPercent: 12.0,
    oddsLabel: '12.0%',
    badgeClass: 'bg-sky-700 text-cyan-100 border-cyan-400/70',
    frameBorder: '#06b6d4',
    glowCss: '0 0 20px rgba(6,182,212,0.7)',
    order: 3,
  },
  'ultra-rare': {
    label: 'Ultra Rare',
    oddsPercent: 4.5,
    oddsLabel: '4.5%',
    badgeClass: 'bg-violet-700 text-fuchsia-100 border-fuchsia-400/80',
    frameBorder: '#a855f7',
    glowCss: '0 0 24px rgba(168,85,247,0.8)',
    order: 4,
  },
  'hyper-special': {
    label: 'Hyper Special',
    oddsPercent: 1.2,
    oddsLabel: '1.2%',
    badgeClass: 'bg-rose-700 text-rose-100 border-rose-400/90',
    frameBorder: '#f43f5e',
    glowCss: '0 0 28px rgba(244,63,94,0.9)',
    order: 5,
  },
  legendary: {
    label: 'Legendary',
    oddsPercent: 0.25,
    oddsLabel: '0.25% (Impossible)',
    badgeClass: 'bg-amber-600 text-amber-50 border-yellow-300',
    frameBorder: '#fbbf24',
    glowCss: '0 0 34px rgba(251,191,36,0.95)',
    order: 6,
  },
};

export const CARD_PACKS: CardPackDef[] = [
  {
    id: 'pack-apex-land',
    name: 'Apex Predators Pack',
    tagline: 'Razor fangs, armored beasts & cyber raptors',
    costCoins: 100,
    cardsPerPack: 6,
    emoji: '🦖',
    gradient: 'from-rose-700 via-red-800 to-slate-950',
    borderGlow: '#f43f5e',
  },
  {
    id: 'pack-abyss-trench',
    name: 'Abyssal Trench Pack',
    tagline: 'Deep-sea leviathans, cyber sharks & krakens',
    costCoins: 100,
    cardsPerPack: 6,
    emoji: '🦈',
    gradient: 'from-cyan-700 via-blue-900 to-slate-950',
    borderGlow: '#22d3ee',
  },
  {
    id: 'pack-sky-inferno',
    name: 'Sky & Inferno Pack',
    tagline: 'Wyverns, plasma falcons & storm gryphons',
    costCoins: 100,
    cardsPerPack: 6,
    emoji: '🐉',
    gradient: 'from-amber-600 via-orange-800 to-slate-950',
    borderGlow: '#f59e0b',
  },
  {
    id: 'pack-venom-bio',
    name: 'Venom Bio-Lab Pack',
    tagline: 'Basilisks, volt scorpions & acid drakes',
    costCoins: 100,
    cardsPerPack: 6,
    emoji: '🦂',
    gradient: 'from-emerald-700 via-lime-900 to-slate-950',
    borderGlow: '#10b981',
  },
  {
    id: 'pack-cosmic-vault',
    name: 'Cosmic Mythic Vault',
    tagline: 'Void chimeras, quantum kitsune & apex gods',
    costCoins: 100,
    cardsPerPack: 6,
    emoji: '🌌',
    gradient: 'from-violet-700 via-fuchsia-900 to-slate-950',
    borderGlow: '#c084fc',
  },
];

export const SPECIAL_CARDS: SpecialCard[] = [
  // COMMON (14 distinct beasts across packs)
  { id: 'c-ash-hyena', code: 'AF-001', name: 'Ash Hyena', species: 'Cinder Stalker', element: 'Inferno', rarity: 'common', primaryPacks: ['pack-apex-land'], atk: 58, spd: 72, iq: 55, ability: 'Pack Ambush', lore: 'Hunts through volcanic ash clouds with thermal jaws.', primaryColor: '#dc2626', accentColor: '#fb923c', silhouette: 'fang' },
  { id: 'c-iron-boar', code: 'AF-002', name: 'Ironclad Boar', species: 'Tungsten Tusker', element: 'Cyber', rarity: 'common', primaryPacks: ['pack-apex-land'], atk: 68, spd: 46, iq: 49, ability: 'Tusk Ram', lore: 'Reinforced alloy tusks shatter fortified barriers.', primaryColor: '#475569', accentColor: '#94a3b8', silhouette: 'horn' },
  { id: 'c-steel-jackal', code: 'AF-003', name: 'Steel Jackal', species: 'Sprint Hound', element: 'Cyber', rarity: 'common', primaryPacks: ['pack-apex-land', 'pack-cosmic-vault'], atk: 61, spd: 78, iq: 64, ability: 'Laser Track', lore: 'Locks target signatures across 4 kilometers.', primaryColor: '#0284c7', accentColor: '#38bdf8', silhouette: 'fang' },
  { id: 'c-reef-barracuda', code: 'AF-004', name: 'Chrome Barracuda', species: 'Blade Swimmer', element: 'Abyss', rarity: 'common', primaryPacks: ['pack-abyss-trench'], atk: 62, spd: 82, iq: 50, ability: 'Fin Slice', lore: 'Strikes faster than sonar pulses can bounce.', primaryColor: '#0891b2', accentColor: '#67e8f9', silhouette: 'krak' },
  { id: 'c-trench-crab', code: 'AF-005', name: 'Armored King Crab', species: 'Pressure Tank', element: 'Abyss', rarity: 'common', primaryPacks: ['pack-abyss-trench'], atk: 66, spd: 38, iq: 57, ability: 'Hydraulic Pinch', lore: 'Carapace survives 1,000 atmospheres of pressure.', primaryColor: '#1d4ed8', accentColor: '#60a5fa', silhouette: 'arach' },
  { id: 'c-glass-eel', code: 'AF-006', name: 'Volt Moray', species: 'Shock Serpent', element: 'Abyss', rarity: 'common', primaryPacks: ['pack-abyss-trench', 'pack-venom-bio'], atk: 59, spd: 74, iq: 61, ability: 'Arc Bite', lore: 'Discharges 900V coils along abyssal vents.', primaryColor: '#0f766e', accentColor: '#2dd4bf', silhouette: 'serpent' },
  { id: 'c-cinder-hawk', code: 'AF-007', name: 'Cinder Kestrel', species: 'Ember Wing', element: 'Inferno', rarity: 'common', primaryPacks: ['pack-sky-inferno'], atk: 60, spd: 80, iq: 62, ability: 'Dive Spark', lore: 'Leaves burning contrails on supersonic stoops.', primaryColor: '#ea580c', accentColor: '#fde047', silhouette: 'wing' },
  { id: 'c-gust-owl', code: 'AF-008', name: 'Gale Barn-Owl', species: 'Silent Talon', element: 'Storm', rarity: 'common', primaryPacks: ['pack-sky-inferno'], atk: 56, spd: 77, iq: 75, ability: 'Zero-Noise Glide', lore: 'Strikes in total acoustic silence at midnight.', primaryColor: '#4338ca', accentColor: '#a5b4fc', silhouette: 'wing' },
  { id: 'c-spark-raven', code: 'AF-009', name: 'Static Raven', species: 'Wire Corvid', element: 'Storm', rarity: 'common', primaryPacks: ['pack-sky-inferno', 'pack-cosmic-vault'], atk: 57, spd: 76, iq: 82, ability: 'Signal Jam', lore: 'Steals enemy radar telemetry mid-flight.', primaryColor: '#312e81', accentColor: '#38bdf8', silhouette: 'wing' },
  { id: 'c-moss-komodo', code: 'AF-010', name: 'Blight Komodo', species: 'Acid Monitor', element: 'Venom', rarity: 'common', primaryPacks: ['pack-venom-bio'], atk: 67, spd: 54, iq: 58, ability: 'Corrosive Fang', lore: 'Bio-engineered scales melt obsidian armor.', primaryColor: '#15803d', accentColor: '#a3e635', silhouette: 'rex' },
  { id: 'c-thorn-mantis', code: 'AF-011', name: 'Razor Mantis', species: 'Scythe Insect', element: 'Venom', rarity: 'common', primaryPacks: ['pack-venom-bio'], atk: 69, spd: 73, iq: 60, ability: 'Twin Guillotine', lore: 'Twin forearm blades sever steel cables in one snap.', primaryColor: '#166534', accentColor: '#4ade80', silhouette: 'arach' },
  { id: 'c-neon-dart', code: 'AF-012', name: 'Neon Poison Frog', species: 'Toxin Hopper', element: 'Venom', rarity: 'common', primaryPacks: ['pack-venom-bio'], atk: 55, spd: 81, iq: 66, ability: 'Venom Leap', lore: 'Glowing dermal toxin paralyzes apex predators.', primaryColor: '#047857', accentColor: '#bef264', silhouette: 'arach' },
  { id: 'c-void-fox', code: 'AF-013', name: 'Dusk Lynx', species: 'Rift Stalker', element: 'Void', rarity: 'common', primaryPacks: ['pack-cosmic-vault'], atk: 63, spd: 79, iq: 68, ability: 'Phase Step', lore: 'Flickers between shadows before pouncing.', primaryColor: '#581c87', accentColor: '#e879f9', silhouette: 'fang' },
  { id: 'c-star-bat', code: 'AF-014', name: 'Nebula Bat', species: 'Echo Phantom', element: 'Void', rarity: 'common', primaryPacks: ['pack-cosmic-vault'], atk: 54, spd: 84, iq: 71, ability: 'Sonic Pulse', lore: 'Maps dark matter caverns with high-Q sonar.', primaryColor: '#4c1d95', accentColor: '#c084fc', silhouette: 'wing' },

  // UNCOMMON (11 distinct beasts)
  { id: 'u-razor-jaguar', code: 'AF-015', name: 'Razor Jaguar', species: 'Obsidian Cat', element: 'Cyber', rarity: 'uncommon', primaryPacks: ['pack-apex-land'], atk: 76, spd: 88, iq: 72, ability: 'Shadow Blitz', lore: 'Carbon-fiber claws slice armor like foil.', primaryColor: '#1e293b', accentColor: '#22d3ee', silhouette: 'fang' },
  { id: 'u-iron-rhino', code: 'AF-016', name: 'Titan Rhino', species: 'Siege Behemoth', element: 'Cyber', rarity: 'uncommon', primaryPacks: ['pack-apex-land'], atk: 85, spd: 58, iq: 60, ability: 'Reactor Charge', lore: 'Kinetic reactor horn leaves glowing craters.', primaryColor: '#334155', accentColor: '#f97316', silhouette: 'horn' },
  { id: 'u-abyss-ray', code: 'AF-017', name: 'Volt Manta', species: 'Plasma Glider', element: 'Abyss', rarity: 'uncommon', primaryPacks: ['pack-abyss-trench'], atk: 72, spd: 85, iq: 74, ability: 'EMP Wing', lore: 'Wingspan crackles with bio-electric arcs.', primaryColor: '#0369a1', accentColor: '#22d3ee', silhouette: 'krak' },
  { id: 'u-frost-orca', code: 'AF-018', name: 'Glacier Orca', species: 'Cryo Apex', element: 'Abyss', rarity: 'uncommon', primaryPacks: ['pack-abyss-trench'], atk: 82, spd: 79, iq: 84, ability: 'Ice Breach', lore: 'Shatters 3-meter polar shelves from below.', primaryColor: '#0f172a', accentColor: '#7dd3fc', silhouette: 'krak' },
  { id: 'u-plasma-falcon', code: 'AF-019', name: 'Plasma Falcon', species: 'Mach Hunter', element: 'Storm', rarity: 'uncommon', primaryPacks: ['pack-sky-inferno'], atk: 75, spd: 93, iq: 77, ability: 'Sonic Boom', lore: 'Breaks Mach 2 diving through thunderheads.', primaryColor: '#1d4ed8', accentColor: '#fbbf24', silhouette: 'wing' },
  { id: 'u-magma-drake', code: 'AF-020', name: 'Magma Drake', species: 'Basalt Wyrm', element: 'Inferno', rarity: 'uncommon', primaryPacks: ['pack-sky-inferno', 'pack-apex-land'], atk: 83, spd: 68, iq: 70, ability: 'Core Breath', lore: 'Molten ribs glow through cracked volcanic hide.', primaryColor: '#b91c1c', accentColor: '#fde047', silhouette: 'rex' },
  { id: 'u-emerald-viper', code: 'AF-021', name: 'Emerald Viper', species: 'Laser Fang', element: 'Venom', rarity: 'uncommon', primaryPacks: ['pack-venom-bio'], atk: 78, spd: 84, iq: 76, ability: 'Neuro Strike', lore: 'Twin thermal pits lock on heartbeat rhythms.', primaryColor: '#059669', accentColor: '#a3e635', silhouette: 'serpent' },
  { id: 'u-obsidian-spider', code: 'AF-022', name: 'Obsidian Widow', species: 'Cyber Arachnid', element: 'Venom', rarity: 'uncommon', primaryPacks: ['pack-venom-bio'], atk: 74, spd: 81, iq: 80, ability: 'Laser Web', lore: 'Spins mono-molecular threads sharper than glass.', primaryColor: '#111827', accentColor: '#f43f5e', silhouette: 'arach' },
  { id: 'u-titan-gorilla', code: 'AF-023', name: 'Apex Silverback', species: 'Shock Titan', element: 'Cyber', rarity: 'uncommon', primaryPacks: ['pack-venom-bio', 'pack-apex-land'], atk: 86, spd: 66, iq: 82, ability: 'Seismic Slam', lore: 'Hydraulic knuckles trigger localized tremors.', primaryColor: '#27272a', accentColor: '#10b981', silhouette: 'horn' },
  { id: 'u-rift-wolf', code: 'AF-024', name: 'Astral Timberwolf', species: 'Star Fang', element: 'Void', rarity: 'uncommon', primaryPacks: ['pack-cosmic-vault'], atk: 79, spd: 86, iq: 78, ability: 'Moon Howl', lore: 'Howl bends radio waves across star clusters.', primaryColor: '#3730a3', accentColor: '#38bdf8', silhouette: 'fang' },
  { id: 'u-chrono-stag', code: 'AF-025', name: 'Bramble Monarch', species: 'Crystal Antler', element: 'Void', rarity: 'uncommon', primaryPacks: ['pack-cosmic-vault'], atk: 73, spd: 80, iq: 85, ability: 'Prism Gore', lore: 'Antlers refract pure plasma beams.', primaryColor: '#6d28d9', accentColor: '#f472b6', silhouette: 'horn' },

  // RARE (9 distinct beasts)
  { id: 'r-cyber-raptor', code: 'AF-026', name: 'Cyber Raptor', species: 'Mecha Deinonychus', element: 'Cyber', rarity: 'rare', primaryPacks: ['pack-apex-land'], atk: 87, spd: 94, iq: 85, ability: 'Hyper Talon', lore: 'Titanium tendons built for ruthless pursuit.', primaryColor: '#0f172a', accentColor: '#06b6d4', silhouette: 'cyber' },
  { id: 'r-shadow-panther', code: 'AF-027', name: 'Shadow Panther', species: 'Void Feline', element: 'Void', rarity: 'rare', primaryPacks: ['pack-apex-land', 'pack-cosmic-vault'], atk: 85, spd: 95, iq: 86, ability: 'Night Vanish', lore: 'Stealth fur absorbs 99.9% of ambient light.', primaryColor: '#1e1b4b', accentColor: '#a855f7', silhouette: 'fang' },
  { id: 'r-great-white', code: 'AF-028', name: 'Cyber Great White', species: 'Abyssal Cyborg', element: 'Abyss', rarity: 'rare', primaryPacks: ['pack-abyss-trench'], atk: 91, spd: 89, iq: 79, ability: 'Steel Jaws', lore: 'Chrome-plated jaws bite clean through hull armor.', primaryColor: '#0c4a6e', accentColor: '#22d3ee', silhouette: 'cyber' },
  { id: 'r-hydra-eel', code: 'AF-029', name: 'Bioluminescent Hydra', species: 'Triple Serpent', element: 'Abyss', rarity: 'rare', primaryPacks: ['pack-abyss-trench'], atk: 88, spd: 82, iq: 83, ability: 'Tri-Vortex', lore: 'Three glowing heads coordinate split-second strikes.', primaryColor: '#065f46', accentColor: '#34d399', silhouette: 'serpent' },
  { id: 'r-storm-roc', code: 'AF-030', name: 'Thunder Roc', species: 'Tempest Raptor', element: 'Storm', rarity: 'rare', primaryPacks: ['pack-sky-inferno'], atk: 86, spd: 92, iq: 81, ability: 'Lightning Wing', lore: 'Every wingbeat summons cloud-to-ground bolts.', primaryColor: '#1e3a8a', accentColor: '#fde047', silhouette: 'wing' },
  { id: 'r-solar-gryphon', code: 'AF-031', name: 'Solar Gryphon', species: 'Sun Sovereign', element: 'Inferno', rarity: 'rare', primaryPacks: ['pack-sky-inferno'], atk: 89, spd: 88, iq: 87, ability: 'Flare Dive', lore: 'Armored lion-eagle forged in solar coronas.', primaryColor: '#b45309', accentColor: '#fef08a', silhouette: 'wing' },
  { id: 'r-volt-scorpion', code: 'AF-032', name: 'Volt Scorpion', species: 'Arc Arachnid', element: 'Venom', rarity: 'rare', primaryPacks: ['pack-venom-bio'], atk: 88, spd: 83, iq: 84, ability: 'Plasma Stinger', lore: 'Twin-barbed tail fires 50kV venom bolts.', primaryColor: '#14532d', accentColor: '#bef264', silhouette: 'arach' },
  { id: 'r-venom-basilisk', code: 'AF-033', name: 'Venom Basilisk', species: 'Acid King', element: 'Venom', rarity: 'rare', primaryPacks: ['pack-venom-bio'], atk: 90, spd: 85, iq: 86, ability: 'Gaze Melt', lore: 'Emerald hood flares before paralyzing prey.', primaryColor: '#064e3b', accentColor: '#4ade80', silhouette: 'serpent' },
  { id: 'r-quantum-kitsune', code: 'AF-034', name: 'Quantum Kitsune', species: 'Nine-Tail Glitch', element: 'Void', rarity: 'rare', primaryPacks: ['pack-cosmic-vault'], atk: 84, spd: 91, iq: 94, ability: '9-Phase Mirage', lore: 'Projects nine solid holographic decoys at once.', primaryColor: '#701a75', accentColor: '#f472b6', silhouette: 'fang' },

  // ULTRA RARE (6 distinct beasts - 4.5%)
  { id: 'ur-bloodfang-tiger', code: 'AF-035', name: 'Bloodfang Saber-Tiger', species: 'Crimson Apex', element: 'Inferno', rarity: 'ultra-rare', primaryPacks: ['pack-apex-land'], atk: 95, spd: 93, iq: 88, ability: 'Crimson Rend', lore: 'Obsidian-and-crimson saber fangs pierce reinforced mechs.', primaryColor: '#7f1d1d', accentColor: '#fb7185', silhouette: 'fang' },
  { id: 'ur-abyssal-kraken', code: 'AF-036', name: 'Abyssal Kraken', species: 'Trench Titan', element: 'Abyss', rarity: 'ultra-rare', primaryPacks: ['pack-abyss-trench'], atk: 96, spd: 79, iq: 92, ability: 'Maelstrom Crush', lore: 'Eight colossal tentacles drag dreadnoughts into the void.', primaryColor: '#082f49', accentColor: '#38bdf8', silhouette: 'krak' },
  { id: 'ur-infernal-wyvern', code: 'AF-037', name: 'Infernal Wyvern', species: 'Hellfire Dragon', element: 'Inferno', rarity: 'ultra-rare', primaryPacks: ['pack-sky-inferno'], atk: 96, spd: 90, iq: 89, ability: 'Nova Scourge', lore: 'Magma-veined wings turn night skies molten gold.', primaryColor: '#991b1b', accentColor: '#fbbf24', silhouette: 'wing' },
  { id: 'ur-plague-leviathan', code: 'AF-038', name: 'Bio-Titan Hydra', species: 'Mutant King', element: 'Venom', rarity: 'ultra-rare', primaryPacks: ['pack-venom-bio'], atk: 94, spd: 86, iq: 90, ability: 'Toxic Overdrive', lore: 'Self-regenerating venom beast immune to all fire.', primaryColor: '#022c22', accentColor: '#a3e635', silhouette: 'serpent' },
  { id: 'ur-void-chimera', code: 'AF-039', name: 'Void Chimera', species: 'Tri-Beast Anomaly', element: 'Void', rarity: 'ultra-rare', primaryPacks: ['pack-cosmic-vault'], atk: 95, spd: 91, iq: 93, ability: 'RiftRoar', lore: 'Lion, dragon, and serpent fused inside a black hole.', primaryColor: '#3b0764', accentColor: '#e879f9', silhouette: 'cyber' },
  { id: 'ur-obsidian-rex', code: 'AF-040', name: 'Obsidian T-Rex', species: 'Dread Tyrant', element: 'Inferno', rarity: 'ultra-rare', primaryPacks: ['pack-apex-land', 'pack-sky-inferno'], atk: 98, spd: 81, iq: 85, ability: 'Extinction Jaw', lore: 'Crowned with volcanic glass spikes and seismic footsteps.', primaryColor: '#18181b', accentColor: '#f43f5e', silhouette: 'rex' },

  // HYPER SPECIAL (4 distinct beasts - 1.2%)
  { id: 'hs-hellhound-cerberus', code: 'AF-041', name: 'Hellhound Cerberus', species: 'Tri-Headed Guardian', element: 'Inferno', rarity: 'hyper-special', primaryPacks: ['pack-apex-land', 'pack-sky-inferno'], atk: 99, spd: 94, iq: 92, ability: 'Threefold Hellfire', lore: 'Three cybernetic hound skulls breathing blue plasma.', primaryColor: '#450a0a', accentColor: '#ef4444', silhouette: 'fang' },
  { id: 'hs-leviathan-mecha', code: 'AF-042', name: 'Mecha-Leviathan', species: 'Dread Sea Emperor', element: 'Abyss', rarity: 'hyper-special', primaryPacks: ['pack-abyss-trench'], atk: 98, spd: 92, iq: 95, ability: 'Tsunami Railgun', lore: 'Orbital hydro-cannon embedded in armored leviathan jaws.', primaryColor: '#020617', accentColor: '#22d3ee', silhouette: 'cyber' },
  { id: 'hs-toxic-emperors', code: 'AF-043', name: 'Apex Chronoscorp', species: 'Bio-Mech Sovereign', element: 'Venom', rarity: 'hyper-special', primaryPacks: ['pack-venom-bio'], atk: 97, spd: 95, iq: 96, ability: 'Chrono Venom', lore: 'Freezes enemy reflexes in time before the strike lands.', primaryColor: '#052e16', accentColor: '#4ade80', silhouette: 'arach' },
  { id: 'hs-astral-pegasus', code: 'AF-044', name: 'Supernova Gryphon-X', species: 'Starlight Warbeast', element: 'Storm', rarity: 'hyper-special', primaryPacks: ['pack-cosmic-vault', 'pack-sky-inferno'], atk: 97, spd: 99, iq: 94, ability: 'Photon Dive', lore: 'Wings woven from collapsed neutron stars.', primaryColor: '#1e1b4b', accentColor: '#38bdf8', silhouette: 'wing' },

  // LEGENDARY (4 nearly impossible beasts - 0.25%)
  { id: 'leg-omega-rex', code: 'AF-045', name: 'OMEGA-REX PRIME', species: 'Sovereign Extinction Beast', element: 'Inferno', rarity: 'legendary', primaryPacks: ['pack-apex-land', 'pack-sky-inferno'], atk: 100, spd: 96, iq: 98, ability: 'CORE ANNIHILATION', lore: 'Only 1 in 400 packs reveals the molten gold Apex Sovereign.', primaryColor: '#09090b', accentColor: '#fbbf24', silhouette: 'rex' },
  { id: 'leg-leviathan-zero', code: 'AF-046', name: 'ABYSSAL ZERO', species: 'Primordial Void Leviathan', element: 'Abyss', rarity: 'legendary', primaryPacks: ['pack-abyss-trench', 'pack-venom-bio'], atk: 100, spd: 97, iq: 99, ability: 'SINGULARITY MAW', lore: 'Swallows storms whole from the bottom of the universe.', primaryColor: '#020617', accentColor: '#22d3ee', silhouette: 'krak' },
  { id: 'leg-ouroboros', code: 'AF-047', name: 'PARADOX OUROBOROS', species: 'Infinite Venom Serpent', element: 'Venom', rarity: 'legendary', primaryPacks: ['pack-venom-bio', 'pack-cosmic-vault'], atk: 99, spd: 99, iq: 100, ability: 'ETERNAL LOOP', lore: 'Coils around reality itself with crystalline venom.', primaryColor: '#064e3b', accentColor: '#facc15', silhouette: 'serpent' },
  { id: 'leg-singularity-dragon', code: 'AF-048', name: 'SINGULARITY BAHAMUT', species: 'Cosmic God-Beast', element: 'Void', rarity: 'legendary', primaryPacks: ['pack-cosmic-vault'], atk: 100, spd: 100, iq: 100, ability: 'SUPERNOVA ECLIPSE', lore: 'The mythical apex creature of MADSSLAB.', primaryColor: '#1e1b4b', accentColor: '#fde047', silhouette: 'cyber' },
];

const COLLECTION_KEY_PREFIX = 'madss_cards_collection_v1_';

export interface OwnedCardRecord {
  cardId: string;
  count: number;
  firstPulledAtMs: number;
}

export interface CardCollectionState {
  owned: Record<string, OwnedCardRecord>;
  packsOpened: number;
  totalPulled: number;
}

export interface PulledCardResult {
  card: SpecialCard;
  isNew: boolean;
  newCount: number;
}

export function loadCardCollection(uid: string): CardCollectionState {
  const empty: CardCollectionState = { owned: {}, packsOpened: 0, totalPulled: 0 };
  if (!uid || typeof window === 'undefined') return empty;
  try {
    const raw = window.localStorage.getItem(`${COLLECTION_KEY_PREFIX}${uid}`);
    if (!raw) return empty;
    const parsed = JSON.parse(raw) as Partial<CardCollectionState>;
    return {
      owned: parsed.owned && typeof parsed.owned === 'object' ? parsed.owned : {},
      packsOpened: Number(parsed.packsOpened ?? 0),
      totalPulled: Number(parsed.totalPulled ?? 0),
    };
  } catch {
    return empty;
  }
}

export function saveCardCollection(uid: string, state: CardCollectionState): void {
  if (!uid || typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(`${COLLECTION_KEY_PREFIX}${uid}`, JSON.stringify(state));
  } catch {
    // ignore quota error
  }
}

function rollCardRarity(): CardRarity {
  const r = Math.random() * 100;
  // Impossible top odds:
  // 0.00 - 0.25 => Legendary (0.25%)
  // 0.25 - 1.45 => Hyper Special (1.20%)
  // 1.45 - 5.95 => Ultra Rare (4.50%)
  // 5.95 - 17.95 => Rare (12.00%)
  // 17.95 - 44.95 => Uncommon (27.00%)
  // 44.95 - 100.00 => Common (55.05%)
  if (r < 0.25) return 'legendary';
  if (r < 1.45) return 'hyper-special';
  if (r < 5.95) return 'ultra-rare';
  if (r < 17.95) return 'rare';
  if (r < 44.95) return 'uncommon';
  return 'common';
}

function pickCardForPackAndRarity(packId: PackThemeId, rarity: CardRarity, alreadyInPack: Set<string>): SpecialCard {
  const ofRarity = SPECIAL_CARDS.filter((c) => c.rarity === rarity);
  const packPrimary = ofRarity.filter((c) => c.primaryPacks.includes(packId));
  // 84% chance from this pack's unique animal pool, 16% chance rare crossover from another biome!
  const usePackPool = packPrimary.length > 0 && Math.random() < 0.84;
  const basePool = usePackPool ? packPrimary : ofRarity;
  const nonDup = basePool.filter((c) => !alreadyInPack.has(c.id));
  const finalPool = nonDup.length > 0 ? nonDup : basePool.length > 0 ? basePool : SPECIAL_CARDS;
  return finalPool[Math.floor(Math.random() * finalPool.length)];
}

export function openCardPack(uid: string, packId: PackThemeId): {
  pulls: PulledCardResult[];
  collection: CardCollectionState;
} {
  const prev = loadCardCollection(uid);
  const nextOwned: Record<string, OwnedCardRecord> = { ...prev.owned };
  const pulls: PulledCardResult[] = [];
  const usedInPack = new Set<string>();
  const now = Date.now();

  for (let i = 0; i < CARDS_PER_PACK; i++) {
    const rarity = rollCardRarity();
    const card = pickCardForPackAndRarity(packId, rarity, usedInPack);
    usedInPack.add(card.id);
    const cur = nextOwned[card.id];
    const isNew = !cur;
    const newCount = (cur?.count ?? 0) + 1;
    nextOwned[card.id] = {
      cardId: card.id,
      count: newCount,
      firstPulledAtMs: cur?.firstPulledAtMs ?? now,
    };
    pulls.push({ card, isNew, newCount });
  }

  // Sort showcase with highest rarity pull last for dramatic pack climax, or display cleanly
  const nextState: CardCollectionState = {
    owned: nextOwned,
    packsOpened: prev.packsOpened + 1,
    totalPulled: prev.totalPulled + pulls.length,
  };
  saveCardCollection(uid, nextState);
  return { pulls, collection: nextState };
}

export function buildSpecialCardSvg(card: SpecialCard): string {
  const p = card.primaryColor;
  const a = card.accentColor;
  const isTop = card.rarity === 'legendary' || card.rarity === 'hyper-special';
  const meta = CARD_RARITY_META[card.rarity];

  let crestSvg = '';
  switch (card.silhouette) {
    case 'rex':
      crestSvg = `
        <path d="M26 76 L38 40 L54 24 L82 28 L88 44 L66 48 L80 56 L62 66 L54 84 Z" fill="${p}" stroke="${a}" stroke-width="2.6"/>
        <polygon points="66,35 76,33 73,41" fill="#fff"/>
        <polygon points="68,47 72,53 76,47" fill="#fff"/>
        <polygon points="75,47 79,53 83,47" fill="#fff"/>
        <circle cx="58" cy="34" r="3.4" fill="${a}"/>
      `;
      break;
    case 'fang':
      crestSvg = `
        <polygon points="24,48 34,20 48,36 62,36 76,20 86,48 76,78 55,88 34,78" fill="${p}" stroke="${a}" stroke-width="2.6"/>
        <polygon points="40,50 49,54 42,58" fill="${a}"/>
        <polygon points="70,50 61,54 68,58" fill="${a}"/>
        <polygon points="42,68 46,84 50,68" fill="#ffffff"/>
        <polygon points="60,68 64,84 68,68" fill="#ffffff"/>
      `;
      break;
    case 'serpent':
      crestSvg = `
        <path d="M30 84 Q24 52 44 36 Q55 20 68 34 Q86 50 78 82 Q64 70 55 78 Q44 70 30 84 Z" fill="${p}" stroke="${a}" stroke-width="2.6"/>
        <circle cx="48" cy="45" r="3.5" fill="${a}"/>
        <circle cx="62" cy="45" r="3.5" fill="${a}"/>
        <path d="M55 58 L55 72 L50 78 M55 72 L60 78" stroke="#f43f5e" stroke-width="2.4" fill="none" stroke-linecap="round"/>
      `;
      break;
    case 'wing':
      crestSvg = `
        <path d="M16 42 L42 26 L55 44 L68 26 L94 42 L76 66 L55 86 L34 66 Z" fill="${p}" stroke="${a}" stroke-width="2.6"/>
        <polygon points="55,32 63,46 55,66 47,46" fill="${a}"/>
        <circle cx="51" cy="44" r="2.6" fill="#090d16"/>
        <circle cx="59" cy="44" r="2.6" fill="#090d16"/>
      `;
      break;
    case 'krak':
      crestSvg = `
        <ellipse cx="55" cy="42" rx="22" ry="20" fill="${p}" stroke="${a}" stroke-width="2.6"/>
        <path d="M36 56 Q22 74 30 88 M47 58 Q42 76 48 88 M63 58 Q68 76 62 88 M74 56 Q88 74 80 88" stroke="${a}" stroke-width="4" fill="none" stroke-linecap="round"/>
        <circle cx="46" cy="44" r="3.5" fill="${a}"/>
        <circle cx="64" cy="44" r="3.5" fill="${a}"/>
      `;
      break;
    case 'arach':
      crestSvg = `
        <circle cx="55" cy="54" r="18" fill="${p}" stroke="${a}" stroke-width="2.6"/>
        <path d="M38 46 L18 32 L14 48 M36 56 L16 62 L22 78 M72 46 L92 32 L96 48 M74 56 L94 62 L88 78" stroke="${a}" stroke-width="3.2" fill="none" stroke-linecap="round"/>
        <circle cx="49" cy="50" r="3" fill="${a}"/><circle cx="61" cy="50" r="3" fill="${a}"/>
      `;
      break;
    case 'horn':
      crestSvg = `
        <path d="M26 42 Q18 22 36 22 Q44 34 55 34 Q66 34 74 22 Q92 22 84 42 L78 78 L55 88 L32 78 Z" fill="${p}" stroke="${a}" stroke-width="2.6"/>
        <circle cx="45" cy="52" r="3.5" fill="${a}"/><circle cx="65" cy="52" r="3.5" fill="${a}"/>
        <rect x="46" y="66" width="18" height="6" rx="3" fill="${a}"/>
      `;
      break;
    case 'cyber':
    default:
      crestSvg = `
        <polygon points="55,18 88,38 82,76 55,90 28,76 22,38" fill="${p}" stroke="${a}" stroke-width="2.8"/>
        <polygon points="34,48 52,44 50,55 36,55" fill="${a}"/>
        <polygon points="76,48 58,44 60,55 74,55" fill="${a}"/>
        <path d="M40 68 L55 74 L70 68" stroke="#ffffff" stroke-width="2.5" fill="none"/>
      `;
      break;
  }

  const holoLines = isTop
    ? `<line x1="10" y1="15" x2="100" y2="95" stroke="${a}" stroke-width="1.2" opacity="0.32"/><line x1="100" y1="15" x2="10" y2="95" stroke="${a}" stroke-width="1.2" opacity="0.28"/>`
    : '';

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 110 110">
    <defs>
      <radialGradient id="g" cx="50%" cy="45%" r="58%">
        <stop offset="0%" stop-color="${a}" stop-opacity="0.48"/>
        <stop offset="65%" stop-color="${p}" stop-opacity="0.3"/>
        <stop offset="100%" stop-color="#040711" stop-opacity="1"/>
      </radialGradient>
    </defs>
    <rect width="110" height="110" rx="14" fill="#050814" stroke="${meta.frameBorder}" stroke-width="3"/>
    <rect x="4" y="4" width="102" height="102" rx="11" fill="url(#g)"/>
    ${holoLines}
    <circle cx="55" cy="54" r="40" fill="none" stroke="${a}" stroke-width="1.2" stroke-dasharray="4 4" opacity="0.55"/>
    ${crestSvg}
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
