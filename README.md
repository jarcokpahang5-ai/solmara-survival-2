# solmara-survival-2
[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/jarcokpahang5-ai/solmara-survival-2/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/jarcokpahang5-ai/solmara-survival-2/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

# Emberwild — a 2D survival game

**Gather by day. Build before dusk. The wolves own the dark.**

You are a lone survivor in an orange jacket, dropped into a procedurally seeded
64×64-tile wild of meadows, forest, a lake and a rocky scar. Your health,
hunger and warmth are always draining toward zero — and every night a bigger,
stronger pack of wolves comes out of the dark to hunt you. Chop, mine, forage,
craft and build a lit camp that keeps you alive, and see how many nights you
can survive. Your score is the nights you outlast.

## Features

- **A living tile world** — grass and deep-grass meadows, a sandy lake shore
  you cannot swim, and a rock field, generated deterministically from a seed.
- **Full day/night cycle** — a 150-second cycle with day, dusk, night and dawn
  phases, a day counter, sky tints, and real darkness at night pierced only by
  campfire light (radial light holes with a warm glow) and a small pool of
  light around the survivor.
- **Survival stats with a chunky HUD** — HEALTH, HUNGER and WARMTH bars,
  readable at a glance. Hunger drains constantly and starvation wounds you;
  cold night air drains warmth unless you stand by a fire or inside a tent;
  firelight and shelter slowly heal you.
- **Gathering that depletes** — chop trees for wood, mine rocks for stone,
  pick berry bushes and forage grass tufts for food. Every node has hit
  points, shows a depletion bar, shakes loose particles, and is gone when
  spent. Floating "+3 WOOD" labels confirm every haul.
- **Inventory & crafting** — a five-slot inventory bar (wood, stone, berries,
  axe, spear) and a crafting menu with six recipes: Stone Axe (gather 2×
  faster), Stone Spear (much harder swings), Campfire, Wood Wall, Spike Trap
  and Tent.
- **Building** — crafted structures are placed on the world where you stand:
  a lit campfire heals nearby and pushes wolves back out of its light, walls
  block and absorb wolf bites, spike traps deal heavy damage to anything that
  steps on them, and a tent is warm shelter.
- **Escalating night threats** — wolves spawn through the night, chase and
  bite, chew through your walls, fear your firelight, and drop food when
  slain. Each new night brings more of them, faster and stronger.
- **Progression & death** — survive dawn to bank the night; a death screen
  reports the nights survived, the day reached and the wolves slain, with a
  one-key restart into a fresh world.
- **Polish** — walking animation with directional facing and a cap brim,
  tool-swing arcs, fire embers, night fireflies, falling leaves, a smooth
  following camera, floating pickup text, and tiny mutable WebAudio bleeps
  (chop, craft, growl, dawn chord) with no audio files.

## Controls

| Key | Action |
| --- | --- |
| WASD / Arrow keys | Move |
| E | Gather (chop tree, mine rock, pick berries) |
| F | Eat a berry (+hunger, +health) |
| SPACE | Swing axe / spear at wolves |
| C | Open / close the crafting menu, then 1–6 to craft |
| B / Enter | Place a crafted building where you face |
| Esc | Cancel building placement |
| M | Mute / unmute sound |
| Enter / Click | Start, and restart after death |

## Screenshot scenes

The game ships with deterministic tableaux for screenshots. Add
`?seed=<n>&shot=day|build|night|dawn` to the URL and the game stages a fixed,
rich scene — stocked inventory, a built camp, a staged threat at night — then
sets `window.__shotReady = true` once it has rendered. `shots.json` lists the
four scenes and `node take-shots.mjs` regenerates `screenshots/` with headless
Chromium, failing loudly on any console error.

- `day` — late morning: the survivor mid-swing, chopping a tree beside camp.
- `build` — golden afternoon: campfire, tent, two walls and a spike trap,
  full inventory, axe and spear crafted.
- `night` — Night 3: darkness, firelight, and wolves prowling at its edge.
- `dawn` — first light after surviving Night 3, score on the banner.

## Source layout

One file per clear job under `game/src/`: `config.js` (tuning & recipes),
`random.js` (seeded RNG), `world.js` (terrain & resource nodes), `player.js`
(movement, stats, gathering), `buildings.js` (crafting & placement),
`creatures.js` (wolf AI), `particles.js`, `audio.js`, `render.js` (world,
lighting, screens), `hud.js` (stat bars, inventory, crafting panel),
`input.js`, `shots.js` (deterministic scenes) and `main.js` (state, day/night
cycle, spawning, camera, loop). Pure vanilla JS ES modules — no packages, no
network, no external assets.

## Run it

```sh
node serve.ts
```

then open http://localhost:8080 in a desktop browser.
