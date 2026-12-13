// Lantern Tide — everything the player reads: HUD, meters, cards, panels.
//
// The scene itself comes from art.js; this module lays the interface over
// it and registers clickable button rectangles as it draws, so what you
// see is exactly what you can click. Panels use a deep-lake navy with
// warm parchment text, echoing the lantern light in the scene.

import { BAITS, DAY, RARITY, SHOP, SPECIES, VIEW, WEATHERS } from './config.js';
import { drawAngler, drawDock, drawFish, drawSky, drawSurface, drawWater, drawWeather, paletteAt, rodPose, rr } from './art.js';
import { formatClock } from './state.js';

const SERIF = 'Georgia, "Times New Roman", serif';
const SANS = 'system-ui, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';
const INK = '#f6ecd7';
const MUTED = '#b9c8cf';
const GOLD = '#ffd75e';
const PANEL = 'rgba(16,34,48,0.92)';
const PANEL_EDGE = 'rgba(255,215,140,0.55)';
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const buttons = [];

  function resize() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(window.innerWidth * ratio);
    canvas.height = Math.round(window.innerHeight * ratio);
    view.scale = Math.min(canvas.width / VIEW.width, canvas.height / VIEW.height);
    view.x = (canvas.width - VIEW.width * view.scale) / 2;
    view.y = (canvas.height - VIEW.height * view.scale) / 2;
  }
  resize();
  window.addEventListener('resize', resize);

  function toLogical(clientX, clientY) {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    return {
      x: (clientX * ratio - view.x) / view.scale,
      y: (clientY * ratio - view.y) / view.scale,
    };
  }

  // ---- small drawing helpers -------------------------------------------------
  function text(str, x, y, size, color = INK, align = 'left', font = SANS, weight = 600) {
    ctx.font = `${weight} ${size}px ${font}`;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillText(str, x, y);
  }
  function shadowText(str, x, y, size, color, align = 'left', font = SANS, weight = 700) {
    ctx.save();
    ctx.shadowColor = 'rgba(8,20,30,0.65)';
    ctx.shadowBlur = 5;
    ctx.shadowOffsetY = 2;
    text(str, x, y, size, color, align, font, weight);
    ctx.restore();
  }
  function panel(x, y, w, h, radius = 18) {
    ctx.save();
    ctx.shadowColor = 'rgba(5,15,25,0.5)';
    ctx.shadowBlur = 22;
    ctx.shadowOffsetY = 6;
    ctx.fillStyle = PANEL;
    rr(ctx, x, y, w, h, radius);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = PANEL_EDGE;
    ctx.lineWidth = 1.6;
    rr(ctx, x, y, w, h, radius);
    ctx.stroke();
  }
  function button(id, x, y, w, h, label, opts = {}) {
    const { fill = '#2e6b7a', color = '#ffffff', size = 17, disabled = false } = opts;
    ctx.save();
    if (!disabled) {
      ctx.shadowColor = 'rgba(5,15,25,0.45)';
      ctx.shadowBlur = 8;
      ctx.shadowOffsetY = 3;
    }
    ctx.fillStyle = disabled ? 'rgba(90,105,115,0.55)' : fill;
    rr(ctx, x, y, w, h, 11);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = disabled ? 'rgba(255,255,255,0.18)' : 'rgba(255,235,190,0.65)';
    ctx.lineWidth = 1.4;
    rr(ctx, x, y, w, h, 11);
    ctx.stroke();
    text(label, x + w / 2, y + h / 2 + 1, size, disabled ? '#aebbc2' : color, 'center', SANS, 700);
    if (!disabled) buttons.push({ id, x, y, w, h });
  }
  function coinIcon(x, y, r = 10) {
    ctx.fillStyle = '#f2c14e';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b8862a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, r - 2.5, 0, Math.PI * 2);
    ctx.stroke();
    text('c', x, y + 1, r * 1.15, '#8a5f14', 'center', SERIF, 700);
  }
  function stars(x, y, count, size = 15, alignRight = false) {
    for (let i = 0; i < 5; i += 1) {
      const sx = alignRight ? x - (4 - i) * (size + 4) : x + i * (size + 4);
      ctx.fillStyle = i < count ? GOLD : 'rgba(255,255,255,0.22)';
      ctx.beginPath();
      for (let p = 0; p < 10; p += 1) {
        const a = -Math.PI / 2 + (p * Math.PI) / 5;
        const rad = p % 2 === 0 ? size / 2 : size / 4.4;
        const px = sx + Math.cos(a) * rad;
        const py = y + Math.sin(a) * rad;
        if (p === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
    }
  }
  function bar(x, y, w, h, frac, fill, track = 'rgba(255,255,255,0.16)') {
    ctx.fillStyle = track;
    rr(ctx, x, y, w, h, h / 2);
    ctx.fill();
    if (frac > 0.01) {
      ctx.fillStyle = fill;
      rr(ctx, x, y, Math.max(h, w * clamp(frac, 0, 1)), h, h / 2);
      ctx.fill();
    }
  }

  // ---- scene layers ------------------------------------------------------------
  function drawLine(state, pose) {
    const { phase } = state;
    ctx.strokeStyle = 'rgba(250,252,255,0.92)';
    ctx.lineWidth = 1.9;
    ctx.lineCap = 'round';
    let endX = null;
    let endY = null;
    let sag = 26;
    if (phase === 'cast') { endX = state.lure.x; endY = state.lure.y; sag = 12; }
    else if (phase === 'wait' || phase === 'bite') { endX = state.bobber.x; endY = VIEW.horizon + 2 - state.bobber.dip * 7; sag = 44; }
    else if (phase === 'reel' && state.hooked) {
      endX = state.hooked.x - state.hooked.species.len * 0.46; // the fish faces the dock
      endY = state.hooked.y;
      sag = clamp(30 - state.hooked.tension * 0.28, 2, 30);
    } else if (phase === 'catch' && state.hooked) {
      endX = 392; endY = VIEW.horizon - 74; sag = 18;
    } else {
      // Idle: the lure dangles from the rod tip, swaying.
      endX = pose.tipX + 4 + Math.sin(state.time * 1.8) * 5;
      endY = pose.tipY + 58;
      sag = 4;
    }
    ctx.beginPath();
    ctx.moveTo(pose.tipX, pose.tipY);
    ctx.quadraticCurveTo((pose.tipX + endX) / 2, Math.max(pose.tipY, endY) + sag, endX, endY);
    ctx.stroke();
    return { endX, endY };
  }

  function drawBobber(state) {
    if (state.phase !== 'wait' && state.phase !== 'bite') return;
    const dip = state.bobber.dip;
    const bx = state.bobber.x;
    const by = VIEW.horizon + 2 - dip * 7 + Math.sin(state.time * 2.6) * 1.6;
    if (state.phase === 'bite') {
      const pulse = (state.time * 2.2) % 1;
      ctx.strokeStyle = `rgba(255,215,94,${0.9 * (1 - pulse)})`;
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.ellipse(bx, VIEW.horizon + 5, 18 + pulse * 52, (18 + pulse * 52) * 0.26, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = '#d84f35';
    ctx.beginPath();
    ctx.arc(bx, by, 9, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#fdf6e8';
    ctx.beginPath();
    ctx.arc(bx, by, 9, 0, Math.PI);
    ctx.fill();
    ctx.strokeStyle = 'rgba(40,50,60,0.5)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(bx, by, 9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#8a6844';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(bx, by - 8);
    ctx.lineTo(bx, by - 17);
    ctx.stroke();
    if (state.phase === 'bite') {
      // The universal language of fishing: a great big exclamation mark.
      const bounce = Math.abs(Math.sin(state.time * 9)) * 9;
      ctx.fillStyle = GOLD;
      ctx.strokeStyle = '#8a5f14';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(bx, by - 52 - bounce, 19, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      text('!', bx, by - 50 - bounce, 30, '#5d3d08', 'center', SERIF, 800);
      shadowText('STRIKE!  Click or Space', bx, by - 92 - bounce, 23, GOLD, 'center');
    }
  }

  function drawAim(state) {
    if (state.phase !== 'aim' && state.phase !== 'charge') return;
    const ax = state.aimX;
    const pulse = 1 + Math.sin(state.time * 3.4) * 0.08;
    ctx.strokeStyle = 'rgba(255,231,160,0.95)';
    ctx.lineWidth = 2.6;
    ctx.setLineDash([8, 7]);
    ctx.beginPath();
    ctx.ellipse(ax, VIEW.horizon + 6, 44 * pulse, 12 * pulse, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = GOLD;
    ctx.beginPath();
    ctx.arc(ax, VIEW.horizon + 6, 4, 0, Math.PI * 2);
    ctx.fill();
    const depth = clamp((ax - 430) / 780, 0, 1);
    const label = depth < 0.3 ? 'Shallows · small & eager' : depth < 0.66 ? 'Mid-water · a mixed crowd' : 'The Deep · slow, grand, rare';
    const tw = 252;
    ctx.fillStyle = 'rgba(16,34,48,0.78)';
    rr(ctx, ax - tw / 2, VIEW.horizon + 26, tw, 30, 15);
    ctx.fill();
    text(label, ax, VIEW.horizon + 42, 15.5, INK, 'center');
    if (state.phase === 'charge') {
      // Dotted flight preview to where this power would land.
      const reach = 430 + state.power * 790;
      const target = clamp(reach * 0.65 + state.aimX * 0.35, 445, 1235);
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      for (let i = 1; i < 14; i += 1) {
        const t = i / 14;
        const px = 318 + (target - 318) * t;
        const py = 300 + (VIEW.horizon + 2 - 300) * t - Math.sin(t * Math.PI) * 190;
        ctx.beginPath();
        ctx.arc(px, py, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = GOLD;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(target, VIEW.horizon + 6, 30, 9, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // ---- HUD ----------------------------------------------------------------------
  function drawHud(state, game, ui) {
    const derived = game.derived;
    ctx.fillStyle = 'rgba(13,30,44,0.82)';
    ctx.fillRect(0, 0, VIEW.width, 58);
    ctx.fillStyle = 'rgba(255,215,140,0.5)';
    ctx.fillRect(0, 58, VIEW.width, 1.6);
    // Lantern mark + title.
    ctx.fillStyle = GOLD;
    rr(ctx, 20, 14, 20, 30, 5);
    ctx.fill();
    ctx.fillStyle = '#fff3d0';
    ctx.beginPath();
    ctx.ellipse(30, 30, 5, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(30, 14);
    ctx.lineTo(30, 7);
    ctx.stroke();
    text('LANTERN TIDE', 52, 24, 24, INK, 'left', SERIF, 700);
    text('a fishing day on the quiet lake', 53, 45, 13.5, MUTED, 'left', SANS, 500);

    // Day, clock and weather in the middle.
    const weather = WEATHERS[state.weather];
    text(`Day ${state.day}`, 512, 21, 19, INK, 'center', SERIF, 700);
    text(`${formatClock(state.minute)} · ${weather.name}`, 512, 44, 15, MUTED, 'center');
    // Sun-path progress: dawn to lantern time.
    const dayFrac = clamp((state.minute - DAY.startMinute) / (DAY.endMinute - DAY.startMinute), 0, 1);
    bar(612, 20, 150, 9, dayFrac, GOLD);
    text('06:00', 612, 43, 12, MUTED, 'left');
    text('20:00', 762, 43, 12, MUTED, 'right');
    ctx.fillStyle = GOLD;
    ctx.beginPath();
    ctx.arc(612 + dayFrac * 150, 24.5, 7, 0, Math.PI * 2);
    ctx.fill();

    // Coins, creel and quota on the right.
    coinIcon(818, 29, 12);
    text(`${state.coins}`, 838, 30, 23, GOLD, 'left', SANS, 800);
    text(`Creel ${state.creel.length}/${derived.creelCap()}`, 928, 21, 17, INK, 'left', SANS, 700);
    text(`${derived.creelValue()}c of fish`, 928, 44, 14, MUTED, 'left');
    const earned = state.dayEarned + derived.creelValue();
    text(`Quota ${earned}/${derived.quota()}c`, 1078, 21, 17, earned >= derived.quota() ? '#9fe8a8' : INK, 'left', SANS, 700);
    bar(1078, 38, 168, 10, earned / derived.quota(), earned >= derived.quota() ? '#7fd08a' : GOLD);
    if (state.combo > 1) {
      ctx.fillStyle = 'rgba(146,90,16,0.92)';
      rr(ctx, 18, 66, 158, 30, 15);
      ctx.fill();
      text(`Perfect combo ×${state.combo}`, 97, 82, 15.5, '#ffe9a8', 'center', SANS, 800);
    }
    void ui;
  }

  function drawBottomBar(state, game, ui) {
    ctx.fillStyle = 'rgba(13,30,44,0.86)';
    ctx.fillRect(0, VIEW.height - 46, VIEW.width, 46);
    ctx.fillStyle = 'rgba(255,215,140,0.45)';
    ctx.fillRect(0, VIEW.height - 46, VIEW.width, 1.6);
    const hints = {
      aim: 'Move mouse / ← → to aim · hold Click or Space to charge the cast',
      charge: 'Release to cast — the gold ring is where the lure will land',
      cast: 'Away it flies…',
      wait: 'Wait for the bobber to plunge… striking early spooks the fish',
      bite: 'STRIKE NOW — Click or Space!',
      reel: 'Hold to reel · release while it runs · keep tension out of the red',
      catch: 'Enter / click Keep to count it in the creel · R to release',
      log: 'Sell the catch, spend the coins, then start the next day',
    };
    text(hints[state.phase] || '', 18, VIEW.height - 22, 16, INK, 'left', SANS, 600);
    // Bait tin.
    let bx = 700;
    text('Bait', bx - 8, VIEW.height - 22, 14, MUTED, 'right');
    BAITS.forEach((bait, i) => {
      const selected = i === state.baitIdx;
      const w = 104;
      ctx.fillStyle = selected ? '#8a5f14' : 'rgba(255,255,255,0.1)';
      rr(ctx, bx, VIEW.height - 39, w, 32, 9);
      ctx.fill();
      if (selected) {
        ctx.strokeStyle = GOLD;
        ctx.lineWidth = 1.8;
        rr(ctx, bx, VIEW.height - 39, w, 32, 9);
        ctx.stroke();
      }
      const short = ['Garden Worm', 'Corn 2c', 'Spinner 4c', 'Glow Grub 7c'][i];
      text(short, bx + w / 2, VIEW.height - 22, 13.5, selected ? '#ffe9a8' : MUTED, 'center', SANS, 700);
      buttons.push({ id: `bait:${i}`, x: bx, y: VIEW.height - 39, w, h: 32 });
      bx += w + 7;
    });
    button('log', 1152, VIEW.height - 39, 56, 32, 'Log', { size: 15 });
    button('help', 1214, VIEW.height - 39, 56, 32, 'Help', { size: 15 });
    if (ui.muted) text('muted (M)', 1144, VIEW.height - 22, 13, MUTED, 'right');
    void game;
  }

  function drawMeters(state) {
    if (state.phase === 'charge') {
      const x = 76;
      const y = 556;
      panel(x, y, 330, 96, 16);
      text('CAST POWER', x + 20, y + 24, 15, MUTED, 'left', SANS, 800);
      text(`${Math.round(state.power * 100)}%`, x + 310, y + 24, 19, GOLD, 'right', SANS, 800);
      // Gradient power bar with a sweet-spot notch near the aim ring.
      const grad = ctx.createLinearGradient(x + 20, 0, x + 310, 0);
      grad.addColorStop(0, '#7fd08a');
      grad.addColorStop(0.65, GOLD);
      grad.addColorStop(1, '#e86a4a');
      bar(x + 20, y + 42, 290, 18, state.power, grad);
      text('short', x + 20, y + 78, 13, MUTED, 'left');
      text('release to fly!', x + 165, y + 78, 14.5, INK, 'center', SANS, 700);
      text('the deep', x + 310, y + 78, 13, MUTED, 'right');
    }
    if (state.phase === 'reel' && state.hooked) {
      const h = state.hooked;
      const x = 372;
      const y = 548;
      const w = 560;
      panel(x, y, w, 112, 16);
      const modeLabel = h.stamina <= 0 ? 'TIRED — reel it in!'
        : h.mode === 'run' ? 'IT RUNS — ease off!'
          : h.mode === 'thrash' ? 'THRASHING — careful…' : 'It rests — reel now';
      const modeColor = h.stamina <= 0 ? '#9fe8a8' : h.mode === 'run' ? '#ff9d7a' : h.mode === 'thrash' ? GOLD : '#a8dcff';
      text(`${h.species.name} · ${h.kg.toFixed(1)} kg`, x + 22, y + 24, 18, INK, 'left', SERIF, 700);
      text(modeLabel, x + w - 22, y + 24, 17, modeColor, 'right', SANS, 800);
      // Tension bar with safe / sweet / danger zones.
      const tx = x + 22;
      const tw = w - 44;
      ctx.fillStyle = 'rgba(127,208,138,0.35)';
      rr(ctx, tx, y + 42, tw * 0.32, 17, 8);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,215,94,0.4)';
      ctx.fillRect(tx + tw * 0.32, y + 42, tw * 0.56, 17);
      ctx.fillStyle = 'rgba(232,106,74,0.55)';
      rr(ctx, tx + tw * 0.88, y + 42, tw * 0.12, 17, 8);
      ctx.fill();
      const tensionX = tx + clamp(h.tension / 112, 0, 1) * tw;
      ctx.fillStyle = h.tension >= 100 ? '#ff5a3c' : '#ffffff';
      rr(ctx, tensionX - 5, y + 37, 10, 27, 5);
      ctx.fill();
      ctx.strokeStyle = 'rgba(20,34,44,0.7)';
      ctx.lineWidth = 1.6;
      rr(ctx, tensionX - 5, y + 37, 10, 27, 5);
      ctx.stroke();
      text('LINE TENSION', tx, y + 76, 12.5, MUTED, 'left', SANS, 800);
      if (h.danger > 0.05) text('SNAP WARNING!', tx + tw, y + 76, 15, '#ff8a6a', 'right', SANS, 800);
      // Distance-to-dock and fish stamina.
      text('To the dock', tx, y + 96, 13, MUTED, 'left');
      bar(tx + 96, y + 90, 180, 11, 1 - clamp(h.distance / h.startDistance, 0, 1), '#5fb6e8');
      text('Fish stamina', tx + 292, y + 96, 13, MUTED, 'left');
      bar(tx + 392, y + 90, 124, 11, clamp(h.stamina / h.maxStamina, 0, 1), '#c792ea');
    }
  }

  function drawToast(state) {
    if (state.toastTimer <= 0 || !state.toast) return;
    const alpha = clamp(state.toastTimer / 0.5, 0, 1);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = `600 19px ${SANS}`;
    const w = Math.min(880, ctx.measureText(state.toast).width + 56);
    ctx.fillStyle = 'rgba(16,34,48,0.88)';
    rr(ctx, (VIEW.width - w) / 2, 70, w, 42, 21);
    ctx.fill();
    ctx.strokeStyle = PANEL_EDGE;
    ctx.lineWidth = 1.4;
    rr(ctx, (VIEW.width - w) / 2, 70, w, 42, 21);
    ctx.stroke();
    text(state.toast, VIEW.width / 2, 92, 19, INK, 'center');
    ctx.restore();
  }

  function drawFloaters(state) {
    for (const f of state.floaters) {
      ctx.save();
      ctx.globalAlpha = clamp(f.life / 0.7, 0, 1);
      shadowText(f.text, f.x, f.y, 22, f.color, 'center');
      ctx.restore();
    }
  }

  // ---- catch card ---------------------------------------------------------------
  function drawCatchCard(state, game) {
    const c = state.lastCatch;
    if (!c) return;
    const sp = c.species;
    const rarity = RARITY[sp.rarity];
    const x = 812;
    const y = 86;
    const w = 424;
    const h = 448;
    panel(x, y, w, h, 20);
    ctx.fillStyle = rarity.color;
    rr(ctx, x, y, w, 8, 4);
    ctx.fill();
    text(c.perfect ? 'PERFECT CATCH!' : 'YOU CAUGHT…', x + w / 2, y + 36, 16, MUTED, 'center', SANS, 800);
    // The fish, presented over a ripple disc.
    const disc = ctx.createRadialGradient(x + w / 2, y + 138, 10, x + w / 2, y + 138, 150);
    disc.addColorStop(0, 'rgba(95,182,232,0.4)');
    disc.addColorStop(1, 'rgba(95,182,232,0)');
    ctx.fillStyle = disc;
    ctx.fillRect(x + 30, y + 44, w - 60, 200);
    ctx.strokeStyle = 'rgba(190,230,248,0.5)';
    ctx.lineWidth = 2;
    for (const r of [58, 92, 126]) {
      ctx.beginPath();
      ctx.ellipse(x + w / 2, y + 168, r, r * 0.22, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    const bob = Math.sin(state.time * 2.6) * 5;
    drawFish(ctx, sp, x + w / 2, y + 136 + bob, Math.min(1.9, 300 / sp.len), 1, state.time * 7);
    text(sp.name, x + w / 2, y + 232, 33, INK, 'center', SERIF, 700);
    stars(x + w / 2 - 44, y + 264, rarity.stars, 17);
    text(rarity.name, x + w / 2 + 58, y + 265, 16, rarity.color, 'left', SANS, 800);
    // Weight / value / creel count: the catch, counted.
    const stats = [
      [`${c.kg.toFixed(2)} kg`, 'weight'],
      [`${c.value} coins`, 'worth'],
      [`${state.creel.length + 1} of ${game.derived.creelCap()}`, 'in creel'],
    ];
    stats.forEach(([big, small], i) => {
      const sx = x + 24 + i * ((w - 48) / 3);
      ctx.fillStyle = 'rgba(255,255,255,0.07)';
      rr(ctx, sx, y + 288, (w - 64) / 3, 62, 12);
      ctx.fill();
      text(big, sx + (w - 64) / 6, y + 312, 19, i === 1 ? GOLD : INK, 'center', SANS, 800);
      text(small, sx + (w - 64) / 6, y + 336, 13, MUTED, 'center');
    });
    text(`“${sp.note}”`, x + w / 2, y + 372, 16.5, '#d8e4e8', 'center', SERIF, 500);
    const full = state.creel.length >= game.derived.creelCap();
    button('keep', x + 24, y + h - 62, 196, 44, full ? 'Creel full!' : 'Keep it  (Enter)', {
      fill: '#3f8a52', size: 18, disabled: full,
    });
    button('release', x + w - 220, y + h - 62, 196, 44, 'Release  (R)', { fill: '#2e6b7a', size: 18 });
    // Counted tally on the left, so the day's haul is always visible.
    drawCreelTally(state, game, 24, 388);
  }

  function drawCreelTally(state, game, x, y) {
    const rows = state.dayLog.slice(-6);
    const h = 64 + Math.max(1, rows.length) * 27;
    panel(x, y, 318, h, 16);
    text(`CREEL · ${state.creel.length}/${game.derived.creelCap()} counted`, x + 18, y + 24, 15, GOLD, 'left', SANS, 800);
    text(`${game.derived.creelValue()}c`, x + 300, y + 24, 16, INK, 'right', SANS, 800);
    if (rows.length === 0) {
      text('Nothing kept yet today.', x + 18, y + 56, 15, MUTED, 'left');
      return;
    }
    rows.forEach((f, i) => {
      const ry = y + 56 + i * 27;
      text('✓', x + 20, ry, 16, '#7fd08a', 'left', SANS, 800);
      drawFish(ctx, f.species, x + 62, ry, 0.34, 1, 1.2);
      text(f.species.name, x + 96, ry, 15.5, INK, 'left', SANS, 600);
      text(`${f.kg.toFixed(1)}kg · ${f.value}c`, x + 300, ry, 14.5, MUTED, 'right');
    });
  }

  // ---- log & shop -----------------------------------------------------------------
  function drawLog(state, game) {
    ctx.fillStyle = 'rgba(8,20,32,0.55)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    const x = 64;
    const y = 72;
    const w = VIEW.width - 128;
    const h = 572;
    panel(x, y, w, h, 22);
    const derived = game.derived;
    const dayOver = state.minute >= DAY.endMinute;
    text(dayOver ? `Day ${state.day} — the day’s worth` : `Day ${state.day} log & dockside shop`,
      x + 30, y + 38, 31, INK, 'left', SERIF, 700);
    coinIcon(x + w - 196, y + 38, 13);
    text(`${state.coins} coins`, x + w - 174, y + 39, 22, GOLD, 'left', SANS, 800);

    // Left: today's catch list and totals.
    const lx = x + 30;
    text('TODAY’S CATCH', lx, y + 84, 15, MUTED, 'left', SANS, 800);
    const rows = state.dayLog.slice(-9);
    if (rows.length === 0) text('No fish kept yet — the lake is waiting.', lx, y + 116, 16, MUTED, 'left');
    rows.forEach((f, i) => {
      const ry = y + 114 + i * 31;
      drawFish(ctx, f.species, lx + 30, ry, 0.4, 1, 1.2);
      text(f.species.name, lx + 66, ry, 16, INK, 'left', SANS, 600);
      text(`${formatClock(f.minute)}`, lx + 238, ry, 14, MUTED, 'right');
      text(`${f.kg.toFixed(2)} kg`, lx + 316, ry, 15, MUTED, 'right');
      text(`${f.value}c`, lx + 366, ry, 16, GOLD, 'right', SANS, 800);
    });
    const totalsY = y + 114 + 9 * 31 + 8;
    ctx.strokeStyle = 'rgba(255,215,140,0.35)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(lx, totalsY - 16);
    ctx.lineTo(lx + 366, totalsY - 16);
    ctx.stroke();
    const earned = state.dayEarned + derived.creelValue();
    const quotaMet = earned >= derived.quota();
    text(`Caught ${state.stats.caught} · escaped ${state.stats.escaped} · perfect hooks ${state.stats.perfect}`,
      lx, totalsY + 4, 15, MUTED, 'left');
    text(`Day’s worth ${earned}c of ${derived.quota()}c quota ${quotaMet ? '— quota met!' : ''}`,
      lx, totalsY + 30, 17, quotaMet ? '#9fe8a8' : INK, 'left', SANS, 800);
    bar(lx, totalsY + 46, 366, 11, earned / derived.quota(), quotaMet ? '#7fd08a' : GOLD);
    if (state.stats.bestName) {
      text(`Best ever: ${state.stats.bestName}, ${state.stats.bestKg.toFixed(1)} kg`, lx, totalsY + 76, 14.5, MUTED, 'left');
    }

    // Middle: species collection.
    const mx = x + 446;
    text(`SPECIES LOG · ${Object.keys(state.collection).length}/${SPECIES.length} found`,
      mx, y + 84, 15, MUTED, 'left', SANS, 800);
    SPECIES.forEach((sp, i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const cx = mx + col * 172;
      const cy = y + 108 + row * 56;
      const found = state.collection[sp.id];
      ctx.fillStyle = found ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.03)';
      rr(ctx, cx, cy, 164, 50, 11);
      ctx.fill();
      if (found) {
        drawFish(ctx, sp, cx + 34, cy + 23, Math.min(0.46, 58 / sp.len), 1, 1.2);
        text(sp.name, cx + 68, cy + 16, 12.5, INK, 'left', SANS, 700);
        text(`×${found.count} · best ${found.bestKg.toFixed(1)}kg`, cx + 68, cy + 35, 12, MUTED, 'left');
      } else {
        ctx.save();
        ctx.globalAlpha = 0.32;
        drawFish(ctx, { ...sp, body: '#5a6b76', belly: '#5a6b76', fin: '#46545e', pattern: 'plain' },
          cx + 34, cy + 23, Math.min(0.46, 58 / sp.len), 1, 1.2);
        ctx.restore();
        text('? ? ?', cx + 68, cy + 16, 14, MUTED, 'left', SERIF, 700);
        text(RARITY[sp.rarity].name, cx + 68, cy + 35, 12, RARITY[sp.rarity].color, 'left');
      }
    });

    // Right: the shop.
    const sx = x + 812;
    text('DOCKSIDE SHOP', sx, y + 84, 15, MUTED, 'left', SANS, 800);
    SHOP.forEach((item, i) => {
      const iy = y + 104 + i * 62;
      const level = state.upgrades[item.id];
      const maxed = level >= item.prices.length;
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      rr(ctx, sx, iy, w - 842, 54, 12);
      ctx.fill();
      text(`${i + 1}. ${item.name}`, sx + 14, iy + 17, 16, INK, 'left', SANS, 700);
      text(item.blurb, sx + 14, iy + 38, 13, MUTED, 'left');
      for (let p = 0; p < 3; p += 1) {
        ctx.fillStyle = p < level ? GOLD : 'rgba(255,255,255,0.2)';
        ctx.beginPath();
        ctx.arc(sx + 156 + p * 17, iy + 17, 6, 0, Math.PI * 2);
        ctx.fill();
      }
      if (maxed) {
        text('MAX', sx + w - 856, iy + 27, 15, GOLD, 'right', SANS, 800);
      } else {
        button(`buy:${item.id}`, sx + w - 942, iy + 9, 86, 36, `${item.prices[level]}c`, {
          size: 16, fill: state.coins >= item.prices[level] ? '#8a5f14' : '#4a5a63',
          disabled: state.coins < item.prices[level],
        });
      }
    });

    // Footer actions.
    const fy = y + h - 64;
    button('sell', lx, fy, 240, 46,
      state.creel.length ? `Sell creel · ${derived.creelValue()}c  (S)` : 'Creel empty',
      { fill: '#3f8a52', size: 17, disabled: state.creel.length === 0 });
    if (dayOver) {
      button('nextday', x + w - 330, fy, 300, 46, `Start day ${state.day + 1}  (N)`, { fill: '#8a5f14', size: 18 });
    } else {
      button('close', x + w - 330, fy, 300, 46, 'Back to fishing  (L)', { fill: '#2e6b7a', size: 18 });
    }
    text('Keys 1–6 buy · S sells · L closes', x + w / 2, fy + 23, 14, MUTED, 'center');
  }

  // ---- help ---------------------------------------------------------------------
  function drawHelp(state, ui) {
    ctx.fillStyle = 'rgba(8,20,32,0.55)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    const x = 290;
    const y = 84;
    const w = 700;
    const h = 540;
    panel(x, y, w, h, 22);
    text('How to fish Lantern Tide', x + w / 2, y + 44, 32, INK, 'center', SERIF, 700);
    const lines = [
      ['Aim', 'Mouse or ← → chooses where on the lake to cast. Farther is deeper:'],
      ['', 'shallows are eager and small, the deep is slow, grand and rare.'],
      ['Cast', 'Hold Click or Space to charge power, release to let it fly.'],
      ['Wait', 'Watch the shadows circle your bobber. Nibbles are not bites!'],
      ['Strike', 'When the bobber plunges and “!” appears, click fast — a strike'],
      ['', 'in the first blink is a PERFECT HOOK and starts a combo.'],
      ['Reel', 'Hold to reel. Ease off while the fish RUNS or tension snaps'],
      ['', 'the line. Keep tension in the gold to tire the fish out.'],
      ['Count', 'Keep the catch to count it in the creel, or release it for'],
      ['', 'goodwill coins. A full creel must be sold at the log.'],
      ['The day', 'Each cast costs clock. At 20:00 the log tallies what the day'],
      ['', 'was worth: sell, upgrade rod, line, creel and lantern, repeat.'],
      ['Keys', 'Q / E bait · L log & shop · H help · M mute · P pause'],
    ];
    lines.forEach(([head, body], i) => {
      const ly = y + 96 + i * 31;
      if (head) text(head, x + 44, ly, 17, GOLD, 'left', SERIF, 700);
      text(body, x + 150, ly, 16.5, INK, 'left', SANS, 500);
    });
    button('close', x + w / 2 - 130, y + h - 66, 260, 46, 'Back to the lake  (H)', { fill: '#2e6b7a', size: 17 });
    void state;
    void ui;
  }

  // ---- the frame ------------------------------------------------------------------
  function draw(state, game, ui = {}) {
    buttons.length = 0;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#0d1e2c';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    if (state.shake > 0.1) {
      ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
    }
    const pal = paletteAt(state.minute);
    drawSky(ctx, state, pal);
    drawWater(ctx, state, pal);

    // Fish under the surface: ambient cruisers first, then the star of the cast.
    for (const f of state.ambient) {
      drawFish(ctx, f.species, f.x, f.y + Math.sin(f.phase) * 4, f.scale, f.dir, f.phase * 3, 0.82);
    }
    if (state.curious && (state.phase === 'wait' || state.phase === 'bite')) {
      const c = state.curious;
      drawFish(ctx, c.species, c.x, c.y, c.scale, c.dir || 1, state.time * 6);
      if (state.phase === 'wait') {
        ctx.strokeStyle = 'rgba(255,231,160,0.5)';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 6]);
        ctx.beginPath();
        ctx.ellipse(c.x, c.y, c.species.len * 0.62, c.species.len * 0.3, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }
    if (state.hooked && state.phase === 'reel') {
      const h = state.hooked;
      drawFish(ctx, h.species, h.x, h.y, 1.05, -1, state.time * (h.mode === 'rest' ? 5 : 11));
    }
    drawSurface(ctx, state, pal);
    drawDock(ctx, state, pal);
    const pose = drawAngler(ctx, state);
    drawAim(state);
    const lineEnd = drawLine(state, pose);
    if (state.phase === 'cast') {
      ctx.fillStyle = '#d84f35';
      ctx.beginPath();
      ctx.arc(state.lure.x, state.lure.y, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fdf6e8';
      ctx.beginPath();
      ctx.arc(state.lure.x, state.lure.y + 2.5, 6, 0, Math.PI);
      ctx.fill();
    }
    if (state.phase === 'catch' && state.lastCatch) {
      // The prize, held up at the dock for admiration.
      drawFish(ctx, state.lastCatch.species, 392, VIEW.horizon - 74 + Math.sin(state.time * 3) * 4,
        Math.min(1.15, 190 / state.lastCatch.species.len), 1, state.time * 8);
      void lineEnd;
    }
    drawBobber(state);

    // Particles over everything in the scene.
    for (const p of state.particles) {
      ctx.save();
      ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    drawWeather(ctx, state, pal);

    drawHud(state, game, ui);
    drawBottomBar(state, game, ui);
    drawMeters(state);
    if (state.phase === 'catch') drawCatchCard(state, game);
    drawFloaters(state);
    drawToast(state);
    if (state.overlay === 'log') drawLog(state, game);
    if (state.overlay === 'help') drawHelp(state, ui);
    if (state.paused && !state.overlay) {
      ctx.fillStyle = 'rgba(8,20,32,0.5)';
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);
      panel(490, 290, 300, 130, 20);
      text('Paused', VIEW.width / 2, 338, 36, INK, 'center', SERIF, 700);
      text('P to resume · the fish wait', VIEW.width / 2, 382, 16, MUTED, 'center');
    }
  }

  return { draw, toLogical, buttons };
}
