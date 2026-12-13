// TIDEWRIGHT — read the water before you cast.
// 8 spots · 36 species · 5 weathers · 24 quests · 4 modes.
import { SPECIES, RARITY_COLORS, RARITY_NAMES } from './species-catalog.js';
import { SPOTS, WEATHERS, TIMES, LURES, spotUnlocked } from './fishing-spots.js';
import { GEAR, GEAR_KINDS, gearPower } from './gear-shop.js';
import { QUESTS, questProgress, questComplete } from './quest-book.js';
import { drawFish } from './fish-art.js';
import { drawScene, drawDockAndAngler, drawRipples, drawSplash, HORIZON } from './water-scene.js';
import { panel, text, button, roundRect, drawHud, drawTensionMeter, banner } from './hud-and-panels.js';
import { drawLogbook, drawShop } from './logbook.js';
import { pickSpecies, rollWeight, planBite, hookQuality } from './cast-and-bite.js';
import { startFight, stepFight, tensionZone } from './tension-fight.js';
import { loadSave, storeSave, recordCatch } from './save-game.js';
import { makeSeededRandom, hashStringToSeed, clamp } from './seeded-random.js';
import { sfx } from './audio-synth.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const W = 1280, H = 800;
const params = new URLSearchParams(location.search);
const seedParam = params.get('seed');
let rng = makeSeededRandom(seedParam ? +seedParam : (Date.now() % 2147483647));

const G = {
  screen: 'map', mode: 'day', t: 0, frozen: false,
  save: loadSave(), spotIdx: 0, timeIdx: 2, weatherIdx: 0, lure: 'worm',
  phase: 'aim', aimAngle: -.72, power: 0, powerDir: 1, charging: false,
  bobber: null, castDist: 0, waitT: 0, bitePlan: [], biteIdx: 0,
  hiddenSpecies: null, hiddenKg: 0, signal: '', signalT: 0, takeT: 0,
  fight: null, landed: null, hookQuality: '', reeling: false,
  dayCatches: 0, dayValue: 0, dayList: [], castsLeft: 12, target: 600,
  tourneyT: 180, tourneyScore: 0, clockMin: 18 * 60 + 45, castsSinceWeather: 0,
  banner: null, bannerT: 0, particles: [], buttons: [], mouse: { x: 800, y: 300 },
  message: '', summary: null,
  splashAt(x, y, n = 26) {
    for (let i = 0; i < n; i++) this.particles.push({
      x: x + (rng() - .5) * 90, y: y - rng() * 46,
      vx: (rng() - .5) * 340, vy: -80 - rng() * 260,
      r: 2 + rng() * 4.5, life: .55 + rng() * .5,
    });
  },
};
const spot = () => SPOTS[G.spotIdx];
const weather = () => WEATHERS[G.weatherIdx];
const timeOfDay = () => TIMES[G.timeIdx];
function clockText() {
  const m = ((G.clockMin % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(Math.floor(m % 60)).padStart(2, '0')}`;
}
function goalText() {
  if (G.mode === 'day') return `🎯 ${G.dayValue}/${G.target} · ${G.castsLeft} casts`;
  if (G.mode === 'tournament') return `🏆 ${G.tourneyScore} pts · ${Math.ceil(G.tourneyT)}s`;
  if (G.mode === 'daily') return `📅 Daily seed · ${G.castsLeft} casts`;
  return '🌊 Free fish';
}
function showBanner(title, sub, seconds = 3.2) { G.banner = { title, sub }; G.bannerT = seconds; }
function persist() { storeSave(G.save); }

function startSession(mode) {
  G.mode = mode; G.dayCatches = 0; G.dayValue = 0; G.dayList = [];
  G.castsLeft = mode === 'free' ? Infinity : 12;
  G.tourneyT = 180; G.tourneyScore = 0;
  if (mode === 'daily') {
    const today = new Date().toISOString().slice(0, 10);
    rng = makeSeededRandom(hashStringToSeed('tidewright-' + today));
    G.weatherIdx = Math.floor(rng() * 5); G.timeIdx = Math.floor(rng() * 4);
  }
  G.screen = 'fish'; G.phase = 'aim'; G.fight = null; G.landed = null;
  showBanner(`${spot().name} — ${timeOfDay().name}, ${weather().name}`,
    mode === 'day' ? `Day Trip: earn ${G.target} coins in 12 casts` :
    mode === 'tournament' ? 'Tournament: most points in 3 minutes!' :
    mode === 'daily' ? 'Daily Seed: same water for everyone today' : 'Free Fish: no target, just the water');
}
function endSession() {
  const won = G.mode === 'day' && G.dayValue >= G.target;
  if (won) { G.save.stats.dayWins += 1; sfx.fanfare(); }
  if (G.mode === 'tournament' && G.tourneyScore >= 500) G.save.stats.tournaments += 1;
  persist();
  G.summary = { won };
  G.screen = 'summary';
}
function afterCastResolved() {
  G.clockMin += 22; G.castsSinceWeather += 1;
  if (G.castsSinceWeather >= 3) {
    G.castsSinceWeather = 0;
    G.weatherIdx = Math.floor(rng() * 5);
    if (weather().id === 'storm') sfx.thunder();
  }
  if (G.castsLeft !== Infinity) G.castsLeft -= 1;
  if (G.mode !== 'free' && G.mode !== 'tournament' && G.castsLeft <= 0) { endSession(); return; }
  G.phase = 'aim'; G.fight = null; G.landed = null; G.bobber = null; G.signal = '';
}

// ---------- casting, bite reading, fight ----------
function beginCharge() { if (G.phase === 'aim') { G.charging = true; G.power = 0; G.powerDir = 1; G.phase = 'power'; } }
function releaseCast() {
  if (G.phase !== 'power') return;
  G.charging = false; G.save.stats.casts += 1; persist(); sfx.cast();
  const rod = gearPower(G.save.gear, 'rod');
  const dist = clamp(.18 + G.power * .82 * rod, .15, 1);
  G.castDist = dist;
  const landX = 360 + dist * 800, landY = 468 + dist * 150;
  G.bobber = { x: 300, y: 330, tx: landX, ty: landY, t: 0, dur: .75 + dist * .5 };
  G.phase = 'castfly';
}
function landBobber() {
  sfx.plop(); G.splashAt(G.bobber.x, G.bobber.y, 18);
  G.hiddenSpecies = pickSpecies(rng, G.spotIdx, timeOfDay().id, weather(), G.lure,
    gearPower(G.save.gear, 'lure'), G.castDist);
  G.hiddenKg = rollWeight(rng, G.hiddenSpecies);
  G.bitePlan = planBite(rng, weather(), gearPower(G.save.gear, 'lure'));
  G.biteIdx = 0; G.waitT = 0; G.phase = 'wait';
  G.signal = '…watch the bobber. Nibbles lie — wait for the TAKE.';
}
function tryHook() {
  if (G.phase === 'wait') {
    sfx.snap(); G.bobber = null;
    showBanner('Too soon — that was only a nibble', 'Wait for the big TAKE splash, then hook fast');
    afterCastResolved();
    return;
  }
  if (G.phase !== 'take') return;
  const quality = hookQuality(G.takeT);
  G.hookQuality = quality;
  if (quality === 'PERFECT HOOK') G.save.stats.perfectHooks += 1;
  sfx.hook(); sfx.splash();
  G.fight = startFight(G.hiddenSpecies, G.hiddenKg, G.castDist, gearPower(G.save.gear, 'line'));
  if (quality === 'Late hook') G.fight.stamina *= 1.25;
  G.phase = 'fight';
  showBanner(`${G.hiddenSpecies.name} — ${G.hiddenKg.toFixed(1)} kg on the line!`,
    'Hold SPACE / mouse to reel · release when it runs or jumps', 2.6);
}
function landFish() {
  const sp = G.fight.species, kg = G.fight.kg;
  const value = Math.max(3, Math.round(kg * sp.value * (1 + sp.rarity * .22)));
  const isNew = recordCatch(G.save, sp, kg);
  if (timeOfDay().id === 'night') G.save.stats.nightCatches += 1;
  if (weather().id === 'storm') G.save.stats.stormCatches += 1;
  persist(); sfx.splash(); sfx.fanfare();
  G.landed = { sp, kg, value, isNew };
  G.phase = 'landed';
}
function keepFish(release) {
  const { sp, kg, value } = G.landed;
  if (release) {
    G.save.stats.released += 1;
    showBanner(`Released the ${sp.name}`, 'Catch & release counts toward quests');
  } else {
    G.save.coins += value; G.save.stats.earned += value;
    G.dayValue += value; sfx.coin();
    showBanner(`+${value} coins — ${sp.name} counted!`, `Today: ${G.dayCatches + 1} fish · ${G.dayValue} coins`);
  }
  G.dayCatches += 1;
  G.dayList.unshift({ name: sp.name, kg: +kg.toFixed(1), value: release ? 0 : value });
  G.tourneyScore += Math.round(value * (1 + sp.rarity * .5));
  persist();
  afterCastResolved();
}
function loseFish(reason) {
  sfx.snap();
  showBanner(reason === 'snapped' ? '💥 LINE SNAPPED!' : 'It slipped the hook…',
    reason === 'snapped' ? 'Release the reel when tension hits red' : 'Keep tension out of the slack zone');
  afterCastResolved();
}

function update(dt) {
  if (G.frozen) return;
  G.t += dt;
  if (G.bannerT > 0) { G.bannerT -= dt; if (G.bannerT <= 0) G.banner = null; }
  G.particles = G.particles.filter(p => (p.life -= dt) > 0);
  for (const p of G.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 720 * dt; }
  if (G.screen === 'fish' && G.mode === 'tournament' && G.phase !== 'landed') {
    G.tourneyT -= dt;
    if (G.tourneyT <= 0) { endSession(); return; }
  }
  if (G.phase === 'power') {
    G.power += G.powerDir * dt * 1.15;
    if (G.power >= 1) { G.power = 1; G.powerDir = -1; }
    if (G.power <= 0) { G.power = 0; G.powerDir = 1; }
  } else if (G.phase === 'castfly' && G.bobber) {
    const b = G.bobber; b.t += dt / b.dur;
    const sx = 300, sy = 330;
    b.x = sx + (b.tx - sx) * b.t;
    b.y = sy + (b.ty - sy) * b.t - Math.sin(Math.min(1, b.t) * Math.PI) * 190;
    if (b.t >= 1) { b.x = b.tx; b.y = b.ty; landBobber(); }
  } else if (G.phase === 'wait') {
    G.waitT += dt;
    const ev = G.bitePlan[G.biteIdx];
    if (ev && G.waitT >= ev.at) {
      G.biteIdx += 1;
      if (ev.kind === 'nibble') {
        G.signal = 'nibble… nibble… (don\'t hook!)'; G.signalT = .8; sfx.nibble();
        G.splashAt(G.bobber.x, G.bobber.y, 5);
      } else {
        G.phase = 'take'; G.takeT = 0; sfx.bite(); sfx.splash();
        G.splashAt(G.bobber.x, G.bobber.y, 34);
        G.signal = 'TAKE!';
      }
    }
    if (G.signalT > 0) G.signalT -= dt;
  } else if (G.phase === 'take') {
    G.takeT += dt;
    if (G.takeT > 1.05) {
      showBanner('Too late — it spat the hook', 'Hook within a heartbeat of the TAKE splash');
      afterCastResolved();
    }
  } else if (G.phase === 'fight' && G.fight) {
    const result = stepFight(G.fight, dt, G.reeling, gearPower(G.save.gear, 'reel'), rng);
    if (G.reeling && Math.random() < .5) sfx.reel();
    if (G.fight.jumping > .78 && Math.random() < .6)
      G.splashAt(G.fight.fishX * W, 486, 16);
    if (result === 'landed') landFish();
    else if (result === 'snapped' || result === 'escaped') loseFish(result);
  }
}

// ---------- drawing ----------
function drawHudBar() {
  drawHud(ctx, W, {
    coins: G.save.coins, catches: G.dayCatches, dayValue: G.dayValue,
    spot: spot().name, weather: weather().name, weatherIcon: weather().icon,
    clock: `${timeOfDay().name} ${clockText()}`, goal: goalText(),
  });
}
function drawNavButtons(y = 742) {
  const items = [['map', '🗺 Spots'], ['shop', '🛒 Shop'], ['log', '📖 Logbook'], ['quests', '🏅 Quests']];
  items.forEach(([id, label], i) =>
    button(ctx, G.buttons, 'nav:' + id, 18 + i * 142, y, 132, 46, label,
      { fill: G.screen === id ? '#2e8a5a' : '#1e5d7d', size: 18 }));
}
function rodTipPosition() {
  if (G.phase === 'fight' && G.fight)
    return { x: 330 + (1 - G.fight.distance) * 60, y: 318 + G.fight.tension * 44 };
  if (G.phase === 'power') return { x: 318, y: 300 - G.power * 70 };
  return { x: 336, y: 322 };
}
function fishScreenPos() {
  const f = G.fight;
  const x = 380 + f.distance * 720 + (f.fishX - .65) * 260;
  const jump = f.jumping > 0 ? Math.sin((0.85 - f.jumping) / .85 * Math.PI) : 0;
  const y = 500 + f.distance * 90 - jump * 215;
  return { x, y, jump };
}
function drawFishingScene() {
  drawScene(ctx, W, H, spot(), timeOfDay().id, weather().id, G.t, G.spotIdx);
  const tip = rodTipPosition();
  const bend = G.phase === 'fight' ? G.fight.tension : G.phase === 'power' ? G.power * .5 : .12;
  drawDockAndAngler(ctx, tip, bend, G.t);
  // underwater shadow of the approaching fish while waiting
  if ((G.phase === 'wait' || G.phase === 'take') && G.bobber && G.hiddenSpecies) {
    const approach = G.phase === 'take' ? 1 : clamp(G.waitT / 4, .15, .92);
    const fx = G.bobber.x + (1 - approach) * 260;
    drawFish(ctx, G.hiddenSpecies, fx, G.bobber.y + 42, 120, -1, 0, .34);
    drawRipples(ctx, G.bobber.x, G.bobber.y, G.t, G.phase === 'take' ? 1.5 : .8);
    const dip = G.phase === 'take' ? 16 : (G.signalT > 0 ? 7 : Math.sin(G.t * 3) * 3);
    ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + G.bobber.x) / 2, Math.min(tip.y, G.bobber.y) + 60, G.bobber.x, G.bobber.y + dip);
    ctx.stroke();
    ctx.fillStyle = '#e83d3d'; ctx.beginPath(); ctx.arc(G.bobber.x, G.bobber.y + dip, 9, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(G.bobber.x, G.bobber.y + dip - 4, 9, Math.PI, 0); ctx.fill();
  }
  if (G.phase === 'castfly' && G.bobber) {
    ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + G.bobber.x) / 2, Math.min(tip.y, G.bobber.y) - 40, G.bobber.x, G.bobber.y);
    ctx.stroke();
    ctx.fillStyle = '#ffd24a'; ctx.beginPath(); ctx.arc(G.bobber.x, G.bobber.y, 7, 0, 7); ctx.fill();
  }
  if (G.phase === 'fight' && G.fight) {
    const f = G.fight, pos = fishScreenPos();
    const len = clamp(155 + f.kg * 6.5, 165, 360);
    if (pos.jump < .25) drawRipples(ctx, pos.x, 505 + f.distance * 90, G.t, 1.4);
    // taut line, colour follows tension danger
    ctx.strokeStyle = f.tension > .92 ? '#ff5a4a' : f.tension < .1 ? 'rgba(255,255,255,.4)' : 'rgba(255,255,255,.92)';
    ctx.lineWidth = f.tension > .7 ? 3 : 2;
    ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
    const sag = f.tension < .25 ? 70 : 8;
    ctx.quadraticCurveTo((tip.x + pos.x) / 2, Math.max(tip.y, pos.y) + sag - 30, pos.x - len * .42, pos.y - 6);
    ctx.stroke();
    drawFish(ctx, f.species, pos.x, pos.y, len, f.fishDir > 0 ? 1 : -1,
      pos.jump > 0 ? (f.fishDir > 0 ? -.5 : .5) * (1 - pos.jump * .6) : Math.sin(G.t * 6) * .06);
    if (pos.jump > 0) drawRipples(ctx, pos.x, 505 + f.distance * 90, G.t, 1.8);
  }
  drawSplash(ctx, G.particles);
  drawHudBar();
  if (G.banner) banner(ctx, W, G.banner.title, G.banner.sub);
  drawPhasePanel(tip);
}
function drawPhasePanel(tip) {
  if (G.phase === 'aim' || G.phase === 'power') {
    panel(ctx, 596, 616, 668, 168);
    text(ctx, 'Choose lure — species answer different lures:', 620, 646, 20, '#cfe8ff', 'left', 800);
    LURES.forEach((lure, i) =>
      button(ctx, G.buttons, 'lure:' + lure.id, 620 + i * 160, 668, 148, 48,
        `${lure.name}`, { fill: G.lure === lure.id ? '#2e8a5a' : '#1e5d7d', size: 19 }));
    const lure = LURES.find(l => l.id === G.lure);
    text(ctx, G.phase === 'power' ? 'Release to cast! Far casts reach bigger fish.' :
      `Hold SPACE / mouse to charge cast · ${lure.name}: ${lure.desc} · far = bigger fish`,
      620, 748, 20, '#ffd76a', 'left', 900);
    if (G.phase === 'power') {
      roundRect(ctx, 620, 726 - 34, 620, 20, 10); ctx.fillStyle = '#31424f'; ctx.fill();
      roundRect(ctx, 620, 692, 620 * G.power, 20, 10);
      ctx.fillStyle = G.power > .8 ? '#ffd24a' : '#3ecf6a'; ctx.fill();
    }
    // aim arc preview
    ctx.fillStyle = 'rgba(255,255,255,.75)';
    for (let i = 1; i <= 9; i++) {
      const tt = i / 10, px = 336 + tt * 640, py = 322 - Math.sin(tt * Math.PI) * 170 + tt * 190;
      ctx.beginPath(); ctx.arc(px, py, 4, 0, 7); ctx.fill();
    }
  } else if (G.phase === 'wait') {
    panel(ctx, 440, 640, 800, 92);
    text(ctx, G.signal || '…watch the bobber', 840, 674, 27,
      G.signalT > 0 ? '#ffd76a' : '#fff', 'center', 900);
    text(ctx, 'Nibble = small dip, stay patient · TAKE = big splash, hook instantly',
      840, 708, 19, '#bfe8ff', 'center', 700);
  } else if (G.phase === 'take') {
    const pulse = 1 + Math.sin(G.t * 18) * .06;
    panel(ctx, 470, 620, 640, 118, 'rgba(120,30,20,.92)');
    text(ctx, '💥 TAKE! HOOK NOW!', 790, 662, 44 * pulse, '#ffd24a', 'center', 900);
    text(ctx, 'Press SPACE or click — fast!', 790, 710, 22, '#fff', 'center', 800);
  } else if (G.phase === 'fight' && G.fight) {
    const f = G.fight;
    drawTensionMeter(ctx, 392, 648, 520, f.tension, tensionZone(f), f.strain);
    // stamina + distance + catch-counted panel
    panel(ctx, 946, 470, 318, 150);
    text(ctx, '🐟 CATCH COUNTED TODAY', 966, 496, 18, '#ffd76a', 'left', 900);
    text(ctx, `${G.dayCatches} fish · ${G.dayValue} coins`, 966, 526, 23, '#fff', 'left', 900);
    G.dayList.slice(0, 2).forEach((c, i) =>
      text(ctx, `• ${c.name} ${c.kg}kg — ${c.value}🪙`, 966, 556 + i * 26, 17, '#bfe8ff', 'left', 700));
    panel(ctx, 946, 632, 318, 92);
    text(ctx, 'FISH STAMINA', 966, 656, 16, '#8ad8f0', 'left', 900);
    roundRect(ctx, 966, 672, 278, 16, 8); ctx.fillStyle = '#31424f'; ctx.fill();
    roundRect(ctx, 966, 672, 278 * clamp(f.stamina / f.maxStamina, 0, 1), 16, 8);
    ctx.fillStyle = '#e88a4a'; ctx.fill();
    text(ctx, f.jumping > 0 ? 'IT JUMPS — EASE OFF!' : f.running > 0 ? 'IT RUNS — LET LINE OUT!' :
      'Hold to reel · release on runs', 1105, 706, 17, '#ffd76a', 'center', 900);
  } else if (G.phase === 'landed' && G.landed) {
    const { sp, kg, value, isNew } = G.landed;
    panel(ctx, 340, 168, 600, 430, 'rgba(8,26,40,.94)');
    text(ctx, isNew ? '✨ NEW SPECIES!' : '🎉 LANDED!', 640, 212, 34, '#ffd76a', 'center', 900);
    drawFish(ctx, sp, 640, 316, clamp(220 + kg * 5, 240, 420), 1, -.06);
    text(ctx, sp.name, 640, 412, 38, RARITY_COLORS[sp.rarity], 'center', 900);
    text(ctx, `${RARITY_NAMES[sp.rarity]} · ${kg.toFixed(1)} kg · worth ${value} coins · ${G.hookQuality}`,
      640, 452, 21, '#e8f4fa', 'center', 800);
    button(ctx, G.buttons, 'keep', 390, 492, 240, 62, `🪙 Keep & sell +${value}`, { fill: '#2e8a5a', size: 21 });
    button(ctx, G.buttons, 'release', 650, 492, 240, 62, '🌊 Release it', { fill: '#1e7a9e', size: 21 });
  }
  drawNavButtons();
}
function drawMap() {
  drawScene(ctx, W, H, spot(), timeOfDay().id, weather().id, G.t, G.spotIdx);
  ctx.fillStyle = 'rgba(6,18,30,.42)'; ctx.fillRect(0, 0, W, H);
  drawHudBar();
  text(ctx, '🗺 CHOOSE YOUR WATER — 8 spots, harder fish deeper in', 640, 108, 30, '#fff', 'center', 900);
  SPOTS.forEach((s, i) => {
    const x = 24 + (i % 4) * 312, y = 130 + Math.floor(i / 4) * 188;
    const unlocked = spotUnlocked(s, G.save.stats.species);
    panel(ctx, x, y, 296, 176, G.spotIdx === i ? 'rgba(16,70,60,.94)' : 'rgba(10,28,44,.9)');
    if (G.spotIdx === i) { roundRect(ctx, x, y, 296, 176, 16); ctx.strokeStyle = '#ffd76a'; ctx.lineWidth = 4; ctx.stroke(); }
    text(ctx, `${i + 1}. ${s.name}`, x + 18, y + 28, 24, unlocked ? '#fff' : '#8fa5b2', 'left', 900);
    text(ctx, s.sub, x + 18, y + 56, 17, '#bfe8ff', 'left', 700);
    text(ctx, `Difficulty ${s.difficulty}/8`, x + 18, y + 84, 17, '#ffd76a', 'left', 800);
    roundRect(ctx, x + 150, y + 77, 128, 13, 7); ctx.fillStyle = '#31424f'; ctx.fill();
    roundRect(ctx, x + 150, y + 77, 128 * s.difficulty / 8, 13, 7);
    ctx.fillStyle = s.difficulty >= 7 ? '#e85a5a' : s.difficulty >= 4 ? '#e8a83d' : '#3ecf6a'; ctx.fill();
    text(ctx, `${s.depth} water`, x + 18, y + 110, 16, '#cfe8ff', 'left', 700);
    const pool = SPECIES.filter(sp => sp.spots.includes(i));
    const residents = [pool[0], pool[Math.floor(pool.length / 2)], pool[pool.length - 1]];
    residents.forEach((sp, j) => { if (sp)
      drawFish(ctx, sp, x + 56 + j * 94, y + 146, 80, 1, 0, unlocked ? 1 : .25); });
    if (!unlocked)
      text(ctx, `🔒 log ${s.unlock} species to unlock`, x + 148, y + 146, 18, '#ffd76a', 'center', 900);
    if (unlocked) G.buttons.push({ id: 'spot:' + i, x, y, w: 296, h: 176 });
  });
  // forecast + time + quests strip
  panel(ctx, 24, 518, 760, 138);
  text(ctx, '🌦 FORECAST — weather & hour change who bites', 44, 544, 20, '#ffd76a', 'left', 900);
  WEATHERS.forEach((wth, i) =>
    button(ctx, G.buttons, 'weather:' + i, 44 + i * 146, 566, 136, 40,
      `${wth.icon} ${wth.name}`, { fill: G.weatherIdx === i ? '#2e8a5a' : '#1e5d7d', size: 17 }));
  TIMES.forEach((tm, i) =>
    button(ctx, G.buttons, 'time:' + i, 44 + i * 146, 614, 136, 34,
      `${tm.name} ${tm.clock}`, { fill: G.timeIdx === i ? '#b07a2e' : '#1e5d7d', size: 16 }));
  text(ctx, `Bite ×${weather().bite} · rare ×${weather().rare}`, 636, 631, 16, '#aef0c0', 'left', 800);
  panel(ctx, 800, 518, 456, 138);
  text(ctx, '🏅 ACTIVE QUESTS', 820, 544, 20, '#ffd76a', 'left', 900);
  QUESTS.filter(q => !G.save.claimedQuests.includes(q.name)).slice(0, 3).forEach((q, i) =>
    text(ctx, `• ${q.name}: ${questProgress(q, G.save.stats)}/${q.target} → ${q.reward}🪙`,
      820, 578 + i * 28, 18, questComplete(q, G.save.stats) ? '#aef0c0' : '#e8f4fa', 'left', 700));
  // mode buttons + start, then nav row
  const modes = [['day', '☀ Day Trip'], ['tournament', '🏆 Tournament'], ['free', '🌊 Free Fish'], ['daily', '📅 Daily Seed']];
  modes.forEach(([id, label], i) =>
    button(ctx, G.buttons, 'mode:' + id, 24 + i * 208, 668, 196, 50, label,
      { fill: G.mode === id ? '#b07a2e' : '#1e5d7d', size: 19 }));
  button(ctx, G.buttons, 'start', 872, 664, 384, 58, `🎣 FISH ${spot().name.toUpperCase()} →`,
    { fill: '#2e8a5a', size: 24 });
  drawNavButtons(730);
  text(ctx, 'Read the nibbles. Hook the TAKE. Keep tension green.', 1256, 753, 19, '#cfe8ff', 'right', 800);
}
function drawQuests() {
  drawScene(ctx, W, H, spot(), timeOfDay().id, weather().id, G.t, G.spotIdx);
  ctx.fillStyle = 'rgba(6,18,30,.55)'; ctx.fillRect(0, 0, W, H);
  drawHudBar();
  panel(ctx, 60, 96, 1160, 620);
  text(ctx, '🏅 24 QUESTS — claim finished ones for coins', 92, 132, 29, '#ffd76a', 'left', 900);
  QUESTS.forEach((q, i) => {
    const x = 92 + (i % 2) * 576, y = 162 + Math.floor(i / 2) * 44;
    const claimed = G.save.claimedQuests.includes(q.name);
    const done = questComplete(q, G.save.stats);
    text(ctx, `${claimed ? '✓' : done ? '★' : '•'} ${q.name}`, x, y + 16, 19,
      claimed ? '#7d8f9c' : done ? '#aef0c0' : '#fff', 'left', 800);
    text(ctx, `${questProgress(q, G.save.stats)}/${q.target} · ${q.reward}🪙`, x + 330, y + 16, 18, '#bfe8ff', 'left', 700);
    // progress bar
    roundRect(ctx, x, y + 28, 300, 7, 4); ctx.fillStyle = '#31424f'; ctx.fill();
    roundRect(ctx, x, y + 28, 300 * (questProgress(q, G.save.stats) / q.target), 7, 4);
    ctx.fillStyle = done ? '#3ecf6a' : '#5ab0e8'; ctx.fill();
    if (done && !claimed)
      button(ctx, G.buttons, 'claim:' + q.name, x + 452, y, 104, 36, 'CLAIM', { fill: '#2e8a5a', size: 17 });
  });
  drawNavButtons();
}
function drawSummary() {
  drawScene(ctx, W, H, spot(), 'dusk', weather().id, G.t, G.spotIdx);
  drawHudBar();
  panel(ctx, 290, 110, 700, 540, 'rgba(8,26,40,.94)');
  const title = G.mode === 'tournament' ? `🏆 TOURNAMENT — ${G.tourneyScore} pts` :
    G.summary?.won ? '🌅 DAY TRIP WON!' : '🌅 DAY SUMMARY';
  text(ctx, title, 640, 162, 40, '#ffd76a', 'center', 900);
  text(ctx, G.mode === 'day' ? `Earned ${G.dayValue} / ${G.target} coins · ${G.dayCatches} fish caught` :
    `${G.dayCatches} fish · ${G.dayValue} coins earned`,
    640, 208, 24, '#fff', 'center', 800);
  text(ctx, `Logbook ${G.save.stats.species}/36 species · heaviest ever ${G.save.stats.heaviest.toFixed(1)} kg`,
    640, 244, 20, '#bfe8ff', 'center', 700);
  G.dayList.slice(0, 7).forEach((c, i) =>
    text(ctx, `${i + 1}. ${c.name} — ${c.kg} kg — ${c.value} coins`, 640, 292 + i * 34, 21, '#e8f4fa', 'center', 700));
  if (!G.dayList.length) text(ctx, 'No fish today. The water keeps its secrets…', 640, 320, 22, '#bfe8ff', 'center', 700);
  button(ctx, G.buttons, 'again', 380, 556, 240, 60, '🎣 Fish again', { fill: '#2e8a5a', size: 22 });
  button(ctx, G.buttons, 'nav:map', 660, 556, 240, 60, '🗺 Choose spot', { fill: '#1e7a9e', size: 22 });
}
function draw() {
  G.buttons = [];
  if (G.screen === 'map') drawMap();
  else if (G.screen === 'fish') drawFishingScene();
  else if (G.screen === 'shop') {
    drawScene(ctx, W, H, spot(), timeOfDay().id, weather().id, G.t, G.spotIdx);
    drawHudBar(); drawShop(ctx, G.buttons, G.save, 90, 110, 1100, 560); drawNavButtons();
  } else if (G.screen === 'log') {
    drawScene(ctx, W, H, spot(), timeOfDay().id, weather().id, G.t, G.spotIdx);
    drawHudBar(); drawLogbook(ctx, G.buttons, G.save, 40, 96, 1200, 620); drawNavButtons();
  } else if (G.screen === 'shop-log') {
    drawScene(ctx, W, H, spot(), timeOfDay().id, weather().id, G.t, G.spotIdx);
    ctx.fillStyle = 'rgba(6,18,30,.35)'; ctx.fillRect(0, 0, W, H);
    drawHudBar();
    drawShop(ctx, G.buttons, G.save, 24, 92, 1232, 300);
    drawLogbook(ctx, G.buttons, G.save, 24, 404, 1232, 340, true);
    text(ctx, `Today's catch value: ${G.dayValue} coins · ${G.dayCatches} fish counted`,
      640, 768, 22, '#ffd76a', 'center', 900);
  } else if (G.screen === 'quests') drawQuests();
  else if (G.screen === 'summary') drawSummary();
}

// ---------- input ----------
function handleButton(id) {
  sfx.click();
  if (id.startsWith('nav:')) { G.screen = id.slice(4); if (G.screen === 'fish') G.screen = 'map'; }
  else if (id.startsWith('spot:')) G.spotIdx = +id.slice(5);
  else if (id.startsWith('weather:')) G.weatherIdx = +id.slice(8);
  else if (id.startsWith('time:')) { G.timeIdx = +id.slice(5); G.clockMin = [340, 680, 1125, 1350][G.timeIdx]; }
  else if (id.startsWith('mode:')) G.mode = id.slice(5);
  else if (id === 'start') startSession(G.mode);
  else if (id === 'again') startSession(G.mode);
  else if (id.startsWith('lure:')) G.lure = id.slice(5);
  else if (id === 'keep') keepFish(false);
  else if (id === 'release') keepFish(true);
  else if (id.startsWith('buy:')) {
    const kind = id.slice(4), next = GEAR[kind][G.save.gear[kind] + 1];
    if (next && G.save.coins >= next.price) {
      G.save.coins -= next.price; G.save.gear[kind] += 1; persist(); sfx.coin();
      showBanner(`${next.name} equipped!`, next.desc);
    } else showBanner('Not enough coins', `Need ${next ? next.price : 0} coins — sell more fish`);
  } else if (id.startsWith('claim:')) {
    const q = QUESTS.find(q => q.name === id.slice(6));
    if (q && questComplete(q, G.save.stats) && !G.save.claimedQuests.includes(q.name)) {
      G.save.claimedQuests.push(q.name); G.save.coins += q.reward; persist(); sfx.coin();
    }
  }
}
function pointerPos(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height };
}
canvas.addEventListener('pointermove', e => { G.mouse = pointerPos(e); });
canvas.addEventListener('pointerdown', e => {
  const p = pointerPos(e);
  const hit = [...G.buttons].reverse().find(b => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
  if (hit) { handleButton(hit.id); return; }
  if (G.screen !== 'fish') return;
  if (G.phase === 'aim') beginCharge();
  else if (G.phase === 'wait' || G.phase === 'take') tryHook();
  else if (G.phase === 'fight') G.reeling = true;
});
window.addEventListener('pointerup', () => {
  if (G.screen === 'fish' && G.phase === 'power') releaseCast();
  G.reeling = false;
});
window.addEventListener('keydown', e => {
  if (e.code === 'Space') {
    e.preventDefault();
    if (e.repeat) return;
    if (G.screen === 'map') { startSession(G.mode); return; }
    if (G.screen !== 'fish') return;
    if (G.phase === 'aim') beginCharge();
    else if (G.phase === 'wait' || G.phase === 'take') tryHook();
    else if (G.phase === 'fight') G.reeling = true;
    else if (G.phase === 'landed') keepFish(false);
  }
  if (e.key === 'Escape' || e.key.toLowerCase() === 'm') G.screen = 'map';
  if (e.key.toLowerCase() === 's') G.screen = 'shop';
  if (e.key.toLowerCase() === 'l') G.screen = 'log';
  if (e.key.toLowerCase() === 'q') G.screen = 'quests';
  const lureKeys = ['worm', 'fly', 'spinner', 'jig'];
  if (['1', '2', '3', '4'].includes(e.key)) G.lure = lureKeys[+e.key - 1];
  if (e.key === 'ArrowRight' && G.screen === 'map')
    G.spotIdx = Math.min(7, G.spotIdx + 1);
  if (e.key === 'ArrowLeft' && G.screen === 'map')
    G.spotIdx = Math.max(0, G.spotIdx - 1);
});
window.addEventListener('keyup', e => {
  if (e.code === 'Space') {
    if (G.screen === 'fish' && G.phase === 'power') releaseCast();
    G.reeling = false;
  }
});

// ---------- boot ----------
if (params.get('shot')) applyShot(G, params.get('shot'));
let last = performance.now();
function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  update(dt); draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
