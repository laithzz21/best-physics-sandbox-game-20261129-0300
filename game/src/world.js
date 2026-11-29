// The yard: what the player builds, the three challenges, and the score.
// Spawning helpers (spawnBeam, spawnCrate, spawnBall, spawnWheel, spawnRope,
// spawnWrecker) are the verbs the toolbar, the autopilot scenes and the
// challenges all share, so a screenshot scene is a real game state.
import { FIELD, GROUND_Y, GAP, CHALLENGES, STEP } from './config.js';
import { createSim, addPoint, addLink, makePoint, makeLink, stepSim, pickPoint, removePoint } from './physics.js';

export const EVENT_BREAK = 1;
export const EVENT_SCORE = 2;
export const EVENT_WIN = 4;

const CRATE = 46;
const BALL_R = 16;
const WHEEL_R = 24;

/** Fresh world: empty sim, bridge challenge active, no score yet. */
export function createWorld(random) {
  const world = {
    random, sim: createSim(),
    challenge: 'bridge', score: 0, best: 0, parts: 0,
    testBall: null, wrecker: null, ropeAnchor: null,
    flagReached: false, towerHeld: 0, towerWon: false,
    demolishLeft: 0, demolishWon: false, won: false,
    banner: '', bannerTime: 0, time: 0, shake: 0, groupSeq: 0, groups: {},
    message: 'Build a bridge over the pit — then roll the test ball across!',
  };
  setupChallenge(world);
  return world;
}

/** Lay the challenge's starting scenery (perches, flag, target stack). */
export function setupChallenge(world) {
  const sim = world.sim;
  sim.points = []; sim.links = []; world.testBall = null; world.wrecker = null;
  world.flagReached = false; world.towerHeld = 0; world.towerWon = false;
  world.demolishWon = false; world.won = false; world.banner = ''; world.parts = 0;
  world.groups = {};
  if (world.challenge === 'demolish') {
    // A stack of red target bricks on a wooden shelf held up by two legs.
    // Knock them off the shelf: a brick counts as down once it falls below it.
    const shelf = spawnBeam(world, 880, 500, 1020, 500);
    shelf[0].pinned = true;
    shelf[shelf.length - 1].pinned = true;
    spawnBeam(world, 892, 500, 892, 648);
    spawnBeam(world, 1008, 500, 1008, 648);
    for (const x of [905, 955, 1005]) spawnTargetBrick(world, x, 477);
    for (const x of [930, 980]) spawnTargetBrick(world, x, 429);
    spawnTargetBrick(world, 955, 381);
    world.demolishLeft = 6;
    world.message = 'Swing the wrecker (key 6) and knock every red brick off the shelf!';
  } else if (world.challenge === 'tower') {
    world.message = 'Build a structure above the gold line and hold it for 3 seconds!';
  } else {
    world.message = 'Build a bridge over the pit — then roll the test ball across!';
  }
}

function spawnTargetBrick(world, x, y) {
  const pts = [];
  for (const [dx, dy] of [[-22, -22], [22, -22], [22, 22], [-22, 22]]) {
    pts.push(addPoint(world.sim, makePoint(x + dx, y + dy, { mass: 1.2, colour: '#e5534b' })));
  }
  for (let i = 0; i < 4; i += 1) {
    addLink(world.sim, makeLink(pts[i], pts[(i + 1) % 4], { stiff: 1, strain: 0.45, kind: 'crate', colour: '#e5534b', width: 6 }));
  }
  addLink(world.sim, makeLink(pts[0], pts[2], { stiff: 0.6, strain: 0.45, kind: 'crate', colour: '#e5534b', width: 4 }));
  addLink(world.sim, makeLink(pts[1], pts[3], { stiff: 0.6, strain: 0.45, kind: 'crate', colour: '#e5534b', width: 4 }));
  pts.forEach((p) => { p.target = true; p.part = 'target'; });
  const gid = `t${++world.groupSeq}`;
  for (const p of pts) p.group = gid;
  world.parts += 1;
  return pts;
}

/** A wooden beam between two points; long beams sag and snap under load.
 *  An endpoint near an existing particle joins it, so beams chain together
 *  into bridges and frames instead of lying as loose planks. */
export function spawnBeam(world, x0, y0, x1, y1) {
  const len = Math.hypot(x1 - x0, y1 - y0);
  if (len < 24) return null;
  const n = Math.max(2, Math.min(6, Math.round(len / 60)));
  const pts = [];
  for (let i = 0; i < n; i += 1) {
    const t = i / (n - 1);
    const x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t;
    const near = (i === 0 || i === n - 1) ? pickPoint(world.sim, x, y, 28) : null;
    const pt = near ?? addPoint(world.sim, makePoint(x, y, { mass: 0.8, colour: '#b07a3e' }));
    pt.part = 'beam';
    pts.push(pt);
  }
  for (let i = 0; i < n - 1; i += 1) {
    if (pts[i] === pts[i + 1]) continue;
    addLink(world.sim, makeLink(pts[i], pts[i + 1], { stiff: 1, strain: 0.16, kind: 'beam', colour: '#b07a3e', width: 8 }));
  }
  // Bending links (every second point): a beam is a stiff plank, not a rope —
  // without them a long beam buckles at its joints under its own weight.
  for (let i = 0; i < n - 2; i += 1) {
    if (pts[i] === pts[i + 2]) continue;
    addLink(world.sim, makeLink(pts[i], pts[i + 2], { stiff: 0.8, strain: 0.3, kind: 'beam', colour: '#b07a3e', width: 4 }));
  }
  world.parts += 1;
  return pts;
}

/** A ready-made bridge across the pit: two pinned rails a ball can roll on. */
export function spawnBridgeSpan(world) {
  for (const y of [628, 642]) {
    const pts = [];
    for (let i = 0; i <= 9; i += 1) {
      const x = 540 + (i * 244) / 9;
      const p = addPoint(world.sim, makePoint(x, y, { mass: 0.8, colour: '#b07a3e' }));
      p.part = 'beam';
      if (i === 0 || i === 9) p.pinned = true;
      pts.push(p);
    }
    for (let i = 0; i < pts.length - 1; i += 1) {
      addLink(world.sim, makeLink(pts[i], pts[i + 1], { stiff: 1, strain: 0.2, kind: 'beam', colour: '#b07a3e', width: 8 }));
    }
    for (let i = 0; i < pts.length - 2; i += 1) {
      addLink(world.sim, makeLink(pts[i], pts[i + 2], { stiff: 0.8, strain: 0.3, kind: 'beam', colour: '#b07a3e', width: 4 }));
    }
    world.parts += 1;
  }
}

/** A rigid crate: four corners, four edges, two diagonals. */
export function spawnCrate(world, x, y) {
  const h = CRATE / 2;
  const pts = [];
  for (const [dx, dy] of [[-h, -h], [h, -h], [h, h], [-h, h]]) {
    pts.push(addPoint(world.sim, makePoint(x + dx, y + dy, { mass: 1.4, colour: '#c98f4e' })));
  }
  // Crates settle: once a crate has sat nearly still for a while its corners
  // pin in place, so towers stand instead of slowly sinking through each
  // other. A nearby break, a quake or a grab wakes the crate back up.
  const gid = `c${++world.groupSeq}`;
  for (const p of pts) { p.group = gid; p.part = 'crate'; }
  world.groups[gid] = { pts, still: 0, pinned: false };
  for (let i = 0; i < 4; i += 1) addLink(world.sim, makeLink(pts[i], pts[(i + 1) % 4], { stiff: 1, strain: 0.45, kind: 'crate', colour: '#c98f4e', width: 6 }));
  addLink(world.sim, makeLink(pts[0], pts[2], { stiff: 0.8, strain: 0.45, kind: 'crate', colour: '#c98f4e', width: 4 }));
  addLink(world.sim, makeLink(pts[1], pts[3], { stiff: 0.8, strain: 0.45, kind: 'crate', colour: '#c98f4e', width: 4 }));
  world.parts += 1;
  return pts;
}

/** A bouncy ball that rolls and bounces off everything. */
export function spawnBall(world, x, y, radius = BALL_R) {
  const p = addPoint(world.sim, makePoint(x, y, { mass: 1, radius, circle: true, colour: '#e5534b' }));
  p.part = 'ball';
  world.parts += 1;
  return p;
}

/** A heavy wheel: rolls far, crushes light beams, great for vehicles. */
export function spawnWheel(world, x, y) {
  const p = addPoint(world.sim, makePoint(x, y, { mass: 2.4, radius: WHEEL_R, circle: true, colour: '#3d4451' }));
  p.part = 'wheel';
  world.parts += 1;
  return p;
}

/** A rope: a chain of light links that hangs and swings. */
export function spawnRope(world, x0, y0, x1, y1) {
  const len = Math.hypot(x1 - x0, y1 - y0);
  if (len < 30) return null;
  const n = Math.max(3, Math.min(12, Math.round(len / 28)));
  const pts = [];
  for (let i = 0; i < n; i += 1) {
    const t = i / (n - 1);
    const rp = addPoint(world.sim, makePoint(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, { mass: 0.35, colour: '#e8dcc0' }));
    rp.part = 'rope';
    pts.push(rp);
  }
  pts[0].pinned = true;
  for (let i = 0; i < n - 1; i += 1) {
    addLink(world.sim, makeLink(pts[i], pts[i + 1], { stiff: 1, strain: 0.5, kind: 'rope', colour: '#e8dcc0', width: 3 }));
  }
  world.parts += 1;
  return pts;
}

/** The wrecking ball: a heavy circle on a long rope from a crane arm. */
export function spawnWrecker(world, x, y) {
  const anchorX = Math.min(Math.max(x, 120), FIELD.width - 120);
  const anchor = addPoint(world.sim, makePoint(anchorX, 90, { pinned: true, colour: '#7d8aa0' }));
  const ball = addPoint(world.sim, makePoint(x, y, { mass: 6, radius: 34, circle: true, colour: '#2f333a' }));
  ball.part = 'wreck';
  const n = 8;
  let prev = anchor;
  for (let i = 1; i < n; i += 1) {
    const t = i / n;
    const p = addPoint(world.sim, makePoint(anchorX + (x - anchorX) * t, 90 + (y - 90) * t, { mass: 0.4, colour: '#e8dcc0' }));
    p.part = 'rope';
    addLink(world.sim, makeLink(prev, p, { stiff: 1, strain: 0.6, kind: 'rope', colour: '#e8dcc0', width: 3 }));
    prev = p;
  }
  addLink(world.sim, makeLink(prev, ball, { stiff: 1, strain: 0.6, kind: 'rope', colour: '#e8dcc0', width: 3 }));
  // Give it a shove so it swings into the scene on its own.
  ball.px = ball.x - 26;
  world.wrecker = ball;
  world.parts += 1;
  return ball;
}

/** Drop the challenge's test ball on the left bank so it can roll across. */
export function dropTestBall(world) {
  if (world.testBall && world.sim.points.includes(world.testBall)) return world.testBall;
  const ball = spawnBall(world, 420, 560, 18);
  ball.px = ball.x - 6;
  world.testBall = ball;
  return ball;
}

/** Erase the part nearest (x, y): its particle and its links go with it. */
export function eraseAt(world, x, y) {
  const p = pickPoint(world.sim, x, y, 34);
  if (!p) return false;
  if (p === world.testBall) world.testBall = null;
  removePoint(world.sim, p);
  world.parts = Math.max(0, world.parts - 1);
  return true;
}

/** Switch challenge, rebuild its scenery, keep the running score. */
export function setChallenge(world, id) {
  if (!CHALLENGES[id] || world.challenge === id) return;
  world.challenge = id;
  setupChallenge(world);
}

/** Wake every settled crate near a break, so a smash can topple a tower. */
function wakeNear(world, x, y) {
  for (const g of Object.values(world.groups)) {
    if (!g.pinned) continue;
    if (g.pts.some((p) => Math.hypot(p.x - x, p.y - y) < 110)) {
      for (const p of g.pts) p.pinned = false;
      g.pinned = false; g.still = 0;
    }
  }
}

/** Wake the settled crate holding point `p` (used by the grab tool). */
export function wakeGroup(world, p) {
  if (!p || !p.group) return;
  const g = world.groups[p.group];
  if (!g || !g.pinned) return;
  for (const q of g.pts) q.pinned = false;
  g.pinned = false; g.still = 0;
}

/** Advance the world one fixed step and check every challenge's win rule. */
export function stepWorld(world, dt) {
  world.time += dt;
  // Settle: a crate whose centre has stayed within 3 px for 30 steps pins in
  // place, so towers stand instead of slowly sinking through each other.
  // Corner jitter averages out of the centre, so a resting crate qualifies
  // even while its corners still tremble; a sinking one does not.
  for (const g of Object.values(world.groups)) {
    if (g.pinned) continue;
    const alive = g.pts.filter((p) => world.sim.points.includes(p));
    if (alive.length < 4) continue;
    const cx = alive.reduce((s, p) => s + p.x, 0) / alive.length;
    const cy = alive.reduce((s, p) => s + p.y, 0) / alive.length;
    if (!g.anchor) { g.anchor = { x: cx, y: cy }; g.still = 0; }
    if (Math.hypot(cx - g.anchor.x, cy - g.anchor.y) < 3) {
      g.still += 1;
      if (g.still > 30) {
        for (const p of alive) { p.pinned = true; p.px = p.x; p.py = p.y; }
        g.pinned = true;
      }
    } else { g.still = 0; g.anchor = { x: cx, y: cy }; }
  }
  if (world.sim.quake > 0) {
    for (const g of Object.values(world.groups)) {
      if (!g.pinned) continue;
      for (const p of g.pts) p.pinned = false;
      g.pinned = false; g.still = 0;
    }
  }
  const events = [];
  stepSim(world.sim, dt, events);
  let flags = 0;
  for (const e of events) {
    if (e.type === 'break') { flags |= EVENT_BREAK; world.shake = Math.max(world.shake, 5); wakeNear(world, e.x, e.y); }
    if (e.type === 'thud' && e.hard) world.shake = Math.max(world.shake, 3);
  }
  if (world.shake > 0) world.shake = Math.max(0, world.shake - dt * 22);
  if (world.bannerTime > 0) world.bannerTime -= dt;

  if (world.challenge === 'bridge' && world.testBall && !world.flagReached) {
    const b = world.testBall;
    if (b.x > 800 && b.y < GROUND_Y - 10 && b.y > 380) {
      world.flagReached = true;
      world.score += CHALLENGES.bridge.target;
      world.banner = `BRIDGE COMPLETE! +${CHALLENGES.bridge.target} PTS`;
      world.bannerTime = 3.5; flags |= EVENT_WIN | EVENT_SCORE;
      world.message = 'It rolled across! Build it stronger, or try the next challenge.';
    } else if (b.y > GROUND_Y + 60 || b.dead) {
      world.message = 'The ball fell in the pit — strengthen the bridge and try again!';
      world.testBall = null;
    }
  }
  if (world.challenge === 'tower' && !world.towerWon) {
    const high = world.sim.points.some((p) => ['beam', 'crate', 'ball', 'wheel'].includes(p.part) && p.y < 440 && p.x > 300 && p.x < 980);
    if (high) {
      world.towerHeld += dt;
      if (world.towerHeld > 3) {
        world.towerWon = true;
        world.score += CHALLENGES.tower.target;
        world.banner = `SKY TOWER HELD! +${CHALLENGES.tower.target} PTS`;
        world.bannerTime = 3.5; flags |= EVENT_WIN | EVENT_SCORE;
      }
    } else world.towerHeld = Math.max(0, world.towerHeld - dt * 2);
  }
  if (world.challenge === 'demolish' && !world.demolishWon) {
    // A brick stands while its centre is above the shelf line; count bricks.
    const centres = new Map();
    for (const p of world.sim.points) {
      if (!p.target) continue;
      const c = centres.get(p.group) ?? { sum: 0, n: 0 };
      c.sum += p.y; c.n += 1; centres.set(p.group, c);
    }
    let left = 0;
    for (const c of centres.values()) if (c.sum / c.n < 580) left += 1;
    const fallen = world.demolishLeft - left;
    if (fallen > 0) {
      world.score += fallen * 35;
      world.banner = `BRICK DOWN! +${fallen * 35} PTS`;
      world.bannerTime = 1.6; flags |= EVENT_SCORE;
      world.demolishLeft = left;
    }
    if (world.demolishLeft <= 0) {
      world.demolishWon = true;
      world.score += CHALLENGES.demolish.target;
      world.banner = `DEMOLITION COMPLETE! +${CHALLENGES.demolish.target} PTS`;
      world.bannerTime = 3.5; flags |= EVENT_WIN;
    }
  }
  return flags;
}

/** Reset the whole yard for a fresh build, keeping the best score. */
export function resetWorld(world) {
  world.score = 0;
  setupChallenge(world);
}
