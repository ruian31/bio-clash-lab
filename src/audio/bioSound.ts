import type { BaseLetter } from '../utils/bioHelpers';

class BioSoundEngine {
  private ctx: AudioContext | null = null;
  private sfxEnabled = true;
  private bgmEnabled = true;
  private bgmTimer: number | null = null;
  private bgmStep = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public configure(opts: { sfxEnabled: boolean; bgmEnabled: boolean }) {
    this.sfxEnabled = opts.sfxEnabled;
    this.bgmEnabled = opts.bgmEnabled;
    if (!this.bgmEnabled) this.stopBgm();
  }

  public unlock() {
    this.ensureContext();
  }

  public playPing(combo = 1) {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const base = 540 + Math.min(combo, 10) * 52;

    [base, base * 1.5].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.03);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.08, now + idx * 0.03 + 0.14);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.16, now + idx * 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.03 + 0.18);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now + idx * 0.03);
      osc.stop(now + idx * 0.03 + 0.2);
    });
  }

  public playSwipe(ok: boolean) {
    if (!this.sfxEnabled) return;
    if (!ok) {
      this.playWrong();
      return;
    }
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.11);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  public playMissile(combo = 1) {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    const startFreq = 680 + Math.min(combo, 8) * 40;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(220, now + 0.15);

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1400;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);

    osc.connect(filter).connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  public playBurst() {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(160, now);
    sub.frequency.exponentialRampToValueAtTime(42, now + 0.25);
    const sg = ctx.createGain();
    sg.gain.setValueAtTime(0.32, now);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    sub.connect(sg).connect(ctx.destination);
    sub.start(now);
    sub.stop(now + 0.3);

    [440, 554.37, 659.25, 880].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.025);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.11, now + idx * 0.025);
      g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.025 + 0.3);
      osc.connect(g).connect(ctx.destination);
      osc.start(now + idx * 0.025);
      osc.stop(now + idx * 0.025 + 0.32);
    });
  }

  public playBasePair(base: BaseLetter, combo = 1) {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const noteMap: Record<BaseLetter, number> = {
      A: 523.25,
      T: 587.33,
      U: 587.33,
      C: 659.25,
      G: 783.99,
    };
    const freq = noteMap[base] * (1 + Math.min(combo, 12) * 0.015);
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.18, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(g).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  public playWrong() {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(200, now);
    osc.frequency.linearRampToValueAtTime(120, now + 0.18);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.14, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    osc.connect(g).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.22);
  }

  public playVictory() {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.075);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.16, now + i * 0.075);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.075 + 0.42);
      osc.connect(g).connect(ctx.destination);
      osc.start(now + i * 0.075);
      osc.stop(now + i * 0.075 + 0.44);
    });
  }

  public startBgm() {
    if (!this.bgmEnabled || this.bgmTimer !== null) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const stepMs = (60 / 124 / 2) * 1000;
    const arp = [196, 246.94, 293.66, 392, 220, 261.63, 329.63, 440];
    this.bgmStep = 0;

    this.bgmTimer = window.setInterval(() => {
      if (!this.bgmEnabled || !this.ctx || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      const idx = this.bgmStep % arp.length;

      if (idx % 2 === 0) {
        const pulse = this.ctx.createOscillator();
        pulse.type = 'sine';
        pulse.frequency.setValueAtTime(110, now);
        pulse.frequency.exponentialRampToValueAtTime(48, now + 0.09);
        const pg = this.ctx.createGain();
        pg.gain.setValueAtTime(0.055, now);
        pg.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
        pulse.connect(pg).connect(this.ctx.destination);
        pulse.start(now);
        pulse.stop(now + 0.12);
      }

      const synth = this.ctx.createOscillator();
      synth.type = 'triangle';
      synth.frequency.setValueAtTime(arp[idx], now);
      const sg = this.ctx.createGain();
      sg.gain.setValueAtTime(0.025, now);
      sg.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
      synth.connect(sg).connect(this.ctx.destination);
      synth.start(now);
      synth.stop(now + 0.2);

      this.bgmStep += 1;
    }, stepMs);
  }

  public stopBgm() {
    if (this.bgmTimer !== null) {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }
}

export const bioSound = new BioSoundEngine();
