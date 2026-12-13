// Lantern Tide — the painter's toolbox.
//
// Everything on screen is drawn from code: a sky that melts from dawn pink
// through noon blue to lantern-lit dusk, layered mountains, a pine shore, a
// cutaway lake where the fish are visible under the surface, a plank dock
// and one small angler. Scenery placement comes from a fixed-seed stream,
// so the lake always looks like itself while the fishing stays random.

import { VIEW } from './config.js';
import { sceneryRandom } from './random.js';

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const lerp = (a, b, t) => a + (b - a) * t;

function hexRgb(color) {
  if (color.startsWith('rgb')) return color.match(/\d+/g).slice(0, 3).map(Number);
  return [parseInt(color.slice(1, 3), 16), parseInt(color.slice(3, 5), 16), parseInt(color.slice(5, 7), 16)];
}
function mix(a, b, t) {
  const ca = hexRgb(a);
  const cb = hexRgb(b);
  return `rgb(${ca.map((v, i) => Math.round(lerp(v, cb[i], t))).join(',')})`;
}

// Colour script for the day. The renderer interpolates between keyframes,
// so 06:00 and 19:40 feel like different lakes.
const SKY_KEYS = [
  { minute: 350, top: '#2e3a67', mid: '#8a5a8e', bot: '#f2a56b', sun: '#ffd9a0', far: '#5a5f8f', near: '#3d4a6b', tree: '#2c3e50', water: '#3d7a8c', deep: '#17384a', glow: 0.9 },
  { minute: 480, top: '#5f9fd8', mid: '#a8d3ee', bot: '#fdeec9', sun: '#fff3c4', far: '#7d9bbd', near: '#4f7396', tree: '#33566b', water: '#4fa3b5', deep: '#1d5064', glow: 0.45 },
  { minute: 750, top: '#3f8fd2', mid: '#8fd0f2', bot: '#e8f7ff', sun: '#fffbe8', far: '#86aecd', near: '#557fa3', tree: '#2f5d50', water: '#3fa8bf', deep: '#175468', glow: 0.2 },
  { minute: 1020, top: '#4a86c4', mid: '#9fc6e8', bot: '#ffe3b3', sun: '#ffe9b0', far: '#7d97b5', near: '#4c6a8a', tree: '#2e5245', water: '#4399ad', deep: '#1a4c5e', glow: 0.35 },
  { minute: 1140, top: '#3b3f74', mid: '#b45f7d', bot: '#ff9e5e', sun: '#ffb37a', far: '#5d5a8a', near: '#3c4468', tree: '#26384a', water: '#3a7086', deep: '#15303f', glow: 0.95 },
  { minute: 1210, top: '#1d2447', mid: '#3d4470', bot: '#7a5a7d', sun: '#e8ecff', far: '#343a5e', near: '#252c47', tree: '#1a2a38', water: '#2c5568', deep: '#0f2633', glow: 1 },
];

export function paletteAt(minute) {
  let a = SKY_KEYS[0];
  let b = SKY_KEYS[SKY_KEYS.length - 1];
  for (let i = 0; i < SKY_KEYS.length - 1; i += 1) {
    if (minute >= SKY_KEYS[i].minute && minute <= SKY_KEYS[i + 1].minute) {
      a = SKY_KEYS[i];
      b = SKY_KEYS[i + 1];
      break;
    }
  }
  const t = clamp((minute - a.minute) / Math.max(1, b.minute - a.minute), 0, 1);
  const pal = { glow: lerp(a.glow, b.glow, t) };
  for (const key of ['top', 'mid', 'bot', 'sun', 'far', 'near', 'tree', 'water', 'deep']) {
    pal[key] = mix(a[key], b[key], t);
  }
  return pal;
}

// Pre-placed scenery: pines on the far shore, reeds, weeds, rocks, sparkles.
const rng = sceneryRandom();
const PINES = Array.from({ length: 64 }, (_, i) => ({
  x: 330 + i * 15.5 + rng.range(-6, 6),
  h: rng.range(34, 86) * (i % 7 === 0 ? 1.25 : 1),
  w: rng.range(15, 26),
}));
const LEFT_PINES = Array.from({ length: 9 }, (_, i) => ({
  x: 8 + i * 34 + rng.range(-8, 8),
  h: rng.range(90, 190),
  w: rng.range(34, 52),
}));
const WEEDS = Array.from({ length: 52 }, () => ({
  x: rng.range(36, 1270), h: rng.range(36, 118), sway: rng.range(0, 6.28), blades: rng.int(2, 4),
}));
const ROCKS = Array.from({ length: 32 }, () => ({
  x: rng.range(30, 1280), y: rng.range(668, 714), r: rng.range(9, 34),
}));
const SPARKLES = Array.from({ length: 90 }, () => ({
  x: rng.range(360, 1275), y: rng.range(0, 1), len: rng.range(7, 30), phase: rng.range(0, 6.28),
}));
const STARS = Array.from({ length: 110 }, () => ({
  x: rng.range(0, 1280), y: rng.range(8, 300), r: rng.range(0.7, 2.1), phase: rng.range(0, 6.28),
}));
const CLOUDS = Array.from({ length: 7 }, (_, i) => ({
  x: rng.range(0, 1280), y: 42 + i * 30 + rng.range(-12, 12), s: rng.range(0.7, 1.6), speed: rng.range(2.5, 6),
}));
const BIRDS = Array.from({ length: 5 }, (_, i) => ({
  x: rng.range(500, 1200), y: rng.range(90, 190), phase: i * 1.7, speed: rng.range(9, 15),
}));
const FIREFLIES = Array.from({ length: 34 }, () => ({
  x: rng.range(30, 1250), y: rng.range(300, 560), phase: rng.range(0, 6.28),
}));

export function rr(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function pine(ctx, x, baseY, h, w, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x - 2, baseY - h * 0.16, 4, h * 0.16);
  for (let tier = 0; tier < 3; tier += 1) {
    const ty = baseY - h * (0.12 + tier * 0.27);
    const tw = w * (1 - tier * 0.26);
    ctx.beginPath();
    ctx.moveTo(x - tw / 2, ty);
    ctx.lineTo(x + tw / 2, ty);
    ctx.lineTo(x, ty - h * 0.42);
    ctx.closePath();
    ctx.fill();
  }
}

function mountainRange(ctx, baseY, peaks, color, snow) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, baseY);
  for (const [x, y] of peaks) ctx.lineTo(x, y);
  ctx.lineTo(VIEW.width, baseY);
  ctx.closePath();
  ctx.fill();
  if (snow) {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (const [x, y] of peaks) {
      if (y > baseY - 150) continue;
      ctx.beginPath();
      ctx.moveTo(x - 26, y + 34);
      ctx.lineTo(x, y);
      ctx.lineTo(x + 26, y + 34);
      ctx.lineTo(x + 9, y + 24);
      ctx.lineTo(x, y + 34);
      ctx.lineTo(x - 11, y + 22);
      ctx.closePath();
      ctx.fill();
    }
  }
}

const FAR_PEAKS = [[0, 330], [150, 210], [300, 300], [470, 168], [620, 292], [790, 196], [950, 306], [1110, 222], [1280, 318]];
const NEAR_PEAKS = [[0, 392], [210, 300], [420, 378], [640, 286], [860, 382], [1060, 312], [1280, 388]];

export function drawSky(ctx, state, pal) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.horizon);
  grad.addColorStop(0, pal.top);
  grad.addColorStop(0.55, pal.mid);
  grad.addColorStop(1, pal.bot);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.horizon + 2);

  // Stars fade in as the lantern glow takes over.
  if (pal.glow > 0.55) {
    for (const s of STARS) {
      const tw = 0.45 + 0.55 * Math.abs(Math.sin(state.time * 0.8 + s.phase));
      ctx.fillStyle = `rgba(255,250,230,${(pal.glow - 0.5) * 1.6 * tw})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Sun arcs across the day; at lantern time it hands over to the moon.
  const dayT = clamp((state.minute - 360) / (1200 - 360), 0, 1);
  const sunX = lerp(430, 1120, dayT);
  const sunY = VIEW.horizon - 40 - Math.sin(dayT * Math.PI) * 285;
  const halo = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 150);
  halo.addColorStop(0, pal.sun);
  halo.addColorStop(0.25, 'rgba(255,220,160,0.35)');
  halo.addColorStop(1, 'rgba(255,220,160,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 160, sunY - 160, 320, 320);
  ctx.fillStyle = pal.sun;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 34, 0, Math.PI * 2);
  ctx.fill();
  if (pal.glow > 0.8) {
    ctx.fillStyle = pal.top;
    ctx.beginPath();
    ctx.arc(sunX + 16, sunY - 8, 28, 0, Math.PI * 2);
    ctx.fill();
  }
  state._sunX = sunX;

  // Clouds drift; rain clouds sit lower and greyer.
  const cloudAlpha = state.weather === 'rain' ? 0.8 : 0.4;
  ctx.fillStyle = state.weather === 'rain' ? 'rgba(90,100,120,0.8)' : `rgba(255,252,248,${cloudAlpha})`;
  for (const c of CLOUDS) {
    const cx = ((c.x + state.time * c.speed) % 1420) - 70;
    const cy = c.y + (state.weather === 'rain' ? 26 : 0);
    for (const [ox, oy, r] of [[0, 0, 34], [38, 5, 26], [-38, 7, 24], [12, -10, 24]]) {
      ctx.beginPath();
      ctx.ellipse(cx + ox * c.s, cy + oy * c.s, r * c.s * 1.35, r * c.s * 0.52, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Birds cross the morning; they roost before dusk.
  if (pal.glow < 0.75) {
    ctx.strokeStyle = 'rgba(40,50,70,0.75)';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    for (const b of BIRDS) {
      const bx = ((b.x + state.time * b.speed) % 1400) - 60;
      const flap = Math.sin(state.time * 7 + b.phase) * 6;
      ctx.beginPath();
      ctx.moveTo(bx - 11, b.y + flap);
      ctx.quadraticCurveTo(bx - 4, b.y - 4, bx, b.y);
      ctx.quadraticCurveTo(bx + 4, b.y - 4, bx + 11, b.y + flap);
      ctx.stroke();
    }
  }

  mountainRange(ctx, VIEW.horizon, FAR_PEAKS, pal.far, true);
  mountainRange(ctx, VIEW.horizon, NEAR_PEAKS, pal.near, false);

  // Far pine shore, with a couple of cabin windows that light at dusk.
  ctx.fillStyle = pal.tree;
  ctx.fillRect(320, VIEW.horizon - 14, VIEW.width - 320, 16);
  for (const p of PINES) pine(ctx, p.x, VIEW.horizon - 8, p.h, p.w, pal.tree);
  for (const [cx, cy] of [[905, VIEW.horizon - 34], [1148, VIEW.horizon - 28]]) {
    ctx.fillStyle = pal.tree;
    ctx.fillRect(cx, cy, 44, 26);
    ctx.beginPath();
    ctx.moveTo(cx - 5, cy);
    ctx.lineTo(cx + 22, cy - 17);
    ctx.lineTo(cx + 49, cy);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = pal.glow > 0.5 ? '#ffca6a' : 'rgba(220,235,245,0.8)';
    ctx.fillRect(cx + 8, cy + 9, 9, 10);
    ctx.fillRect(cx + 27, cy + 9, 9, 10);
  }
  // The near shore behind the dock: tall pines framing the left edge.
  for (const p of LEFT_PINES) pine(ctx, p.x, VIEW.dockDeck + 26, p.h, p.w, mix(pal.tree, '#000000', 0.18));
}

export function drawWater(ctx, state, pal) {
  const top = VIEW.horizon;
  const grad = ctx.createLinearGradient(0, top, 0, VIEW.height);
  grad.addColorStop(0, pal.water);
  grad.addColorStop(0.35, mix(pal.water, pal.deep, 0.55));
  grad.addColorStop(1, pal.deep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, top, VIEW.width, VIEW.height - top);

  // Sun glitter path under the sun, and general surface sparkle.
  const sunX = state._sunX || 800;
  for (const s of SPARKLES) {
    const y = top + 6 + s.y * 120;
    const nearSun = Math.max(0, 1 - Math.abs(s.x - sunX) / 260);
    const tw = 0.35 + 0.65 * Math.abs(Math.sin(state.time * 1.7 + s.phase));
    ctx.fillStyle = `rgba(255,244,205,${(0.12 + nearSun * 0.5) * tw})`;
    const wob = Math.sin(state.time * 2 + s.phase) * 5;
    rr(ctx, s.x + wob, y, s.len * (0.6 + nearSun), 2.6, 1.3);
    ctx.fill();
  }

  // Light rays slanting into the cutaway.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 5; i += 1) {
    const rx = 520 + i * 165 + Math.sin(state.time * 0.24 + i * 1.9) * 26;
    const ray = ctx.createLinearGradient(rx, top, rx + 90, VIEW.height);
    ray.addColorStop(0, `rgba(255,240,190,${0.13 * (1 - pal.glow * 0.7)})`);
    ray.addColorStop(1, 'rgba(255,240,190,0)');
    ctx.fillStyle = ray;
    ctx.beginPath();
    ctx.moveTo(rx, top);
    ctx.lineTo(rx + 54, top);
    ctx.lineTo(rx + 190, VIEW.height);
    ctx.lineTo(rx + 70, VIEW.height);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Sandy bed, rocks and swaying weeds along the bottom.
  ctx.fillStyle = mix(pal.deep, '#c9b083', 0.32);
  ctx.beginPath();
  ctx.moveTo(360, VIEW.height);
  for (let x = 360; x <= VIEW.width; x += 80) {
    ctx.lineTo(x, 694 + Math.sin(x * 0.011) * 9);
  }
  ctx.lineTo(VIEW.width, VIEW.height);
  ctx.closePath();
  ctx.fill();
  for (const rock of ROCKS) {
    ctx.fillStyle = 'rgba(30,48,58,0.55)';
    ctx.beginPath();
    ctx.ellipse(rock.x, rock.y, rock.r, rock.r * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(190,215,220,0.18)';
    ctx.beginPath();
    ctx.ellipse(rock.x - rock.r * 0.25, rock.y - rock.r * 0.22, rock.r * 0.5, rock.r * 0.24, -0.3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.lineCap = 'round';
  for (const weed of WEEDS) {
    for (let b = 0; b < weed.blades; b += 1) {
      const sway = Math.sin(state.time * 1.15 + weed.sway + b) * 11;
      ctx.strokeStyle = b % 2 ? 'rgba(46,140,96,0.75)' : 'rgba(34,110,84,0.8)';
      ctx.lineWidth = 4.5 - b * 0.8;
      ctx.beginPath();
      ctx.moveTo(weed.x + b * 7 - 7, 706);
      ctx.quadraticCurveTo(weed.x + b * 7 - 7 + sway * 0.4, 706 - weed.h * 0.55, weed.x + b * 7 - 7 + sway, 706 - weed.h);
      ctx.stroke();
    }
  }
  // Rising bubbles from the weeds.
  ctx.fillStyle = 'rgba(220,245,255,0.5)';
  for (let i = 0; i < 22; i += 1) {
    const bx = 460 + ((i * 173) % 790);
    const by = VIEW.height - ((state.time * (16 + (i % 5) * 5) + i * 47) % 250);
    ctx.beginPath();
    ctx.arc(bx + Math.sin(state.time * 2 + i) * 4, by, 1.6 + (i % 3), 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawSurface(ctx, state, pal) {
  // The bright skin of the lake, drawn over the underwater world.
  const grad = ctx.createLinearGradient(0, VIEW.horizon - 3, 0, VIEW.horizon + 26);
  grad.addColorStop(0, 'rgba(255,252,238,0.9)');
  grad.addColorStop(0.25, 'rgba(200,240,248,0.38)');
  grad.addColorStop(1, 'rgba(200,240,248,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(330, VIEW.horizon - 3, VIEW.width - 330, 30);
  ctx.strokeStyle = 'rgba(255,255,250,0.75)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = 330; x <= VIEW.width; x += 16) {
    const y = VIEW.horizon + Math.sin(x * 0.045 + state.time * 2.4) * 1.8;
    if (x === 330) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  // Ripples left by bobber, nibbles and splashes.
  for (const r of state.ripples) {
    ctx.strokeStyle = `rgba(235,250,255,${Math.max(0, r.a)})`;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.r, r.r * 0.24, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.r * 0.62, r.r * 0.15, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  void pal;
}

// ---- fish -------------------------------------------------------------------
// One procedural fish, many species: body depth, tail, fins and markings all
// come from the species row. `phase` wags the tail; dir flips the fish.
export function drawFish(ctx, species, x, y, scale, dir, phase, alpha = 1) {
  const len = species.len * scale;
  const h = len * species.deep;
  const wag = Math.sin(phase) * 0.16;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.globalAlpha = alpha;
  if (species.pattern === 'glow') {
    ctx.shadowColor = species.body;
    ctx.shadowBlur = 18;
  }
  // Tail fin.
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.38, 0);
  ctx.lineTo(-len * 0.62, -h * 0.62 + wag * len * 0.4);
  ctx.quadraticCurveTo(-len * 0.5, wag * len * 0.3, -len * 0.62, h * 0.62 + wag * len * 0.4);
  ctx.closePath();
  ctx.fill();
  // Dorsal fin.
  ctx.beginPath();
  ctx.moveTo(-len * 0.16, -h * 0.42);
  ctx.quadraticCurveTo(len * 0.02, -h * 0.95, len * 0.2, -h * 0.4);
  ctx.closePath();
  ctx.fill();
  // Body.
  const bodyGrad = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  bodyGrad.addColorStop(0, species.body);
  bodyGrad.addColorStop(0.62, species.body);
  bodyGrad.addColorStop(1, species.belly);
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(-len * 0.44, 0);
  ctx.bezierCurveTo(-len * 0.2, -h * 0.62, len * 0.22, -h * 0.58, len * 0.48, -h * 0.08);
  ctx.quadraticCurveTo(len * 0.54, 0, len * 0.48, h * 0.1);
  ctx.bezierCurveTo(len * 0.2, h * 0.6, -len * 0.22, h * 0.58, -len * 0.44, 0);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  // Markings, clipped to the body silhouette.
  ctx.save();
  ctx.clip();
  if (species.pattern === 'stripes') {
    ctx.fillStyle = 'rgba(30,40,36,0.35)';
    for (let i = 0; i < 5; i += 1) {
      const sx = -len * 0.3 + i * len * 0.16;
      ctx.save();
      ctx.translate(sx, 0);
      ctx.rotate(0.24);
      ctx.fillRect(-len * 0.035, -h * 0.7, len * 0.07, h * 1.4);
      ctx.restore();
    }
  } else if (species.pattern === 'spots' || species.pattern === 'glow') {
    ctx.fillStyle = species.pattern === 'glow' ? 'rgba(255,240,180,0.95)' : 'rgba(40,36,30,0.4)';
    let seed = species.id.length * 37;
    for (let i = 0; i < 16; i += 1) {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      const sx = -len * 0.36 + (seed % 1000) / 1000 * len * 0.74;
      seed = (seed * 1103515245 + 12345) % 2147483648;
      const sy = -h * 0.36 + (seed % 1000) / 1000 * h * 0.62;
      ctx.beginPath();
      ctx.arc(sx, sy, len * (species.pattern === 'glow' ? 0.028 : 0.034), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === 'patches') {
    ctx.fillStyle = species.fin;
    for (const [px, py, pr] of [[-0.22, -0.18, 0.17], [0.08, 0.14, 0.2], [0.3, -0.2, 0.13]]) {
      ctx.beginPath();
      ctx.ellipse(px * len, py * h, pr * len, pr * h * 1.15, 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === 'scales') {
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 1.6;
    for (let row = 0; row < 3; row += 1) {
      for (let i = 0; i < 7; i += 1) {
        ctx.beginPath();
        ctx.arc(-len * 0.32 + i * len * 0.11 + (row % 2) * len * 0.05, -h * 0.26 + row * h * 0.26, len * 0.055, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();
      }
    }
  }
  // Lateral line sheen.
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  ctx.fillRect(-len * 0.42, -h * 0.06, len * 0.86, h * 0.07);
  ctx.restore();
  // Pectoral fin, gill, eye, mouth — and whiskers for the catfish.
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.ellipse(len * 0.14, h * 0.24, len * 0.13, h * 0.16, 0.7 + wag, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(30,36,40,0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(len * 0.3, 0, h * 0.34, -1.1, 1.1);
  ctx.stroke();
  ctx.fillStyle = '#17222b';
  ctx.beginPath();
  ctx.arc(len * 0.38, -h * 0.14, Math.max(2.4, len * 0.035), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(len * 0.39, -h * 0.17, Math.max(1, len * 0.014), 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(30,36,40,0.6)';
  ctx.beginPath();
  ctx.arc(len * 0.47, h * 0.06, len * 0.045, 0.4, 2.2);
  ctx.stroke();
  if (species.id === 'catfish' || species.id === 'king') {
    ctx.strokeStyle = species.fin;
    ctx.lineWidth = 2.4;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(len * 0.48, h * 0.08);
      ctx.quadraticCurveTo(len * 0.66, h * 0.08 + s * h * 0.3, len * 0.6, h * 0.08 + s * h * 0.55);
      ctx.stroke();
    }
  }
  ctx.restore();
}

// ---- dock & angler ------------------------------------------------------------
export function rodPose(state) {
  const handX = VIEW.anglerX + 34;
  const handY = VIEW.dockDeck - 96;
  let tipX = handX + 148;
  let tipY = handY - 118;
  if (state.phase === 'charge') {
    const pull = state.power;
    tipX = handX + 148 - pull * 118;
    tipY = handY - 118 - pull * 34;
  } else if (state.phase === 'cast') {
    tipX = handX + 168;
    tipY = handY - 84;
  } else if (state.phase === 'reel' && state.hooked) {
    const bend = clamp(state.hooked.tension / 100, 0, 1);
    tipX = handX + 150 - bend * 26;
    tipY = handY - 122 + bend * 58;
  } else if (state.phase === 'catch') {
    tipX = handX + 96;
    tipY = handY - 150;
  }
  return { handX, handY, tipX, tipY };
}

export function drawDock(ctx, state, pal) {
  const deckY = VIEW.dockDeck;
  // Posts going down into the water.
  ctx.fillStyle = '#4a3826';
  for (const px of [52, 168, 284, 402]) {
    ctx.fillRect(px, deckY, 17, 292);
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fillRect(px, deckY, 5, 292);
    ctx.fillStyle = '#4a3826';
  }
  // Plank deck with grain lines and a warm rim of light.
  for (let i = 0; i < 9; i += 1) {
    const px = -6 + i * 52;
    ctx.fillStyle = i % 2 ? '#8a6844' : '#966f47';
    ctx.fillRect(px, deckY, 50, 15);
    ctx.strokeStyle = 'rgba(70,48,28,0.55)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(px + 6, deckY + 5 + (i % 3) * 3);
    ctx.lineTo(px + 44, deckY + 5 + (i % 3) * 3);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,226,170,0.5)';
  ctx.fillRect(0, deckY, 462, 2.6);
  ctx.fillStyle = '#5d4530';
  ctx.fillRect(0, deckY + 15, 462, 9);

  // Crates, a bucket, and the creel basket beside the angler.
  ctx.fillStyle = '#a87c50';
  ctx.fillRect(96, deckY - 42, 46, 42);
  ctx.strokeStyle = '#6e4f30';
  ctx.lineWidth = 3;
  ctx.strokeRect(96, deckY - 42, 46, 42);
  ctx.beginPath();
  ctx.moveTo(96, deckY - 42);
  ctx.lineTo(142, deckY);
  ctx.moveTo(142, deckY - 42);
  ctx.lineTo(96, deckY);
  ctx.stroke();
  ctx.fillStyle = '#7d94a4';
  ctx.beginPath();
  ctx.moveTo(152, deckY - 34);
  ctx.lineTo(188, deckY - 34);
  ctx.lineTo(182, deckY);
  ctx.lineTo(158, deckY);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#5d7484';
  ctx.fillRect(150, deckY - 38, 40, 6);
  // Creel: woven basket, fuller as the day's catch grows.
  const cx = 318;
  ctx.fillStyle = '#b08a54';
  ctx.beginPath();
  ctx.moveTo(cx, deckY - 36);
  ctx.lineTo(cx + 58, deckY - 36);
  ctx.lineTo(cx + 50, deckY);
  ctx.lineTo(cx + 8, deckY);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(110,79,48,0.8)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath();
    ctx.moveTo(cx + 3 + i * 2, deckY - 26 + i * 10);
    ctx.lineTo(cx + 55 - i * 2, deckY - 26 + i * 10);
    ctx.stroke();
  }
  ctx.fillStyle = '#8a6844';
  rr(ctx, cx - 3, deckY - 42, 64, 10, 5);
  ctx.fill();
  if (state.creel.length > 0) {
    const tailFish = state.creel[state.creel.length - 1].species;
    drawFish(ctx, tailFish, cx + 29, deckY - 46, 0.42, 1, state.time * 6);
  }

  // Lantern post: the game's namesake, lit as dusk falls.
  const lx = 66;
  ctx.fillStyle = '#3d2d1e';
  ctx.fillRect(lx - 4, deckY - 168, 8, 168);
  ctx.fillRect(lx - 4, deckY - 168, 44, 7);
  const lampX = lx + 36;
  const lampY = deckY - 138;
  ctx.strokeStyle = '#3d2d1e';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(lampX, deckY - 161);
  ctx.lineTo(lampX, lampY - 16);
  ctx.stroke();
  if (pal.glow > 0.35) {
    const halo = ctx.createRadialGradient(lampX, lampY, 4, lampX, lampY, 120);
    halo.addColorStop(0, `rgba(255,196,96,${0.55 * pal.glow})`);
    halo.addColorStop(1, 'rgba(255,196,96,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(lampX - 120, lampY - 120, 240, 240);
  }
  ctx.fillStyle = '#2e2118';
  rr(ctx, lampX - 13, lampY - 18, 26, 36, 5);
  ctx.fill();
  ctx.fillStyle = pal.glow > 0.35 ? '#ffca6a' : '#cfe0e8';
  rr(ctx, lampX - 9, lampY - 13, 18, 26, 4);
  ctx.fill();
  ctx.fillStyle = '#fff3d0';
  ctx.beginPath();
  ctx.ellipse(lampX, lampY + 2, 4.5, 8 + Math.sin(state.time * 9) * 1.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // The lantern's reflection shimmers on the water as dusk deepens.
  if (pal.glow > 0.4) {
    for (let i = 0; i < 9; i += 1) {
      const ry = VIEW.horizon + 14 + i * 15;
      const rw = 16 + i * 7 + Math.sin(state.time * 2.6 + i * 1.8) * 7;
      ctx.fillStyle = `rgba(255,196,96,${0.34 * pal.glow * (1 - i / 10)})`;
      rr(ctx, lampX - rw / 2 + 330, ry, rw, 3.4, 1.7);
      ctx.fill();
    }
  }

  // Reeds and grass at the shore edge.
  ctx.lineCap = 'round';
  for (let i = 0; i < 26; i += 1) {
    const rx = 428 + (i * 37) % 60;
    const sway = Math.sin(state.time * 1.4 + i * 1.3) * 5;
    ctx.strokeStyle = i % 3 ? '#3f7d52' : '#57915f';
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(rx, VIEW.horizon + 26);
    ctx.quadraticCurveTo(rx + sway * 0.4, VIEW.horizon - 26, rx + sway, VIEW.horizon - 52 - (i % 5) * 9);
    ctx.stroke();
    if (i % 4 === 0) {
      ctx.fillStyle = '#7a5230';
      rr(ctx, rx + sway - 3, VIEW.horizon - 78 - (i % 5) * 9, 6, 20, 3);
      ctx.fill();
    }
  }
  // Lily pads with one pink flower, drifting right of the dock.
  for (const [px, py, pr] of [[520, 452, 26], [566, 466, 19], [1120, 458, 24], [1172, 472, 17]]) {
    const bob = Math.sin(state.time * 1.6 + px) * 2;
    ctx.fillStyle = '#3e8a5c';
    ctx.beginPath();
    ctx.ellipse(px, py + bob, pr, pr * 0.34, 0, 0.35, Math.PI * 2 - 0.35);
    ctx.lineTo(px, py + bob);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#f2a7c3';
  for (let i = 0; i < 5; i += 1) {
    const a = (i / 5) * Math.PI * 2;
    ctx.beginPath();
    ctx.ellipse(520 + Math.cos(a) * 7, 446 + Math.sin(state.time * 1.6 + 520) * 2 + Math.sin(a) * 3.4, 7, 4.4, a, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ffd75e';
  ctx.beginPath();
  ctx.arc(520, 446 + Math.sin(state.time * 1.6 + 520) * 2, 4, 0, Math.PI * 2);
  ctx.fill();
}

export function drawAngler(ctx, state) {
  const x = VIEW.anglerX;
  const feet = VIEW.dockDeck;
  const pose = rodPose(state);
  const lean = state.phase === 'charge' ? -state.power * 7
    : state.phase === 'reel' ? 6 + Math.sin(state.time * 5) * 2
      : Math.sin(state.time * 1.3) * 1.6;
  ctx.save();
  ctx.translate(x, feet);
  // Soft shadow on the planks.
  ctx.fillStyle = 'rgba(40,28,16,0.35)';
  ctx.beginPath();
  ctx.ellipse(6, 2, 40, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  // Boots and legs.
  ctx.fillStyle = '#37424e';
  ctx.fillRect(-13, -52, 13, 46);
  ctx.fillRect(4, -52, 13, 46);
  ctx.fillStyle = '#5d3d24';
  rr(ctx, -17, -11, 24, 11, 4);
  ctx.fill();
  rr(ctx, 1, -11, 25, 11, 4);
  ctx.fill();
  ctx.save();
  ctx.translate(0, -50);
  ctx.rotate(lean * Math.PI / 180);
  // Coat.
  const coat = ctx.createLinearGradient(0, -78, 0, 4);
  coat.addColorStop(0, '#2e7d8c');
  coat.addColorStop(1, '#1f5a68');
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(-19, 4);
  ctx.quadraticCurveTo(-23, -46, -13, -70);
  ctx.quadraticCurveTo(0, -80, 15, -70);
  ctx.quadraticCurveTo(24, -40, 20, 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f2c14e';
  ctx.fillRect(-19, -6, 40, 7); // belt
  ctx.fillStyle = '#ffffff';
  for (const by of [-58, -42, -26]) {
    ctx.beginPath();
    ctx.arc(9, by, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
  // Scarf, fluttering.
  const flutter = Math.sin(state.time * 4.2) * 5;
  ctx.fillStyle = '#d84f35';
  rr(ctx, -12, -82, 30, 12, 6);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-10, -74);
  ctx.quadraticCurveTo(-34, -66 + flutter, -40, -48 + flutter);
  ctx.quadraticCurveTo(-26, -50, -12, -60);
  ctx.closePath();
  ctx.fill();
  // Head, hat, cheerful face in profile.
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath();
  ctx.arc(3, -94, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8a87c';
  ctx.beginPath();
  ctx.arc(19, -90, 4.6, 0, Math.PI * 2); // nose
  ctx.fill();
  ctx.fillStyle = '#22303c';
  ctx.beginPath();
  ctx.arc(10, -97, 2.7, 0, Math.PI * 2); // eye
  ctx.fill();
  ctx.strokeStyle = '#a8643c';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(12, -86, 6, 0.25, 1.5); // smile
  ctx.stroke();
  ctx.fillStyle = 'rgba(240,130,110,0.55)';
  ctx.beginPath();
  ctx.arc(4, -87, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8b64c';
  ctx.beginPath();
  ctx.ellipse(2, -108, 27, 7.5, -0.06, 0, Math.PI * 2); // hat brim
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-15, -108);
  ctx.quadraticCurveTo(-13, -130, 2, -131);
  ctx.quadraticCurveTo(18, -130, 19, -108);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#c94f38';
  ctx.fillRect(-15, -114, 34, 7); // hat band
  ctx.restore();
  // Arms reaching to the rod handle (drawn unrotated so hands meet the rod).
  const handLocalX = pose.handX - x;
  const handLocalY = pose.handY - feet;
  ctx.strokeStyle = '#256573';
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(8, -112);
  ctx.quadraticCurveTo(26, -100, handLocalX - 12, handLocalY + 8);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(12, -108);
  ctx.quadraticCurveTo(34, -104, handLocalX + 4, handLocalY - 2);
  ctx.stroke();
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath();
  ctx.arc(handLocalX - 12, handLocalY + 8, 7, 0, Math.PI * 2);
  ctx.arc(handLocalX + 4, handLocalY - 2, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // The rod itself: a tapered curve from butt to tip, bending with load.
  const buttX = pose.handX - 26;
  const buttY = pose.handY + 16;
  const midX = (buttX + pose.tipX) / 2;
  const midY = (buttY + pose.tipY) / 2 - 16;
  ctx.strokeStyle = '#6e4a2a';
  ctx.lineWidth = 5.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(buttX, buttY);
  ctx.quadraticCurveTo(midX, midY, pose.tipX, pose.tipY);
  ctx.stroke();
  ctx.strokeStyle = '#a87c50';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(midX, midY);
  ctx.quadraticCurveTo((midX + pose.tipX) / 2, (midY + pose.tipY) / 2 - 6, pose.tipX, pose.tipY);
  ctx.stroke();
  // Reel drum under the handle.
  ctx.fillStyle = '#37424e';
  ctx.beginPath();
  ctx.arc(pose.handX - 16, pose.handY + 18, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c9d6de';
  ctx.beginPath();
  ctx.arc(pose.handX - 16, pose.handY + 18, 5.5, 0, Math.PI * 2);
  ctx.fill();
  return pose;
}

export function drawWeather(ctx, state, pal) {
  if (state.weather === 'rain') {
    ctx.strokeStyle = 'rgba(200,225,245,0.5)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    for (let i = 0; i < 130; i += 1) {
      const rx = (i * 97 + state.time * 260) % 1320 - 20;
      const ry = (i * 61 + state.time * 560) % 720;
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 5, ry + 17);
    }
    ctx.stroke();
    ctx.strokeStyle = 'rgba(220,242,252,0.35)';
    for (let i = 0; i < 16; i += 1) {
      const rx = 420 + ((i * 149 + Math.floor(state.time * 2) * 67) % 830);
      const rr2 = ((state.time * 30 + i * 13) % 22);
      ctx.beginPath();
      ctx.ellipse(rx, VIEW.horizon + 8 + (i % 4) * 9, rr2, rr2 * 0.24, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  if (state.weather === 'fog') {
    for (let i = 0; i < 5; i += 1) {
      const fy = 300 + i * 42;
      const fx = Math.sin(state.time * 0.11 + i * 2.1) * 90;
      const fog = ctx.createLinearGradient(0, fy - 26, 0, fy + 26);
      fog.addColorStop(0, 'rgba(235,242,246,0)');
      fog.addColorStop(0.5, 'rgba(235,242,246,0.34)');
      fog.addColorStop(1, 'rgba(235,242,246,0)');
      ctx.fillStyle = fog;
      ctx.fillRect(fx - 60, fy - 26, VIEW.width + 120, 52);
    }
  }
  if (state.weather === 'breeze') {
    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    for (let i = 0; i < 7; i += 1) {
      const wx = ((i * 211 + state.time * 150) % 1400) - 60;
      const wy = 130 + i * 44 + Math.sin(state.time * 2 + i) * 7;
      ctx.beginPath();
      ctx.moveTo(wx, wy);
      ctx.quadraticCurveTo(wx + 34, wy - 9, wx + 72, wy);
      ctx.stroke();
    }
  }
  // Fireflies gather as the light goes.
  if (pal.glow > 0.55) {
    for (const f of FIREFLIES) {
      const fx = f.x + Math.sin(state.time * 0.7 + f.phase) * 26;
      const fy = f.y + Math.cos(state.time * 0.9 + f.phase * 1.7) * 16;
      const pulse = Math.max(0, Math.sin(state.time * 2.2 + f.phase * 3));
      ctx.fillStyle = `rgba(255,232,140,${0.75 * pulse * (pal.glow - 0.4)})`;
      ctx.beginPath();
      ctx.arc(fx, fy, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
