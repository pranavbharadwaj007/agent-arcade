class SoundEngine {
  private ctx: AudioContext | null = null;
  public enabled = true;

  private ensureContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private tone(freq: number, duration: number, type: OscillatorType = 'sine', gainPeak = 0.08, delay = 0): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public click(): void {
    this.tone(520, 0.05, 'triangle', 0.05);
  }

  public correct(combo = 1): void {
    const base = Math.min(880, 440 + combo * 35);
    this.tone(base, 0.09, 'sine', 0.07);
    this.tone(base * 1.25, 0.12, 'triangle', 0.06, 0.05);
  }

  public wrong(): void {
    this.tone(190, 0.14, 'sawtooth', 0.05);
    this.tone(150, 0.16, 'sawtooth', 0.04, 0.07);
  }

  public win(): void {
    this.tone(523.25, 0.1, 'triangle', 0.07, 0);
    this.tone(659.25, 0.1, 'triangle', 0.07, 0.08);
    this.tone(783.99, 0.18, 'triangle', 0.08, 0.16);
    this.tone(1046.5, 0.28, 'sine', 0.08, 0.24);
  }

  public gameOver(): void {
    this.tone(330, 0.12, 'triangle', 0.06, 0);
    this.tone(261.63, 0.14, 'triangle', 0.06, 0.1);
    this.tone(196, 0.25, 'sine', 0.06, 0.2);
  }
}

export const sound = new SoundEngine();
