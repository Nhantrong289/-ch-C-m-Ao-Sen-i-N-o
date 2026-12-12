const MUTE_STORAGE_KEY = 'ech_com_muted_v1';

// Bright Vietnamese pentatonic tones (D5, F5, G5, A5, C6, D6, F6)
const PENTATONIC_HZ = [587.33, 698.46, 783.99, 880.0, 1046.5, 1174.66, 1396.91];

export class PondAudio {
  private ctx: AudioContext | null = null;
  private muted = false;
  private noiseBuffer: AudioBuffer | null = null;

  constructor() {
    try {
      this.muted = localStorage.getItem(MUTE_STORAGE_KEY) === '1';
    } catch {
      this.muted = false;
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    try {
      localStorage.setItem(MUTE_STORAGE_KEY, this.muted ? '1' : '0');
    } catch {
      // Ignore storage failures in restricted contexts
    }
    if (!this.muted) {
      this.unlock();
      this.playUiClick();
    }
    return this.muted;
  }

  public unlock(): void {
    if (this.muted) return;
    if (!this.ctx) {
      const AudioCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtor) return;
      this.ctx = new AudioCtor();
      this.noiseBuffer = this.createNoiseBuffer(this.ctx);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
  }

  private createNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const sampleRate = ctx.sampleRate;
    const length = Math.floor(sampleRate * 0.25);
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  private ready(): AudioContext | null {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') {
      return null;
    }
    return this.ctx;
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    delay = 0
  ): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(40, freqEnd),
        now + duration
      );
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + Math.min(0.014, duration * 0.2));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playUiClick(): void {
    this.playTone(520, 760, 0.075, 'sine', 0.11);
  }

  public playTongueSnap(): void {
    this.playTone(260, 620, 0.08, 'triangle', 0.12);
    this.playTone(600, 310, 0.09, 'sine', 0.07, 0.055);
  }

  public playCatch(combo: number, isSpecial: boolean, multiCount: number): void {
    const idx = Math.min(PENTATONIC_HZ.length - 1, Math.max(0, combo - 1));
    const base = PENTATONIC_HZ[idx];
    // Juicy mouth pop
    this.playTone(300, 560, 0.06, 'sine', 0.11);
    // Warm plucked pentatonic chime
    this.playTone(base, base * 1.008, 0.22, 'triangle', 0.14, 0.02);
    this.playTone(base * 2, base * 2, 0.12, 'sine', 0.05, 0.025);

    if (isSpecial) {
      const next = PENTATONIC_HZ[Math.min(PENTATONIC_HZ.length - 1, idx + 2)];
      this.playTone(next, next * 1.01, 0.26, 'sine', 0.11, 0.075);
    }

    if (multiCount >= 2) {
      const chordIdx = Math.min(PENTATONIC_HZ.length - 1, idx + 1);
      const topIdx = Math.min(PENTATONIC_HZ.length - 1, idx + 3);
      this.playTone(PENTATONIC_HZ[chordIdx], PENTATONIC_HZ[chordIdx], 0.24, 'triangle', 0.1, 0.06);
      this.playTone(PENTATONIC_HZ[topIdx], PENTATONIC_HZ[topIdx], 0.3, 'sine', 0.12, 0.12);
    }
  }

  public playDash(): void {
    const ctx = this.ready();
    if (!ctx) return;
    this.playTone(190, 440, 0.13, 'sine', 0.14);

    if (this.noiseBuffer) {
      const now = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(900, now);
      filter.frequency.exponentialRampToValueAtTime(2200, now + 0.14);
      filter.Q.value = 1.6;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.11, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(now);
      src.stop(now + 0.2);
    }
  }

  public playWaspTelegraph(): void {
    this.playTone(230, 310, 0.16, 'sawtooth', 0.045);
    this.playTone(290, 370, 0.15, 'sawtooth', 0.045, 0.14);
  }

  public playCrabTelegraph(): void {
    this.playTone(720, 460, 0.055, 'square', 0.04);
    this.playTone(820, 520, 0.055, 'square', 0.04, 0.09);
  }

  public playStun(): void {
    this.playTone(540, 220, 0.16, 'triangle', 0.14);
    this.playTone(340, 620, 0.14, 'sine', 0.1, 0.1);
  }

  public playHurt(): void {
    this.playTone(170, 78, 0.24, 'sawtooth', 0.12);
    this.playTone(140, 92, 0.2, 'triangle', 0.13, 0.04);
  }

  public playHeal(): void {
    this.playTone(587.33, 587.33, 0.18, 'sine', 0.11, 0);
    this.playTone(783.99, 783.99, 0.2, 'sine', 0.11, 0.07);
    this.playTone(1174.66, 1174.66, 0.3, 'triangle', 0.12, 0.14);
  }

  public playFeverStart(): void {
    const notes = [587.33, 698.46, 880.0, 1046.5, 1174.66];
    notes.forEach((hz, i) => {
      this.playTone(hz, hz * 1.01, 0.22, 'triangle', 0.12, i * 0.055);
    });
  }

  public playWaveClear(): void {
    const notes = [587.33, 783.99, 880.0, 1174.66];
    notes.forEach((hz, i) => {
      this.playTone(hz, hz, 0.28, 'triangle', 0.13, i * 0.08);
    });
  }

  public playGameOver(): void {
    this.playTone(440, 392, 0.18, 'triangle', 0.12, 0);
    this.playTone(349.23, 293.66, 0.22, 'triangle', 0.12, 0.17);
    this.playTone(261.63, 185, 0.36, 'sine', 0.13, 0.36);
  }

  public playZap(): void {
    this.playTone(1120, 420, 0.09, 'sawtooth', 0.065);
    this.playTone(1480, 780, 0.08, 'triangle', 0.075, 0.025);
  }

  public playShieldBlock(): void {
    this.playTone(460, 880, 0.14, 'sine', 0.13);
    this.playTone(920, 640, 0.16, 'triangle', 0.09, 0.04);
  }

  public playBossRoar(): void {
    this.playTone(135, 78, 0.38, 'sawtooth', 0.11);
    this.playTone(190, 112, 0.34, 'triangle', 0.11, 0.08);
    this.playTone(260, 165, 0.3, 'sawtooth', 0.07, 0.18);
  }

  public playBossHit(): void {
    this.playTone(240, 110, 0.12, 'triangle', 0.15);
    this.playTone(587.33, 783.99, 0.14, 'sine', 0.1, 0.03);
  }

  public playBossDefeat(): void {
    const chord = [587.33, 698.46, 880.0, 1046.5, 1174.66, 1396.91];
    chord.forEach((hz, i) => {
      this.playTone(hz, hz * 1.015, 0.36, 'triangle', 0.13, i * 0.075);
    });
  }
}

