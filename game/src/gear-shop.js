// Gear tiers that measurably change cast distance, hook window and fight control.
export const GEAR = {
  rod: [
    { name:'Bamboo Rod', price:0, power:1.0, desc:'cast ×1.0' },
    { name:'Carbon Rod', price:180, power:1.18, desc:'cast ×1.18' },
    { name:'Tidewright Rod', price:650, power:1.38, desc:'cast ×1.38' },
    { name:'Leviathan Rod', price:1800, power:1.62, desc:'cast ×1.62' },
  ],
  reel: [
    { name:'Wooden Reel', price:0, power:1.0, desc:'reel ×1.0' },
    { name:'Brass Reel', price:150, power:1.25, desc:'reel ×1.25' },
    { name:'Turbo Reel', price:550, power:1.55, desc:'reel ×1.55' },
    { name:'Abyss Reel', price:1500, power:1.95, desc:'reel ×1.95' },
  ],
  line: [
    { name:'Hemp Line', price:0, power:1.0, desc:'tension zone ×1.0' },
    { name:'Silk Line', price:120, power:1.2, desc:'tension zone ×1.2' },
    { name:'Steel Line', price:480, power:1.45, desc:'tension zone ×1.45' },
    { name:'Storm Line', price:1300, power:1.75, desc:'tension zone ×1.75' },
  ],
  lure: [
    { name:'Plain Lures', price:0, power:1.0, desc:'bite ×1.0' },
    { name:'Painted Lures', price:200, power:1.2, desc:'bite ×1.2, rarer' },
    { name:'Glow Lures', price:700, power:1.45, desc:'bite ×1.45, rarer' },
    { name:'Mythic Lures', price:2000, power:1.75, desc:'bite ×1.75, rarest' },
  ],
};
export const GEAR_KINDS = ['rod', 'reel', 'line', 'lure'];
export function gearPower(owned, kind) { return GEAR[kind][owned[kind]].power; }
