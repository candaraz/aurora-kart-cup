// Aurora Kart Cup - WebAudio.
export class RaceAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.engineOsc = null;
    this.engineGain = null;
    this.started = false;
  }
  ensure() {
    if (this.ctx) return this.ctx;
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.engineOsc = this.ctx.createOscillator();
      this.engineOsc.type = 'sawtooth';
      this.engineGain = this.ctx.createGain();
      this.engineGain.gain.value = 0.0001;
      this.engineOsc.connect(this.engineGain);
      this.engineGain.connect(this.ctx.destination);
      this.engineOsc.start();
      this.started = true;
    } catch (e) {
      this.ctx = null;
    }
    return this.ctx;
  }
  setMuted(m) {
    this.muted = m;
    if (this.engineGain && this.ctx) {
      this.engineGain.gain.setTargetAtTime(m ? 0.0001 : 0.04, this.ctx.currentTime, 0.05);
    }
  }
  updateEngine(speed, maxSpeed) {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const freq = 55 + (speed / Math.max(1, maxSpeed)) * 170;
    this.engineOsc.frequency.setTargetAtTime(freq, now, 0.08);
    const gain = 0.03 + (speed / Math.max(1, maxSpeed)) * 0.07;
    this.engineGain.gain.setTargetAtTime(gain, now, 0.08);
  }
  playTone(freq, dur, type = 'square', vol = 0.12) {
    if (!this.ctx || this.muted) return;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.value = freq;
    g.gain.value = vol;
    o.connect(g);
    g.connect(this.ctx.destination);
    o.start();
    g.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + dur);
    o.stop(this.ctx.currentTime + dur);
  }
  playCountdown(n) {
    if (n === 'GO!') this.playTone(880, 0.25, 'square', 0.18);
    else this.playTone(440 + (3 - parseInt(n)) * 110, 0.18, 'square', 0.15);
  }
  playBoost() { this.playTone(660, 0.15, 'sawtooth', 0.12); this.playTone(990, 0.18, 'sawtooth', 0.1); }
  playItem() { this.playTone(520, 0.1, 'triangle', 0.12); }
  playPickup() { this.playTone(740, 0.08, 'triangle', 0.12); this.playTone(980, 0.1, 'triangle', 0.1); }
  playHit() { this.playTone(220, 0.15, 'square', 0.12); }
  playFinish() {
    [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this.playTone(f, 0.22, 'triangle', 0.14), i * 120));
  }
}