/* Pass and run blocking: the offensive line against rushers, block holds and the pocket push. */
import { PPY, W, clamp, nearest } from './constants.js';
import { G, ball, world } from './state.js';

/* A block holds for a minimum time, then each second it has a chance to fail. More rushers means more chances for one to win. */
const HOLD_MIN = 1.2,
  HOLD_MEAN = 3.0,
  PASS_LONGER = 1.45, // a block on a pass play holds this much longer, to keep sacks in check
  PASS_HOLD = 1.0; // pass blocks are this much shorter: the center's help makes up for it

/* STR against STR decides who gets moved in a block. 1 is an even match, more favors the blocker: he drives his man back faster on a run and gives up less ground on a pass. */
export const leverage = (b, d) => clamp(Math.pow(b.str / d.str, 2), 0.4, 2.5);
export const DRIVE = 18; // px/s a run blocker drives his man back in an even match

/* Pocket push: a blocked rusher keeps driving the lineman back at PUSH x his own speed (more if he is the stronger man).
   If the lineman is shoved into the QB (COLLAPSE px) the block is broken. */
export const PUSH = 0.18;
const COLLAPSE = 10;
/* The double team, on passes: a center with nobody of his own helps a guard with the better pass rusher of the two inside. While both
   are on him the block lasts HELP_HOLD times as long and he drives the pocket back at HELP_PUSH of the pace. When an inside rusher
   beats his guard, doubled or not, the center goes for him at once and has him for SECOND of a normal block, but only the once. */
const CENTER = 2, // his place in the line
  HELP_HOLD = 1.5,
  HELP_REACH = 14, // px: how near the center must be to be any help
  SECOND = 0.25;
export const HELP_PUSH = 0.5;

/* The line drives men back on a run and holds them up on a pass; on a quarterback draw it does the one, then the other. */
export const runBlocking = () => G.play.kind === 'run' && (G.play.qbRun !== 'draw' || G.committed);
const CATCH_RANGE = 110; // how far a receiver will go for a block after a catch, px

/* How long he can expect to hold him, 1 being an even match: BLK against PRS on a pass. On a run STR counts as much on both sides. */
const grip = (b, d, run) => clamp(run ? (b.blk + b.str) / ((d.prs || 60) + d.str) : b.blk / (d.prs || 60), 0.5, 2);

/* A line that expects the run plays it first (adapt.js): blocks on a run last this share as long, and it gets after a passer later. */
const SOLD_OUT = { run: 0.5, pass: 1.25 };

/* A blocker locks onto a defender. The hold lasts a minimum time plus a random tail, longer the better he blocks compared with the rusher; `scale` shortens blocks made in space. */
export function engage(b, d, scale = 1) {
  b.eng = d;
  d.block = b;
  d.leverage = leverage(b, d);
  d.pushMul = 0.3 + Math.random() * 1.4;
  b.bt =
    (HOLD_MIN + HOLD_MEAN * -Math.log(1 - Math.random())) *
    grip(b, d, runBlocking()) *
    scale *
    (runBlocking() ? d.habit.stuck : d.habit.held) *
    (G.key === 'RUN' && G.pkg !== 'goal' ? (runBlocking() ? SOLD_OUT.run : SOLD_OUT.pass) : 1) *
    (G.play.kind === 'pass' ? PASS_LONGER : 1);
}

/* He runs toward a spot (dx, dy) away, l px in all, without going past it. Returns how far he got. */
export function stepTo(b, dx, dy, l, pace, dt) {
  const st = Math.min(l, b.speed * pace * dt);
  b.x += (dx / l) * st;
  b.y += (dy / l) * st;
  return st;
}

/* While the block holds, the blocker stays planted between his man and (tx, ty), sliding there at `pace` times his speed instead of jumping. */
function stayInFront(b, tx, ty, pace, dt) {
  const d = b.eng,
    dx = tx - d.x,
    dy = ty - d.y,
    l = Math.hypot(dx, dy) || 1;
  const lx = d.x + (dx / l) * 7 - b.x,
    ly = d.y + (dy / l) * 7 - b.y,
    ll = Math.hypot(lx, ly);
  if (ll > 0.01) stepTo(b, lx, ly, ll, pace, dt);
  b.anim += 0.12;
}

/* The defender sheds the block and cannot be picked up again for a moment. */
function release(b) {
  b.eng.block = null;
  b.eng.immune = 1.5;
  b.eng = null;
}

/* A block already made, out in the open: he stays between his man and (tx, ty) until it runs out. False when he has nobody. */
export function keepBlock(b, tx, ty, pace, dt) {
  if (!b.eng) return false;
  b.bt -= dt;
  if (b.bt <= 0) {
    release(b);
    return false;
  }
  stayInFront(b, tx, ty, pace, dt);
  return true;
}

/* The man a free lineman should help with: the best rusher the man beside him has hold of, and between equals the one pushing
   harder. The center helps either guard; a protector helps on both sides of him wherever he plays. */
function manToDouble(center) {
  let best = null;
  const at = world.oline.indexOf(center);
  for (const g of [world.oline[at - 1], world.oline[at + 1]]) {
    const d = g?.eng;
    if (
      !d ||
      (d.helper && d.helper !== center) ||
      d.role !== 'DL' ||
      Math.hypot(d.x - center.hx, d.y - center.hy) > center.pickup
    )
      continue;
    if (!best || d.prs > best.prs || (d.prs === best.prs && d.pushMul > best.pushMul)) best = d;
  }
  return best;
}
function stopHelping(center) {
  if (center.help) center.help.helper = null;
  center.help = null;
}
/* He leans on the rusher from his own side of him, level with the guard. */
function helpOut(center, d, dt) {
  const dx = world.qb.x - d.x,
    dy = world.qb.y - d.y,
    l = Math.hypot(dx, dy) || 1,
    side = center.hx > d.block.hx ? 1 : -1,
    gx = d.x + (dx / l) * 6 + side * 7 - center.x,
    gy = d.y + (dy / l) * 6 - center.y,
    far = Math.hypot(gx, gy);
  if (far > 0.01) center.anim += stepTo(center, gx, gy, far, 1, dt) * 0.18;
  center.help = d;
  d.helper = Math.hypot(center.x - d.x, center.y - d.y) < HELP_REACH ? center : null;
}

/* Can this lineman take him on now? A man who has just shed a block is only the center's to pick up. */
export const offFeet = d => d.lunge > 0 || d.down > 0; // nobody blocks a man in mid-lunge or on the ground
const INSIDE = 16; // px either side of the center
function blockable(o, d) {
  if (d.block || offFeet(d)) return false;
  if (d.immune <= 0) return true;
  return (
    o === world.oline[CENTER] && !runBlocking() && !d.beatCenter && d.role === 'DL' && Math.abs(d.homeX - o.hx) < INSIDE
  );
}

/* A mauler with nobody in front of him on a run goes on to the nearest free man past the line. */
const CLIMBS = { after: 0.5, reach: 6 * PPY }; // s after the snap, and px
function upfield(o) {
  const free = world.defs.filter(d => blockable(o, d) && d.y < o.y && Math.hypot(d.x - o.x, d.y - o.y) < CLIMBS.reach);
  return nearest(free, o.x, o.y);
}

/* Offensive line: each lineman fires out at the most dangerous rusher near him and locks up.
   A blocked defender is stalled for a few seconds, then sheds the block and is briefly immune to re-blocks. */
export function updateBlocking(dt) {
  for (const d of world.defs) if (d.immune > 0) d.immune -= dt;
  const run = runBlocking() || G.committed; // nobody lets go because his quarterback runs past him
  const center = world.oline[CENTER];
  for (const o of [...world.oline, ...world.recv.filter(p => p.stays)]) {
    const ox = o.x,
      oy = o.y;
    if (o.eng) {
      const d = o.eng,
        second = d.helper;
      o.bt -= dt / (second ? HELP_HOLD : 1);
      if (o.bt <= 0 || (!run && Math.hypot(o.x - world.qb.x, o.y - world.qb.y) < COLLAPSE)) {
        release(o);
        if (o === center) d.beatCenter = true;
        else if (second) {
          stopHelping(second);
          engage(second, d, SECOND);
        }
      } else {
        stayInFront(o, world.qb.x, world.qb.y, 1.4, dt);
        continue;
      }
    }
    for (const d of world.defs) {
      if (
        blockable(o, d) &&
        Math.hypot(d.x - o.x, d.y - o.y) < 11 &&
        (o.x - d.x) * (world.qb.x - d.x) + (o.y - d.y) * (world.qb.y - d.y) > 0
      ) {
        // he must be in front of the rusher, not beaten
        engage(o, d, d.immune > 0 ? SECOND : run ? 1 : PASS_HOLD);
        break;
      }
    }
    if (o.help) stopHelping(o); // whether he still can is settled below
    if (o.eng) continue;
    let tgt = null,
      bd = 1e9;
    for (const d of world.defs) {
      if ((d.role !== 'DL' && !d.blitz) || !blockable(o, d) || Math.hypot(d.x - o.hx, d.y - o.hy) > o.pickup) continue;
      // the one nearest the quarterback, and between two as near, the one in front of this blocker
      const dq = Math.hypot(d.x - world.qb.x, d.y - world.qb.y) + 0.05 * Math.hypot(d.x - o.hx, d.y - o.hy);
      if (dq < bd) {
        bd = dq;
        tgt = d;
      }
    }
    const double = (o === center || (o.habit.helps && !o.stays)) && !tgt && !run ? manToDouble(o) : null;
    if (double) {
      helpOut(o, double, dt);
      continue;
    }
    let gx = o.hx,
      gy = o.hy;
    const next = !tgt && o.habit.climb && runBlocking() && G.t > CLIMBS.after ? upfield(o) : null;
    if (next) [gx, gy] = [next.x, next.y + 6];
    if (tgt) {
      const dx = world.qb.x - tgt.x,
        dy = world.qb.y - tgt.y,
        l = Math.hypot(dx, dy) || 1;
      gx = tgt.x + (dx / l) * 8;
      gy = tgt.y + (dy / l) * 8;
    }
    const dx = gx - o.x,
      dy = gy - o.y,
      l = Math.hypot(dx, dy);
    if (l > 0.5) stepTo(o, dx, dy, l, 1, dt);
    o.anim += Math.hypot(o.x - ox, o.y - oy) * 0.18;
  }
}

/* After a catch the other receivers turn into blockers. Out in space a block is easy to miss and does not last, and both depend
   heavily on BLK: a tight end usually gets his man and keeps him a couple of seconds, a wide receiver often whiffs. */
export function updateCatchBlockers(dt) {
  const c = ball.carrier;
  for (const b of world.recv) {
    if (b === c || b.stays) continue; // a tight end kept in stays with the line
    const bx = b.x,
      by = b.y;
    if (b.miss > 0) b.miss -= dt;
    if (keepBlock(b, c.x, c.y, 1.2, dt)) continue;
    // the man who most threatens the carrier and is close enough to reach
    let tgt = null,
      best = 1e9;
    for (const d of world.defs) {
      if (d.block || offFeet(d) || d.immune > 0 || d.y > c.y + 24) continue; // already tied up, or left behind the play
      const dd = Math.hypot(d.x - b.x, d.y - b.y),
        score = dd + 0.6 * Math.hypot(d.x - c.x, d.y - c.y);
      if (dd < CATCH_RANGE && score < best) {
        best = score;
        tgt = d;
      }
    }
    // head for a spot on the defender's way to the carrier, so he cuts him off instead of chasing him
    const gx = tgt ? tgt.x + (c.x - tgt.x) * 0.3 : b.x,
      gy = tgt ? tgt.y + (c.y - tgt.y) * 0.3 : b.y - 20, // nobody to block: run on upfield
      dx = gx - b.x,
      dy = gy - b.y,
      l = Math.hypot(dx, dy);
    if (tgt && Math.hypot(tgt.x - b.x, tgt.y - b.y) < 13 && !(b.miss > 0)) {
      if (Math.random() < clamp(b.blk / 90, 0.2, 0.95)) {
        engage(b, tgt);
        b.bt = (0.4 + 0.8 * -Math.log(1 - Math.random())) * Math.pow(b.blk / 50, 1.5) * (70 / (tgt.prs || 60));
      } else b.miss = 0.7; // whiffed: he has to gather himself before trying again
    } else if (l > 0.5) {
      stepTo(b, dx, dy, l, 1, dt);
      b.x = clamp(b.x, 0, W);
      b.y = Math.max(2, b.y);
    }
    b.anim += Math.hypot(b.x - bx, b.y - by) * 0.18;
  }
}

/* Run plays: the receivers and tight end that are not carrying the ball charge upfield and block the nearest defender.
   They hold the same way the line does, but a receiver's BLK is low against a defender's PRS, so his blocks fail much sooner. */
export function updateRunBlockers(dt) {
  const c = ball.carrier;
  for (const b of world.recv) {
    if (b.handoff || b === c) continue;
    const bx = b.x,
      by = b.y;
    if (keepBlock(b, c ? c.x : world.qb.x, c ? c.y : world.qb.y, 1.2, dt)) continue;
    const free = world.defs.filter(d => !d.block && !offFeet(d) && !(d.immune > 0) && !(d.y > b.y + 6)), // only men upfield of him
      tgt = nearest(free, b.x, b.y),
      goal = tgt || { x: b.x, y: b.y - 20 }, // nobody to block: keep running upfield
      dx = goal.x - b.x,
      dy = goal.y - b.y,
      l = Math.hypot(dx, dy);
    if (tgt && l < 10) engage(b, tgt, 0.8);
    else if (l > 0.5) {
      stepTo(b, dx, dy, l, 1, dt);
      b.y = Math.max(2, b.y);
    }
    b.anim += Math.hypot(b.x - bx, b.y - by) * 0.18;
  }
}
