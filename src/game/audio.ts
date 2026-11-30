class SoundEngine {
  private ctx: AudioContext | null = null;
  public enabled = true;

  private ensureContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(params: {
    freq: number;
    endFreq?: number;
    duration: number;
    type?: OscillatorType;
    gain?: number;
    delay?: number;
  }): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + (params.delay ?? 0);
    const osc = ctx.createOscillator();
    const gainNode = ctx.createGain();
    osc.type = params.type ?? 'triangle';
    const jitter = 0.94 + Math.random() * 0.12;
    osc.frequency.setValueAtTime(params.freq * jitter, now);
    if (params.endFreq) {
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(30, params.endFreq * jitter),
        now + params.duration
      );
    }

    const vol = params.gain ?? 0.08;
    gainNode.gain.setValueAtTime(0.001, now);
    gainNode.gain.linearRampToValueAtTime(vol, now + 0.012);
    gainNode.gain.exponentialRampToValueAtTime(0.001, now + params.duration);

    osc.connect(gainNode);
    gainNode.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + params.duration + 0.02);
  }

  playUiClick(): void {
    this.playTone({ freq: 520, endFreq: 780, duration: 0.07, type: 'sine', gain: 0.05 });
  }

  playSlash(): void {
    this.playTone({ freq: 340, endFreq: 110, duration: 0.12, type: 'sawtooth', gain: 0.07 });
  }

  playArrow(): void {
    this.playTone({ freq: 720, endFreq: 260, duration: 0.1, type: 'triangle', gain: 0.06 });
  }

  playMagic(): void {
    this.playTone({ freq: 440, endFreq: 880, duration: 0.16, type: 'sine', gain: 0.07 });
    this.playTone({
      freq: 660,
      endFreq: 990,
      duration: 0.14,
      type: 'triangle',
      gain: 0.04,
      delay: 0.03,
    });
  }

  playHit(isHeavy = false): void {
    this.playTone({
      freq: isHeavy ? 140 : 210,
      endFreq: 55,
      duration: isHeavy ? 0.18 : 0.09,
      type: 'square',
      gain: isHeavy ? 0.1 : 0.06,
    });
  }

  playTelegraph(): void {
    this.playTone({ freq: 580, endFreq: 840, duration: 0.14, type: 'sine', gain: 0.045 });
  }

  playDash(): void {
    this.playTone({ freq: 260, endFreq: 520, duration: 0.11, type: 'sine', gain: 0.05 });
  }

  playHurt(): void {
    this.playTone({ freq: 180, endFreq: 70, duration: 0.16, type: 'sawtooth', gain: 0.09 });
  }

  playUltimate(): void {
    this.playTone({ freq: 293.66, endFreq: 587.33, duration: 0.28, type: 'triangle', gain: 0.09 });
    this.playTone({
      freq: 440,
      endFreq: 880,
      duration: 0.32,
      type: 'sine',
      gain: 0.08,
      delay: 0.08,
    });
    this.playTone({
      freq: 659.25,
      endFreq: 1318.5,
      duration: 0.4,
      type: 'triangle',
      gain: 0.09,
      delay: 0.16,
    });
  }

  playVictory(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      this.playTone({
        freq,
        duration: 0.25,
        type: 'triangle',
        gain: 0.075,
        delay: i * 0.09,
      });
    });
  }

  playDefeat(): void {
    const notes = [392.0, 349.23, 311.13, 261.63];
    notes.forEach((freq, i) => {
      this.playTone({
        freq,
        duration: 0.28,
        type: 'sawtooth',
        gain: 0.05,
        delay: i * 0.12,
      });
    });
  }
}

export const soundEngine = new SoundEngine();
