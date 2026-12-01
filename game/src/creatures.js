// Night wolves: spawn after dark, hunt the player, fear campfire light, die to swings and traps.
export function createWolf(x, y, night) {
  const scale = 1 + (night - 1) * 0.16;
  return { x, y, r: 16, hp: Math.round(34 * scale), maxHp: Math.round(34 * scale), speed: 96 + night * 7, dmg: 9 + night, phase: Math.random() * 6.28, biteT: 0, hurtT: 0, dead: false, trapT: 0 };
}
export function wolvesForNight(night) { return 2 + night * 2; }

export function updateWolves(wolves, dt, player, buildings, fx, audio) {
  const fires = buildings.filter((b) => b.kind === 'campfire');
  const walls = buildings.filter((b) => b.kind === 'wall');
  const traps = buildings.filter((b) => b.kind === 'trap');
  for (const w of wolves) {
    if (w.dead) continue;
    w.phase += dt * 9; w.biteT -= dt; w.hurtT = Math.max(0, w.hurtT - dt); w.trapT -= dt;
    let dx = player.x - w.x, dy = player.y - w.y;
    const dist = Math.hypot(dx, dy) || 1; dx /= dist; dy /= dist;
    // Campfire light pushes wolves back unless they are already very close to the player.
    let flee = 0;
    for (const f of fires) { if (Math.hypot(f.x - w.x, f.y - w.y) < 128 && dist > 90) flee = 1; }
    const dirx = flee ? -dx : dx, diry = flee ? -dy : dy;
    let nx = w.x + dirx * w.speed * dt, ny = w.y + diry * w.speed * dt;
    for (const wall of walls) {
      if (Math.hypot(wall.x - nx, wall.y - ny) < 34) { nx = w.x; ny = w.y; if (w.biteT <= 0) { wall.hp -= w.dmg; w.biteT = 0.9; if (wall.hp <= 0) wall.dead = true; } }
    }
    w.x = nx; w.y = ny;
    for (const t of traps) {
      if (!t.dead && w.trapT <= 0 && Math.hypot(t.x - w.x, t.y - w.y) < 30) {
        w.hp -= 34; w.trapT = 0.8; w.hurtT = 0.25; fx.burst(w.x, w.y, '#ff5d5d', 10);
        if (w.hp <= 0) killWolf(w, player, fx);
      }
    }
    if (!w.dead && dist < 34 && w.biteT <= 0) {
      player.health -= w.dmg; player.hurtT = 0.3; w.biteT = 0.85;
      fx.burst(player.x, player.y, '#ff5d5d', 8); audio.growl();
    }
  }
  return wolves.filter((w) => !w.dead);
}
export function killWolf(w, player, fx) {
  w.dead = true; player.inv.berry += 2;
  fx.burst(w.x, w.y, '#c9d4dc', 14); fx.floatText(w.x, w.y - 30, 'WOLF DOWN  +2 FOOD', '#ffd76a');
}
export function swingHitsWolves(player, wolves, fx, audio) {
  const dmg = player.hasSpear ? 26 : 15;
  let hit = false;
  for (const w of wolves) {
    if (w.dead) continue;
    if (Math.hypot(w.x - player.x, w.y - player.y) < 72) {
      w.hp -= dmg; w.hurtT = 0.25; hit = true;
      w.x += (w.x - player.x) * 0.35; w.y += (w.y - player.y) * 0.35;
      fx.burst(w.x, w.y, '#ffe08a', 6);
      if (w.hp <= 0) killWolf(w, player, fx);
    }
  }
  if (hit) audio.blip(140, 0.09, 'sawtooth', 0.06);
  return hit;
}
