// 50 purchasable Profile Entry Animations & Emotes unlocked in Shop -> Entry FX
// Every ID is slug-safe (^[a-z0-9-]+$, <= 40 chars) for strict Firestore validation.

export interface EntryAnimationDef {
  id: string;
  name: string;
  description: string;
  group: 'Kinetic' | 'Cyber' | 'Cosmic' | 'Elemental' | 'Royal';
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
  price: number;
  emoji: string;
  previewClass: string;
  animClass: string;
  accentBadge: string;
}

export const ENTRY_ANIMATIONS: EntryAnimationDef[] = [
  // 10 Kinetic Combat Entries
  { id: 'entry-glide-up', name: 'Phantom Rise', description: 'Stealth upward shadow-blade reveal.', group: 'Kinetic', rarity: 'common', price: 25, emoji: '🗡️', previewClass: 'from-slate-900 to-cyan-500', animClass: 'madss-entry-glide-up', accentBadge: 'Phantom' },
  { id: 'entry-snap-drop', name: 'Meteor Impact', description: 'Heavy orbital slam onto the obsidian board.', group: 'Kinetic', rarity: 'common', price: 30, emoji: '☄️', previewClass: 'from-red-700 to-orange-500', animClass: 'madss-entry-snap-drop', accentBadge: 'Impact' },
  { id: 'entry-slide-left', name: 'Sonic Blitz Left', description: 'Supersonic razor wind slice arrival.', group: 'Kinetic', rarity: 'common', price: 30, emoji: '💨', previewClass: 'from-cyan-600 to-blue-700', animClass: 'madss-entry-slide-left', accentBadge: 'Blitz' },
  { id: 'entry-slide-right', name: 'Volt Dash Right', description: 'High-speed electric flank strike.', group: 'Kinetic', rarity: 'common', price: 30, emoji: '⚡', previewClass: 'from-indigo-700 to-cyan-500', animClass: 'madss-entry-slide-right', accentBadge: 'Dash' },
  { id: 'entry-elastic-pop', name: 'Shockwave Surge', description: 'Kinetic blast recoil lock-in.', group: 'Kinetic', rarity: 'rare', price: 45, emoji: '💥', previewClass: 'from-rose-600 to-amber-500', animClass: 'madss-entry-elastic-pop', accentBadge: 'Shock' },
  { id: 'entry-card-flip', name: 'Cyber Blade Flip', description: '3D tactical armor card flip arrival.', group: 'Kinetic', rarity: 'rare', price: 50, emoji: '🃏', previewClass: 'from-violet-700 to-cyan-600', animClass: 'madss-entry-card-flip', accentBadge: 'Blade Flip' },
  { id: 'entry-door-swing', name: 'Blast Vault Gate', description: 'Heavy armored steel vault gate breach.', group: 'Kinetic', rarity: 'rare', price: 55, emoji: '🛡️', previewClass: 'from-slate-800 to-cyan-500', animClass: 'madss-entry-door-swing', accentBadge: 'Breach' },
  { id: 'entry-rubber-snap', name: 'Hyper Recoil', description: 'Brutal ballistic snapback lock.', group: 'Kinetic', rarity: 'rare', price: 55, emoji: '🎯', previewClass: 'from-amber-500 to-red-600', animClass: 'madss-entry-rubber-snap', accentBadge: 'Recoil' },
  { id: 'entry-spiral-spin', name: 'Vortex Shredder', description: '360-degree razor tornado spin arrival.', group: 'Kinetic', rarity: 'epic', price: 85, emoji: '🌀', previewClass: 'from-cyan-500 to-indigo-700', animClass: 'madss-entry-spiral-spin', accentBadge: 'Vortex' },
  { id: 'entry-origami-unfold', name: 'Steel Shuriken Unfold', description: 'Razor origami armor deploy reveal.', group: 'Kinetic', rarity: 'epic', price: 90, emoji: '⚔️', previewClass: 'from-emerald-500 to-slate-800', animClass: 'madss-entry-origami-unfold', accentBadge: 'Deploy' },

  // 10 Cyber / Tactical Entries
  { id: 'entry-cyber-glitch', name: 'Rogue Glitch Hack', description: 'Hostile cyber breach scramble lock.', group: 'Cyber', rarity: 'epic', price: 95, emoji: '👾', previewClass: 'from-cyan-500 to-fuchsia-600', animClass: 'madss-entry-cyber-glitch', accentBadge: 'Hack' },
  { id: 'entry-holo-beam', name: 'Orbital Strike Beam', description: 'Orbital laser target materialization.', group: 'Cyber', rarity: 'epic', price: 100, emoji: '🛰️', previewClass: 'from-sky-500 to-indigo-700', animClass: 'madss-entry-holo-beam', accentBadge: 'Orbital' },
  { id: 'entry-neon-flash', name: 'High-Voltage Overload', description: 'Blinding cyan plasma discharge.', group: 'Cyber', rarity: 'rare', price: 65, emoji: '⚡', previewClass: 'from-cyan-500 to-blue-700', animClass: 'madss-entry-neon-flash', accentBadge: 'Overload' },
  { id: 'entry-matrix-focus', name: 'Kill-Code Lock', description: 'Sharp cyber predator target lock-on.', group: 'Cyber', rarity: 'rare', price: 60, emoji: '🟩', previewClass: 'from-emerald-600 to-lime-500', animClass: 'madss-entry-matrix-focus', accentBadge: 'Target' },
  { id: 'entry-pixel-materialize', name: 'Mech-Frame Assemble', description: 'Stepped cybernetic exoskeleton build.', group: 'Cyber', rarity: 'rare', price: 65, emoji: '🦾', previewClass: 'from-fuchsia-600 to-indigo-700', animClass: 'madss-entry-pixel-materialize', accentBadge: 'Assemble' },
  { id: 'entry-laser-slice', name: 'Katana Laser Cleave', description: 'Diagonal plasma katana slash.', group: 'Cyber', rarity: 'epic', price: 110, emoji: '⚔️', previewClass: 'from-rose-600 to-cyan-500', animClass: 'madss-entry-laser-slice', accentBadge: 'Cleave' },
  { id: 'entry-radar-ping', name: 'Hunter Sonar Lock', description: 'Deadly apex predator radar lock.', group: 'Cyber', rarity: 'rare', price: 70, emoji: '🎯', previewClass: 'from-teal-600 to-red-600', animClass: 'madss-entry-radar-ping', accentBadge: 'Hunter' },
  { id: 'entry-synth-horizon', name: 'Nightcity Outlaw', description: 'Dark neon cyber-rider horizon rise.', group: 'Cyber', rarity: 'epic', price: 105, emoji: '🏍️', previewClass: 'from-fuchsia-700 to-amber-500', animClass: 'madss-entry-synth-horizon', accentBadge: 'Outlaw' },
  { id: 'entry-quantum-split', name: 'Quantum Phantom', description: 'Dual-clone shadow phase strike.', group: 'Cyber', rarity: 'legendary', price: 175, emoji: '⚛️', previewClass: 'from-indigo-600 via-cyan-400 to-rose-600', animClass: 'madss-entry-quantum-split', accentBadge: 'Phantom' },
  { id: 'entry-overdrive-boot', name: 'Overdrive War-Mech', description: 'Combat HUD overdrive reactor slam.', group: 'Cyber', rarity: 'legendary', price: 190, emoji: '🤖', previewClass: 'from-cyan-400 via-blue-700 to-fuchsia-600', animClass: 'madss-entry-overdrive-boot', accentBadge: 'War-Mech' },

  // 10 Cosmic / Void Entries
  { id: 'entry-warp-zoom', name: 'Hyperdrive Breach', description: 'Lightspeed starfighter cockpit zoom.', group: 'Cosmic', rarity: 'epic', price: 105, emoji: '🚀', previewClass: 'from-indigo-700 to-cyan-400', animClass: 'madss-entry-warp-zoom', accentBadge: 'Warp' },
  { id: 'entry-starlight-shimmer', name: 'Nova Flare Burst', description: 'Blinding astral energy burst.', group: 'Cosmic', rarity: 'rare', price: 65, emoji: '💥', previewClass: 'from-sky-500 to-indigo-700', animClass: 'madss-entry-starlight-shimmer', accentBadge: 'Nova' },
  { id: 'entry-orbit-curve', name: 'Gravity Slingshot', description: 'High-G orbital curve slam.', group: 'Cosmic', rarity: 'rare', price: 70, emoji: '🪐', previewClass: 'from-purple-700 to-blue-700', animClass: 'madss-entry-orbit-curve', accentBadge: 'Orbit' },
  { id: 'entry-comet-dive', name: 'Apocalypse Meteor', description: 'Burning meteor strike onto the card.', group: 'Cosmic', rarity: 'epic', price: 115, emoji: '☄️', previewClass: 'from-amber-600 to-red-700', animClass: 'madss-entry-comet-dive', accentBadge: 'Meteor' },
  { id: 'entry-nebula-bloom', name: 'Dark Matter Bloom', description: 'Crushing violet void cloud eruption.', group: 'Cosmic', rarity: 'rare', price: 75, emoji: '🌌', previewClass: 'from-fuchsia-700 to-slate-900', animClass: 'madss-entry-nebula-bloom', accentBadge: 'Void' },
  { id: 'entry-moon-eclipse', name: 'Blood Eclipse', description: 'Shadowed crimson total eclipse arrival.', group: 'Cosmic', rarity: 'epic', price: 120, emoji: '🌑', previewClass: 'from-slate-950 to-rose-700', animClass: 'madss-entry-moon-eclipse', accentBadge: 'Eclipse' },
  { id: 'entry-gravity-well', name: 'Black Hole Singularity', description: 'Inward gravitational implosion lock.', group: 'Cosmic', rarity: 'epic', price: 125, emoji: '🕳️', previewClass: 'from-violet-900 to-cyan-500', animClass: 'madss-entry-gravity-well', accentBadge: 'Singularity' },
  { id: 'entry-aurora-curtain', name: 'Plasma Storm', description: 'Ripping solar storm wave sweep.', group: 'Cosmic', rarity: 'epic', price: 130, emoji: '🌩️', previewClass: 'from-emerald-500 via-teal-700 to-indigo-800', animClass: 'madss-entry-aurora-curtain', accentBadge: 'Storm' },
  { id: 'entry-supernova-burst', name: 'Supernova Detonation', description: 'Cataclysmic star-core explosion.', group: 'Cosmic', rarity: 'legendary', price: 210, emoji: '💥', previewClass: 'from-amber-500 via-red-600 to-fuchsia-600', animClass: 'madss-entry-supernova-burst', accentBadge: 'Supernova' },
  { id: 'entry-cosmic-crown', name: 'Galactic Warlord', description: 'Zero-gravity sovereign descent.', group: 'Cosmic', rarity: 'legendary', price: 240, emoji: '🛸', previewClass: 'from-indigo-700 via-cyan-500 to-amber-500', animClass: 'madss-entry-cosmic-crown', accentBadge: 'Warlord' },

  // 10 Elemental Beast Entries
  { id: 'entry-thunder-strike', name: 'Raijin Thunder Slam', description: 'Instant lightning bolt + shock tremor.', group: 'Elemental', rarity: 'epic', price: 100, emoji: '⚡', previewClass: 'from-amber-500 to-indigo-800', animClass: 'madss-entry-thunder-strike', accentBadge: 'Raijin' },
  { id: 'entry-flame-surge', name: 'Hellfire Ignition', description: 'Crimson inferno flame wall surge.', group: 'Elemental', rarity: 'epic', price: 110, emoji: '🔥', previewClass: 'from-orange-600 to-red-700', animClass: 'madss-entry-flame-surge', accentBadge: 'Hellfire' },
  { id: 'entry-frost-crystal', name: 'Sub-Zero Shatter', description: 'Razor ice-shard freeze lock.', group: 'Elemental', rarity: 'rare', price: 65, emoji: '❄️', previewClass: 'from-cyan-500 to-blue-800', animClass: 'madss-entry-frost-crystal', accentBadge: 'Sub-Zero' },
  { id: 'entry-aqua-ripple', name: 'Kraken Tsunami', description: 'Crushing abyssal tidal slam.', group: 'Elemental', rarity: 'common', price: 40, emoji: '🌊', previewClass: 'from-blue-600 to-teal-700', animClass: 'madss-entry-aqua-ripple', accentBadge: 'Tsunami' },
  { id: 'entry-earth-quake', name: 'Tectonic Crater', description: 'Heavy T-Rex seismic tremor slam.', group: 'Elemental', rarity: 'rare', price: 75, emoji: '🌋', previewClass: 'from-amber-700 to-stone-900', animClass: 'madss-entry-earth-quake', accentBadge: 'Crater' },
  { id: 'entry-wind-gust', name: 'Tempest Slash', description: 'Razor cyclone crosswind arrival.', group: 'Elemental', rarity: 'common', price: 35, emoji: '🌪️', previewClass: 'from-emerald-600 to-sky-700', animClass: 'madss-entry-wind-gust', accentBadge: 'Tempest' },
  { id: 'entry-magma-rise', name: 'Obsidian Lava Surge', description: 'Molten volcanic obsidian eruption.', group: 'Elemental', rarity: 'epic', price: 120, emoji: '🌋', previewClass: 'from-red-700 to-amber-500', animClass: 'madss-entry-magma-rise', accentBadge: 'Magma' },
  { id: 'entry-petal-drift', name: 'Ronin Blade Drift', description: 'Deadly crimson ronin sweep.', group: 'Elemental', rarity: 'rare', price: 65, emoji: '🩸', previewClass: 'from-rose-600 to-slate-900', animClass: 'madss-entry-petal-drift', accentBadge: 'Ronin' },
  { id: 'entry-emerald-bloom', name: 'Venom Viper Strike', description: 'Toxic neon viper pulse lock.', group: 'Elemental', rarity: 'rare', price: 70, emoji: '🐍', previewClass: 'from-lime-500 to-emerald-700', animClass: 'madss-entry-emerald-bloom', accentBadge: 'Venom' },
  { id: 'entry-phoenix-ascend', name: 'Infernal Wyvern Rise', description: 'Scorching dragon-wing ascent.', group: 'Elemental', rarity: 'legendary', price: 225, emoji: '🐉', previewClass: 'from-rose-600 via-orange-500 to-amber-400', animClass: 'madss-entry-phoenix-ascend', accentBadge: 'Wyvern' },

  // 10 Apex Predator / Sovereign Entries
  { id: 'entry-velvet-curtain', name: 'Shadow Cloak Drop', description: 'Assassin midnight curtain ambush.', group: 'Royal', rarity: 'rare', price: 60, emoji: '🥷', previewClass: 'from-purple-800 to-rose-700', animClass: 'madss-entry-velvet-curtain', accentBadge: 'Shadow' },
  { id: 'entry-gold-shimmer', name: 'Obsidian Gold Strike', description: 'Gilded armor flash lock.', group: 'Royal', rarity: 'epic', price: 115, emoji: '🦁', previewClass: 'from-amber-500 to-slate-900', animClass: 'madss-entry-gold-shimmer', accentBadge: 'Gold' },
  { id: 'entry-royal-bow', name: 'Overlord Command', description: 'Intimidating apex commander arrival.', group: 'Royal', rarity: 'rare', price: 70, emoji: '👑', previewClass: 'from-amber-500 to-indigo-800', animClass: 'madss-entry-royal-bow', accentBadge: 'Overlord' },
  { id: 'entry-diamond-flash', name: 'Titanium Prism', description: 'Armored diamond blade glare.', group: 'Royal', rarity: 'epic', price: 135, emoji: '💠', previewClass: 'from-cyan-400 to-slate-900', animClass: 'madss-entry-diamond-flash', accentBadge: 'Titanium' },
  { id: 'entry-prism-shift', name: 'Cyber Chimera', description: 'Chromatic neon beast shift.', group: 'Royal', rarity: 'epic', price: 140, emoji: '🔮', previewClass: 'from-pink-600 via-amber-500 to-cyan-500', animClass: 'madss-entry-prism-shift', accentBadge: 'Chimera' },
  { id: 'entry-champion-slam', name: 'Apex Berserker Slam', description: 'Massive champion stage shock slam.', group: 'Royal', rarity: 'epic', price: 145, emoji: '🏆', previewClass: 'from-amber-500 to-rose-700', animClass: 'madss-entry-champion-slam', accentBadge: 'Berserker' },
  { id: 'entry-platinum-aura', name: 'Chrome Executioner', description: 'Mirror-steel high-threat reveal.', group: 'Royal', rarity: 'legendary', price: 195, emoji: '⚔️', previewClass: 'from-slate-700 via-cyan-600 to-indigo-800', animClass: 'madss-entry-platinum-aura', accentBadge: 'Chrome' },
  { id: 'entry-dragon-sweep', name: 'Dragonfang Cleave', description: 'Fierce golden sweep & crimson fang lock.', group: 'Royal', rarity: 'legendary', price: 250, emoji: '🐉', previewClass: 'from-red-700 via-amber-500 to-orange-700', animClass: 'madss-entry-dragon-sweep', accentBadge: 'Dragonfang' },
  { id: 'entry-mythic-aura', name: 'Cerberus Hellgate', description: 'Three-headed cyber hound breach.', group: 'Royal', rarity: 'legendary', price: 280, emoji: '🐺', previewClass: 'from-fuchsia-700 via-red-600 to-cyan-500', animClass: 'madss-entry-mythic-aura', accentBadge: 'Hellgate' },
  { id: 'entry-madss-sovereign', name: 'MADSS Apex Sovereign', description: 'Ultimate flagship black-neon overlord entrance.', group: 'Royal', rarity: 'legendary', price: 350, emoji: '💀', previewClass: 'from-slate-950 via-cyan-500 to-rose-600', animClass: 'madss-entry-madss-sovereign', accentBadge: 'Sovereign' },
];

export function getEntryAnimationDef(id?: string): EntryAnimationDef | null {
  if (!id || id === 'none') return null;
  return ENTRY_ANIMATIONS.find((e) => e.id === id) ?? null;
}
