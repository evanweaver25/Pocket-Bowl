/* THEY JUMP ROUTES (LAB). Complete hitch after hitch to one man and whoever covers him starts to break for the spot before he
   gets there. It is a guess: send that man anywhere else and he is past his defender. The defense keeps this in mind by the
   receiver, and only passes make it forget, so runs in between do not hide it. */
import { PPY } from './constants.js';
import { LAB } from './lab.js';
import { G, world } from './state.js';

const FADE = 0.88, // how much of it is left a pass play later,
  BURNED = 0.45, // and after he catches anything else
  MOST = 3, // hitches it can count up to
  WATCHED = 1.7, // from here on they are watching for it
  GUESS = { from: 1, per: 0.7, most: 0.9 }, // the chance to jump it on a play
  EARLY = 2.5 * PPY, // how far short of the top of his route the defender goes,
  HELD = 0.55, // s he is taken in for when it is not a hitch,
  PAST = 0.5 * PPY, // once the man is this far beyond the top of it
  UNDER = { x: 4, y: 5 }; // px to the passer's side of the spot

export const resetJumps = () => (G.jumps = { home: {}, away: {} });

/* A route that stops and comes back toward the passer: { top, end } of it, or nothing. */
function hitch(r) {
  const p = r.route && !r.route.cont && !(r.scr && (r.scr.x || r.scr.y)) && r.route.pts,
    end = p && p[p.length - 1],
    top = p && p[p.length - 2];
  return top && end.y > top.y + 5 && Math.abs(end.x - top.x) < 3 ? { top: G.losY - top.y, end: G.losY - end.y } : null;
}

export function sawCatch(r) {
  if (!G.jumps || G.play.kind !== 'pass') return;
  const mind = G.jumps[G.off],
    h = hitch(r),
    m = mind[r.name];
  if (h) mind[r.name] = { ...m, ...h, n: Math.min(MOST, (m?.n || 0) + 1) };
  else if (m) m.n *= BURNED;
}
export function fadeJumps() {
  if (!G.jumps || G.play.kind !== 'pass') return;
  for (const m of Object.values(G.jumps[G.off])) {
    m.n *= FADE;
    if (m.n < 1) m.told = false;
  }
}
/* Once a down: who is going to be jumped. Returns the receiver they have just begun to watch, for the word about it. */
export function readJumps() {
  G.jumped = {};
  if (!LAB.jump || !G.jumps || (G.off === 'away' && !G.auto)) return null; // your own defense plays as you call it
  let news = null;
  for (const [name, m] of Object.entries(G.jumps[G.off])) {
    if (Math.random() < Math.min(GUESS.most, (m.n - GUESS.from) * GUESS.per)) G.jumped[name] = m;
    if (m.n >= WATCHED && !m.told) {
      m.told = true;
      news = name;
    }
  }
  return news;
}

/* Where the defender on r goes instead of staying with him, while he is jumping his route. */
export function jumpSpot(d, r) {
  const m = r && G.jumped?.[r.name];
  if (!m || G.play.kind !== 'pass' || d.role === 'DL' || d.blitz) return null;
  if (d.went === undefined) {
    if (r.y > G.losY - m.top + EARLY) return null;
    d.went = G.t;
  }
  if (G.t - d.went > HELD && (r.y < G.losY - m.top - PAST || !hitch(r))) return null; // it was something else: he turns and chases
  return { x: r.x + Math.sign(world.qb.x - r.x) * UNDER.x, y: G.losY - m.end + UNDER.y };
}
