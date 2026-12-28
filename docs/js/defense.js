/* Defensive AI: rushers, man and zone coverage, deep safeties, and chasing the ball. */
import { jumpSpot } from './jump.js';
import { DRIVE, HELP_PUSH, PUSH, runBlocking } from './blocking.js';
import { overall } from './overall.js';
import { CX, W, clamp } from './constants.js';
import { BITE, WARY } from './adapt.js';
import { G, ball, userDef, world } from './state.js';
import { startJump, defPace, fakeOdds, fakeHold, FAKE_SPREAD, runRead } from './players.js';
import { delayed, inHand } from './momentum.js';
import { popFooled } from './popups.js';
import { cutOff, spySpot, spying } from './spy.js';
import { flyAtHim, spotted, tryTackle, watchRunner } from './tackle.js';
import { tickDefActions } from './userdef.js';

/* A linebacker in man on the running back: he shadows him closely. */
const spy = d => d.role === 'LB' && d.cover && d.cover.pos === 'RB' && G.coverage === 'man';

/* The computer's defenders jump and tackle.
   Jump: late in a throw's flight, a defender near the landing spot jumps for it (aware defenders and ball hawks more often).
   Tackle: he lunges at the runner (tackle.js), an eager one from further off. */
const JUMP_RANGE = 22;
function aiActions(d) {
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
  tryTackle(d, c, d.habit.hit);
}

/* Play action: at the fake handoff every defender decides for himself who has the ball. One who thinks it is the back
   goes after the back, rushers and cover men alike, until he realizes. The player's own man rolls too: he still goes
   where he is steered, but while fooled the ball is drawn with the back (render.js). */
export function fakeHandoff(back) {
  const fame = overall(back);
  for (const d of world.defs) {
    if (
      Math.random() >=
      fakeOdds(d, fame) * d.habit.bite * (G.key === 'FAKE' ? WARY : 1) + (G.key === 'RUN' ? BITE : 0)
    )
      continue;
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
  for (const d of world.defs) d.readT = d === world.spy ? 0 : runRead(d) * d.habit.sees;
}

/* The handoff. A man watching his receiver, or minding the deep part of the field, does not see at once who has the ball. */
const SLOW = {
  c1: { cover: 1.2 },
  robber: { cover: 0.7 },
  c4: { deep: 1 },
  c6: { deep: 0.7 }
}; // by the call, as shares of the usual read of a quarterback run; Cover 2 and 2 Man are soft enough against a run already
const EXPECT_FAKE = { all: 1.6 }; // after a lot of play action nobody believes a handoff at first
export function seeHandoff() {
  const slow = G.key === 'FAKE' ? EXPECT_FAKE : SLOW[G.call];
  if (!slow || G.key === 'RUN') return;
  G.handed = true;
  for (const d of world.defs) {
    const share =
      d.role === 'DL' || d.blitz ? 0 : (d.deep ? slow.deep : d.cover && !spy(d) ? slow.cover : 0) || slow.all;
    d.readT = (share || 0) * clamp(0.9 - d.awr * 0.0075, 0.15, 0.7) * d.habit.sees;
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
    then = G.t - delayed(d.cutLag);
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

/* Where a man is headed this frame: each job below says where, and updateDefense takes him there. One spot is enough for all of them. */
const spot = { x: 0, y: 0 };
function head(x, y) {
  spot.x = x;
  spot.y = y;
}
const headTo = at => head(at.x, at.y);

/* A deep man stays on top of the deepest receiver in his part of the field. */
function stayDeep(d) {
  const z = d.deep;
  let far = null;
  for (const r of world.recv) if (r.x >= z.lo && r.x < z.hi && (!far || r.y < far.y)) far = r;
  const jump = d.role === 'CB' && jumpSpot(d, far);
  if (jump) return headTo(jump);
  if (!far) return head(z.x, z.y);
  const at = seen(d, far);
  head(z.x * 0.4 + at.x * 0.6, Math.min(z.y, at.y - 14 - d.habit.range));
}

/* Zone: pick up whoever enters it, otherwise hold the spot. The better he covers, the more he comes down to a man crossing in
   front of his zone, and the tighter he closes on one inside it. */
function playZone(d) {
  const z = d.zone,
    good = clamp((d.cov - 55) / 35, 0, 1);
  let m = null,
    md = 1e9;
  for (const r of world.recv) {
    if (r.stays) continue;
    const robs = d.rob && crossing(r), // the robber wants whoever is cutting across the middle, before the nearest man
      drop = r.y > z.y ? 1 - 0.75 * good : 1;
    if (Math.hypot(r.x - z.x, (r.y - z.y) * drop) >= z.r + (robs ? ROB_REACH : 0)) continue;
    const dd = Math.hypot(r.x - d.x, r.y - d.y) - (robs ? ROB : 0);
    if (dd < md) {
      md = dd;
      m = r;
    }
  }
  if (!m) return head(z.x * 0.85 + world.qb.x * 0.15, z.y);
  const jump = jumpSpot(d, m);
  if (jump && Math.hypot(jump.x - z.x, jump.y - z.y) < z.r) return headTo(jump);
  const at = seen(d, m);
  head(at.x, at.y - d.cushion * (1 - good));
}

/* Man coverage. The man on the back stays tight on him, not a cushion upfield. */
function playMan(d) {
  const jump = jumpSpot(d, d.cover);
  if (jump) return headTo(jump);
  const at = seen(d, d.cover);
  head(at.x, at.y - (spy(d) ? 2 : d.cushion));
}

/* Until he reads the ball or the run, everybody keeps his assignment. */
function assignment(d, qbHasIt, runLook) {
  if (d.lane && !d.block && !G.committed && (d.y < d.lane.y - 1 || (d.lane.seal && runLook)))
    headTo(d.lane); // a goal line rusher gets through his own gap first; the ends of an EDGE CRASH stay outside until they see who has it
  else if (d.role === 'DL' || d.blitz) headTo(G.committed && qbHasIt ? G.leftAt : world.qb);
  else if (spying(d)) headTo(spySpot(world.qb));
  else if (d.deep && !(runLook && d.role === 'CB')) stayDeep(d);
  else if (runLook && G.key === 'RUN' && d.role !== 'CB' && !G.handed) {
    // he has been waiting for this one: he is on his way before the back has the ball
    const back = world.recv.find(r => r.handoff) || world.qb;
    head(back.x, Math.min(back.y, G.losY - 6));
  } else if (runLook)
    head(d.homeX, d.homeY); // on a run look, backers hold until the handoff
  else if (d.zone) playZone(d);
  else playMan(d);
}

/* A deep safety is the last man on a run: while the runner is still in front of him he goes for where they will meet, not for
   where the runner is, or a fast one is past him before he gets there. */
const MEET = 1; // s ahead at most
function meetHim(d, c) {
  const t = Math.min(MEET, Math.hypot(spot.x - d.x, spot.y - d.y) / (d.speed + c.speed * 0.5));
  head(clamp(spot.x + (c.vx || 0) * t, 4, W - 4), spot.y + Math.min(0, c.vy || 0) * t);
}

/* After whoever has it: he runs at the man he sees, a moment behind the one who is there. */
function chase(d, c) {
  headTo(spotted(d, c));
  if (d.role === 'S' && d.deep && G.play.kind === 'run' && c.y > d.y) meetHim(d, c);
  spot.x += cutOff(d, c, Math.hypot(spot.x - d.x, spot.y - d.y));
  if (G.play.kind !== 'ret') return;
  // coverage men take a pursuit angle instead of chasing from behind
  const t = Math.min(1.3, Math.hypot(spot.x - d.x, spot.y - d.y) / d.speed);
  spot.x += (c.vx || 0) * t * 0.9;
  spot.y += (c.vy || 0) * t * 0.9;
}

/* RUN PAST (bodies.js): shoulder to shoulder with the receiver he runs with, he does not steer back into him but runs straight on. */
const RUBS = 0.15; // s after they last touched
const rubbing = d =>
  d.rub && G.t - d.rub.t < RUBS && ball.carrier !== d.rub.who && -(d.rub.who.vy || 0) > d.rub.who.speed * 0.8;

/* How fast the spot he heads for is moving, px/s; a new job is no movement. */
const JUMPED = 60;
function spotPace(d, dt) {
  const was = d.spotWas;
  d.spotWas = { x: spot.x, y: spot.y };
  return was ? Math.min(JUMPED, Math.hypot(spot.x - was.x, spot.y - was.y) / dt) : 0;
}

function moveToSpot(d, dt) {
  if (rubbing(d) && !(ball.flying && d.ballT <= 0) && Math.sign(spot.x - d.x) === Math.sign(d.rub.who.x - d.x))
    spot.x = d.x;
  const dx = spot.x - d.x,
    dy = spot.y - d.y,
    l = Math.hypot(dx, dy);
  if (l <= 0.01) return;
  let s;
  if (!d.block) s = Math.min(l, d.speed * defPace(d) * (d.stun > 0 ? 0.35 : 1) * dt);
  // locked up with a lineman: stalled on a pass, driven back on a run
  else if (runBlocking()) s = -DRIVE * d.leverage * dt;
  else
    s = Math.min(
      l,
      d.speed * defPace(d) * clamp((PUSH * d.pushMul) / d.leverage, 0.05, 0.9) * (d.helper ? HELP_PUSH : 1) * dt
    );
  if (!d.block) s = Math.min(s, inHand(l, dt, spotPace(d, dt)));
  d.x += (dx / l) * s;
  d.y += (dy / l) * s;
}

/* What wears off with time. */
function tickMan(d, dt) {
  if (d.fooled > 0) {
    d.fooled -= dt;
    // he also finds out when he reads a throw, sees it caught, or sees the quarterback cross the line
    const hidden = ball.carrier === world.qb ? !world.qb.crossed : ball.flying && d.ballT > 0;
    if (!hidden) d.fooled = 0;
  }
  d.delay -= dt;
  if (d.stun > 0) d.stun -= dt;
}

export function updateDefense(dt) {
  if (ball.carrier === world.qb || ball.flying) track();
  watchRunner();
  tickDefActions(dt);
  const qbHasIt = ball.carrier === world.qb && !ball.flying && G.play.kind !== 'ret',
    runLook = G.play.kind === 'run' && G.play.qbRun !== 'draw', // a draw looks like a pass until he goes
    yours = userDef() ? world.ctrl : null; // the player moves this one
  for (const d of world.defs) {
    tickMan(d, dt);
    if (d === yours) continue;
    d.px = d.x;
    d.py = d.y;
    if (ball.flying && d.ballT > 0) d.ballT -= dt;
    if ((G.committed || G.handed) && d.readT > 0) d.readT -= dt;
    if (d.down > 0) {
      d.down -= dt;
      continue;
    }
    if (d.delay > 0) continue;
    if (d.lunge > 0) {
      flyAtHim(d, dt);
      continue;
    }
    const unseen = G.committed && qbHasIt && d.readT > 0, // he has not noticed the quarterback run
      assigned =
        (qbHasIt && !(G.committed && d.readT <= 0)) || (G.handed && d.readT > 0) || (ball.flying && d.ballT > 0);
    if (!d.block && !unseen && !(d.act > 0) && !(d.stun > 0)) aiActions(d);
    if (d.fooled > 0) headTo(d.mark);
    else if (assigned) assignment(d, qbHasIt, runLook);
    else if (ball.flying)
      head(ball.tx, ball.ty); // break for the landing spot
    else if (ball.carrier) chase(d, ball.carrier);
    else if (ball.loose) headTo(ball);
    else continue;
    moveToSpot(d, dt);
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
