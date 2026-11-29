// Tumble Yard — tuning numbers, palette and tool definitions in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to
// the window, so no physics rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720 };
export const STEP = 1 / 60;
export const GRAVITY = 1500;
export const GROUND_Y = 648;
export const GAP = { x0: 560, x1: 760, y: 648 };

// Tools the player picks from the toolbar (keys 1-8).
export const TOOLS = {
  beam: { key: '1', label: 'Beam', hint: 'Drag to lay a wooden beam' },
  block: { key: '2', label: 'Block', hint: 'Click to drop a crate' },
  ball: { key: '3', label: 'Ball', hint: 'Click to drop a bouncy ball' },
  wheel: { key: '4', label: 'Wheel', hint: 'Click to drop a rolling wheel' },
  rope: { key: '5', label: 'Rope', hint: 'Drag to hang a rope' },
  wreck: { key: '6', label: 'Wrecker', hint: 'Click to swing the wrecking ball' },
  grab: { key: '7', label: 'Grab', hint: 'Drag parts around with the mouse' },
  erase: { key: '8', label: 'Erase', hint: 'Click a part to remove it' },
};
export const TOOL_ORDER = ['beam', 'block', 'ball', 'wheel', 'rope', 'wreck', 'grab', 'erase'];

// Challenge definitions: bridge the gap, reach the sky line, knock the stack down.
export const CHALLENGES = {
  bridge: {
    id: 'bridge', name: 'BRIDGE THE GAP', target: 250,
    blurb: 'Build a bridge over the pit so the test ball rolls to the flag.',
  },
  tower: {
    id: 'tower', name: 'SKY TOWER', target: 300,
    blurb: 'Stack parts above the gold line and hold them there for 3 seconds.',
  },
  demolish: {
    id: 'demolish', name: 'DEMOLITION', target: 200,
    blurb: 'Knock every red target brick off its perch with the wrecker.',
  },
};

export const PALETTE = {
  skyTop: '#2b4a6f', skyMid: '#7fb2d9', skyLow: '#f6d9a0',
  ground: '#5d7a4a', groundDark: '#48603a', dirt: '#8a6b4f',
  wood: '#b07a3e', woodDark: '#8a5c28', woodLight: '#d9a05b',
  crate: '#c98f4e', crateDark: '#9c6a33',
  metal: '#7d8aa0', metalDark: '#55627a',
  rope: '#e8dcc0', ball: '#e5534b', wheel: '#3d4451',
  wreck: '#2f333a', flag: '#2ecc71', gold: '#f2c94c',
  panel: '#1d2733', panelEdge: '#3a4a5e', text: '#f4f1e8', muted: '#aeb9c6',
  accent: '#ffb347', danger: '#e5534b',
};
export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
export const BEST_KEY = 'tumble-yard.best';
