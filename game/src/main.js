// Lantern Tide — boot, the frame loop, and translating input into intent.
//
// The engine (state.js) owns the rules; this module owns the browser: it
// polls the input queues, routes clicks to whichever button the renderer
// just drew, plays the sound cues the engine emits, and keeps the
// screen-reader status line honest. ?seed=N fixes the lake's luck, and
// ?shot=cast|reel|catch|log stages a deterministic pose for screenshots.

import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { createRandom } from './random.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';
import { createGame } from './state.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const game = createGame(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();
const ui = { muted: false };

function announce(message) {
  if (status) status.textContent = message;
}

function drainCues() {
  for (const cue of game.state.events) audio.play(cue);
  game.state.events.length = 0;
}

// Buttons are rebuilt by the renderer each frame; a click is matched
// against the most recent frame's rectangles.
function buttonAt(x, y) {
  for (let i = renderer.buttons.length - 1; i >= 0; i -= 1) {
    const b = renderer.buttons[i];
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return b.id;
  }
  return null;
}

function activateButton(id) {
  const s = game.state;
  if (id.startsWith('bait:')) {
    s.baitIdx = Number(id.slice(5));
    game.cycleBait(0); // re-announce the chosen bait
    s.baitIdx = Number(id.slice(5));
  } else if (id === 'log') {
    if (s.overlay === 'log') game.closeOverlay();
    else game.openLog();
  } else if (id === 'help') {
    s.overlay = s.overlay === 'help' ? null : 'help';
  } else if (id === 'keep') {
    if (game.keepCatch()) announce(`Kept. Creel ${s.creel.length} of ${game.derived.creelCap()}.`);
  } else if (id === 'release') {
    game.releaseCatch();
  } else if (id === 'sell') {
    game.sellAll();
  } else if (id === 'nextday') {
    game.nextDay();
    announce(`Day ${s.day}. Quota ${game.derived.quota()} coins.`);
  } else if (id === 'close') {
    game.closeOverlay();
  } else if (id.startsWith('buy:')) {
    game.buy(id.slice(4));
  }
}

function handlePress(press) {
  const s = game.state;
  audio.unlock();
  if (press.type === 'down') {
    const id = press.via === 'mouse' ? buttonAt(press.x, press.y) : null;
    if (id) {
      activateButton(id);
      press.consumed = true;
      return;
    }
    if (s.overlay || s.paused) return;
    if (s.phase === 'aim') game.beginCharge();
    else if (s.phase === 'wait' || s.phase === 'bite') game.strike();
    else if (s.phase === 'catch') {
      if (game.keepCatch()) announce('Catch counted in the creel.');
    }
  } else if (press.type === 'up') {
    if (s.phase === 'charge') game.releaseCast();
  }
}

function handleKey(code) {
  const s = game.state;
  audio.unlock();
  switch (code) {
    case 'KeyL':
      if (s.overlay === 'log') game.closeOverlay();
      else if (!s.overlay) game.openLog();
      break;
    case 'KeyH':
      s.overlay = s.overlay === 'help' ? null : 'help';
      break;
    case 'Escape':
      if (s.overlay) game.closeOverlay();
      else s.paused = !s.paused;
      break;
    case 'KeyP':
      s.paused = !s.paused;
      announce(s.paused ? 'Paused.' : 'Fishing.');
      break;
    case 'KeyM':
      ui.muted = audio.toggleMute();
      announce(ui.muted ? 'Sound off.' : 'Sound on.');
      break;
    case 'KeyQ':
      game.cycleBait(-1);
      break;
    case 'KeyE':
    case 'KeyB':
      game.cycleBait(1);
      break;
    case 'Enter':
      if (s.phase === 'catch' && !s.overlay) {
        if (game.keepCatch()) announce('Catch counted in the creel.');
      } else if (s.overlay === 'log' && s.minute >= 20 * 60) {
        game.nextDay();
      }
      break;
    case 'KeyR':
      if (s.phase === 'catch' && !s.overlay) game.releaseCatch();
      break;
    case 'KeyS':
      if (s.overlay === 'log') game.sellAll();
      break;
    case 'KeyN':
      if (s.overlay === 'log' && s.minute >= 20 * 60) game.nextDay();
      break;
    default:
      if (s.overlay === 'log' && code.startsWith('Digit')) {
        const index = Number(code.slice(5)) - 1;
        const ids = ['rod', 'line', 'creel', 'lantern', 'boots', 'charm'];
        if (ids[index]) game.buy(ids[index]);
      }
      break;
  }
}

if (shot) {
  stageShot(shot, game);
  let painted = 0;
  const paint = () => {
    renderer.draw(game.state, game, ui);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  };
  requestAnimationFrame(paint);
} else {
  const input = createInput(canvas, renderer.toLogical);
  let last = performance.now();
  let announcedPhase = '';

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    for (const press of input.presses.splice(0)) handlePress(press);
    for (const code of input.keys.splice(0)) handleKey(code);
    game.update(dt, { hold: input.hold, aimX: input.aimX, aimDelta: input.aimDelta });
    drainCues();
    if (game.state.phase !== announcedPhase) {
      announcedPhase = game.state.phase;
      const lines = {
        aim: 'Aim, then hold to charge your cast.',
        wait: 'Line in the water. Waiting for a bite.',
        bite: 'Bite! Strike now!',
        reel: 'Fish on! Hold to reel, ease off when it runs.',
        catch: game.state.lastCatch
          ? `Caught a ${game.state.lastCatch.species.name}, ${game.state.lastCatch.kg.toFixed(1)} kilograms.`
          : 'Caught a fish.',
        log: 'The day is tallied in the log.',
      };
      if (lines[announcedPhase]) announce(lines[announcedPhase]);
    }
    renderer.draw(game.state, game, ui);
  }
  announce('Lantern Tide. Hold Space or the mouse to charge your cast. H for help.');
  requestAnimationFrame(frame);
}
