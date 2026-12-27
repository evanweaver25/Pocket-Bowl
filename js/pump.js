/* Pump fakes (a LAB switch). The quarterback fakes left, right or straight ahead: computer defenders on that side may bite, and
   run at the spot he faked to until they catch on. He cannot throw while the fake lasts, and each one makes the next less likely to be
   bought: much at once, wearing off over the next few plays (adapt.js). */
import { LAB } from './lab.js';
import { PPY, W, clamp } from './constants.js';
import { pop } from './popups.js';
import { G, ball, userDef, world } from './state.js';

export const PUMP_WAIT = 0.4; // s before he can throw again
const ASIDE = 105, // px toward that side of the quarterback that a fake points,
  SHORT = 14, // and yards upfield of him
  AHEAD = 19, // yards, for one straight ahead
  REACT = 170, // px from that spot within which a defender cares
  WRONG_SIDE = 25, // px: a man this little to the other side still cares
  MIDDLE = 70; // px either side of him that a fake straight ahead reaches

export const pumping = () => G.t < G.pumpT + PUMP_WAIT;
export function resetPumps() {
  G.pumps = 0;
  G.pumpT = -9;
  G.pumpDir = 0;
}
/* dir: -1 left, 1 right, 0 straight ahead. False when there is nothing to fake. */
export function pump(dir) {
  const q = world.qb;
  if (!LAB.pump || G.mode !== 'live' || G.play.kind !== 'pass' || ball.carrier !== q || ball.flying || q.crossed)
    return false;
  if (pumping()) return true;
  const half = 0.5 ** G.pumps++,
    wise = 0.3 ** G.sold[G.off], // how much of it they still believe
    spot = {
      x: clamp(q.x + dir * ASIDE, 14, W - 14),
      y: Math.max(4, q.y - (dir ? SHORT : AHEAD) * PPY)
    };
  G.pumpT = G.t;
  G.pumpDir = dir;
  G.sold[G.off]++;
  for (const d of world.defs) {
    // linemen and blitzers are busy, a man already fooled stays so, and yours does what you tell him
    if (d.role === 'DL' || d.blitz || d.fooled > 0 || (userDef() && d === world.ctrl)) continue;
    const side = d.x - q.x,
      thatWay = dir ? side * dir > -WRONG_SIDE : Math.abs(side) < MIDDLE;
    if (!thatWay || Math.hypot(d.x - spot.x, d.y - spot.y) > REACT) continue;
    if (Math.random() >= clamp((95 - d.awr) / 90, 0.08, 0.55) * wise * d.habit.pump) continue;
    d.fooled = clamp(1.3 - d.awr * 0.012, 0.3, 0.9) * half;
    d.mark = spot;
    pop(d, 'confused');
  }
  return true;
}
