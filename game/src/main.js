// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps, and the renderer paints what is there. The game moves
// between three screens: title, play and paused.
// ?seed=N fixes the random pattern. ?shot=start|play|collapse|result (with
// &seed=N) stages that scene instead of running the loop, paints it twice
// and sets window.__shotReady for a screenshot.
import { BEST_KEY, STEP, TOOL_ORDER } from './config.js';
import { createRandom } from './random.js';
import { createWorld, stepWorld, setChallenge, resetWorld, wakeGroup, spawnBeam, spawnCrate, spawnBall, spawnWheel, spawnRope, spawnWrecker, dropTestBall, eraseAt, EVENT_BREAK, EVENT_SCORE, EVENT_WIN } from './world.js';
import { ACTION_CONFIRM, ACTION_PAUSE, ACTION_TEST, ACTION_WIND, ACTION_QUAKE, ACTION_CLEAR, createInput } from './input.js';
import { createRenderer, toolbarRects, SCREEN_PLAY, SCREEN_PAUSED, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';
import { createSound } from './sound.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const sound = createSound();

function readBest() {
  try { return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0; } catch { return 0; }
}
function saveBest(value) {
  try { window.localStorage.setItem(BEST_KEY, String(value)); } catch { /* storage off: best lasts this visit only */ }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world, scene.screen, scene.tool, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let tool = 'beam';
  let accumulator = 0;
  let last = performance.now();
  let grabPoint = null;

  function announce(message) { status.textContent = message; }

  function startGame() {
    screen = SCREEN_PLAY;
    announce('Tumble Yard. Build with the mouse, keys 1 to 8 pick tools.');
  }

  /** Apply one finished drag for the beam and rope tools. */
  function applyDrag(d) {
    if (tool === 'beam') { if (spawnBeam(world, d.x0, d.y0, d.x1, d.y1)) sound.pop(); }
    if (tool === 'rope') { if (spawnRope(world, d.x0, d.y0, d.x1, d.y1)) sound.pop(); }
  }

  /** Apply one click in the yard for the single-part tools. */
  function applyClick(p) {
    if (p.y < 90) return;
    if (tool === 'block') { spawnCrate(world, p.x, p.y); sound.pop(); }
    else if (tool === 'ball') { spawnBall(world, p.x, p.y); sound.pop(); }
    else if (tool === 'wheel') { spawnWheel(world, p.x, p.y); sound.pop(); }
    else if (tool === 'wreck') { spawnWrecker(world, p.x, p.y); sound.pop(); }
    else if (tool === 'erase') { if (eraseAt(world, p.x, p.y)) sound.pop(); }
    else if (tool === 'grab') { grabPoint = world.sim.points.find((q) => Math.hypot(q.x - p.x, q.y - p.y) < 30) ?? null; if (grabPoint) wakeGroup(world, grabPoint); }
  }

  function handleActions() {
    const actions = input.takeActions();
    const tk = input.takeToolKey();
    if (tk) { tool = tk; announce(`${tool} tool selected.`); }
    const ck = input.takeChallengeKey();
    if (ck) { setChallenge(world, ck); announce(`Challenge: ${world.challenge}.`); }
    const click = input.takeClick();
    if (click && screen === SCREEN_TITLE) { startGame(); return; }
    if (click) {
      if (click.y < 90) {
        // Toolbar: a tool button, or the challenge tabs at the right end.
        for (const r of toolbarRects()) {
          if (click.x >= r.x && click.x <= r.x + r.w && click.y >= r.y && click.y <= r.y + r.h) {
            tool = r.id; announce(`${tool} tool selected.`); return;
          }
        }
        if (click.x > 972) {
          const idx = Math.floor((click.x - 972) / 100);
          setChallenge(world, ['bridge', 'tower', 'demolish'][idx] ?? world.challenge);
        }
        return;
      }
      applyClick(click);
    }
    const drag = input.dragEnded();
    if (drag && screen === SCREEN_PLAY) applyDrag(drag);
    if (actions & ACTION_CONFIRM && screen === SCREEN_TITLE) startGame();
    else if (actions & ACTION_CONFIRM && screen === SCREEN_PAUSED) screen = SCREEN_PLAY;
    else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) { screen = SCREEN_PAUSED; announce('Paused.'); }
    else if (actions & ACTION_PAUSE && screen === SCREEN_PAUSED) screen = SCREEN_PLAY;
    if (actions & ACTION_TEST && screen === SCREEN_PLAY) { dropTestBall(world); sound.pop(); }
    if (actions & ACTION_WIND && screen === SCREEN_PLAY) {
      world.sim.windTarget = world.sim.windTarget === 0 ? 900 : 0;
      announce(world.sim.windTarget ? 'Wind on — watch light parts drift!' : 'Wind off.');
    }
    if (actions & ACTION_QUAKE && screen === SCREEN_PLAY) {
      world.sim.quake = 60; world.shake = 8; sound.thud(true);
      announce('Earthquake!');
    }
    if (actions & ACTION_CLEAR && screen === SCREEN_PLAY) { resetWorld(world); announce('Yard cleared.'); }
  }

  function step() {
    // The grab tool pins the held particle to the mouse each step.
    if (tool === 'grab' && grabPoint && input.mouseDown()) {
      const m = input.mousePos();
      grabPoint.x = m.x; grabPoint.y = m.y; grabPoint.px = m.x; grabPoint.py = m.y;
    } else grabPoint = null;
    const events = stepWorld(world, STEP);
    if (events & EVENT_BREAK) sound.snap();
    if (events & EVENT_SCORE) sound.chime();
    if (events & EVENT_WIN) { sound.win(); if (world.score > best) { best = world.score; saveBest(best); } }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_PLAY) {
      while (accumulator >= STEP) { step(); accumulator -= STEP; }
    } else if (screen === SCREEN_TITLE) {
      // The title screen idles the yard behind it so the scene stays alive.
      while (accumulator >= STEP) { stepWorld(world, STEP); accumulator -= STEP; }
    } else accumulator = 0;
    renderer.draw(world, screen, tool, best);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) { screen = SCREEN_PAUSED; announce('Paused.'); }
  });

  announce('Tumble Yard. Press Space or click to start building.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
