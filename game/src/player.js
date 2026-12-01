// The survivor: movement, survival stats, inventory, gathering and combat swings.
import { TILE } from './config.js';
import { isWaterAt, nearestNode } from './world.js';

export function createPlayer(x, y) {
  return {
    x, y, r: 15, dir: 'down', walkPhase: 0, moving: false,
    speed: 172,
    health: 100, hunger: 100, warmth: 100,
    swingT: 0, swingCooldown: 0, hurtT: 0, gatherT: 0,
    hasAxe: false, hasSpear: false,
    inv: { wood: 0, stone: 0, berry: 0 },
  };
}

export function updatePlayer(p, dt, input, world, fx) {
  let mx = 0, my = 0;
  if (input.keys.has('KeyA') || input.keys.has('ArrowLeft')) mx -= 1;
  if (input.keys.has('KeyD') || input.keys.has('ArrowRight')) mx += 1;
  if (input.keys.has('KeyW') || input.keys.has('ArrowUp')) my -= 1;
  if (input.keys.has('KeyS') || input.keys.has('ArrowDown')) my += 1;
  p.moving = mx !== 0 || my !== 0;
  if (p.moving) {
    const len = Math.hypot(mx, my); mx /= len; my /= len;
    p.dir = Math.abs(mx) > Math.abs(my) ? (mx > 0 ? 'right' : 'left') : (my > 0 ? 'down' : 'up');
    const nx = p.x + mx * p.speed * dt, ny = p.y + my * p.speed * dt;
    if (!isWaterAt(world, nx, p.y)) p.x = nx;
    if (!isWaterAt(world, p.x, ny)) p.y = ny;
    p.walkPhase += dt * 11;
  }
  p.x = Math.max(TILE, Math.min(world ? 64 * TILE - TILE : 3000, p.x));
  p.y = Math.max(TILE, Math.min(64 * TILE - TILE, p.y));
  p.swingCooldown = Math.max(0, p.swingCooldown - dt);
  p.swingT = Math.max(0, p.swingT - dt);
  p.hurtT = Math.max(0, p.hurtT - dt);
  p.gatherT = Math.max(0, p.gatherT - dt);
  return { mx, my };
}

// One gather swing against the nearest node. Returns a message or null.
export function gatherOnce(p, world, fx, audio) {
  const node = nearestNode(world, p.x, p.y, 62);
  if (!node) return 'Nothing to gather here — find a tree, rock or berry bush';
  p.dir = node.x > p.x + 8 ? 'right' : node.x < p.x - 8 ? 'left' : (node.y > p.y ? 'down' : 'up');
  p.swingT = 0.28; p.gatherT = 0.28;
  const power = p.hasAxe && (node.kind === 'tree' || node.kind === 'rock') ? 2 : 1;
  node.hp -= power;
  fx.burst(node.x, node.y - 10, node.kind === 'tree' ? '#57a047' : node.kind === 'rock' ? '#b9bec4' : '#e5536b', 7);
  audio.blip(node.kind === 'rock' ? 180 : 320);
  if (node.hp > 0) return null;
  node.dead = true;
  if (node.kind === 'tree') { p.inv.wood += 3; fx.floatText(node.x, node.y - 34, '+3 WOOD', '#ffd76a'); return 'Chopped a tree: +3 wood'; }
  if (node.kind === 'rock') { p.inv.stone += 3; fx.floatText(node.x, node.y - 34, '+3 STONE', '#dfe6ec'); return 'Mined a rock: +3 stone'; }
  if (node.kind === 'berry') { p.inv.berry += 3; fx.floatText(node.x, node.y - 34, '+3 BERRIES', '#ff8fa3'); return 'Picked berries: +3 food'; }
  p.inv.berry += 1; fx.floatText(node.x, node.y - 34, '+1 BERRIES', '#ff8fa3'); return 'Foraged: +1 berries';
}

export function eatBerry(p) {
  if (p.inv.berry <= 0) return 'No berries — pick a red berry bush (E)';
  p.inv.berry -= 1; p.hunger = Math.min(100, p.hunger + 26); p.health = Math.min(100, p.health + 4);
  return 'Ate berries: hunger restored';
}

export function updateSurvival(p, dt, isNight, nearFire, inTent) {
  p.hunger = Math.max(0, p.hunger - dt * (100 / 210)); // empties in ~3.5 minutes
  if (isNight && !nearFire && !inTent) p.warmth = Math.max(0, p.warmth - dt * 4.2);
  else p.warmth = Math.min(100, p.warmth + dt * (nearFire || inTent ? 16 : 5));
  if (nearFire || inTent) p.health = Math.min(100, p.health + dt * 1.6);
  if (p.hunger <= 0) p.health -= dt * 3.4;
  if (p.warmth <= 0) p.health -= dt * 2.6;
}
