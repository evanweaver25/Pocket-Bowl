/* Bodies: nobody runs through anybody. Once everyone has moved, any two men closer than their shoulders allow are pushed apart,
   and one who was running at the other is turned along his side, so that he goes around him instead of sticking. */
import { W, clamp } from './constants.js';
import { LAB } from './lab.js';
import { G, ball, world } from './state.js';

const GIRTH = 7, // px between two men shoulder to shoulder
  SQUEEZE = 5.5, // and between the ball carrier and his own man, whom he slips past sideways: he fits between two linemen
  SLIDE = 0.7, // share of the way he was barred that he makes along the other's side
  MEN = 40, // more than are ever on the field
  PASSES = 2; // a push can shove a man into the next one

/* The same list every time: it is asked for twice a frame. */
const men = [];
function everyone() {
  men.length = 0;
  for (const p of world.offAll) men.push(p);
  for (const p of world.oline) men.push(p);
  for (const p of world.defs) men.push(p);
  return men;
}

/* Where everybody starts this frame, to tell which way each was going. */
export function markBodies() {
  for (const p of everyone()) {
    p.bx = p.x;
    p.by = p.y;
  }
}

/* How hard he is to move: set in a block the hardest, stumbling the easiest. */
function heft(p) {
  if (p.stun > 0) return 0.15;
  if (p.eng || p.block) return 3;
  if (p === world.qb && ball.carrier !== p) return 0.15; // he has given it away and steps aside
  return p.role === 'OL' || p.role === 'DL' ? 1.5 : 1;
}

/* He was running at a man in the direction (nx, ny): part of what he lost goes to the side he was already nearer. */
function slide(p, nx, ny) {
  if (p.eng || p.block || p.stun > 0) return;
  const mx = p.x - p.bx,
    my = p.y - p.by,
    into = mx * nx + my * ny;
  if (into <= 0) return;
  let along = my * nx - mx * ny; // > 0: he is bearing to the left of him, seen along (nx, ny)
  if (Math.abs(along) < 1e-3) along = p.x < W / 2 ? ny : -ny; // dead on: the middle of the field has more room
  const s = Math.sign(along) * into * SLIDE;
  p.x += -ny * s;
  p.y += nx * s;
}

/* Where they all stand, as bare numbers: every pair is looked at twice a frame, and nearly all of them are nowhere near each other. */
const xs = new Float64Array(MEN),
  ys = new Float64Array(MEN);
function note(i) {
  xs[i] = men[i].x;
  ys[i] = men[i].y;
}

/* RUN PAST: on a pass, a receiver and a defender both running straight up or down the field the same way. */
function racing(a, b) {
  if (!LAB.past || G.play.kind !== 'pass' || a.team === b.team || a === ball.carrier || b === ball.carrier)
    return false;
  if (a.eng || a.block || b.eng || b.block || a.stun > 0 || b.stun > 0) return false;
  const u = a.y - a.by,
    v = b.y - b.by;
  return u * v > 0 && Math.abs(u) > Math.abs(a.x - a.bx) && Math.abs(v) > Math.abs(b.x - b.bx);
}
/* They slip past each other sideways: the one behind neither shoves the other along nor is held up by him. */
function slip(a, b, dx, dy, room) {
  const way = Math.sign(dx) || (a.x < W / 2 ? 1 : -1),
    gap = (Math.sqrt(room * room - dy * dy) - Math.abs(dx)) / 2;
  a.rub = { who: b, t: G.t };
  b.rub = { who: a, t: G.t };
  a.x = clamp(a.x - way * gap, 0, W);
  b.x = clamp(b.x + way * gap, 0, W);
}

export function separate() {
  everyone();
  const c = ball.carrier,
    n = men.length;
  for (let i = 0; i < n; i++) note(i);
  let touching = true;
  for (let pass = 0; pass < PASSES && touching; pass++) {
    touching = false;
    for (let i = 0; i < n; i++)
      for (let j = i + 1; j < n; j++) {
        const dx = xs[j] - xs[i],
          dy = ys[j] - ys[i];
        if (Math.abs(dx) >= GIRTH || Math.abs(dy) >= GIRTH) continue;
        const a = men[i],
          b = men[j];
        if (a.down > 0 || b.down > 0 || a.fell || b.fell) continue; // over a man on the ground they step
        if ((a === c && b.lunge > 0) || (b === c && a.lunge > 0)) continue; // a tackle is meant to get there
        const mine = (a === c || b === c) && a.team === b.team,
          pals = a.role === 'OL' && b.role === 'OL',
          room = mine || pals ? SQUEEZE : GIRTH,
          l = Math.hypot(dx, dy);
        if (l >= room) continue;
        if (racing(a, b)) {
          slip(a, b, dx, dy, room);
          a.bumped = b.bumped = G.t;
          note(i);
          note(j);
          touching = true;
          continue;
        }
        const nx = l > 0.01 ? dx / l : 1,
          ny = l > 0.01 ? dy / l : 0,
          together = a.eng === b || b.eng === a;
        if (!pass && !together) {
          slide(a, nx, ny);
          slide(b, -nx, -ny);
        }
        // the lighter man gives the most ground; a blocker makes way for the man he is blocking for
        const ha = heft(a) * (mine && a === c ? 3 : 1),
          hb = heft(b) * (mine && b === c ? 3 : 1),
          gap = room - l,
          ka = (gap * hb) / (ha + hb),
          kb = gap - ka;
        a.x = clamp(a.x - nx * ka, 0, W);
        a.y -= ny * ka;
        b.x = clamp(b.x + nx * kb, 0, W);
        b.y += ny * kb;
        a.bumped = b.bumped = G.t;
        note(i);
        note(j);
        touching = true;
      }
  }
}
