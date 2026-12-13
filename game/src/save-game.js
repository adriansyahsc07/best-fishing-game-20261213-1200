// localStorage persistence for coins, gear, logbook, quests and lifetime stats.
const KEY = 'tidewright-save-v1';
export function freshSave() {
  return {
    coins: 120, gear: { rod: 0, reel: 0, line: 0, lure: 0 },
    log: {}, claimedQuests: [],
    stats: { casts: 0, catches: 0, species: 0, heaviest: 0, earned: 0,
      perfectHooks: 0, released: 0, nightCatches: 0, stormCatches: 0,
      tournaments: 0, dayWins: 0 },
  };
}
export function loadSave() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return freshSave();
    const parsed = JSON.parse(raw), base = freshSave();
    return { ...base, ...parsed, gear: { ...base.gear, ...parsed.gear },
      stats: { ...base.stats, ...parsed.stats } };
  } catch { return freshSave(); }
}
export function storeSave(save) {
  try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* private mode */ }
}
export function recordCatch(save, species, kg) {
  const entry = save.log[species.id] || { count: 0, bestKg: 0 };
  const isNew = entry.count === 0;
  entry.count += 1; entry.bestKg = Math.max(entry.bestKg, kg);
  save.log[species.id] = entry;
  save.stats.catches += 1;
  save.stats.species = Object.keys(save.log).length;
  save.stats.heaviest = Math.max(save.stats.heaviest, kg);
  return isNew;
}
