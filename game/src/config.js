// Central tuning for Emberwild: world size, day length, survival rates.
export const TILE = 48;
export const WORLD_W = 64;
export const WORLD_H = 64;
export const DAY_SECONDS = 150; // one full day+night cycle
export const VIEW_W = 1280;
export const VIEW_H = 800;

export const RECIPES = [
  { id: 'axe',      name: 'Stone Axe',  icon: 'axe',   cost: { wood: 3, stone: 2 }, desc: 'Gather 2x faster' },
  { id: 'campfire', name: 'Campfire',   icon: 'fire',  cost: { wood: 5, stone: 3 }, desc: 'Light, warmth, healing' },
  { id: 'wall',     name: 'Wood Wall',  icon: 'wall',  cost: { wood: 4 },           desc: 'Blocks wolves' },
  { id: 'trap',     name: 'Spike Trap', icon: 'trap',  cost: { wood: 3, stone: 3 }, desc: 'Hurts wolves: 34 dmg' },
  { id: 'tent',     name: 'Tent',       icon: 'tent',  cost: { wood: 8, berry: 2 }, desc: 'Shelter: rest + warmth' },
  { id: 'spear',    name: 'Stone Spear',icon: 'spear', cost: { wood: 2, stone: 4 }, desc: 'Stronger swings' },
];
