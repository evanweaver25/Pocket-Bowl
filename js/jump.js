/* THEY JUMP ROUTES (LAB). Throw the same kind of route again and again and the men covering it start to break for it before the
   receiver does: mostly on the man who keeps getting the ball, a little on everybody. It is a guess: if he runs anything else he
   is past his defender. Only passes make them forget, so runs in between do not hide it. Deep routes and throws to the flat are left out: throwing those
   all day gains too little as it is, and THEY ADAPT answers it. */
import { CX, PPY } from './constants.js';
import { LAB } from './lab.js';
import { G, world } from './state.js';

const THROWN = 0.5, // what a throw counts, and a catch on top of it
  CAUGHT = 0.5,
  FADE = 0.88, // how much of it is left a pass play later,
  BURNED = 0.45, // and of a receiver's other routes after he catches this one
  MOST = 3, // how high it can count
  OTHERS = 0.5, // what the same route by somebody else counts against a receiver
  WATCHED = 1.7, // from here on they are watching for it
  GUESS = { from: 1, per: 0.7, most: 0.9 }, // the chance to jump it on a play
  START = 0.35, // s after the snap, at the soonest
  EARLY = 2.5 * PPY, // how far short of the break the defender goes,
  AHEAD = 12, // px ahead of the receiver he tries to be after it,
  UNDER = 6, // px to the passer's side of it
  OFF_IT = 14, // px off the expected way before it shows,
  REALIZE = 0.15; // and s before he believes it

const NEVER = new Set(['GO', 'POST', 'CORNER', 'FLAT']),
  CALLED = { IN: 'IN ROUTE', OUT: 'OUT ROUTE', CROSS: 'CROSSER' };

export const resetJumps = () => (G.jumps = { home: {}, away: {} });

/* What kind of route it is, by its shape: straight up to the first turn (the break), and which way he goes from there.
   Returns the kind and the way, with `inn` px toward the middle of the field and `up` px past the line. */
export function kindOf(r) {
  if (!r?.route || r.stays || (r.scr && (r.scr.x || r.scr.y))) return null;
  const side = Math.sign(CX - r.sx) || 1,
    way = [{ x: r.sx, y: r.sy }, ...r.route.pts].map(p => ({ inn: (p.x - r.sx) * side, up: G.losY - p.y })),
    n = way.length,
    a = way[n - (r.route.cont && n > 3 ? 3 : 2)],
    b = way[n - (r.route.cont && n > 3 ? 2 : 1)],
    inn = b.inn - a.inn,
    up = b.up - a.up,
    flat = Math.abs(inn),
    stem = a.up;
  let kind;
  if (up < -5 && flat < 5) kind = 'HITCH';
  else if (flat < 0.2 * up) kind = up + Math.max(0, stem) > 8 * PPY ? 'GO' : 'HITCH';
  else if (stem < PPY && up < 5 * PPY) kind = 'FLAT';
  else if (up > 0.4 * flat) kind = inn < 0 ? 'CORNER' : stem < 5.5 * PPY && up < 1.6 * flat ? 'SLANT' : 'POST';
  else kind = inn < 0 ? 'OUT' : stem < 5.5 * PPY ? 'CROSS' : 'IN';
  return { kind, way };
}

const count = (m, name) => (m.by[name] || 0) + OTHERS * (m.n - (m.by[name] || 0));
function add(r, much) {
  const k = G.jumps && G.play.kind === 'pass' && kindOf(r);
  if (!k) return null;
  const mind = G.jumps[G.off],
    m = !NEVER.has(k.kind) && (mind[k.kind] ||= { n: 0, by: {}, ways: {}, told: {} }),
    more = Math.min(much, MOST - m.n);
  if (!m) return k.kind;
  m.n += more;
  m.by[r.name] = (m.by[r.name] || 0) + more;
  m.way = m.ways[r.name] = k.way;
  return k.kind;
}
export const sawThrow = r => add(r, THROWN);
export function sawCatch(r) {
  const kind = add(r, CAUGHT);
  if (!kind) return;
  for (const [other, m] of Object.entries(G.jumps[G.off]))
    if (other !== kind && m.by[r.name]) {
      const less = m.by[r.name] * (1 - BURNED);
      m.by[r.name] -= less;
      m.n -= less;
    }
}
export function fadeJumps() {
  if (!G.jumps || G.play.kind !== 'pass') return;
  for (const m of Object.values(G.jumps[G.off])) {
    m.n *= FADE;
    for (const name in m.by) m.by[name] *= FADE;
    if (m.n < 1) m.told = {};
  }
}
/* Once a down: what they expect. Returns the word about it when they have just begun to watch for something. */
export function readJumps() {
  G.expect = {};
  G.jumpDice = {};
  if (!LAB.jump || !G.jumps || (G.off === 'away' && !G.auto)) return null; // your own defense plays as you call it
  G.expect = G.jumps[G.off];
  let news = null;
  for (const [kind, m] of Object.entries(G.expect)) {
    const [name, most] = Object.entries(m.by).sort((a, b) => b[1] - a[1])[0] || ['', 0],
      his = most > 0.6 * m.n,
      who = his ? name : 'all';
    if ((his ? count(m, name) : m.n) < WATCHED || m.told[who]) continue;
    m.told[who] = true;
    const word = CALLED[kind] || kind;
    news = his ? name + "'S " + word : kind === 'HITCH' ? 'HITCHES' : word + 'S';
  }
  return news;
}

/* What the defense takes r to be about to run on this play, if it is going to act on it: rolled once for each receiver. */
function guess(r) {
  if (G.jumpDice[r.name] !== undefined) return G.jumpDice[r.name];
  let best = null,
    top = 0;
  for (const m of Object.values(G.expect))
    if (count(m, r.name) > top) {
      top = count(m, r.name);
      best = m.ways[r.name] || m.way;
    }
  return (G.jumpDice[r.name] =
    best && Math.random() < Math.min(GUESS.most, (top - GUESS.from) * GUESS.per) ? best : null);
}

const toLine = (p, a, b) => {
  const dx = b.x - a.x,
    dy = b.y - a.y,
    t = Math.min(1, Math.max(0, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(p.x - a.x - dx * t, p.y - a.y - dy * t);
};
/* Where the defender on r goes instead of staying with him, while he is jumping his route. */
export function jumpSpot(d, r) {
  if (!r || G.play.kind !== 'pass' || !G.expect || d.role === 'DL' || d.blitz || G.t < START) return null;
  const expected = guess(r);
  if (!expected) return null;
  if (d.jumps?.r !== r) d.jumps = { r, from: 0, off: 0 };
  const j = d.jumps;
  if (j.done) return null;
  const side = Math.sign(CX - r.sx) || 1,
    way = expected.map(p => ({ x: r.sx + p.inn * side, y: G.losY - p.up })),
    k = way.length > 2 ? way.length - (way[way.length - 1].y < way[way.length - 2].y - 300 ? 3 : 2) : 0,
    turn = way[Math.max(0, k)],
    end = way[Math.max(0, k) + 1];
  if (!j.from) {
    if (r.y > turn.y + EARLY) return null;
    j.from = G.t;
  }
  // has he gone some other way?
  let off = 1e9;
  for (let i = 1; i < way.length; i++) off = Math.min(off, toLine(r, way[i - 1], way[i]));
  if (off > OFF_IT) j.off ||= G.t;
  if (j.off && G.t - j.off > REALIZE) {
    j.done = true;
    return null;
  }
  const dx = end.x - turn.x,
    dy = end.y - turn.y,
    l = Math.hypot(dx, dy) || 1,
    s = Math.min(l, Math.max(AHEAD, r.speed * (G.t - j.from) - EARLY + AHEAD)),
    x = turn.x + (dx / l) * s,
    y = turn.y + (dy / l) * s;
  const qx = world.qb.x - x,
    qy = world.qb.y - y,
    q = Math.hypot(qx, qy) || 1;
  return { x: x + (qx / q) * UNDER, y: y + (qy / q) * UNDER };
}
