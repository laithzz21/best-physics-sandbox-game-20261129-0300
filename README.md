[![make.fun](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![Rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/laithzz21/best-physics-sandbox-game-20261129-0300/rank.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![Reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/laithzz21/best-physics-sandbox-game-20261129-0300/reward.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)

# Tumble Yard — Build & Break Physics Sandbox

An entry for the make.fun bounty [Make the best physics sandbox game](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300): a complete, original physics sandbox game that runs offline in a desktop browser from its own static files.

**Build it. Break it. Build it better.** Drag beams, crates, balls, wheels and ropes from the toolbar, connect them into bridges, towers and vehicles, then test them with gravity, a wrecking ball, wind or an earthquake. Beams flex and snap under load, crates settle and stack, structures collapse — and the game scores what you build.

## Play

- **Tools (keys 1–8):** Beam, Block, Ball, Wheel, Rope, Wrecker, Grab, Erase. Drag to lay beams and ropes; click to drop crates, balls and wheels.
- **Challenges:** *Bridge the Gap* — roll the test ball (SPACE) across the pit to the flag (+250); *Sky Tower* — hold a structure above the gold line for 3 seconds (+300); *Demolition* — knock all six red bricks off their shelf with the wrecker (+35 each, +200 bonus).
- **Chaos keys:** W wind, Q earthquake, C clear the yard, P pause.
- **Score panel** shows score, best score and parts used; strained beams flash red-white just before they snap.

## How it works

Plain canvas 2D, no library: a verlet physics core (`game/src/physics.js` — particles, distance constraints with bending links, circle/point/edge collision, ground friction), a yard with three challenges and scoring (`game/src/world.js`), a canvas renderer (`game/src/render.js`), keyboard/mouse input (`game/src/input.js`), synthesized WebAudio sound effects (`game/src/sound.js`, no audio files) and deterministic screenshot scenes (`game/src/shots.js`, `?shot=start|play|collapse|result&seed=N`).

## Files

- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json` with the vendored make.fun library.
- `game/` — the playable game (`index.html` + `src/` ES modules, no network requests).
- `screenshots/` — 4 real renders of the game's own code: the title scene, the wrecker mid-swing at the tower, the demolition collapse, and a completed bridge with its +250 banner.
- `shots.json` — the shot list used to take them.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.
- `LICENSE` — MIT.

## Run it

```sh
# serve game/ and open http://localhost:8080 (any static server works)
node serve.ts
# or: python3 -m http.server -d game 8080

# hand it in (writes out/dossier.json)
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```
