// HUD, buttons, banners and the tension meter — big readable type, water stays clear.
export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
export function panel(ctx, x, y, w, h, fill = 'rgba(10,24,38,.86)') {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 5;
  roundRect(ctx, x, y, w, h, 16); ctx.fillStyle = fill; ctx.fill();
  ctx.restore();
  roundRect(ctx, x, y, w, h, 16);
  ctx.strokeStyle = 'rgba(140,210,240,.45)'; ctx.lineWidth = 2; ctx.stroke();
}
export function text(ctx, str, x, y, size = 20, color = '#fff', align = 'left', weight = 700) {
  ctx.fillStyle = color; ctx.font = `${weight} ${size}px "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillText(str, x, y);
}
export function button(ctx, buttons, id, x, y, w, h, label, opts = {}) {
  const { fill = '#1e7a9e', color = '#fff', size = 20, disabled = false } = opts;
  roundRect(ctx, x, y, w, h, 12);
  ctx.fillStyle = disabled ? 'rgba(70,85,98,.85)' : fill; ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 1.6; ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 1, size, disabled ? '#aebac2' : color, 'center', 800);
  if (!disabled) buttons.push({ id, x, y, w, h });
}
export function drawHud(ctx, W, hud) {
  panel(ctx, 14, 12, W - 28, 62, 'rgba(8,22,36,.78)');
  text(ctx, '🎣 TIDEWRIGHT', 30, 44, 25, '#ffd76a', 'left', 900);
  const items = [
    [`🪙 ${hud.coins}`, '#ffd76a'], [`🐟 ${hud.catches} fish`, '#bfe8ff'],
    [`💰 ${hud.dayValue} today`, '#aef0c0'],
    [`${hud.weatherIcon} ${hud.weather}`, '#cfe8ff'], [`🕐 ${hud.clock}`, '#ffe0b0'],
  ];
  let x = 252;
  for (const [label, color] of items) {
    text(ctx, label, x, 44, 20, color, 'left', 800);
    x += ctx.measureText(label).width + 24;
  }
  if (hud.goal) text(ctx, hud.goal, W - 30, 44, 20, '#ffd76a', 'right', 900);
}
export function drawTensionMeter(ctx, x, y, w, tension, zone, strain) {
  panel(ctx, x - 14, y - 48, w + 28, 104, 'rgba(8,22,36,.82)');
  text(ctx, 'LINE TENSION — keep it in the green!', x + w / 2, y - 28, 20, '#fff', 'center', 900);
  roundRect(ctx, x, y, w, 26, 13); ctx.fillStyle = '#31424f'; ctx.fill();
  // slack / green / danger segments
  ctx.save(); roundRect(ctx, x, y, w, 26, 13); ctx.clip();
  ctx.fillStyle = '#5a7d9e'; ctx.fillRect(x, y, w * zone.low, 26);
  ctx.fillStyle = '#3ecf6a'; ctx.fillRect(x + w * zone.low, y, w * (zone.high - zone.low), 26);
  ctx.fillStyle = '#e8a83d'; ctx.fillRect(x + w * zone.high, y, w * (.92 - zone.high), 26);
  ctx.fillStyle = '#e83d3d'; ctx.fillRect(x + w * .92, y, w * .08, 26);
  ctx.restore();
  const nx = x + Math.min(1, tension) * w;
  ctx.fillStyle = '#fff'; ctx.beginPath();
  ctx.moveTo(nx, y - 8); ctx.lineTo(nx - 9, y - 22); ctx.lineTo(nx + 9, y - 22); ctx.closePath(); ctx.fill();
  ctx.fillRect(nx - 2.5, y - 4, 5, 34);
  const label = tension > .92 ? '⚠ LINE ABOUT TO SNAP — RELEASE!' :
    tension < .1 ? '⚠ SLACK — REEL! IT WILL ESCAPE' :
    tension >= zone.low && tension <= zone.high ? '✓ PERFECT TENSION' : 'Ease it into the green…';
  text(ctx, label, x + w / 2, y + 44, 19,
    tension > .92 || tension < .1 ? '#ff9a8a' : '#aef0c0', 'center', 900);
  if (strain > 0) { ctx.fillStyle = 'rgba(232,61,61,.85)'; ctx.fillRect(x, y + 30, w * Math.min(1, strain / .85), 5); }
}
function fitSize(ctx, str, maxWidth, startSize, weight = 900) {
  let size = startSize;
  ctx.font = `${weight} ${size}px "Segoe UI", system-ui, sans-serif`;
  while (ctx.measureText(str).width > maxWidth && size > 15) {
    size -= 2;
    ctx.font = `${weight} ${size}px "Segoe UI", system-ui, sans-serif`;
  }
  return size;
}
export function banner(ctx, W, title, sub, color = '#ffd76a') {
  panel(ctx, W / 2 - 390, 92, 780, sub ? 104 : 72, 'rgba(8,22,36,.86)');
  text(ctx, title, W / 2, 128, fitSize(ctx, title, 740, 40), color, 'center', 900);
  if (sub) text(ctx, sub, W / 2, 168, fitSize(ctx, sub, 740, 22, 700), '#e8f4fa', 'center', 700);
}
