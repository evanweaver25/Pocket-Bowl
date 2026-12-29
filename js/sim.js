/* Per-frame simulation of a live play: offense movement, defense, blocking and tackles. */
import { markBodies, separate } from './bodies.js';
import { watchCoverage } from './coverage.js';
import { runBlocking, updateBlocking, updateCatchBlockers, updateRunBlockers } from './blocking.js';
import { updateLoose, updatePuntBall, updateReturnBlocks } from './punt.js';
import { OB, PPY, TEMPO, TOP_GOAL, W, WORLD_H, clamp } from './constants.js';
import { fakeHandoff, takeOff, updateDefense, seeHandoff } from './defense.js';
import { endPlay } from './play-end.js';
import { aiOffense } from './ai.js';
import { getInput } from './input.js';
import { carryOn } from './momentum.js';
import { applyMove, processMoves } from './moves.js';
import { feet, updateBall } from './passing.js';
import {
  CARRY_DRAIN,
  MISS_TIME,
  breakTackleChance,
  fumbleChance,
  followRoute,
  missed,
  steer,
  tired,
  STIFF_SHOVE,
  canStiff,
  jukeChance,
  stiffChance
} from './players.js';
import { GATHER, carries, chase, runsHisRoute } from './catching.js';
import { pop } from './popups.js';
import { stat } from './stats.js';
import { updateScramble } from './scramble.js';
import { sfx } from './sound.js';
import { G, ball, ptr, userDef, userOff, world } from './state.js';
import { byHand, fall, impact, offCenter, SOLID, breakBy } from './tackle.js';
import { updateUserDef } from './userdef.js';
import { say } from './ui.js';

export function updateLive(dt) {
  G.t += dt;
  G.dt = dt;
  if (G.clockOn && !G.two) G.clock = Math.max(0, G.clock - dt); // a try for two is not timed
  const uo = userOff(),
    ud = userDef(),
    raw = getInput();
  const inp = uo ? raw : aiOffense(dt); // the stick moves your carrier; otherwise the computer runs the offense (your stick moves your defender)
  processMoves(dt);
  watchCoverage(dt);
  markBodies();
  for (const p of world.offAll) {
    p.px = p.x;
    p.py = p.y;
  }
  const caught = G.play.kind === 'pass' && !!ball.rcv; // a pass has been caught: the other receivers block
  const c = ball.carrier;
  if (c && c.sta && !(c === world.qb && !G.committed)) {
    c.carried = true;
    c.stam = Math.max(0, c.stam - CARRY_DRAIN * dt); // carrying the ball is tiring (not for a QB still in the pocket)
  }
  if (c && !(G.play.kind === 'run' && c === world.qb && !G.committed)) {
    // aiming a throw slows the QB to half speed; a juke is mostly sideways, so forward/back speed is halved while it lasts
    steer(
      c,
      c.speed * tired(c) * (1 - (c.lost || 0)) * (c === world.qb && uo && ptr.aim ? 0.5 : 1),
      dt,
      c.evade > 0 ? { x: inp.x, y: inp.y * 0.5 } : inp
    );
    applyMove(c, dt);
    if (c.lost > 0) c.lost = Math.max(0, c.lost - dt / GATHER); // getting back up to speed after an awkward catch
  }
  moveReceivers(c, caught, inp, dt);
  for (const p of world.offAll) {
    const mx = p.x - p.px,
      my = p.y - p.py;
    p.vx = mx / dt;
    p.vy = my / dt;
    p.anim += Math.hypot(mx, my) * 0.18;
  }
  feet(world.qb, dt);
  meetTheBack(uo);
  if (G.play.kind === 'pass' && !world.qb.crossed && world.qb.y < G.losY) {
    world.qb.crossed = true;
    if (ball.carrier === world.qb && uo) say('PAST THE LINE. NO PASS.');
  }
  if (ball.carrier === world.qb && !G.committed && qbGoes()) takeOff();

  if (ball.flying) {
    if (G.play.kind === 'ret') updatePuntBall(dt);
    else updateBall(dt);
  } else if (ball.loose) updateLoose(dt);
  else if (ball.carrier) {
    ball.x = ball.carrier.x;
    ball.y = ball.carrier.y;
  }
  if (G.mode !== 'live') return;

  if (ud) updateUserDef(dt, raw);
  updateDefense(dt);
  if (G.play.kind === 'ret') updateReturnBlocks(dt);
  else {
    updateBlocking(dt);
    if (runBlocking()) updateRunBlockers(dt);
    else if (ball.rcv && ball.carrier) updateCatchBlockers(dt);
  }
  carryOn(dt);
  separate();
  checkTackles();
}

/* Everybody without the ball who goes out for it. */
function moveReceivers(c, caught, inp, dt) {
  const holding = G.play.kind === 'pass' && c === world.qb; // the quarterback still has it: finished routes work to get open
  for (const r of world.recv) {
    if (r === c || r.stays) continue; // kept in to protect: he is moved with the line (blocking.js)
    if (holding) updateScramble(r, dt);
    if (r === world.ctrl && ball.loose && inp.active)
      steer(r, r.speed, dt, inp); // a pass in the air is his to run down: you take over at the catch
    else if (r.hunt && ball.flying) {
      r.hunt.t -= dt;
      if (r.hunt.t > 0 || runsHisRoute(r, ball))
        followRoute(r, dt); // still reading the throw, or it is coming to where he is going
      else if (carries()) chase(r, ball, world.defs, dt);
      else {
        const dx = ball.tx - r.x,
          dy = ball.ty - r.y,
          d = Math.hypot(dx, dy),
          st = Math.min(d, r.speed * dt);
        if (d > 0.5) {
          r.x = clamp(r.x + (dx / d) * st, 0, W);
          r.y = clamp(r.y + (dy / d) * st, 2, WORLD_H);
        }
      }
    } else if (caught || (runBlocking() && !r.handoff)) {
      /* blocks: moved in updateCatchBlockers or updateRunBlockers */
    } else followRoute(r, dt);
  }
}

/* The handoff, or the fake of one. */
function meetTheBack(uo) {
  if (G.play.kind === 'run' && ball.carrier === world.qb) {
    const back = world.recv.find(r => r.handoff);
    if (back && (Math.hypot(back.x - world.qb.x, back.y - world.qb.y) < 9 || G.t > 0.75)) {
      ball.carrier = back;
      seeHandoff();
      if (uo) world.ctrl = back;
      sfx.catch();
    }
  }
  if (G.play.fake && !G.faked && ball.carrier === world.qb && G.t < 0.75) {
    // play action: the fake happens as the back meets the quarterback (or passes close by, if the player has moved him)
    const back = world.recv[1],
      gap = Math.hypot(back.x - world.qb.x, back.y - world.qb.y);
    if (gap < 9 || (G.t > 0.5 && gap < 27)) {
      G.faked = true;
      fakeHandoff(back);
    }
  }
}

const DRAW_SHOW = 0.6, // s a quarterback draw looks like a pass
  LEAVING = 1.2 * PPY; // how near the line, still moving at it, a passer has given himself away
/* Has the quarterback given away that he is running? The computer's scramble says so itself (ai.js). */
function qbGoes() {
  const q = world.qb;
  if (G.play.qbRun) return G.play.qbRun !== 'draw' || G.t >= DRAW_SHOW;
  return G.play.kind === 'pass' && (q.crossed || (userOff() && q.y < G.losY + LEAVING && q.vy < -20));
}

/* The carrier runs through him: he stumbles and cannot take this man down for a moment. */
function breakTackle(c, d, word = 'broken') {
  d.missOn = c;
  d.missUntil = G.t + MISS_TIME;
  fall(d);
  stat(c)[ball.rcv ? 'cbt' : 'rbt']++; // after a catch, or on a run
  sfx.whiff();
  pop(c, word);
}
/* The arm lands: he is shoved off and goes down the same as one run through. One man to an arm. */
function stiffArm(c, d) {
  const dx = d.x - c.x,
    dy = d.y - c.y,
    l = Math.hypot(dx, dy) || 1;
  d.x = clamp(d.x + (dx / l) * STIFF_SHOVE, 0, W);
  d.y += (dy / l) * STIFF_SHOVE;
  c.stiffDir = dx < 0 ? -1 : 1;
  d.ldx = dx / l; // he goes down the way he was pushed
  d.ldy = dy / l;
  breakTackle(c, d, 'stiffArm');
}

const BIG_HIT = 150; // px/s: how hard they have to come together for a big hit
/* Can he bring the runner down from where he is? It takes a tackle, not just being near. */
function gotThere(d, c) {
  const mine = byHand(d);
  if (Math.hypot(d.x - c.x, d.y - c.y) >= d.tkR * (mine && d.lunge > 0 ? 1.8 : 1)) return false;
  if (!mine && !(d.lunge > 0)) return false;
  if (d.block) return false; // tied up with a lineman
  if (d.stun > 0 && !(d.lunge > 0)) return false; // still recovering from a whiff
  if (missed(d, c, G.t)) return false; // he has only just been run through
  return !(d.fooled > 0 && c === world.qb && !mine); // he thinks someone else has the ball (your own man tackles whoever you run him into)
}
/* The hit. True when it brings the runner down; a juke, a stiff arm or his strength may get him out of it. */
function tackles(d, c) {
  const faked = c.evade > 0, // mid juke
    off = byHand(d) ? null : offCenter(d, c), // null: for your own man every hit counts the same
    hit = byHand(d) ? d.lunge > 0 : impact(d, c) > BIG_HIT && !(off > SOLID);
  if (faked && byHand(d) && Math.random() < jukeChance(c, d)) {
    // juked: he misses and stumbles
    d.stun = d.stunT;
    pop(d, 'juked');
    sfx.whiff();
    return false;
  }
  let armed = false; // he put his arm in this man
  if (c.stiff > 0 && !c.stiffUsed && canStiff(c, d)) {
    armed = c.stiffUsed = true;
    if (Math.random() < stiffChance(c, d, hit)) {
      stiffArm(c, d);
      return false;
    }
  }
  const odds = breakTackleChance(c, d) * (off === null ? 1 : breakBy(off));
  if ((!faked || off !== null) && !(c.spent > 0) && Math.random() < odds) {
    breakTackle(c, d);
    return false;
  }
  if (armed || faked) pop(c, 'whiff'); // a move tried on him, and he brought him down anyway
  G.tackler = d;
  d.hit = hit;
  if (Math.random() < fumbleChance(d, c, hit)) G.fumble = { by: d, lost: Math.random() < 0.5, hit };
  return true;
}
/* Is the play over: a score, a tackle, or out of bounds? */
function checkTackles() {
  const c = ball.carrier;
  if (!c) return;
  if (c.y <= TOP_GOAL) endPlay('td');
  else if (world.defs.some(d => gotThere(d, c) && tackles(d, c))) endPlay('tackle');
  else if (c.x <= OB || c.x >= W - OB) endPlay('oob');
}

/* After your touchdown, for a moment, the scorer is still yours to run wherever you like. The play is over and recorded:
   nothing here touches the score, the stats or anyone else. */
export function updateRoam(dt) {
  const { p } = G.roam,
    x = p.x,
    y = p.y;
  steer(p, p.speed * tired(p), dt * G.speed * TEMPO, getInput()); // as fast as he ran during the play
  p.vx = (p.x - x) / dt;
  p.vy = (p.y - y) / dt;
  p.anim += Math.hypot(p.x - x, p.y - y) * 0.18;
  if (G.fx) G.fx.t += dt; // the burst where he crossed plays out
  G.roam.left -= dt;
  if (G.roam.left > 0) return;
  G.roam = null;
  // his time is up: the details come at once
  if (G.moments.party) G.moments.party.wait = 0;
  if (G.bannerIn) G.bannerIn.at = 0;
}
