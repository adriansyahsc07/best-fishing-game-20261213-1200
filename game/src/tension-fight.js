// The tension fight: reel to gain line, ease off when the fish runs or jumps.
// Green zone drains stamina; red zone strains the line toward a snap; slack lets it flee.
import { clamp } from './seeded-random.js';

export function startFight(species, kg, castDistance, linePower) {
  const heft = .55 + Math.min(1.6, kg / Math.max(1, species.maxKg)) ;
  return {
    species, kg,
    distance: .45 + castDistance * .55,       // 0 = at the dock, 1 = far water
    stamina: species.fight * heft * 9,
    maxStamina: species.fight * heft * 9,
    tension: .35, strain: 0, slack: 0,
    runTimer: 1.2, running: 0, jumping: 0, fishX: .72, fishDir: -1,
    zoneWidth: .34 * linePower / (1 + species.fight * .09),
  };
}
export function stepFight(fight, dt, reeling, reelPower, rng) {
  const sp = fight.species;
  fight.runTimer -= dt;
  if (fight.runTimer <= 0) {
    fight.running = .7 + rng() * .9;
    fight.runTimer = 1.6 + rng() * 2.2 - Math.min(.8, sp.fight * .15);
    if (rng() < .38) fight.jumping = .85;
  }
  if (fight.running > 0) fight.running -= dt;
  if (fight.jumping > 0) fight.jumping -= dt;
  const surge = fight.running > 0 ? 1 : 0;
  const jumpSurge = fight.jumping > 0 ? .55 : 0;
  if (reeling) {
    fight.tension += dt * (.55 + surge * .75 + jumpSurge + sp.fight * .07);
    fight.distance -= dt * .085 * reelPower * (fight.jumping > 0 ? .35 : 1);
  } else {
    fight.tension -= dt * .85;
    fight.distance += dt * (.028 + surge * .075) * (0.7 + sp.fight * .22);
  }
  fight.tension = clamp(fight.tension, 0, 1.15);
  fight.distance = clamp(fight.distance, 0, 1.12);
  const greenLow = .42 - fight.zoneWidth / 2, greenHigh = .42 + fight.zoneWidth / 2;
  const inGreen = fight.tension >= greenLow && fight.tension <= greenHigh;
  if (inGreen && reeling) fight.stamina -= dt * (1.5 + reelPower);
  else if (inGreen) fight.stamina -= dt * .55;
  if (fight.tension > .92) fight.strain += dt; else fight.strain = Math.max(0, fight.strain - dt * 1.6);
  if (fight.tension < .1) fight.slack += dt; else fight.slack = Math.max(0, fight.slack - dt * 2);
  fight.fishX += fight.fishDir * dt * (surge ? .16 : .045);
  if (fight.fishX > .93) fight.fishDir = -1;
  if (fight.fishX < .34) fight.fishDir = 1;
  if (fight.strain > .85) return 'snapped';
  if (fight.slack > 1.6) return 'escaped';
  if (fight.distance >= 1.1) return 'escaped';
  if (fight.distance <= .02 || fight.stamina <= 0) return 'landed';
  return inGreen ? 'green' : 'fighting';
}
export function tensionZone(fight) {
  return { low: .42 - fight.zoneWidth / 2, high: .42 + fight.zoneWidth / 2 };
}
