/* Scramble drill: when a receiver has run his route and the quarterback still has the ball, he sits
   and waits for the ball while he is open, and moves away from a defender who comes near. This only picks a heading (r.scr); followRoute and routePos in players.js move him and lead him by it. */
import { PPY, W } from './constants.js';
import { G, world } from './state.js';

const SETTLE = 0.7, // s he holds the spot at the end of a route that stops (a hitch has to be a hitch for a moment)
  THINK = 0.3, // s between choices, so he commits to a direction
  CROWDED = 27, // px (3 yards) from the nearest defender in coverage at which he starts to move
  OPEN = 38, // px at which he has shaken him off and sits down again
  LOOK = 30, // px ahead he judges a direction by
  EDGE = 14; // px he stays inside the sidelines

/* The defenders who could be covering him; the rush is after the quarterback. */
const cover = () => world.defs.filter(d => d.role !== 'DL' && !d.blitz);

const gap = (x, y, list, skip) => {
  let m = 1e9;
  for (const p of list) if (p !== skip) m = Math.min(m, Math.hypot(p.x - x, p.y - y));
  return m;
};

function routeRun(r) {
  const { pts, show, cont } = r.route;
  if (!cont) return r.seg >= pts.length;
  return r.y <= 9 || (r.seg >= pts.length - 1 && r.y <= show[show.length - 1].y); // a route that keeps going is over at the tip of the arrow on the play card
}

/* How good a spot (x, y) would be for him to head to. */
function rate(r, x, y) {
  const q = world.qb;
  let s = Math.min(gap(x, y, cover()), 70);
  s -= Math.max(0, 30 - gap(x, y, world.recv, r)) * 0.7; // do not bring a teammate's defender along
  if (x < EDGE || x > W - EDGE || y < 9) s -= 40;
  if (y > Math.max(r.y, G.losY - PPY)) s -= 25; // do not drift back behind the line
  s -= Math.max(0, Math.hypot(x - q.x, y - q.y) - q.range * 0.85) * 0.5; // stay where the ball can reach him
  return s;
}

/* The heading that gets him furthest from trouble. */
function choose(r) {
  let best = r.scr,
    top = -1e9;
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8,
      x = Math.cos(a),
      y = Math.sin(a),
      s = rate(r, r.x + x * LOOK, r.y + y * LOOK) + 6 * (x * r.scr.x + y * r.scr.y); // a little extra for carrying on the same way
    if (s > top) {
      top = s;
      best = { x, y };
    }
  }
  return best;
}

export function updateScramble(r, dt) {
  if (!r.scr) {
    if (!r.route || !routeRun(r)) return;
    if (r.wait === undefined) r.wait = r.route.cont ? 0 : SETTLE;
    r.wait -= dt;
    if (r.wait > 0) return;
    r.scr = { x: 0, y: 0 };
    r.think = 0;
  }
  const moving = r.scr.x || r.scr.y;
  if (gap(r.x, r.y, cover()) > (moving ? OPEN : CROWDED)) {
    if (moving) r.scr = { x: 0, y: 0 }; // open: sit there
    r.think = 0;
    return;
  }
  r.think -= dt;
  if (r.think > 0) return;
  r.think = THINK;
  r.scr = choose(r);
}
