// WebAudio synth SFX — no audio files, everything is an oscillator + a
// gain envelope. Muted until the first user gesture (browser autoplay rule).
export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.musicOn = true;
    this._musicTimer = null;
    this._musicStep = 0;
  }

  unlock() {
    if (!this.ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AC();
      } catch {
        this.ctx = null;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }

  _tone(freq, dur, type, vol, slideTo) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  shoot() { this._tone(880, 0.09, 'square', 0.05, 420); }
  catchShard() { this._tone(1320, 0.12, 'sine', 0.09, 1980); }
  kill() { this._tone(320, 0.16, 'triangle', 0.12, 90); }
  powerup() {
    this._tone(660, 0.1, 'sine', 0.09, 990);
    setTimeout(() => this._tone(990, 0.14, 'sine', 0.09, 1480), 70);
  }
  hurt() { this._tone(180, 0.3, 'sawtooth', 0.14, 60); }
  nearMiss() { this._tone(1560, 0.07, 'sine', 0.06, 1560); }
  waveClear() {
    [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this._tone(f, 0.18, 'triangle', 0.1, f), i * 90));
  }
  gameOver() {
    [392, 330, 262, 196].forEach((f, i) => setTimeout(() => this._tone(f, 0.3, 'triangle', 0.1, f * 0.9), i * 160));
  }
  click() { this._tone(1200, 0.05, 'sine', 0.06, 1200); }

  // A tiny bass-and-pluck loop: one bar, scheduled every 480 ms, so the
  // reef hums without an audio file or a music track.
  startMusic() {
    if (!this.ctx || this._musicTimer) return;
    const bass = [110, 0, 130.8, 0, 98, 0, 146.8, 0];
    const pluck = [440, 0, 523.25, 659.25, 0, 523.25, 587.33, 0];
    this._musicTimer = setInterval(() => {
      if (!this.musicOn || this.muted || !this.ctx) return;
      const i = this._musicStep % 8;
      if (bass[i]) this._tone(bass[i], 0.42, 'triangle', 0.045, bass[i]);
      if (pluck[i]) this._tone(pluck[i], 0.2, 'sine', 0.03, pluck[i]);
      this._musicStep += 1;
    }, 480);
  }
}
