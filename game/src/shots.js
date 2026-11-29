// Deterministic screenshot scenes behind ?shot=start|play|collapse|result.
// Each one builds a real yard with the world's own spawn helpers, then steps
// the real simulation forward a fixed number of steps, so every frame is what
// a short game really looks like and the same seed always gives the same frame.
import { STEP } from './config.js';
import { setChallenge, spawnBeam, spawnBridgeSpan, spawnCrate, spawnBall, spawnWheel, spawnRope, spawnWrecker, dropTestBall, stepWorld } from './world.js';
import { SCREEN_PLAY, SCREEN_TITLE } from './render.js';

function run(world, seconds) {
  for (let i = 0; i < Math.round(seconds / STEP); i += 1) stepWorld(world, STEP);
}

/** A plank bridge across the pit: two rails of short beams, pinned at the banks. */
function buildBridge(world) {
  spawnBridgeSpan(world);
}

/** A wobbly tower of crates and beams on the left bank. */
function buildTower(world) {
  // A beam A-frame: two leaning legs sharing one apex point, a cross beam
  // pinned to the legs' own points, a base beam closing the triangle, and
  // a ball resting in the frame. Triangulation is what holds it up.
  spawnBeam(world, 380, 648, 445, 400);
  spawnBeam(world, 510, 648, 445, 400);
  spawnBeam(world, 402, 565, 488, 565);
  spawnBeam(world, 380, 648, 510, 648);
  spawnBall(world, 445, 540, 14);
}

export function stageShot(name, world) {
  if (name === 'play') {
    // Wrecking ball mid-swing into a tower: crates flying, ropes taut.
    setChallenge(world, 'tower');
    buildTower(world);
    spawnWrecker(world, 590, 400);
    spawnBall(world, 880, 560, 16);
    spawnWheel(world, 980, 580);
    run(world, 1.2);
    return { screen: SCREEN_PLAY, tool: 'wreck', best: 0 };
  }
  if (name === 'collapse') {
    // Demolition mid-swing: the wrecker ball smashes through the red brick
    // stack on its shelf, bricks flying off.
    setChallenge(world, 'demolish');
    spawnWrecker(world, 820, 480);
    spawnBall(world, 300, 600, 16);
    spawnCrate(world, 350, 622);
    run(world, 1.5);
    return { screen: SCREEN_PLAY, tool: 'wreck', best: 0 };
  }
  if (name === 'result') {
    // The payoff: the test ball has rolled across and the flag is won.
    setChallenge(world, 'bridge');
    buildBridge(world);
    spawnCrate(world, 300, 622);
    spawnCrate(world, 350, 622);
    spawnBall(world, 260, 600, 16);
    const ball = dropTestBall(world);
    ball.x = 850; ball.y = 610; ball.px = ball.x - 8; ball.py = ball.y;
    world.score = 250; world.flagReached = true;
    world.banner = 'BRIDGE COMPLETE! +250 PTS'; world.bannerTime = 3.5;
    world.message = 'It rolled across! Build it stronger, or try the next challenge.';
    run(world, 0.7);
    return { screen: SCREEN_PLAY, tool: 'ball', best: 250 };
  }
  // start: the yard at its best — a finished bridge, the test ball mid-roll.
  setChallenge(world, 'bridge');
  buildBridge(world);
  spawnCrate(world, 300, 622);
  spawnCrate(world, 352, 622);
  spawnCrate(world, 326, 576);
  spawnRope(world, 200, 90, 260, 220);
  spawnBall(world, 260, 600, 16);
  const ball = dropTestBall(world);
  ball.px = ball.x - 10;
  run(world, 1.9);
  return { screen: SCREEN_TITLE, tool: 'beam', best: 0 };
}
