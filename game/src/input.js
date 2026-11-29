// Keyboard and mouse input: toolbar clicks, tool keys, drag-to-build, and the
// action keys (test ball, wind, quake, clear, pause). Mouse coordinates are
// converted into the renderer's 1280x720 logical space.
import { FIELD, TOOL_ORDER } from './config.js';
import { toolbarRects } from './render.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_TEST = 4;
export const ACTION_WIND = 8;
export const ACTION_QUAKE = 16;
export const ACTION_CLEAR = 32;

export function createInput(canvas) {
  let actions = 0;
  let mouse = { x: 0, y: 0, down: false, dragX: 0, dragY: 0, dragging: false };
  let toolKey = null;
  let challengeKey = null;
  let mouseClicked = false;

  function toLogical(e) {
    const r = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * FIELD.width,
      y: ((e.clientY - r.top) / r.height) * FIELD.height,
    };
  }

  canvas.addEventListener('pointerdown', (e) => {
    const p = toLogical(e);
    mouse.x = p.x; mouse.y = p.y; mouse.down = true;
    mouse.dragX = p.x; mouse.dragY = p.y; mouse.dragging = false;
    mouseClicked = true;
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    const p = toLogical(e);
    mouse.x = p.x; mouse.y = p.y;
    if (mouse.down && Math.hypot(p.x - mouse.dragX, p.y - mouse.dragY) > 8) mouse.dragging = true;
  });
  canvas.addEventListener('pointerup', (e) => {
    const p = toLogical(e);
    mouse.x = p.x; mouse.y = p.y; mouse.down = false;
  });
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    const k = e.key.toLowerCase();
    if (k === ' ' || k === 'enter') { actions |= ACTION_CONFIRM; e.preventDefault(); }
    if (k === 'p' || k === 'escape') actions |= ACTION_PAUSE;
    if (k === 't') actions |= ACTION_TEST;
    if (k === 'w') actions |= ACTION_WIND;
    if (k === 'q') actions |= ACTION_QUAKE;
    if (k === 'c') actions |= ACTION_CLEAR;
    if (k >= '1' && k <= '8') toolKey = TOOL_ORDER[Number(k) - 1];
    if (k === 'b') challengeKey = 'bridge';
    if (k === 'y') challengeKey = 'tower';
    if (k === 'd') challengeKey = 'demolish';
  });

  return {
    takeActions() { const a = actions; actions = 0; return a; },
    takeToolKey() { const t = toolKey; toolKey = null; return t; },
    takeChallengeKey() { const c = challengeKey; challengeKey = null; return c; },
    /** One pending click in logical coordinates, consumed once, or null. */
    takeClick() {
      if (!mouseClicked) return null;
      mouseClicked = false;
      return { x: mouse.dragX, y: mouse.dragY };
    },
    /** The current drag, if the pointer is down and has moved. */
    drag() {
      if (!mouse.down || !mouse.dragging) return null;
      return { x0: mouse.dragX, y0: mouse.dragY, x1: mouse.x, y1: mouse.y };
    },
    mouseDown() { return mouse.down; },
    mousePos() { return { x: mouse.x, y: mouse.y }; },
    /** True once when the pointer is released after a drag. */
    dragEnded() {
      if (mouse.down || !mouse.dragging) return null;
      mouse.dragging = false;
      return { x0: mouse.dragX, y0: mouse.dragY, x1: mouse.x, y1: mouse.y };
    },
  };
}
