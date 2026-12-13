// Logbook + shop rendering: collection grid with real fish art, gear tiers with prices.
import { SPECIES, RARITY_COLORS, RARITY_NAMES } from './species-catalog.js';
import { GEAR, GEAR_KINDS } from './gear-shop.js';
import { drawFish } from './fish-art.js';
import { panel, text, button, roundRect } from './hud-and-panels.js';

export function drawLogbook(ctx, buttons, save, x, y, w, h, compact = false) {
  panel(ctx, x, y, w, h);
  const caught = Object.keys(save.log).length;
  text(ctx, `📖 LOGBOOK  ${caught} / 36 species`, x + 22, y + 32, 25, '#ffd76a', 'left', 900);
  const cols = compact ? 6 : 9, rows = Math.ceil(36 / cols);
  const cw = (w - 36) / cols, ch = (h - 76) / rows;
  SPECIES.forEach((sp, i) => {
    const cx = x + 18 + (i % cols) * cw, cy = y + 58 + Math.floor(i / cols) * ch;
    const entry = save.log[sp.id];
    roundRect(ctx, cx + 3, cy + 3, cw - 6, ch - 6, 10);
    ctx.fillStyle = entry ? 'rgba(30,70,95,.9)' : 'rgba(24,36,48,.75)'; ctx.fill();
    ctx.strokeStyle = RARITY_COLORS[sp.rarity]; ctx.lineWidth = entry ? 2 : 1; ctx.stroke();
    if (compact) {
      if (entry) {
        drawFish(ctx, sp, cx + cw / 2, cy + ch * .36, Math.min(cw * .55, 62), 1, 0, 1);
        text(ctx, `${sp.name} ×${entry.count}`, cx + cw / 2, cy + ch * .8, 13, '#fff', 'center', 800);
      } else {
        drawFish(ctx, sp, cx + cw / 2, cy + ch * .36, Math.min(cw * .55, 62), 1, 0, .16);
        text(ctx, `??? ${RARITY_NAMES[sp.rarity]}`, cx + cw / 2, cy + ch * .8, 12.5, RARITY_COLORS[sp.rarity], 'center', 800);
      }
    } else if (entry) {
      drawFish(ctx, sp, cx + cw / 2, cy + ch * .38, Math.min(cw * .78, 86), 1, 0, 1);
      text(ctx, sp.name, cx + cw / 2, cy + ch * .74, 13.5, '#fff', 'center', 800);
      text(ctx, `×${entry.count} · best ${entry.bestKg.toFixed(1)}kg`, cx + cw / 2, cy + ch * .9, 12, '#bfe8ff', 'center', 700);
    } else {
      drawFish(ctx, sp, cx + cw / 2, cy + ch * .38, Math.min(cw * .78, 86), 1, 0, .16);
      text(ctx, '???', cx + cw / 2, cy + ch * .74, 15, '#7d8f9c', 'center', 900);
      text(ctx, RARITY_NAMES[sp.rarity], cx + cw / 2, cy + ch * .9, 11.5, RARITY_COLORS[sp.rarity], 'center', 700);
    }
  });
}
export function drawShop(ctx, buttons, save, x, y, w, h) {
  panel(ctx, x, y, w, h);
  text(ctx, '🛒 TACKLE SHOP', x + 22, y + 32, 25, '#ffd76a', 'left', 900);
  text(ctx, `🪙 ${save.coins}`, x + w - 22, y + 32, 25, '#ffd76a', 'right', 900);
  const rowH = (h - 72) / 4;
  GEAR_KINDS.forEach((kind, r) => {
    const ry = y + 58 + r * rowH, owned = save.gear[kind];
    text(ctx, kind.toUpperCase(), x + 22, ry + rowH / 2, 19, '#8ad8f0', 'left', 900);
    GEAR[kind].forEach((tier, i) => {
      const cw = (w - 150) / 4, cx = x + 128 + i * cw;
      const isOwned = i <= owned, isNext = i === owned + 1;
      roundRect(ctx, cx + 4, ry + 6, cw - 8, rowH - 12, 10);
      ctx.fillStyle = i === owned ? 'rgba(30,110,80,.92)' : isNext ? 'rgba(120,85,25,.92)' : 'rgba(24,36,48,.8)';
      ctx.fill();
      ctx.strokeStyle = i === owned ? '#3ecf6a' : isNext ? '#ffd76a' : 'rgba(140,170,195,.4)';
      ctx.lineWidth = 2; ctx.stroke();
      text(ctx, tier.name, cx + cw / 2, ry + rowH * .32, 16.5, '#fff', 'center', 900);
      text(ctx, tier.desc, cx + cw / 2, ry + rowH * .56, 13.5, '#cfe8ff', 'center', 700);
      const label = i === owned ? '✓ EQUIPPED' : isOwned ? 'owned' :
        isNext ? `BUY 🪙${tier.price}` : `🪙${tier.price}`;
      text(ctx, label, cx + cw / 2, ry + rowH * .8, 15,
        i === owned ? '#aef0c0' : isNext ? '#ffd76a' : '#8fa5b2', 'center', 900);
      if (isNext) buttons.push({ id: `buy:${kind}`, x: cx + 4, y: ry + 6, w: cw - 8, h: rowH - 12 });
    });
  });
}
