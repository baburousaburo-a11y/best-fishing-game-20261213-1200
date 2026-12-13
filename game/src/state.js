// Lantern Tide — the rules of the lake, with no drawing and no browser.
//
// One state object walks through the phases of a cast:
//
//   aim ──hold──▶ charge ──release──▶ cast ──splash──▶ wait ──▶ bite
//    ▲                                                    │        │ strike
//    │                                                    │        ▼
//    └──────────── catch card ◀── distance 0 ── reel ◀────┘
//    └──────────── escaped / snapped / spooked (from wait, bite, reel)
//
// The clock only moves when a cast resolves, which keeps a day readable:
// you always know how many casts of light you have left. Ambient fish,
// ripples and particles also live here so the painter stays a pure
// function of state plus a clock.

import { BAITS, DAY, SHOP, SPECIES, TIPS, VIEW, WEATHERS, speciesById } from './config.js';

const RARITY_WEIGHT = [100, 44, 17, 5.5, 0.8];
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const lerp = (a, b, t) => a + (b - a) * t;

export function formatClock(minute) {
  const h = Math.floor(minute / 60);
  const m = Math.floor(minute % 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function createGame(random) {
  const state = {
    phase: 'aim', // aim | charge | cast | wait | bite | reel | catch | log
    overlay: null, // null | 'log' | 'help'
    paused: false,
    time: 0,
    day: 1,
    minute: DAY.startMinute,
    weather: 'clear',
    coins: 40,
    baitIdx: 0,
    aimX: 820,
    power: 0,
    powerDir: 1,
    bobber: { x: 820, y: VIEW.horizon, dip: 0 },
    lure: { x: 0, y: 0, t: 0, fromX: 0, fromY: 0, toX: 0 },
    waitTimer: 0,
    nibbleTimer: 0,
    biteTimer: 0,
    biteAt: 0,
    curious: null, // the fish edging toward the bobber while waiting
    hooked: null, // the fish on the line during reel / catch
    lastCatch: null,
    creel: [],
    dayLog: [], // every catch kept today, sold or not
    collection: {}, // speciesId -> { count, bestKg }
    upgrades: { rod: 0, line: 0, creel: 0, lantern: 0, boots: 0, charm: 0 },
    combo: 0,
    toast: '',
    toastTimer: 0,
    events: [], // sound cues for main.js to drain: 'cast', 'splash', ...
    ripples: [],
    particles: [],
    floaters: [],
    ambient: [],
    stats: { casts: 0, caught: 0, escaped: 0, perfect: 0, earned: 0, bestKg: 0, bestName: '' },
    dayEarned: 0,
    soldToday: false,
    shake: 0,
  };

  // ---- derived values -----------------------------------------------------
  const bait = () => BAITS[state.baitIdx];
  const creelCap = () => 8 + state.upgrades.creel * 4;
  const quota = () => DAY.quotaCoins + (state.day - 1) * 160;
  const creelValue = () => state.creel.reduce((sum, f) => sum + f.value, 0);
  const hour = () => state.minute / 60;
  const isDusk = () => hour() >= 17.5 || hour() < 7;

  function say(text, seconds = 3.2) {
    state.toast = text;
    state.toastTimer = seconds;
  }
  function cue(name) {
    state.events.push(name);
  }
  function ripple(x, y, big = false) {
    state.ripples.push({ x, y, r: big ? 8 : 4, max: big ? 74 : 42, a: 0.85 });
  }
  function splash(x, y, count, color = '#dff4ff') {
    for (let i = 0; i < count; i += 1) {
      state.particles.push({
        x, y,
        vx: random.range(-90, 90), vy: random.range(-230, -60),
        life: random.range(0.35, 0.8), maxLife: 0.8, size: random.range(1.6, 3.6), color, gravity: 620,
      });
    }
  }
  function sparkle(x, y, count, color) {
    for (let i = 0; i < count; i += 1) {
      state.particles.push({
        x: x + random.range(-40, 40), y: y + random.range(-30, 30),
        vx: random.range(-26, 26), vy: random.range(-70, -18),
        life: random.range(0.5, 1.2), maxLife: 1.2, size: random.range(1.6, 3.2), color, gravity: -30,
      });
    }
  }
  function floater(x, y, text, color = '#ffe9a8') {
    state.floaters.push({ x, y, text, color, life: 1.7 });
  }

  // ---- the lake's residents ----------------------------------------------
  function spawnAmbient() {
    state.ambient = [];
    const ids = ['perch', 'dace', 'minnow', 'trout', 'carp', 'bream', 'koi', 'pike', 'gudgeon', 'catfish'];
    for (let i = 0; i < ids.length; i += 1) {
      const sp = speciesById(ids[i]);
      state.ambient.push({
        species: sp,
        x: random.range(430, 1240),
        y: VIEW.horizon + 34 + sp.depth * 210 + random.range(-16, 16),
        dir: random.chance(0.5) ? 1 : -1,
        speed: random.range(14, 34),
        scale: random.range(0.55, 0.95),
        phase: random.range(0, Math.PI * 2),
      });
    }
  }

  function rollWeather() {
    const r = random();
    state.weather = r < 0.46 ? 'clear' : r < 0.68 ? 'breeze' : r < 0.86 ? 'rain' : 'fog';
  }

  // Which fish takes the bait? Rarity is the base rate; the hour, the cast
  // depth (farther = deeper), the bait and the lucky charm all lean on it.
  function rollSpecies() {
    const castDepth = clamp((state.bobber.x - 430) / 780, 0, 1);
    const charm = 1 + state.upgrades.charm * 0.35;
    let total = 0;
    const weights = SPECIES.map((sp) => {
      let w = RARITY_WEIGHT[sp.rarity];
      w *= Math.pow(1 + bait().rare * 0.55, sp.rarity);
      w *= Math.pow(charm, sp.rarity);
      const inHours = hour() >= sp.hours[0] && hour() <= sp.hours[1];
      w *= inHours ? 1.7 : 0.32;
      const depthGap = sp.depth - castDepth;
      w *= Math.exp(-(depthGap * depthGap) / 0.09);
      if (sp.id === 'king' && state.day < 2 && !state.collection.king) w *= 0.4;
      total += w;
      return w;
    });
    let roll = random() * total;
    for (let i = 0; i < SPECIES.length; i += 1) {
      roll -= weights[i];
      if (roll <= 0) return SPECIES[i];
    }
    return SPECIES[0];
  }

  function makeFish(species) {
    const kg = lerp(species.kg[0], species.kg[1], Math.pow(random.bell(), 1.25));
    const comboBonus = 1 + Math.min(state.combo, 5) * 0.06;
    const value = Math.max(3, Math.round(kg * species.coinsPerKg * comboBonus));
    return { species, kg, value };
  }

  // ---- clock ---------------------------------------------------------------
  function advanceClock(minutes) {
    state.minute += minutes;
    if (state.minute >= DAY.endMinute && state.phase !== 'log') {
      state.minute = DAY.endMinute;
      openLog(true);
    }
  }

  function openLog(dayOver = false) {
    state.phase = 'log';
    state.overlay = 'log';
    state.dayOver = dayOver;
    if (dayOver) say('Lantern time. The day’s catch is tallied below.', 5);
  }

  // ---- casting -------------------------------------------------------------
  function beginCharge() {
    if (state.phase !== 'aim' || state.overlay) return;
    state.phase = 'charge';
    state.power = 0;
    state.powerDir = 1;
    cue('charge');
  }

  function releaseCast() {
    if (state.phase !== 'charge') return;
    const cost = bait().cost;
    if (cost > 0 && state.coins < cost) {
      state.baitIdx = 0;
      say('Out of coins for that bait — back to garden worms.');
    } else {
      state.coins -= cost;
    }
    // Power decides distance; the aim marker is where a full, honest cast
    // would land, so short power falls short of it and over-power sails past.
    const reach = 430 + state.power * 790;
    const target = clamp(lerp(reach, state.aimX, 0.35) + random.range(-14, 14), 445, 1235);
    state.lure = {
      x: 318, y: 300, t: 0, fromX: 318, fromY: 300, toX: target,
      flight: 0.85 + state.power * 0.35,
    };
    state.phase = 'cast';
    state.stats.casts += 1;
    cue('cast');
  }

  function landLure() {
    state.bobber.x = state.lure.toX;
    state.bobber.y = VIEW.horizon + 2;
    state.bobber.dip = 0;
    state.phase = 'wait';
    const weatherBite = WEATHERS[state.weather].bite;
    const lanternBonus = isDusk() ? 1 + state.upgrades.lantern * 0.22 : 1;
    const golden = (hour() < 9 || hour() > 16.5) ? 1.35 : 1;
    const rate = bait().pull * weatherBite * lanternBonus * golden;
    state.waitTimer = random.range(2.6, 6.4) / rate;
    state.nibbleTimer = random.range(0.9, 1.8);
    const species = rollSpecies();
    state.curious = {
      species,
      x: clamp(state.bobber.x + random.range(190, 320) * (random.chance(0.5) ? 1 : -1), 450, 1250),
      y: VIEW.horizon + 40 + species.depth * 200,
      phase: random.range(0, 6),
      scale: 0.9,
    };
    ripple(state.bobber.x, VIEW.horizon + 4, true);
    splash(state.bobber.x, VIEW.horizon, 16);
    cue('splash');
  }

  function spook(reason) {
    state.combo = 0;
    state.curious = null;
    state.phase = 'aim';
    say(reason);
    cue('spook');
    advanceClock(DAY.missedMinutes);
  }

  // ---- the strike ------------------------------------------------------------
  function strike() {
    if (state.phase === 'wait') {
      // Struck at shadows: the curious fish bolts, unless quiet boots save you.
      if (random.chance(0.25 + state.upgrades.boots * 0.18)) {
        say('Too soon — but the fish only circles, unimpressed.');
        state.waitTimer = Math.max(state.waitTimer, random.range(1.6, 3));
        cue('nibble');
      } else {
        splash(state.bobber.x, VIEW.horizon, 10);
        spook('Too soon! The shadow darts away.');
      }
      return;
    }
    if (state.phase !== 'bite') return;
    const species = state.curious.species;
    const fish = makeFish(species);
    const perfect = state.biteTimer > state.biteWindow - 0.28;
    if (perfect) {
      state.combo += 1;
      state.stats.perfect += 1;
      floater(state.bobber.x, VIEW.horizon - 64, `PERFECT HOOK ×${state.combo}`, '#ffd75e');
      cue('perfect');
    } else {
      state.combo = 0;
      cue('hook');
    }
    state.hooked = {
      ...fish,
      distance: clamp((state.bobber.x - 360) / 820, 0.28, 1),
      startDistance: clamp((state.bobber.x - 360) / 820, 0.28, 1),
      stamina: (0.65 + species.fight * 0.55) * (perfect ? 0.72 : 1),
      maxStamina: 0.65 + species.fight * 0.55,
      tension: 34,
      danger: 0,
      mode: 'rest',
      modeTimer: random.range(0.9, 1.6),
      x: state.bobber.x,
      y: VIEW.horizon + 40 + species.depth * 190,
      leap: 0,
      perfect,
    };
    state.curious = null;
    state.phase = 'reel';
    splash(state.bobber.x, VIEW.horizon, 22);
    ripple(state.bobber.x, VIEW.horizon + 4, true);
    say(`${species.name} on the line! Hold to reel, ease off when it runs.`, 3.6);
  }

  // ---- reeling ---------------------------------------------------------------
  function updateReel(dt, holding) {
    const h = state.hooked;
    const sp = h.species;
    h.modeTimer -= dt;
    if (h.modeTimer <= 0) {
      const tired = h.stamina <= 0;
      const roll = random();
      h.mode = tired ? (roll < 0.72 ? 'rest' : 'thrash')
        : roll < 0.42 ? 'rest' : roll < 0.76 ? 'run' : 'thrash';
      h.modeTimer = h.mode === 'rest' ? random.range(0.9, 1.9) : random.range(0.7, 1.4);
      if (h.mode === 'run') cue('run');
      if (h.mode === 'thrash' && h.distance < 0.55) h.leap = 1;
    }
    const rodPower = 1 + state.upgrades.rod * 0.22;
    const lineGrip = 1 + state.upgrades.line * 0.3;
    const tiredBoost = h.stamina <= 0 ? 1.75 : 1;
    if (holding) {
      const gain = (h.mode === 'rest' ? 0.105 : h.mode === 'thrash' ? 0.055 : 0.02)
        * rodPower * tiredBoost / (0.7 + sp.fight * 0.45);
      h.distance -= gain * dt;
      const climb = (h.mode === 'run' ? 40 : h.mode === 'thrash' ? 27 : 11) * sp.fight / lineGrip;
      h.tension += climb * dt;
      if (h.tension > 32 && h.tension < 88) h.stamina -= dt * 0.16 * rodPower;
      if (random.chance(dt * 7)) cue('reel');
    } else {
      h.tension -= 34 * dt;
      const pull = (h.mode === 'run' ? 0.052 : h.mode === 'thrash' ? 0.026 : 0.004) * sp.fight;
      h.distance += pull * dt * (h.stamina <= 0 ? 0.35 : 1);
    }
    h.stamina = Math.max(0, h.stamina - dt * 0.012);
    h.tension = clamp(h.tension, 0, 112);
    if (h.tension >= 100) {
      h.danger += dt;
      state.shake = Math.max(state.shake, 3);
      if (h.danger > 0.55) return escapeFish('The line sang… and snapped. It’s gone.');
    } else {
      h.danger = Math.max(0, h.danger - dt * 1.6);
    }
    if (h.distance >= 1.18) return escapeFish('Spooled! The fish takes the whole lake with it.');
    // Where the fish is drawn: pulled toward the dock as distance falls.
    const targetX = lerp(372, state.bobber.x, clamp(h.distance, 0, 1));
    h.x = lerp(h.x, targetX + Math.sin(state.time * 3.1) * (h.mode === 'thrash' ? 26 : 8), dt * 5);
    const baseY = VIEW.horizon + 36 + sp.depth * 185 * clamp(h.distance + 0.25, 0, 1);
    h.leap = Math.max(0, h.leap - dt * 1.5);
    const leapY = Math.sin(clamp(h.leap, 0, 1) * Math.PI) * 118;
    h.y = lerp(h.y, baseY - leapY, dt * 6);
    if (h.leap > 0.45 && h.leap < 0.55 && random.chance(dt * 20)) splash(h.x, VIEW.horizon, 12);
    if (h.distance <= 0.015) landFish();
  }

  function escapeFish(reason) {
    state.stats.escaped += 1;
    state.combo = 0;
    splash(state.hooked.x, VIEW.horizon, 26);
    ripple(state.hooked.x, VIEW.horizon + 4, true);
    state.hooked = null;
    state.phase = 'aim';
    say(reason);
    cue('escape');
    advanceClock(DAY.castMinutes);
  }

  function landFish() {
    const h = state.hooked;
    state.lastCatch = { species: h.species, kg: h.kg, value: h.value, perfect: h.perfect, counted: false };
    state.phase = 'catch';
    state.stats.caught += 1;
    splash(360, VIEW.horizon, 30, '#ffe9a8');
    sparkle(360, VIEW.horizon - 90, h.species.rarity >= 2 ? 34 : 16, '#ffd75e');
    cue(h.species.rarity >= 3 ? 'fanfare' : 'catch');
    if (h.kg > state.stats.bestKg) {
      state.stats.bestKg = h.kg;
      state.stats.bestName = h.species.name;
    }
  }

  // ---- catch card decisions ---------------------------------------------------
  function keepCatch() {
    if (state.phase !== 'catch' || !state.lastCatch) return false;
    if (state.creel.length >= creelCap()) {
      say('The creel is full! Sell at the log (L) or release this one (R).', 4);
      cue('deny');
      return false;
    }
    const c = state.lastCatch;
    c.counted = true;
    const record = { species: c.species, kg: c.kg, value: c.value, minute: state.minute };
    state.creel.push(record);
    state.dayLog.push(record);
    const entry = state.collection[c.species.id] || { count: 0, bestKg: 0 };
    entry.count += 1;
    entry.bestKg = Math.max(entry.bestKg, c.kg);
    state.collection[c.species.id] = entry;
    floater(360, VIEW.horizon - 130, `+1 in the creel · ${state.creel.length}/${creelCap()}`, '#b6f2c0');
    cue('keep');
    finishCatch();
    return true;
  }

  function releaseCatch() {
    if (state.phase !== 'catch' || !state.lastCatch) return;
    const c = state.lastCatch;
    const thanks = Math.max(2, Math.round(c.value * 0.15));
    state.coins += thanks;
    floater(360, VIEW.horizon - 130, `Released · +${thanks} goodwill`, '#a8dcff');
    splash(380, VIEW.horizon, 18);
    cue('release');
    finishCatch();
  }

  function finishCatch() {
    state.hooked = null;
    state.phase = 'aim';
    // Now and then the lake offers a little advice between casts.
    if (random.chance(0.22)) say(random.pick(TIPS), 3.6);
    advanceClock(DAY.castMinutes);
  }

  // ---- shop & log ---------------------------------------------------------------
  function sellAll() {
    if (state.creel.length === 0) {
      say('The creel is empty — nothing to sell yet.');
      cue('deny');
      return 0;
    }
    const total = creelValue();
    state.coins += total;
    state.dayEarned += total;
    state.stats.earned += total;
    state.soldToday = true;
    floater(640, 150, `Sold for ${total} coins`, '#ffd75e');
    state.creel = [];
    cue('sell');
    say(`The day’s catch fetched ${total} coins.`);
    return total;
  }

  function buy(itemId) {
    const item = SHOP.find((s) => s.id === itemId);
    if (!item) return false;
    const level = state.upgrades[itemId];
    if (level >= item.prices.length) {
      say(`${item.name} is already the finest on the lake.`);
      cue('deny');
      return false;
    }
    const price = item.prices[level];
    if (state.coins < price) {
      say(`${item.name} costs ${price} — you have ${state.coins}. Fish more!`);
      cue('deny');
      return false;
    }
    state.coins -= price;
    state.upgrades[itemId] += 1;
    cue('buy');
    say(`${item.name} level ${level + 1} is yours.`);
    return true;
  }

  function nextDay() {
    if (state.creel.length > 0) sellAll();
    state.day += 1;
    state.minute = DAY.startMinute;
    state.dayLog = [];
    state.dayEarned = 0;
    state.soldToday = false;
    state.combo = 0;
    state.phase = 'aim';
    state.overlay = null;
    state.dayOver = false;
    rollWeather();
    spawnAmbient();
    say(`Day ${state.day}. ${WEATHERS[state.weather].name} over the lake — quota ${quota()} coins.`, 4.5);
    cue('dawn');
  }

  function cycleBait(dir = 1) {
    state.baitIdx = (state.baitIdx + dir + BAITS.length) % BAITS.length;
    say(`${bait().name} on the hook. ${bait().blurb}`, 2.4);
    cue('bait');
  }

  // ---- per-frame update -----------------------------------------------------------
  function update(dt, input = {}) {
    if (state.paused) return;
    state.time += dt;
    state.toastTimer = Math.max(0, state.toastTimer - dt);
    state.shake = Math.max(0, state.shake - dt * 14);

    // Ambient fish always cruise, whatever the angler is doing.
    for (const f of state.ambient) {
      f.x += f.dir * f.speed * dt;
      f.phase += dt * 2.4;
      if (f.x > 1300) { f.x = 1300; f.dir = -1; }
      if (f.x < 415) { f.x = 415; f.dir = 1; }
    }
    for (const r of state.ripples) { r.r += dt * 46; r.a = 0.85 * (1 - r.r / r.max); }
    state.ripples = state.ripples.filter((r) => r.r < r.max);
    for (const p of state.particles) {
      p.life -= dt;
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    state.particles = state.particles.filter((p) => p.life > 0);
    for (const f of state.floaters) { f.life -= dt; f.y -= dt * 34; }
    state.floaters = state.floaters.filter((f) => f.life > 0);

    if (state.overlay) return; // log/help freeze the cast, not the lake

    if (state.phase === 'aim' || state.phase === 'charge') {
      if (typeof input.aimX === 'number') state.aimX = clamp(input.aimX, 455, 1225);
      if (input.aimDelta) state.aimX = clamp(state.aimX + input.aimDelta * dt * 520, 455, 1225);
    }

    switch (state.phase) {
      case 'charge': {
        state.power += state.powerDir * dt * 0.85;
        if (state.power >= 1) { state.power = 1; state.powerDir = -1; }
        if (state.power <= 0) { state.power = 0; state.powerDir = 1; }
        break;
      }
      case 'cast': {
        const lure = state.lure;
        lure.t += dt / lure.flight;
        const t = clamp(lure.t, 0, 1);
        lure.x = lerp(lure.fromX, lure.toX, t);
        lure.y = lerp(lure.fromY, VIEW.horizon + 2, t) - Math.sin(t * Math.PI) * 190;
        if (lure.t >= 1) landLure();
        break;
      }
      case 'wait': {
        state.waitTimer -= dt;
        state.nibbleTimer -= dt;
        const c = state.curious;
        if (c) {
          // The curious fish spirals in toward the bobber, closer as the
          // bite approaches, so waiting is something you can watch.
          const closeness = clamp(1 - state.waitTimer / 5, 0, 1);
          const orbit = 150 * (1 - closeness) + 26;
          const a = state.time * 0.9 + c.phase;
          const tx = state.bobber.x + Math.cos(a) * orbit;
          const ty = VIEW.horizon + 30 + c.species.depth * 150 * (1 - closeness * 0.75) + Math.sin(a * 1.7) * 9;
          c.x = lerp(c.x, tx, dt * 2.2);
          c.y = lerp(c.y, ty, dt * 2.2);
          c.dir = tx >= c.x ? 1 : -1;
        }
        state.bobber.dip = Math.max(0, state.bobber.dip - dt * 3);
        if (state.nibbleTimer <= 0 && state.waitTimer > 0.7) {
          state.nibbleTimer = random.range(0.8, 1.9);
          state.bobber.dip = 0.55;
          ripple(state.bobber.x, VIEW.horizon + 4);
          cue('nibble');
        }
        if (state.waitTimer <= 0) {
          state.phase = 'bite';
          state.biteWindow = 0.95 + state.upgrades.boots * 0.14;
          state.biteTimer = state.biteWindow;
          state.bobber.dip = 1;
          ripple(state.bobber.x, VIEW.horizon + 4, true);
          splash(state.bobber.x, VIEW.horizon, 12);
          cue('bite');
        }
        break;
      }
      case 'bite': {
        state.biteTimer -= dt;
        state.bobber.dip = 1;
        if (state.curious) {
          state.curious.x = lerp(state.curious.x, state.bobber.x - 18, dt * 8);
          state.curious.y = lerp(state.curious.y, VIEW.horizon + 26, dt * 8);
        }
        if (state.biteTimer <= 0) {
          splash(state.bobber.x, VIEW.horizon, 14);
          spook('It stole the bait and vanished. Patience, angler.');
        }
        break;
      }
      case 'reel':
        updateReel(dt, Boolean(input.hold));
        break;
      default:
        break;
    }
  }

  function resetRun() {
    const fresh = createGame(random);
    Object.assign(state, fresh.state);
    say(`A new season on the lake. Day 1, quota ${quota()} coins.`, 4);
  }

  rollWeather();
  spawnAmbient();
  say('Dawn on the lake. Hold Space or the mouse to charge your cast.', 4.5);

  return {
    state,
    update,
    beginCharge,
    releaseCast,
    strike,
    keepCatch,
    releaseCatch,
    sellAll,
    buy,
    nextDay,
    cycleBait,
    resetRun,
    openLog: () => { state.overlay = 'log'; state.dayOver = state.phase === 'log'; },
    closeOverlay: () => {
      if (state.phase === 'log' && state.minute >= DAY.endMinute) return; // must start next day
      state.overlay = null;
      if (state.phase === 'log') state.phase = 'aim';
    },
    derived: { bait, creelCap, quota, creelValue, isDusk },
  };
}
