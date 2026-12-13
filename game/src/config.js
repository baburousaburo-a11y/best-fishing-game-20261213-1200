// Lantern Tide — shared constants and the lake's catalogue.
//
// Everything a designer might want to tune lives here: the canvas size, the
// shape of a fishing day, the fourteen species that live in the lake, the
// bait tin, and the little dockside shop. The engine (state.js) reads these
// tables; the painter (art.js / render.js) reads them too, so a species'
// colours, silhouette and price can never drift apart.

export const VIEW = {
  width: 1280,
  height: 720,
  horizon: 432, // y of the water surface; sky above, cutaway lake below
  dockDeck: 424, // y of the dock planks the angler stands on
  anglerX: 238, // where the angler's boots are
};

// A fishing day runs from first light to lantern time. Every cast costs
// clock minutes, so a day is roughly a dozen to sixteen honest casts.
export const DAY = {
  startMinute: 6 * 60, // 06:00
  endMinute: 20 * 60, // 20:00, then the log and shop open
  castMinutes: 34,
  missedMinutes: 16,
  quotaCoins: 620, // the day's target takings, shown in the HUD (a good day beats it)
};

export const RARITY = [
  { name: 'Common', color: '#b8c7c9', stars: 1 },
  { name: 'Uncommon', color: '#7fd08a', stars: 2 },
  { name: 'Rare', color: '#5fb6e8', stars: 3 },
  { name: 'Epic', color: '#c792ea', stars: 4 },
  { name: 'Legendary', color: '#ffc94d', stars: 5 },
];

// Species table. `depth` is where the fish likes to cruise (0 = just under
// the surface, 1 = down among the rocks), `hours` is its favourite window,
// `fight` scales the reeling minigame, and `pattern` picks the markings the
// painter draws. Weights are kilograms; value is coins per kilogram.
export const SPECIES = [
  { id: 'minnow', name: 'Moss Minnow', rarity: 0, kg: [0.05, 0.3], coinsPerKg: 26, depth: 0.25, hours: [6, 20], fight: 0.35, len: 46, deep: 0.32, pattern: 'plain', body: '#9db98a', belly: '#e6efc8', fin: '#6d8a5c', note: 'Bold for its size. Steals bait for sport.' },
  { id: 'perch', name: 'Sun Perch', rarity: 0, kg: [0.2, 0.9], coinsPerKg: 30, depth: 0.4, hours: [7, 18], fight: 0.55, len: 62, deep: 0.45, pattern: 'stripes', body: '#e8a33d', belly: '#f7e3ae', fin: '#c96f2e', note: 'Wears the morning on its flank.' },
  { id: 'dace', name: 'Pebble Dace', rarity: 0, kg: [0.15, 0.7], coinsPerKg: 28, depth: 0.55, hours: [6, 16], fight: 0.5, len: 58, deep: 0.36, pattern: 'spots', body: '#8fa3ad', belly: '#e8eef0', fin: '#5f7684', note: 'Silver as a skipped stone.' },
  { id: 'gudgeon', name: 'Copper Gudgeon', rarity: 0, kg: [0.2, 1.1], coinsPerKg: 32, depth: 0.8, hours: [8, 20], fight: 0.6, len: 66, deep: 0.4, pattern: 'spots', body: '#b0793f', belly: '#ecd9b0', fin: '#7d5226', note: 'Roots happily in the warm mud.' },
  { id: 'trout', name: 'Amber Trout', rarity: 1, kg: [0.6, 2.4], coinsPerKg: 44, depth: 0.35, hours: [6, 11], fight: 0.95, len: 84, deep: 0.4, pattern: 'spots', body: '#d98a4a', belly: '#f6dfba', fin: '#a85a2c', note: 'First to rise, first to refuse.' },
  { id: 'carp', name: 'Velvet Carp', rarity: 1, kg: [1.2, 4.5], coinsPerKg: 36, depth: 0.75, hours: [10, 19], fight: 1.05, len: 96, deep: 0.52, pattern: 'scales', body: '#a86b8a', belly: '#e9cdd8', fin: '#74445e', note: 'Slow, grand, and stronger than it looks.' },
  { id: 'bream', name: 'Lantern Bream', rarity: 1, kg: [0.8, 3.0], coinsPerKg: 40, depth: 0.6, hours: [15, 20], fight: 0.85, len: 88, deep: 0.58, pattern: 'plain', body: '#c9b458', belly: '#f2e6b8', fin: '#94802f', note: 'Catches the last light like a lamp.' },
  { id: 'pike', name: 'Mist Pike', rarity: 2, kg: [1.5, 6.0], coinsPerKg: 52, depth: 0.45, hours: [6, 10], fight: 1.45, len: 118, deep: 0.3, pattern: 'stripes', body: '#5d8a6e', belly: '#d9e8cf', fin: '#3c5f49', note: 'A green rumour with teeth.' },
  { id: 'koi', name: 'Ember Koi', rarity: 2, kg: [1.0, 3.8], coinsPerKg: 68, depth: 0.3, hours: [9, 17], fight: 1.1, len: 92, deep: 0.46, pattern: 'patches', body: '#f2ede2', belly: '#ffffff', fin: '#d84f35', note: 'Somebody’s escaped garden jewel.' },
  { id: 'catfish', name: 'Silt Catfish', rarity: 2, kg: [2.0, 8.0], coinsPerKg: 46, depth: 0.92, hours: [16, 20], fight: 1.5, len: 122, deep: 0.42, pattern: 'plain', body: '#5a5f7a', belly: '#b9bdd1', fin: '#3d4159', note: 'Whiskers first, opinions later.' },
  { id: 'sturgeon', name: 'Slate Sturgeon', rarity: 3, kg: [4.0, 14.0], coinsPerKg: 74, depth: 0.9, hours: [7, 14], fight: 1.9, len: 150, deep: 0.36, pattern: 'scales', body: '#6e7f8c', belly: '#cfd9de', fin: '#47565f', note: 'Older than the dock. Acts like it.' },
  { id: 'eel', name: 'Moon Eel', rarity: 3, kg: [0.8, 3.2], coinsPerKg: 88, depth: 0.7, hours: [17, 20], fight: 1.6, len: 138, deep: 0.2, pattern: 'glow', body: '#7a86c9', belly: '#d5dbff', fin: '#4c579e', note: 'Only bites when the lanterns are lit.' },
  { id: 'salmon', name: 'Cinder Salmon', rarity: 3, kg: [2.5, 9.0], coinsPerKg: 82, depth: 0.4, hours: [6, 9], fight: 2.0, len: 128, deep: 0.42, pattern: 'spots', body: '#c95f4a', belly: '#f3d3c2', fin: '#8c3a2a', note: 'Runs like the river is on fire.' },
  { id: 'king', name: 'Old King of the Deep', rarity: 4, kg: [9.0, 22.0], coinsPerKg: 130, depth: 0.85, hours: [6, 20], fight: 2.6, len: 178, deep: 0.5, pattern: 'glow', body: '#d9a441', belly: '#ffe9b0', fin: '#9c6f1f', note: 'The lake keeps one secret. This is it.' },
];

export const speciesById = (id) => SPECIES.find((s) => s.id === id);

// The bait tin. `pull` speeds up bites, `rare` tilts the species roll,
// `cost` is coins per cast once the free starter stock runs out.
export const BAITS = [
  { id: 'worm', name: 'Garden Worm', pull: 1.0, rare: 0.0, cost: 0, blurb: 'Honest and free.' },
  { id: 'corn', name: 'Sweet Corn', pull: 1.15, rare: 0.4, cost: 2, blurb: 'Carp cannot resist.' },
  { id: 'spinner', name: 'Copper Spinner', pull: 1.3, rare: 0.9, cost: 4, blurb: 'Flashes like a minnow.' },
  { id: 'glow', name: 'Glow Grub', pull: 1.45, rare: 1.6, cost: 7, blurb: 'For dusk and deep water.' },
];

// Dockside shop. Each item has three levels; prices are per level bought.
export const SHOP = [
  { id: 'rod', name: 'Willow Rod', icon: 'rod', prices: [60, 140, 300], blurb: 'Reel faster, tire fish sooner.' },
  { id: 'line', name: 'Braided Line', icon: 'line', prices: [50, 120, 260], blurb: 'Tension climbs more slowly.' },
  { id: 'creel', name: 'Bigger Creel', icon: 'creel', prices: [45, 110, 240], blurb: '+4 fish per day, each level.' },
  { id: 'lantern', name: 'Storm Lantern', icon: 'lantern', prices: [70, 160, 320], blurb: 'Dusk bites come quicker.' },
  { id: 'boots', name: 'Quiet Boots', icon: 'boots', prices: [40, 100, 220], blurb: 'Longer hook window.' },
  { id: 'charm', name: 'Lucky Charm', icon: 'charm', prices: [80, 190, 400], blurb: 'Rarer fish take an interest.' },
];

export const WEATHERS = {
  clear: { name: 'Clear', bite: 1.0, icon: 'sun' },
  breeze: { name: 'Breeze', bite: 1.12, icon: 'wind' },
  rain: { name: 'Soft Rain', bite: 1.3, icon: 'rain' },
  fog: { name: 'Lake Fog', bite: 0.88, icon: 'fog' },
};

export const TIPS = [
  'Hold to charge the cast, release to let it fly.',
  'Wait for the bobber to plunge — then strike!',
  'Ease off when the fish runs; reel when it rests.',
  'Dawn and dusk are the lake’s generous hours.',
  'Glow Grubs wake the deep-water rarities.',
  'A perfect hook starts the fight in your favour.',
];
