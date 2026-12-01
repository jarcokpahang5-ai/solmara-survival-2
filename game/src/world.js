// World generation: terrain tiles plus gatherable resource nodes that visibly deplete.
import { TILE, WORLD_W, WORLD_H } from './config.js';
import { randInt } from './random.js';

// Terrain kinds: 0 grass, 1 deep grass, 2 sand (water edge), 3 water, 4 rock floor
export function generateWorld(rng) {
  const tiles = new Uint8Array(WORLD_W * WORLD_H);
  // A lake in the north-west, a rocky patch in the south-east, meadows elsewhere.
  const lake = { x: 12 + randInt(rng, 0, 4), y: 10 + randInt(rng, 0, 4), r: 6.5 };
  const rocks = { x: 48 + randInt(rng, 0, 5), y: 46 + randInt(rng, 0, 5), r: 7 };
  for (let y = 0; y < WORLD_H; y++) for (let x = 0; x < WORLD_W; x++) {
    const i = y * WORLD_W + x;
    const dl = Math.hypot(x - lake.x, y - lake.y);
    const dr = Math.hypot(x - rocks.x, y - rocks.y);
    if (dl < lake.r - 1.4) tiles[i] = 3;
    else if (dl < lake.r + 0.6) tiles[i] = 2;
    else if (dr < rocks.r) tiles[i] = 4;
    else tiles[i] = rng() < 0.34 ? 1 : 0;
  }
  const nodes = [];
  const clearOf = (x, y) => tiles[y * WORLD_W + x] !== 3 && Math.hypot(x - WORLD_W / 2, y - WORLD_H / 2) > 3;
  const scatter = (kind, count, hp) => {
    for (let n = 0; n < count; n++) {
      for (let tries = 0; tries < 30; tries++) {
        const x = randInt(rng, 2, WORLD_W - 3), y = randInt(rng, 2, WORLD_H - 3);
        if (!clearOf(x, y)) continue;
        if (kind === 'rock' && tiles[y * WORLD_W + x] !== 4 && rng() < 0.6) continue;
        nodes.push({ kind, x: x * TILE + TILE / 2, y: y * TILE + TILE / 2, hp, maxHp: hp, sway: rng() * 6.28, dead: false });
        break;
      }
    }
  };
  scatter('tree', 150, 3);
  scatter('rock', 70, 4);
  scatter('berry', 55, 2);
  scatter('tuft', 40, 1); // grass tufts give fibre-berries (food)
  return { tiles, nodes, lake, rocks };
}

export function tileAt(world, tx, ty) {
  if (tx < 0 || ty < 0 || tx >= WORLD_W || ty >= WORLD_H) return 3;
  return world.tiles[ty * WORLD_W + tx];
}
export function isWaterAt(world, px, py) {
  return tileAt(world, Math.floor(px / TILE), Math.floor(py / TILE)) === 3;
}
export function nearestNode(world, px, py, range) {
  let best = null, bd = range;
  for (const n of world.nodes) {
    if (n.dead) continue;
    const d = Math.hypot(n.x - px, n.y - py);
    if (d < bd) { bd = d; best = n; }
  }
  return best;
}
