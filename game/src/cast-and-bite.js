// Cast landing, species selection and the nibble-vs-take reading game.
import { SPECIES } from './species-catalog.js';
import { randomRange } from './seeded-random.js';

export function pickSpecies(rng, spotIndex, timeId, weather, lureId, lurePower, castDistance) {
  const pool = SPECIES.filter(s => s.spots.includes(spotIndex));
  const weighted = pool.map(s => {
    let w = [100, 55, 26, 10, 3.5][s.rarity];
    if (s.times.includes(timeId)) w *= 2.4; else w *= .18;
    if (s.lure === lureId) w *= 2.2;
    if (s.rarity >= 2) w *= weather.rare * (0.7 + lurePower * .45);
    if (castDistance > .72 && s.maxKg > 6) w *= 1.8;   // far casts reach big fish
    if (castDistance < .3 && s.maxKg > 10) w *= .25;    // giants do not hug the dock
    return { s, w };
  });
  let total = weighted.reduce((a, b) => a + b.w, 0), roll = rng() * total;
  for (const { s, w } of weighted) { roll -= w; if (roll <= 0) return s; }
  return weighted[0].s;
}
export function rollWeight(rng, species) {
  // Skew small: most fish are modest, trophies are earned.
  const t = Math.pow(rng(), 1.7);
  return species.minKg + t * (species.maxKg - species.minKg);
}
export function planBite(rng, weather, lurePower) {
  // 1-3 false nibbles to read, then the real take. Impatient hooks scare it off.
  const nibbles = 1 + Math.floor(rng() * 3);
  const events = [];
  let t = randomRange(rng, 1.6, 3.2) / (weather.bite * lurePower);
  for (let i = 0; i < nibbles; i++) { events.push({ at: t, kind: 'nibble' }); t += randomRange(rng, .9, 2.0); }
  events.push({ at: t, kind: 'take' });
  return events;
}
export function hookQuality(reactionSeconds) {
  if (reactionSeconds <= .28) return 'PERFECT HOOK';
  if (reactionSeconds <= .6) return 'Solid hook';
  return 'Late hook';
}
