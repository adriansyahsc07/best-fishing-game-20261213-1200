// 24 quests. metric keys are read from lifetime stats in save-game state.
const Q = (name, metric, target, reward) => ({ name, metric, target, reward });
export const QUESTS = [
  Q('First Cast', 'casts', 1, 20), Q('Getting Wet', 'casts', 10, 40),
  Q('Cast Master', 'casts', 50, 120), Q('First Catch', 'catches', 1, 30),
  Q('Basket Filling', 'catches', 10, 80), Q('Half Century', 'catches', 50, 250),
  Q('Century Angler', 'catches', 100, 600), Q('Species Hunter I', 'species', 5, 100),
  Q('Species Hunter II', 'species', 12, 250), Q('Species Hunter III', 'species', 20, 500),
  Q('Species Hunter IV', 'species', 28, 900), Q('Complete Logbook', 'species', 36, 2000),
  Q('Heavy Hands', 'heaviest', 5, 120), Q('Monster Hauler', 'heaviest', 20, 400),
  Q('Leviathan Tamer', 'heaviest', 60, 1200), Q('Coin Earner', 'earned', 500, 100),
  Q('Coin Baron', 'earned', 2500, 400), Q('Perfect Hooks', 'perfectHooks', 5, 150),
  Q('Perfect Hooks II', 'perfectHooks', 20, 500), Q('Catch & Release', 'released', 10, 150),
  Q('Night Owl', 'nightCatches', 8, 200), Q('Storm Chaser', 'stormCatches', 5, 300),
  Q('Tournament Podium', 'tournaments', 1, 250), Q('Day Trip Winner', 'dayWins', 3, 350),
];
export function questProgress(quest, stats) {
  return Math.min(stats[quest.metric] || 0, quest.target);
}
export function questComplete(quest, stats) {
  return (stats[quest.metric] || 0) >= quest.target;
}
