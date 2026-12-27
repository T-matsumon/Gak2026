export type BgmTrack = 'explore' | 'boss' | 'true_boss';

export type SeKind =
  | 'hit'
  | 'crit'
  | 'skill'
  | 'heal'
  | 'status'
  | 'drop_rare'
  | 'drop_legendary'
  | 'enhance'
  | 'victory'
  | 'defeat'
  | 'halberd'
  | 'prestige'
  | 'warning'
  | 'dodge'
  | 'explode'
  | 'buff'
  | 'weakness';

const BGM_PATTERNS: Record<
  BgmTrack,
  { tempoMs: number; melody: number[]; bass: number[]; wave: OscillatorType; bassWave: OscillatorType }
> = {
  // Cheerful major chiptune Popstar adventure loop
  explore: {
    tempoMs: 185,
    wave: 'triangle',
    bassWave: 'sine',
    melody: [
      523.25, 659.25, 783.99, 659.25, 880.0, 783.99, 659.25, 587.33,
      523.25, 587.33, 659.25, 783.99, 659.25, 0, 587.33, 0,
      659.25, 783.99, 880.0, 1046.5, 987.77, 880.0, 783.99, 659.25,
      587.33, 659.25, 783.99, 523.25, 587.33, 523.25, 0, 0,
    ],
    bass: [
      130.81, 0, 196.0, 0, 174.61, 0, 196.0, 0,
      130.81, 0, 164.81, 0, 196.0, 0, 146.83, 0,
      164.81, 0, 196.0, 0, 174.61, 0, 164.81, 0,
      146.83, 0, 196.0, 0, 130.81, 0, 130.81, 0,
    ],
  },
  // Energetic dramatic boss battle loop
  boss: {
    tempoMs: 145,
    wave: 'sawtooth',
    bassWave: 'square',
    melody: [
      293.66, 349.23, 440.0, 466.16, 440.0, 349.23, 329.63, 293.66,
      293.66, 440.0, 523.25, 466.16, 440.0, 0, 392.0, 0,
      349.23, 440.0, 523.25, 587.33, 523.25, 466.16, 440.0, 349.23,
      329.63, 392.0, 440.0, 554.37, 587.33, 0, 440.0, 0,
    ],
    bass: [
      146.83, 146.83, 0, 146.83, 116.54, 116.54, 0, 130.81,
      146.83, 146.83, 0, 146.83, 130.81, 0, 110.0, 0,
      174.61, 174.61, 0, 174.61, 146.83, 146.83, 0, 130.81,
      110.0, 110.0, 138.59, 138.59, 146.83, 0, 110.0, 0,
    ],
  },
  // Heavy astral finale theme for True Arena
  true_boss: {
    tempoMs: 132,
    wave: 'square',
    bassWave: 'sawtooth',
    melody: [
      246.94, 0, 311.13, 369.99, 493.88, 466.16, 369.99, 311.13,
      277.18, 0, 329.63, 415.3, 493.88, 554.37, 466.16, 0,
      246.94, 369.99, 493.88, 622.25, 554.37, 493.88, 466.16, 369.99,
      311.13, 369.99, 466.16, 554.37, 493.88, 493.88, 0, 0,
    ],
    bass: [
      61.74, 123.47, 61.74, 123.47, 73.42, 146.83, 73.42, 146.83,
      69.3, 138.59, 69.3, 138.59, 92.5, 185.0, 92.5, 185.0,
      61.74, 123.47, 77.78, 155.56, 73.42, 146.83, 69.3, 138.59,
      92.5, 92.5, 116.54, 116.54, 123.47, 0, 61.74, 0,
    ],
  },
};

class SoundEngine {
  private ctx: AudioContext | null = null;
  private bgmTimer: number | null = null;
  private step = 0;
  private currentTrack: BgmTrack | null = null;
  public soundEnabled = true;
  public bgmEnabled = true;
  public bgmVolume = 0.3;
  public seVolume = 0.5;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {
        // Ignore autoplay restrictions before first user gesture
      });
    }
    return this.ctx;
  }

  public unlock(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
  }

  public syncSettings(settings: {
    soundEnabled: boolean;
    bgmEnabled: boolean;
    bgmVolume: number;
    seVolume: number;
  }): void {
    this.soundEnabled = settings.soundEnabled;
    this.bgmEnabled = settings.bgmEnabled;
    this.bgmVolume = settings.bgmVolume;
    this.seVolume = settings.seVolume;
    if (!this.soundEnabled || !this.bgmEnabled) {
      this.stopBgm();
    } else if (this.currentTrack && this.bgmTimer === null) {
      this.startBgm(this.currentTrack);
    }
  }

  private playTone(
    freq: number,
    durationSec: number,
    wave: OscillatorType,
    volume: number,
    endFreq?: number,
    delaySec = 0,
  ): void {
    const ctx = this.ensureContext();
    if (!ctx || freq <= 0 || volume <= 0) return;
    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq && endFreq > 0) {
      osc.frequency.exponentialRampToValueAtTime(endFreq, now + durationSec);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + Math.min(0.015, durationSec * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  }

  public startBgm(track: BgmTrack): void {
    if (this.currentTrack === track && this.bgmTimer !== null) return;
    this.stopBgm();
    this.currentTrack = track;
    if (!this.soundEnabled || !this.bgmEnabled) return;
    if (typeof window === 'undefined') return;

    const pattern = BGM_PATTERNS[track];
    this.step = 0;

    const tick = () => {
      if (!this.soundEnabled || !this.bgmEnabled) return;
      const ctx = this.ctx;
      if (!ctx || ctx.state !== 'running') return;
      const i = this.step % pattern.melody.length;
      const m = pattern.melody[i];
      const b = pattern.bass[i];
      const vol = this.bgmVolume * 0.09;
      if (m > 0) {
        this.playTone(m, (pattern.tempoMs / 1000) * 0.85, pattern.wave, vol);
      }
      if (b > 0) {
        this.playTone(b, (pattern.tempoMs / 1000) * 0.9, pattern.bassWave, vol * 0.72);
      }
      this.step += 1;
    };

    this.bgmTimer = window.setInterval(tick, pattern.tempoMs);
  }

  public stopBgm(): void {
    if (this.bgmTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  public playSe(kind: SeKind): void {
    if (!this.soundEnabled || this.seVolume <= 0) return;
    const v = this.seVolume * 0.18;
    switch (kind) {
      case 'hit':
        this.playTone(260, 0.075, 'square', v * 0.55, 110);
        break;
      case 'crit':
        this.playTone(540, 0.08, 'sawtooth', v * 0.8, 220);
        this.playTone(880, 0.11, 'triangle', v * 0.75, 1180, 0.03);
        break;
      case 'skill':
        this.playTone(392, 0.12, 'triangle', v * 0.9, 784);
        this.playTone(587, 0.18, 'square', v * 0.55, 1175, 0.05);
        break;
      case 'heal':
        this.playTone(523, 0.1, 'sine', v * 0.75, 659);
        this.playTone(659, 0.12, 'sine', v * 0.75, 784, 0.07);
        this.playTone(784, 0.2, 'sine', v * 0.7, 1046, 0.14);
        break;
      case 'status':
        this.playTone(320, 0.14, 'sawtooth', v * 0.5, 150);
        this.playTone(210, 0.16, 'triangle', v * 0.5, 120, 0.06);
        break;
      case 'drop_rare':
        this.playTone(659, 0.09, 'triangle', v * 0.8);
        this.playTone(880, 0.16, 'triangle', v * 0.8, 987, 0.08);
        break;
      case 'drop_legendary':
        this.playTone(523, 0.1, 'triangle', v * 0.95);
        this.playTone(659, 0.1, 'triangle', v * 0.95, undefined, 0.08);
        this.playTone(784, 0.1, 'triangle', v * 0.95, undefined, 0.16);
        this.playTone(1046, 0.34, 'square', v * 0.65, 1174, 0.24);
        break;
      case 'enhance':
        this.playTone(440, 0.07, 'square', v * 0.6, 660);
        this.playTone(880, 0.18, 'triangle', v * 0.8, 1320, 0.06);
        break;
      case 'victory':
        this.playTone(523, 0.11, 'square', v * 0.65);
        this.playTone(659, 0.11, 'square', v * 0.65, undefined, 0.1);
        this.playTone(784, 0.11, 'square', v * 0.65, undefined, 0.2);
        this.playTone(1046, 0.38, 'triangle', v * 0.9, undefined, 0.3);
        break;
      case 'defeat':
        this.playTone(349, 0.18, 'sawtooth', v * 0.55, 293);
        this.playTone(261, 0.22, 'sawtooth', v * 0.55, 196, 0.16);
        this.playTone(196, 0.42, 'triangle', v * 0.65, 130, 0.34);
        break;
      case 'halberd':
        this.playTone(160, 0.28, 'sawtooth', v * 0.95, 58);
        this.playTone(740, 0.16, 'square', v * 0.65, 180, 0.04);
        break;
      case 'prestige':
        [523, 659, 784, 1046, 1318, 1568].forEach((f, idx) => {
          this.playTone(f, 0.22, 'triangle', v * 0.72, undefined, idx * 0.065);
        });
        break;
      case 'warning':
        this.playTone(185, 0.16, 'sawtooth', v * 0.78, 150);
        this.playTone(220, 0.16, 'square', v * 0.55, 190, 0.18);
        this.playTone(185, 0.24, 'sawtooth', v * 0.82, 130, 0.36);
        break;
      case 'dodge':
        this.playTone(620, 0.07, 'sine', v * 0.55, 1180);
        this.playTone(900, 0.08, 'triangle', v * 0.4, 1480, 0.03);
        break;
      case 'explode':
        this.playTone(150, 0.28, 'sawtooth', v * 0.95, 42);
        this.playTone(98, 0.36, 'square', v * 0.75, 34, 0.04);
        this.playTone(320, 0.14, 'sawtooth', v * 0.55, 65, 0.08);
        break;
      case 'buff':
        this.playTone(440, 0.08, 'triangle', v * 0.7, 554);
        this.playTone(554, 0.09, 'triangle', v * 0.7, 659, 0.07);
        this.playTone(659, 0.18, 'triangle', v * 0.8, 880, 0.14);
        break;
      case 'weakness':
        this.playTone(587, 0.07, 'square', v * 0.75, 880);
        this.playTone(1046, 0.14, 'triangle', v * 0.88, 1396, 0.04);
        break;
    }
  }
}

export const soundEngine = new SoundEngine();
