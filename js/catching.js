/* Whether a ball that reaches a receiver is caught, and what it does to his stride. */
import { LAB } from './lab.js';
import { G } from './state.js';
import { RAIN } from './weather.js';

/* OPEN MEN CATCH IT. Whether a ball that reaches a receiver is caught depends on how much room he has, with no line anywhere
   that a defender is either inside or outside of. `traffic` is 0 with nobody within ROOM of him and 1 with a man right on him;
   each further defender adds HELP of his own share. `clear` is how much of a way to the ball a defender has (passing.js). */
const ROOM = 30, // px, a little over three yards
  HELP = 0.5;
export function traffic(r, defs, clear = () => 1) {
  const each = defs
    .map(
      d => Math.max(0, 1 - Math.hypot(d.x - r.x, d.y - r.y) / ROOM) ** 1.25 * (0.65 + (d.bsk || 0) * 0.005) * clear(d)
    )
    .sort((a, b) => b - a);
  return Math.min(1.2, (each[0] || 0) + HELP * ((each[1] || 0) + (each[2] || 0)));
}
/* How far from him he can still get to it, px: hardly his hands, mostly whether anybody is in his way. */
export const reachFor = (r, busy) => 11.5 + r.cth * 0.02 + 4.5 * Math.max(0, 1 - busy * 1.6);
/* `off` is how far from him it came down, px. Good hands help a little in the open and a lot in traffic. */
export function catchChance(r, busy, off) {
  const clean = 0.89 + r.cth * 0.001 - (G.sky === 'rain' ? RAIN.drop : 0),
    fight = busy * (0.96 - r.cth * 0.0066),
    stretch = Math.min(1, Math.max(0, (off - 9) / 8)) * (0.32 - r.cth * 0.0022);
  return Math.min(0.99, Math.max(0.05, clean - fight - stretch));
}
export const TOUGH = 0.55; // a catch with less of a chance than this is worth a word

/* HIT HIM IN STRIDE. A receiver on the run has an EASY window around where his route takes him: a step ahead is fine, behind is not.
   What the ball makes him do beyond it costs him that share of his speed at the catch, and he gets it back over GATHER seconds.
   (dx, dy) is from where he would have been to where the ball comes down, px, and (hx, hy) his heading, 0 for a man standing still. */
export const MOST = 0.65; // the most of his speed it can cost him
const EASY = { behind: 2, ahead: 9, wide: 4, still: 6 },
  FULL = 22; // px beyond it that would stop him
export const GATHER = 0.8;
export function broken(dx, dy, hx, hy) {
  let extra;
  if (!hx && !hy) extra = Math.max(0, Math.hypot(dx, dy) - EASY.still);
  else {
    const along = dx * hx + dy * hy,
      wide = Math.abs(dx * hy - dy * hx);
    extra =
      1.3 * Math.max(0, -along - EASY.behind) + 0.5 * Math.max(0, along - EASY.ahead) + Math.max(0, wide - EASY.wide);
  }
  return Math.min(MOST, extra / FULL);
}

/* And how much less likely he is to hold on to it, with his body going one way and the ball the other. Good hands help. */
export const twisted = r => (LAB.stride ? (r.brokenBy || 0) * (0.75 - r.cth * 0.004) : 0);
