// Sky, sun/moon, hills, trees, water and weather mood for every spot and hour.
const SKY = {
  dawn:  ['#3a4a7d', '#e88a6a', '#f7c88a'],
  day:   ['#5ab0e8', '#9ad4f2', '#e8f6fd'],
  dusk:  ['#2e3560', '#c85a7a', '#f7a85a'],
  night: ['#0d1428', '#1c2a4a', '#2e4468'],
};
const WATER = {
  dawn:  ['#3d7a9e', '#1e4a63'], day: ['#2e9ec4', '#14607d'],
  dusk:  ['#4a5d8a', '#22365a'], night: ['#16324e', '#0a1e30'],
};
export const HORIZON = 330;
export function drawScene(ctx, W, H, spot, timeId, weatherId, t, seedPhase = 0) {
  const sky = ctx.createLinearGradient(0, 0, 0, HORIZON);
  SKY[timeId].forEach((c, i) => sky.addColorStop(i / 2, c));
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, HORIZON + 2);
  // stars at night / dusk
  if (timeId === 'night' || timeId === 'dusk') {
    ctx.fillStyle = 'rgba(255,255,255,.85)';
    for (let i = 0; i < 90; i++) {
      const x = (i * 137 + seedPhase * 61) % W, y = (i * 89) % 240;
      ctx.globalAlpha = .35 + ((i * 7) % 10) / 16; ctx.fillRect(x, y, 2, 2);
    }
    ctx.globalAlpha = 1;
  }
  // sun or moon with glow
  const orbX = timeId === 'dawn' ? W * .78 : timeId === 'dusk' ? W * .72 : W * .82;
  const orbY = timeId === 'day' ? 92 : timeId === 'night' ? 84 : 262;
  const glow = ctx.createRadialGradient(orbX, orbY, 4, orbX, orbY, 190);
  const glowCol = timeId === 'night' ? 'rgba(190,215,245,' : 'rgba(255,190,90,';
  glow.addColorStop(0, glowCol + '.55)'); glow.addColorStop(1, glowCol + '0)');
  ctx.fillStyle = glow; ctx.fillRect(orbX - 200, orbY - 200, 400, 400);
  ctx.fillStyle = timeId === 'night' ? '#eef4fa' : '#ffd76a';
  ctx.beginPath(); ctx.arc(orbX, orbY, timeId === 'day' ? 34 : 40, 0, 7); ctx.fill();
  if (timeId === 'night') { ctx.fillStyle = SKY.night[0]; ctx.beginPath(); ctx.arc(orbX + 18, orbY - 8, 34, 0, 7); ctx.fill(); }
  // clouds
  ctx.fillStyle = timeId === 'night' ? 'rgba(40,55,85,.8)' : 'rgba(255,255,255,.82)';
  const cloudCount = weatherId === 'clear' ? 4 : weatherId === 'storm' ? 9 : 7;
  for (let i = 0; i < cloudCount; i++) {
    const cx = ((i * 263 + t * (weatherId === 'storm' ? 26 : 7)) % (W + 260)) - 130;
    const cy = 46 + (i * 53) % 130, s = .7 + (i % 3) * .35;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 74 * s, 20 * s, 0, 0, 7);
    ctx.ellipse(cx - 44 * s, cy + 7, 48 * s, 15 * s, 0, 0, 7);
    ctx.ellipse(cx + 48 * s, cy + 6, 52 * s, 16 * s, 0, 0, 7);
    ctx.fill();
  }
  if (weatherId === 'storm' || weatherId === 'overcast') {
    ctx.fillStyle = weatherId === 'storm' ? 'rgba(24,30,48,.34)' : 'rgba(90,105,125,.22)';
    ctx.fillRect(0, 0, W, HORIZON);
  }
  // layered hills
  drawHillLayer(ctx, W, HORIZON, spot.hill, .55, 120, seedPhase);
  drawHillLayer(ctx, W, HORIZON, spot.hill, .85, 64, seedPhase + 3);
  // pine silhouettes on the far shore
  ctx.fillStyle = spot.tree;
  for (let i = 0; i < 26; i++) {
    const x = (i * 97 + seedPhase * 41) % W, h = 34 + (i * 29) % 44;
    if (x < 300) continue;
    ctx.beginPath(); ctx.moveTo(x, HORIZON - h); ctx.lineTo(x - 13, HORIZON); ctx.lineTo(x + 13, HORIZON); ctx.closePath(); ctx.fill();
    ctx.fillRect(x - 2, HORIZON - 4, 4, 8);
  }
  // water
  const wat = ctx.createLinearGradient(0, HORIZON, 0, H);
  wat.addColorStop(0, WATER[timeId][0]); wat.addColorStop(1, WATER[timeId][1]);
  ctx.fillStyle = wat; ctx.fillRect(0, HORIZON, W, H - HORIZON);
  // sun/moon glitter path
  ctx.fillStyle = timeId === 'night' ? 'rgba(190,220,250,.5)' : 'rgba(255,205,110,.55)';
  for (let i = 0; i < 46; i++) {
    const yy = HORIZON + 8 + i * 9.5;
    const spread = 14 + i * 3.4;
    const xx = orbX + Math.sin(i * 2.7 + t * 2.2) * spread * .55;
    ctx.globalAlpha = .16 + ((i * 13) % 10) / 22;
    ctx.fillRect(xx - spread / 2, yy, spread, 3);
  }
  ctx.globalAlpha = 1;
  // wave strokes
  ctx.strokeStyle = 'rgba(255,255,255,.28)'; ctx.lineWidth = 2;
  const chop = weatherId === 'storm' ? 9 : weatherId === 'rain' ? 5 : 3;
  for (let row = 0; row < 9; row++) {
    const yy = HORIZON + 26 + row * 50;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 26) {
      const y = yy + Math.sin(x * .02 + t * (1.4 + row * .12) + row * 2) * chop * (0.5 + row * .12);
      x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.globalAlpha = .1 + row * .035; ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // birds drifting home at dawn/dusk, reeds framing the foreground
  if (timeId !== 'night' && weatherId !== 'storm') {
    ctx.strokeStyle = 'rgba(30,40,60,.75)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
    for (let i = 0; i < 5; i++) {
      const bx = ((i * 211 + t * 14) % (W + 120)) - 60, by = 92 + (i * 37) % 90 + Math.sin(t * 2 + i) * 5;
      const flap = Math.sin(t * 7 + i * 1.7) * 6;
      ctx.beginPath();
      ctx.moveTo(bx - 13, by + flap); ctx.quadraticCurveTo(bx - 4, by - 5, bx, by);
      ctx.quadraticCurveTo(bx + 4, by - 5, bx + 13, by + flap); ctx.stroke();
    }
  }
  ctx.strokeStyle = spot.tree; ctx.lineWidth = 4; ctx.lineCap = 'round';
  for (let i = 0; i < 22; i++) {
    const rx = i < 11 ? 8 + i * 15 : W - 8 - (i - 11) * 15;
    const rh = 64 + (i * 29) % 58, sway = Math.sin(t * 1.6 + i) * 7;
    ctx.beginPath(); ctx.moveTo(rx, H); ctx.quadraticCurveTo(rx + sway * .4, H - rh * .6, rx + sway, H - rh); ctx.stroke();
    ctx.fillStyle = '#8a6a42'; ctx.beginPath();
    ctx.ellipse(rx + sway, H - rh - 8, 4.5, 13, sway * .02, 0, 7); ctx.fill();
  }
  if (weatherId === 'rain' || weatherId === 'storm') drawRain(ctx, W, H, t, weatherId === 'storm');
  if (weatherId === 'storm' && (t % 7) < .12) { ctx.fillStyle = 'rgba(220,230,255,.28)'; ctx.fillRect(0, 0, W, H); }
}
function drawHillLayer(ctx, W, base, color, alpha, height, phase) {
  ctx.save(); ctx.globalAlpha = alpha; ctx.fillStyle = color; ctx.beginPath();
  ctx.moveTo(0, base);
  for (let x = 0; x <= W; x += 40) {
    const y = base - height * (0.45 + 0.55 * Math.abs(Math.sin(x * .0022 + phase * 1.7)));
    ctx.lineTo(x, y);
  }
  ctx.lineTo(W, base); ctx.closePath(); ctx.fill(); ctx.restore();
}
function drawRain(ctx, W, H, t, heavy) {
  ctx.strokeStyle = 'rgba(190,220,245,.55)'; ctx.lineWidth = 1.6; ctx.beginPath();
  const n = heavy ? 170 : 95, slant = heavy ? 14 : 7;
  for (let i = 0; i < n; i++) {
    const x = (i * 173 + t * (heavy ? 520 : 340)) % (W + 80) - 40;
    const y = (i * 211 + t * (heavy ? 980 : 720)) % H;
    ctx.moveTo(x, y); ctx.lineTo(x - slant, y + 22);
  }
  ctx.stroke();
}
export function drawDockAndAngler(ctx, rodTip, bend, t) {
  // wooden dock
  ctx.fillStyle = '#6d4a2e'; ctx.fillRect(0, 512, 330, 20);
  ctx.fillStyle = '#7d5836';
  for (let x = 4; x < 330; x += 44) ctx.fillRect(x, 512, 38, 20);
  ctx.fillStyle = '#54381f';
  [26, 150, 292].forEach(x => ctx.fillRect(x, 532, 18, 130));
  ctx.fillStyle = 'rgba(255,255,255,.16)';
  [26, 150, 292].forEach(x => ctx.fillRect(x - 8, 648, 34, 5));
  // tackle box + bucket
  ctx.fillStyle = '#c94a4a'; ctx.fillRect(52, 478, 58, 34);
  ctx.fillStyle = '#a83838'; ctx.fillRect(52, 478, 58, 9);
  ctx.fillStyle = '#8a97a2'; ctx.beginPath();
  ctx.moveTo(238, 474); ctx.lineTo(282, 474); ctx.lineTo(276, 512); ctx.lineTo(244, 512); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#5ab0e8'; ctx.fillRect(242, 478, 36, 7);
  // angler (side view, seated on crate)
  const bx = 176, by = 512;
  ctx.fillStyle = '#8a6a42'; ctx.fillRect(bx - 30, by - 42, 58, 42); // crate
  ctx.strokeStyle = '#2e3a4a'; ctx.lineWidth = 15; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(bx, by - 62); ctx.lineTo(bx + 34, by - 34); ctx.lineTo(bx + 40, by - 2); ctx.stroke(); // leg
  ctx.strokeStyle = '#e8a83d'; ctx.lineWidth = 21;
  ctx.beginPath(); ctx.moveTo(bx - 4, by - 58); ctx.lineTo(bx + 6, by - 116); ctx.stroke(); // torso jacket
  ctx.fillStyle = '#f0c09a'; ctx.beginPath(); ctx.arc(bx + 10, by - 140, 17, 0, 7); ctx.fill(); // head
  ctx.fillStyle = '#2e6d5a'; ctx.beginPath(); ctx.arc(bx + 10, by - 146, 18, Math.PI, 0); ctx.fill(); // cap
  ctx.fillRect(bx + 10, by - 150, 30, 6);
  const hand = { x: bx + 52, y: by - 108 };
  ctx.strokeStyle = '#d9942e'; ctx.lineWidth = 13;
  ctx.beginPath(); ctx.moveTo(bx + 6, by - 108); ctx.lineTo(hand.x, hand.y); ctx.stroke(); // arm
  ctx.fillStyle = '#f0c09a'; ctx.beginPath(); ctx.arc(hand.x, hand.y, 8, 0, 7); ctx.fill();
  // bent rod from hand to tip
  const midX = (hand.x + rodTip.x) / 2, midY = Math.min(hand.y, rodTip.y) - 26 + bend * 66;
  ctx.strokeStyle = '#3a2c1c'; ctx.lineWidth = 6; ctx.beginPath();
  ctx.moveTo(hand.x - 22, hand.y + 14);
  ctx.quadraticCurveTo(midX, midY, rodTip.x, rodTip.y); ctx.stroke();
  ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 2.4; ctx.beginPath();
  ctx.moveTo(hand.x - 22, hand.y + 14);
  ctx.quadraticCurveTo(midX, midY, rodTip.x, rodTip.y); ctx.stroke();
  ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(hand.x - 8, hand.y + 16, 9, 0, 7); ctx.fill(); // reel
  return hand;
}
export function drawRipples(ctx, x, y, t, strength = 1) {
  ctx.strokeStyle = 'rgba(255,255,255,.75)';
  for (let i = 0; i < 3; i++) {
    const r = ((t * 34 + i * 17) % 52) * strength;
    ctx.globalAlpha = Math.max(0, .75 - r / 70);
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.ellipse(x, y, r, r * .3, 0, 0, 7); ctx.stroke();
  }
  ctx.globalAlpha = 1;
}
export function drawSplash(ctx, particles) {
  ctx.fillStyle = 'rgba(235,248,255,.92)';
  for (const p of particles) { ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill(); }
}
