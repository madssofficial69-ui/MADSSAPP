// Procedural Web Audio API synthesizer for Nitro Circuit 3D Racing.
// Zero external audio URLs; fully wrapped in try/catch for browser autoplay safety.

export interface RacingAudioState {
  rpmRatio: number; // 0..1
  speedAbs: number;
  gear: number; // 1..5
  driftIntensity: number; // 0..1
  isNitro: boolean;
  isRacing: boolean;
  muted: boolean;
}

export class RacingAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;

  // Engine hum (dual detuned oscillators + lowpass)
  private engineOsc1: OscillatorNode | null = null;
  private engineOsc2: OscillatorNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;
  private engineGain: GainNode | null = null;

  // Tire screech (looped noise + bandpass)
  private screechSource: AudioBufferSourceNode | null = null;
  private screechFilter: BiquadFilterNode | null = null;
  private screechGain: GainNode | null = null;

  // Nitro whoosh (looped noise + highpass/bandpass)
  private nitroSource: AudioBufferSourceNode | null = null;
  private nitroFilter: BiquadFilterNode | null = null;
  private nitroGain: GainNode | null = null;

  private lastGear = 1;
  private lastCollisionMs = 0;
  private initialized = false;
  private muted = false;

  public unlock(): void {
    if (this.initialized) {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }
    try {
      const AudioCtx =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;

      const ctx = new AudioCtx();
      this.ctx = ctx;

      const master = ctx.createGain();
      master.gain.value = this.muted ? 0 : 0.72;
      master.connect(ctx.destination);
      this.masterGain = master;

      // Shared white noise buffer (2 seconds)
      const bufferSize = ctx.sampleRate * 2;
      const noiseBuf = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      // 1. Dual-oscillator supercar engine
      const eFilter = ctx.createBiquadFilter();
      eFilter.type = 'lowpass';
      eFilter.frequency.value = 380;
      eFilter.Q.value = 3.2;

      const eGain = ctx.createGain();
      eGain.gain.value = 0.0001;

      const osc1 = ctx.createOscillator();
      osc1.type = 'sawtooth';
      osc1.frequency.value = 62;

      const osc2 = ctx.createOscillator();
      osc2.type = 'triangle';
      osc2.frequency.value = 124.8;

      osc1.connect(eFilter);
      osc2.connect(eFilter);
      eFilter.connect(eGain);
      eGain.connect(master);

      osc1.start();
      osc2.start();

      this.engineOsc1 = osc1;
      this.engineOsc2 = osc2;
      this.engineFilter = eFilter;
      this.engineGain = eGain;

      // 2. Tire screech noise loop
      const sSrc = ctx.createBufferSource();
      sSrc.buffer = noiseBuf;
      sSrc.loop = true;

      const sFilter = ctx.createBiquadFilter();
      sFilter.type = 'bandpass';
      sFilter.frequency.value = 1650;
      sFilter.Q.value = 6.5;

      const sGain = ctx.createGain();
      sGain.gain.value = 0.0001;

      sSrc.connect(sFilter);
      sFilter.connect(sGain);
      sGain.connect(master);
      sSrc.start();

      this.screechSource = sSrc;
      this.screechFilter = sFilter;
      this.screechGain = sGain;

      // 3. Nitro jet whoosh loop
      const nSrc = ctx.createBufferSource();
      nSrc.buffer = noiseBuf;
      nSrc.loop = true;

      const nFilter = ctx.createBiquadFilter();
      nFilter.type = 'bandpass';
      nFilter.frequency.value = 520;
      nFilter.Q.value = 1.4;

      const nGain = ctx.createGain();
      nGain.gain.value = 0.0001;

      nSrc.connect(nFilter);
      nFilter.connect(nGain);
      nGain.connect(master);
      nSrc.start();

      this.nitroSource = nSrc;
      this.nitroFilter = nFilter;
      this.nitroGain = nGain;

      this.initialized = true;
    } catch {
      // Gracefully disable audio if browser restricts Web Audio
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      try {
        this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.72, this.ctx.currentTime, 0.04);
      } catch {
        // ignore
      }
    }
  }

  public update(state: RacingAudioState): void {
    this.setMuted(state.muted);
    if (!this.initialized || !this.ctx || state.muted) return;
    const t = this.ctx.currentTime;

    try {
      // Engine RPM + harmonic roar
      if (this.engineOsc1 && this.engineOsc2 && this.engineFilter && this.engineGain) {
        const baseFreq = state.isRacing
          ? 56 + state.rpmRatio * 142 + state.gear * 9 + (state.isNitro ? 28 : 0)
          : 48;
        this.engineOsc1.frequency.setTargetAtTime(baseFreq, t, 0.04);
        this.engineOsc2.frequency.setTargetAtTime(baseFreq * 1.99, t, 0.04);
        this.engineFilter.frequency.setTargetAtTime(
          state.isRacing ? 260 + state.rpmRatio * 1350 + (state.isNitro ? 650 : 0) : 200,
          t,
          0.05
        );
        const eVol = state.isRacing ? 0.042 + state.rpmRatio * 0.048 + (state.isNitro ? 0.018 : 0) : 0.012;
        this.engineGain.gain.setTargetAtTime(eVol, t, 0.05);
      }

      // Automatic gear-shift blip
      if (state.isRacing && state.gear !== this.lastGear && state.speedAbs > 10) {
        if (state.gear > this.lastGear) {
          this.playGearBlip(true);
        } else {
          this.playGearBlip(false);
        }
        this.lastGear = state.gear;
      }

      // Tire drift screech
      if (this.screechGain && this.screechFilter) {
        const screechVol = state.isRacing && state.driftIntensity > 0.18
          ? Math.min(0.068, (state.driftIntensity - 0.16) * 0.085)
          : 0.0001;
        this.screechGain.gain.setTargetAtTime(screechVol, t, 0.03);
        this.screechFilter.frequency.setTargetAtTime(1450 + state.driftIntensity * 520, t, 0.05);
      }

      // Nitro whoosh
      if (this.nitroGain && this.nitroFilter) {
        const nVol = state.isRacing && state.isNitro ? 0.06 : 0.0001;
        this.nitroGain.gain.setTargetAtTime(nVol, t, 0.04);
        this.nitroFilter.frequency.setTargetAtTime(state.isNitro ? 880 + state.rpmRatio * 480 : 420, t, 0.06);
      }
    } catch {
      // ignore transient Web Audio scheduling errors
    }
  }

  public playGearBlip(upshift: boolean): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    try {
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(upshift ? 240 : 190, t);
      osc.frequency.exponentialRampToValueAtTime(upshift ? 110 : 320, t + 0.09);
      gain.gain.setValueAtTime(0.075, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.11);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.12);
    } catch {
      // ignore
    }
  }

  public playCollision(intensity = 0.8): void {
    const now = performance.now();
    if (now - this.lastCollisionMs < 130) return;
    this.lastCollisionMs = now;
    if (!this.ctx || !this.masterGain || this.muted) return;
    try {
      const t = this.ctx.currentTime;
      const clamped = Math.max(0.2, Math.min(1, intensity));
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(125 + clamped * 45, t);
      osc.frequency.exponentialRampToValueAtTime(34, t + 0.18);
      gain.gain.setValueAtTime(0.18 * clamped, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.24);
    } catch {
      // ignore
    }
  }

  public playCountdownBeep(isGo: boolean): void {
    this.unlock();
    if (!this.ctx || !this.masterGain || this.muted) return;
    try {
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = isGo ? 'sawtooth' : 'sine';
      osc.frequency.setValueAtTime(isGo ? 880 : 440, t);
      if (isGo) {
        osc.frequency.exponentialRampToValueAtTime(1046.5, t + 0.18);
      }
      gain.gain.setValueAtTime(isGo ? 0.11 : 0.08, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + (isGo ? 0.42 : 0.18));
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + (isGo ? 0.44 : 0.2));
    } catch {
      // ignore
    }
  }

  public dispose(): void {
    try {
      this.engineOsc1?.stop();
      this.engineOsc2?.stop();
      this.screechSource?.stop();
      this.nitroSource?.stop();
    } catch {
      // ignore
    }
    try {
      this.ctx?.close().catch(() => {});
    } catch {
      // ignore
    }
    this.ctx = null;
    this.masterGain = null;
    this.engineOsc1 = null;
    this.engineOsc2 = null;
    this.engineFilter = null;
    this.engineGain = null;
    this.screechSource = null;
    this.screechFilter = null;
    this.screechGain = null;
    this.nitroSource = null;
    this.nitroFilter = null;
    this.nitroGain = null;
    this.initialized = false;
  }
}
