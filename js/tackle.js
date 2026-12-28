/* Tackling. A defender leaves his feet for the spot where he takes the runner to be, and brings him down only if he gets there.
   What he sees is a moment old: the better he tackles, the shorter that moment (tklLag in players.js). Down a straight line that
   makes no difference; a cut or a juke inside it sends him past his man, and he is on the ground until he gets up. */
import { W, WORLD_H, clamp } from './constants.js';
import { separate } from './bodies.js';
import { LUNGE_TIME, LUNGE_PACE, tired } from './players.js';
import { delayed } from './momentum.js';
import { pop } from './popups.js';
import { sfx } from './sound.js';
import { G, ball, userDef, world } from './state.js';

const MEMORY = 0.5, // s of the runner's path kept, a little more than the slowest eye
  STRIDE = 0.05; // s of it his speed and heading are read from
const run = { who: null, path: [] };
export function watchRunner() {
  const c = ball.carrier;
  if (c !== run.who || (run.path.length && run.path[run.path.length - 1].t > G.t)) {
    run.who = c;
    run.path = [];
  }
  if (!c) return;
  run.path.push({ t: G.t, x: c.x, y: c.y });
  while (run.path[0].t < G.t - MEMORY) run.path.shift();
}

/* What he makes of the runner, from what he saw tklLag seconds ago: where he was, how fast he was going, and how long ago that is.
   Read again by every man on every frame, so one is kept for all of them. */
const eye = { x: 0, y: 0, vx: 0, vy: 0, ago: 0 };
function look(d, c) {
  const path = run.path;
  eye.vx = eye.vy = eye.ago = 0;
  if (c !== run.who || path.length < 2) {
    eye.x = c.x;
    eye.y = c.y;
    return;
  }
  const then = G.t - delayed(d.tklLag);
  let i = path.length - 1;
  while (i > 0 && path[i].t > then) i--;
  let j = i;
  while (j > 0 && path[i].t - path[j].t < STRIDE) j--;
  const a = path[j],
    b = path[i];
  eye.x = b.x;
  eye.y = b.y;
  if (j === i) return; // the runner has only just got the ball
  const dt = b.t - a.t;
  eye.vx = (b.x - a.x) / dt;
  eye.vy = (b.y - a.y) / dt;
  eye.ago = G.t - b.t;
  const v = Math.hypot(eye.vx, eye.vy);
  if (v > c.speed) {
    // nobody expects a side step to go on
    eye.vx *= c.speed / v;
    eye.vy *= c.speed / v;
  }
}
/* Where that puts the runner `ahead` seconds from now. */
const eyeX = ahead => clamp(eye.x + eye.vx * (eye.ago + ahead), 0, W);
const eyeY = ahead => eye.y + eye.vy * (eye.ago + ahead);
export function spotted(d, c, ahead = 0) {
  look(d, c);
  return { x: eyeX(ahead), y: eyeY(ahead) };
}

/* Is there a blocker between them? Then he has to get around him first. */
const SHOULDERS = 6; // px either side of his way that must be free
const clearTo = (d, c, dx, dy, l) => clearOf(world.oline, d, c, dx, dy, l) && clearOf(world.offAll, d, c, dx, dy, l);
function clearOf(men, d, c, dx, dy, l) {
  for (const o of men) {
    if (o === c) continue;
    const ox = o.x - d.x,
      oy = o.y - d.y,
      along = (ox * dx + oy * dy) / (l || 1);
    if (along > 0 && along < l && Math.abs(ox * dy - oy * dx) / (l || 1) < SHOULDERS) return false;
  }
  return true;
}
/* He goes for the runner as soon as he thinks a lunge will reach him. An eager one (`reach` near 1) leaves his feet from further off. */
const SOONEST = 0.05;
export function tryTackle(d, c, eager) {
  const pace = d.speed * LUNGE_PACE * tired(d),
    longest = LUNGE_TIME * clamp(0.2 + eager, 0.25, 1);
  look(d, c);
  for (let t = SOONEST; t <= longest; t += SOONEST) {
    const dx = eyeX(t) - d.x,
      dy = eyeY(t) - d.y,
      l = Math.hypot(dx, dy);
    if (l > pace * t + d.tkR * 0.6) continue;
    if (!clearTo(d, c, dx, dy, l)) return;
    d.ldx = l > 0.5 ? dx / l : 0;
    d.ldy = l > 0.5 ? dy / l : 1;
    d.lunge = LUNGE_TIME;
    d.leapt = true;
    d.dodged = c.evade > 0;
    return;
  }
}

/* On the ground: after a miss, or when the runner has gone through him. */
export function fall(d) {
  d.lunge = 0;
  d.leapt = false;
  d.down = d.stunT * 0.75;
  d.stun = Math.max(d.stun, d.stunT);
}
/* His lunge, a frame at a time. He can still bend it toward the runner he sees, but no sooner than he sees him move. */
const BEND = 9; // rad/s
export function flyAtHim(d, dt) {
  const c = ball.carrier,
    s = d.speed * LUNGE_PACE * tired(d) * dt;
  if (c && !(d.fooled > 0)) {
    const at = spotted(d, c, 0.04),
      now = Math.atan2(d.ldy, d.ldx);
    let off = Math.atan2(at.y - d.y, at.x - d.x) - now;
    off = Math.atan2(Math.sin(off), Math.cos(off));
    if (Math.abs(off) < 1.6) {
      // once past him he cannot turn back
      const to = now + clamp(off, -BEND * dt, BEND * dt);
      d.ldx = Math.cos(to);
      d.ldy = Math.sin(to);
    }
  }
  d.x = clamp(d.x + d.ldx * s, 0, W);
  d.y = clamp(d.y + d.ldy * s, 2, WORLD_H);
  if (c?.evade > 0) d.dodged = true;
  d.lunge -= dt;
  if (d.lunge > 0) return;
  fall(d);
  if (c && d.dodged && Math.hypot(c.x - d.x, c.y - d.y) < 40) {
    pop(d, 'juked');
    sfx.whiff();
  }
}
/* Your own man still tackles by running into the carrier, and dashes for a hit (userdef.js). */
export const byHand = d => userDef() && d === world.ctrl;

/* How hard they come together, px/s: head on is twice a chase from behind. */
export function impact(d, c) {
  const dx = c.x - d.x,
    dy = c.y - d.y,
    l = Math.hypot(dx, dy) || 1,
    s = d.speed * LUNGE_PACE;
  return ((d.ldx * s - (c.vx || 0)) * dx + (d.ldy * s - (c.vy || 0)) * dy) / l;
}

/* How far from the runner's middle his way goes past him, as a share of his reach (breakBy). */
export function offCenter(d, c) {
  const s = d.speed * LUNGE_PACE * tired(d),
    wx = d.ldx * s - (c.vx || 0),
    wy = d.ldy * s - (c.vy || 0),
    w = Math.hypot(wx, wy) || 1;
  return Math.abs((c.x - d.x) * wy - (c.y - d.y) * wx) / w / d.tkR;
}

/* ---------- after the whistle: only drawing, the play is over and counted ---------- */

const COAST = 0.45, // s everybody takes to pull up
  FALL = 0.16; // s the two of them take to go down
const SLIDE = 30; // px/s: the runner stays within a yard of where the ball is spotted
const capped = ({ vx, vy }, most) => {
  const k = Math.min(1, most / (Math.hypot(vx, vy) || 1));
  return { vx: vx * k, vy: vy * k };
};
/* How fast he was going on the last frame. A man who was shoved or put somewhere on it was not running that fast. */
const pace = p =>
  G.dt
    ? capped(
        { vx: (p.x - (p.bx ?? p.x)) / G.dt, vy: (p.y - (p.by ?? p.y)) / G.dt },
        p.speed * (p.lunge > 0 ? LUNGE_PACE : 1)
      )
    : { vx: 0, vy: 0 };
/* A dive is counted at once. He is seen going from y to where it was counted. */
export function slideFrom(p, y) {
  const m = G.coast?.men.find(m => m.p === p);
  if (!m) return;
  m.vy = ((p.y - y) * 2) / COAST;
  p.y = y;
}
/* The play ends: everyone runs out his stride, and the runner goes down with the man who has him. */
export function startCoast(kind, tk) {
  if (G.sim) return;
  const men = [...world.offAll, ...world.oline, ...world.defs],
    c = ball.carrier;
  G.coast = {
    t: 0,
    men: men.map(p => ({ p, ...pace(p) }))
  };
  if (c && kind === 'dive') {
    c.fell = { t: 0, dx: 0, dy: -1 };
    Object.assign(
      G.coast.men.find(m => m.p === c),
      { vx: 0, vy: 0 }
    ); // the dive itself moves him: slideFrom
  }
  if (!c || kind !== 'tackle' || !tk) return;
  const mine = G.coast.men.find(m => m.p === c),
    his = G.coast.men.find(m => m.p === tk),
    sum = { vx: mine.vx * 0.55 + his.vx * 0.45, vy: mine.vy * 0.55 + his.vy * 0.45 },
    { vx, vy } = capped(sum, SLIDE),
    l = Math.hypot(vx, vy);
  mine.vx = his.vx = vx;
  mine.vy = his.vy = vy;
  c.fell = { t: 0, dx: l > 5 ? vx / l : 0, dy: l > 5 ? vy / l : -1 };
  tk.fell = { t: FALL / 2, dx: c.x - tk.x, dy: c.y - tk.y, arms: true }; // his arms are already around him
  const d = Math.hypot(tk.fell.dx, tk.fell.dy) || 1;
  tk.fell.dx /= d;
  tk.fell.dy /= d;
}
export function coast(dt) {
  const k = G.coast;
  if (!k) return;
  k.t += dt;
  const left = Math.max(0, 1 - k.t / COAST);
  for (const { p, vx, vy } of k.men) {
    if (p.fell) p.fell.t += dt;
    if (p === G.roam?.p) continue;
    p.bx = p.x;
    p.by = p.y;
    if (p.down > 0 && !p.fell) p.down -= dt;
    if (p.lunge > 0) {
      p.lunge -= dt;
      if (p.lunge <= 0 && !p.fell) p.down = 0.8;
    }
    p.x = clamp(p.x + vx * left * dt, 0, W);
    p.y += vy * left * dt;
    p.anim += Math.hypot(vx, vy) * left * dt * 0.18;
  }
  if (left > 0) separate();
}

/* How he is lying, for the drawing: k from 0 on his feet to 1 flat out, and which way his head points. */
const RISE = 0.22; // s getting up
export function pose(p) {
  if (p.fell) return { k: Math.min(1, p.fell.t / FALL), dx: p.fell.dx, dy: p.fell.dy, arms: p.fell.arms };
  if (p.lunge > 0 && p.leapt)
    return { k: Math.min(1, (LUNGE_TIME - p.lunge) / 0.1), dx: p.ldx, dy: p.ldy, arms: true, air: true };
  if (p.down > 0) return { k: Math.min(1, p.down / RISE), dx: p.ldx || 0, dy: p.ldy || 0, arms: p.down > RISE };
  return null;
}

/* ARM TACKLES. `off` is how far from the runner's middle the tackler's way passes, as a share of his reach: 0 is chest to
   chest, 1 is fingertips. It scales the usual chance to break the tackle, STR against TKL. */
export const SQUARE = 0.3,
  ARMS = 1.9;
export const breakBy = off => SQUARE + (ARMS - SQUARE) * Math.min(1, off);
export const SOLID = 0.6; // a big hit has to land nearer the middle than this
