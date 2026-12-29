/* Throwing: aiming, launching, the ball in flight, catches and break-ups. */
import { sawCatch, sawThrow } from './jump.js';
import { MEANT } from './coverage.js';
import { TOUGH, carries, catchChance, meet, reachFor, traffic, twisted } from './catching.js';
import { LAB, ON_MOVE } from './lab.js';
import { readsThrow } from './momentum.js';
import { KNOWS_WIND, RAIN, drift } from './weather.js';
import { OB, PPY, W, WORLD_H, airTime, clamp, gauss, nearest, peakFor } from './constants.js';
import { endPlay } from './play-end.js';
import { movesMode } from './moves.js';
import { pumping } from './pump.js';
import { BAT, HANDS_UP, JUMP_UP, bulletMax, isRusher, laneReach, leadSpot, pickChance, routePos } from './players.js';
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
  // Pull back: the ball flies opposite the drag, as a lob until a tap switches it. Pushing forward is a fake, not a throw.
  const gx = a.x - a.ox,
    gy = a.y - a.oy,
    len = Math.hypot(gx, gy);
  if (len < dead || forward(gx, gy)) return null;
  const bullet = !!a.bullet;
  const pw = clamp((len - dead) / (maxPull - dead), 0, 1),
    lob = 36 + pw * (world.qb.range - 36),
    range = bullet ? Math.min(lob, bulletMax(world.qb)) : lob; // the same spot, unless it is beyond a bullet
  return {
    tx: clamp(world.qb.x - (gx / len) * range, 4, W - 4),
    ty: clamp(world.qb.y - (gy / len) * range, 2, WORLD_H - 2),
    pw,
    bullet
  };
}

/* Whether a drag of the throw stick by (x, y) is a push up the screen. */
export const forward = (x, y) => y < 0 && -y > Math.abs(x) * 0.5;

/* While you hold a throw pulled back: lob to bullet and back. Each new pull starts as a lob. */
export function toggleBullet() {
  if (!aimTarget()) return;
  ptr.aim.bullet = !ptr.aim.bullet;
  sfx.step();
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
  if (pumping()) return; // his arm is still busy with the fake
  const sd = scatter(world.qb, Math.hypot(tx - world.qb.x, ty - world.qb.y));
  launch(clamp(tx + gauss() * sd, 4, W - 4), clamp(ty + gauss() * sd, 2, WORLD_H - 2), bullet);
}

/* How far a throw strays, in px, the same for your quarterback and the computer's: more the further his ACC is below 100 and the
   longer the throw, and nothing at 100. A defender this close hurries the throw, blocked or not: it strays half as far again,
   and HURRY_FLAT on top whatever his ACC. */
const RUSHED = 24, // px
  RUSH_STRAY = 0.5,
  HURRY_FLAT = 2.3; // px: moves a typical throw 0.3 yd further off
export const hurried = q => world.defs.some(d => Math.hypot(d.x - q.x, d.y - q.y) < RUSHED);
export function scatter(q, d) {
  const clean = (100 - q.acc) * (0.0525 + d * 0.001225) * (G.sky === 'rain' ? RAIN.stray : 1),
    off = (hurried(q) ? 1 : 0) + (LAB.move ? (q.running || 0) * MOVES[ON_MOVE.level] : 0);
  return clean * (1 + RUSH_STRAY * off) + HURRY_FLAT * off;
}
/* THROWS ON THE MOVE. Running spoils a throw the way a defender in his face does, and the two add up; by the LAB's level, as shares
   of that. `running` is 1 at the pace he can run while he aims, less if slower, and takes a moment to fade once he plants his feet. */
export const MOVES = { LOW: 0.5, MED: 1, HIGH: 2 };
const AIM_PACE = 0.5, // of his full speed
  PLANT = 0.2; // s for most of it to fade, or to build up
export function feet(q, dt) {
  const now = Math.min(1, Math.hypot(q.vx, q.vy) / (q.speed * AIM_PACE)),
    was = q.running || 0;
  q.running = was + (now - was) * (1 - Math.exp(-dt / PLANT));
}

/* The ring where a throw is aimed: LANDS of every 10 come down inside it, so it grows with everything that makes them stray. */
const LANDS = 8,
  RINGS = Math.sqrt(-2 * Math.log(1 - LANDS / 10)), // that share of a two-way bell curve, in spreads
  SMALLEST = (1.2 / 0.9144 / 2) * PPY; // px: 1.2 m across, less is too hard to see
export const landingRing = d => Math.max(SMALLEST, scatter(world.qb, d) * RINGS);

const LONG_BALL = 18 * PPY, // px of throw
  BREAKS = 0.6; // the share of the usual time a center fielder takes to read one
export function launch(tx, ty, bullet) {
  const d = Math.hypot(tx - world.qb.x, ty - world.qb.y),
    far = d;
  if (bullet && d > bulletMax(world.qb) * 1.03) bullet = false; // too far for a bullet: it goes up as a lob
  // the wind takes a lob; the computer's quarterback allows for some of it, yours is up to you
  if (!bullet) tx = clamp(tx + drift(airTime(d, false)) * (userOff() ? 1 : 1 - KNOWS_WIND), 4, W - 4);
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
  ball.near = 1e9; // how close it has come to the man it is meant for
  ball.x = world.qb.x;
  ball.y = world.qb.y;
  // hand the left stick to the receiver who will be closest to the landing spot
  let best = null,
    bd = 1e9;
  for (const r of world.recv) {
    r.hunt = null;
    r.go = null;
    if (r.stays) continue;
    const q = routePos(r, ball.dur),
      dd = Math.hypot(q.x - tx, q.y - ty);
    if (dd < bd) {
      bd = dd;
      best = r;
    }
  }
  if (best && bd < MEANT) best.targeted = true; // thrown at, so not locked down (coverage.js)
  for (const d of world.defs) {
    // defenders read the throw too, quicker if they are aware
    d.ballT = readsThrow(d.ballDelay) * (d.deep && d.habit.range && far > LONG_BALL ? BREAKS : 1);
    d.jdec = false;
  }
  // the receiver nearest the landing spot goes after the ball; a bullet is on him at once, so he is quicker to look for it
  ball.to = best;
  sawThrow(best);
  if (best) {
    const at = routePos(best, ball.dur),
      then = routePos(best, Math.max(0, ball.dur - 0.1)),
      hx = at.x - then.x,
      hy = at.y - then.y,
      l = Math.hypot(hx, hy),
      runs = l > 1;
    /* His hands reach for it on the far side of him: ahead on the run, or back toward the passer when he is waiting for it. Behind
       a man on the run they reach back instead, to where his defender is. */
    const back = runs ? Math.min(0, ((tx - at.x) * hx + (ty - at.y) * hy) / l + 4) : 0,
      out = HANDS_OUT * clamp(1 + back / 8, -0.5, 1),
      ux = runs ? hx / l : (world.qb.x - tx) / (d || 1),
      uy = runs ? hy / l : (world.qb.y - ty) / (d || 1);
    ball.hands = { x: tx + ux * out, y: ty + uy * out };
  }
  if (best) best.hunt = { t: best.ballDelay * (bullet ? 0.4 : 1) };
  if (userOff()) world.ctrl = best; // the ring goes to the receiver: yours to steer once he has it (sim.js)
  sfx.throw();
}

export function autoThrow(r, bullet) {
  if (!userOff()) return; // keyboard shortcut: throw to a receiver's lead spot
  if (!r || r.stays || !world.qb) return;
  const p = leadSpot(world.qb, r, bullet);
  tryThrow(clamp(p.x, 4, W - 4), p.y, bullet);
}

/* Shielding the ball. A receiver between his defender and the spot has his body in the way: 1 if he is square between them, 0 if
   the defender has a clear way to it. It is why leading him away from his man is a good throw and leaving it behind him is not. */
const HANDS_OUT = 10, // px from him
  BODY = 5, // px to either side of him he covers fully, fading out over FADE more
  FADE = 6,
  ON_HIM = 22, // px: a defender further off than this is not being held off by him,
  LOOSE = 14; // fading out over this much more
const SHIELD = 0.85; // the share of the defender's chance it takes away
function shielded(d) {
  const r = ball.to;
  if (!r || !ball.hands) return 0;
  const dx = ball.hands.x - d.x,
    dy = ball.hands.y - d.y,
    l = Math.hypot(dx, dy) || 1,
    rx = r.x - d.x,
    ry = r.y - d.y,
    along = (rx * dx + ry * dy) / l,
    side = Math.abs(rx * dy - ry * dx) / l,
    share = v => clamp(v, 0, 1);
  return (
    share(along / 4) *
    share((l - along + 1) / 5) *
    share(1 - (side - BODY) / FADE) *
    share(1 - (Math.hypot(rx, ry) - ON_HIM) / LOOSE)
  );
}
const open = d => 1 - SHIELD * shielded(d);

const BULLET_BREAK = { 1: 1.6, 0: 1.1, '-1': 0.4 }; // a bullet hits a man in front of the receiver in the hands, and is there before one behind him can react
const breakChance = d =>
  Math.min(0.95, d.brk * (ball.bullet ? BULLET_BREAK[placeOf(d)] : 1) * (d.jump > 0 ? 1.4 : 1)) * open(d); // a defender who jumps for it has a better chance
const reachOf = d => d.reach * (d.jump > 0 ? 1.8 : 1);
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
const FREE = 1.7, // how much likelier the pick is for a man with nobody between him and the ball
  BEATEN = 0.35; // his chance of the pick then, as a share of the usual
const toSpot = p => Math.hypot(p.x - ball.tx, p.y - ball.ty);
function handOn(d, pick, how = 'brokenUp') {
  pick *= 1 + (FREE - 1) * (1 - shielded(d));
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

/* The ball in the air, a moment further on: a pass, a punt or a kickoff. */
export function flyBall(dt) {
  ball.t += dt;
  ball.prog = Math.min(1, ball.t / ball.dur);
  ball.x = ball.sx + (ball.tx - ball.sx) * ball.prog;
  ball.y = ball.sy + (ball.ty - ball.sy) * ball.prog;
}

/* A bullet is there to be caught all along, for the receiver as it is for the defenders: once it starts to go by him within his
   reach, that is where he plays it. */
function reachesHim() {
  const r = ball.to;
  if (!r || !ball.bullet || ball.prog >= 1) return false;
  const d = Math.hypot(r.x - ball.x, r.y - ball.y),
    going = d > ball.near && ball.near < reachFor(r, traffic(r, world.defs, open));
  ball.near = Math.min(ball.near, d);
  return going;
}

export function updateBall(dt) {
  flyBall(dt);
  if (reachesHim()) {
    ball.tx = ball.x;
    ball.ty = ball.y;
    ball.prog = 1;
  }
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
    const dd = toSpot(r);
    if (!r.stays && dd < bd && dd < reachFor(r, traffic(r, world.defs, open))) {
      bd = dd;
      best = r;
    }
  }
  if (best) meet(best, ball);
  let db = null,
    dd0 = 1e9;
  for (const d of world.defs) {
    const dd = toSpot(d);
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
  const busy = traffic(best, world.defs, open),
    odds = Math.max(0.05, catchChance(best, busy, bd) - twisted(best));
  if (Math.random() < odds) {
    if (odds < TOUGH) pop(best, 'tough');
    caught(best);
  } else if (busy > 0.3) {
    const d = nearest(world.defs, best.x, best.y, 1e9);
    stat(d).brk++;
    offBalance(best);
    pop(d, 'brokenUp');
    fall(best.x, best.y + 4, 7, -10);
    endPlay('incomplete', 'BROKEN UP');
  } else drop(best, offBalance(best) ? ANSWER : 0);
}
/* Your throw had him reaching: said whether he holds on to it or not, so a drop is seen to be the throw's fault. */
const OFF_BALANCE = 0.3, // of his speed
  IN_STRIDE = 0.1, // and the most he may be without for the good word
  ANSWER = 0.6; // s before the word on what came of it
function offBalance(r) {
  if (!carries() || !userOff() || !(r.brokenBy > OFF_BALANCE)) return false;
  pop(r, 'slowed');
  return true;
}
function drop(r, wait = 0) {
  stat(r).drp++;
  pop(r, 'dropped', wait);
  fall(r.x, r.y + 4, 7, 12); // off his hands
  endPlay('incomplete', 'DROPPED');
}
function caught(best) {
  ball.carrier = best;
  if (!carries()) best.lost = 0;
  else if (!offBalance(best) && userOff() && best.moving && best.slowed < IN_STRIDE) pop(best, 'stride');
  if (userOff()) world.ctrl = best;
  ball.x = best.x;
  ball.y = best.y;
  sfx.catch();
  ball.rcv = best;
  best.caughtAt = G.t;
  stat(best).rec++;
  sawCatch(best);
  stat(world.qb).cmp++;
}
