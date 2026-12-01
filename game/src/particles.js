// Lightweight particle system: gather bursts, fire embers, fireflies, floating labels.
export class Particles {
  constructor(rng) { this.list = []; this.texts = []; this.rng = rng; }
  burst(x, y, color, n = 8) {
    for (let i = 0; i < n; i++) {
      const a = this.rng() * 6.28, s = 30 + this.rng() * 90;
      this.list.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 30, life: 0.55, max: 0.55, color, size: 2 + this.rng() * 3, grav: 160, kind: 'dot' });
    }
  }
  ember(x, y) {
    this.list.push({ x: x + (this.rng() - 0.5) * 18, y, vx: (this.rng() - 0.5) * 14, vy: -34 - this.rng() * 30, life: 0.9, max: 0.9, color: this.rng() < 0.5 ? '#ffb347' : '#ff7847', size: 1.6 + this.rng() * 2, grav: -20, kind: 'dot' });
  }
  firefly(x, y) {
    this.list.push({ x, y, vx: (this.rng() - 0.5) * 22, vy: (this.rng() - 0.5) * 16, life: 2.6, max: 2.6, color: '#d8ff9a', size: 2, grav: 0, kind: 'glow' });
  }
  leaf(x, y) {
    this.list.push({ x, y, vx: 14 + this.rng() * 20, vy: 18 + this.rng() * 14, life: 2.2, max: 2.2, color: '#6fbf5a', size: 3, grav: 6, kind: 'leaf' });
  }
  floatText(x, y, text, color) { this.texts.push({ x, y, text, color, life: 1.15 }); }
  update(dt) {
    for (const pt of this.list) { pt.life -= dt; pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += pt.grav * dt; }
    this.list = this.list.filter((pt) => pt.life > 0);
    for (const t of this.texts) { t.life -= dt; t.y -= 26 * dt; }
    this.texts = this.texts.filter((t) => t.life > 0);
  }
  draw(ctx, cam) {
    for (const pt of this.list) {
      const a = Math.max(0, pt.life / pt.max);
      ctx.globalAlpha = pt.kind === 'glow' ? a * 0.9 : a;
      ctx.fillStyle = pt.color;
      if (pt.kind === 'glow') { ctx.shadowColor = pt.color; ctx.shadowBlur = 8; } else ctx.shadowBlur = 0;
      ctx.beginPath(); ctx.arc(pt.x - cam.x, pt.y - cam.y, pt.size, 0, 6.29); ctx.fill();
    }
    ctx.shadowBlur = 0; ctx.globalAlpha = 1;
    ctx.font = 'bold 15px system-ui, sans-serif'; ctx.textAlign = 'center';
    for (const t of this.texts) {
      ctx.globalAlpha = Math.min(1, t.life);
      ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,.65)';
      ctx.strokeText(t.text, t.x - cam.x, t.y - cam.y);
      ctx.fillStyle = t.color; ctx.fillText(t.text, t.x - cam.x, t.y - cam.y);
    }
    ctx.globalAlpha = 1;
  }
}
