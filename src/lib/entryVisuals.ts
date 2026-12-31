import type { EntryAnimationDef } from './entryAnimations';

export type EntrySceneType =
  | 'phantom-blade'
  | 'meteor'
  | 'katana'
  | 'bolt-arc'
  | 'shock-sphere'
  | 'armor-card'
  | 'vault-gate'
  | 'recoil-cannon'
  | 'vortex-tornado'
  | 'shuriken-star'
  | 'glitch-cubes'
  | 'orbital-beam'
  | 'coil-surge'
  | 'code-monolith'
  | 'mech-reactor'
  | 'radar-sonar'
  | 'synth-sun'
  | 'quantum-twins'
  | 'warp-tunnel'
  | 'nova-star'
  | 'planet-orbit'
  | 'nebula-cloud'
  | 'eclipse'
  | 'blackhole'
  | 'aurora-ribbons'
  | 'supernova'
  | 'dragon'
  | 'thunder'
  | 'volcano'
  | 'frost-crystal'
  | 'tsunami'
  | 'tectonic'
  | 'cyclone-blades'
  | 'petal-vortex'
  | 'viper'
  | 'hellgate'
  | 'curtain-hall'
  | 'gold-monarch'
  | 'diamond-prism'
  | 'chimera-rings'
  | 'champion-hammer'
  | 'chrome-sentinel'
  | 'titan-crown'
  | 'sovereign';

export type EntryCameraMode =
  | 'slam'
  | 'dive-top'
  | 'sweep-left'
  | 'sweep-right'
  | 'spiral-in'
  | 'orbit-arc'
  | 'warp-zoom'
  | 'rise-bottom'
  | 'recoil-snap'
  | 'quake';

export type EntryParticleMode =
  | 'explode'
  | 'rise-embers'
  | 'fall-snow'
  | 'warp-streaks'
  | 'inward-suck'
  | 'vortex-orbit'
  | 'side-slash'
  | 'petal-drift'
  | 'voxel-float'
  | 'rain-burst';

export type EntryFloorMode =
  | 'none'
  | 'grid'
  | 'starfield'
  | 'ring-pedestal'
  | 'magma-floor'
  | 'water-plane'
  | 'horizon-lines';

export type EntryOverlayFx =
  | 'none'
  | 'slash-diag'
  | 'slash-cross'
  | 'glass-shatter'
  | 'scanlines'
  | 'glitch-bars'
  | 'speed-lines'
  | 'radar-sweep'
  | 'frost-corners'
  | 'eclipse-corona'
  | 'lightning-flash'
  | 'curtain-split'
  | 'prism-beams'
  | 'tidal-wave'
  | 'heat-vignette'
  | 'aurora-band'
  | 'shock-pulse';

export interface EntryVisualConfig {
  id: string;
  scene: EntrySceneType;
  bg: number;
  primary: number;
  secondary: number;
  highlight: number;
  bgHex: string;
  primaryHex: string;
  secondaryHex: string;
  highlightHex: string;
  tagline: string;
  camera: EntryCameraMode;
  particles: EntryParticleMode;
  floor: EntryFloorMode;
  overlayFx: EntryOverlayFx;
  durationMs: number;
  spinSpeed: number;
  fogDensity: number;
  fov: number;
  hasBeams: boolean;
  hasShockRings: boolean;
  particleCount: number;
  seed: number;
}

type RawVisual = Omit<
  EntryVisualConfig,
  'id' | 'bgHex' | 'primaryHex' | 'secondaryHex' | 'highlightHex' | 'durationMs' | 'spinSpeed' | 'fogDensity' | 'fov' | 'hasBeams' | 'hasShockRings' | 'particleCount' | 'seed'
> & {
  durationMs?: number;
  spinSpeed?: number;
  fogDensity?: number;
  fov?: number;
  hasBeams?: boolean;
  hasShockRings?: boolean;
  particleCount?: number;
};

const toHex = (n: number) => `#${n.toString(16).padStart(6, '0')}`;

function hashStr(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

// 50 uniquely choreographed, uniquely colored, uniquely composed full-screen 3D profile entries
const VISUAL_MAP: Record<string, RawVisual> = {
  // ===== 10 KINETIC =====
  'entry-glide-up': {
    scene: 'phantom-blade',
    bg: 0x050a12,
    primary: 0x38bdf8,
    secondary: 0x94a3b8,
    highlight: 0xe0f2fe,
    tagline: 'STEALTH ASCENT',
    camera: 'rise-bottom',
    particles: 'rise-embers',
    floor: 'none',
    overlayFx: 'speed-lines',
    hasBeams: false,
    hasShockRings: false,
    spinSpeed: 1.4,
    fov: 54,
  },
  'entry-snap-drop': {
    scene: 'meteor',
    bg: 0x160503,
    primary: 0xf97316,
    secondary: 0xdc2626,
    highlight: 0xfef08a,
    tagline: 'ORBITAL SLAM',
    camera: 'dive-top',
    particles: 'explode',
    floor: 'magma-floor',
    overlayFx: 'glass-shatter',
    hasBeams: false,
    hasShockRings: true,
    spinSpeed: 2.2,
    fov: 66,
  },
  'entry-slide-left': {
    scene: 'katana',
    bg: 0x02111a,
    primary: 0x06b6d4,
    secondary: 0x2563eb,
    highlight: 0xa5f3fc,
    tagline: 'SONIC BLITZ',
    camera: 'sweep-left',
    particles: 'side-slash',
    floor: 'horizon-lines',
    overlayFx: 'slash-diag',
    hasBeams: false,
    hasShockRings: false,
    spinSpeed: 3.6,
    fov: 64,
  },
  'entry-slide-right': {
    scene: 'bolt-arc',
    bg: 0x08071f,
    primary: 0x818cf8,
    secondary: 0x22d3ee,
    highlight: 0xfef9c3,
    tagline: 'VOLT FLANK',
    camera: 'sweep-right',
    particles: 'warp-streaks',
    floor: 'none',
    overlayFx: 'lightning-flash',
    hasBeams: false,
    hasShockRings: false,
    spinSpeed: 2.8,
    fov: 62,
  },
  'entry-elastic-pop': {
    scene: 'shock-sphere',
    bg: 0x17040c,
    primary: 0xf43f5e,
    secondary: 0xf59e0b,
    highlight: 0xffe4e6,
    tagline: 'KINETIC RECOIL',
    camera: 'recoil-snap',
    particles: 'explode',
    floor: 'ring-pedestal',
    overlayFx: 'shock-pulse',
    hasBeams: false,
    hasShockRings: true,
    spinSpeed: 1.9,
    fov: 58,
  },
  'entry-card-flip': {
    scene: 'armor-card',
    bg: 0x0b0518,
    primary: 0xa855f7,
    secondary: 0x06b6d4,
    highlight: 0xf3e8ff,
    tagline: 'TACTICAL FLIP',
    camera: 'orbit-arc',
    particles: 'voxel-float',
    floor: 'ring-pedestal',
    overlayFx: 'prism-beams',
    hasBeams: true,
    hasShockRings: false,
    spinSpeed: 2.4,
    fov: 56,
  },
  'entry-door-swing': {
    scene: 'vault-gate',
    bg: 0x060b10,
    primary: 0x64748b,
    secondary: 0x0ea5e9,
    highlight: 0xf1f5f9,
    tagline: 'VAULT BREACH',
    camera: 'slam',
    particles: 'explode',
    floor: 'grid',
    overlayFx: 'curtain-split',
    hasBeams: true,
    hasShockRings: false,
    spinSpeed: 0.9,
    fov: 60,
  },
  'entry-rubber-snap': {
    scene: 'recoil-cannon',
    bg: 0x140802,
    primary: 0xf59e0b,
    secondary: 0xb91c1c,
    highlight: 0xfef3c7,
    tagline: 'BALLISTIC LOCK',
    camera: 'recoil-snap',
    particles: 'side-slash',
    floor: 'horizon-lines',
    overlayFx: 'speed-lines',
    hasBeams: false,
    hasShockRings: true,
    spinSpeed: 3.1,
    fov: 68,
  },
  'entry-spiral-spin': {
    scene: 'vortex-tornado',
    bg: 0x030c18,
    primary: 0x0ea5e9,
    secondary: 0x6366f1,
    highlight: 0xe0f2fe,
    tagline: 'RAZOR CYCLONE',
    camera: 'spiral-in',
    particles: 'vortex-orbit',
    floor: 'ring-pedestal',
    overlayFx: 'shock-pulse',
    hasBeams: false,
    hasShockRings: true,
    spinSpeed: 4.5,
    fov: 62,
  },
  'entry-origami-unfold': {
    scene: 'shuriken-star',
    bg: 0x04120d,
    primary: 0x10b981,
    secondary: 0x94a3b8,
    highlight: 0xd1fae5,
    tagline: 'SHURIKEN DEPLOY',
    camera: 'orbit-arc',
    particles: 'petal-drift',
    floor: 'none',
    overlayFx: 'slash-cross',
    hasBeams: false,
    hasShockRings: false,
    spinSpeed: 3.9,
    fov: 55,
  },

  // ===== 10 CYBER =====
  'entry-cyber-glitch': {
    scene: 'glitch-cubes',
    bg: 0x0a0214,
    primary: 0xd946ef,
    secondary: 0x22d3ee,
    highlight: 0xfdf4ff,
    tagline: 'SYS BREACH',
    camera: 'quake',
    particles: 'voxel-float',
    floor: 'grid',
    overlayFx: 'glitch-bars',
    hasBeams: false,
    hasShockRings: false,
    spinSpeed: 3.2,
    fov: 65,
  },
  'entry-holo-beam': {
    scene: 'orbital-beam',
    bg: 0x010714,
    primary: 0x38bdf8,
    secondary: 0x6366f1,
    highlight: 0xbae6fd,
    tagline: 'ORBITAL LOCK',
    camera: 'dive-top',
    particles: 'rain-burst',
    floor: 'ring-pedestal',
    overlayFx: 'scanlines',
    hasBeams: true,
    hasShockRings: true,
    spinSpeed: 2.0,
    fov: 58,
  },
  'entry-neon-flash': {
    scene: 'coil-surge',
    bg: 0x010f1a,
    primary: 0x00f5ff,
    secondary: 0x3b82f6,
    highlight: 0xffffff,
    tagline: 'PLASMA SURGE',
    camera: 'slam',
    particles: 'warp-streaks',
    floor: 'grid',
    overlayFx: 'lightning-flash',
    hasBeams: true,
    hasShockRings: true,
    spinSpeed: 3.4,
    fov: 64,
  },
  'entry-matrix-focus': {
    scene: 'code-monolith',
    bg: 0x010f06,
    primary: 0x22c55e,
    secondary: 0x84cc16,
    highlight: 0xdcfce7,
    tagline: 'CIPHER LOCK',
    camera: 'warp-zoom',
    particles: 'rain-burst',
    floor: 'grid',
    overlayFx: 'scanlines',
    hasBeams: false,
    hasShockRings: false,
    spinSpeed: 1.5,
    fov: 56,
  },
  'entry-pixel-materialize': {
    scene: 'mech-reactor',
    bg: 0x0d0418,
    primary: 0xc026d3,
    secondary: 0x818cf8,
    highlight: 0xf5d0fe,
    tagline: 'EXO ASSEMBLE',
    camera: 'rise-bottom',
    particles: 'voxel-float',
    floor: 'ring-pedestal',
    overlayFx: 'glitch-bars',
    hasBeams: false,
    hasShockRings: true,
    spinSpeed: 2.1,
    fov: 57,
  },
  'entry-laser-slice': {
    scene: 'katana',
    bg: 0x14020a,
    primary: 0xf43f5e,
    secondary: 0x06b6d4,
    highlight: 0xffffff,
    tagline: 'PLASMA CLEAVE',
    camera: 'sweep-left',
    particles: 'side-slash',
    floor: 'none',
    overlayFx: 'slash-cross',
    hasBeams: false,
    hasShockRings: false,
    spinSpeed: 4.1,
    fov: 66,
  },
  'entry-radar-ping': {
    scene: 'radar-sonar',
    bg: 0x021010,
    primary: 0x14b8a6,
    secondary: 0xef4444,
    highlight: 0xccfbf1,
    tagline: 'TARGET ACQUIRED',
    camera: 'orbit-arc',
    particles: 'inward-suck',
    floor: 'ring-pedestal',
    overlayFx: 'radar-sweep',
    hasBeams: false,
    hasShockRings: true,
    spinSpeed: 1.8,
    fov: 54,
  },
  'entry-synth-horizon': {
    scene: 'synth-sun',
    bg: 0x12031c,
    primary: 0xe879f9,
    secondary: 0xfb923c,
    highlight: 0xfef08a,
    tagline: 'OUTLAW HORIZON',
    camera: 'warp-zoom',
    particles: 'warp-streaks',
    floor: 'horizon-lines',
    overlayFx: 'scanlines',
    hasBeams: false,
    hasShockRings: false,
    spinSpeed: 0.7,
    fov: 68,
  },
  'entry-quantum-split': {
    scene: 'quantum-twins',
    bg: 0x06041a,
    primary: 0x22d3ee,
    secondary: 0xf43f5e,
    highlight: 0xa5b4fc,
    tagline: 'PHASE CLONE',
    camera: 'spiral-in',
    particles: 'vortex-orbit',
    floor: 'starfield',
    overlayFx: 'glitch-bars',
    hasBeams: true,
    hasShockRings: true,
    spinSpeed: 3.3,
    fov: 60,
  },
  'entry-overdrive-boot': {
    scene: 'mech-reactor',
    bg: 0x020816,
    primary: 0x06b6d4,
    secondary: 0xd946ef,
    highlight: 0xfde047,
    tagline: 'WAR-MECH ONLINE',
    camera: 'slam',
    particles: 'explode',
    floor: 'grid',
    overlayFx: 'shock-pulse',
    hasBeams: true,
    hasShockRings: true,
    spinSpeed: 2.9,
    fov: 63,
  },

  // ===== 10 COSMIC =====
  'entry-warp-zoom': {
    scene: 'warp-tunnel',
    bg: 0x020314,
    primary: 0x38bdf8,
    secondary: 0x818cf8,
    highlight: 0xffffff,
    tagline: 'HYPERSPACE JUMP',
    camera: 'warp-zoom',
    particles: 'warp-streaks',
    floor: 'starfield',
    overlayFx: 'speed-lines',
    hasBeams: false,
    hasShockRings: true,
    spinSpeed: 3.8,
    fov: 76,
    particleCount: 160,
  },
  'entry-starlight-shimmer': {
    scene: 'nova-star',
    bg: 0x04071a,
    primary: 0x7dd3fc,
    secondary: 0xfef08a,
    highlight: 0xffffff,
    tagline: 'ASTRAL FLARE',
    camera: 'orbit-arc',
    particles: 'explode',
    floor: 'starfield',
    overlayFx: 'prism-beams',
    hasBeams: true,
    hasShockRings: false,
    spinSpeed: 1.6,
    fov: 56,
  },
  'entry-orbit-curve': {
    scene: 'planet-orbit',
    bg: 0x070418,
    primary: 0x8b5cf6,
    secondary: 0x38bdf8,
    highlight: 0xe0e7ff,
    tagline: 'GRAVITY SLINGSHOT',
    camera: 'spiral-in',
    particles: 'vortex-orbit',
    floor: 'starfield',
    overlayFx: 'none',
    hasBeams: false,
    hasShockRings: false,
    spinSpeed: 2.1,
    fov: 58,
  },
  'entry-comet-dive': {
    scene: 'meteor',
    bg: 0x120602,
    primary: 0xf59e0b,
    secondary: 0xea580c,
    highlight: 0xfffbeb,
    tagline: 'EXTINCTION DIVE',
    camera: 'dive-top',
    particles: 'warp-streaks',
    floor: 'starfield',
    overlayFx: 'heat-vignette',
    hasBeams: false,
    hasShockRings: true,
    spinSpeed: 2.6,
    fov: 66,
  },
  'entry-nebula-bloom': {
    scene: 'nebula-cloud',
    bg: 0x0d0318,
    primary: 0xc084fc,
    secondary: 0xec4899,
    highlight: 0xf5d0fe,
    tagline: 'VOID BLOOM',
    camera: 'rise-bottom',
    particles: 'petal-drift',
    floor: 'starfield',
    overlayFx: 'aurora-band',
    hasBeams: false,
    hasShockRings: false,
    spinSpeed: 1.1,
    fov: 60,
  },
  'entry-moon-eclipse': {
    scene: 'eclipse',
    bg: 0x080104,
    primary: 0xbe123c,
    secondary: 0xf43f5e,
    highlight: 0xfecdd3,
    tagline: 'BLOOD TOTALITY',
    camera: 'slam',
    particles: 'inward-suck',
    floor: 'starfield',
    overlayFx: 'eclipse-corona',
    hasBeams: false,
    hasShockRings: false,
    spinSpeed: 0.6,
    fov: 54,
  },
  'entry-gravity-well': {
    scene: 'blackhole',
    bg: 0x04010c,
    primary: 0x9333ea,
    secondary: 0x22d3ee,
    highlight: 0xfbbf24,
    tagline: 'EVENT HORIZON',
    camera: 'spiral-in',
    particles: 'inward-suck',
    floor: 'starfield',
    overlayFx: 'shock-pulse',
    hasBeams: false,
    hasShockRings: true,
    spinSpeed: 3.0,
    fov: 64,
    particleCount: 150,
  },
  'entry-aurora-curtain': {
    scene: 'aurora-ribbons',
    bg: 0x021210,
    primary: 0x34d399,
    secondary: 0x38bdf8,
    highlight: 0xc084fc,
    tagline: 'SOLAR STORM',
    camera: 'sweep-right',
    particles: 'petal-drift',
    floor: 'starfield',
    overlayFx: 'aurora-band',
    hasBeams: true,
    hasShockRings: false,
    spinSpeed: 1.2,
    fov: 62,
  },
  'entry-supernova-burst': {
    scene: 'supernova',
    bg: 0x160504,
    primary: 0xfbbf24,
    secondary: 0xe11d48,
    highlight: 0xffffff,
    tagline: 'STAR DETONATION',
    camera: 'recoil-snap',
    particles: 'explode',
    floor: 'starfield',
    overlayFx: 'prism-beams',
    hasBeams: true,
    hasShockRings: true,
    spinSpeed: 2.7,
    fov: 70,
    particleCount: 170,
  },
  'entry-cosmic-crown': {
    scene: 'titan-crown',
    bg: 0x05061a,
    primary: 0x38bdf8,
    secondary: 0xfbbf24,
    highlight: 0xfef9c3,
    tagline: 'GALACTIC WARLORD',
    camera: 'dive-top',
    particles: 'vortex-orbit',
    floor: 'starfield',
    overlayFx: 'prism-beams',
    hasBeams: true,
    hasShockRings: true,
    spinSpeed: 1.5,
    fov: 58,
  },

  // ===== 10 ELEMENTAL =====
  'entry-thunder-strike': {
    scene: 'thunder',
    bg: 0x04051a,
    primary: 0xfacc15,
    secondary: 0x38bdf8,
    highlight: 0xffffff,
    tagline: 'RAIJIN STRIKE',
    camera: 'quake',
    particles: 'explode',
    floor: 'none',
    overlayFx: 'lightning-flash',
    hasBeams: false,
    hasShockRings: true,
    spinSpeed: 3.1,
    fov: 62,
  },
  'entry-flame-surge': {
    scene: 'volcano',
    bg: 0x180402,
    primary: 0xf97316,
    secondary: 0xef4444,
    highlight: 0xfde047,
    tagline: 'INFERNO IGNITION',
    camera: 'rise-bottom',
    particles: 'rise-embers',
    floor: 'magma-floor',
    overlayFx: 'heat-vignette',
    hasBeams: false,
    hasShockRings: true,
    spinSpeed: 2.0,
    fov: 60,
  },
  'entry-frost-crystal': {
    scene: 'frost-crystal',
    bg: 0x031120,
    primary: 0x67e8f9,
    secondary: 0x3b82f6,
    highlight: 0xecfeff,
    tagline: 'ABSOLUTE ZERO',
    camera: 'slam',
    particles: 'fall-snow',
    floor: 'water-plane',
    overlayFx: 'frost-corners',
    hasBeams: false,
    hasShockRings: false,
    spinSpeed: 1.3,
    fov: 55,
  },
  'entry-aqua-ripple': {
    scene: 'tsunami',
    bg: 0x02121f,
    primary: 0x0ea5e9,
    secondary: 0x14b8a6,
    highlight: 0xbae6fd,
    tagline: 'ABYSSAL SURGE',
    camera: 'sweep-left',
    particles: 'rain-burst',
    floor: 'water-plane',
    overlayFx: 'tidal-wave',
    hasBeams: false,
    hasShockRings: true,
    spinSpeed: 1.7,
    fov: 60,
  },
  'entry-earth-quake': {
    scene: 'tectonic',
    bg: 0x140d06,
    primary: 0xd97706,
    secondary: 0x78716c,
    highlight: 0xfde68a,
    tagline: 'SEISMIC RUPTURE',
    camera: 'quake',
    particles: 'explode',
    floor: 'magma-floor',
    overlayFx: 'glass-shatter',
    hasBeams: false,
    hasShockRings: true,
    spinSpeed: 1.1,
    fov: 64,
  },
  'entry-wind-gust': {
    scene: 'cyclone-blades',
    bg: 0x031412,
    primary: 0x2dd4bf,
    secondary: 0x38bdf8,
    highlight: 0xf0fdfa,
    tagline: 'TEMPEST GALE',
    camera: 'sweep-right',
    particles: 'side-slash',
    floor: 'none',
    overlayFx: 'speed-lines',
    hasBeams: false,
    hasShockRings: false,
    spinSpeed: 4.6,
    fov: 62,
  },
  'entry-magma-rise': {
    scene: 'volcano',
    bg: 0x1a0302,
    primary: 0xdc2626,
    secondary: 0xf59e0b,
    highlight: 0xfef08a,
    tagline: 'OBSIDIAN ERUPTION',
    camera: 'rise-bottom',
    particles: 'rise-embers',
    floor: 'magma-floor',
    overlayFx: 'heat-vignette',
    hasBeams: true,
    hasShockRings: false,
    spinSpeed: 1.4,
    fov: 59,
  },
  'entry-petal-drift': {
    scene: 'petal-vortex',
    bg: 0x17040a,
    primary: 0xfb7185,
    secondary: 0xe11d48,
    highlight: 0xffe4e6,
    tagline: 'CRIMSON RONIN',
    camera: 'orbit-arc',
    particles: 'petal-drift',
    floor: 'none',
    overlayFx: 'slash-diag',
    hasBeams: false,
    hasShockRings: false,
    spinSpeed: 1.8,
    fov: 54,
  },
  'entry-emerald-bloom': {
    scene: 'viper',
    bg: 0x021208,
    primary: 0x4ade80,
    secondary: 0xa3e635,
    highlight: 0xecfccb,
    tagline: 'VENOM PULSE',
    camera: 'spiral-in',
    particles: 'vortex-orbit',
    floor: 'none',
    overlayFx: 'none',
    hasBeams: false,
    hasShockRings: true,
    spinSpeed: 2.6,
    fov: 57,
  },
  'entry-phoenix-ascend': {
    scene: 'dragon',
    bg: 0x160602,
    primary: 0xf97316,
    secondary: 0xf43f5e,
    highlight: 0xfef08a,
    tagline: 'WYVERN ASCENSION',
    camera: 'rise-bottom',
    particles: 'rise-embers',
    floor: 'magma-floor',
    overlayFx: 'heat-vignette',
    hasBeams: true,
    hasShockRings: true,
    spinSpeed: 1.6,
    fov: 62,
  },

  // ===== 10 ROYAL / APEX =====
  'entry-velvet-curtain': {
    scene: 'curtain-hall',
    bg: 0x120312,
    primary: 0xbe185d,
    secondary: 0x7e22ce,
    highlight: 0xfbcfe8,
    tagline: 'MIDNIGHT AMBUSH',
    camera: 'slam',
    particles: 'petal-drift',
    floor: 'none',
    overlayFx: 'curtain-split',
    hasBeams: true,
    hasShockRings: false,
    spinSpeed: 1.0,
    fov: 56,
  },
  'entry-gold-shimmer': {
    scene: 'gold-monarch',
    bg: 0x120c02,
    primary: 0xfbbf24,
    secondary: 0xb45309,
    highlight: 0xfef9c3,
    tagline: 'GILDED ARMOR',
    camera: 'orbit-arc',
    particles: 'rise-embers',
    floor: 'ring-pedestal',
    overlayFx: 'prism-beams',
    hasBeams: true,
    hasShockRings: false,
    spinSpeed: 1.7,
    fov: 55,
  },
  'entry-royal-bow': {
    scene: 'titan-crown',
    bg: 0x090418,
    primary: 0xf59e0b,
    secondary: 0x6366f1,
    highlight: 0xfef3c7,
    tagline: 'OVERLORD DECREE',
    camera: 'dive-top',
    particles: 'vortex-orbit',
    floor: 'ring-pedestal',
    overlayFx: 'none',
    hasBeams: true,
    hasShockRings: true,
    spinSpeed: 1.3,
    fov: 56,
  },
  'entry-diamond-flash': {
    scene: 'diamond-prism',
    bg: 0x040d14,
    primary: 0xe0f2fe,
    secondary: 0x38bdf8,
    highlight: 0xffffff,
    tagline: 'TITANIUM PRISM',
    camera: 'orbit-arc',
    particles: 'fall-snow',
    floor: 'ring-pedestal',
    overlayFx: 'prism-beams',
    hasBeams: false,
    hasShockRings: false,
    spinSpeed: 2.3,
    fov: 52,
  },
  'entry-prism-shift': {
    scene: 'chimera-rings',
    bg: 0x100414,
    primary: 0xec4899,
    secondary: 0x06b6d4,
    highlight: 0xfbbf24,
    tagline: 'CHROMATIC SHIFT',
    camera: 'spiral-in',
    particles: 'vortex-orbit',
    floor: 'starfield',
    overlayFx: 'aurora-band',
    hasBeams: false,
    hasShockRings: true,
    spinSpeed: 3.1,
    fov: 61,
  },
  'entry-champion-slam': {
    scene: 'champion-hammer',
    bg: 0x140608,
    primary: 0xf59e0b,
    secondary: 0xe11d48,
    highlight: 0xfef08a,
    tagline: 'BERSERKER IMPACT',
    camera: 'quake',
    particles: 'explode',
    floor: 'grid',
    overlayFx: 'glass-shatter',
    hasBeams: true,
    hasShockRings: true,
    spinSpeed: 2.0,
    fov: 65,
  },
  'entry-platinum-aura': {
    scene: 'chrome-sentinel',
    bg: 0x070a12,
    primary: 0xcbd5e1,
    secondary: 0x38bdf8,
    highlight: 0xffffff,
    tagline: 'CHROME EXECUTIONER',
    camera: 'sweep-left',
    particles: 'side-slash',
    floor: 'horizon-lines',
    overlayFx: 'slash-cross',
    hasBeams: true,
    hasShockRings: false,
    spinSpeed: 2.2,
    fov: 55,
  },
  'entry-dragon-sweep': {
    scene: 'dragon',
    bg: 0x140302,
    primary: 0xfbbf24,
    secondary: 0xdc2626,
    highlight: 0xfef08a,
    tagline: 'DRAGONFANG CLEAVE',
    camera: 'sweep-right',
    particles: 'rise-embers',
    floor: 'magma-floor',
    overlayFx: 'slash-diag',
    hasBeams: true,
    hasShockRings: true,
    spinSpeed: 2.3,
    fov: 63,
  },
  'entry-mythic-aura': {
    scene: 'hellgate',
    bg: 0x12010c,
    primary: 0xd946ef,
    secondary: 0xef4444,
    highlight: 0x22d3ee,
    tagline: 'CERBERUS BREACH',
    camera: 'slam',
    particles: 'explode',
    floor: 'magma-floor',
    overlayFx: 'curtain-split',
    hasBeams: true,
    hasShockRings: true,
    spinSpeed: 1.5,
    fov: 64,
    particleCount: 150,
  },
  'entry-madss-sovereign': {
    scene: 'sovereign',
    bg: 0x03050a,
    primary: 0x00f0ff,
    secondary: 0xf43f5e,
    highlight: 0xfbbf24,
    tagline: 'APEX SOVEREIGN',
    camera: 'warp-zoom',
    particles: 'vortex-orbit',
    floor: 'ring-pedestal',
    overlayFx: 'eclipse-corona',
    hasBeams: true,
    hasShockRings: true,
    spinSpeed: 2.4,
    fov: 64,
    particleCount: 180,
    durationMs: 3000,
  },
};

const GROUP_FALLBACK: Record<EntryAnimationDef['group'], string> = {
  Kinetic: 'entry-glide-up',
  Cyber: 'entry-cyber-glitch',
  Cosmic: 'entry-gravity-well',
  Elemental: 'entry-flame-surge',
  Royal: 'entry-madss-sovereign',
};

export function getEntryVisualConfig(
  entryId?: string,
  entryName = '',
  group: EntryAnimationDef['group'] = 'Royal'
): EntryVisualConfig {
  const key = entryId && VISUAL_MAP[entryId] ? entryId : GROUP_FALLBACK[group];
  const base = VISUAL_MAP[key] ?? VISUAL_MAP['entry-madss-sovereign'];
  const seed = hashStr(`${entryId ?? key}:${entryName}`);

  return {
    id: entryId || key,
    scene: base.scene,
    bg: base.bg,
    primary: base.primary,
    secondary: base.secondary,
    highlight: base.highlight,
    bgHex: toHex(base.bg),
    primaryHex: toHex(base.primary),
    secondaryHex: toHex(base.secondary),
    highlightHex: toHex(base.highlight),
    tagline: base.tagline,
    camera: base.camera,
    particles: base.particles,
    floor: base.floor,
    overlayFx: base.overlayFx,
    durationMs: base.durationMs ?? 2650,
    spinSpeed: base.spinSpeed ?? 2.0,
    fogDensity: base.fogDensity ?? 0.032,
    fov: base.fov ?? 60,
    hasBeams: base.hasBeams ?? false,
    hasShockRings: base.hasShockRings ?? false,
    particleCount: base.particleCount ?? 112,
    seed,
  };
}
