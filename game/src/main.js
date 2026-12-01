// Emberwild — game entry point: state, day/night cycle, spawning, camera, main loop.
import { TILE, WORLD_W, WORLD_H, DAY_SECONDS, RECIPES } from './config.js';
import { makeRng } from './random.js';
import { generateWorld } from './world.js';
import { createPlayer, updatePlayer, gatherOnce, eatBerry, updateSurvival } from './player.js';
import { Input } from './input.js';
import { Particles } from './particles.js';
import { GameAudio } from './audio.js';
import { craft, placeBuilding, nearestFireDistance, insideTent } from './buildings.js';
import { createWolf, wolvesForNight, updateWolves, swingHitsWolves } from './creatures.js';
import { drawWorld, drawNightLighting, drawStartScreen, drawDeathScreen } from './render.js';
import { drawHud, drawCraftPanel } from './hud.js';
import { parseShotParams, applyShotScene } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const { seed, shot } = parseShotParams();
const rng = makeRng(seed * 1000 + 17);

const game = {
  world: generateWorld(makeRng(seed)),
  player: createPlayer(WORLD_W * TILE / 2, WORLD_H * TILE / 2),
  buildings: [], wolves: [],
  state: 'start', // start | playing | dead
  cycle: 0.24, day: 1, nightsSurvived: 0, wolvesSlain: 0,
  time: 0, message: '', messageT: 0,
  craftOpen: false, pendingBuild: { kind: null },
  wasNight: false, spawnedTonight: 0, spawnT: 0,
  get isNight() { return this.cycle >= 0.55 && this.cycle < 0.97; },
  get phaseLabel() {
    if (this.cycle < 0.45) return 'DAY — gather & build';
    if (this.cycle < 0.55) return 'DUSK — light the fire!';
    if (this.cycle < 0.97) return 'NIGHT — wolves hunt';
    return 'DAWN — you made it';
  },
};
const fx = new Particles(rng);
const audio = new GameAudio();
const input = new Input(canvas);
const cam = { x: 0, y: 0 };
let W = 1280, H = 800;

function resize() {
  W = canvas.width = innerWidth; H = canvas.height = innerHeight;
}
addEventListener('resize', resize); resize();

function say(msg, t = 3.2) { game.message = msg; game.messageT = t; status.textContent = msg; }

function darknessAmount() {
  const c = game.cycle;
  if (c < 0.45) return 0;
  if (c < 0.55) return (c - 0.45) / 0.10 * 0.82;
  if (c < 0.92) return 0.82;
  if (c < 0.97) return 0.82 - (c - 0.92) / 0.05 * 0.35;
  return Math.max(0, 0.47 - (c - 0.97) / 0.03 * 0.47);
}

function spawnWolfAtEdge() {
  const p = game.player, a = rng() * 6.28, d = 430 + rng() * 160;
  const x = Math.max(30, Math.min(WORLD_W * TILE - 30, p.x + Math.cos(a) * d));
  const y = Math.max(30, Math.min(WORLD_H * TILE - 30, p.y + Math.sin(a) * d));
  game.wolves.push(createWolf(x, y, game.day));
}

function startGame() {
  game.state = 'playing'; audio.ensure(); audio.chord();
  say('Day 1: gather wood, stone and berries before dark!', 4.5);
}

function resetGame() {
  const fresh = generateWorld(makeRng(seed + game.day * 31 + Math.floor(game.time)));
  game.world = fresh;
  game.player = createPlayer(WORLD_W * TILE / 2, WORLD_H * TILE / 2);
  game.buildings = []; game.wolves = [];
  game.cycle = 0.24; game.day = 1; game.nightsSurvived = 0; game.wolvesSlain = 0;
  game.wasNight = false; game.spawnedTonight = 0; game.craftOpen = false; game.pendingBuild.kind = null;
  startGame();
}

function pendingBuildPos() {
  const p = game.player;
  const dx = p.dir === 'right' ? 52 : p.dir === 'left' ? -52 : 0;
  const dy = p.dir === 'down' ? 52 : p.dir === 'up' ? -52 : 0;
  return { x: p.x + dx, y: p.y + dy };
}

function handleActions() {
  const p = game.player;
  if (game.state === 'start') {
    if (input.wasPressed('Enter') || input.wasPressed('Mouse')) startGame();
    return;
  }
  if (game.state === 'dead') {
    if (input.wasPressed('Enter')) resetGame();
    return;
  }
  if (input.wasPressed('KeyM')) { audio.muted = !audio.muted; say(audio.muted ? 'Sound muted' : 'Sound on'); }
  if (input.wasPressed('KeyC')) { game.craftOpen = !game.craftOpen; audio.ensure(); }
  if (game.craftOpen) {
    for (let i = 0; i < RECIPES.length; i++) {
      if (input.wasPressed('Digit' + (i + 1))) {
        const r = craft(p, RECIPES[i], game.pendingBuild);
        say(r.msg, 3.6); audio.blip(r.ok ? 520 : 160);
        if (r.ok) game.craftOpen = false;
      }
    }
    return;
  }
  if (input.wasPressed('KeyE')) { const m = gatherOnce(p, game.world, fx, audio); if (m) say(m); }
  if (input.wasPressed('KeyF')) { say(eatBerry(p)); audio.blip(600, 0.06, 'triangle'); }
  if (input.wasPressed('Space')) {
    if (p.swingCooldown <= 0) {
      p.swingT = 0.28; p.swingCooldown = 0.38; audio.ensure();
      const before = game.wolves.length;
      if (!swingHitsWolves(p, game.wolves, fx, audio)) audio.blip(240, 0.05, 'square', 0.03);
      game.wolvesSlain += before - game.wolves.filter((w) => !w.dead).length;
      game.wolves = game.wolves.filter((w) => !w.dead);
    }
  }
  if (game.pendingBuild.kind) {
    if (input.wasPressed('KeyB') || input.wasPressed('Enter')) {
      const pos = pendingBuildPos();
      placeBuilding(game.buildings, game.pendingBuild.kind, pos.x, pos.y);
      say(`${game.pendingBuild.kind} built!`); audio.chord();
      game.pendingBuild.kind = null;
    }
    if (input.wasPressed('Escape')) { game.pendingBuild.kind = null; say('Placement cancelled (materials spent)'); }
  }
}

function update(dt) {
  game.time += dt;
  fx.update(dt);
  game.messageT = Math.max(0, game.messageT - dt);
  if (game.state !== 'playing') return;
  const prevCycle = game.cycle;
  game.cycle += dt / DAY_SECONDS;
  if (game.cycle >= 1) { game.cycle -= 1; game.day += 1; }
  // Nightfall / dawn transitions
  if (game.isNight && !game.wasNight) {
    game.spawnedTonight = 0; game.spawnT = 0;
    say(`Night ${game.day} falls — ${wolvesForNight(game.day)} wolves are coming!`, 4.5); audio.growl();
  }
  if (!game.isNight && game.wasNight) {
    game.nightsSurvived += 1; game.wolves = [];
    say(`Dawn of Day ${game.day + (prevCycle > game.cycle ? 0 : 0)} — Night survived! ★ ${game.nightsSurvived}`, 4.5); audio.chord();
  }
  game.wasNight = game.isNight;
  // Spawning through the night
  if (game.isNight && game.spawnedTonight < wolvesForNight(game.day)) {
    game.spawnT -= dt;
    if (game.spawnT <= 0) { spawnWolfAtEdge(); game.spawnedTonight += 1; game.spawnT = 2.4; }
  }
  if (!game.craftOpen) updatePlayer(game.player, dt, input, game.world, fx);
  const p = game.player;
  const fireD = nearestFireDistance(game.buildings, p.x, p.y);
  updateSurvival(p, dt, game.isNight, fireD < 150, insideTent(game.buildings, p.x, p.y));
  const before = game.wolves.length;
  game.wolves = updateWolves(game.wolves, dt, p, game.buildings, fx, audio);
  game.wolvesSlain += before - game.wolves.length;
  game.buildings = game.buildings.filter((b) => !b.dead);
  // Ambience particles
  for (const b of game.buildings) if (b.kind === 'campfire' && rng() < 0.5) fx.ember(b.x, b.y);
  if (game.isNight && rng() < 0.06) fx.firefly(p.x + (rng() - 0.5) * 700, p.y + (rng() - 0.5) * 500);
  if (!game.isNight && rng() < 0.05) fx.leaf(p.x + (rng() - 0.5) * 800, p.y - 200);
  if (p.health <= 0) { game.state = 'dead'; audio.growl(); }
  // Smooth camera
  cam.x += ((p.x - W / 2) - cam.x) * Math.min(1, dt * 6);
  cam.y += ((p.y - H / 2) - cam.y) * Math.min(1, dt * 6);
  cam.x = Math.max(0, Math.min(WORLD_W * TILE - W, cam.x));
  cam.y = Math.max(0, Math.min(WORLD_H * TILE - H, cam.y));
}

function drawSkyTint() {
  const c = game.cycle;
  if (c >= 0.40 && c < 0.55) { ctx.fillStyle = `rgba(255,140,50,${(c - 0.40) / 0.15 * 0.20})`; ctx.fillRect(0, 0, W, H); }
  if (c >= 0.95) { ctx.fillStyle = 'rgba(255,170,90,.16)'; ctx.fillRect(0, 0, W, H); }
}

function render() {
  ctx.fillStyle = '#20301f'; ctx.fillRect(0, 0, W, H);
  if (game.state === 'start' && !shot) { drawStartScreen(ctx, W, H, game.time); return; }
  drawWorld(ctx, game, cam, W, H);
  fx.draw(ctx, cam);
  drawSkyTint();
  drawNightLighting(ctx, game, cam, W, H, darknessAmount());
  drawHud(ctx, W, H, game);
  if (game.craftOpen) drawCraftPanel(ctx, W, H, game);
  if (game.state === 'dead') drawDeathScreen(ctx, W, H, game);
  if (game.state === 'start' && shot) { /* shot scenes skip the start screen */ }
}

// Screenshot scenes: stage the tableau, snap the camera, render a few frames, flag ready.
if (shot) {
  applyShotScene(game, shot);
  cam.x = Math.max(0, Math.min(WORLD_W * TILE - W, game.player.x - W / 2));
  cam.y = Math.max(0, Math.min(WORLD_H * TILE - H, game.player.y - H / 2));
  game.messageT = 9;
}

let last = performance.now(), frames = 0;
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  handleActions();
  update(dt);
  if (shot === 'day' || shot === 'night') game.player.swingT = Math.max(game.player.swingT, 0.17); // hold the swing pose for the tableau
  render();
  input.endFrame();
  frames++;
  if (shot && frames > 12 && !window.__shotReady) window.__shotReady = true;
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
