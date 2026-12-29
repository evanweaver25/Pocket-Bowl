/* The computer's offense: it calls the plays, reads the field as the quarterback and runs with the ball. */
import { $, CX, PPY, START_Y, TOP_GOAL, W, airTime, clamp, gauss } from './constants.js';
import { afterKickTag, showResult } from './play-end.js';
import { doDive, doSidestep, mvg, doStiffArm } from './moves.js';
import { hurried, launch, scatter } from './passing.js';
import { offCall, playAction, whichPlay } from './coaches.js';
import { BACK_LINE, look, misread, openness } from './coverage.js';
import { LAB } from './lab.js';
import { kickFrom, plan } from './late.js';
import { PUMP_WAIT, pump } from './pump.js';
import { takeOff } from './defense.js';
import { crowdReact } from './ambience.js';
import { addScore, driveOver } from './rules.js';
import { PLAYS, formationOf, playable } from './playbook.js';
import { bulletMax, computerKick, isRusher, laneReach, legs, leadSpot, canStiff, stiffChance } from './players.js';
import { popRead } from './popups.js';
import { backOf } from './jobs.js';
import { ROSTER, coachOf, other } from './roster.js';
import { kicked } from './stats.js';
import { setupPlay } from './setup.js';
import { sfx } from './sound.js';
import { G, ball, world, yardsToGo } from './state.js';

const IDLE = { x: 0, y: 0, active: false };

/* Play caller: the coach's tendencies, by down, distance and field position. Fourth down is a field goal when in range, otherwise it punts, unless it is short enough to go for it.
   At the end of a half the clock and the score come first (late.js).
   In a defense only drill it runs the one kind of play you asked for, on every down. */
export function aiCall() {
  const toGoal = (G.losY - TOP_GOAL) / PPY,
    toGo = yardsToGo();
  const drill = G.only === 'def' ? G.drill : '',
    late = plan(),
    dist = kickFrom(toGoal);
  if (dist && late.kickNow) return { kick: true, dist };
  if (G.down === 4 && !drill) {
    if (dist && !late.go) return { kick: true, dist };
    if (!(toGo <= 2 && toGoal < 50) && !(toGo <= 1) && !late.noPunt) return { punt: true }; // short on the opponent's side of the field it goes for it; otherwise it punts
  }
  const coach = coachOf(G.off),
    call = offCall(
      coach,
      ROSTER[G.off].qb,
      ROSTER[G.off].skill[2],
      G.down,
      toGo,
      toGoal,
      id => formationOf(id).pos.includes('RB'),
      drill,
      late
    ),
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
        Math.random() < playAction(coach) * (1 - late.hurry)
  )
    tag = 'P-ACT';
  const f = formationOf(form),
    can = PLAYS.filter(p => p.tag === tag && playable(p, f) && (tag !== 'QB' || (p.qbRun === 'sneak') === call.sneak)),
    name = whichPlay(coach, tag, can.map(p => p.name), backOf(G.off), ROSTER[G.off].ol); // prettier-ignore
  return { form, idx: PLAYS.findIndex(p => p.name === name) };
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
  $('pdef').textContent = '';
  showResult(
    good ? 'FIELD GOAL IS GOOD!' : 'NO GOOD',
    (good ? '+3 FOR ' : '') + ROSTER[t].name + ' ' + kd + ' YD' + (good ? '' : '. ' + miss),
    afterKickTag(),
    good ? 'bad' : 'td'
  );
  if (good) sfx.td();
  else sfx.miss();
}

const DROP_BACK = { x: 0, y: 0.8, active: true }; // the stick as he backs off from center
/* Called every live frame while the computer has the ball. Returns the carrier's stick input. */
export function aiOffense(dt) {
  const c = ball.carrier;
  if (!c || ball.flying) return IDLE;
  if (c === world.qb) {
    if (G.play.kind === 'pass' && !G.committed) aiQB(dt);
    if (!G.committed) return c.y < c.dropTo ? DROP_BACK : IDLE;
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
  PATIENCE = { MEDIUM: 0.8, 'P-ACT': 0.8, DEEP: 1.2 }, // s the most aware quarterback gives the longer routes to develop before he looks at anyone short
  LONG = 8, // yards downfield past which a throw is long, and a risk
  LONG_FEAR = 1.5, // how much more open a man must be for each yard beyond that, px
  MAX_EL = 2.9, // when he gives up waiting
  HEAVE = 30; // yards down the field he throws the last ball of a half, or into the end zone if that is nearer
function aiQB(dt) {
  const q = world.qb;
  if (q.aiHold === undefined) {
    // each play he holds the ball a different time before he starts reading, longer after a fake
    q.aiHold = 0.7 + (100 - q.awr) * 0.015 + Math.random() * HOLD_EXTRA + (G.play.fake ? 0.4 : 0);
    readBlitz(q);
    q.heave = plan().heave ? Math.min(HEAVE, (G.losY - TOP_GOAL) / PPY) : 0; // the last play: only a ball that far down the field will do
    q.mayRun = Math.random() < coachOf(G.off).scramble * legs(q) * CHANCES * q.habit.scramble;
    // PUMP FAKES: the more aware he is, the likelier he has one in mind for this play
    q.mayPump = LAB.pump && Math.random() < clamp((q.awr - PUMP_FROM) * PUMP_PER, 0, PUMP_MOST);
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
    const p = leadSpot(q, r, false);
    const d = Math.hypot(p.x - q.x, p.y - q.y);
    if (d > q.range * 0.97 || d < 22 || p.x < 6 || p.x > W - 6 || p.y < BACK_LINE) continue; // out of reach, too close, or out of bounds (the end zone is fair game)
    const dur = airTime(d);
    const sep = openness(p, dur, lost) + misread(q, r); // he does not read the coverage perfectly
    look(r, p, dur, sep, lost);
    const yd = (G.losY - p.y) / PPY;
    if (yd < q.heave || (longOnly && yd < LONG)) continue;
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
  // nobody to throw to yet: he fakes to the best of them to draw men over, then looks again
  if (!best && any && q.mayPump && !G.pumps && !rush && el < MAX_EL - PUMP_WAIT) {
    const side = any.r.x - q.x;
    pump(Math.abs(side) < PUMP_MIDDLE ? 0 : Math.sign(side));
    ai.next = PUMP_WAIT;
    return;
  }
  if (!best && (el > MAX_EL || (rush && el > 0.3))) best = any && (q.heave || any.sep > 2) ? any : { away: true };
  if (!best) return;
  if (best.away) {
    // throw it away
    launch(clamp(q.x + (q.x < CX ? -70 : 70), 4, W - 4), q.y - 20, false);
    return;
  }
  if (world.defs.some(lost)) popRead(q);
  const sd = scatter(q, best.d),
    bullet = best.d < bulletMax(q) && Math.random() < bulletOdds(q, best.p),
    at = bullet ? leadSpot(q, best.r, true) : best.p; // it gets there sooner, so he leads him less
  // his arm strays from where he aims, and he aims a little off where the receiver will be
  const off = Math.hypot(sd, (100 - q.awr) * MISJUDGE);
  launch(clamp(at.x + gauss() * off, 4, W - 4), Math.max(2, at.y + gauss() * off), bullet);
}

const MISJUDGE = 0.05 * PPY; // px for each point of AWR he lacks
const PUMP_FROM = 50, // awareness at which he starts to think of a pump fake,
  PUMP_PER = 0.015, // how much likelier each point above it makes one,
  PUMP_MOST = 0.6, // and the share of plays at most
  PUMP_MIDDLE = 40; // px: a man this near in front of him is faked straight ahead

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
  q.head = best;
  takeOff();
  return true;
}

/* Lob or bullet? Never a bullet through a man in the lane: it goes over him. With the nearest man behind the receiver a bullet gets
   there before he can. */
function bulletOdds(q, p) {
  const dx = p.x - q.x,
    dy = p.y - q.y,
    l = Math.hypot(dx, dy) || 1;
  let behind = false, // is the nearest man behind the receiver?
    nd = 1e9;
  for (const d of world.defs) {
    if (isRusher(d) || lost(d)) continue;
    const along = ((d.x - q.x) * dx + (d.y - q.y) * dy) / l,
      across = Math.abs((d.x - q.x) * dy - (d.y - q.y) * dx) / l,
      away = Math.hypot(d.x - p.x, d.y - p.y);
    if (along > 0 && along < l - 4 && across < laneReach(d, 1, true) + 2) return 0;
    if (away < nd) {
      nd = away;
      behind = along > l;
    }
  }
  return behind ? 0.4 : 0.15;
}

/* A back who has just been handed the ball lets his blocks develop before he hits the hole. Returns the share of his speed. */
const WAIT = 0.7, // s
  WAIT_PACE = 0.65;
function patience(c) {
  if (!c.handoff || G.play.kind !== 'run') return 1;
  if (c.gotAt === undefined) c.gotAt = G.t;
  return G.t - c.gotAt < WAIT ? WAIT_PACE : 1;
}

/* Ball carrier: run for daylight, side step when one is about to hit him and dive when a yard gets the first down. */
// a stiff arm is for one man: nobody else may be close, as the runner could not get away from him
const oneOnOne = (c, man) =>
  !world.defs.some(d => d !== man && !d.block && !(d.stun > 0) && Math.hypot(d.x - c.x, d.y - c.y) < c.habit.alone);
/* Does he spend a juke on this man? He makes up his mind once for each. */
function triesJuke(c, d) {
  if (d.sizedUp !== c) [d.sizedUp, d.jukeHim] = [c, Math.random() < c.habit.juke];
  return d.jukeHim;
}
const JUST_CAUGHT = 1; // s after a catch
/* Where the runner sees daylight. He tries each heading (sideways for one step upfield) in his mind and takes the one that gets him
   furthest before a free man could be there or somebody is in the way. */
const HEADS = [-1.4, -1, -0.6, -0.3, 0, 0.3, 0.6, 1, 1.4],
  LOOKS = 0.1, // s between looks, and between the moments he pictures
  AHEAD = 1.2, // s
  LATE = 0.15, // s before a defender goes after him
  ARMS = 8, // px round a free man,
  HELD = 7, // round one tied up in a block,
  OWN = 6, // and round his own linemen, who will have moved on after
  GONE = 0.4, // s
  TURNS = 2, // px it costs him to change his mind, for each step of heading
  EDGE = 12; // px from the sideline
function daylight(c) {
  if (c.lookedAt !== undefined && G.t - c.lookedAt < LOOKS) return c.head;
  c.lookedAt = G.t;
  const was = c.head || 0;
  let far = -1e9;
  for (const h of HEADS) {
    const d = clear(c, h) - Math.abs(h - was) * TURNS;
    if (d > far) {
      far = d;
      c.head = h;
    }
  }
  return c.head;
}
/* How far up the field heading h takes him, px. */
function clear(c, h) {
  const up = c.speed / Math.hypot(h, 1); // px/s
  let got = 0;
  for (let t = LOOKS; t < AHEAD + LOOKS / 2; t += LOOKS) {
    const x = c.x + h * up * t,
      y = c.y - up * t,
      near = (o, r) => Math.hypot(o.x - x, o.y - y) < r;
    if (x < EDGE || x > W - EDGE) break;
    if (world.defs.some(d => !(d.down > 0) && near(d, d.block ? HELD : ARMS + d.speed * Math.max(0, t - LATE)))) break;
    if (t < GONE && world.oline.some(o => near(o, OWN))) break;
    got = up * t;
  }
  return got;
}
function aiCarrier(c) {
  const vy = -1;
  let vx = daylight(c),
    near = null,
    nd = 1e9;
  for (const d of world.defs) {
    if (d.block || d.down > 0 || c.y - d.y <= -4) continue; // a blocked man cannot tackle him, nor one he is past
    const l = Math.hypot(c.x - d.x, c.y - d.y);
    if (l < nd) {
      nd = l;
      near = d;
    }
  }
  const side = Math.abs(vx) < 0.15 ? 0 : Math.sign(vx);
  if (side && side !== c.cutSide) {
    if (G.t - c.cutAt < c.habit.cut)
      vx = 0; // too soon to reverse: straight ahead for now
    else {
      c.cutSide = side;
      c.cutAt = G.t;
    }
  }
  const l = Math.hypot(vx, vy);
  // a runner puts his arm in a man he expects to beat, a power back the readiest; otherwise he jukes him
  const early = G.t - c.caughtAt < JUST_CAUGHT ? c.habit.fresh : c.habit.early;
  if (near && nd < early && mvg.cool <= 0) {
    const arm = !(c.spent > 0) && oneOnOne(c, near) && canStiff(c, near) && stiffChance(c, near) >= c.habit.trust;
    if (arm) doStiffArm();
    else if (triesJuke(c, near)) doSidestep(near.x < c.x ? 1 : -1);
  } else if (near && nd < near.reach + 8) {
    const yard = c.y > G.fdY && c.y - PPY <= G.fdY; // a dive gets the first down
    if (yard ? G.down === 4 || c === world.qb : c === world.qb && c.y < G.losY && nd < near.tkR + 2) doDive(); // a quarterback goes down just before he is hit
  }
  const pace = patience(c);
  return { x: (vx / l) * pace, y: (vy / l) * pace, active: true };
}
