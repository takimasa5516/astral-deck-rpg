/**
 * Web Audio API 合成効果音 ＆ 軽快ポップBGM自動演奏エンジン
 * （外部MP3不要・SE音量とBGM音量を独立管理）
 */

export type SeType =
  | 'tap'
  | 'card'
  | 'attack'
  | 'guard'
  | 'heal'
  | 'dice'
  | 'rush'
  | 'evolve'
  | 'buy'
  | 'victory'
  | 'defeat'
  | 'reelSpin'
  | 'reelStop1'
  | 'reelStop2'
  | 'reelStop3'
  | 'reach'
  | 'hitRed'
  | 'hitGold'
  | 'freeze'
  | 'enemyDanger'
  | 'perfectBreak';

export type BgmMode = 'none' | 'base' | 'battle' | 'boss';

interface MelodyPattern {
  tempoMs: number;
  wave: OscillatorType;
  lead: number[];
  bass: number[];
}

const BGM_PATTERNS: Record<Exclude<BgmMode, 'none'>, MelodyPattern> = {
  // 拠点：ほのぼの可愛いオルゴール風ペンタトニックメロディ
  base: {
    tempoMs: 360,
    wave: 'triangle',
    lead: [523, 659, 784, 659, 587, 659, 523, 0, 523, 659, 784, 1046, 880, 784, 659, 0],
    bass: [262, 0, 196, 0, 220, 0, 175, 0, 262, 0, 196, 0, 220, 196, 262, 0],
  },
  // 通常バトル：軽快でポップなチップチューンマーチ
  battle: {
    tempoMs: 220,
    wave: 'triangle',
    lead: [659, 0, 784, 880, 987, 880, 784, 659, 587, 659, 740, 784, 659, 0, 494, 0],
    bass: [165, 165, 196, 196, 220, 220, 196, 196, 147, 147, 196, 196, 165, 196, 247, 0],
  },
  // ボス・チャンピオン・覚醒RUSH中：熱いアップテンポ曲
  boss: {
    tempoMs: 175,
    wave: 'sawtooth',
    lead: [880, 880, 1046, 880, 1175, 1046, 987, 784, 880, 880, 1318, 1175, 1046, 987, 880, 0],
    bass: [220, 220, 262, 220, 294, 262, 247, 196, 220, 220, 330, 294, 262, 247, 220, 165],
  },
};

class SoundEngine {
  private ctx: AudioContext | null = null;
  private volume = 0.6;
  private muted = false;
  private bgmVolume = 0.28;
  private bgmMuted = false;
  private bgmMode: BgmMode = 'none';
  private bgmTimer: number | null = null;
  private bgmStep = 0;
  private unlocked = false;

  public setSettings(
    volume: number,
    muted: boolean,
    bgmVolume = 0.28,
    bgmMuted = false
  ): void {
    this.volume = Math.max(0, Math.min(1, volume));
    this.muted = muted;
    this.bgmVolume = Math.max(0, Math.min(1, bgmVolume));
    this.bgmMuted = bgmMuted;
    this.refreshBgmLoop();
  }

  public setBgmMode(mode: BgmMode): void {
    if (this.bgmMode === mode) return;
    this.bgmMode = mode;
    this.bgmStep = 0;
    this.refreshBgmLoop();
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    this.unlocked = true;
    return this.ctx;
  }

  private refreshBgmLoop(): void {
    if (this.bgmTimer !== null) {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
    if (
      this.bgmMode === 'none' ||
      this.muted ||
      this.bgmMuted ||
      this.bgmVolume <= 0 ||
      typeof window === 'undefined'
    ) {
      return;
    }

    const pattern = BGM_PATTERNS[this.bgmMode];
    this.bgmTimer = window.setInterval(() => {
      if (!this.unlocked || !this.ctx || this.ctx.state !== 'running') return;
      const idx = this.bgmStep % pattern.lead.length;
      this.bgmStep += 1;

      const leadFreq = pattern.lead[idx];
      const bassFreq = pattern.bass[idx];
      const dur = (pattern.tempoMs / 1000) * 0.85;
      const leadScale = this.bgmMode === 'boss' ? 0.055 : 0.085;

      if (leadFreq > 0) {
        this.playRawNote(leadFreq, dur, pattern.wave, this.bgmVolume * leadScale);
      }
      if (bassFreq > 0) {
        this.playRawNote(bassFreq, dur * 0.9, 'triangle', this.bgmVolume * 0.075);
      }
    }, pattern.tempoMs);
  }

  private playRawNote(
    freq: number,
    duration: number,
    type: OscillatorType,
    peakGain: number
  ): void {
    if (!this.ctx || peakGain <= 0.0005) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peakGain, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private tone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    delay = 0,
    gainScale = 0.25,
    slideTo?: number
  ): void {
    const ctx = this.ensureContext();
    if (!ctx || this.muted || this.volume <= 0) return;

    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, start + duration);
    }

    const peak = Math.max(0.001, this.volume * gainScale);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(peak, start + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  public unlockAudio(): void {
    this.ensureContext();
  }

  public play(se: SeType): void {
    this.ensureContext();
    if (this.muted || this.volume <= 0) return;

    switch (se) {
      case 'tap':
        this.tone(580, 0.045, 'triangle', 0, 0.14, 720);
        break;
      case 'card':
        this.tone(420, 0.055, 'sine', 0, 0.18, 660);
        break;
      case 'attack':
        this.tone(240, 0.09, 'sawtooth', 0, 0.22, 95);
        this.tone(520, 0.07, 'square', 0.03, 0.12, 180);
        break;
      case 'guard':
        this.tone(330, 0.11, 'triangle', 0, 0.2, 440);
        this.tone(660, 0.13, 'sine', 0.04, 0.14);
        break;
      case 'heal':
        this.tone(523, 0.11, 'sine', 0, 0.18);
        this.tone(659, 0.13, 'sine', 0.07, 0.18);
        this.tone(784, 0.16, 'sine', 0.14, 0.2);
        break;
      case 'dice':
        this.tone(440, 0.045, 'square', 0, 0.1);
        this.tone(554, 0.045, 'square', 0.05, 0.1);
        this.tone(659, 0.07, 'triangle', 0.1, 0.15);
        break;

      case 'reelSpin':
        this.tone(320, 0.06, 'sine', 0, 0.12, 620);
        this.tone(480, 0.06, 'sine', 0.05, 0.12, 820);
        break;
      case 'reelStop1':
        this.tone(290, 0.055, 'square', 0, 0.16, 170);
        break;
      case 'reelStop2':
        this.tone(360, 0.055, 'square', 0, 0.16, 210);
        break;
      case 'reelStop3':
        this.tone(440, 0.07, 'square', 0, 0.18, 250);
        break;
      case 'reach':
        this.tone(987, 0.08, 'triangle', 0, 0.22, 1318);
        this.tone(1318, 0.18, 'sine', 0.06, 0.24, 1975);
        break;
      case 'hitRed':
        this.tone(150, 0.16, 'sawtooth', 0, 0.28, 65);
        this.tone(784, 0.12, 'triangle', 0.02, 0.22, 1046);
        this.tone(1046, 0.18, 'triangle', 0.1, 0.24);
        break;
      case 'hitGold':
        this.tone(880, 0.09, 'sawtooth', 0, 0.24, 1760);
        this.tone(987, 0.11, 'sawtooth', 0.08, 0.26, 2093);
        [1046, 1318, 1567, 2093].forEach((f, i) => {
          this.tone(f, 0.16, 'triangle', 0.16 + i * 0.045, 0.24);
        });
        break;
      case 'freeze':
        this.tone(420, 0.18, 'sine', 0, 0.3, 45);
        this.tone(880, 0.1, 'sawtooth', 0.22, 0.26, 1975);
        this.tone(1046, 0.12, 'sawtooth', 0.31, 0.28, 2349);
        [1046, 1318, 1567, 2093, 2637].forEach((f, i) => {
          this.tone(f, 0.22, 'triangle', 0.42 + i * 0.055, 0.28);
        });
        break;
      case 'enemyDanger':
        this.tone(740, 0.08, 'sawtooth', 0, 0.2, 520);
        this.tone(740, 0.11, 'sawtooth', 0.09, 0.22, 480);
        break;
      case 'perfectBreak':
        this.tone(520, 0.08, 'square', 0, 0.22, 920);
        this.tone(1046, 0.16, 'triangle', 0.05, 0.25, 1567);
        this.tone(1567, 0.22, 'sine', 0.12, 0.24);
        break;
      case 'rush':
        this.tone(523, 0.1, 'sawtooth', 0, 0.22);
        this.tone(659, 0.1, 'sawtooth', 0.07, 0.22);
        this.tone(784, 0.12, 'sawtooth', 0.14, 0.24);
        this.tone(1046, 0.28, 'triangle', 0.21, 0.3);
        break;
      case 'evolve':
        [392, 493, 587, 784, 987, 1174].forEach((f, idx) => {
          this.tone(f, 0.16, 'triangle', idx * 0.07, 0.2);
        });
        break;
      case 'buy':
        this.tone(880, 0.07, 'sine', 0, 0.18);
        this.tone(1318, 0.14, 'sine', 0.07, 0.2);
        break;
      case 'victory':
        [523, 659, 784, 1046].forEach((f, idx) => {
          this.tone(f, 0.18, 'triangle', idx * 0.09, 0.22);
        });
        break;
      case 'defeat':
        this.tone(330, 0.18, 'sawtooth', 0, 0.16, 260);
        this.tone(247, 0.28, 'sawtooth', 0.16, 0.16, 165);
        break;
    }
  }
}

export const soundEngine = new SoundEngine();
