/* Bodies: nobody runs through anybody. Once everyone has moved, any two men closer than their shoulders allow are pushed apart,
   and one who was running at the other is turned along his side, so that he goes around him instead of sticking. */
import { W, clamp } from './constants.js';
import { G, ball, world } from './state.js';

const GIRTH = 7, // px between two men shoulder to shoulder
  SQUEEZE = 5.5, // and between the ball carrier and his own man, whom he slips past sideways: he fits between two linemen
  SLIDE = 0.7, // share of the way he was barred that he makes along the other's side
  PASSES = 2; // a push can shove a man into the next one

const everyone = () => [...world.offAll, ...world.oline, ...world.defs];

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

export function separate() {
  const men = everyone(),
    c = ball.carrier;
  for (let pass = 0; pass < PASSES; pass++)
    for (let i = 0; i < men.length; i++)
      for (let j = i + 1; j < men.length; j++) {
        const a = men[i],
          b = men[j],
          dx = b.x - a.x,
          dy = b.y - a.y;
        if (Math.abs(dx) >= GIRTH || Math.abs(dy) >= GIRTH) continue; // most pairs are nowhere near each other
        if (a.down > 0 || b.down > 0 || a.fell || b.fell) continue; // over a man on the ground they step
        if ((a === c && b.lunge > 0) || (b === c && a.lunge > 0)) continue; // a tackle is meant to get there
        const mine = (a === c || b === c) && a.team === b.team,
          pals = a.role === 'OL' && b.role === 'OL',
          room = mine || pals ? SQUEEZE : GIRTH,
          l = Math.hypot(dx, dy);
        if (l >= room) continue;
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
      }
}
