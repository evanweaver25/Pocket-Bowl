/* Defensive AI: rushers, man and zone coverage, deep safeties, and chasing the ball. */
import { DRIVE, HELP_PUSH, PUSH, runBlocking } from './blocking.js';
import { overall } from './overall.js';
import { CX, W, clamp } from './constants.js';
import { BITE, LAB } from './lab.js';
import { G, ball, userDef, world } from './state.js';
import {
  DASH_SPEED,
  HIT_COST,
  startDash,
  startJump,
  defPace,
  fakeOdds,
  fakeHold,
  FAKE_SPREAD,
  runRead
} from './players.js';
import { popFooled } from './popups.js';
import { tickDefActions } from './userdef.js';

/* A linebacker in man on the running back: he shadows him closely. */
const spy = d => d.role === 'LB' && d.cover && d.cover.pos === 'RB' && G.coverage === 'man';

/* The computer's defenders jump and dash too.
   Jump: late in a throw's flight, a defender near the landing spot jumps for it (aware defenders and ball hawks more often).
   Dash: a defender close to the ball carrier sometimes lunges (a hit: faster, bigger tackle radius, costs stamina, and he is down a moment if he misses). Anyone who gets close to the QB dashes at him for the sack, more eagerly than at a runner. */
const JUMP_RANGE = 22,
  DASH_RANGE = 13,
  CHECK = 0.2;
function aiActions(d, dt) {
  if (ball.flying) {
    if (
      !d.jdec &&
      d.ballT <= 0 &&
      (1 - ball.prog) * ball.dur <= 0.4 &&
      Math.hypot(ball.tx - d.x, ball.ty - d.y) < JUMP_RANGE
    ) {
      d.jdec = true;
      if (Math.random() < clamp(0.08 + d.awr * 0.0015, 0.08, 0.3) * d.habit.jump) {
        startJump(d);
      }
    }
    return;
  }
  const c = d.fooled > 0 ? d.mark : ball.carrier; // a fooled man dashes at the back (at a pump fake there is nobody to hit)
  if (!c || c === d || d.lunge > 0) return;
  d.dcd = (d.dcd || 0) - dt;
  if (d.dcd > 0) return;
  d.dcd = CHECK;
  if (
    d.stam < HIT_COST ||
    Math.hypot(c.x - d.x, c.y - d.y) > DASH_RANGE ||
    Math.random() > (c === world.qb && !G.committed ? d.habit.sack : d.habit.hit)
  )
    return; // anyone close to the QB goes for the sack
  startDash(d, c.x - d.x, c.y - d.y);
}

/* Play action: at the fake handoff every defender decides for himself who has the ball. One who thinks it is the back
   goes after the back, rushers and cover men alike, until he realizes. The player's own man rolls too: he still goes
   where he is steered, but while fooled the ball is drawn with the back (render.js). */
export function fakeHandoff(back) {
  const fame = overall(back);
  for (const d of world.defs) {
    if (Math.random() >= fakeOdds(d, fame) + (G.key === 'RUN' ? BITE : 0)) continue;
    d.fooled = fakeHold(d) + Math.random() * FAKE_SPREAD;
    d.mark = back;
    popFooled(d);
  }
}

/* The quarterback takes off, by design or on a scramble. Each defender goes after him once he has seen it (players.js);
   until then a cover man stays with his receiver and a rusher keeps on for the spot he left. */
export function takeOff() {
  if (G.committed) return;
  G.committed = true;
  G.leftAt = { x: world.qb.x, y: world.qb.y };
  for (const d of world.defs) d.readT = runRead(d);
}

/* The handoff. A man watching his receiver, or minding the deep part of the field, does not see at once who has the ball. */
const SLOW = {
  c1: { cover: 1.2 },
  robber: { cover: 0.7 },
  c4: { deep: 1 },
  c6: { deep: 0.7 }
}; // by the call, as shares of the usual read of a quarterback run; Cover 2 and 2 Man are soft enough against a run already
export function seeHandoff() {
  const slow = LAB.smart && SLOW[G.call];
  if (!slow || G.key === 'RUN') return;
  G.handed = true;
  for (const d of world.defs) {
    const share = d.role === 'DL' || d.blitz ? 0 : d.deep ? slow.deep : d.cover && !spy(d) ? slow.cover : 0;
    d.readT = (share || 0) * clamp(0.9 - d.awr * 0.0075, 0.15, 0.7);
  }
}

/* Where a cover man takes a receiver to be: where he would have got to, had he gone on the way he was heading cutLag seconds ago.
   Down a straight line that is exactly right; when the receiver cuts, the defender overruns it until he has read the cut. */
const MEMORY = 0.6; // s of each receiver's path kept, a little more than the slowest read
function track() {
  for (const r of world.recv) {
    if (!r.trail) r.trail = [];
    r.trail.push({ t: G.t, x: r.x, y: r.y });
    while (r.trail[0].t < G.t - MEMORY) r.trail.shift();
  }
}
function seen(d, r) {
  const path = r.trail,
    then = G.t - d.cutLag;
  let i = path.length - 1;
  while (i > 0 && path[i].t > then) i--;
  if (i < 1) return r; // too early in the play to have been fooled
  const a = path[i - 1],
    b = path[i],
    k = (G.t - b.t) / Math.max(b.t - a.t, 1e-4);
  return { x: clamp(b.x + (b.x - a.x) * k, 0, W), y: b.y + (b.y - a.y) * k };
}

const ROB = 200,
  ROB_REACH = 30; // px further out that he will go and meet one
const crossing = r => Math.abs(r.vx || 0) > r.speed * 0.6 && (r.x - CX) * r.vx < 15 * r.speed;

export function updateDefense(dt) {
  if (ball.carrier === world.qb || ball.flying) track();
  tickDefActions(dt);
  // man or zone coverage until the ball is thrown or the QB takes off, then everybody runs at the ball
  const chase = ball.carrier || (ball.flying || ball.loose ? ball : null);
  const qbHasIt = ball.carrier === world.qb && !ball.flying && G.play.kind !== 'ret',
    runLook = G.play.kind === 'run' && G.play.qbRun !== 'draw'; // a draw looks like a pass until he goes
  const ud = userDef();
  for (const d of world.defs) {
    if (d.fooled > 0) {
      d.fooled -= dt;
      // he also finds out when he reads a throw, sees it caught, or sees the quarterback cross the line
      const hidden = ball.carrier === world.qb ? !world.qb.crossed : ball.flying && d.ballT > 0;
      if (!hidden) d.fooled = 0;
    }
    if (ud && d === world.ctrl) {
      // the player moves this one
      d.delay -= dt;
      if (d.stun > 0) d.stun -= dt;
      continue;
    }
    d.px = d.x;
    d.py = d.y;
    d.delay -= dt;
    if (d.stun > 0) d.stun -= dt;
    if (ball.flying && d.ballT > 0) d.ballT -= dt;
    if ((G.committed || G.handed) && d.readT > 0) d.readT -= dt;
    const cp = (qbHasIt && !(G.committed && d.readT <= 0)) || (G.handed && d.readT > 0) || (ball.flying && d.ballT > 0); // until he reads the ball or the run he keeps his assignment
    if (d.delay > 0) continue;
    if (d.lunge > 0) {
      // mid-dash
      d.x = clamp(d.x + d.ldx * d.speed * DASH_SPEED * dt, 0, W);
      d.y += d.ldy * d.speed * DASH_SPEED * dt;
      continue;
    }
    const unseen = G.committed && qbHasIt && d.readT > 0; // he has not noticed the quarterback run
    if (!d.block && !unseen && !(d.act > 0) && !(d.stun > 0)) aiActions(d, dt);
    let tx, ty;
    if (d.fooled > 0) {
      tx = d.mark.x;
      ty = d.mark.y;
    } else if (cp && d.lane && !d.block && !G.committed && (d.y < d.lane.y - 1 || (d.lane.seal && runLook))) {
      // a goal line rusher gets through his own gap first; the ends of an EDGE CRASH stay outside until they see who has it
      tx = d.lane.x;
      ty = d.lane.y;
    } else if (cp && (d.role === 'DL' || d.blitz)) {
      const at = G.committed && qbHasIt ? G.leftAt : world.qb;
      tx = at.x;
      ty = at.y;
    } else if (cp && d.deep && !(runLook && d.role === 'CB')) {
      // he stays on top of the deepest man in his part of the field
      const z = d.deep;
      let far = null;
      for (const r of world.recv) if (r.x >= z.lo && r.x < z.hi && (!far || r.y < far.y)) far = r;
      const at = far && seen(d, far);
      tx = at ? z.x * 0.4 + at.x * 0.6 : z.x;
      ty = at ? Math.min(z.y, at.y - 14) : z.y;
    } else if (cp && runLook && G.key === 'RUN' && d.role !== 'CB' && !G.handed) {
      // he has been waiting for this one: he is on his way before the back has the ball
      const back = world.recv.find(r => r.handoff) || world.qb;
      tx = back.x;
      ty = Math.min(back.y, G.losY - 6);
    } else if (cp && runLook) {
      // on a run look, backers hold until the handoff
      tx = d.homeX;
      ty = d.homeY;
    } else if (cp && d.zone) {
      // zone: pick up whoever enters the zone, otherwise hold the spot
      const z = d.zone,
        good = clamp((d.cov - 55) / 35, 0, 1), // the better he covers, the more he comes down to a man crossing in front of his zone, and the closer he stays
        drop = y => (y > z.y ? 1 - 0.75 * good : 1);
      let m = null,
        md = 1e9;
      for (const r of world.recv)
        if (!r.stays && Math.hypot(r.x - z.x, (r.y - z.y) * drop(r.y)) < z.r + (d.rob && crossing(r) ? ROB_REACH : 0)) {
          // the robber wants whoever is cutting across the middle, before the nearest man
          const dd = Math.hypot(r.x - d.x, r.y - d.y) - (d.rob && crossing(r) ? ROB : 0);
          if (dd < md) {
            md = dd;
            m = r;
          }
        }
      if (m) {
        const at = seen(d, m);
        tx = at.x;
        ty = at.y - d.cushion * (1 - good); // the better he covers, the tighter he closes on a man in his zone
      } else {
        tx = z.x * 0.85 + world.qb.x * 0.15;
        ty = z.y;
      }
    } else if (cp) {
      // the man on the back stays tight on him, not a cushion upfield
      const at = seen(d, d.cover);
      tx = at.x;
      ty = at.y - (spy(d) ? 2 : d.cushion);
    } else if (ball.flying) {
      // break for the landing spot
      tx = ball.tx;
      ty = ball.ty;
    } else if (chase) {
      tx = chase.x;
      ty = chase.y;
      if (G.play.kind === 'ret' && ball.carrier) {
        // coverage men take a pursuit angle instead of chasing from behind
        const t = Math.min(1.3, Math.hypot(tx - d.x, ty - d.y) / d.speed);
        tx += (chase.vx || 0) * t * 0.9;
        ty += (chase.vy || 0) * t * 0.9;
      }
    } else continue;
    const dx = tx - d.x,
      dy = ty - d.y,
      l = Math.hypot(dx, dy);
    if (l > 0.01) {
      if (d.block) {
        // locked up with a lineman: stalled on a pass, driven back on a run
        const s = runBlocking()
          ? -DRIVE * d.leverage * dt
          : Math.min(
              l,
              d.speed * defPace(d) * clamp((PUSH * d.pushMul) / d.leverage, 0.05, 0.9) * (d.helper ? HELP_PUSH : 1) * dt
            );
        d.x += (dx / l) * s;
        d.y += (dy / l) * s;
      } else {
        const s = Math.min(l, d.speed * defPace(d) * (d.stun > 0 ? 0.35 : 1) * dt);
        d.x += (dx / l) * s;
        d.y += (dy / l) * s;
      }
    }
  }
  for (let i = 0; i < world.defs.length; i++)
    for (let j = i + 1; j < world.defs.length; j++) {
      const a = world.defs[i],
        b = world.defs[j],
        dx = b.x - a.x,
        dy = b.y - a.y;
      if (Math.abs(dx) >= 6 || Math.abs(dy) >= 6) continue; // most pairs are nowhere near each other
      const l = Math.hypot(dx, dy);
      if (l < 6 && l > 0.01) {
        const k = (6 - l) / 2 / l;
        a.x -= dx * k;
        a.y -= dy * k;
        b.x += dx * k;
        b.y += dy * k;
      }
    }
  for (const d of world.defs) {
    d.anim += Math.hypot(d.x - d.px, d.y - d.py) * 0.18;
    // A defender faces the offense. Backing away from the line (up in the simulation) for half a second turns him around to run; heading toward it turns him back.
    const mv = (d.y - d.py) / Math.max(dt, 1e-4); // px/s along the field, negative = away from the line
    if (mv < -6) d.away = (d.away || 0) + dt;
    else d.away = Math.max(0, (d.away || 0) - dt * 2);
    if (d.away >= 0.5) d.turned = true;
    else if (d.away <= 0) d.turned = false;
  }
}
