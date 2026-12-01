// Tiny WebAudio bleeps — no audio files. M toggles mute.
export class GameAudio {
  constructor() { this.ctx = null; this.muted = false; }
  ensure() {
    if (!this.ctx) { try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { this.ctx = null; } }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }
  blip(freq = 330, dur = 0.07, type = 'square', gain = 0.05) {
    if (this.muted || !this.ctx) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(this.ctx.destination); o.start(t); o.stop(t + dur);
  }
  chord() { this.blip(392, 0.12, 'triangle', 0.06); setTimeout(() => this.blip(523, 0.16, 'triangle', 0.06), 90); }
  growl() { this.blip(82, 0.28, 'sawtooth', 0.07); }
}
