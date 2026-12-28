/* MOMENTUM (LAB): nobody changes how he is moving in an instant. Everyone still works out where he wants to be each frame; then
   carryOn holds him to what his legs can do from how he was running. The LAB sets how long a stop takes and how much is
   left of the defenders' delays, which stand in for some of this when it is off. */
import { W, WORLD_H, clamp } from './constants.js';
import { FEEL, LAB } from './lab.js';
import { G, ball, world } from './state.js';

const RUN = 48, // px/s: a usual full run, which takes FEEL.stop seconds to stop from. A faster man takes longer
  FASTEST = 90; // px/s anybody brings out of a dash or a juke

/* How much he can change his speed or heading, px/s each second. */
export const turning = (stop = FEEL.stop) => RUN / stop;
/* The most he can cover this frame and still stop `d` px on, or fall in with something there moving at `v`. */
export const inHand = (d, dt, v = 0) => (LAB.momentum ? (v + Math.sqrt(2 * turning() * d)) * dt : Infinity);
/* A defender's delay before he sees a cut, and before he reads a throw. */
const LEFT = { FULL: 1, HALF: 0.5, NONE: 0, SHARP: 0 };
export const delayed = s => (LAB.momentum ? s * LEFT[FEEL.delays] : s);
export const readsThrow = s => (LAB.momentum && FEEL.delays === 'SHARP' ? s / 2 : s);

/* Moved by something other than his legs, or by rules of its own: a block, a dash, a juke, a fall, or going up for a pass (catching.js). */
const otherwise = p =>
  p.eng ||
  p.block ||
  p.lunge > 0 ||
  p.down > 0 ||
  p.mv ||
  p.evade > 0 ||
  (p.hunt && ball.flying && G.play.kind === 'pass' && p.hunt.t <= 0 && p.go);

function carry(p, dt) {
  const vx = (p.x - p.bx) / dt, // how he means to move
    vy = (p.y - p.by) / dt;
  p.run ||= { x: 0, y: 0 };
  const v = p.run,
    free = otherwise(p),
    ax = vx - v.x,
    ay = vy - v.y,
    share = free ? 1 : Math.min(1, (turning() * dt) / (Math.hypot(ax, ay) || 1));
  v.x += ax * share;
  v.y += ay * share;
  const over = Math.hypot(v.x, v.y) / FASTEST;
  if (over > 1) {
    v.x /= over;
    v.y /= over;
  }
  if (free) return;
  p.x = clamp(p.bx + v.x * dt, 0, W);
  p.y = clamp(p.by + v.y * dt, 2, WORLD_H);
  p.vx = v.x;
  p.vy = v.y;
}

/* Once a frame, after everyone has moved and before they bump into each other. */
export function carryOn(dt) {
  if (!LAB.momentum) return;
  for (const team of [world.offAll, world.oline, world.defs]) for (const p of team) carry(p, dt);
  if (!ball.carrier) return;
  ball.x = ball.carrier.x;
  ball.y = ball.carrier.y;
}
