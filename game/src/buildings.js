// Crafting and placed buildings: campfire, wall, spike trap, tent.
import { RECIPES } from './config.js';

export function canAfford(player, recipe) {
  return Object.entries(recipe.cost).every(([k, v]) => (player.inv[k] || 0) >= v);
}
export function costText(recipe) {
  return Object.entries(recipe.cost).map(([k, v]) => `${v} ${k}`).join(' + ');
}
// Craft an item: tools stay in the inventory as flags; buildings queue for placement.
export function craft(player, recipe, pendingBuild) {
  if (!canAfford(player, recipe)) return { ok: false, msg: `Need ${costText(recipe)}` };
  if (recipe.id === 'axe' && player.hasAxe) return { ok: false, msg: 'You already carry a Stone Axe' };
  if (recipe.id === 'spear' && player.hasSpear) return { ok: false, msg: 'You already carry a Stone Spear' };
  for (const [k, v] of Object.entries(recipe.cost)) player.inv[k] -= v;
  if (recipe.id === 'axe') { player.hasAxe = true; return { ok: true, msg: 'Crafted Stone Axe — gathering is 2x faster' }; }
  if (recipe.id === 'spear') { player.hasSpear = true; return { ok: true, msg: 'Crafted Stone Spear — swings hit much harder' }; }
  pendingBuild.kind = recipe.id;
  return { ok: true, msg: `Placing ${recipe.name}: move, then press B / Enter to set it down, Esc to cancel` };
}
export function placeBuilding(buildings, kind, x, y) {
  const hp = kind === 'wall' ? 70 : kind === 'tent' ? 120 : 9999;
  buildings.push({ kind, x, y, hp, maxHp: hp, dead: false, flicker: Math.random() * 6.28 });
}
export function nearestFireDistance(buildings, x, y) {
  let best = Infinity;
  for (const b of buildings) if (b.kind === 'campfire' && !b.dead) best = Math.min(best, Math.hypot(b.x - x, b.y - y));
  return best;
}
export function insideTent(buildings, x, y) {
  return buildings.some((b) => b.kind === 'tent' && !b.dead && Math.hypot(b.x - x, b.y - y) < 62);
}
export { RECIPES };
