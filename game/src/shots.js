// Deterministic screenshot states, built through the real game state and renderer.
import { SPECIES, speciesById } from './species-catalog.js';
import { startFight } from './tension-fight.js';

function seedLogbook(G, count) {
  SPECIES.slice(0, count).forEach((sp, i) => {
    G.save.log[sp.id] = { count: 2 + (i % 5), bestKg: +(sp.minKg + (sp.maxKg - sp.minKg) * .55).toFixed(1) };
  });
  G.save.stats.species = count;
  G.save.stats.catches = 64; G.save.stats.casts = 91;
  G.save.stats.heaviest = 28.4; G.save.stats.earned = 3240;
  G.save.stats.perfectHooks = 11; G.save.stats.released = 6;
  G.save.stats.nightCatches = 9; G.save.stats.stormCatches = 3;
}
function stageFight(G, spot, time, weather, speciesId, kg, tension, strain) {
  const sp = speciesById(speciesId);
  G.screen = 'fish'; G.spotIdx = spot; G.timeIdx = time; G.weatherIdx = weather;
  G.clockMin = [340, 680, 1125, 1350][time];
  G.phase = 'fight'; G.lure = sp.lure;
  G.fight = startFight(sp, kg, .8, 1.45);
  G.fight.tension = tension; G.fight.strain = strain;
  G.fight.distance = .52; G.fight.fishX = .74; G.fight.jumping = .55;
  G.fight.stamina = G.fight.maxStamina * .58;
  G.hookQuality = 'PERFECT HOOK';
  G.splashAt(800, 545, 46);
}
export function applyShot(G, name) {
  G.frozen = true; G.t = 12.34;
  G.save.coins = 1485;
  G.save.gear = { rod: 2, reel: 2, line: 2, lure: 1 };
  seedLogbook(G, 21);
  G.dayCatches = 7; G.dayValue = 486; G.castsLeft = 5; G.mode = 'day';
  G.dayList = [
    { name: 'King Salmon', kg: 9.8, value: 412 },
    { name: 'Crimson Snapper', kg: 3.1, value: 124 },
    { name: 'Rainbow Trout', kg: 2.2, value: 57 },
  ];
  if (name === 'cover') {
    stageFight(G, 5, 2, 1, 'salmon', 12.6, .46, 0);
    G.banner = { title: '👑 KING SALMON — 12.6 kg ON THE LINE!', sub: 'PERFECT HOOK · Salt Pier at dusk · hold to reel, release on the run' };
  } else if (name === 'shop') {
    G.screen = 'shop-log'; G.spotIdx = 5; G.timeIdx = 2; G.weatherIdx = 1;
  } else if (name === 'map') {
    G.screen = 'map'; G.spotIdx = 5; G.timeIdx = 2; G.weatherIdx = 3;
  } else if (name === 'storm') {
    seedLogbook(G, 29); G.save.coins = 2310;
    G.save.gear = { rod: 3, reel: 3, line: 3, lure: 2 };
    G.dayCatches = 11; G.dayValue = 1240; G.castsLeft = 1;
    stageFight(G, 7, 3, 4, 'storm', 96.5, .96, .5);
    G.banner = { title: '⚡ STORM LEVIATHAN — 96.5 kg!', sub: 'Legendary · Storm Abyss · quest: Leviathan Tamer · medal on the line' };
  }
}
