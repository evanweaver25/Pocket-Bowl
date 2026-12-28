/* Punting as one continuous scene. The punt formation is built in the kicking team's frame; the instant the ball is kicked every player is mirrored
   into the receiving team's frame (and the screen mirror is toggled, so nothing moves on screen). From there it is an ordinary play: the ball is in the
   air, the coverage team runs at the landing spot, blockers hold them up, a returner catches it and runs. */
import { driveOver } from './rules.js';
import { seen } from './camera.js';
import { $, CX, OB, OWN_GOAL, PAD, PPY, START_Y, TOP_GOAL, W, WORLD_H, clamp, nearest, screenEl } from './constants.js';
import { engage, keepBlock, stepTo, offFeet } from './blocking.js';
import { getInput } from './input.js';
import { K } from './kicking.js';
import { showResult } from './play-end.js';
import { resetMoves } from './moves.js';
import { stat } from './stats.js';
import { inHand } from './momentum.js';
import { flyBall } from './passing.js';
import { mk } from './players.js';
import { ROSTER, other } from './roster.js';
import { sfx } from './sound.js';
import { G, ball, userDef, userOff, world } from './state.js';
import { setMode } from './ui.js';

const nm = t => ROSTER[t].name;

/* The punt formation, built in the punting team's frame (they attack up, the line of scrimmage is at G.losY). */
export function setupPunt() {
  const P = G.off,
    R = other(P),
    y0 = G.losY,
    sk = ROSTER[R].skill;
  world.qb = mk(P, 'K', CX, K.spotY, ROSTER[P].k); // the punter
  world.recv = [];
  const ko = K.kind === 'kickoff',
    cov = ROSTER[P].def.slice(0, 10),
    xs = ko ? [-117, -91, -65, -39, -13, 13, 39, 65, 91, 117] : [-36, -24, -12, 0, 12, 24, 36, -118, 118, 0],
    ys = ko ? cov.map(() => 0.3) : [0.3, 0.3, 0.3, 0.3, 0.3, 0.3, 0.3, 0.3, 0.3, 4];
  world.oline = cov.map((r, i) => {
    const o = mk(P, r.pos, clamp(CX + xs[i], 10, W - 10), y0 + ys[i] * PPY, r);
    o.hx = o.x;
    o.hy = o.y;
    return o;
  });
  world.offAll = [world.qb];
  const deepY = ko ? TOP_GOAL + 6 * PPY : Math.max(TOP_GOAL + 3 * PPY, y0 - 38 * PPY),
    bench = [sk[0], sk[1], sk[2], ...ROSTER[R].ol, ROSTER[R].qb];
  // [player on the bench, job, x from the middle, yards downfield of the ball]
  const lineup = ko
    ? [
        ...[-96, -48, 0, 48, 96].map((x, i) => [3 + i, 'front', x, 10]),
        ...[-66, -22, 22, 66].map((x, i) => [[0, 1, 2, 8][i], 'wedge', x, 26])
      ]
    : [
        [0, 'jam', -118, 1.2],
        [1, 'jam', 118, 1.2],
        ...[-30, 0, 30].map((x, i) => [[2, 3, 4][i], 'rush', x, 1.2]),
        ...[-66, -22, 22, 66].map((x, i) => [[5, 6, 7, 8][i], 'peel', x, 4])
      ];
  const wall = lineup.map(([who, job, x, yd]) => {
    const r = bench[who],
      d = mk(R, r.pos === 'QB' ? 'QB' : 'WR', clamp(CX + x, 14, W - 14), Math.max(TOP_GOAL, y0 - yd * PPY), r);
    d.homeX = d.x;
    d.homeY = d.y;
    d.job = job;
    if (job === 'jam') d.mark = world.oline.find(o => Math.abs(o.x - d.x) < 12); // the gunner across from him
    return d;
  });
  const rets = [sk[4], sk[3]].map((r, i) => {
    const d = mk(R, 'WR', CX + (i ? 32 : -32), deepY, r);
    d.homeX = d.x;
    d.homeY = d.y;
    d.ret = true;
    return d;
  });
  world.defs = [...wall, ...rets];
}

/* A step of up to `most` px toward (x, y). Returns how far he went. */
function goTo(p, x, y, pace, dt) {
  const dx = x - p.x,
    dy = y - p.y,
    l = Math.hypot(dx, dy);
  if (l < 1) return 0;
  const s = Math.min(l, pace * dt, inHand(l, dt));
  p.x += (dx / l) * s;
  p.y += (dy / l) * s;
  return s;
}

/* While the punter lines it up, the rushers come after him. They get no nearer than RUSH_STOP: nothing is blocked. */
const RUSH_STOP = 5, // yards behind the line
  RUSH_PACE = 0.6;
export function updatePuntRush(dt) {
  const q = world.qb;
  for (const d of world.defs) {
    if (d.job !== 'rush') continue;
    const tx = q.x + (d.homeX - q.x) * 0.5,
      ty = G.losY + RUSH_STOP * PPY,
      s = goTo(d, tx, ty, d.speed * RUSH_PACE, dt);
    d.anim += s * 0.18;
  }
}

/* Where each blocker goes while the ball is in the air, in the returning team's frame (ahead of the returner is up, less y).
   A kickoff's front line drops back and its second wave makes a wedge in front of the catch; on a punt the men who peel
   back do the same, wider. */
function dropSpots(wall, at) {
  const ahead = (yd, x) => ({ x: clamp(x, 14, W - 14), y: at.ty - yd * PPY }),
    of = job => wall.filter(b => b.job === job).sort((a, b) => a.x - b.x);
  of('wedge').forEach((b, i) => (b.spot = ahead(7, at.tx + (i - 1.5) * 18)));
  of('peel').forEach((b, i) => (b.spot = ahead(9, at.tx + (i - 1.5) * 30)));
  for (const b of of('front')) b.spot = { x: b.x, y: Math.min(b.y + 14 * PPY, at.ty - 15 * PPY) };
  for (const b of of('rush')) b.spot = ahead(18, b.x);
  for (const b of of('jam')) b.spot = ahead(14, b.x);
}

/* The kick is struck: mirror everything into the receiving team's frame and start the play. */
export function startPuntPlay() {
  const P = G.off,
    R = other(P),
    label = K.kind === 'kickoff' ? 'KICKOFF' : 'PUNT';
  const travel = K.travel,
    landXs = CX + K.dirx * travel * PPY;
  if (G.only === 'off' && R === 'away') {
    // test mode with no computer possessions: no return
    K.active = false;
    G.change = { team: R, losY: START_Y }; // the skipped side 'gets' it, so your next series starts at your chosen yard line
    showResult(label, nm(P) + ' ' + label + ' ' + Math.round(travel) + ' YD', 'BALL STAYS WITH ' + nm(P), '');
    return;
  }
  const camOld = G.cam,
    punter = world.qb, // from here on the last man in the coverage team, standing where he kicked
    wall = world.defs.filter(d => !d.ret),
    rets = world.defs.filter(d => d.ret),
    cover = [punter, ...world.oline];
  for (const p of [...cover, ...wall, ...rets]) {
    p.y = WORLD_H - p.y;
    p.sy = WORLD_H - p.sy;
    p.py = WORLD_H - p.py;
    p.homeY = p.y;
    p.homeX = p.x;
    p.block = null;
    p.eng = null;
    p.immune = 0;
    p.delay = 0.15 + Math.random() * 0.25;
    p.stun = 0;
  }
  const qbObj = wall.find(p => p.role === 'QB');
  qbObj.crossed = true;
  world.qb = qbObj;
  world.recv = [...wall.filter(p => p !== qbObj), ...rets];
  world.oline = [];
  world.offAll = [world.qb, ...world.recv];
  world.defs = cover;
  for (const d of cover) {
    if (d.role === 'K') d.role = 'S';
    d.blitz = false;
    d.zone = null;
    d.cover = null;
  }
  if (label === 'PUNT') driveOver(P);
  G.off = R;
  G.play = { name: label === 'KICKOFF' ? 'KICK RETURN' : 'PUNT RETURN', kind: 'ret', tag: '', players: [], qbBack: 0 };
  G.flip = userDef();
  G.cam = clamp(WORLD_H - seen() - camOld, -PAD, WORLD_H - seen() + PAD); // the mirrored cam, so the picture does not move
  G.fdY = TOP_GOAL;
  G.down = 1;
  G.t = 0;
  G.tackler = null;
  G.fx = null;
  // landing spot in the new frame
  const ty = punter.y + travel * PPY,
    tx = clamp(landXs, 2, W - 2);
  if (label === 'PUNT') {
    const s = stat(ROSTER[P].k);
    s.punts++;
    s.puntyd += Math.round((Math.min(ty, OWN_GOAL) - (WORLD_H - G.losY)) / PPY); // from the line of scrimmage, no farther than the goal line
  }
  G.losY = ty;
  ball.carrier = null;
  ball.flying = true;
  ball.rcv = null;
  ball.bullet = false;
  ball.sx = punter.x;
  ball.sy = punter.y;
  ball.tx = tx;
  ball.ty = ty;
  ball.t = 0;
  ball.dur = K.fdur;
  ball.prog = 0;
  ball.peak = 20 + travel * 0.9;
  ball.x = ball.sx;
  ball.y = ball.sy;
  ball.q0 = G.flip ? 1 - (ball.sy - G.cam) / seen() : (ball.sy - G.cam) / seen(); // where the ball is on screen as it leaves, so the camera can ease from there
  ball.last = { label, td: ty >= OWN_GOAL, oob: tx < OB + 2 || tx > W - OB - 2, travel };
  const [a, b] = rets,
    c1 = Math.hypot(a.x - tx, a.y - ty) <= Math.hypot(b.x - tx, b.y - ty) ? a : b,
    c2 = c1 === a ? b : a;
  c1.tx = clamp(tx, 14, W - 14);
  c1.ty = Math.min(ty, OWN_GOAL - PPY);
  c2.tx = clamp(tx + (c2.x < tx ? -26 : 26), 14, W - 14);
  c2.ty = Math.min(ty + 5 * PPY, OWN_GOAL - PPY);
  dropSpots(wall, c1);
  world.ctrl = userOff()
    ? c1
    : cover.filter(d => d !== punter && /CB|S|LB/.test(d.role)).sort((p, q) => p.x - q.x)[0] || cover[1];
  K.active = false;
  screenEl.dataset.kind = 'pass';
  screenEl.dataset.side = userDef() ? 'def' : 'off';
  $('pname').textContent = nm(P) + ' ' + label + ' ' + Math.round(travel) + ' YD';
  $('pdef').textContent = '';
  resetMoves();
  setMode('live');
}

function deadBall(title, tag, spotY) {
  const R = G.off;
  G.change = { team: R, losY: spotY };
  ball.flying = false;
  showResult(title, nm(other(R)) + ' ' + ball.last.label + ' ' + Math.round(ball.last.travel) + ' YD', tag, '');
}

const KICKOFF_OB_Y = OWN_GOAL - 40 * PPY, // a kickoff out of bounds comes out to the receivers' 40
  FAIR_CATCH = 22; // px: with a coverage man this close as a punt comes down, the returner calls for a fair catch
const inField = y => clamp(y, TOP_GOAL + 5 * PPY, OWN_GOAL - PPY);
function outOfBounds(y) {
  const ko = ball.last.label === 'KICKOFF';
  deadBall('OUT OF BOUNDS', nm(G.off) + (ko ? ' BALL AT THEIR 40' : ' TAKE OVER'), ko ? KICKOFF_OB_Y : inField(y));
}

const returners = () => world.recv.filter(r => r.ret);
/* He has the ball, out of the air or off the ground, and the return is on. */
function runItBack(r) {
  ball.loose = null;
  ball.carrier = r;
  ball.x = r.x;
  ball.y = r.y;
  G.losY = r.y;
  sfx.catch();
  for (const o of world.recv) o.ret = false; // the other returner now blocks
  if (userOff()) world.ctrl = r;
}

/* The punt in the air: the returners go to the ball (the player's returner goes where he steers him), and at the landing someone catches it. */
export function updatePuntBall(dt) {
  flyBall(dt);
  const steered = userOff() && getInput().active;
  for (const r of world.recv) {
    if (r.ret && r.tx !== undefined && !(steered && r === world.ctrl)) goTo(r, r.tx, r.ty, r.speed, dt);
  }
  if (ball.prog < 1) return;
  ball.flying = false;
  if (ball.last.td) {
    deadBall('TOUCHBACK', nm(G.off) + ' TAKE OVER AT THEIR 25', START_Y);
    return;
  }
  if (ball.last.oob) {
    outOfBounds(ball.ty);
    return;
  }
  const best = nearest(returners(), ball.tx, ball.ty, 16);
  if (!best) {
    // nobody got there: it hits the ground and bounces on a couple of yards
    const dx = ball.tx - ball.sx,
      dy = ball.ty - ball.sy,
      l = Math.hypot(dx, dy) || 1,
      roll = (2 + Math.random() * 1.5) * PPY;
    ball.loose = { sx: ball.tx, sy: ball.ty, vx: dx / l, vy: dy / l, roll, t: 0, dur: 0.9 };
    ball.x = ball.tx;
    ball.y = ball.ty;
    ball.h = 0;
    sfx.hit();
    return;
  }
  // a punt with the coverage on top of him: he waves for a fair catch. Your returner runs it if you are steering him
  if (
    ball.last.label === 'PUNT' &&
    !(steered && best === world.ctrl) &&
    world.defs.some(d => !d.block && Math.hypot(d.x - best.x, d.y - best.y) < FAIR_CATCH)
  ) {
    sfx.catch();
    deadBall('FAIR CATCH', best.name, inField(best.y));
    return;
  }
  runItBack(best);
}

/* The ball on the ground. It hops forward and stops. A returner who reaches it picks it up and runs; a punting-team player who touches it ends the play there. */
export function updateLoose(dt) {
  const L = ball.loose;
  L.t += dt;
  const p = Math.min(1, L.t / L.dur),
    e = 1 - (1 - p) * (1 - p);
  ball.x = L.sx + L.vx * L.roll * e;
  ball.y = L.sy + L.vy * L.roll * e;
  ball.h = Math.abs(Math.sin(p * Math.PI * 2.5)) * 6 * (1 - p);
  const steered = userOff() && getInput().active;
  for (const r of world.recv) {
    if (r.ret && !(steered && r === world.ctrl)) goTo(r, ball.x, ball.y, r.speed, dt); // returners go and get it
  }
  const R = G.off;
  if (ball.x < OB + 1 || ball.x > W - OB - 1) {
    ball.loose = null;
    outOfBounds(ball.y);
    return;
  }
  if (ball.y >= OWN_GOAL) {
    ball.loose = null;
    deadBall('TOUCHBACK', nm(R) + ' TAKE OVER AT THEIR 25', START_Y);
    return;
  }
  const who = nearest(returners(), ball.x, ball.y, 7),
    cov = nearest(world.defs, ball.x, ball.y, who ? Math.hypot(who.x - ball.x, who.y - ball.y) : 7); // only if he beats the returner to it
  if (cov) {
    ball.loose = null;
    deadBall('DOWNED', 'TOUCHED BY ' + cov.name, inField(ball.y));
    return;
  }
  if (who) {
    runItBack(who);
    return;
  }
  // a punt is dead where it stops; a kickoff stays live until somebody gets to it
  if (p >= 1 && ball.last.label === 'PUNT') {
    ball.loose = null;
    deadBall('DOWNED', nm(R) + ' TAKE OVER', inField(ball.y));
  }
}

/* The blockers. In the air they go to their spots and take on whoever comes close (a jammer stays with his gunner); once the
   ball is caught each takes the man who most threatens the carrier. Tackling the carrier is the same as any play. */
const CLOSE = 30, // px: near enough to take on while the ball is still up
  HOLD = 0.3, // how long a block in space lasts, against one on the line
  REACH = 10;
export function updateReturnBlocks(dt) {
  for (const d of world.defs) if (d.immune > 0) d.immune -= dt;
  const c = ball.carrier;
  for (const b of world.recv.concat(world.qb)) {
    if (b === c || b.ret) continue;
    const bx = b.x,
      by = b.y;
    if (keepBlock(b, c ? c.x : ball.tx, c ? c.y : ball.ty, 1.4, dt)) continue;
    const tgt = returnTarget(b, c),
      goal = tgt || (!c && b.spot) || { x: b.x, y: b.y - 20 }, // nobody to block: run on ahead
      dx = goal.x - b.x,
      dy = goal.y - b.y,
      l = Math.hypot(dx, dy);
    if (tgt && l < REACH) engage(b, tgt, HOLD);
    else if (l > 0.5) {
      stepTo(b, dx, dy, l, 1.15, dt);
      b.x = clamp(b.x, 0, W);
    }
    b.anim += Math.hypot(b.x - bx, b.y - by) * 0.18;
  }
}
const free = d => d && !d.block && !offFeet(d) && !(d.immune > 0);
function returnTarget(b, c) {
  if (b.job === 'jam' && free(b.mark) && !(c && b.mark.y > c.y + 24)) return b.mark;
  let tgt = null,
    best = 1e9;
  for (const d of world.defs) {
    if (!free(d)) continue;
    const near = Math.hypot(d.x - b.x, d.y - b.y);
    if (c ? d.y > c.y + 24 : near > CLOSE) continue; // left behind the play, or not his to worry about yet
    const score = near + (c ? 0.6 * Math.hypot(d.x - c.x, d.y - c.y) : 0);
    if (score < best) {
      best = score;
      tgt = d;
    }
  }
  return tgt;
}
