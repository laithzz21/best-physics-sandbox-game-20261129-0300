// The renderer: one canvas, one draw() per frame. It paints the yard (sky,
// hills, ground with its pit, the challenge's flag or gold line), every beam,
// crate, rope, ball and wheel, then the toolbar, the score panel and banners.
// Nothing here touches the simulation — it only reads world state.
import { FIELD, GROUND_Y, GAP, TOOL_ORDER, TOOLS, CHALLENGES, PALETTE, FONT } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';

/** Toolbar button rectangles in logical coordinates, for hit-testing. */
export function toolbarRects() {
  const rects = [];
  TOOL_ORDER.forEach((id, i) => {
    rects.push({ id, x: 16 + i * 118, y: 12, w: 110, h: 52 });
  });
  return rects;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  function fit() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(canvas.clientWidth * dpr);
    canvas.height = Math.floor(canvas.clientHeight * dpr);
    ctx.setTransform(canvas.width / FIELD.width, 0, 0, canvas.height / FIELD.height, 0, 0);
  }
  window.addEventListener('resize', fit);
  fit();

  function drawSky() {
    const g = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    g.addColorStop(0, PALETTE.skyTop); g.addColorStop(0.55, PALETTE.skyMid); g.addColorStop(1, PALETTE.skyLow);
    ctx.fillStyle = g; ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = '#fff8e0';
    ctx.beginPath(); ctx.arc(1120, 90, 42, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (const [x, y, s] of [[220, 110, 1], [520, 70, 0.7], [820, 140, 0.9]]) {
      ctx.beginPath();
      ctx.ellipse(x, y, 46 * s, 14 * s, 0, 0, Math.PI * 2);
      ctx.ellipse(x + 28 * s, y + 5, 34 * s, 12 * s, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Distant hills.
    ctx.fillStyle = '#6f9a6a';
    ctx.beginPath(); ctx.moveTo(0, 560);
    ctx.quadraticCurveTo(240, 470, 480, 560); ctx.quadraticCurveTo(760, 480, 1040, 560);
    ctx.quadraticCurveTo(1180, 500, 1280, 550); ctx.lineTo(1280, GROUND_Y); ctx.lineTo(0, GROUND_Y); ctx.fill();
  }

  function drawGround() {
    ctx.fillStyle = PALETTE.ground;
    ctx.fillRect(0, GROUND_Y, GAP.x0, FIELD.height - GROUND_Y);
    ctx.fillRect(GAP.x1, GROUND_Y, FIELD.width - GAP.x1, FIELD.height - GROUND_Y);
    ctx.fillStyle = PALETTE.dirt;
    ctx.fillRect(0, GROUND_Y, GAP.x0, 10);
    ctx.fillRect(GAP.x1, GROUND_Y, FIELD.width - GAP.x1, 10);
    // Pit walls and warning stripes.
    ctx.fillStyle = '#3a2f26';
    ctx.fillRect(GAP.x0, GROUND_Y, 8, FIELD.height - GROUND_Y);
    ctx.fillRect(GAP.x1 - 8, GROUND_Y, 8, FIELD.height - GROUND_Y);
    ctx.fillStyle = PALETTE.gold;
    for (let x = GAP.x0 - 46; x < GAP.x0 - 4; x += 14) { ctx.fillRect(x, GROUND_Y - 4, 8, 4); }
    for (let x = GAP.x1 + 4; x < GAP.x1 + 46; x += 14) { ctx.fillRect(x, GROUND_Y - 4, 8, 4); }
    ctx.fillStyle = PALETTE.muted; ctx.font = `600 15px ${FONT}`; ctx.textAlign = 'center';
    ctx.fillText('THE PIT', (GAP.x0 + GAP.x1) / 2, GROUND_Y + 18);
  }

  function drawChallenge(world) {
    if (world.challenge === 'bridge') {
      // Flag on the right bank; the test ball must roll past it.
      ctx.strokeStyle = '#e8e4d8'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(872, GROUND_Y); ctx.lineTo(872, GROUND_Y - 92); ctx.stroke();
      ctx.fillStyle = PALETTE.flag;
      ctx.beginPath(); ctx.moveTo(872, GROUND_Y - 92); ctx.lineTo(922, GROUND_Y - 76); ctx.lineTo(872, GROUND_Y - 58); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#e8e4d8'; ctx.font = `700 16px ${FONT}`; ctx.textAlign = 'center';
      ctx.fillText('FLAG', 897, GROUND_Y - 100);
    }
    if (world.challenge === 'tower') {
      ctx.strokeStyle = PALETTE.gold; ctx.lineWidth = 3; ctx.setLineDash([12, 8]);
      ctx.beginPath(); ctx.moveTo(300, 440); ctx.lineTo(980, 440); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = PALETTE.gold; ctx.font = `700 16px ${FONT}`; ctx.textAlign = 'left';
      ctx.fillText('GOLD LINE — hold a part above it for 3s', 312, 428);
      if (world.towerHeld > 0 && !world.towerWon) {
        ctx.fillStyle = '#1d2733'; ctx.fillRect(560, 448, 160, 16);
        ctx.fillStyle = PALETTE.gold; ctx.fillRect(560, 448, 160 * Math.min(1, world.towerHeld / 3), 16);
      }
    }
    if (world.challenge === 'demolish') {
      ctx.fillStyle = PALETTE.muted; ctx.font = `600 16px ${FONT}`; ctx.textAlign = 'left';
      ctx.fillText(`TARGET BRICKS LEFT: ${world.demolishLeft}`, 880, 140);
    }
  }

  function drawParts(world) {
    const sim = world.sim;
    for (const l of sim.links) {
      if (l.broken) continue;
      const stress = Math.min(1, l.stress * 6);
      ctx.strokeStyle = l.kind === 'rope' ? PALETTE.rope : l.colour;
      if (l.kind === 'beam' && stress > 0.45) {
        // A beam about to snap flashes red-white so the player sees the strain.
        ctx.strokeStyle = stress > 0.75 ? '#ff5a4e' : '#ffb347';
      }
      ctx.lineWidth = l.width;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(l.a.x, l.a.y); ctx.lineTo(l.b.x, l.b.y); ctx.stroke();
      if (l.kind === 'beam') {
        ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(l.a.x, l.a.y - 2); ctx.lineTo(l.b.x, l.b.y - 2); ctx.stroke();
      }
    }
    for (const p of sim.points) {
      if (p.pinned && !p.group) {
        // A lone pinned anchor (rope top, bridge end) gets a white bolt.
        // Settled crates are pinned too, but their corners stay plain wood.
        ctx.fillStyle = '#e8e4d8';
        ctx.beginPath(); ctx.arc(p.x, p.y, 5, 0, Math.PI * 2); ctx.fill();
        continue;
      }
      if (!p.circle) {
        ctx.fillStyle = p.colour;
        ctx.beginPath(); ctx.arc(p.x, p.y, 4.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        ctx.beginPath(); ctx.arc(p.x, p.y, 2, 0, Math.PI * 2); ctx.fill();
      }
    }
    for (const p of sim.points) {
      if (!p.circle) continue;
      ctx.fillStyle = p.colour;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 3; ctx.stroke();
      // A spoke so rolling reads as rolling.
      ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 3;
      const a = (p.x * 0.05 + p.y * 0.02) % (Math.PI * 2);
      ctx.beginPath(); ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x + Math.cos(a) * (p.radius - 3), p.y + Math.sin(a) * (p.radius - 3)); ctx.stroke();
      if (p === world.wrecker) {
        ctx.fillStyle = '#c8ccd4'; ctx.font = `700 13px ${FONT}`; ctx.textAlign = 'center';
        ctx.fillText('WRECKER', p.x, p.y - p.radius - 8);
      }
      if (p === world.testBall) {
        ctx.fillStyle = '#fff'; ctx.font = `700 12px ${FONT}`; ctx.textAlign = 'center';
        ctx.fillText('TEST BALL', p.x, p.y - p.radius - 8);
      }
    }
  }

  function drawToolbar(tool, challenge) {
    ctx.fillStyle = 'rgba(29,39,51,0.92)';
    ctx.fillRect(0, 0, FIELD.width, 76);
    ctx.fillStyle = PALETTE.panelEdge; ctx.fillRect(0, 76, FIELD.width, 2);
    for (const r of toolbarRects()) {
      const active = r.id === tool;
      ctx.fillStyle = active ? PALETTE.accent : '#2c3a4d';
      ctx.strokeStyle = active ? '#ffd88a' : PALETTE.panelEdge; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(r.x, r.y, r.w, r.h, 9); ctx.fill(); ctx.stroke();
      ctx.fillStyle = active ? '#231a08' : PALETTE.text;
      ctx.font = `700 17px ${FONT}`; ctx.textAlign = 'center';
      ctx.fillText(TOOLS[r.id].label, r.x + r.w / 2, r.y + 24);
      ctx.fillStyle = active ? '#5a4318' : PALETTE.muted;
      ctx.font = `600 12px ${FONT}`;
      ctx.fillText(`[${TOOLS[r.id].key}]`, r.x + r.w / 2, r.y + 42);
    }
    // Challenge tabs on the right of the toolbar.
    let x = 972;
    for (const id of ['bridge', 'tower', 'demolish']) {
      const c = CHALLENGES[id];
      const active = id === challenge;
      ctx.fillStyle = active ? '#2ecc71' : '#2c3a4d';
      ctx.beginPath(); ctx.roundRect(x, 16, 96, 44, 8); ctx.fill();
      ctx.fillStyle = active ? '#062b16' : PALETTE.text;
      ctx.font = `700 12px ${FONT}`; ctx.textAlign = 'center';
      const words = c.name.split(' ');
      ctx.fillText(words[0], x + 48, 34);
      ctx.fillText(words[1] ?? '', x + 48, 50);
      x += 100;
    }
  }

  function drawHud(world, tool, best) {
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(29,39,51,0.88)';
    ctx.beginPath(); ctx.roundRect(16, 92, 330, 92, 10); ctx.fill();
    ctx.fillStyle = PALETTE.text; ctx.font = `800 26px ${FONT}`;
    ctx.fillText(`SCORE ${world.score}`, 30, 124);
    ctx.fillStyle = PALETTE.muted; ctx.font = `600 15px ${FONT}`;
    ctx.fillText(`BEST ${Math.max(best, world.score)}   PARTS ${world.parts}`, 30, 148);
    ctx.fillStyle = PALETTE.gold; ctx.font = `600 14px ${FONT}`;
    ctx.fillText(CHALLENGES[world.challenge].name, 30, 170);
    // Hint bar at the bottom: what the selected tool does.
    ctx.fillStyle = 'rgba(29,39,51,0.88)';
    ctx.beginPath(); ctx.roundRect(300, FIELD.height - 44, 680, 32, 8); ctx.fill();
    ctx.fillStyle = PALETTE.text; ctx.font = `600 15px ${FONT}`; ctx.textAlign = 'center';
    ctx.fillText(`${TOOLS[tool].hint}  •  SPACE test ball  •  W wind  •  Q quake  •  C clear  •  P pause`, 640, FIELD.height - 23);
    // The challenge message, just under the toolbar.
    ctx.fillStyle = '#fff'; ctx.font = `700 18px ${FONT}`; ctx.textAlign = 'center';
    ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 6;
    ctx.fillText(world.message, 640, 108);
    ctx.shadowBlur = 0;
    if (world.bannerTime > 0 && world.banner) {
      const a = Math.min(1, world.bannerTime);
      ctx.globalAlpha = a;
      ctx.fillStyle = PALETTE.gold; ctx.font = `800 40px ${FONT}`; ctx.textAlign = 'center';
      ctx.shadowColor = 'rgba(0,0,0,0.7)'; ctx.shadowBlur = 10;
      ctx.fillText(world.banner, 640, 560);
      ctx.shadowBlur = 0; ctx.globalAlpha = 1;
    }
  }

  function drawTitle(world) {
    ctx.fillStyle = 'rgba(10,16,24,0.55)'; ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.gold; ctx.font = `800 64px ${FONT}`;
    ctx.shadowColor = 'rgba(0,0,0,0.7)'; ctx.shadowBlur = 14;
    ctx.fillText('TUMBLE YARD', 640, 250);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#fff'; ctx.font = `700 26px ${FONT}`;
    ctx.fillText('Build it. Break it. Build it better.', 640, 296);
    ctx.fillStyle = PALETTE.text; ctx.font = `600 18px ${FONT}`;
    ctx.fillText('A build-and-break physics sandbox — beams, crates, balls, wheels, ropes', 640, 340);
    ctx.fillText('and a wrecking ball. Bridge the pit, raise the tower, or demolish the stack.', 640, 366);
    ctx.fillStyle = PALETTE.accent; ctx.font = `800 22px ${FONT}`;
    ctx.fillText('Click or press SPACE to start building', 640, 430);
    ctx.fillStyle = PALETTE.muted; ctx.font = `600 15px ${FONT}`;
    ctx.fillText('Mouse builds  •  Keys 1–8 pick tools  •  SPACE drops the test ball', 640, 462);
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(10,16,24,0.6)'; ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = '#fff'; ctx.font = `800 44px ${FONT}`; ctx.textAlign = 'center';
    ctx.fillText('PAUSED', 640, 360);
    ctx.font = `600 18px ${FONT}`;
    ctx.fillText('Press P or click to keep building', 640, 396);
  }

  function draw(world, screen, tool, best) {
    ctx.save();
    if (world.shake > 0) ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
    drawSky(); drawGround(); drawChallenge(world); drawParts(world);
    ctx.restore();
    drawToolbar(tool, world.challenge);
    drawHud(world, tool, best);
    if (screen === SCREEN_TITLE) drawTitle(world);
    if (screen === SCREEN_PAUSED) drawPaused();
  }

  return { draw, fit };
}
