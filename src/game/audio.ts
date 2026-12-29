/**
 * Lightweight Web Audio API synthesizer for Wild Clash SFX.
 * No external audio files needed.
 */

class SoundEngine {
  private ctx: AudioContext | null = null;
  public enabled = true;

  private ensureContext(): AudioContext | null {
    if (!this.enabled) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'triangle',
    volume = 0.14,
    slideTo?: number,
    delay = 0
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public draftPick() {
    this.playTone(440, 0.1, 'triangle', 0.12, 660, 0);
    this.playTone(660, 0.14, 'sine', 0.1, 880, 0.055);
  }

  public snapDrop() {
    this.playTone(210, 0.075, 'triangle', 0.16, 85, 0);
    this.playTone(520, 0.04, 'square', 0.04, 180, 0.01);
  }

  public flipReveal() {
    this.playTone(300, 0.08, 'sine', 0.1, 560, 0);
    this.playTone(560, 0.11, 'triangle', 0.09, 440, 0.05);
  }

  public buffChime() {
    this.playTone(523.25, 0.14, 'sine', 0.11, undefined, 0);
    this.playTone(659.25, 0.16, 'sine', 0.1, undefined, 0.06);
    this.playTone(783.99, 0.22, 'triangle', 0.1, undefined, 0.12);
  }

  public debuffZap() {
    this.playTone(340, 0.16, 'sawtooth', 0.085, 110, 0);
    this.playTone(240, 0.12, 'square', 0.05, 80, 0.05);
  }

  public destroyCrunch() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    // Noise burst + low thud
    const bufferSize = Math.floor(ctx.sampleRate * 0.22);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 1.8);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1100, ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(180, ctx.currentTime + 0.2);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.22, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.22);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start();

    this.playTone(125, 0.24, 'sawtooth', 0.16, 42, 0);
  }

  public victoryFanfare() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      this.playTone(n, i === notes.length - 1 ? 0.55 : 0.18, 'triangle', 0.14, undefined, i * 0.11);
    });
  }

  public defeatTone() {
    const notes = [392.0, 349.23, 311.13, 261.63];
    notes.forEach((n, i) => {
      this.playTone(n, i === notes.length - 1 ? 0.45 : 0.18, 'sine', 0.11, undefined, i * 0.12);
    });
  }
}

export const sound = new SoundEngine();
