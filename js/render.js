/* Drawing the field, players, ball and aim guide each frame. */
import { reachFor, traffic } from './catching.js';
import { AIM, LAB, aimShows } from './lab.js';
import { drawSky } from './sky.js';
import { drawBadge } from './badges.js';
import { drawDefArt, drawFieldRoutes } from './art.js';
import { picking } from './hot.js';
import { pumping } from './pump.js';
import {
  CX,
  END,
  FONT,
  H,
  OWN_GOAL,
  PPY,
  RES,
  TOP_GOAL,
  W,
  WORLD_H,
  airTime,
  clamp,
  ctx,
  peakFor
} from './constants.js';
import { CROP } from './view.js';
import { drawGoalposts, drawKick, drawKickPanel, drawTumblingBall } from './draw-kick.js';
import { K } from './kicking.js';
import { seen } from './camera.js';
import { drawChains, drawParty, firstDownY, shakeOffset } from './moments.js';
import { tier } from './overall.js';
import { aimTarget, landingRing } from './passing.js';
import { drawFallen } from './fallen.js';
import { JUMP_TIME, routePos } from './players.js';
import { drawPops, drawTypes, fakedOut } from './popups.js';
import { pose } from './tackle.js';
import { ROSTER, other } from './roster.js';
import { G, ball, userDef, userOff, world } from './state.js';

/* While the picture is mirrored (the player is on defense) sprites and text are flipped back upright about their own anchor. */
export function upright(y, fn) {
  if (!G.flip) {
    fn();
    return;
  }
  ctx.save();
  ctx.translate(0, y);
  ctx.scale(1, -1);
  ctx.translate(0, -y);
  fn();
  ctx.restore();
}

/* The letters for initials, 3 wide and 5 tall like the digits: each is its five rows run together. */
const ABC = {
  A: '010101111101101',
  B: '110101110101110',
  C: '011100100100011',
  D: '110101101101110',
  E: '111100110100111',
  F: '111100110100100',
  G: '011100101101011',
  H: '101101111101101',
  I: '111010010010111',
  J: '001001001101010',
  K: '101101110101101',
  L: '100100100100111',
  M: '101111111101101',
  N: '110101101101101',
  O: '010101101101010',
  P: '110101110100100',
  Q: '010101101111011',
  R: '110101110101101',
  S: '011100010001110',
  T: '111010010010010',
  U: '101101101101111',
  V: '101101101101010',
  W: '101101111111101',
  X: '101101010101101',
  Y: '101101010010010',
  Z: '111001010100111'
};
const TIER_COLOR = {
  tier1: '#ff5a4d',
  tier2: '#ff9d2e',
  tier3: '#f4f4f4',
  tier4: '#4ade6a',
  tier5: '#c58bff'
}; // as on the roster (style.css)
const BADGE = 7, // px on the field
  LETTER = 4; // from one initial to the next

/* His initials with their top left at (left, top), outlined in black so they read against the grass. */
function drawInitials(c, p, left, top, color) {
  const paint = (color, dx, dy) => {
    c.fillStyle = color;
    [(p.first || p.name)[0], p.name[0]].forEach((ch, i) => {
      for (let k = 0; k < 15; k++)
        if (ABC[ch]?.[k] === '1') c.fillRect(left + i * LETTER + (k % 3) + dx, top + Math.floor(k / 3) + dy, 1, 1);
    });
  };
  // above, below and either side only: the corners stay open, so the outline follows the letters and does not become a box
  for (const [dx, dy] of [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1]
  ])
    paint('#000000', dx, dy);
  paint(color, 0, 0);
}
/* The same initials in the color of an OVR, centred on x: the play diagrams use them (art.js). */
export const INITIALS_WIDE = LETTER * 2 - 1;
export const drawTiered = (c, p, ovr, x, top) =>
  drawInitials(c, p, x - (INITIALS_WIDE >> 1), top, TIER_COLOR[tier(ovr)]);

/* A receiver's or back's label just over his head, centred on x: his trait badge, if one counts right now, then his
   initials in the color of his OVR. `dim` when he cannot be thrown to.
   Returns how wide it is. */
function labelWidth(p) {
  return LETTER * 2 - 1 + (p.badge ? BADGE + 1 : 0);
}
function drawLabel(p, x, y, dim) {
  upright(y, () => {
    let left = x - (labelWidth(p) >> 1);
    if (p.badge) {
      drawBadge(ctx, p.badge, left + BADGE / 2, y - 3.5, BADGE);
      left += BADGE + 1;
    }
    drawInitials(ctx, p, left, y - 2, dim ? '#b0b6c0' : TIER_COLOR[tier(p.ovr)]);
  });
}

const APRON = 26; // px of grass past each sideline, before the dark of the stands
function drawField(cy) {
  const h = seen(),
    left = G.camX - 5;
  ctx.fillStyle = '#0d131c';
  ctx.fillRect(left, -5, W / G.zoom + 10, h + 10); // past the sidelines, when the picture is wider than the field
  ctx.fillStyle = '#1d5c29';
  ctx.fillRect(-APRON, -5, W + 2 * APRON, h + 10);
  ctx.fillStyle = '#2a7d35';
  ctx.fillRect(0, -5, W, h + 10); // grass beyond the end zones, where the camera runs past the field
  for (let k = 0; k < 4; k++) {
    // mowing stripes behind each end zone, and the end lines
    ctx.fillStyle = k % 2 ? '#2f8c3b' : '#2a7d35';
    ctx.fillRect(0, -(k + 1) * 5 * PPY - cy, W, 5 * PPY);
    ctx.fillRect(0, WORLD_H + k * 5 * PPY - cy, W, 5 * PPY);
  }
  ctx.fillStyle = '#f3f0e2';
  ctx.fillRect(0, -cy - 1, W, 2);
  ctx.fillRect(0, WORLD_H - cy - 1, W, 2);
  const dt = other(G.off); // the top end zone belongs to the defense, the bottom to the offense
  ctx.fillStyle = ROSTER[dt].kit.dark;
  ctx.fillRect(0, 0 - cy, W, END);
  ctx.fillStyle = ROSTER[G.off].kit.dark;
  ctx.fillRect(0, OWN_GOAL - cy, W, END);
  for (let k = 0; k < 20; k++) {
    ctx.fillStyle = k % 2 ? '#2a7d35' : '#2f8c3b';
    ctx.fillRect(0, TOP_GOAL + k * 5 * PPY - cy, W, 5 * PPY);
  }
  ctx.fillStyle = '#f3f0e2';
  for (let k = 0; k <= 20; k++) {
    const y = TOP_GOAL + k * 5 * PPY - cy;
    if (y < -4 || y > h + 4) continue;
    if (k === 0 || k === 20) ctx.fillRect(0, y - 1, W, 2);
    else ctx.fillRect(0, y, W, 1);
  }
  for (let yd = 1; yd < 100; yd++) {
    if (yd % 5 === 0) continue;
    const y = TOP_GOAL + yd * PPY - cy;
    if (y < -2 || y > h + 2) continue;
    ctx.fillRect(80, y, 5, 1);
    ctx.fillRect(W - 85, y, 5, 1);
    ctx.fillRect(4, y, 4, 1);
    ctx.fillRect(W - 8, y, 4, 1);
  }
  ctx.fillRect(0, -5, 2, h + 10);
  ctx.fillRect(W - 2, -5, 2, h + 10);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '8px ' + FONT;
  ctx.globalAlpha = 0.85;
  for (let k = 2; k <= 18; k += 2) {
    const y = TOP_GOAL + k * 5 * PPY - cy + 13;
    if (y < -10 || y > h + 10) continue;
    const label = String(k * 5 <= 50 ? k * 5 : 100 - k * 5);
    upright(y, () => {
      ctx.fillText(label, 34, y);
      ctx.fillText(label, W - 34, y);
    });
  }
  ctx.globalAlpha = 0.9;
  ctx.font = '14px ' + FONT;
  upright(END / 2 - cy, () => ctx.fillText(ROSTER[dt].name, CX, END / 2 - cy));
  upright(OWN_GOAL + END / 2 - cy, () => ctx.fillText(ROSTER[G.off].name, CX, OWN_GOAL + END / 2 - cy));
  ctx.globalAlpha = 1;
  // line of scrimmage and first-down line
  const ly = Math.round(G.losY - cy);
  ctx.fillStyle = '#6cb6ff';
  ctx.fillRect(0, ly, W, 1);
  const fy = firstDownY();
  if (fy > TOP_GOAL) {
    ctx.fillStyle = '#ffd23f';
    ctx.fillRect(0, Math.round(fy - cy) - 1, W, 2);
  }
}

/* Who the ball is drawn on. When your defender has bought a play-action fake, you see it with the back until he catches on. */
function showsBall(p) {
  if (fakedOut()) return p === world.ctrl.mark;
  return ball.carrier === p || G.pickedBy === p;
}

function drawPlayer(p, cy) {
  const x = Math.round(p.x),
    y = Math.round(p.y - cy);
  if (y < -24 || y > seen() + 24) return;
  const front = (p.team === 'home') === !!p.turned; // the home team is usually seen from behind; a defender who has turned around is not
  const lying = pose(p);
  if (lying) {
    upright(y, () => drawFallen(ctx, p, x, y, G.flip ? { ...lying, dy: -lying.dy } : lying, showsBall(p)));
    return;
  }
  const faking = p === world.qb && ball.carrier === p && G.mode === 'live' && pumping();
  upright(y, () => {
    drawBody(p, x, y, { front, hasBall: !faking && showsBall(p) });
    if (faking) drawPump(x, y);
  });
}

/* The arm and ball going out the way of a pump fake, and back. */
function drawPump(x, y) {
  const k = Math.sin(Math.PI * Math.min(1, (G.t - G.pumpT) / 0.3)),
    ax = x + 2 + Math.round(G.pumpDir * 7 * k),
    ay = y - 4 - Math.round(5 * k);
  ctx.fillStyle = '#e2b38a';
  ctx.fillRect(ax, ay + 2, 2, 2);
  ctx.fillStyle = '#7a4a1e';
  ctx.fillRect(ax, ay - 1, 3, 3);
}

/* A ring on the turf around his feet. */
function drawRing(p, cy, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.ellipse(Math.round(p.x) + 0.5, Math.round(p.y - cy) + (G.flip ? -6.5 : 6.5), 7, 3, 0, 0, Math.PI * 2);
  ctx.stroke();
}

/* One player's sprite with his feet at (x, y + 5). `front` is facing the camera. */
export function drawBody(p, x, y, { front, hasBall }) {
  const off = p.team === 'home',
    kit = ROSTER[p.team].kit,
    step = Math.floor(p.anim) % 2;
  ctx.fillStyle = 'rgba(0,0,0,.3)';
  ctx.fillRect(x - 4, y + 5, 9, 2);
  const jmp = p.jump > 0,
    lift = jmp ? Math.round(Math.sin(Math.PI * (1 - p.jump / JUMP_TIME)) * 7) : 0; // a jump lifts the body off its shadow
  ctx.save();
  ctx.translate(0, -lift);
  ctx.fillStyle = off ? '#f3f3f3' : '#cfd4de';
  ctx.fillRect(x - 2, y + 2, 2, step ? 4 : 3);
  ctx.fillRect(x + 1, y + 2, 2, step ? 3 : 4);
  const bw = p.role === 'OL' ? 1 : 0; // linemen are wider
  ctx.fillStyle = kit.main;
  ctx.fillRect(x - 3 - bw, y - 2, 7 + 2 * bw, 5);
  ctx.fillStyle = kit.trim;
  ctx.fillRect(x - 3 - bw, y, 7 + 2 * bw, 1);
  ctx.fillStyle = '#e2b38a';
  ctx.fillRect(x - 4 - bw, y - 1, 1, 3);
  ctx.fillRect(x + 4 + bw, y - 1, 1, 3);
  ctx.fillStyle = kit.dark;
  ctx.fillRect(x - 2, y - 6, 5, 4);
  ctx.fillStyle = off ? '#ffffff' : '#e6e9f0';
  ctx.fillRect(x - 1, y - 6, 3, 1);
  if (front) {
    ctx.fillStyle = '#e2b38a';
    ctx.fillRect(x - 1, y - 3, 3, 1);
  }
  if (hasBall) {
    ctx.fillStyle = '#7a4a1e';
    ctx.fillRect(x + 3, y - 3, 3, 3);
    ctx.fillStyle = '#fff';
    ctx.fillRect(x + 4, y - 2, 1, 1);
  }
  if (p.stiff > 0) {
    // one arm locked out toward the man
    const s = p.stiffDir;
    ctx.fillStyle = '#e2b38a';
    ctx.fillRect(s > 0 ? x + 4 + bw : x - 9 - bw, y - 2, 6, 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(s > 0 ? x + 9 + bw : x - 11 - bw, y - 3, 3, 4);
  }
  if (jmp) {
    // both arms straight up, hands open
    ctx.fillStyle = '#e2b38a';
    ctx.fillRect(x - 5 - bw, y - 8, 2, 6);
    ctx.fillRect(x + 4 + bw, y - 8, 2, 6);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x - 6 - bw, y - 10, 4, 3);
    ctx.fillRect(x + 3 + bw, y - 10, 4, 3);
  }
  ctx.restore();
}

/* Where the punt will come down: a ring that tightens as the ball drops, with the catch zone as its edge. */
function drawLanding(cy) {
  const x = ball.tx,
    y = ball.ty - cy,
    k = 1 - ball.prog;
  ctx.save();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'rgba(255,255,255,.9)';
  ctx.setLineDash([3, 3]);
  ctx.beginPath();
  ctx.arc(x, y, 16, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = 'rgba(255,210,63,.95)';
  ctx.beginPath();
  ctx.arc(x, y, 3 + 13 * k, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,210,63,.9)';
  ctx.fillRect(Math.round(x) - 1, Math.round(y) - 1, 3, 3);
  ctx.restore();
}

function drawBallFlying(cy) {
  const arc = Math.sin(ball.prog * Math.PI) * ball.peak;
  const gx = Math.round(ball.x),
    gy = Math.round(ball.y - cy);
  if (ball.bullet) {
    // speed trail
    const dx = ball.tx - ball.sx,
      dy = ball.ty - ball.sy,
      l = Math.hypot(dx, dy) || 1;
    for (let k = 1; k <= 4; k++) {
      ctx.fillStyle = 'rgba(255,200,120,' + (0.55 - k * 0.11) + ')';
      ctx.fillRect(Math.round(gx - (dx / l) * k * 6) - 1, Math.round(gy - 6 - (dy / l) * k * 6), 3, 3);
    }
  }
  upright(gy, () => {
    ctx.fillStyle = 'rgba(0,0,0,.35)';
    ctx.fillRect(gx - 2, gy, 4, 2);
    const by = Math.round(gy - arc - 3);
    if (G.play.kind === 'ret') {
      // a punt or kickoff tumbles; a pass keeps its spiral
      drawTumblingBall(gx, by, ball.t, ball.ty > ball.sy !== G.flip);
      return;
    }
    ctx.fillStyle = '#7a4a1e';
    ctx.fillRect(gx - 1, by - 2, 3, 5);
    ctx.fillStyle = '#9a6430';
    ctx.fillRect(gx, by - 2, 1, 5);
    ctx.fillStyle = '#fff';
    ctx.fillRect(gx, by, 1, 1);
  });
}

/* A ball on or near the turf, h above it, with its shadow: tumbling while it bounces, flat once it stops. */
function drawGroundBall(cy, x, y, h, rolling, t, down) {
  const gx = Math.round(x),
    gy = Math.round(y - cy);
  upright(gy, () => {
    ctx.fillStyle = 'rgba(0,0,0,.35)';
    ctx.fillRect(gx - 2, gy, 4, 2);
    const by = Math.round(gy - h - 2);
    if (rolling) {
      drawTumblingBall(gx, by, t, down !== G.flip);
      return;
    }
    ctx.fillStyle = '#7a4a1e';
    ctx.fillRect(gx - 2, by - 1, 5, 3);
    ctx.fillStyle = '#fff';
    ctx.fillRect(gx, by, 1, 1);
  });
}

/* The ball after an incompletion: the same size as a ball in play, with a small ring spreading from where it came down
   so the eye finds it. */
function drawDownBall(cy) {
  const b = G.downBall,
    gx = Math.round(b.x),
    gy = Math.round(b.y - cy),
    k = G.deadT / 0.5;
  if (k < 1)
    upright(gy, () => {
      ctx.strokeStyle = 'rgba(255,255,255,' + (0.8 * (1 - k)).toFixed(2) + ')';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(gx, gy + 1, 4 + k * 7, 2 + k * 3.5, 0, 0, Math.PI * 2);
      ctx.stroke();
    });
  drawGroundBall(cy, b.x, b.y, b.h, b.vz !== 0 || b.h > 0, b.t, b.down);
}

/* The pixels of a circle r px in radius, around 0, 0. */
const circles = {};
function circle(r) {
  if (circles[r]) return circles[r];
  const seen = new Set();
  for (let x = 0; x <= r; x++) {
    const y = Math.round(Math.sqrt((r + 0.2) ** 2 - x * x)); // the 0.2 keeps single pixels from sticking out
    if (y < x) break;
    for (const [a, b] of [
      [x, y],
      [y, x]
    ])
      for (const p of [`${a},${b}`, `${-a},${b}`, `${a},${-b}`, `${-a},${-b}`]) seen.add(p);
  }
  return (circles[r] = [...seen].map(p => p.split(',').map(Number)));
}
/* Where the throw will come down, more or less (landingRing in passing.js), with its shadow on the grass. */
function drawLandingRing(x, y, r, col) {
  for (const [color, down] of [
    ['rgba(0,0,0,.5)', 1],
    [col, 0]
  ]) {
    ctx.fillStyle = color;
    for (const [dx, dy] of circle(r)) ctx.fillRect(x + dx, y + dy + down, 1, 1);
    ctx.fillRect(x - 1, y + down, 3, 1);
    ctx.fillRect(x, y - 1 + down, 1, 3);
  }
}

function drawAimGuide(cy) {
  if (!(
    userOff() &&
    G.mode === 'live' &&
    G.play.kind === 'pass' &&
    ball.carrier === world.qb &&
    !ball.flying &&
    !world.qb.crossed
  ))
    return;
  const a = aimTarget();
  if (!a) return;
  const d = Math.hypot(a.tx - world.qb.x, a.ty - world.qb.y),
    pk = a.bullet ? 3 : peakFor(d),
    dur = Math.max(0.2, airTime(d, a.bullet));
  const ringR = landingRing(d);
  const reach = r => (LAB.hands ? reachFor(r, traffic(r, world.defs)) : r.catchR);
  const eligible = world.recv.filter(r => !r.stays),
    ghosts = eligible.map(r => routePos(r, dur));
  // green once somebody can get to the spot
  const on = aimShows >= AIM.GREEN && ghosts.some((g, i) => Math.hypot(g.x - a.tx, g.y - a.ty) < reach(eligible[i]));
  const col = on ? '#7dff7d' : a.bullet ? '#ff8a3d' : '#ffd23f';
  // where each receiver will be when the ball lands
  ctx.lineWidth = 1;
  ctx.strokeStyle = on ? 'rgba(125,255,125,.9)' : 'rgba(255,255,255,.6)';
  if (aimShows >= AIM.BOX)
    for (const g of ghosts) ctx.strokeRect(Math.round(g.x) - 3.5, Math.round(g.y - cy) - 3.5, 7, 7);
  // dotted arc
  const n = Math.max(10, Math.round(d / 5));
  ctx.fillStyle = '#ffffff';
  for (let i = 1; i < n; i += 2) {
    const p = i / n,
      gx = world.qb.x + (a.tx - world.qb.x) * p,
      gy = world.qb.y + (a.ty - world.qb.y) * p - Math.sin(p * Math.PI) * pk - 4;
    ctx.fillRect(Math.round(gx) - 1, Math.round(gy - cy) - 1, 2, 2);
  }
  if (aimShows < AIM.CIRCLE) return;
  // landing ring and distance
  drawLandingRing(Math.round(a.tx), Math.round(a.ty - cy), Math.round(ringR), col);
  ctx.font = '8px ' + FONT;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const label = Math.round(d / PPY) + ' YD' + (a.bullet ? ' BULLET' : ''),
    half = ctx.measureText(label).width / 2 + 3;
  ctx.fillText(
    label,
    clamp(a.tx, G.camX + half, G.camX + W / G.zoom - half),
    a.ty - cy + (ringR + 7) * (a.ty - cy < ringR + 16 ? 1 : -1) // under the ring when there is no room over it
  );
}

/* The ball carrier is out of the picture: a ball at the nearest edge, with an arrow toward him. */
const EDGE = 11; // px from the edge of the picture to the middle of the marker
function drawOffscreen(p, spot) {
  if (!p || (G.mode !== 'live' && G.mode !== 'pre')) return;
  const at = spot(p.x, p.y),
    lo = CROP + 2; // past this he is out of sight
  if (at.x > lo && at.x < W - lo && at.y > lo && at.y < H - lo) return;
  const x = Math.round(clamp(at.x, CROP + EDGE, W - CROP - EDGE)),
    y = Math.round(clamp(at.y, CROP + EDGE, H - CROP - EDGE)),
    a = Math.atan2(at.y - y, at.x - x);
  const block = (color, dx, dy, w, h) => {
    ctx.fillStyle = color;
    ctx.fillRect(x + dx, y + dy, w, h);
  };
  // a round dark badge, built from rows so it stays pixelated
  [3, 5, 6, 7, 7, 7, 7, 7, 7, 7, 6, 5, 3].forEach((r, i) => block('#0a0e15', -r, i - 6, 2 * r + 1, 1));
  // the football
  [2, 3, 4, 4, 4, 3, 2].forEach((r, i) => block('#9a5b28', -r, i - 3, 2 * r + 1, 1));
  block('#fff', -2, 0, 5, 1);
  for (const dx of [-2, 0, 2]) block('#fff', dx, -1, 1, 3);
  ctx.fillStyle = '#ffd23f';
  ctx.beginPath();
  for (const [r, turn] of [
    [EDGE, 0],
    [7, -0.5],
    [7, 0.5]
  ])
    ctx.lineTo(x + Math.cos(a + turn) * r, y + Math.sin(a + turn) * r);
  ctx.fill();
}

export function draw() {
  const off = shakeOffset(),
    labels = [], // where the initials and badges are, so popping words keep clear of them
    snap = v => Math.round(v * G.zoom * RES) / (G.zoom * RES), // whole canvas pixels, so nothing shimmers as it pans
    cy = snap(G.cam) + off.y,
    camX = snap(G.camX);
  ctx.save();
  ctx.translate(off.x, 0);
  if (G.flip) {
    // the player's defense faces up the screen
    ctx.translate(0, H);
    ctx.scale(1, -1);
  }
  ctx.scale(G.zoom, G.zoom);
  ctx.translate(-camX, 0);
  drawField(cy);
  if (G.sky === 'snow') {
    ctx.fillStyle = 'rgba(235,242,250,.42)'; // it lies on the grass; the lines still show
    ctx.fillRect(-APRON, -5, W + 2 * APRON, seen() + 10);
  }
  drawChains(cy);
  // your own play art is always there; theirs only with OPP ART on (scout.js)
  if ((G.mode === 'pre' || G.mode === 'call') && (!userDef() || G.scout)) drawFieldRoutes(cy);
  if (G.mode === 'pre' && (userDef() || G.scout)) drawDefArt(cy);
  if (picking()) drawRing(picking(), cy, '#ffd23f');
  drawGoalposts(cy);
  const all = [world.qb, ...world.recv, ...world.oline, ...world.defs].sort((a, b) => a.y - b.y);
  if (G.mode !== 'dead') {
    // on defense, a red ring under whoever you see with the ball (with a fake you bought, the back)
    const holder = userDef() && all.find(showsBall);
    if (holder) drawRing(holder, cy, '#ff3b30');
    if (world.ctrl) drawRing(world.ctrl, cy, '#ffd23f'); // control ring
  }
  const mc = ball.carrier;
  if (mc && mc.mv && mc.mv.type === 'step') {
    // afterimages behind a side step
    ctx.globalAlpha = 0.35;
    for (let i = 1; i <= 2; i++)
      drawPlayer(Object.assign(Object.create(null), mc, { x: mc.x - mc.mv.dir * i * 6 }), cy);
    ctx.globalAlpha = 1;
  }
  for (const p of all) if (p.down > 0) drawPlayer(p, cy); // men on the ground are under everyone
  for (const p of all) if (!(p.down > 0)) drawPlayer(p, cy);
  // sparks where a block is holding
  if (G.mode === 'live')
    for (const o of world.oline) {
      const d = o.eng || (o.help && o.help.helper ? o.help : null); // his own man, or the one he is helping with
      if (d) {
        const mx = Math.round((o.x + d.x) / 2),
          my = Math.round((o.y + d.y) / 2 - cy),
          f = Math.floor(performance.now() / 110) % 2;
        ctx.fillStyle = '#fff';
        ctx.fillRect(mx - 3 + f * 4, my - 4, 2, 2);
        ctx.fillRect(mx + 2 - f * 4, my - 2, 2, 2);
      }
    }
  // initials over your receivers and backs: before the snap, and on a pass while a throw is possible
  const naming =
      userOff() &&
      ball.carrier === world.qb &&
      ((G.play.kind === 'pass' && (G.mode === 'live' || G.mode === 'pre')) ||
        (G.play.kind === 'run' && G.mode === 'pre')),
    named = new Set(naming ? world.recv.filter(r => !r.stays) : []);
  const taken = (x, y, w, h) =>
    labels.push({
      x: (x - w / 2 - camX) * G.zoom,
      y: y * G.zoom,
      w: w * G.zoom,
      h: h * G.zoom
    });
  // anyone else whose trait counts right now has its badge over his head
  for (const p of all) {
    if (!p?.badge || named.has(p)) continue;
    const x = Math.round(p.x),
      y = Math.round(p.y - cy);
    upright(y, () => drawBadge(ctx, p.badge, x, y - 15, BADGE));
    taken(x, y - 15, BADGE, BADGE);
  }
  for (const r of named) {
    const w = labelWidth(r);
    // the label of a man outside the picture stays at its edge
    const x = Math.round(clamp(r.x, G.camX + w / 2 + 2, G.camX + W / G.zoom - w / 2 - 2));
    const y = Math.max(Math.ceil(9 / G.zoom), Math.round(r.y - cy) - 11);
    drawLabel(r, x, y, world.qb.crossed);
    taken(x, y - 4, w, 9);
  }
  drawAimGuide(cy);
  if (K.active) drawKick(cy);
  if (ball.flying && G.play.kind === 'ret') drawLanding(cy);
  if (ball.flying) drawBallFlying(cy);
  if (ball.loose) {
    const L = ball.loose; // still bouncing: keeps tumbling until it stops
    drawGroundBall(cy, ball.x, ball.y, ball.h, L.t < L.dur, L.t, L.vy > 0);
  }
  if (G.downBall) drawDownBall(cy);
  // tackle burst
  if (G.fx && G.fx.t < 0.5) {
    const x = G.fx.x,
      y = G.fx.y - cy,
      r = 4 + G.fx.t * 26;
    ctx.fillStyle = Math.floor(G.fx.t * 20) % 2 ? '#ffffff' : '#ffd23f';
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      ctx.fillRect(Math.round(x + Math.cos(a) * r) - 1, Math.round(y + Math.sin(a) * r) - 1, 3, 3);
    }
  }
  ctx.restore();
  const spot = (x, y) => {
    const down = (y - cy) * G.zoom;
    return { x: (x - camX) * G.zoom + off.x, y: G.flip ? H - down : down };
  };
  drawOffscreen(all.find(showsBall), spot);
  drawPops(spot, labels, K.active ? [] : drawTypes(spot, labels));
  if (K.active) drawKickPanel();
  drawSky();
  drawParty();
}
