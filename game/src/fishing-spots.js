// 8 named spots with escalating difficulty, 5 weathers, 4 times of day.
export const SPOTS = [
  { name:'Willow Pond', sub:'Calm first casts', unlock:0, difficulty:1, depth:'Shallow', hue:'#7fb069', sky:['#bfe3f0','#e8f4e0'], water:['#4a9e9e','#2a6d7d'], hill:'#5d8a5a', tree:'#3d6d3a' },
  { name:'Ember Creek', sub:'Trout in cold runs', unlock:0, difficulty:2, depth:'Shallow', hue:'#e08a4a', sky:['#f7d8a8','#fdeeda'], water:['#4a8a9e','#2a5d6d'], hill:'#8a6d4a', tree:'#5d7d3a' },
  { name:'Mirror Lake', sub:'Bass at first light', unlock:3, difficulty:3, depth:'Medium', hue:'#5ab0e8', sky:['#a8d4f0','#eaf6fd'], water:['#3d8ab0','#1e5d7d'], hill:'#4a7a6d', tree:'#2e5d4a' },
  { name:'Thorn Marsh', sub:'Pike hide in reeds', unlock:6, difficulty:4, depth:'Medium', hue:'#7a9a5a', sky:['#c8d8b8','#eef2dc'], water:['#4a7d6d','#2a5242'], hill:'#5a6d4a', tree:'#3a5232' },
  { name:'Aurora Falls', sub:'Ghost koi by moon', unlock:10, difficulty:5, depth:'Deep', hue:'#9a8ae8', sky:['#2a3560','#7a6ab0'], water:['#2a5d7d','#16364e'], hill:'#3a4468', tree:'#26304e' },
  { name:'Salt Pier', sub:'Harbour lights, rays', unlock:14, difficulty:6, depth:'Deep', hue:'#e8b04a', sky:['#f0a868','#fde0b8'], water:['#2e7a9e','#18506d'], hill:'#6d5a48', tree:'#4a3d32' },
  { name:'Coral Reach', sub:'Tuna beyond the reef', unlock:20, difficulty:7, depth:'Very deep', hue:'#3dc8b0', sky:['#8ad8e8','#e0f8f2'], water:['#1e9e9e','#0d5d6d'], hill:'#3a8a7a', tree:'#256d5a' },
  { name:'Storm Abyss', sub:'The Leviathan waits', unlock:26, difficulty:8, depth:'Abyss', hue:'#e85a5a', sky:['#1c2438','#4a3a58'], water:['#1c4258','#0a2436'], hill:'#2c3248', tree:'#1c2232' },
];
export const WEATHERS = [
  { id:'clear', name:'Clear', icon:'☀', bite:1.0, rare:1.0 },
  { id:'breeze', name:'Breeze', icon:'〰', bite:1.15, rare:1.1 },
  { id:'overcast', name:'Overcast', icon:'☁', bite:1.25, rare:1.2 },
  { id:'rain', name:'Rain', icon:'☂', bite:1.4, rare:1.45 },
  { id:'storm', name:'Storm', icon:'⚡', bite:1.2, rare:2.0 },
];
export const TIMES = [
  { id:'dawn', name:'Dawn', clock:'05:40' },
  { id:'day', name:'Day', clock:'11:20' },
  { id:'dusk', name:'Dusk', clock:'18:45' },
  { id:'night', name:'Night', clock:'22:30' },
];
export const LURES = [
  { id:'worm', name:'Worm', desc:'pond & bottom fish' },
  { id:'fly', name:'Fly', desc:'trout & surface takes' },
  { id:'spinner', name:'Spinner', desc:'predators chase flash' },
  { id:'jig', name:'Jig', desc:'deep reef & night' },
];
export function spotUnlocked(spot, speciesCaught) { return speciesCaught >= spot.unlock; }
