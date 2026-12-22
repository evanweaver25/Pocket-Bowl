/* The computer's offense: it calls the plays, reads the field as the quarterback and runs with the ball. */
import { $, CX, PPY, START_Y, TOP_GOAL, W, airTime, clamp, gauss } from './constants.js';
import { afterKickTag, showBanner } from './game.js';
import { doDive, doSidestep, mvg, doStiffArm } from './moves.js';
import { aiError, hurried, launch } from './passing.js';
import { offCall } from './coaches.js';
import { takeOff } from './defense.js';
import { crowdReact } from './ambience.js';
import { addScore, driveOver } from './rules.js';
import { PLAYS, formationOf, playable } from './playbook.js';
import {
  CROWD,
  bulletMax,
  computerKick,
  isRusher,
  kickRange,
  laneReach,
  legs,
  routePos,
  canStiff,
  stiffChance
} from './players.js';
import { popRead } from './popups.js';
import { ROSTER, coachOf, other } from './roster.js';
import { kicked } from './stats.js';
import { setupPlay } from './setup.js';
import { sfx } from './sound.js';
import { G, ball, world } from './state.js';
import { setMode, updateHud } from './ui.js';

const pick = a => a[Math.floor(Math.random() * a.length)];
const IDLE = { x: 0, y: 0, active: false };

/* Play caller: the coach's tendencies, by down, distance and field position. Fourth down is a field goal when in range, otherwise it punts, unless it is short enough to go for it.
   In a defense only drill it runs the one kind of play you asked for, on every down. */
export function aiCall() {
  const toGoal = (G.losY - TOP_GOAL) / PPY,
    toGo = Math.max(1, Math.round((G.losY - G.fdY) / PPY));
  const drill = G.only === 'def' ? G.drill : '';
  if (G.down === 4 && !drill) {
    if (toGoal + 17 <= Math.min(50, kickRange(ROSTER[G.off].k, 'fg') - 3))
      return { kick: true, dist: Math.round(toGoal + 17) }; // inside 50 and within his leg
    if (!(toGo <= 2 && toGoal < 50) && !(toGo <= 1)) return { punt: true }; // short on the opponent's side of the field it goes for it; otherwise it punts
  }
  const coach = coachOf(G.off),
    call = offCall(coach, ROSTER[G.off].qb, G.down, toGo, toGoal, id => formationOf(id).pos.includes('RB'), drill),
    { form } = call;
  let { tag } = call;
  // play action: a coach who runs a lot fakes it more (early downs, with a back to fake to)
  if (
    drill
      ? drill === 'P-ACT'
      : tag !== 'RUN' &&
        tag !== 'QB' &&
        G.down < 3 &&
        formationOf(form).pos[1] === 'RB' &&
        Math.random() < 0.08 + coach.run * 0.25
  )
    tag = 'P-ACT';
  const f = formationOf(form);
  return {
    form,
    idx: pick(
      PLAYS.map((p, i) => i).filter(
        i =>
          PLAYS[i].tag === tag && playable(PLAYS[i], f) && (tag !== 'QB' || (PLAYS[i].qbRun === 'sneak') === call.sneak)
      )
    )
  };
}

/* The computer's field goal is worked out from its kicker's STR and ACC and the distance, and shown as a banner. */
export function aiFieldGoal(kd) {
  const t = G.off,
    res = computerKick(ROSTER[t].k, kd),
    good = res === 'good',
    miss = res === 'short' ? 'SHORT' : 'WIDE ' + res.toUpperCase();
  kicked(ROSTER[t].k, 'fg', good, kd);
  if (good) addScore(t, 3);
  G.change = { team: other(t), losY: START_Y, kickoff: good ? t : null };
  driveOver(t);
  if (!G.auto) crowdReact((t === 'home') === good, 0.7);
  G.playIdx = 1;
  setupPlay();
  $('dline').textContent = '';
  showBanner(
    good ? 'FIELD GOAL IS GOOD!' : 'NO GOOD',
    (good ? '+3 FOR ' : '') + ROSTER[t].name + ' ' + kd + ' YD' + (good ? '' : '. ' + miss),
    afterKickTag(),
    good ? 'bad' : 'td'
  );
  good ? sfx.td() : sfx.miss();
  G.deadT = 0;
  setMode('dead');
  updateHud();
}

/* Called every live frame while the computer has the ball. Returns the carrier's stick input. */
export function aiOffense(dt) {
  const c = ball.carrier;
  if (!c || ball.flying) return IDLE;
  if (c === world.qb) {
    if (G.play.kind === 'pass' && !G.committed) aiQB(dt);
    if (!G.committed) return IDLE;
    if (G.play.side && c.y > G.losY - PPY && (c.x - CX) * G.play.side < SWEEP_WIDE)
      return { x: G.play.side * 0.95, y: -0.3, active: true }; // get to the edge before turning up
  }
  return aiCarrier(c);
}

/* A man who showed blitz and dropped out: the less aware the quarterback, the likelier he still believes it. He hurries his
   read, and until he finds the man again (d.lostT, s after the snap) he throws as if nobody were there. */
const EARLY = 0.4; // s sooner he starts looking to throw
function readBlitz(q) {
  let fooled = false;
  for (const d of world.defs) {
    if (!d.fake || Math.random() >= clamp((115 - q.awr) * 0.009, 0.1, 0.6)) continue;
    d.lostT = 1.4 + (100 - q.awr) * 0.02 + Math.random() * 0.8;
    fooled = true;
  }
  if (fooled) q.aiHold = Math.max(0.6, q.aiHold - EARLY);
}
const lost = d => G.t < (d.lostT || 0);
/* Quarterback: after reading time he takes the most open receiver. The wait for an open man shrinks the longer he holds
   the ball, and under pressure he takes what he can get. On some plays he will also take off and run (scrambles). */
const ai = { next: 0 };
const HOLD_EXTRA = 1.0, // extra hold time, up to
  NEED0 = 18, // openness needed at first, px
  NEED_RATE = 3.5, // how fast that relaxes, px/s
  RUSH_EASE = 0.3, // how much a rusher relaxes it
  CROWD_FEAR = 14, // how much less open a man looks for each extra defender near him, px
  MISREAD = 0.2, // how far off his judgement of a receiver can be, px for each point of AWR he is short of 100
  PATIENCE = { MEDIUM: 0.8, 'P-ACT': 0.8, DEEP: 1.2 }, // s the most aware quarterback gives the longer routes to develop before he looks at anyone short
  LONG = 8, // yards downfield past which a throw is long, and a risk
  LONG_FEAR = 1.5, // how much more open a man must be for each yard beyond that, px
  MAX_EL = 2.9; // when he gives up waiting
function aiQB(dt) {
  const q = world.qb;
  if (q.aiHold === undefined) {
    // each play he holds the ball a different time before he starts reading, longer after a fake
    q.aiHold = 0.7 + (100 - q.awr) * 0.015 + Math.random() * HOLD_EXTRA + (G.play.fake ? 0.4 : 0);
    readBlitz(q);
    q.mayRun = Math.random() < coachOf(G.off).scramble * legs(q) * CHANCES * q.habit.scramble;
  }
  const readT = q.aiHold;
  if (G.t < (q.mayRun ? Math.min(readT, EARLIEST) : readT)) return;
  ai.next -= dt;
  if (ai.next > 0) return;
  ai.next = 0.12;
  const el = G.t - readT;
  const rush = hurried(q);
  if (q.mayRun && rush && scramble(q)) return;
  const need = clamp(NEED0 - Math.max(0, el) * NEED_RATE, 0, NEED0) * (rush ? RUSH_EASE : 1); // how open a receiver must look: a lot at first, less the longer he holds it, less again with a rusher on him
  const patient = (PATIENCE[G.play.tag] || 0) * q.habit.patience, // 0 on short plays
    longOnly = !rush && el < patient * clamp((q.awr - 50) / 45, 0, 1); // a rusher on him ends the wait
  let best = null,
    any = null;
  for (const r of world.recv) {
    const p = leadFor(q, r, false);
    const d = Math.hypot(p.x - q.x, p.y - q.y);
    if (d > q.range * 0.97 || d < 22 || p.x < 6 || p.x > W - 6 || p.y < TOP_GOAL) continue;
    const dur = airTime(d);
    let sep = 1e9,
      crowd = 0;
    for (const dd of world.defs) {
      if (lost(dd)) continue;
      const away = Math.hypot(dd.x - p.x, dd.y - p.y),
        run = dd.speed * dur; // how far he can go while the ball is in the air
      sep = Math.min(sep, away - run * 0.35);
      if (away - run * 0.6 < CROWD) crowd++; // he can be in the crowd by the time it comes down
    }
    sep -= Math.max(0, crowd - 1) * CROWD_FEAR;
    if (r.aiN === undefined) r.aiN = gauss() * (100 - q.awr) * MISREAD; // he does not read the coverage perfectly: one misread per receiver per play (not a fresh roll every tick, or the best of many rolls always looks open)
    sep += r.aiN;
    const yd = (G.losY - p.y) / PPY;
    if (longOnly && yd < LONG) continue;
    const back = r.pos === 'RB',
      taste = yd > LONG ? r.habit.deep : r.habit.short; // liking a man picks him from the open ones; it never makes a covered man look open
    if (back && el < r.habit.wait && !(rush && el > 0.3)) continue; // the back is a checkdown: he is only an option once the play has had time to develop (or the rush is on him)
    const o = {
      r,
      p,
      d,
      sep,
      score: sep + (G.losY - p.y) * (patient ? q.habit.downfield : 0.03) - (back ? 3 : 0) + taste
    }; // and even then a receiver who is open is preferred
    if (!any || o.sep > any.sep) any = o;
    const risk = Math.max(0, yd - LONG) * LONG_FEAR * q.habit.nerve;
    if (sep + Math.min(0, taste) >= (back ? need * 0.4 : need + risk) && (!best || o.score > best.score)) best = o; // a checkdown does not need to be as open: it is the safe throw
  }
  if (!best && q.mayRun && scramble(q)) return;
  if (el < 0) return; // only looking for a lane so far: too soon to throw
  if (!best && (el > MAX_EL || (rush && el > 0.3))) best = any && any.sep > 2 ? any : { away: true };
  if (!best) return;
  if (best.away) {
    // throw it away
    launch(clamp(q.x + (q.x < CX ? -70 : 70), 4, W - 4), q.y - 20, false);
    return;
  }
  if (world.defs.some(lost)) popRead(q);
  const sd = aiError(q, best.d),
    bullet = best.d < bulletMax(q) && Math.random() < bulletOdds(q, best.p),
    at = bullet ? leadFor(q, best.r, true) : best.p; // it gets there sooner, so he leads him less
  launch(clamp(at.x + gauss() * sd, 4, W - 4), at.y + gauss() * sd, bullet);
}

const CHANCES = 1.9, // he only gets the chance on some of the plays he would run on, so he is ready to on this many more
  EARLIEST = 0.8, // s he stays in the pocket whatever happens
  LANE = 90, // px of field he looks at for a lane
  LANE_WIDE = 17, // px either side of him that must be clear,
  BLOCKED_WIDE = 10, // or this much past a man who is blocked
  WAYS = [-0.8, -0.4, 0, 0.4, 0.8], // the headings he considers, left to right
  SWEEP_WIDE = 62; // px from the middle at which a sweep turns up the field
/* He takes off if he sees a lane. AWR decides how well he sees: a poor judge finds lanes that are not there. */
function scramble(q) {
  let best = null,
    room = LANE * 0.5; // the least open field worth running for
  q.misread ||= WAYS.map(() => gauss() * (100 - q.awr) * 0.35); // once a play, not a fresh look every time
  for (const [i, way] of WAYS.entries()) {
    const l = Math.hypot(way, 1);
    let clear = LANE;
    for (const d of world.defs) {
      const dx = d.x - q.x,
        dy = q.y - d.y,
        along = (dx * way + dy) / l,
        across = Math.abs(dx - dy * way) / l;
      if (along > 0 && across < (d.block ? BLOCKED_WIDE : LANE_WIDE)) clear = Math.min(clear, along);
    }
    clear += q.misread[i];
    if (clear > room) {
      room = clear;
      best = way;
    }
  }
  if (best === null) return false;
  q.lane = best;
  takeOff();
  return true;
}

const CUT_WAIT = 0.3; // seconds the computer's runner sticks with a cut before he can go back the other way

/* Where to throw it so that it and the receiver get there together. */
function leadFor(q, r, bullet) {
  let p = { x: r.x, y: r.y };
  for (let i = 0; i < 3; i++) p = routePos(r, airTime(Math.hypot(p.x - q.x, p.y - q.y), bullet));
  return p;
}

/* Lob or bullet? Never a bullet through a man in the lane: it goes over him. With the nearest man behind the receiver a bullet gets
   there before he can. */
function bulletOdds(q, p) {
  const dx = p.x - q.x,
    dy = p.y - q.y,
    l = Math.hypot(dx, dy) || 1;
  let nearest = null,
    nd = 1e9;
  for (const d of world.defs) {
    if (isRusher(d) || lost(d)) continue;
    const along = ((d.x - q.x) * dx + (d.y - q.y) * dy) / l,
      across = Math.abs((d.x - q.x) * dy - (d.y - q.y) * dx) / l,
      away = Math.hypot(d.x - p.x, d.y - p.y);
    if (along > 0 && along < l - 4 && across < laneReach(d, 1, true) + 2) return 0;
    if (away < nd) {
      nd = away;
      nearest = along > l;
    }
  }
  return nearest ? 0.4 : 0.15;
}

/* A back who has just been handed the ball lets his blocks develop before he hits the hole. Returns the share of his speed. */
const WAIT = 0.7, // s
  WAIT_PACE = 0.4;
function patience(c) {
  if (!c.handoff || G.play.kind !== 'run') return 1;
  if (c.gotAt === undefined) c.gotAt = G.t;
  return G.t - c.gotAt < WAIT ? WAIT_PACE : 1;
}

/* Ball carrier: run upfield, bend away from defenders, side step when one is about to hit him and dive when a yard gets the first down. */
// a stiff arm is for one man: nobody else may be close, as the runner could not get away from him
const oneOnOne = (c, man) =>
  !world.defs.some(d => d !== man && !d.block && !(d.stun > 0) && Math.hypot(d.x - c.x, d.y - c.y) < c.habit.alone);
function aiCarrier(c) {
  let vx = 0,
    vy = -1,
    near = null,
    nd = 1e9;
  for (const d of world.defs) {
    if (d.block) continue; // he runs off his blockers: a blocked man cannot tackle him
    const dx = c.x - d.x,
      dy = c.y - d.y,
      l = Math.hypot(dx, dy) || 1;
    if (dy > -6 && l < 45) {
      const w = Math.pow(1 - l / 45, 1.5);
      vx += (Math.abs(dx) < 2 ? (c.x < CX ? -1 : 1) : Math.sign(dx)) * w * 1.6;
    }
    if (dy > -4 && l < nd) {
      nd = l;
      near = d;
    }
  }
  if (c.x < 36) vx += ((36 - c.x) / 36) * 1.5;
  if (c.x > W - 36) vx -= ((c.x - (W - 36)) / 36) * 1.5;
  if (c.lane && c.y > G.losY - PPY) vx += c.lane; // a scrambling quarterback heads for the lane he saw
  vx = clamp(vx, -0.9, 0.9);
  const side = Math.abs(vx) < 0.15 ? 0 : Math.sign(vx);
  if (side && side !== c.cutSide) {
    if (G.t - c.cutAt < CUT_WAIT)
      vx = 0; // too soon to reverse: straight ahead for now
    else {
      c.cutSide = side;
      c.cutAt = G.t;
    }
  }
  const l = Math.hypot(vx, vy);
  // a runner puts his arm in a man he expects to beat, a power back the readiest; otherwise he jukes him
  if (near && nd < 14 && mvg.cool <= 0) {
    const arm = !(c.spent > 0) && oneOnOne(c, near) && canStiff(c, near) && stiffChance(c, near) >= c.habit.trust;
    if (!arm) doSidestep(near.x < c.x ? 1 : -1);
    else doStiffArm();
  } else if (near && nd < near.reach + 8) {
    const yard = c.y > G.fdY && c.y - PPY <= G.fdY; // a dive gets the first down
    if (yard ? G.down === 4 || c === world.qb : c === world.qb && c.y < G.losY && nd < near.tkR + 2) doDive(); // a quarterback goes down just before he is hit
  }
  const pace = patience(c);
  return { x: (vx / l) * pace, y: (vy / l) * pace, active: true };
}
