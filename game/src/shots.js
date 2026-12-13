// Lantern Tide — deterministic screenshot poses behind ?shot=…
//
// Each pose arranges a real game state (no mock rendering): a dawn cast
// with a fish circling the bobber, a golden-hour fight with the fish
// leaping on the line, a dusk catch card with the creel counted beside it,
// and the lantern-lit log showing what the day was worth. The clock in
// each pose is frozen at a flattering hour and the animation time is
// fixed, so the same seed always produces the same frame.

import { SPECIES, VIEW, speciesById } from './config.js';

function giveCatch(game, speciesId, kg, minute) {
  const species = speciesById(speciesId);
  const value = Math.max(3, Math.round(kg * species.coinsPerKg));
  const record = { species, kg, value, minute };
  game.state.creel.push(record);
  game.state.dayLog.push(record);
  const entry = game.state.collection[speciesId] || { count: 0, bestKg: 0 };
  entry.count += 1;
  entry.bestKg = Math.max(entry.bestKg, kg);
  game.state.collection[speciesId] = entry;
  return record;
}

function seedCollection(game) {
  // A well-thumbed species log: most fish found, the rarest still “? ? ?”.
  const found = [
    ['minnow', 0.24, 9], ['perch', 0.81, 7], ['dace', 0.62, 5], ['gudgeon', 1.02, 4],
    ['trout', 2.1, 6], ['carp', 4.2, 3], ['bream', 2.7, 4], ['pike', 5.4, 2],
    ['koi', 3.4, 2], ['catfish', 6.8, 1], ['eel', 2.6, 1], ['salmon', 7.9, 1],
  ];
  for (const [id, kg, count] of found) {
    game.state.collection[id] = { count, bestKg: kg };
  }
}

export function stageShot(name, game) {
  const s = game.state;
  s.toast = '';
  s.toastTimer = 0;
  s.time = 12.4;
  seedCollection(game);

  if (name === 'reel') {
    // Golden afternoon, a Mist Pike thrashing half out of the water.
    s.day = 2;
    s.minute = 16 * 60 + 35;
    s.weather = 'breeze';
    s.coins = 186;
    s.baitIdx = 2;
    s.combo = 2;
    giveCatch(game, 'trout', 1.84, 15 * 60 + 52);
    giveCatch(game, 'perch', 0.72, 16 * 60 + 8);
    giveCatch(game, 'bream', 2.35, 16 * 60 + 21);
    const pike = speciesById('pike');
    s.phase = 'reel';
    s.bobber.x = 940;
    s.hooked = {
      species: pike, kg: 4.62, value: 240,
      distance: 0.42, startDistance: 0.85,
      stamina: 0.62, maxStamina: 1.45,
      tension: 74, danger: 0, mode: 'thrash', modeTimer: 9,
      x: 668, y: VIEW.horizon - 62, leap: 0.5, perfect: true,
    };
    s.stats.caught = 11;
    s.stats.escaped = 2;
    s.stats.perfect = 4;
    s.ripples.push({ x: 668, y: VIEW.horizon + 6, r: 34, max: 90, a: 0.8 });
    s.ripples.push({ x: 940, y: VIEW.horizon + 5, r: 16, max: 60, a: 0.6 });
    for (let i = 0; i < 26; i += 1) {
      s.particles.push({
        x: 668 + Math.sin(i * 2.4) * 52, y: VIEW.horizon - 12 - (i % 7) * 13,
        vx: 0, vy: 0, life: 0.7, maxLife: 0.8, size: 2.4 + (i % 3), color: '#e8f8ff', gravity: 0,
      });
    }
    s.toast = 'Mist Pike on the line! Hold to reel, ease off when it runs.';
    s.toastTimer = 4;
    return;
  }

  if (name === 'catch') {
    // Dusk, and the Ember Koi finally took the Glow Grub.
    s.day = 3;
    s.minute = 18 * 60 + 47;
    s.weather = 'clear';
    s.coins = 264;
    s.baitIdx = 3;
    s.combo = 3;
    giveCatch(game, 'perch', 0.66, 17 * 60 + 20);
    giveCatch(game, 'trout', 1.92, 17 * 60 + 54);
    giveCatch(game, 'carp', 3.87, 18 * 60 + 13);
    giveCatch(game, 'bream', 2.41, 18 * 60 + 31);
    const koi = speciesById('koi');
    s.phase = 'catch';
    s.hooked = { species: koi, kg: 3.36, value: 246 };
    s.lastCatch = { species: koi, kg: 3.36, value: 246, perfect: true, counted: false };
    s.stats.caught = 18;
    s.stats.escaped = 3;
    s.stats.perfect = 6;
    s.ripples.push({ x: 392, y: VIEW.horizon + 6, r: 42, max: 100, a: 0.8 });
    for (let i = 0; i < 30; i += 1) {
      s.particles.push({
        x: 392 + Math.sin(i * 1.7) * 74, y: VIEW.horizon - 60 - (i % 9) * 15,
        vx: 0, vy: 0, life: 0.9, maxLife: 1.1, size: 2.2 + (i % 3), color: '#ffd75e', gravity: 0,
      });
    }
    return;
  }

  if (name === 'log') {
    // Lantern time: the tally, the species log and the shop, all at once.
    s.day = 3;
    s.minute = 20 * 60;
    s.weather = 'clear';
    s.coins = 312;
    s.baitIdx = 3;
    s.upgrades = { rod: 1, line: 1, creel: 1, lantern: 1, boots: 0, charm: 0 };
    const todays = [
      ['trout', 1.92, 6 * 60 + 48], ['perch', 0.74, 7 * 60 + 22], ['pike', 4.62, 8 * 60 + 5],
      ['dace', 0.58, 9 * 60 + 40], ['koi', 3.36, 11 * 60 + 15], ['carp', 4.05, 13 * 60 + 2],
      ['bream', 2.41, 15 * 60 + 47], ['catfish', 6.24, 17 * 60 + 36], ['eel', 2.18, 19 * 60 + 12],
    ];
    for (const [id, kg, minute] of todays) giveCatch(game, id, kg, minute);
    s.stats.caught = 21;
    s.stats.escaped = 4;
    s.stats.perfect = 7;
    s.stats.bestKg = 6.24;
    s.stats.bestName = 'Silt Catfish';
    s.phase = 'log';
    s.overlay = 'log';
    s.dayOver = true;
    return;
  }

  // Default 'cast': first light, line in the water, an Amber Trout rising
  // to inspect the bobber while the lake wakes up around it.
  s.day = 1;
  s.minute = 6 * 60 + 52;
  s.weather = 'clear';
  s.coins = 58;
  s.baitIdx = 0;
  giveCatch(game, 'perch', 0.58, 6 * 60 + 21);
  giveCatch(game, 'minnow', 0.19, 6 * 60 + 38);
  s.phase = 'wait';
  s.aimX = 856;
  s.bobber.x = 856;
  s.bobber.dip = 0.35;
  const trout = speciesById('trout');
  s.curious = { species: trout, x: 788, y: VIEW.horizon + 52, dir: 1, phase: 2.1, scale: 1.05 };
  s.waitTimer = 2.4;
  s.ripples.push({ x: 856, y: VIEW.horizon + 6, r: 30, max: 84, a: 0.8 });
  s.ripples.push({ x: 856, y: VIEW.horizon + 6, r: 13, max: 52, a: 0.7 });
  s.stats.caught = 2;
  s.stats.perfect = 1;
  s.toast = 'Something amber is rising to your bobber…';
  s.toastTimer = 4;
  void SPECIES;
}
