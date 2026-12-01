// Chunky readable HUD: stat bars, day/clock banner, inventory bar, crafting panel, messages.
import { RECIPES, costText, canAfford } from './buildings.js';

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

function statBar(ctx, x, y, label, value, color, glyph) {
  ctx.fillStyle = 'rgba(6,12,8,.85)'; roundRect(ctx, x, y, 228, 34, 9); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.lineWidth = 2; roundRect(ctx, x, y, 228, 34, 9); ctx.stroke();
  ctx.fillStyle = '#16211a'; roundRect(ctx, x + 40, y + 9, 178, 16, 7); ctx.fill();
  ctx.fillStyle = color; if (value > 1) { roundRect(ctx, x + 40, y + 9, 178 * Math.max(0, Math.min(100, value)) / 100, 16, 7); ctx.fill(); }
  ctx.font = 'bold 18px system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.fillStyle = '#fff';
  ctx.fillText(glyph, x + 10, y + 25);
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillText(`${label}  ${Math.ceil(value)}`, x + 66, y + 22);
}

export function drawHud(ctx, W, H, game) {
  const p = game.player;
  // Top-left stat stack
  statBar(ctx, 16, 14, 'HEALTH', p.health, '#e5484d', '♥');
  statBar(ctx, 16, 54, 'HUNGER', p.hunger, '#f5a524', '🍖');
  statBar(ctx, 16, 94, 'WARMTH', p.warmth, '#38bdf8', '❄');
  // Top-center day banner
  ctx.fillStyle = 'rgba(6,12,8,.85)'; roundRect(ctx, W / 2 - 150, 14, 300, 46, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.lineWidth = 2; roundRect(ctx, W / 2 - 150, 14, 300, 46, 12); ctx.stroke();
  ctx.fillStyle = '#ffd76a'; ctx.font = 'bold 24px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(`${game.isNight ? '🌙' : '☀'}  DAY ${game.day}  ·  ${game.phaseLabel}`, W / 2, 46);
  // Top-right: wolves + score
  ctx.fillStyle = 'rgba(6,12,8,.85)'; roundRect(ctx, W - 246, 14, 230, 46, 12); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.fillText(`🐺 Wolves: ${game.wolves.length}   ★ ${game.nightsSurvived}`, W - 131, 44);
  // Inventory bar (bottom centre)
  const items = [
    ['🪵', 'WOOD', p.inv.wood, '#c98d4b'], ['🪨', 'STONE', p.inv.stone, '#c7ced6'],
    ['🫐', 'BERRIES', p.inv.berry, '#ff8fa3'],
    ['🪓', p.hasAxe ? 'AXE ✓' : 'no axe', p.hasAxe ? 1 : 0, '#ffd76a'],
    ['🔱', p.hasSpear ? 'SPEAR ✓' : 'no spear', p.hasSpear ? 1 : 0, '#ffd76a'],
  ];
  const bw = 118, total = items.length * bw + (items.length - 1) * 8, x0 = (W - total) / 2;
  items.forEach(([glyph, label, count], i) => {
    const x = x0 + i * (bw + 8);
    ctx.fillStyle = 'rgba(6,12,8,.88)'; roundRect(ctx, x, H - 66, bw, 52, 10); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.28)'; ctx.lineWidth = 2; roundRect(ctx, x, H - 66, bw, 52, 10); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = '22px system-ui, sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(glyph, x + 8, H - 30);
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText(`${label}`, x + 38, H - 40);
    ctx.font = 'bold 20px system-ui, sans-serif'; ctx.fillStyle = '#ffd76a';
    if (typeof count === 'number' && count > 1 || label === 'WOOD' || label === 'STONE' || label === 'BERRIES') ctx.fillText(`${count}`, x + 38, H - 18);
  });
  // Controls hint + message
  ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(255,255,255,.92)'; ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillText('WASD move · E gather · F eat berries · SPACE swing · C craft · B place building · M mute', W / 2, H - 82);
  if (game.messageT > 0) {
    ctx.globalAlpha = Math.min(1, game.messageT);
    ctx.font = 'bold 21px system-ui, sans-serif';
    ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(0,0,0,.7)';
    ctx.strokeText(game.message, W / 2, 92); ctx.fillStyle = '#ffe9a8'; ctx.fillText(game.message, W / 2, 92);
    ctx.globalAlpha = 1;
  }
  if (game.pendingBuild.kind) {
    ctx.font = 'bold 20px system-ui, sans-serif'; ctx.fillStyle = '#9ae6ff';
    ctx.fillText(`PLACING: ${game.pendingBuild.kind.toUpperCase()} — press B to build here`, W / 2, 122);
  }
}

export function drawCraftPanel(ctx, W, H, game) {
  const pw = 520, ph = 64 + RECIPES.length * 52, x = (W - pw) / 2, y = (H - ph) / 2;
  ctx.fillStyle = 'rgba(8,14,10,.96)'; roundRect(ctx, x, y, pw, ph, 16); ctx.fill();
  ctx.strokeStyle = '#ffd76a'; ctx.lineWidth = 3; roundRect(ctx, x, y, pw, ph, 16); ctx.stroke();
  ctx.fillStyle = '#ffd76a'; ctx.font = 'bold 28px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('🔨  CRAFTING  (keys 1–6, C to close)', W / 2, y + 40);
  RECIPES.forEach((r, i) => {
    const ry = y + 58 + i * 52, afford = canAfford(game.player, r);
    ctx.fillStyle = afford ? 'rgba(70,130,70,.35)' : 'rgba(90,90,90,.22)'; roundRect(ctx, x + 16, ry, pw - 32, 44, 9); ctx.fill();
    ctx.textAlign = 'left'; ctx.fillStyle = '#fff'; ctx.font = 'bold 19px system-ui, sans-serif';
    ctx.fillText(`${i + 1}. ${r.name}`, x + 28, ry + 28);
    ctx.textAlign = 'right'; ctx.fillStyle = afford ? '#a7f3a0' : '#ff9a9a'; ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.fillText(costText(r), x + pw - 28, ry + 19);
    ctx.fillStyle = '#cfd8dc'; ctx.font = '14px system-ui, sans-serif';
    ctx.fillText(r.desc, x + pw - 28, ry + 38);
  });
}
