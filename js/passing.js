/* Throwing: aiming, launching, the ball in flight, catches and break-ups. */
import { MEANT } from './coverage.js';
import { OB, W, WORLD_H, airTime, clamp, gauss, peakFor } from './constants.js';
import { endPlay } from './game.js';
import { movesMode } from './moves.js';
import {
  BAT,
  CROWD,
  HANDS_UP,
  JUMP_UP,
  bulletMax,
  crowdChance,
  dropChance,
  isRusher,
  laneReach,
  pickChance,
  routePos
} from './players.js';
import { pop } from './popups.js';
import { sfx } from './sound.js';
import { G, ball, ptr, userOff, world } from './state.js';
import { stat } from './stats.js';
import { say } from './ui.js';
import { span } from './view.js';

/* Slingshot aim: pull back from where you touched; the ball flies the opposite way.
   Pull length sets power, which sets how far downfield the ball lands. */
export function aimTarget() {
  const a = ptr.aim;
  if (!a || !world.qb) return null;
  const rw = span(),
    dead = rw * 0.04,
    maxPull = (rw * 0.17) / 0.75 ** 3; // sensitivity cut by 25% three times: a longer pull for the same power and finer aim
  // Pull back to lob (the ball flies opposite the drag). Push forward (up) for a bullet that flies the way you push.
  const gx = a.x - a.ox,
    gy = a.y - a.oy,
    len = Math.hypot(gx, gy);
  if (len < dead) return null;
  const bullet = gy < 0 && -gy > Math.abs(gx) * 0.5,
    sgn = bullet ? 1 : -1;
  const pw = clamp((len - dead) / (maxPull - dead), 0, 1),
    range = 36 + pw * ((bullet ? bulletMax(world.qb) : world.qb.range) - 36);
  return {
    tx: clamp(world.qb.x + ((sgn * gx) / len) * range, 4, W - 4),
    ty: clamp(world.qb.y + ((sgn * gy) / len) * range, 2, WORLD_H - 2),
    pw,
    bullet
  };
}

export function releaseAim() {
  if (movesMode()) return;
  const a = aimTarget();
  if (a) tryThrow(a.tx, a.ty, a.bullet);
}

function tryThrow(tx, ty, bullet) {
  if (!userOff() || G.mode !== 'live' || G.play.kind !== 'pass' || ball.carrier !== world.qb || ball.flying) return; // only the offense's player throws; the computer's QB calls launch itself
  if (world.qb.crossed) {
    say('PAST THE LINE. NO PASS.');
    return;
  }
  const sd = aimError(world.qb, Math.hypot(tx - world.qb.x, ty - world.qb.y));
  launch(clamp(tx + gauss() * sd, 4, W - 4), clamp(ty + gauss() * sd, 2, WORLD_H - 2), bullet);
}

/* A defender this close hurries the throw, blocked or not: a computer throw spreads half as wide again. */
const RUSHED = 24, // px
  RUSH_STRAY = 0.5;
export const hurried = q => world.defs.some(d => Math.hypot(d.x - q.x, d.y - q.y) < RUSHED);
const looseness = (q, d) => 1.4 + (100 - q.acc) * 0.14 + d * 0.012; // px: mostly his ACC, and a little more the longer the throw
const hurry = (q, d) => (hurried(q) ? RUSH_STRAY * looseness(q, d) : 0);

/* How far throws stray, in px. The computer has no thumb to miss with, so its passes always spread a little. Yours go where you aim,
   unless his ACC is below TRUE_AIM (the further below and the longer the throw, the more they stray). A hurried throw strays by
   the same extra amount for both. */
const TRUE_AIM = 85;
const aimError = (q, d) => (Math.max(0, TRUE_AIM - q.acc) / 40) * (3 + d * 0.07) + hurry(q, d);
export const aiError = (q, d) => looseness(q, d) + hurry(q, d);

export function launch(tx, ty, bullet) {
  const d = Math.hypot(tx - world.qb.x, ty - world.qb.y);
  if (bullet && d > bulletMax(world.qb) * 1.03) bullet = false; // too far for a bullet: it goes up as a lob
  ball.carrier = null;
  ball.flying = true;
  ball.rcv = null;
  stat(world.qb).att++;
  ball.sx = world.qb.x;
  ball.sy = world.qb.y;
  ball.tx = tx;
  ball.ty = ty;
  ball.bullet = !!bullet; // a bullet is fast and flat, so it is easier to knock down
  ball.dur = Math.max(0.2, airTime(d, bullet));
  ball.t = 0;
  ball.prog = 0;
  ball.peak = bullet ? 3 : peakFor(d);
  ball.rolled = new Set();
  ball.x = world.qb.x;
  ball.y = world.qb.y;
  // hand the left stick to the receiver who will be closest to the landing spot
  let best = null,
    bd = 1e9;
  for (const r of world.recv) {
    const q = routePos(r, ball.dur),
      dd = Math.hypot(q.x - tx, q.y - ty);
    if (dd < bd) {
      bd = dd;
      best = r;
    }
  }
  for (const r of world.recv) r.hunt = null;
  if (best && bd < MEANT) best.targeted = true; // thrown at, so not locked down (coverage.js)
  for (const d of world.defs) {
    // defenders read the throw too, quicker if they are aware
    d.ballT = d.ballDelay;
    d.jdec = false;
  }
  // the receiver nearest the landing spot goes after the ball; a bullet is on him at once, so he is quicker to look for it
  if (best) best.hunt = { t: best.ballDelay * (bullet ? 0.4 : 1) };
  if (userOff()) world.ctrl = best; // the player gets the receiver (a defender stays as picked before the snap)
  sfx.throw();
}

export function autoThrow(r, bullet) {
  if (!userOff()) return; // keyboard shortcut: throw to a receiver's lead spot
  if (!r || !world.qb) return;
  let p = { x: r.x, y: r.y };
  for (let i = 0; i < 3; i++) p = routePos(r, airTime(Math.hypot(p.x - world.qb.x, p.y - world.qb.y), bullet));
  tryThrow(clamp(p.x, 4, W - 4), p.y, bullet);
}

export const breakChance = d =>
  Math.min(0.95, d.brk * (ball.bullet ? BULLET_BREAK[placeOf(d)] : 1) * (d.jump > 0 ? 1.4 : 1)); // a defender who jumps for it has a better chance
const reachOf = d => d.reach * (d.jump > 0 ? 1.8 : 1);
const BULLET_BREAK = { 1: 1.6, 0: 1.1, '-1': 0.4 }; // a bullet hits a man in front of the receiver in the hands, and is there before one behind him can react
const LEVEL = 4.5; // px along the throw: closer than this to the spot is neither in front of the receiver nor behind him
/* 1 if he is between the passer and the landing spot, -1 if he is beyond it, 0 if he is level with it. */
function placeOf(d) {
  const dx = ball.tx - ball.sx,
    dy = ball.ty - ball.sy,
    past = ((d.x - ball.tx) * dx + (d.y - ball.ty) * dy) / (Math.hypot(dx, dy) || 1);
  return past < -LEVEL ? 1 : past > LEVEL ? -1 : 0;
}
/* Can he get to the ball where it is now? A lob only comes within reach on its way down; a bullet is there to be hit all along.
   One try for each defender. True if he got a hand on it. */
function playBall(d) {
  const place = placeOf(d);
  if (ball.rolled.has(d) || Math.hypot(d.x - ball.x, d.y - ball.y) >= laneReach(d, place, ball.bullet)) return false;
  if (
    !ball.bullet &&
    (ball.prog < 0.5 || Math.sin(ball.prog * Math.PI) * ball.peak > HANDS_UP + (d.jump > 0 ? JUMP_UP : 0))
  )
    return false;
  ball.rolled.add(d);
  if (isRusher(d)) {
    if (Math.random() >= BAT) return false;
    handOn(d, 0, 'batted');
    return true;
  }
  // a bullet is past a man in the lane before he has seen it thrown, half the time
  if (Math.random() >= breakChance(d) * (ball.bullet && place > 0 && d.ballT > 0 ? 0.5 : 1)) return false;
  handOn(d, pickChance(d, place, ball.bullet));
  return true;
}

/* A defender got a hand on it: usually knocked down, sometimes caught. A receiver who beat him to the spot has the better of it:
   the defender can still knock it away, but he seldom comes down with it. */
const BEATEN = 0.35; // his chance of the pick then, as a share of the usual
const toSpot = p => Math.hypot(p.x - ball.tx, p.y - ball.ty);
function handOn(d, pick, how = 'brokenUp') {
  if (world.recv.some(r => toSpot(r) < toSpot(d))) pick *= BEATEN;
  if (Math.random() < pick) {
    pop(d, 'picked');
    endPlay('int', d);
    return;
  }
  stat(d).brk++;
  pop(d, how);
  fall(ball.x, ball.y, Math.sin(ball.prog * Math.PI) * ball.peak, -14); // knocked back out of the air
  endPlay('incomplete', 'BROKEN UP');
}

/* An incomplete ball stays in sight: it falls from height h, still drifting the way it was thrown, hops and comes to rest. */
function fall(x, y, h, drift) {
  const dx = ball.tx - ball.sx,
    dy = ball.ty - ball.sy,
    l = Math.hypot(dx, dy) || 1;
  G.downBall = {
    x,
    y,
    h,
    vz: h < 2 ? 55 : 0, // a ball that came down to the turf kicks back up
    vx: (dx / l) * drift + (Math.random() - 0.5) * 16,
    vy: (dy / l) * drift,
    t: 0,
    down: dy > 0
  };
}

export function updateDownBall(dt) {
  const b = G.downBall;
  if (!b.vz && !b.h) return; // at rest
  b.t += dt;
  b.vz -= 220 * dt;
  b.h += b.vz * dt;
  b.x += b.vx * dt;
  b.y += b.vy * dt;
  if (b.h > 0) return;
  b.h = 0;
  if (b.vz < -30) {
    b.vz *= -0.45; // another, smaller hop
    b.vx *= 0.6;
    b.vy *= 0.6;
  } else b.vz = 0;
}

export function updateBall(dt) {
  ball.t += dt;
  ball.prog = Math.min(1, ball.t / ball.dur);
  ball.x = ball.sx + (ball.tx - ball.sx) * ball.prog;
  ball.y = ball.sy + (ball.ty - ball.sy) * ball.prog;
  if (ball.prog < 1) {
    for (const d of world.defs) if (playBall(d)) return;
    return;
  }
  // the ball has landed: whoever is closest to the spot (within reach) gets it
  ball.flying = false;
  // receivers have the edge: a defender must be inside a tighter radius and less than half as far from the spot
  let best = null,
    bd = 1e9;
  for (const r of world.recv) {
    const dd = Math.hypot(r.x - ball.tx, r.y - ball.ty);
    if (dd < r.catchR && dd < bd) {
      bd = dd;
      best = r;
    }
  }
  let db = null,
    dd0 = 1e9;
  for (const d of world.defs) {
    const dd = Math.hypot(d.x - ball.tx, d.y - ball.ty);
    if (dd < reachOf(d) && dd < dd0) {
      dd0 = dd;
      db = d;
    }
  }
  if (db && (!best || dd0 < bd * 0.5) && !ball.rolled.has(db)) {
    if (Math.random() < breakChance(db)) {
      handOn(db, pickChance(db, placeOf(db), ball.bullet));
      return;
    }
  }
  if (!best) {
    fall(ball.x, ball.y, 0, 30);
    endPlay('incomplete', 'INCOMPLETE');
    return;
  }
  if (best.x < OB || best.x > W - OB) {
    fall(ball.x, ball.y, 0, 30);
    endPlay('incomplete', 'OUT OF BOUNDS');
    return;
  }
  const away = d => Math.hypot(d.x - ball.tx, d.y - ball.ty),
    crowd = world.defs.filter(d => away(d) < CROWD);
  if (Math.random() < crowdChance(crowd)) {
    const d = crowd.reduce((a, b) => (away(b) < away(a) ? b : a));
    stat(d).brk++;
    pop(d, 'brokenUp');
    fall(best.x, best.y + 4, 7, -10); // jarred loose in the crowd
    endPlay('incomplete', 'BROKEN UP');
    return;
  }
  if (Math.random() < dropChance(best)) {
    const s = stat(best);
    s.drp++;
    pop(best, 'dropped');
    fall(best.x, best.y + 4, 7, 12); // off his hands
    endPlay('incomplete', 'DROPPED');
    return;
  }
  ball.carrier = best;
  if (userOff()) world.ctrl = best;
  ball.x = best.x;
  ball.y = best.y;
  sfx.catch();
  ball.rcv = best;
  stat(best).rec++;
  stat(world.qb).cmp++;
}
