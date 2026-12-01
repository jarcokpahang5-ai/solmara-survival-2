// Deterministic screenshot tableaux: ?seed=<n>&shot=day|build|night|dawn
// Each scene stages a rich, readable moment and flags window.__shotReady when rendered.
import { TILE } from './config.js';
import { placeBuilding } from './buildings.js';
import { createWolf } from './creatures.js';

export function parseShotParams() {
  const q = new URLSearchParams(location.search);
  return { seed: Number(q.get('seed') || 7) || 7, shot: q.get('shot') || null };
}

function stageCamp(game, withWolves) {
  const p = game.player;
  const cx = Math.floor(p.x / TILE) * TILE + TILE / 2, cy = Math.floor(p.y / TILE) * TILE + TILE / 2;
  p.x = cx; p.y = cy;
  placeBuilding(game.buildings, 'campfire', cx + 74, cy + 30);
  placeBuilding(game.buildings, 'tent', cx - 118, cy - 58);
  placeBuilding(game.buildings, 'wall', cx + 118, cy - 44);
  placeBuilding(game.buildings, 'wall', cx + 118, cy + 6);
  placeBuilding(game.buildings, 'trap', cx + 168, cy + 34);
  // Guarantee photogenic resources beside the player.
  game.world.nodes.push(
    { kind: 'tree', x: cx - 74, y: cy + 26, hp: 2, maxHp: 3, sway: 1.2, dead: false },
    { kind: 'berry', x: cx + 40, y: cy - 84, hp: 2, maxHp: 2, sway: 0.4, dead: false },
    { kind: 'rock', x: cx - 150, y: cy + 66, hp: 4, maxHp: 4, sway: 0, dead: false },
    { kind: 'tree', x: cx + 190, y: cy - 96, hp: 3, maxHp: 3, sway: 2.6, dead: false },
  );
  if (withWolves) {
    game.wolves.push(createWolf(cx + 205, cy + 58, game.day));
    game.wolves.push(createWolf(cx - 215, cy + 96, game.day));
    game.wolves[0].hp = Math.round(game.wolves[0].maxHp * 0.6);
  }
}

export function applyShotScene(game, shot) {
  const p = game.player;
  game.state = 'playing';
  p.health = 86; p.hunger = 68; p.warmth = 92;
  if (shot === 'day') {
    game.cycle = 0.22; // late morning
    p.inv = { wood: 7, stone: 4, berry: 5 };
    stageCamp(game, false);
    p.dir = 'left'; p.swingT = 0.18; p.moving = true; p.walkPhase = 2.2;
    game.message = 'Chopping a tree — +WOOD for tonight\'s campfire'; game.messageT = 9;
  } else if (shot === 'build') {
    game.cycle = 0.40; // golden afternoon
    p.inv = { wood: 14, stone: 11, berry: 8 }; p.hasAxe = true; p.hasSpear = true;
    stageCamp(game, false);
    game.craftOpen = false;
    game.message = 'Camp built: campfire · tent · walls · spike trap'; game.messageT = 9;
  } else if (shot === 'night') {
    game.cycle = 0.72; game.day = 3; game.nightsSurvived = 2;
    p.inv = { wood: 9, stone: 6, berry: 7 }; p.hasAxe = true; p.hasSpear = true;
    p.health = 74; p.hunger = 55; p.warmth = 88;
    stageCamp(game, true);
    p.dir = 'right'; p.swingT = 0.16;
    game.message = 'NIGHT 3 — wolves prowl beyond the firelight!'; game.messageT = 9;
  } else if (shot === 'dawn') {
    game.cycle = 0.985; game.day = 4; game.nightsSurvived = 3;
    p.inv = { wood: 11, stone: 8, berry: 6 }; p.hasAxe = true;
    stageCamp(game, false);
    game.message = 'DAWN — you survived Night 3!  ★ Score: 3 nights'; game.messageT = 9;
  }
}
