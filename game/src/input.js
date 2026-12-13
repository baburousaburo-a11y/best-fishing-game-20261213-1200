// Lantern Tide — keyboard and mouse, translated into game intentions.
//
// The loop polls `hold` (is the cast/reel button down?) and `aimX` (where
// is the mouse pointing on the lake?) every frame, and drains two edge
// queues: presses/releases of the main action (Space or mouse button) and
// one-shot keys (L for the log, H for help, and so on). Edges are queued
// rather than sampled so a quick tap between frames still counts.

export function createInput(canvas, toLogical) {
  const input = {
    hold: false,
    aimX: null,
    mouseX: -100,
    mouseY: -100,
    presses: [], // { type: 'down' | 'up', x, y }
    keys: [], // KeyboardEvent.code strings, edge-triggered
    aimDelta: 0,
  };
  const held = new Set();

  function refreshAimDelta() {
    const left = held.has('ArrowLeft') || held.has('KeyA');
    const right = held.has('ArrowRight') || held.has('KeyD');
    input.aimDelta = (right ? 1 : 0) - (left ? 1 : 0);
  }

  window.addEventListener('keydown', (event) => {
    if (event.repeat) {
      if (['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.code)) event.preventDefault();
      return;
    }
    held.add(event.code);
    refreshAimDelta();
    if (event.code === 'Space') {
      input.hold = true;
      input.presses.push({ type: 'down', x: input.mouseX, y: input.mouseY, via: 'key' });
      event.preventDefault();
    } else {
      input.keys.push(event.code);
      if (event.code.startsWith('Arrow')) event.preventDefault();
    }
  });

  window.addEventListener('keyup', (event) => {
    held.delete(event.code);
    refreshAimDelta();
    if (event.code === 'Space') {
      input.hold = false;
      input.presses.push({ type: 'up', x: input.mouseX, y: input.mouseY, via: 'key' });
    }
  });

  canvas.addEventListener('pointermove', (event) => {
    const p = toLogical(event.clientX, event.clientY);
    input.mouseX = p.x;
    input.mouseY = p.y;
    input.aimX = p.x;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const p = toLogical(event.clientX, event.clientY);
    input.mouseX = p.x;
    input.mouseY = p.y;
    input.aimX = p.x;
    input.hold = true;
    input.presses.push({ type: 'down', x: p.x, y: p.y, via: 'mouse' });
    canvas.setPointerCapture?.(event.pointerId);
  });
  const releasePointer = (event) => {
    const p = toLogical(event.clientX, event.clientY);
    input.hold = false;
    input.presses.push({ type: 'up', x: p.x, y: p.y, via: 'mouse' });
  };
  canvas.addEventListener('pointerup', releasePointer);
  canvas.addEventListener('pointercancel', releasePointer);

  // A button released while the tab is hidden never sends its event:
  // let go of everything on blur so the reel cannot stick on.
  window.addEventListener('blur', () => {
    held.clear();
    input.hold = false;
    refreshAimDelta();
  });

  return input;
}
