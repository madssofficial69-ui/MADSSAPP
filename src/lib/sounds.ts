// 100% copyright-free synthesized UI & 3D game sound effects via Web Audio API.
// Each of the 14 Sound Packs uses its own distinct instrument synthesis engine
// (marimba wood, crystal FM bell, water bubble bloop, cosmic plasma laser, 8-bit chiptune,
//  Rhodes warm piano, slap bass + hi-hat groove, sparkle harp glissando, cyber supersaw,
//  stadium brass fanfare, Zen singing bowl, sci-fi resonant sweep, SNES quest arp, classic studio),
// so every button tap, tab switch, alert, send/receive, coin, and shop preview sounds genuinely unique.

const STORAGE_KEY = 'madssapp_sound_enabled';
const PACK_STORAGE_KEY = 'madssapp_sound_pack';
const LOUDNESS_STORAGE_KEY = 'madssapp_sound_loudness';

export type SoundLoudness = 'normal' | 'loud' | 'overdrive';

const LOUDNESS_GAIN: Record<SoundLoudness, number> = {
  normal: 0.45,
  loud: 0.72,
  overdrive: 0.95,
};

export interface SoundPackDef {
  id: string;
  name: string;
  emoji: string;
  description: string;
  wave: OscillatorType;
  accentWave: OscillatorType;
  pitchMult: number;
  decayMult: number;
  free?: boolean;
  shopItemId?: string;
}

export const SOUND_PACKS: SoundPackDef[] = [
  { id: 'arcade', name: 'Classic Studio', emoji: '🎧', description: 'Balanced crisp studio SFX', wave: 'triangle', accentWave: 'sine', pitchMult: 1.0, decayMult: 1.0, free: true },
  { id: 'zen', name: 'Soft Zen', emoji: '🧘', description: 'Warm singing bowl tones', wave: 'sine', accentWave: 'sine', pitchMult: 0.84, decayMult: 1.32, free: true },
  { id: 'scifi', name: 'Sci-Fi Synth', emoji: '🚀', description: 'Resonant warp synth sweeps', wave: 'sawtooth', accentWave: 'triangle', pitchMult: 1.18, decayMult: 0.92, free: true },
  { id: 'retro', name: 'Retro 8-Bit', emoji: '👾', description: 'Punchy square console bleeps', wave: 'square', accentWave: 'square', pitchMult: 0.96, decayMult: 0.72, free: true },
  { id: 'sound-chime', name: 'Crystal Chime', emoji: '🔔', description: 'Inharmonic metallic glass bells', wave: 'sine', accentWave: 'triangle', pitchMult: 1.32, decayMult: 1.5, shopItemId: 'sound-chime' },
  { id: 'sound-bamboo', name: 'Bamboo Zen', emoji: '🎋', description: 'Hollow woody marimba knocks', wave: 'triangle', accentWave: 'sine', pitchMult: 0.78, decayMult: 0.65, shopItemId: 'sound-bamboo' },
  { id: 'sound-bubble', name: 'Bubble Pop', emoji: '🫧', description: 'Elastic water-drop bloops', wave: 'sine', accentWave: 'sine', pitchMult: 1.14, decayMult: 0.64, shopItemId: 'sound-bubble' },
  { id: 'sound-laser', name: 'Cosmic Laser', emoji: '🛸', description: 'High-Q plasma zap & sub kick', wave: 'sawtooth', accentWave: 'sine', pitchMult: 1.26, decayMult: 0.78, shopItemId: 'sound-laser' },
  { id: 'sound-pixel', name: 'Pixel Quest', emoji: '🎮', description: 'Heroic 16-bit SNES arpeggios', wave: 'square', accentWave: 'triangle', pitchMult: 1.08, decayMult: 0.82, shopItemId: 'sound-pixel' },
  { id: 'sound-piano', name: 'Warm Piano', emoji: '🎹', description: 'Velvet electric Rhodes 7th keys', wave: 'triangle', accentWave: 'sine', pitchMult: 0.9, decayMult: 1.55, shopItemId: 'sound-piano' },
  { id: 'sound-funk', name: 'Funky Beat', emoji: '🎸', description: 'Slap-bass pops & crisp hi-hats', wave: 'sawtooth', accentWave: 'square', pitchMult: 0.7, decayMult: 0.88, shopItemId: 'sound-funk' },
  { id: 'sound-sparkle', name: 'Magic Sparkle', emoji: '✨', description: 'Fairy-harp glissando shimmers', wave: 'sine', accentWave: 'triangle', pitchMult: 1.45, decayMult: 1.32, shopItemId: 'sound-sparkle' },
  { id: 'sound-cyber', name: 'Hyper Cyber', emoji: '🤖', description: 'Dual-detuned neon glitch synth', wave: 'sawtooth', accentWave: 'sawtooth', pitchMult: 1.12, decayMult: 0.96, shopItemId: 'sound-cyber' },
  { id: 'sound-royal', name: 'Royal Brass', emoji: '🎺', description: 'Majestic stadium horn fifths', wave: 'sawtooth', accentWave: 'triangle', pitchMult: 0.78, decayMult: 1.45, shopItemId: 'sound-royal' },
];

let audioCtx: AudioContext | null = null;
let masterBus: AudioNode | null = null;
let masterGainNode: GainNode | null = null;
let noiseBuffer: AudioBuffer | null = null;
let autoInstalled = false;
let pendingIntroReplay = false;
let introBlocked = false;
let lastIntroPlayedMs = 0;
let lastAutoSoundMs = 0;
let lastExplicitSoundMs = 0;
const listeners = new Set<(enabled: boolean) => void>();
const packListeners = new Set<(packId: string) => void>();
const loudnessListeners = new Set<(mode: SoundLoudness) => void>();
const introBlockedListeners = new Set<(blocked: boolean) => void>();

function setIntroBlocked(blocked: boolean) {
  introBlocked = blocked;
  introBlockedListeners.forEach((cb) => cb(blocked));
}

export function subscribeIntroBlocked(cb: (blocked: boolean) => void): () => void {
  introBlockedListeners.add(cb);
  cb(introBlocked);
  return () => {
    introBlockedListeners.delete(cb);
  };
}

function ensureContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    try {
      audioCtx = new Ctx();
      const compressor = audioCtx.createDynamicsCompressor();
      compressor.threshold.setValueAtTime(-12, audioCtx.currentTime);
      compressor.knee.setValueAtTime(12, audioCtx.currentTime);
      compressor.ratio.setValueAtTime(3, audioCtx.currentTime);
      compressor.attack.setValueAtTime(0.004, audioCtx.currentTime);
      compressor.release.setValueAtTime(0.14, audioCtx.currentTime);

      const masterGain = audioCtx.createGain();
      const targetGain = LOUDNESS_GAIN[getSoundLoudness()];
      masterGain.gain.setValueAtTime(targetGain, audioCtx.currentTime);

      compressor.connect(masterGain);
      masterGain.connect(audioCtx.destination);
      masterGainNode = masterGain;
      masterBus = compressor;
    } catch {
      return null;
    }
  }
  return audioCtx;
}

function readyCtx(): AudioContext | null {
  if (!isSoundEnabled()) return null;
  const ctx = ensureContext();
  if (!ctx) return null;
  if (ctx.state === 'suspended') {
    try {
      void ctx.resume();
    } catch {
      // ignore
    }
  }
  lastExplicitSoundMs = performance.now();
  return ctx;
}

function getOutput(ctx: AudioContext): AudioNode {
  return masterBus ?? ctx.destination;
}

function getNoiseBuffer(ctx: AudioContext): AudioBuffer | null {
  if (noiseBuffer && noiseBuffer.sampleRate === ctx.sampleRate) return noiseBuffer;
  try {
    const len = Math.floor(ctx.sampleRate * 0.9);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    noiseBuffer = buf;
    return buf;
  } catch {
    return null;
  }
}

function tone(
  ctx: AudioContext,
  freq: number,
  dur: number,
  type: OscillatorType,
  vol: number,
  delay = 0,
  endFreq?: number,
  opts?: { filterFreq?: number; filterType?: BiquadFilterType; q?: number; attack?: number; detune?: number }
) {
  try {
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    if (opts?.detune) osc.detune.setValueAtTime(opts.detune, t0);
    osc.frequency.setValueAtTime(Math.max(36, Math.min(7200, freq)), t0);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, Math.min(7200, endFreq)), t0 + dur);
    }
    const scale = type === 'sawtooth' ? 0.5 : type === 'square' ? 0.38 : 0.92;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(Math.min(0.32, vol * scale), t0 + (opts?.attack ?? 0.005));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    if (opts?.filterFreq) {
      const f = ctx.createBiquadFilter();
      f.type = opts.filterType ?? 'lowpass';
      f.frequency.setValueAtTime(opts.filterFreq, t0);
      if (opts.q) f.Q.setValueAtTime(opts.q, t0);
      osc.connect(f);
      f.connect(g);
    } else {
      osc.connect(g);
    }
    g.connect(getOutput(ctx));
    osc.start(t0);
    osc.stop(t0 + dur + 0.03);
  } catch {
    // ignore
  }
}

function fmBell(
  ctx: AudioContext,
  carrierFreq: number,
  modRatio: number,
  modDepth: number,
  dur: number,
  vol: number,
  delay = 0
) {
  try {
    const t0 = ctx.currentTime + delay;
    const carrier = ctx.createOscillator();
    const mod = ctx.createOscillator();
    const modGain = ctx.createGain();
    const g = ctx.createGain();

    carrier.type = 'sine';
    mod.type = 'sine';
    carrier.frequency.setValueAtTime(Math.max(40, carrierFreq), t0);
    mod.frequency.setValueAtTime(Math.max(40, carrierFreq * modRatio), t0);
    modGain.gain.setValueAtTime(modDepth, t0);
    modGain.gain.exponentialRampToValueAtTime(1, t0 + dur * 0.65);

    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

    mod.connect(modGain);
    modGain.connect(carrier.frequency);
    carrier.connect(g);
    g.connect(getOutput(ctx));
    mod.start(t0);
    carrier.start(t0);
    mod.stop(t0 + dur + 0.02);
    carrier.stop(t0 + dur + 0.02);
  } catch {
    // ignore
  }
}

function noise(
  ctx: AudioContext,
  dur: number,
  vol: number,
  delay: number,
  type: BiquadFilterType,
  startFreq: number,
  endFreq?: number,
  q = 1.6
) {
  const buf = getNoiseBuffer(ctx);
  if (!buf) return;
  try {
    const t0 = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.setValueAtTime(Math.max(60, startFreq), t0);
    if (endFreq) f.frequency.exponentialRampToValueAtTime(Math.max(60, endFreq), t0 + dur);
    f.Q.setValueAtTime(q, t0);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(Math.min(0.28, vol), t0 + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f);
    f.connect(g);
    g.connect(getOutput(ctx));
    src.start(t0);
    src.stop(t0 + dur + 0.02);
  } catch {
    // ignore
  }
}

function pack() {
  return getActiveSoundPack();
}

export function unlockAudio(): void {
  const ctx = ensureContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') {
    ctx
      .resume()
      .then(() => {
        if (ctx.state === 'running') {
          setIntroBlocked(false);
          if (pendingIntroReplay && isSoundEnabled()) {
            pendingIntroReplay = false;
            lastIntroPlayedMs = performance.now();
            triggerIntroAudio(ctx);
          }
        }
      })
      .catch(() => {});
  } else if (ctx.state === 'running') {
    setIntroBlocked(false);
    if (pendingIntroReplay && isSoundEnabled()) {
      pendingIntroReplay = false;
      lastIntroPlayedMs = performance.now();
      triggerIntroAudio(ctx);
    }
  }
}

export function isSoundEnabled(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const val = window.localStorage.getItem(STORAGE_KEY);
    return val === null ? true : val === 'true';
  } catch {
    return true;
  }
}

export function setSoundEnabled(next: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, String(next));
  } catch {
    // ignore
  }
  listeners.forEach((cb) => cb(next));
  if (next) {
    unlockAudio();
    playTap();
  }
}

export function getSoundPackId(): string {
  if (typeof window === 'undefined') return 'arcade';
  try {
    const val = window.localStorage.getItem(PACK_STORAGE_KEY);
    return val && SOUND_PACKS.some((p) => p.id === val) ? val : 'arcade';
  } catch {
    return 'arcade';
  }
}

export function getActiveSoundPack(): SoundPackDef {
  const id = getSoundPackId();
  return SOUND_PACKS.find((p) => p.id === id) ?? SOUND_PACKS[0];
}

export function setSoundPackId(packId: string): void {
  if (!SOUND_PACKS.some((p) => p.id === packId)) return;
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(PACK_STORAGE_KEY, packId);
    } catch {
      // ignore
    }
  }
  packListeners.forEach((cb) => cb(packId));
  unlockAudio();
  playPackSignature(packId);
}

export function getSoundLoudness(): SoundLoudness {
  if (typeof window === 'undefined') return 'loud';
  try {
    const val = window.localStorage.getItem(LOUDNESS_STORAGE_KEY);
    if (val === 'normal' || val === 'loud' || val === 'overdrive') return val;
    return 'loud';
  } catch {
    return 'loud';
  }
}

export function setSoundLoudness(mode: SoundLoudness): void {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(LOUDNESS_STORAGE_KEY, mode);
    } catch {
      // ignore
    }
  }
  if (audioCtx && masterGainNode) {
    masterGainNode.gain.setValueAtTime(LOUDNESS_GAIN[mode], audioCtx.currentTime);
  }
  loudnessListeners.forEach((cb) => cb(mode));
  unlockAudio();
  playTap();
}

export function subscribeSoundLoudness(cb: (mode: SoundLoudness) => void): () => void {
  loudnessListeners.add(cb);
  return () => loudnessListeners.delete(cb);
}

export function subscribeSoundEnabled(cb: (enabled: boolean) => void): () => void {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

export function subscribeSoundPack(cb: (packId: string) => void): () => void {
  packListeners.add(cb);
  return () => packListeners.delete(cb);
}

function labelHash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export function installAutoSoundEffects(): () => void {
  if (typeof window === 'undefined' || autoInstalled) return () => {};
  autoInstalled = true;

  const onFirstGesture = () => unlockAudio();
  const onClick = (ev: MouseEvent) => {
    if (!isSoundEnabled()) return;
    unlockAudio();
    const target = ev.target as HTMLElement | null;
    if (!target) return;
    const interactive = target.closest('button, a, [role="button"], [role="tab"], select') as HTMLElement | null;
    if (!interactive || (interactive as HTMLButtonElement).disabled) return;
    if (interactive.getAttribute('data-sound') === 'none') return;
    const now = performance.now();
    if (now - lastExplicitSoundMs < 130 || now - lastAutoSoundMs < 95) return;
    lastAutoSoundMs = now;
    const tag = interactive.tagName.toLowerCase();
    const role = interactive.getAttribute('role') ?? '';
    const rawLabel = (interactive.getAttribute('aria-label') ?? interactive.textContent ?? '').trim();
    const label = rawLabel.toLowerCase();
    const seed = labelHash(label || interactive.className || tag);
    const explicitCue = interactive.getAttribute('data-sound');
    const isNav = role === 'tab' || tag === 'a' || Boolean(interactive.closest('nav'));
    const isClose = /\b(close|cancel|back|dismiss|exit|decline|end)\b/.test(label);
    const isSelect = tag === 'select' || role === 'switch' || role === 'checkbox';
    const isPrimaryAction =
      /\b(play|start|launch|create|save|submit|send|join|buy|equip|unlock|challenge|roll|spin|go)\b/.test(
        label
      );
    window.setTimeout(() => {
      if (performance.now() - lastExplicitSoundMs < 130) return;
      if (explicitCue === 'switch' || isNav) playSwitch(seed);
      else if (explicitCue === 'back' || isClose) playBack();
      else if (explicitCue === 'tick' || isSelect) playTick(seed);
      else if (explicitCue === 'action' || isPrimaryAction) playActionTap(seed);
      else playTap(seed);
    }, 18);
  };

  window.addEventListener('pointerdown', onFirstGesture, { passive: true });
  window.addEventListener('touchstart', onFirstGesture, { passive: true });
  window.addEventListener('keydown', onFirstGesture, { passive: true });
  document.addEventListener('click', onClick, { capture: true, passive: true });
  return () => {
    window.removeEventListener('pointerdown', onFirstGesture);
    window.removeEventListener('touchstart', onFirstGesture);
    window.removeEventListener('keydown', onFirstGesture);
    document.removeEventListener('click', onClick, { capture: true });
    autoInstalled = false;
  };
}

/**
 * Distinct signature riff for EVERY one of the 14 Sound Packs.
 * Used when clicking preview in Shop/Settings OR switching packs!
 */
export function playPackSignature(packId: string) {
  const ctx = readyCtx();
  if (!ctx) return;

  switch (packId) {
    case 'zen': {
      // Deep Tibetan singing bowl harmonic warm chord
      tone(ctx, 256, 0.72, 'sine', 0.22, 0, undefined, { attack: 0.04 });
      fmBell(ctx, 384, 1.5, 40, 0.68, 0.16, 0.06);
      fmBell(ctx, 512, 2.0, 28, 0.64, 0.14, 0.14);
      break;
    }
    case 'scifi': {
      // Resonant sci-fi filter sweep + dual detuned synth pulse
      noise(ctx, 0.28, 0.18, 0, 'bandpass', 420, 4200, 4.0);
      tone(ctx, 220, 0.22, 'sawtooth', 0.22, 0, 660, { filterFreq: 2600, q: 4.0 });
      tone(ctx, 660, 0.26, 'triangle', 0.18, 0.12, 990, { detune: 9 });
      break;
    }
    case 'retro': {
      // Classic 8-bit NES rapid duty square arpeggio
      [329.63, 440, 523.25, 659.25, 1046.5].forEach((f, i) => {
        tone(ctx, f, i === 4 ? 0.22 : 0.055, 'square', 0.22, i * 0.055, undefined, {
          filterFreq: 3800,
          attack: 0.001,
        });
      });
      break;
    }
    case 'sound-chime': {
      // Metallic inharmonic wind-chime bell shimmer cluster
      [1174.66, 1567.98, 2093.0, 2637.02].forEach((f, i) => {
        fmBell(ctx, f, 2.756, 360, 0.45, 0.19, i * 0.065);
      });
      break;
    }
    case 'sound-bamboo': {
      // Hollow woody marimba & clack sticks pentatonic fourths
      [349.23, 466.16, 622.25, 698.46].forEach((f, i) => {
        const t = i * 0.075;
        noise(ctx, 0.016, 0.24, t, 'bandpass', 1400, 750, 4.2);
        tone(ctx, f, 0.085, 'triangle', 0.28, t, f * 0.94, { filterFreq: 1200, attack: 0.001 });
      });
      break;
    }
    case 'sound-bubble': {
      // Fast rubbery water-bubble pops sweeping upward
      [
        [240, 780, 0],
        [320, 980, 0.085],
        [440, 1340, 0.165],
        [620, 1760, 0.24],
      ].forEach(([start, end, delay]) => {
        tone(ctx, start, 0.075, 'sine', 0.28, delay, end, { attack: 0.002 });
      });
      break;
    }
    case 'sound-laser': {
      // Plasma blaster zap + sub kick
      tone(ctx, 2200, 0.12, 'sawtooth', 0.28, 0, 170, { filterFreq: 4200, q: 4.5, attack: 0.001 });
      tone(ctx, 110, 0.14, 'sine', 0.36, 0, 42);
      tone(ctx, 1850, 0.16, 'sawtooth', 0.24, 0.14, 240, { filterFreq: 3800, q: 4.0 });
      noise(ctx, 0.06, 0.16, 0.14, 'highpass', 3200, 1200, 2.5);
      break;
    }
    case 'sound-pixel': {
      // Bouncy 16-bit SNES RPG item-found motif
      const seq: Array<[number, number, number]> = [
        [523.25, 0, 0.065],
        [587.33, 0.065, 0.065],
        [659.25, 0.13, 0.065],
        [783.99, 0.2, 0.09],
        [1046.5, 0.3, 0.25],
      ];
      seq.forEach(([f, d, dur]) => {
        tone(ctx, f, dur, 'square', 0.18, d, undefined, { filterFreq: 3000 });
        tone(ctx, f * 0.5, dur, 'triangle', 0.16, d);
      });
      break;
    }
    case 'sound-piano': {
      // Lush Rhodes warm Cmaj9 electric piano voicing
      [261.63, 329.63, 392.0, 493.88, 587.33].forEach((f, i) => {
        tone(ctx, f, 0.58 - i * 0.03, 'triangle', 0.18, i * 0.045, undefined, { filterFreq: 1650, attack: 0.008 });
        tone(ctx, f * 2, 0.35, 'sine', 0.07, i * 0.045);
      });
      break;
    }
    case 'sound-funk': {
      // Tight slap-bass groove + crisp hi-hat ticks
      tone(ctx, 110, 0.09, 'sawtooth', 0.34, 0, 146.83, { filterFreq: 980, q: 2.8, attack: 0.002 });
      noise(ctx, 0.035, 0.24, 0.08, 'highpass', 5200, 3200, 1.5);
      tone(ctx, 220, 0.09, 'square', 0.22, 0.13, 196, { filterFreq: 1450, attack: 0.002 });
      noise(ctx, 0.055, 0.28, 0.21, 'bandpass', 2800, 1500, 1.8);
      tone(ctx, 146.83, 0.22, 'sawtooth', 0.32, 0.23, 164.81, { filterFreq: 1200, q: 2.5 });
      break;
    }
    case 'sound-sparkle': {
      // Glittering fairy-harp upward pentatonic shimmer
      [783.99, 987.77, 1174.66, 1567.98, 1975.53, 2349.32].forEach((f, i) => {
        fmBell(ctx, f, 2.0, 95, 0.36, 0.14, i * 0.045);
        tone(ctx, f * 2, 0.22, 'sine', 0.08, i * 0.045 + 0.01);
      });
      break;
    }
    case 'sound-cyber': {
      // Cyberpunk dual-oscillator detuned glitch drop
      tone(ctx, 196, 0.14, 'sawtooth', 0.24, 0, 392, { detune: -14, filterFreq: 2800 });
      tone(ctx, 196, 0.14, 'sawtooth', 0.24, 0, 392, { detune: 14, filterFreq: 2800 });
      noise(ctx, 0.04, 0.26, 0.13, 'bandpass', 4200, 900, 3.0);
      tone(ctx, 587.33, 0.28, 'sawtooth', 0.22, 0.16, 440, { detune: 16, filterFreq: 3400, q: 3.2 });
      break;
    }
    case 'sound-royal': {
      // Majestic stadium French horn & trumpet fifths fanfare
      [
        [196, 0, 0.11],
        [293.66, 0.11, 0.11],
        [392.0, 0.22, 0.13],
        [493.88, 0.35, 0.42],
      ].forEach(([f, delay, dur]) => {
        tone(ctx, f, dur, 'sawtooth', 0.25, delay, undefined, { filterFreq: 1450, attack: 0.015 });
        tone(ctx, f * 0.5, dur, 'triangle', 0.2, delay, undefined, { attack: 0.015 });
      });
      break;
    }
    case 'arcade':
    default: {
      // Clean studio balanced pluck triad
      tone(ctx, 440, 0.1, 'triangle', 0.22, 0, undefined, { filterFreq: 2400 });
      fmBell(ctx, 659.25, 2.0, 90, 0.22, 0.18, 0.065);
      fmBell(ctx, 880, 1.5, 80, 0.32, 0.2, 0.13);
      break;
    }
  }
}

// 1. Pack-authentic tactile tap
export function playTap(seed = 0) {
  const ctx = readyCtx();
  if (!ctx) return;
  const p = pack();
  const s = Math.abs(seed);

  switch (p.id) {
    case 'sound-bamboo': {
      const f = [320, 360, 410, 460][s % 4];
      noise(ctx, 0.014, 0.2, 0, 'bandpass', 1350, 750, 4.0);
      tone(ctx, f, 0.042, 'triangle', 0.24, 0, f * 0.9, { filterFreq: 1100, attack: 0.001 });
      return;
    }
    case 'sound-bubble': {
      const f = [280, 340, 410, 480][s % 4];
      tone(ctx, f, 0.055, 'sine', 0.24, 0, f * 2.5, { attack: 0.002 });
      return;
    }
    case 'sound-chime': {
      const f = [1046.5, 1174.66, 1318.51, 1567.98][s % 4];
      fmBell(ctx, f, 2.75, 220, 0.18, 0.16, 0);
      return;
    }
    case 'sound-laser':
    case 'scifi': {
      const f = [1450, 1720, 1960][s % 3];
      tone(ctx, f, 0.055, 'sawtooth', 0.2, 0, 320, { filterFreq: 3200, q: 3.4, attack: 0.001 });
      return;
    }
    case 'retro':
    case 'sound-pixel': {
      const f = [440, 523.25, 587.33, 659.25][s % 4];
      tone(ctx, f, 0.036, 'square', 0.18, 0, f * 1.18, { filterFreq: 2800, attack: 0.001 });
      return;
    }
    case 'sound-funk': {
      const f = [110, 123.47, 130.81, 146.83][s % 4];
      tone(ctx, f, 0.05, 'sawtooth', 0.28, 0, f * 1.4, { filterFreq: 1050, q: 2.2, attack: 0.002 });
      noise(ctx, 0.018, 0.12, 0.01, 'highpass', 5200, 3200, 1.5);
      return;
    }
    case 'sound-piano':
    case 'zen': {
      const f = [349.23, 392.0, 440.0, 523.25][s % 4];
      tone(ctx, f, 0.12, 'sine', 0.2, 0, undefined, { attack: 0.006 });
      return;
    }
    case 'sound-sparkle': {
      const f = [1174.66, 1396.91, 1567.98, 1760][s % 4];
      fmBell(ctx, f, 2.0, 110, 0.16, 0.15, 0);
      return;
    }
    case 'sound-cyber': {
      tone(ctx, 480 + (s % 4) * 55, 0.045, 'sawtooth', 0.18, 0, 220, { detune: 12, filterFreq: 2800 });
      return;
    }
    case 'sound-royal': {
      tone(ctx, 261.63 + (s % 3) * 32, 0.065, 'sawtooth', 0.2, 0, undefined, { filterFreq: 1200, attack: 0.008 });
      return;
    }
    default: {
      const ratios = [1, 1.08, 1.16, 1.25, 1.33, 1.42];
      const r = ratios[s % ratios.length];
      tone(ctx, 290 * r, 0.045, 'triangle', 0.19, 0, 145 * r, { filterFreq: 1350, attack: 0.002 });
      noise(ctx, 0.015, 0.075, 0, 'bandpass', 1800 * r, 950, 3.0);
    }
  }
}

// 1b. Pack-authentic Primary CTA / Launch tap
export function playActionTap(seed = 0) {
  const ctx = readyCtx();
  if (!ctx) return;
  const p = pack();
  const s = Math.abs(seed);

  if (p.id === 'sound-bubble') {
    tone(ctx, 320, 0.06, 'sine', 0.26, 0, 920);
    tone(ctx, 520, 0.08, 'sine', 0.22, 0.05, 1480);
    return;
  }
  if (p.id === 'sound-bamboo') {
    noise(ctx, 0.018, 0.22, 0, 'bandpass', 1500, 800, 3.5);
    tone(ctx, 392, 0.07, 'triangle', 0.26, 0, 370, { filterFreq: 1200 });
    tone(ctx, 587.33, 0.09, 'triangle', 0.22, 0.055, 560, { filterFreq: 1300 });
    return;
  }
  if (p.id === 'sound-funk') {
    tone(ctx, 110, 0.08, 'sawtooth', 0.3, 0, 220, { filterFreq: 1100, q: 2.5 });
    noise(ctx, 0.03, 0.2, 0.045, 'highpass', 4800, 2800, 1.4);
    return;
  }
  if (p.id === 'sound-laser' || p.id === 'scifi') {
    tone(ctx, 1800, 0.09, 'sawtooth', 0.24, 0, 240, { filterFreq: 3800, q: 3.8 });
    return;
  }
  if (p.id === 'retro' || p.id === 'sound-pixel') {
    tone(ctx, 523.25, 0.05, 'square', 0.18, 0);
    tone(ctx, 783.99, 0.08, 'square', 0.18, 0.05);
    return;
  }
  if (p.id === 'sound-royal') {
    tone(ctx, 293.66, 0.09, 'sawtooth', 0.22, 0, undefined, { filterFreq: 1400 });
    tone(ctx, 440, 0.14, 'sawtooth', 0.2, 0.06, undefined, { filterFreq: 1600 });
    return;
  }
  const notes = [440, 493.88, 523.25, 587.33, 659.25];
  const base = notes[s % notes.length] * p.pitchMult;
  fmBell(ctx, base, 2.0, 95, 0.14 * p.decayMult, 0.16, 0);
  tone(ctx, base * 1.5, 0.08 * p.decayMult, p.accentWave, 0.12, 0.025, base * 2);
}

// 2. Tab / Screen Switch
export function playSwitch(seed = 0) {
  const ctx = readyCtx();
  if (!ctx) return;
  const p = pack();
  const offset = 1 + (Math.abs(seed) % 5) * 0.07;

  if (p.id === 'sound-bubble') {
    tone(ctx, 290 * offset, 0.08, 'sine', 0.24, 0, 980 * offset);
    return;
  }
  if (p.id === 'sound-bamboo') {
    tone(ctx, 330 * offset, 0.055, 'triangle', 0.24, 0, 440 * offset, { filterFreq: 1300 });
    noise(ctx, 0.02, 0.12, 0, 'bandpass', 1400, 900, 3.0);
    return;
  }
  if (p.id === 'sound-chime' || p.id === 'sound-sparkle') {
    fmBell(ctx, 987.77 * offset, 2.2, 160, 0.2, 0.16, 0);
    fmBell(ctx, 1318.5 * offset, 2.0, 120, 0.22, 0.14, 0.04);
    return;
  }
  noise(ctx, 0.075 * p.decayMult, 0.15, 0, 'bandpass', 620 * offset, 3600 * offset, 2.2);
  tone(ctx, 360 * offset * p.pitchMult, 0.07, p.accentWave, 0.12, 0, 720 * offset * p.pitchMult);
}

// 3. Soft falling reverse swoosh (back / close / cancel)
export function playBack() {
  const ctx = readyCtx();
  if (!ctx) return;
  const p = pack();
  noise(ctx, 0.08, 0.14, 0, 'bandpass', 2200 * p.pitchMult, 420 * p.pitchMult, 1.8);
  tone(ctx, 340 * p.pitchMult, 0.085 * p.decayMult, 'sine', 0.14, 0, 140 * p.pitchMult);
}

// 4. Snappy paper card flip
export function playFlip() {
  const ctx = readyCtx();
  if (!ctx) return;
  const p = pack();
  noise(ctx, 0.045, 0.24, 0, 'highpass', 2400, 5600, 1.1);
  tone(ctx, 195 * p.pitchMult, 0.045, 'triangle', 0.14, 0.015, 520 * p.pitchMult);
}

// 5. Mechanical toggle tick
export function playTick(seed = 0) {
  const ctx = readyCtx();
  if (!ctx) return;
  const p = pack();
  const pitch = (Math.abs(seed) % 2 === 0 ? 1850 : 2250) * p.pitchMult;
  tone(ctx, pitch, 0.018, p.id === 'zen' || p.id === 'sound-piano' ? 'sine' : 'square', 0.12, 0, 880 * p.pitchMult, {
    filterFreq: 3800,
    attack: 0.001,
  });
}

// 6. Paper-plane / Laser / Bubble Send
export function playSend() {
  const ctx = readyCtx();
  if (!ctx) return;
  const p = pack();
  if (p.id === 'sound-bubble') {
    tone(ctx, 260, 0.11, 'sine', 0.26, 0, 1320);
    return;
  }
  if (p.id === 'sound-laser' || p.id === 'scifi') {
    tone(ctx, 520, 0.12, 'sawtooth', 0.22, 0, 1850, { filterFreq: 3400, q: 3.0 });
    return;
  }
  noise(ctx, 0.15, 0.2, 0, 'bandpass', 700, 4400, 2.2);
  tone(ctx, 280 * p.pitchMult, 0.13 * p.decayMult, p.accentWave, 0.2, 0, 1080 * p.pitchMult);
}

// 7. Receive message knock
export function playReceive() {
  const ctx = readyCtx();
  if (!ctx) return;
  const p = pack();
  if (p.id === 'sound-chime' || p.id === 'sound-sparkle') {
    fmBell(ctx, 783.99, 2.0, 140, 0.22, 0.18, 0);
    fmBell(ctx, 1174.66, 2.0, 110, 0.28, 0.18, 0.08);
    return;
  }
  tone(ctx, 330 * p.pitchMult, 0.09 * p.decayMult, 'sine', 0.22, 0, 320 * p.pitchMult);
  tone(ctx, 523.25 * p.pitchMult, 0.14 * p.decayMult, p.wave, 0.2, 0.075, 510 * p.pitchMult, {
    filterFreq: 1400,
  });
}

// 8. Notification alert
export function playNotification() {
  const ctx = readyCtx();
  if (!ctx) return;
  const p = pack();
  if (p.id === 'sound-royal') {
    tone(ctx, 392, 0.12, 'sawtooth', 0.22, 0, undefined, { filterFreq: 1600 });
    tone(ctx, 587.33, 0.26, 'sawtooth', 0.22, 0.1, undefined, { filterFreq: 1900 });
    return;
  }
  if (p.id === 'sound-bubble') {
    tone(ctx, 360, 0.09, 'sine', 0.24, 0, 1220);
    tone(ctx, 580, 0.11, 'sine', 0.22, 0.08, 1720);
    return;
  }
  tone(ctx, 580 * p.pitchMult, 0.12, 'sine', 0.22, 0, 1420 * p.pitchMult, { attack: 0.003 });
  fmBell(ctx, 1567.98 * p.pitchMult, 2.0, 260, 0.36 * p.decayMult, 0.16, 0.06);
}

// 9. Like reaction
export function playLike() {
  const ctx = readyCtx();
  if (!ctx) return;
  const p = pack();
  tone(ctx, 220 * p.pitchMult, 0.06, 'sine', 0.26, 0, 820 * p.pitchMult, { attack: 0.002 });
  tone(ctx, 940 * p.pitchMult, 0.085, 'sine', 0.2, 0.05, 1680 * p.pitchMult, { attack: 0.002 });
}

// 10. Join chime
export function playJoin() {
  const ctx = readyCtx();
  if (!ctx) return;
  const p = pack();
  tone(ctx, 196 * p.pitchMult, 0.065, 'square', 0.15, 0, 440 * p.pitchMult, { filterFreq: 1500 });
  fmBell(ctx, 880 * p.pitchMult, 1.5, 140, 0.26 * p.decayMult, 0.2, 0.065);
}

// 11. Correct answer chord (adapts per sound pack)
export function playCorrect() {
  const ctx = readyCtx();
  if (!ctx) return;
  const p = pack();
  if (p.id === 'sound-piano') {
    [261.63, 329.63, 392, 493.88].forEach((f, i) =>
      tone(ctx, f, 0.34, 'triangle', 0.18, i * 0.045, undefined, { filterFreq: 1700 })
    );
    return;
  }
  if (p.id === 'sound-sparkle') {
    [659.25, 880, 1174.66, 1567.98].forEach((f, i) => fmBell(ctx, f, 2.0, 90, 0.28, 0.16, i * 0.05));
    return;
  }
  tone(ctx, 440 * p.pitchMult, 0.16 * p.decayMult, p.wave, 0.22, 0, undefined, { filterFreq: 2200 });
  tone(ctx, 554.37 * p.pitchMult, 0.2 * p.decayMult, p.wave, 0.2, 0.06, undefined, { filterFreq: 2400 });
  tone(ctx, 659.25 * p.pitchMult, 0.32 * p.decayMult, p.accentWave, 0.24, 0.12);
}

// 12. Wrong buzzer
export function playWrong() {
  const ctx = readyCtx();
  if (!ctx) return;
  tone(ctx, 196, 0.14, 'sawtooth', 0.28, 0, 184, { filterFreq: 680, q: 2.8 });
  tone(ctx, 185, 0.14, 'sawtooth', 0.28, 0.14, 173, { filterFreq: 590, q: 2.8 });
  tone(ctx, 174.6, 0.14, 'sawtooth', 0.28, 0.28, 162, { filterFreq: 510, q: 2.8 });
  tone(ctx, 164.8, 0.44, 'sawtooth', 0.3, 0.42, 118, { filterFreq: 400, q: 3.2 });
}

export function playErrorSoft() {
  const ctx = readyCtx();
  if (!ctx) return;
  tone(ctx, 290, 0.09, 'triangle', 0.18, 0, 130);
}

export function playError() {
  playErrorSoft();
}

// 13. Coin pickup (pack-distinct!)
export function playCoin() {
  const ctx = readyCtx();
  if (!ctx) return;
  const p = pack();
  if (p.id === 'sound-bubble') {
    tone(ctx, 380, 0.07, 'sine', 0.28, 0, 1140);
    tone(ctx, 620, 0.16, 'sine', 0.24, 0.07, 1760);
    return;
  }
  if (p.id === 'sound-chime' || p.id === 'sound-sparkle') {
    fmBell(ctx, 1318.51, 2.0, 180, 0.22, 0.2, 0);
    fmBell(ctx, 1975.53, 2.0, 140, 0.36, 0.2, 0.075);
    return;
  }
  if (p.id === 'sound-bamboo') {
    tone(ctx, 587.33, 0.06, 'triangle', 0.26, 0, 560, { filterFreq: 1300 });
    tone(ctx, 880, 0.12, 'triangle', 0.24, 0.07, 840, { filterFreq: 1500 });
    return;
  }
  tone(ctx, 987.77 * p.pitchMult, 0.075, p.wave === 'sine' ? 'triangle' : 'square', 0.22, 0, undefined, { filterFreq: 4600, attack: 0.002 });
  tone(ctx, 1318.51 * p.pitchMult, 0.36 * p.decayMult, p.wave === 'sine' ? 'triangle' : 'square', 0.2, 0.075, undefined, { filterFreq: 4200, attack: 0.002 });
}

// 14. Streak power chord
export function playStreak() {
  const ctx = readyCtx();
  if (!ctx) return;
  const p = pack();
  noise(ctx, 0.1, 0.34, 0, 'bandpass', 2200, 1000, 1.3);
  tone(ctx, 293.66 * p.pitchMult, 0.16, 'sawtooth', 0.26, 0.04, undefined, { filterFreq: 1700 });
  tone(ctx, 440 * p.pitchMult, 0.3, 'sawtooth', 0.26, 0.12, undefined, { filterFreq: 2300 });
  tone(ctx, 587.33 * p.pitchMult, 0.42 * p.decayMult, 'square', 0.2, 0.19, undefined, { filterFreq: 2600 });
}

// 15. Level Up arpeggio
export function playLevelUp() {
  const ctx = readyCtx();
  if (!ctx) return;
  const p = pack();
  tone(ctx, 73.42, 0.62, 'sine', 0.38, 0, 48);
  [261.63, 329.63, 392, 523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
    tone(ctx, f * p.pitchMult, (i === 6 ? 0.58 : 0.11) * p.decayMult, i % 2 === 0 ? p.wave : p.accentWave, 0.2, i * 0.075, undefined, { filterFreq: 3200 });
  });
}

// 16. Badge unlock
export function playBadgeUnlock() {
  const ctx = readyCtx();
  if (!ctx) return;
  const p = pack();
  fmBell(ctx, 1318.51 * p.pitchMult, 3.0, 420, 0.38 * p.decayMult, 0.22, 0);
  fmBell(ctx, 1760 * p.pitchMult, 2.5, 310, 0.44 * p.decayMult, 0.2, 0.075);
  fmBell(ctx, 2637.02 * p.pitchMult, 2.0, 240, 0.58 * p.decayMult, 0.2, 0.15);
}

// 17. Race countdown
export function playStartGame() {
  const ctx = readyCtx();
  if (!ctx) return;
  const p = pack();
  tone(ctx, 440 * p.pitchMult, 0.085, 'square', 0.22, 0, undefined, { filterFreq: 1900 });
  tone(ctx, 440 * p.pitchMult, 0.085, 'square', 0.22, 0.15, undefined, { filterFreq: 1900 });
  tone(ctx, 880 * p.pitchMult, 0.32, 'sawtooth', 0.3, 0.3, undefined, { filterFreq: 2800 });
}

export function playCountdownTick(go = false) {
  const ctx = readyCtx();
  if (!ctx) return;
  if (go) {
    tone(ctx, 880, 0.28, 'sawtooth', 0.28, 0, 1046.5, { filterFreq: 3000 });
  } else {
    tone(ctx, 440, 0.09, 'square', 0.2, 0, undefined, { filterFreq: 1600 });
  }
}

export function playSuccessFanfare() {
  playCorrect();
}

// 18. Pack-aware Victory fanfare
export function playVictory() {
  const ctx = readyCtx();
  if (!ctx) return;
  const p = pack();
  if (p.id === 'sound-piano' || p.id === 'zen') {
    [261.63, 329.63, 392.0, 493.88, 523.25, 659.25].forEach((f, i) => {
      tone(ctx, f, 0.45, 'triangle', 0.2, i * 0.08, undefined, { filterFreq: 1900 });
    });
    return;
  }
  if (p.id === 'sound-chime' || p.id === 'sound-sparkle') {
    [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98].forEach((f, i) => {
      fmBell(ctx, f, 2.0, 160, 0.45, 0.18, i * 0.08);
    });
    return;
  }
  const notes = [
    { f: 392.0, t: 0, d: 0.11 },
    { f: 523.25, t: 0.12, d: 0.11 },
    { f: 659.25, t: 0.24, d: 0.11 },
    { f: 783.99, t: 0.36, d: 0.22 },
    { f: 659.25, t: 0.58, d: 0.1 },
    { f: 783.99, t: 0.69, d: 0.42 },
  ];
  notes.forEach((n) => {
    tone(ctx, n.f * p.pitchMult, n.d * p.decayMult, p.wave, 0.24, n.t, undefined, { filterFreq: 1900, attack: 0.01 });
    tone(ctx, n.f * 0.5 * p.pitchMult, n.d * p.decayMult, 'triangle', 0.18, n.t);
  });
}

// 19. Match boing
export function playMatch() {
  const ctx = readyCtx();
  if (!ctx) return;
  const p = pack();
  tone(ctx, 210 * p.pitchMult, 0.13, 'sine', 0.28, 0, 820 * p.pitchMult);
  tone(ctx, 820 * p.pitchMult, 0.11, 'triangle', 0.18, 0.075, 420 * p.pitchMult);
}

// 20. Wheel tick
export function playWheelTick() {
  const ctx = readyCtx();
  if (!ctx) return;
  noise(ctx, 0.015, 0.22, 0, 'bandpass', 1900, 850, 4.5);
}

// 21. Launch intro chime (with automatic HTMLAudio WAV fallback)
let cachedIntroWavUrl: string | null = null;

function getIntroWavUrl(): string | null {
  if (cachedIntroWavUrl) return cachedIntroWavUrl;
  if (typeof window === 'undefined' || typeof Blob === 'undefined' || !URL?.createObjectURL) {
    return null;
  }
  try {
    const sampleRate = 22050;
    const durationSec = 1.15;
    const numSamples = Math.floor(sampleRate * durationSec);
    const buffer = new ArrayBuffer(44 + numSamples * 2);
    const view = new DataView(buffer);
    const writeStr = (offset: number, s: string) => {
      for (let i = 0; i < s.length; i++) view.setUint8(offset + i, s.charCodeAt(i));
    };
    writeStr(0, 'RIFF');
    view.setUint32(4, 36 + numSamples * 2, true);
    writeStr(8, 'WAVE');
    writeStr(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    writeStr(36, 'data');
    view.setUint32(40, numSamples * 2, true);

    const notes = [
      { f: 130.81, start: 0.0, dur: 0.72, amp: 0.22 },
      { f: 261.63, start: 0.02, dur: 0.86, amp: 0.2 },
      { f: 392.0, start: 0.11, dur: 0.82, amp: 0.18 },
      { f: 523.25, start: 0.21, dur: 0.85, amp: 0.22 },
      { f: 1046.5, start: 0.32, dur: 0.65, amp: 0.12 },
    ];
    for (let i = 0; i < numSamples; i++) {
      const t = i / sampleRate;
      let sample = 0;
      for (const n of notes) {
        if (t >= n.start && t <= n.start + n.dur) {
          const lt = t - n.start;
          const env = Math.min(1, lt / 0.025) * Math.exp(-lt * 3.4);
          sample += Math.sin(2 * Math.PI * n.f * lt) * n.amp * env;
        }
      }
      const clamped = Math.max(-0.92, Math.min(0.92, sample));
      view.setInt16(44 + i * 2, Math.round(clamped * 32767), true);
    }
    const blob = new Blob([buffer], { type: 'audio/wav' });
    cachedIntroWavUrl = URL.createObjectURL(blob);
    return cachedIntroWavUrl;
  } catch {
    return null;
  }
}

function tryHtmlAudioIntroFallback(onSuccess: () => void, onBlocked: () => void) {
  try {
    const url = getIntroWavUrl();
    if (!url || typeof Audio === 'undefined') {
      onBlocked();
      return;
    }
    const audio = new Audio(url);
    audio.volume = Math.min(1, LOUDNESS_GAIN[getSoundLoudness()]);
    const p = audio.play();
    if (p && typeof p.then === 'function') {
      p.then(() => onSuccess()).catch(() => onBlocked());
    } else {
      onSuccess();
    }
  } catch {
    onBlocked();
  }
}

function triggerIntroAudio(ctx: AudioContext) {
  lastExplicitSoundMs = performance.now();
  tone(ctx, 130.81, 0.72, 'sine', 0.28, 0, undefined, { attack: 0.04 });
  fmBell(ctx, 261.63, 2.0, 60, 0.9, 0.24, 0.02);
  fmBell(ctx, 392.0, 2.0, 55, 0.86, 0.22, 0.11);
  fmBell(ctx, 523.25, 1.5, 95, 0.92, 0.26, 0.21);
  fmBell(ctx, 1046.5, 2.0, 40, 0.65, 0.12, 0.32);
}

export function playFunkyIntro(force = false) {
  if (!isSoundEnabled()) return;
  const now = performance.now();
  if (!force && now - lastIntroPlayedMs < 900) return;
  const ctx = ensureContext();
  if (!ctx) {
    tryHtmlAudioIntroFallback(
      () => {
        pendingIntroReplay = false;
        setIntroBlocked(false);
        lastIntroPlayedMs = performance.now();
      },
      () => setIntroBlocked(true)
    );
    return;
  }
  if (ctx.state === 'suspended') {
    pendingIntroReplay = true;
    ctx
      .resume()
      .then(() => {
        if (ctx.state === 'running') {
          setIntroBlocked(false);
          if (pendingIntroReplay || force) {
            pendingIntroReplay = false;
            lastIntroPlayedMs = performance.now();
            triggerIntroAudio(ctx);
          }
        } else {
          tryHtmlAudioIntroFallback(
            () => {
              pendingIntroReplay = false;
              setIntroBlocked(false);
              lastIntroPlayedMs = performance.now();
            },
            () => setIntroBlocked(true)
          );
        }
      })
      .catch(() => {
        tryHtmlAudioIntroFallback(
          () => {
            pendingIntroReplay = false;
            setIntroBlocked(false);
            lastIntroPlayedMs = performance.now();
          },
          () => setIntroBlocked(true)
        );
      });
    return;
  }
  pendingIntroReplay = false;
  setIntroBlocked(false);
  lastIntroPlayedMs = now;
  triggerIntroAudio(ctx);
}

// 22. Vault slam
export function playVaultLock() {
  const ctx = readyCtx();
  if (!ctx) return;
  noise(ctx, 0.09, 0.44, 0, 'bandpass', 580, 140, 1.1);
  tone(ctx, 90, 0.15, 'square', 0.34, 0, 38, { filterFreq: 250 });
  noise(ctx, 0.14, 0.48, 0.16, 'lowpass', 720, 100, 1.5);
  tone(ctx, 68, 0.3, 'sine', 0.46, 0.16, 34);
}

// 23. Vault unlock
export function playVaultUnlock() {
  const ctx = readyCtx();
  if (!ctx) return;
  tone(ctx, 740, 0.025, 'square', 0.18, 0, 420, { filterFreq: 2100 });
  tone(ctx, 910, 0.025, 'square', 0.18, 0.09, 520, { filterFreq: 2300 });
  tone(ctx, 1140, 0.03, 'square', 0.2, 0.18, 620, { filterFreq: 2600 });
  noise(ctx, 0.28, 0.22, 0.25, 'bandpass', 2600, 720, 1.1);
  fmBell(ctx, 987.77, 2.0, 95, 0.42, 0.2, 0.32);
}

// 24. Calls
export function playRing() {
  const ctx = readyCtx();
  if (!ctx) return;
  tone(ctx, 440, 0.24, 'sine', 0.2, 0);
  tone(ctx, 480, 0.24, 'sine', 0.2, 0);
}

export function playCallConnect() {
  const ctx = readyCtx();
  if (!ctx) return;
  tone(ctx, 350, 0.075, 'sine', 0.18, 0);
  tone(ctx, 587.33, 0.16, 'sine', 0.22, 0.075);
}

export function playCallEnd() {
  const ctx = readyCtx();
  if (!ctx) return;
  tone(ctx, 480, 0.11, 'sine', 0.2, 0, 250);
  tone(ctx, 250, 0.18, 'sine', 0.18, 0.09, 130);
}

export function playToneForGrid(index: number) {
  const ctx = readyCtx();
  if (!ctx) return;
  const p = pack();
  const scale = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99];
  const f = scale[index % scale.length] * p.pitchMult;
  fmBell(ctx, f, 2.0, 100, 0.26 * p.decayMult, 0.22, 0);
}

// 25. Fire burn
export function playBurn() {
  const ctx = readyCtx();
  if (!ctx) return;
  noise(ctx, 0.85, 0.38, 0, 'bandpass', 2900, 280, 0.82);
  noise(ctx, 0.22, 0.3, 0.08, 'highpass', 4200, 1600, 2.0);
  [0.12, 0.26, 0.4, 0.55, 0.69].forEach((t, i) => {
    noise(ctx, 0.036, 0.32 - i * 0.03, t, 'highpass', 3600 + i * 480, 2100, 3.0);
  });
  tone(ctx, 160, 0.6, 'sawtooth', 0.18, 0.03, 42, { filterFreq: 360 });
}

// 26. Boss Raid
export function playBossHit(critical = false) {
  const ctx = readyCtx();
  if (!ctx) return;
  noise(ctx, 0.09, critical ? 0.42 : 0.28, 0, 'highpass', 3400, 880, 2.4);
  noise(ctx, critical ? 0.34 : 0.2, critical ? 0.44 : 0.3, 0.02, 'lowpass', 980, 88, 1.4);
  tone(ctx, critical ? 165 : 110, 0.28, 'sine', critical ? 0.52 : 0.4, 0, 30);
  tone(ctx, critical ? 92 : 70, 0.15, 'sawtooth', critical ? 0.28 : 0.18, 0.01, 28, { filterFreq: 260 });
  if (critical) {
    fmBell(ctx, 1174.66, 2.75, 440, 0.36, 0.28, 0.04);
    fmBell(ctx, 1567.98, 2.0, 200, 0.44, 0.22, 0.12);
  }
}

export function playBossVictory() {
  const ctx = readyCtx();
  if (!ctx) return;
  tone(ctx, 146.83, 0.68, 'sawtooth', 0.28, 0, undefined, { filterFreq: 720 });
  [293.66, 369.99, 440, 587.33].forEach((f, i) => {
    tone(ctx, f, 0.58, 'sawtooth', 0.21, i * 0.08, undefined, { filterFreq: 1750 });
  });
  fmBell(ctx, 1174.66, 2.0, 240, 0.72, 0.26, 0.34);
  noise(ctx, 0.38, 0.16, 0.32, 'highpass', 4800, 2400, 0.9);
}

// 28. Pet Chirp
export function playPetChirp() {
  const ctx = readyCtx();
  if (!ctx) return;
  tone(ctx, 680, 0.045, 'sine', 0.24, 0, 1340, { attack: 0.003 });
  tone(ctx, 900, 0.045, 'triangle', 0.24, 0.055, 1620, { attack: 0.003 });
  tone(ctx, 1180, 0.095, 'sine', 0.28, 0.11, 2100, { attack: 0.003 });
}

// 29. Podcast cue
export function playPodcastCue() {
  const ctx = readyCtx();
  if (!ctx) return;
  fmBell(ctx, 440, 1.5, 65, 0.22, 0.2, 0);
  fmBell(ctx, 659.25, 1.5, 70, 0.36, 0.24, 0.09);
  tone(ctx, 1318.5, 0.26, 'sine', 0.12, 0.14);
}

// 30. Wind-chime cascade
export function playStarChime(seed = 0) {
  const ctx = readyCtx();
  if (!ctx) return;
  const bases = [523.25, 587.33, 659.25, 783.99, 880];
  const root = bases[Math.abs(seed) % bases.length];
  [1, 1.25, 1.5, 2.0].forEach((mult, i) => {
    fmBell(ctx, root * mult, 2.4, 150, 0.44 - i * 0.05, 0.18, i * 0.055);
  });
}

// 31. Jump
export function playJump() {
  const ctx = readyCtx();
  if (!ctx) return;
  tone(ctx, 170, 0.065, 'sine', 0.26, 0, 560, { attack: 0.002 });
  tone(ctx, 440, 0.095, 'triangle', 0.18, 0.045, 820, { attack: 0.003 });
  tone(ctx, 320, 0.05, 'sine', 0.12, 0.11, 480, { attack: 0.002 });
}

// 32. Game Over
export function playGameOver() {
  const ctx = readyCtx();
  if (!ctx) return;
  tone(ctx, 392.0, 0.14, 'square', 0.2, 0, 369.99, { filterFreq: 1100 });
  tone(ctx, 349.23, 0.14, 'square', 0.2, 0.14, 329.63, { filterFreq: 980 });
  tone(ctx, 311.13, 0.16, 'sawtooth', 0.22, 0.28, 277.18, { filterFreq: 760 });
  tone(ctx, 261.63, 0.44, 'sawtooth', 0.24, 0.44, 120.0, { filterFreq: 500 });
}

// 33. Laser pew
export function playLaser() {
  const ctx = readyCtx();
  if (!ctx) return;
  const p = pack();
  tone(ctx, 1980 * p.pitchMult, 0.11, 'sawtooth', 0.26, 0, 180, {
    filterFreq: 3600,
    q: 3.5,
    attack: 0.002,
  });
  noise(ctx, 0.045, 0.16, 0, 'highpass', 3200, 1200, 2.2);
}

// 34. Boost
export function playBoost() {
  const ctx = readyCtx();
  if (!ctx) return;
  const p = pack();
  noise(ctx, 0.36, 0.34, 0, 'bandpass', 280, 4800, 1.5);
  tone(ctx, 140 * p.pitchMult, 0.34, 'sawtooth', 0.24, 0, 860 * p.pitchMult, {
    filterFreq: 2200,
  });
  tone(ctx, 280 * p.pitchMult, 0.26, 'sine', 0.18, 0.06, 1240 * p.pitchMult);
}

// 35. Shield
export function playShield() {
  const ctx = readyCtx();
  if (!ctx) return;
  const p = pack();
  tone(ctx, 260 * p.pitchMult, 0.3, 'triangle', 0.24, 0, 520 * p.pitchMult, { filterFreq: 1800 });
  fmBell(ctx, 783.99 * p.pitchMult, 1.5, 160, 0.42, 0.2, 0.05);
  fmBell(ctx, 1046.5 * p.pitchMult, 2.0, 120, 0.48, 0.18, 0.12);
}

// 36. Arena goal
export function playGoal() {
  const ctx = readyCtx();
  if (!ctx) return;
  const p = pack();
  tone(ctx, 130.81, 0.55, 'sawtooth', 0.26, 0, undefined, { filterFreq: 760 });
  [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
    tone(ctx, f * p.pitchMult, 0.52, 'sawtooth', 0.2, i * 0.055, undefined, { filterFreq: 2200 });
  });
  fmBell(ctx, 1567.98 * p.pitchMult, 2.0, 260, 0.65, 0.22, 0.22);
  noise(ctx, 0.42, 0.18, 0.18, 'bandpass', 1800, 3200, 0.8);
}

// 37. Chess / Tabletop move
export function playChessMove(capture = false) {
  const ctx = readyCtx();
  if (!ctx) return;
  if (capture) {
    noise(ctx, 0.04, 0.34, 0, 'bandpass', 1400, 620, 1.8);
    tone(ctx, 210, 0.075, 'triangle', 0.28, 0, 95, { filterFreq: 950, attack: 0.002 });
    tone(ctx, 580, 0.055, 'sine', 0.14, 0.015, 290);
  } else {
    noise(ctx, 0.024, 0.22, 0, 'bandpass', 1200, 520, 2.2);
    tone(ctx, 175, 0.055, 'triangle', 0.24, 0, 88, { filterFreq: 800, attack: 0.002 });
  }
}

// 38. Dice roll
export function playDiceRoll() {
  const ctx = readyCtx();
  if (!ctx) return;
  [0, 0.055, 0.115, 0.185].forEach((delay, idx) => {
    const f = 920 + idx * 140 + Math.random() * 110;
    noise(ctx, 0.026, 0.22, delay, 'bandpass', f, f * 0.6, 3.0);
    tone(ctx, 420 + idx * 45, 0.024, 'triangle', 0.15, delay, 260);
  });
}

// 39. Cricket bat hit
export function playCricketHit(boundary = false) {
  const ctx = readyCtx();
  if (!ctx) return;
  noise(ctx, 0.05, 0.36, 0, 'bandpass', 1900, 720, 1.6);
  tone(ctx, 195, 0.09, 'triangle', 0.34, 0, 76, { filterFreq: 1100, attack: 0.001 });
  if (boundary) {
    fmBell(ctx, 880, 2.0, 160, 0.35, 0.2, 0.07);
    fmBell(ctx, 1318.5, 1.5, 140, 0.42, 0.18, 0.14);
  }
}

// 40. Pocket / Carrom clack
export function playPocket() {
  const ctx = readyCtx();
  if (!ctx) return;
  tone(ctx, 1280, 0.025, 'sine', 0.22, 0, 780);
  noise(ctx, 0.09, 0.2, 0.04, 'lowpass', 950, 280, 1.4);
  tone(ctx, 150, 0.11, 'sine', 0.24, 0.045, 82);
}

// 41. Coach tip chime
export function playCoachTip() {
  const ctx = readyCtx();
  if (!ctx) return;
  fmBell(ctx, 659.25, 2.0, 80, 0.22, 0.16, 0);
  fmBell(ctx, 987.77, 1.5, 95, 0.28, 0.18, 0.07);
}

// 42. Distinct 6-family instrument synthesis across all 50 Profile Entry Animations
export function playEntryEffect(seedText = '') {
  const ctx = readyCtx();
  if (!ctx) return;
  const seed = labelHash(seedText || 'entry');
  const family = seed % 6;

  switch (family) {
    case 0: {
      // Cosmic warp + FM shimmer
      noise(ctx, 0.18, 0.16, 0, 'bandpass', 480, 3800, 2.2);
      fmBell(ctx, 523.25, 2.0, 140, 0.34, 0.18, 0.03);
      fmBell(ctx, 1046.5, 1.5, 120, 0.42, 0.18, 0.11);
      break;
    }
    case 1: {
      // Slap-bass cyber drop
      tone(ctx, 98, 0.18, 'sawtooth', 0.28, 0, 196, { filterFreq: 1100, q: 2.5 });
      noise(ctx, 0.04, 0.22, 0.07, 'highpass', 4500, 2600, 1.5);
      tone(ctx, 392, 0.24, 'triangle', 0.2, 0.12, 587.33);
      break;
    }
    case 2: {
      // Fairy harp sparkle cascade
      [659.25, 880, 1174.66, 1567.98].forEach((f, i) => {
        fmBell(ctx, f, 2.0, 95, 0.3, 0.14, i * 0.045);
      });
      break;
    }
    case 3: {
      // Royal stadium horn entrance
      tone(ctx, 220, 0.12, 'sawtooth', 0.22, 0, undefined, { filterFreq: 1400 });
      tone(ctx, 329.63, 0.14, 'sawtooth', 0.22, 0.09, undefined, { filterFreq: 1650 });
      tone(ctx, 440, 0.36, 'sawtooth', 0.22, 0.18, undefined, { filterFreq: 2100 });
      break;
    }
    case 4: {
      // Bubbly neon bounce entrance
      tone(ctx, 240, 0.07, 'sine', 0.26, 0, 880);
      tone(ctx, 420, 0.09, 'sine', 0.24, 0.065, 1380);
      fmBell(ctx, 1174.66, 2.0, 90, 0.28, 0.16, 0.14);
      break;
    }
    default: {
      // Zen thunderbowl shimmer
      tone(ctx, 196, 0.45, 'sine', 0.28, 0, 190);
      fmBell(ctx, 587.33, 2.5, 180, 0.46, 0.22, 0.06);
      fmBell(ctx, 880, 2.0, 110, 0.48, 0.2, 0.14);
      break;
    }
  }
}

// 43. Apex Pet Roar / Growl Synth
export function playPetRoar(speciesId = 'cerberus') {
  const ctx = readyCtx();
  if (!ctx) return;
  const s = labelHash(speciesId);
  const base = 78 + (s % 5) * 14;
  noise(ctx, 0.34, 0.22, 0, 'bandpass', 640 + (s % 4) * 180, 140, 1.4);
  tone(ctx, base * 1.4, 0.3, 'sawtooth', 0.22, 0, base * 0.55, { filterFreq: 520, q: 2.0 });
  tone(ctx, base * 2.1, 0.24, 'sawtooth', 0.16, 0.04, base * 0.85, { detune: 14, filterFreq: 860 });
  tone(ctx, base, 0.32, 'sine', 0.26, 0.02, 42);
}

// 44. Emote Blast for Search/Profile Entry
export function playEmoteBlast(emoteId = 'slash') {
  const ctx = readyCtx();
  if (!ctx) return;
  noise(ctx, 0.18, 0.2, 0, 'bandpass', 2400, 480, 2.0);
  tone(ctx, 120, 0.22, 'sine', 0.26, 0, 42);
  const s = labelHash(emoteId);
  const f = 523.25 + (s % 5) * 110;
  fmBell(ctx, f, 2.2, 160, 0.28, 0.18, 0.04);
  fmBell(ctx, f * 1.5, 2.0, 130, 0.34, 0.16, 0.1);
}

// 45. Card Pack Rip & Rarity Reveal
export function playPackOpenStart() {
  const ctx = readyCtx();
  if (!ctx) return;
  noise(ctx, 0.22, 0.22, 0, 'bandpass', 900, 3800, 1.8);
  tone(ctx, 160, 0.24, 'sawtooth', 0.2, 0.02, 620, { filterFreq: 2000 });
  fmBell(ctx, 880, 2.0, 140, 0.28, 0.18, 0.16);
}

export function playPackReveal(rarity: 'common' | 'uncommon' | 'rare' | 'ultra-rare' | 'hyper-special' | 'legendary') {
  const ctx = readyCtx();
  if (!ctx) return;
  if (rarity === 'legendary') {
    tone(ctx, 98, 0.56, 'sine', 0.28, 0, 44);
    [523.25, 659.25, 783.99, 1046.5, 1567.98, 2093.0].forEach((f, i) => {
      fmBell(ctx, f, 2.0, 180, 0.5, 0.18, i * 0.055);
    });
    return;
  }
  if (rarity === 'hyper-special') {
    tone(ctx, 130.81, 0.42, 'sawtooth', 0.22, 0, undefined, { filterFreq: 1600 });
    [587.33, 880, 1174.66, 1760].forEach((f, i) => fmBell(ctx, f, 2.0, 160, 0.4, 0.18, i * 0.06));
    return;
  }
  if (rarity === 'ultra-rare') {
    [440, 659.25, 880, 1318.5].forEach((f, i) => fmBell(ctx, f, 2.0, 140, 0.34, 0.16, i * 0.05));
    return;
  }
  if (rarity === 'rare') {
    fmBell(ctx, 659.25, 2.0, 100, 0.26, 0.16, 0);
    fmBell(ctx, 987.77, 1.5, 95, 0.3, 0.16, 0.07);
    return;
  }
  if (rarity === 'uncommon') {
    tone(ctx, 523.25, 0.14, 'triangle', 0.18, 0);
    tone(ctx, 659.25, 0.2, 'triangle', 0.16, 0.06);
    return;
  }
  tone(ctx, 440, 0.11, 'triangle', 0.16, 0, 520);
}

// 46. 3D Shooter Plasma Shot
export function playPlasmaShot() {
  const ctx = readyCtx();
  if (!ctx) return;
  tone(ctx, 1380, 0.11, 'sawtooth', 0.16, 0, 190, { filterFreq: 3200, q: 2.2 });
  tone(ctx, 640, 0.08, 'triangle', 0.14, 0, 110);
}

// 47. 3D Shooter Drone Hit & Explosion
export function playDroneHit() {
  const ctx = readyCtx();
  if (!ctx) return;
  noise(ctx, 0.09, 0.18, 0, 'bandpass', 2200, 620, 1.8);
  tone(ctx, 520, 0.07, 'square', 0.14, 0, 220);
}

export function playExplosion() {
  const ctx = readyCtx();
  if (!ctx) return;
  noise(ctx, 0.42, 0.28, 0, 'lowpass', 1200, 140, 1.2);
  tone(ctx, 115, 0.36, 'sawtooth', 0.22, 0, 34, { filterFreq: 420 });
  tone(ctx, 72, 0.4, 'sine', 0.26, 0, 28);
}

// 48. Open-World Car Enter/Exit & Nitro Boost
export function playCarToggle(entering = true) {
  const ctx = readyCtx();
  if (!ctx) return;
  if (entering) {
    tone(ctx, 140, 0.16, 'sawtooth', 0.18, 0, 320, { filterFreq: 900 });
    tone(ctx, 280, 0.2, 'triangle', 0.16, 0.06, 480);
  } else {
    tone(ctx, 360, 0.12, 'triangle', 0.16, 0, 160);
    noise(ctx, 0.08, 0.12, 0.04, 'bandpass', 1100, 420, 1.4);
  }
}

export function playEngineBoost() {
  const ctx = readyCtx();
  if (!ctx) return;
  tone(ctx, 110, 0.28, 'sawtooth', 0.2, 0, 420, { filterFreq: 1600, q: 1.6 });
  noise(ctx, 0.24, 0.16, 0.02, 'bandpass', 1400, 3600, 1.5);
}

export function playCrystalPickup() {
  const ctx = readyCtx();
  if (!ctx) return;
  fmBell(ctx, 987.77, 2.0, 110, 0.2, 0.14, 0);
  fmBell(ctx, 1479.98, 2.0, 120, 0.26, 0.16, 0.055);
}

// 49. Mork 3D Anime Buddy Reactions
export function playMorkGiggle() {
  const ctx = readyCtx();
  if (!ctx) return;
  [660, 880, 1100, 990].forEach((f, i) => {
    tone(ctx, f, 0.09, 'sine', 0.14, i * 0.055, f * 1.18);
  });
}

export function playMorkDizzy() {
  const ctx = readyCtx();
  if (!ctx) return;
  tone(ctx, 740, 0.24, 'sine', 0.16, 0, 320);
  tone(ctx, 420, 0.22, 'triangle', 0.14, 0.09, 980);
  tone(ctx, 880, 0.2, 'sine', 0.12, 0.18, 280);
}

// 50. 3D Chemistry Lab Reaction FX
export function playLabFizz() {
  const ctx = readyCtx();
  if (!ctx) return;
  noise(ctx, 0.45, 0.16, 0, 'highpass', 2400, 4800, 1.1);
  [380, 560, 740, 620].forEach((f, i) => {
    tone(ctx, f, 0.07, 'sine', 0.08, i * 0.08, f * 1.6);
  });
}

export function playLabSpark() {
  const ctx = readyCtx();
  if (!ctx) return;
  noise(ctx, 0.24, 0.22, 0, 'bandpass', 3200, 900, 2.2);
  fmBell(ctx, 1320, 3.0, 220, 0.22, 0.14, 0.02);
}

// 51. Cinematic Full-Screen 3D Dangerous Entry Soundscape
export function playDangerEntry(group: 'Kinetic' | 'Cyber' | 'Cosmic' | 'Elemental' | 'Royal' = 'Royal') {
  const ctx = readyCtx();
  if (!ctx) return;

  // Massive sub-bass impact drop ("BWAAAHM")
  tone(ctx, 92, 1.35, 'sawtooth', 0.28, 0, 34, { filterFreq: 340, q: 2.2, attack: 0.015 });
  tone(ctx, 92.6, 1.35, 'sawtooth', 0.22, 0.01, 33.5, { filterFreq: 420, q: 1.8, attack: 0.015 });
  tone(ctx, 64, 1.15, 'sine', 0.42, 0, 26, { attack: 0.008 });

  // Metallic impact slam + shockwave rumble
  noise(ctx, 0.55, 0.34, 0.04, 'lowpass', 1800, 120, 1.4);
  noise(ctx, 0.38, 0.24, 0.22, 'bandpass', 2600, 420, 2.8);

  if (group === 'Cyber') {
    // Hostile cyber breach klaxon + laser sweep
    tone(ctx, 740, 0.14, 'square', 0.16, 0.02, 520, { filterFreq: 2100, q: 2.8 });
    tone(ctx, 740, 0.14, 'square', 0.16, 0.22, 480, { filterFreq: 2100, q: 2.8 });
    tone(ctx, 2100, 0.34, 'sawtooth', 0.2, 0.12, 140, { filterFreq: 4200, q: 3.5 });
    fmBell(ctx, 110, 3.5, 280, 0.9, 0.22, 0.38);
  } else if (group === 'Cosmic') {
    // Deep black-hole implosion + shattering supernova
    tone(ctx, 420, 0.48, 'sine', 0.22, 0, 52);
    noise(ctx, 0.72, 0.26, 0.35, 'bandpass', 300, 4200, 2.2);
    [523.25, 622.25, 932.33, 1318.5].forEach((f, i) => {
      fmBell(ctx, f, 2.756, 240, 0.6, 0.16, 0.48 + i * 0.06);
    });
  } else if (group === 'Elemental') {
    // Thunder crack + molten volcanic roar
    noise(ctx, 0.22, 0.38, 0.01, 'highpass', 1900, 400, 1.2);
    noise(ctx, 0.85, 0.28, 0.14, 'lowpass', 900, 160, 1.8);
    tone(ctx, 140, 0.52, 'sawtooth', 0.24, 0.18, 46, { filterFreq: 680, q: 2.6 });
    tone(ctx, 2600, 0.18, 'sawtooth', 0.14, 0.42, 320, { filterFreq: 3800 });
  } else if (group === 'Kinetic') {
    // Twin katana slash unsheathe + heavy slam
    noise(ctx, 0.22, 0.3, 0.02, 'bandpass', 5200, 1200, 3.6);
    noise(ctx, 0.22, 0.32, 0.18, 'bandpass', 4600, 900, 3.6);
    tone(ctx, 180, 0.3, 'sawtooth', 0.26, 0.28, 48, { filterFreq: 950 });
    fmBell(ctx, 1760, 2.4, 210, 0.35, 0.18, 0.08);
  } else {
    // Sovereign war-horn + danger double-pulse
    [110, 164.81, 220].forEach((f) => {
      tone(ctx, f, 0.95, 'sawtooth', 0.15, 0.12, f * 0.97, { filterFreq: 980, q: 1.6, attack: 0.08 });
    });
    tone(ctx, 880, 0.13, 'square', 0.12, 0.0, 620, { filterFreq: 1800 });
    tone(ctx, 880, 0.13, 'square', 0.12, 0.18, 520, { filterFreq: 1800 });
    fmBell(ctx, 146.83, 3.0, 220, 0.85, 0.22, 0.42);
  }
}

// 52. Live Multiplayer Game Invite Alert Chime
export function playInviteAlert() {
  const ctx = readyCtx();
  if (!ctx) return;
  [587.33, 880, 1174.66].forEach((f, i) => {
    fmBell(ctx, f, 2.0, 140, 0.28, 0.2, i * 0.075);
  });
  tone(ctx, 174.61, 0.22, 'sine', 0.2, 0, 130);
}

// 53. Crisp FPS Hit-Marker Tick & Damage Alarm
export function playHitMarker() {
  const ctx = readyCtx();
  if (!ctx) return;
  tone(ctx, 2100, 0.045, 'triangle', 0.22, 0, 1450, { attack: 0.001 });
  noise(ctx, 0.035, 0.16, 0, 'highpass', 3800, 1800, 1.5);
}

export function playDamageAlarm() {
  const ctx = readyCtx();
  if (!ctx) return;
  tone(ctx, 130, 0.22, 'sawtooth', 0.28, 0, 48, { filterFreq: 480, q: 2.2 });
  noise(ctx, 0.18, 0.24, 0, 'lowpass', 920, 140, 1.2);
}

// 54. Action & Tactical Audio SFX
export function playGunShot(weapon: 'ar' | 'shotgun' | 'sniper' = 'ar') {
  const ctx = readyCtx();
  if (!ctx) return;
  if (weapon === 'shotgun') {
    noise(ctx, 0.26, 0.36, 0, 'lowpass', 2400, 180, 0.9);
    tone(ctx, 125, 0.22, 'sawtooth', 0.3, 0, 32, { filterFreq: 620 });
    noise(ctx, 0.08, 0.16, 0.18, 'bandpass', 1800, 900, 2.2);
  } else if (weapon === 'sniper') {
    noise(ctx, 0.34, 0.4, 0, 'highpass', 900, 200, 0.8);
    noise(ctx, 0.46, 0.28, 0.04, 'lowpass', 1400, 90, 1.2);
    tone(ctx, 170, 0.26, 'sawtooth', 0.32, 0, 36, { filterFreq: 800 });
  } else {
    noise(ctx, 0.095, 0.25, 0, 'bandpass', 2200, 460, 1.2);
    tone(ctx, 185, 0.075, 'triangle', 0.22, 0, 62);
  }
}

export function playReloadClick() {
  const ctx = readyCtx();
  if (!ctx) return;
  noise(ctx, 0.045, 0.14, 0, 'highpass', 2600, 1400, 2.4);
  tone(ctx, 640, 0.05, 'square', 0.1, 0.12, 420, { filterFreq: 1800 });
  tone(ctx, 980, 0.06, 'triangle', 0.14, 0.28, 1320);
}

// 55. Block Break & Place Sounds
export function playBlockBreak() {
  const ctx = readyCtx();
  if (!ctx) return;
  noise(ctx, 0.09, 0.24, 0, 'bandpass', 1100, 320, 1.6);
  tone(ctx, 210, 0.07, 'square', 0.14, 0, 82, { filterFreq: 680 });
}

export function playBlockPlace() {
  const ctx = readyCtx();
  if (!ctx) return;
  tone(ctx, 290, 0.06, 'triangle', 0.18, 0, 160);
  noise(ctx, 0.055, 0.14, 0, 'bandpass', 1500, 720, 1.4);
}

// 56. Character Studio Emote Beat & Celebration
export function playEmoteBeat(style: 'hype' | 'martial' | 'royal' | 'laugh' = 'hype') {
  const ctx = readyCtx();
  if (!ctx) return;
  if (style === 'martial') {
    noise(ctx, 0.18, 0.28, 0, 'bandpass', 4200, 900, 2.8);
    tone(ctx, 180, 0.16, 'sawtooth', 0.22, 0.06, 56, { filterFreq: 900 });
  } else if (style === 'royal') {
    [440, 554.37, 659.25, 880].forEach((f, i) => fmBell(ctx, f, 2.0, 120, 0.34, 0.16, i * 0.06));
  } else if (style === 'laugh') {
    [520, 620, 540, 680].forEach((f, i) => tone(ctx, f, 0.07, 'triangle', 0.12, i * 0.085, f * 0.85));
  } else {
    tone(ctx, 110, 0.16, 'sine', 0.3, 0, 48);
    tone(ctx, 523.25, 0.1, 'triangle', 0.16, 0.08, 659.25);
    tone(ctx, 659.25, 0.12, 'triangle', 0.18, 0.18, 783.99);
    noise(ctx, 0.05, 0.12, 0.12, 'highpass', 5000, 2500, 1.5);
  }
}

// 57. 3D Science Lab Pour & Exothermic Boom
export function playLabPour() {
  const ctx = readyCtx();
  if (!ctx) return;
  noise(ctx, 0.65, 0.14, 0, 'bandpass', 650, 1950, 2.2);
  [310, 420, 540, 480, 620].forEach((f, i) => {
    tone(ctx, f, 0.09, 'sine', 0.07, i * 0.11, f * 1.4);
  });
}

export function playLabBoom() {
  const ctx = readyCtx();
  if (!ctx) return;
  noise(ctx, 0.52, 0.32, 0, 'lowpass', 1800, 110, 1.1);
  tone(ctx, 140, 0.42, 'sawtooth', 0.24, 0, 38, { filterFreq: 520 });
  fmBell(ctx, 880, 2.75, 160, 0.28, 0.12, 0.05);
}

// 58. Festive Event Chime
export function playFestivalChime() {
  const ctx = readyCtx();
  if (!ctx) return;
  [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
    fmBell(ctx, f, 2.0, 90, 0.38, 0.12, i * 0.07);
  });
}

// 59. Booyah / Victory Fanfare
export function playBooyahFanfare() {
  const ctx = readyCtx();
  if (!ctx) return;
  [392, 523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
    fmBell(ctx, f, 2.0, 140, 0.5, 0.18, i * 0.085);
  });
  tone(ctx, 130.81, 0.65, 'sawtooth', 0.16, 0.1, 130.81, { filterFreq: 640 });
}

// 60. Educational Knowledge Challenge Open (Warm Crystalline Focus Cue)
export function playEduQuestionOpen() {
  const ctx = readyCtx();
  if (!ctx) return;
  const p = pack();
  fmBell(ctx, 523.25 * p.pitchMult, 2.0, 95, 0.24, 0.14, 0);
  fmBell(ctx, 659.25 * p.pitchMult, 2.0, 110, 0.26, 0.15, 0.055);
  fmBell(ctx, 783.99 * p.pitchMult, 1.5, 90, 0.34, 0.16, 0.11);
}

// 61. Educational Knowledge Boost / Power-Up Unlocked
export function playEduPowerUp() {
  const ctx = readyCtx();
  if (!ctx) return;
  const p = pack();
  const scale = [523.25, 659.25, 783.99, 1046.5, 1318.51];
  scale.forEach((f, i) => {
    fmBell(ctx, f * p.pitchMult, 2.0, 135, 0.32, 0.16, i * 0.048);
  });
  tone(ctx, 261.63 * p.pitchMult, 0.38, p.accentWave, 0.15, 0.02, 523.25 * p.pitchMult);
  noise(ctx, 0.14, 0.08, 0.06, 'bandpass', 2400, 5600, 2.0);
}

// 62. Tape Vertical Snap Scroll Tick
export function playScrollSnap() {
  const ctx = readyCtx();
  if (!ctx) return;
  const p = pack();
  tone(ctx, 320 * p.pitchMult, 0.045, 'sine', 0.1, 0, 540 * p.pitchMult, { attack: 0.002 });
  noise(ctx, 0.028, 0.05, 0, 'bandpass', 1800, 3200, 2.4);
}

// 63. Silky Screen Transition Swoosh
export function playScreenSwoosh() {
  const ctx = readyCtx();
  if (!ctx) return;
  const p = pack();
  noise(ctx, 0.14, 0.075, 0, 'bandpass', 720, 2600, 1.4);
  tone(ctx, 392 * p.pitchMult, 0.11, p.accentWave, 0.08, 0.01, 587.33 * p.pitchMult, { attack: 0.006 });
}

// 64. Ascending Study / Game Combo Chime
export function playComboChime(streak = 1) {
  const ctx = readyCtx();
  if (!ctx) return;
  const p = pack();
  const pentatonic = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51];
  const idx = Math.max(0, Math.min(pentatonic.length - 1, streak - 1));
  const f = pentatonic[idx] * p.pitchMult;
  fmBell(ctx, f, 2.0, 120, 0.28, 0.16, 0);
  if (streak >= 3) {
    fmBell(ctx, f * 1.5, 2.0, 90, 0.34, 0.12, 0.055);
  }
}


