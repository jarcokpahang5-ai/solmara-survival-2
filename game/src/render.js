// All canvas drawing: terrain, resource nodes, buildings, survivor, wolves, night lighting, screens.
import { TILE, WORLD_W, WORLD_H } from './config.js';
import { roundRect } from './hud.js';

const TERRAIN = ['#5da24a', '#4c8f3e', '#d9c27a', '#3d7ea6', '#8d8d94'];

export function drawWorld(ctx, game, cam, W, H) {
  const { world } = game;
  const x0 = Math.max(0, Math.floor(cam.x / TILE)), y0 = Math.max(0, Math.floor(cam.y / TILE));
  const x1 = Math.min(WORLD_W - 1, Math.ceil((cam.x + W) / TILE)), y1 = Math.min(WORLD_H - 1, Math.ceil((cam.y + H) / TILE));
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const t = world.tiles[y * WORLD_W + x];
    ctx.fillStyle = TERRAIN[t]; ctx.fillRect(x * TILE - cam.x, y * TILE - cam.y, TILE + 1, TILE + 1);
    if (t === 0 || t === 1) { // grass texture ticks
      ctx.fillStyle = t === 1 ? 'rgba(30,90,30,.35)' : 'rgba(255,255,255,.07)';
      const hx = x * TILE - cam.x + ((x * 37 + y * 17) % 26) + 6, hy = y * TILE - cam.y + ((x * 13 + y * 29) % 26) + 8;
      ctx.fillRect(hx, hy, 3, 9); ctx.fillRect(hx + 7, hy + 3, 3, 7);
    }
    if (t === 3) { ctx.fillStyle = 'rgba(255,255,255,.20)'; ctx.fillRect(x * TILE - cam.x + 8, y * TILE - cam.y + ((x + y) % 3) * 12 + 8, 18, 3); }
    if (t === 4) { ctx.fillStyle = 'rgba(0,0,0,.14)'; ctx.beginPath(); ctx.arc(x * TILE - cam.x + 14, y * TILE - cam.y + 30, 5, 0, 6.29); ctx.arc(x * TILE - cam.x + 34, y * TILE - cam.y + 14, 4, 0, 6.29); ctx.fill(); }
  }
  // Resource nodes sorted by y for simple depth
  const nodes = world.nodes.filter((n) => !n.dead && n.x > cam.x - 70 && n.x < cam.x + W + 70 && n.y > cam.y - 90 && n.y < cam.y + H + 70)
    .sort((a, b) => a.y - b.y);
  for (const n of nodes) drawNode(ctx, n, cam, game.time);
  for (const b of game.buildings) if (!b.dead) drawBuilding(ctx, b, cam, game.time);
  if (game.pendingBuild.kind) drawGhost(ctx, game, cam);
  for (const w of game.wolves) drawWolf(ctx, w, cam);
  drawPlayer(ctx, game.player, cam);
}

function drawNode(ctx, n, cam, time) {
  const x = n.x - cam.x, y = n.y - cam.y, dmg = n.hp / n.maxHp;
  ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.beginPath(); ctx.ellipse(x, y + 6, 20, 7, 0, 0, 6.29); ctx.fill();
  if (n.kind === 'tree') {
    const sway = Math.sin(time * 1.4 + n.sway) * 3;
    ctx.fillStyle = '#7a5230'; ctx.fillRect(x - 5, y - 16, 10, 22);
    ctx.fillStyle = dmg < 0.5 ? '#3e7d33' : '#2f8f3e';
    ctx.beginPath(); ctx.arc(x + sway, y - 34, 25, 0, 6.29); ctx.arc(x - 16 + sway, y - 20, 16, 0, 6.29); ctx.arc(x + 16 + sway, y - 20, 16, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#e5536b'; ctx.beginPath(); ctx.arc(x + 8 + sway, y - 38, 3.4, 0, 6.29); ctx.arc(x - 10 + sway, y - 26, 3.4, 0, 6.29); ctx.fill();
  } else if (n.kind === 'rock') {
    ctx.fillStyle = dmg < 0.5 ? '#7e858d' : '#9aa2ab';
    ctx.beginPath(); ctx.moveTo(x - 22, y + 6); ctx.lineTo(x - 12, y - 16); ctx.lineTo(x + 4, y - 24); ctx.lineTo(x + 22, y - 6); ctx.lineTo(x + 18, y + 6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.28)'; ctx.beginPath(); ctx.moveTo(x - 12, y - 16); ctx.lineTo(x + 4, y - 24); ctx.lineTo(x + 8, y - 8); ctx.lineTo(x - 4, y - 6); ctx.closePath(); ctx.fill();
  } else if (n.kind === 'berry') {
    ctx.fillStyle = '#2e7031'; ctx.beginPath(); ctx.arc(x, y - 8, 18, 0, 6.29); ctx.arc(x - 12, y - 2, 12, 0, 6.29); ctx.arc(x + 12, y - 2, 12, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#e5536b';
    for (const [dx, dy] of [[-8, -12], [6, -16], [0, -4], [11, -5], [-13, -4]]) { ctx.beginPath(); ctx.arc(x + dx, y + dy, 4.2, 0, 6.29); ctx.fill(); }
  } else { // tuft
    ctx.strokeStyle = '#79c25f'; ctx.lineWidth = 3;
    for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(x + i * 5, y + 4); ctx.quadraticCurveTo(x + i * 7, y - 8, x + i * 9, y - 16 - Math.abs(i)); ctx.stroke(); }
    ctx.fillStyle = '#ff8fa3'; ctx.beginPath(); ctx.arc(x, y - 6, 3.6, 0, 6.29); ctx.fill();
  }
  if (n.hp < n.maxHp) { // depletion bar
    ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(x - 18, y - 62, 36, 6);
    ctx.fillStyle = '#ffd76a'; ctx.fillRect(x - 18, y - 62, 36 * dmg, 6);
  }
}

function drawBuilding(ctx, b, cam, time) {
  const x = b.x - cam.x, y = b.y - cam.y; b.flicker += 0.12;
  ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(x, y + 10, 24, 8, 0, 0, 6.29); ctx.fill();
  if (b.kind === 'campfire') {
    ctx.fillStyle = '#6b6f75'; for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; ctx.beginPath(); ctx.arc(x + Math.cos(a) * 17, y + 6 + Math.sin(a) * 5, 5, 0, 6.29); ctx.fill(); }
    ctx.strokeStyle = '#7a5230'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x - 13, y + 8); ctx.lineTo(x + 13, y + 2); ctx.moveTo(x + 13, y + 8); ctx.lineTo(x - 13, y + 2); ctx.stroke();
    const f = 1 + Math.sin(b.flicker * 3) * 0.14;
    const g = ctx.createRadialGradient(x, y - 6, 2, x, y - 6, 26 * f);
    g.addColorStop(0, '#fff3b0'); g.addColorStop(0.45, '#ffb347'); g.addColorStop(1, 'rgba(255,90,40,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y - 6, 26 * f, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#ff7847'; ctx.beginPath(); ctx.moveTo(x, y - 30 * f); ctx.quadraticCurveTo(x + 10, y - 8, x + 5, y + 2); ctx.lineTo(x - 5, y + 2); ctx.quadraticCurveTo(x - 10, y - 8, x, y - 30 * f); ctx.fill();
  } else if (b.kind === 'wall') {
    ctx.fillStyle = '#8a6136'; roundRect(ctx, x - 22, y - 24, 44, 34, 5); ctx.fill();
    ctx.strokeStyle = '#5d3f20'; ctx.lineWidth = 3; roundRect(ctx, x - 22, y - 24, 44, 34, 5); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - 22, y - 12); ctx.lineTo(x + 22, y - 12); ctx.moveTo(x - 22, y + 0); ctx.lineTo(x + 22, y + 0); ctx.stroke();
    if (b.hp < b.maxHp) { ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(x - 20, y - 34, 40, 5); ctx.fillStyle = '#7ee787'; ctx.fillRect(x - 20, y - 34, 40 * b.hp / b.maxHp, 5); }
  } else if (b.kind === 'trap') {
    ctx.fillStyle = '#5d3f20'; ctx.beginPath(); ctx.ellipse(x, y + 4, 22, 9, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#cfd6dd';
    for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(x + i * 13 - 5, y + 4); ctx.lineTo(x + i * 13, y - 16); ctx.lineTo(x + i * 13 + 5, y + 4); ctx.closePath(); ctx.fill(); }
  } else if (b.kind === 'tent') {
    ctx.fillStyle = '#c96f2e'; ctx.beginPath(); ctx.moveTo(x - 30, y + 12); ctx.lineTo(x, y - 30); ctx.lineTo(x + 30, y + 12); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#8a4a1d'; ctx.beginPath(); ctx.moveTo(x - 11, y + 12); ctx.lineTo(x, y - 12); ctx.lineTo(x + 11, y + 12); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#5d3f20'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, y - 30); ctx.lineTo(x, y - 40); ctx.stroke();
    ctx.fillStyle = '#ffd76a'; ctx.beginPath(); ctx.moveTo(x, y - 40); ctx.lineTo(x + 13, y - 35); ctx.lineTo(x, y - 30); ctx.closePath(); ctx.fill();
  }
}

function drawGhost(ctx, game, cam) {
  const p = game.player;
  const x = p.x - cam.x + (p.dir === 'right' ? 52 : p.dir === 'left' ? -52 : 0);
  const y = p.y - cam.y + (p.dir === 'down' ? 52 : p.dir === 'up' ? -52 : 0);
  ctx.globalAlpha = 0.55; ctx.fillStyle = '#9ae6ff';
  ctx.beginPath(); ctx.arc(x, y, 24, 0, 6.29); ctx.fill(); ctx.globalAlpha = 1;
  ctx.strokeStyle = '#9ae6ff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, 24, 0, 6.29); ctx.stroke();
}

export function facingVector(dir) {
  return dir === 'right' ? [1, 0] : dir === 'left' ? [-1, 0] : dir === 'down' ? [0, 1] : [0, -1];
}

function drawPlayer(ctx, p, cam) {
  const x = p.x - cam.x, y = p.y - cam.y;
  const bob = p.moving ? Math.abs(Math.sin(p.walkPhase)) * 3.4 : Math.sin(p.walkPhase * 0.4) * 0.8;
  ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); ctx.ellipse(x, y + 14, 16, 6, 0, 0, 6.29); ctx.fill();
  // legs
  ctx.fillStyle = '#3b4a6b';
  const lp = p.moving ? Math.sin(p.walkPhase) * 7 : 0;
  ctx.fillRect(x - 9 + (p.dir === 'left' || p.dir === 'right' ? 0 : lp * 0.4), y + 2 - bob * 0.2, 7, 13);
  ctx.fillRect(x + 2 - (p.dir === 'left' || p.dir === 'right' ? 0 : lp * 0.4), y + 2 - bob * 0.2, 7, 13);
  // body (orange jacket — readable at a glance)
  ctx.fillStyle = p.hurtT > 0 ? '#ff6b5e' : '#e8762c'; roundRect(ctx, x - 12, y - 14 - bob, 24, 20, 7); ctx.fill();
  ctx.fillStyle = '#2e6b46'; ctx.fillRect(x - 12, y - 4 - bob, 24, 5); // belt / pack strap
  // head + cap
  ctx.fillStyle = '#f2c189'; ctx.beginPath(); ctx.arc(x, y - 24 - bob, 10, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#2e6b46'; ctx.beginPath(); ctx.arc(x, y - 27 - bob, 10, 3.4, 6.0); ctx.fill();
  const [fx, fy] = facingVector(p.dir);
  ctx.fillRect(x + fx * 7 - 4, y - 30 - bob, 9, 4); // cap brim toward facing
  // eyes toward facing
  ctx.fillStyle = '#1c1c1c'; ctx.beginPath(); ctx.arc(x + fx * 4 - 3, y - 24 - bob, 1.7, 0, 6.29); ctx.arc(x + fx * 4 + 3, y - 24 - bob, 1.7, 0, 6.29); ctx.fill();
  // swing: axe / spear / fist arc
  if (p.swingT > 0) {
    const t = 1 - p.swingT / 0.28, ang = Math.atan2(fy, fx) - 1.1 + t * 2.0;
    const hx = x + Math.cos(ang) * 26, hy = y - 8 - bob + Math.sin(ang) * 26;
    ctx.strokeStyle = '#8a6136'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x + fx * 8, y - 8 - bob); ctx.lineTo(hx, hy); ctx.stroke();
    ctx.fillStyle = p.hasSpear ? '#dfe6ec' : p.hasAxe ? '#9aa2ab' : '#f2c189';
    ctx.beginPath(); ctx.arc(hx, hy, p.hasAxe || p.hasSpear ? 7 : 5, 0, 6.29); ctx.fill();
  }
}

function drawWolf(ctx, w, cam) {
  const x = w.x - cam.x, y = w.y - cam.y;
  const run = Math.sin(w.phase) * 3;
  ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(x, y + 12, 20, 6, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = w.hurtT > 0 ? '#ff7a6b' : '#454b57';
  roundRect(ctx, x - 20, y - 10 + run * 0.3, 40, 17, 8); ctx.fill(); // body
  ctx.beginPath(); ctx.arc(x + 22, y - 12 + run * 0.3, 10, 0, 6.29); ctx.fill(); // head
  ctx.beginPath(); ctx.moveTo(x + 16, y - 20); ctx.lineTo(x + 19, y - 28); ctx.lineTo(x + 23, y - 20); ctx.closePath(); ctx.fill(); // ear
  ctx.beginPath(); ctx.moveTo(x - 20, y - 6); ctx.lineTo(x - 32, y - 14 + run); ctx.lineTo(x - 19, y + 1); ctx.closePath(); ctx.fill(); // tail
  ctx.fillStyle = '#2c3038'; ctx.fillRect(x - 14, y + 5, 6, 10 + run * 0.4); ctx.fillRect(x + 9, y + 5, 6, 10 - run * 0.4); // legs
  ctx.fillStyle = '#ff3b30'; ctx.beginPath(); ctx.arc(x + 25, y - 13, 2.4, 0, 6.29); ctx.fill(); // glowing eye
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(x + 28, y - 6); ctx.lineTo(x + 31, y - 2); ctx.lineTo(x + 25, y - 3); ctx.closePath(); ctx.fill(); // fang
  if (w.hp < w.maxHp) { ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(x - 18, y - 34, 36, 5); ctx.fillStyle = '#ff5d5d'; ctx.fillRect(x - 18, y - 34, 36 * w.hp / w.maxHp, 5); }
}

// Darkness overlay with holes punched for campfires and a soft pool around the player.
export function drawNightLighting(ctx, game, cam, W, H, darkness) {
  if (darkness <= 0.02) return;
  const off = drawNightLighting.canvas || (drawNightLighting.canvas = document.createElement('canvas'));
  off.width = W; off.height = H;
  const octx = off.getContext('2d');
  octx.clearRect(0, 0, W, H);
  octx.fillStyle = `rgba(7,10,32,${darkness})`; octx.fillRect(0, 0, W, H);
  octx.globalCompositeOperation = 'destination-out';
  const hole = (x, y, r, strength) => {
    const g = octx.createRadialGradient(x, y, r * 0.15, x, y, r);
    g.addColorStop(0, `rgba(0,0,0,${strength})`); g.addColorStop(1, 'rgba(0,0,0,0)');
    octx.fillStyle = g; octx.beginPath(); octx.arc(x, y, r, 0, 6.29); octx.fill();
  };
  hole(game.player.x - cam.x, game.player.y - cam.y, 95, 0.55);
  for (const b of game.buildings) if (b.kind === 'campfire' && !b.dead) hole(b.x - cam.x, b.y - cam.y, 185 + Math.sin(b.flicker * 2) * 10, 0.97);
  for (const b of game.buildings) if (b.kind === 'tent' && !b.dead) hole(b.x - cam.x, b.y - cam.y, 80, 0.5);
  octx.globalCompositeOperation = 'source-over';
  ctx.drawImage(off, 0, 0);
  // Warm tint inside firelight
  ctx.save(); ctx.globalCompositeOperation = 'overlay';
  for (const b of game.buildings) if (b.kind === 'campfire' && !b.dead) {
    const g = ctx.createRadialGradient(b.x - cam.x, b.y - cam.y, 8, b.x - cam.x, b.y - cam.y, 170);
    g.addColorStop(0, 'rgba(255,170,60,.5)'); g.addColorStop(1, 'rgba(255,170,60,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(b.x - cam.x, b.y - cam.y, 170, 0, 6.29); ctx.fill();
  }
  ctx.restore();
}

export function drawStartScreen(ctx, W, H, time) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#1d3a24'); g.addColorStop(0.6, '#2e5d33'); g.addColorStop(1, '#101f14');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // simple tree silhouettes
  ctx.fillStyle = '#17301d';
  for (let i = 0; i < 14; i++) { const x = (i * 97 + 40) % W, s = 60 + (i % 4) * 22; ctx.beginPath(); ctx.moveTo(x, H - 120); ctx.lineTo(x + s / 2, H - 120 - s * 1.7); ctx.lineTo(x + s, H - 120); ctx.closePath(); ctx.fill(); }
  ctx.fillStyle = '#0d1f12'; ctx.fillRect(0, H - 120, W, 120);
  // campfire glow centre
  const fg = ctx.createRadialGradient(W / 2, H - 150, 6, W / 2, H - 150, 190);
  fg.addColorStop(0, 'rgba(255,180,80,.85)'); fg.addColorStop(1, 'rgba(255,180,80,0)');
  ctx.fillStyle = fg; ctx.beginPath(); ctx.arc(W / 2, H - 150, 190, 0, 6.29); ctx.fill();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd76a'; ctx.font = '900 84px system-ui, sans-serif';
  ctx.lineWidth = 10; ctx.strokeStyle = 'rgba(0,0,0,.55)'; ctx.strokeText('EMBERWILD', W / 2, 190); ctx.fillText('EMBERWILD', W / 2, 190);
  ctx.fillStyle = '#e8f5e9'; ctx.font = 'bold 27px system-ui, sans-serif';
  ctx.fillText('Survive the nights. Gather by day — the wolves own the dark.', W / 2, 240);
  ctx.fillStyle = 'rgba(6,14,8,.88)'; roundRect(ctx, W / 2 - 330, 285, 660, 218, 16); ctx.fill();
  ctx.strokeStyle = '#ffd76a'; ctx.lineWidth = 3; roundRect(ctx, W / 2 - 330, 285, 660, 218, 16); ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.font = 'bold 21px system-ui, sans-serif';
  const lines = ['WASD / Arrows — move        E — chop · mine · pick', 'F — eat berries        SPACE — swing axe / spear', 'C — crafting menu (1–6)        B — place building', 'Build a CAMPFIRE before dark: light heals you', 'and keeps the wolves back.  How many nights can you last?'];
  lines.forEach((ln, i) => ctx.fillText(ln, W / 2, 332 + i * 36));
  ctx.fillStyle = '#ffd76a'; ctx.font = '900 30px system-ui, sans-serif';
  const pulse = 0.75 + Math.sin(time * 4) * 0.25; ctx.globalAlpha = pulse;
  ctx.fillText('▶  PRESS ENTER OR CLICK TO SURVIVE', W / 2, 565);
  ctx.globalAlpha = 1;
}

export function drawDeathScreen(ctx, W, H, game) {
  ctx.fillStyle = 'rgba(10,4,6,.88)'; ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff6b5e'; ctx.font = '900 72px system-ui, sans-serif';
  ctx.fillText('THE WILDS CLAIM YOU', W / 2, 250);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 32px system-ui, sans-serif';
  ctx.fillText(`You survived ${game.nightsSurvived} night${game.nightsSurvived === 1 ? '' : 's'}  ·  reached Day ${game.day}`, W / 2, 330);
  ctx.font = 'bold 22px system-ui, sans-serif'; ctx.fillStyle = '#cfd8dc';
  ctx.fillText(`Wood ${game.player.inv.wood} · Stone ${game.player.inv.stone} · Berries ${game.player.inv.berry} · Wolves slain ${game.wolvesSlain}`, W / 2, 380);
  ctx.fillStyle = '#ffd76a'; ctx.font = '900 28px system-ui, sans-serif';
  ctx.fillText('PRESS ENTER TO TRY AGAIN', W / 2, 470);
}
