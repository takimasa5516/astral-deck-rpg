/**
 * Web Audio API 合成効果音エンジン（ドパガキ仕様：リール回転・段階停止・テンパイ・キュイン・ブラックアウトフリーズ搭載）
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

class SoundEngine {
  private ctx: AudioContext | null = null;
  private volume = 0.6;
  private muted = false;

  public setSettings(volume: number, muted: boolean): void {
    this.volume = Math.max(0, Math.min(1, volume));
    this.muted = muted;
  }

  private getContext(): AudioContext | null {
    if (this.muted || this.volume <= 0) return null;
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
    return this.ctx;
  }

  private tone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    delay = 0,
    gainScale = 0.25,
    slideTo?: number
  ): void {
    const ctx = this.getContext();
    if (!ctx) return;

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

  public play(se: SeType): void {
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

      // ===== ドパガキ専用スロットサウンド =====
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
        // テンパイ音「ピキィィーン！」
        this.tone(987, 0.08, 'triangle', 0, 0.22, 1318);
        this.tone(1318, 0.18, 'sine', 0.06, 0.24, 1975);
        break;
      case 'hitRed':
        // 赤ヒット重低音＋煌めき
        this.tone(150, 0.16, 'sawtooth', 0, 0.28, 65);
        this.tone(784, 0.12, 'triangle', 0.02, 0.22, 1046);
        this.tone(1046, 0.18, 'triangle', 0.1, 0.24);
        break;
      case 'hitGold':
        // パチスロ風「キュイキュイーン！！シャララン！」
        this.tone(880, 0.09, 'sawtooth', 0, 0.24, 1760);
        this.tone(987, 0.11, 'sawtooth', 0.08, 0.26, 2093);
        [1046, 1318, 1567, 2093].forEach((f, i) => {
          this.tone(f, 0.16, 'triangle', 0.16 + i * 0.045, 0.24);
        });
        break;
      case 'freeze':
        // ブラックアウト「プチュン…」→「キュイキュイーン！虹ファンファーレ！！」
        this.tone(420, 0.18, 'sine', 0, 0.3, 45);
        this.tone(880, 0.1, 'sawtooth', 0.22, 0.26, 1975);
        this.tone(1046, 0.12, 'sawtooth', 0.31, 0.28, 2349);
        [1046, 1318, 1567, 2093, 2637].forEach((f, i) => {
          this.tone(f, 0.22, 'triangle', 0.42 + i * 0.055, 0.28);
        });
        break;
      case 'enemyDanger':
        // 敵DANGER揃い警報サイレン
        this.tone(740, 0.08, 'sawtooth', 0, 0.2, 520);
        this.tone(740, 0.11, 'sawtooth', 0.09, 0.22, 480);
        break;
      case 'perfectBreak':
        // 完全防御ブレイク「ガキィィン！シャキーン！」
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
