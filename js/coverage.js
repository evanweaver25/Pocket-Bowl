/* Lockdown coverage. On every pass play each receiver is one coverage snap for one defender: his man, or in zone whoever
   is nearest where the ball would go. If the quarterback mostly sees the receiver as covered and never throws to him, the
   defender locked him down. Counted as `cvr` (snaps) and `lck` (locked); only the awards and the stats read it. */
import { PPY, W, airTime, gauss } from './constants.js';
import { CROWD, routePos } from './players.js';
import { stat } from './stats.js';
import { G, ball, userOff, world } from './state.js';

export const BACK_LINE = 8; // px: no throw is meant to land closer than this to the back of the end zone
export const COVERED = 14; // px (about a yard and a half): closer than this and the receiver looks covered
const CROWD_FEAR = 14, // how much less open a man looks for each extra defender near him, px
  MISREAD = 0.2, // how far off the judgement of a receiver can be, px for each point of AWR short of 100
  LOOK_FROM = 0.8, // s after the snap your quarterback's looks start to count
  LOOK_EVERY = 0.12; // s

/* How open a receiver looks for a ball arriving at p in `dur` seconds, px. `skip` leaves out a defender the passer has lost. */
export function openness(p, dur, skip) {
  let sep = 1e9,
    crowd = 0;
  for (const d of world.defs) {
    if (skip && skip(d)) continue;
    const away = Math.hypot(d.x - p.x, d.y - p.y),
      run = d.speed * dur; // how far he can go while the ball is in the air
    sep = Math.min(sep, away - run * 0.35);
    if (away - run * 0.6 < CROWD) crowd++; // he can be in the crowd by the time it comes down
  }
  return sep - Math.max(0, crowd - 1) * CROWD_FEAR;
}
/* The passer's misread of a receiver: rolled once per receiver per play, not afresh at every look. */
export const misread = (q, r) => (r.aiN === undefined ? (r.aiN = gauss() * (100 - q.awr) * MISREAD) : r.aiN);

/* One look at one receiver. */
export function look(r, p, dur, sep, skip) {
  let man = G.coverage === 'man' ? world.defs.find(d => d.cover === r && !d.blitz) : null,
    near = 1e9;
  if (!man)
    for (const d of world.defs) {
      if (d.role === 'DL' || (skip && skip(d))) continue;
      const a = Math.hypot(d.x - p.x, d.y - p.y) - d.speed * dur * 0.35;
      if (a < near) {
        near = a;
        man = d;
      }
    }
  if (!man) return;
  const c = r.covered || (r.covered = { looks: 0, tight: 0, by: new Map() });
  c.looks++;
  if (sep < COVERED) c.tight++;
  c.by.set(man, (c.by.get(man) || 0) + 1);
}

/* Your quarterback is looked through the same way the computer's is, without anything showing. */
let next = 0;
export function watchCoverage(dt) {
  const q = world.qb;
  if (!userOff() || G.play.kind !== 'pass' || ball.flying || ball.carrier !== q || q.crossed || G.t < LOOK_FROM) return;
  next -= dt;
  if (next > 0) return;
  next = LOOK_EVERY;
  for (const r of world.recv) {
    let p = { x: r.x, y: r.y };
    for (let i = 0; i < 3; i++) p = routePos(r, airTime(Math.hypot(p.x - q.x, p.y - q.y)));
    const d = Math.hypot(p.x - q.x, p.y - q.y);
    if (d > q.range * 0.97 || d < 22 || p.x < 6 || p.x > W - 6 || p.y < BACK_LINE) continue;
    const dur = airTime(d);
    look(r, p, dur, openness(p, dur) + misread(q, r));
  }
}

/* A throw landing this near a receiver was meant for him. */
export const MEANT = 4.5 * PPY;

/* The play is over: hand each receiver's snap to the defender who was on him for most of it. */
export function settleCoverage() {
  for (const r of world.recv || []) {
    const c = r.covered;
    if (!c) continue;
    r.covered = null;
    const [man] = [...c.by].sort((a, b) => b[1] - a[1])[0],
      s = stat(man);
    s.cvr++;
    if (!r.targeted && c.tight * 2 > c.looks) s.lck++;
    r.targeted = false;
  }
}
