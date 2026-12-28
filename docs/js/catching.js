/* Whether a ball that reaches a receiver is caught, and what it does to his stride. */
import { W, WORLD_H, clamp } from './constants.js';
import { FEEL, LAB } from './lab.js';
import { routePos } from './players.js';
import { turning } from './momentum.js';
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

/* HIT HIM IN STRIDE. A receiver going after the ball carries his momentum: it takes him a moment to stop or turn round. He times
   his run to meet the ball, unless a defender could be there first: then he sprints for the spot and brakes. */
export const carries = () => LAB.stride || LAB.momentum; // MOMENTUM is for everybody, a receiver and his catch included
const TURN = 160, // px/s each second that he can change how he is moving: about 0.3 s to stop from a full run
  /* With MOMENTUM on, by the LAB's CATCH: turning to find a ball takes longer than a cut he has planned (never less than his
     stop), and with SET his body takes SETTLES seconds more to square up to it. EASY is as quick as any cut. */
  FIND = { EASY: 0, AIM: 0.3, SET: 0.2 },
  SETTLES = 0.25,
  FITS = 4, // px: a throw this near where his route takes him, he just runs his route
  RACE = 9; // px a defender may be short of the spot and still be in the race for it
const finding = () => (LAB.momentum ? turning(Math.max(FEEL.stop, FIND[FEEL.catch])) : TURN);
export function runsHisRoute(r, ball) {
  if (!LAB.momentum || FEEL.catch === 'EASY' || r.go) return false;
  const at = routePos(r, Math.max(0, ball.dur - ball.t));
  return Math.hypot(at.x - ball.tx, at.y - ball.ty) < FITS;
}
export function chase(r, ball, defs, dt) {
  const turn = finding(),
    dx = ball.tx - r.x,
    dy = ball.ty - r.y,
    d = Math.hypot(dx, dy),
    left = Math.max(dt, ball.dur - ball.t),
    raced = defs.some(q => Math.hypot(q.x - ball.tx, q.y - ball.ty) < r.speed * left + RACE),
    pace = Math.min(r.speed, raced ? Math.max(Math.sqrt(2 * turn * d), d / left) : d / left),
    k = d > 0.5 ? pace / d : 0;
  if (!r.go) {
    r.go = { x: r.vx, y: r.vy }; // he starts from how he was running
    r.squared = { x: r.vx, y: r.vy };
  }
  const ax = dx * k - r.go.x,
    ay = dy * k - r.go.y,
    share = Math.min(1, (turn * dt) / (Math.hypot(ax, ay) || 1));
  r.go.x += ax * share;
  r.go.y += ay * share;
  const turned = 1 - Math.exp(-dt / SETTLES);
  r.squared.x += (r.go.x - r.squared.x) * turned;
  r.squared.y += (r.go.y - r.squared.y) * turned;
  r.x = clamp(r.x + r.go.x * dt, 0, W);
  r.y = clamp(r.y + r.go.y * dt, 2, WORLD_H);
}

/* How the ball finds him, from where he is and how he is moving as it gets there. A ball just ahead of a man on the run is fine,
   behind him is not; `brokenBy` is how far off balance it has him, and `lost` the share of his speed he starts his run without,
   which he gets back over GATHER seconds. */
export const MOST = 0.65; // the most of his speed he can be without
const EASY = { behind: 2, ahead: 9, wide: 4, still: 6 },
  FULL = 22; // px beyond it that would stop him
export const GATHER = 0.8;
/* (dx, dy) is from him to the ball, px, and (hx, hy) his heading, 0 for a man standing still. */
function broken(dx, dy, hx, hy) {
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

const STANDING = 10; // px/s: slower than this he is not going anywhere
export function meet(r, ball) {
  const v = Math.hypot(r.vx, r.vy);
  r.moving = v > STANDING;
  const off = broken(ball.tx - r.x, ball.ty - r.y, r.moving ? r.vx / v : 0, r.moving ? r.vy / v : 0);
  // SET: and how far his body still is from the way he is moving
  const twist = LAB.momentum && FEEL.catch === 'SET' && r.go;
  r.brokenBy = twist ? Math.min(MOST, off + Math.hypot(r.squared.x - r.vx, r.squared.y - r.vy) / r.speed) : off;
  r.slowed = clamp(1 - v / r.speed, r.brokenBy, MOST);
  r.lost = LAB.momentum ? off : r.slowed; // with MOMENTUM on, his legs take it from the speed he has
}

/* And how much less likely he is to hold on to it, with his body going one way and the ball the other. Good hands help. */
export const twisted = r => (carries() ? r.brokenBy * (0.75 - r.cth * 0.004) : 0);
