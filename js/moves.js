/* Ball carrier moves: side step, stiff arm and dive. */
import { PPY, TOP_GOAL, W, aimEl, clamp, nearest } from './constants.js';
import { endPlay } from './play-end.js';
import { JUKE_COST, STIFF_COOL, STIFF_TIME, canStiff, missed, stiffCost } from './players.js';
import { sfx } from './sound.js';
import { slideFrom } from './tackle.js';
import { say } from './ui.js';
import { G, ball, ptr, userDef, userOff, world } from './state.js';
import { defDash } from './userdef.js';
import { span } from './view.js';

/* Moves stick: once the ball is not in the QB's hands (or the QB is running with it), the right stick
   stops throwing. Flick it left or right to side step (a defender who lunged at where you were misses: tackle.js), up to dive, down to stiff arm. */
export function movesMode() {
  return !!ball.carrier && !ball.flying && (ball.carrier !== world.qb || world.qb.crossed || !!G.play.qbRun);
}

export const mvg = { cool: 0, armed: true };

export function resetMoves() {
  mvg.cool = 0;
  mvg.armed = true;
}

export function doSidestep(dir) {
  const c = ball.carrier;
  if (!c || mvg.cool > 0) return;
  if (c.stam < JUKE_COST) {
    if (userOff() && c === world.ctrl) say('TOO TIRED TO JUKE');
    return;
  }
  c.stam -= JUKE_COST;
  c.mv = { type: 'step', dir, t: 0, dur: 0.14, dist: c.jukeD };
  c.evade = 0.26;
  mvg.cool = c.jukeCd;
  sfx.step();
}

/* Stiff arm: hold off the next man to reach you, without leaving your line. */
export function doStiffArm() {
  const c = ball.carrier;
  if (!c || mvg.cool > 0 || c.spent > 0 || !movesMode()) return;
  if (c.stam < stiffCost(c)) {
    if (userOff() && c === world.ctrl) say('TOO TIRED TO STIFF ARM');
    return;
  }
  c.stam -= stiffCost(c);
  c.stiff = STIFF_TIME;
  c.stiffUsed = false;
  c.spent = STIFF_COOL;
  aimArm(c);
  mvg.cool = c.jukeCd;
  sfx.step();
}
/* The arm goes out on the side of the nearest man it could hold off. */
function aimArm(c) {
  const man = nearest(
    world.defs.filter(d => !d.block && canStiff(c, d)),
    c.x,
    c.y
  );
  if (man) c.stiffDir = man.x < c.x ? -1 : 1;
}

/* Dive: lunge one yard and the play ends. A defender close enough to get a hand on you (his break-up radius plus a bit)
   makes it a strength check: the carrier's BLK (on a sneak, his center's) against that defender's TKL. */
export function doDive() {
  const c = ball.carrier;
  if (!c || G.mode !== 'live' || !movesMode()) return;
  const near = nearest(
    world.defs.filter(d => Math.hypot(d.x - c.x, d.y - c.y) < d.reach + 8 && !missed(d, c, G.t)),
    c.x,
    c.y
  );
  let gain = true,
    why = 'DIVES FOR A YARD';
  if (near) {
    const push = G.play.qbRun === 'sneak' ? world.oline[2].str : c.blk; // a sneak goes as far as the center can move his man
    const p = clamp(0.5 + (push - near.tkl) / 100, 0.1, 0.9);
    if (Math.random() > p) {
      gain = false;
      why = 'STOPPED BY ' + near.name;
      G.tackler = near;
    }
  }
  sfx.hit();
  const from = c.y;
  if (gain) {
    c.y = Math.max(2, c.y - PPY);
    if (c.y <= TOP_GOAL) {
      endPlay('td');
      return;
    }
  }
  endPlay('dive', why);
  slideFrom(c, from);
}

export function applyMove(c, dt) {
  if (c.evade > 0) c.evade -= dt;
  if (c.spent > 0) c.spent -= dt;
  if (c.stiff > 0) {
    c.stiff -= dt;
    if (!c.stiffUsed) aimArm(c);
  }
  const m = c.mv;
  if (!m) return;
  m.t += dt;
  c.x = clamp(c.x + m.dir * (m.dist / m.dur) * dt, 0, W);
  if (m.t >= m.dur) c.mv = null;
}

export function processMoves(dt) {
  if (mvg.cool > 0) mvg.cool -= dt;
  const a = ptr.aim,
    dm = userDef();
  if (!a || !(dm || (userOff() && movesMode()))) {
    mvg.armed = true;
    return;
  }
  const rw = span(),
    thr = rw * 0.05,
    maxR = rw * 0.1;
  let dx = a.x - a.ox,
    dy = a.y - a.oy,
    r = Math.hypot(dx, dy);
  if (r > maxR) {
    // the stick follows the thumb so you can flick again without recentering
    const k = (r - maxR) / r;
    a.ox += dx * k;
    a.oy += dy * k;
    aimEl.style.left = a.ox + 'px';
    aimEl.style.top = a.oy + 'px';
    dx = a.x - a.ox;
    dy = a.y - a.oy;
    r = Math.hypot(dx, dy);
  }
  if (r < thr * 0.5) {
    mvg.armed = true;
    return;
  }
  if (r < thr || !mvg.armed) return;
  if (dm) {
    // defense: a drag in any direction is a dash that way
    mvg.armed = false;
    defDash(dx, G.flip ? -dy : dy);
    return;
  }
  const sideways = Math.abs(dx) > 1.2 * Math.abs(dy);
  if (!sideways && !(Math.abs(dy) > 1.2 * Math.abs(dx))) return; // halfway between two moves: wait for a clear one
  mvg.armed = false;
  if (sideways) doSidestep(Math.sign(dx));
  else if (dy < 0) doDive();
  else doStiffArm();
}
