/* Building a player from his ratings, and the basic movement every player shares (steering, following a route). */
import { KNOWS_WIND, RAIN, SNOW, drift } from './weather.js';
import { G } from './state.js';
import { archetype, habits } from './archetypes.js';
import { PPY, W, WORLD_H, airTime, clamp, gauss } from './constants.js';
import { STR_POS } from './roster.js';
import { OVERALL, overall } from './overall.js';
import { badgeOf, tonight } from './traits.js';

/* Every player carries his own skills (1-99). Each one does what its name says:
   SPD speed         STR strength: breaking tackles and fumbles; a QB's longest throw, a kicker's distance
   ACC accuracy: throws and kicks      CTH catching: catch radius
   BLK blocking: how long a blocker holds a block (STR decides who gets moved in it)
   TKL tackling: tackle reach, recovery after a whiff
   COV coverage: reaction at the snap, how tight he plays, how soon he reads a cut
   BSK ball skills: a defender's break-ups and interceptions
   JUK juking: side step size and how fast it recharges
   AWR awareness: how soon a receiver breaks toward the ball after a throw */
export function mk(team, role, x, y, him) {
  const r = tonight(team, him); // what his trait makes of his ratings right now
  return {
    team,
    role,
    x,
    y,
    sx: x,
    sy: y,
    px: x,
    py: y,
    vx: 0,
    vy: 0,
    route: null,
    seg: 0,
    anim: Math.random() * 4,
    delay: 0,
    block: null,
    beatCenter: false, // a pass rusher the center has already had his go at
    helper: null, // the second man on a double team
    help: null, // and, for that man, whom he is helping with
    immune: 0,
    eng: null,
    bt: 0,
    stun: 0,
    evade: 0,
    stiff: 0, // s the carrier's arm is still out
    stiffDir: 1, // and on which side
    stiffUsed: false, // it has met its man
    spent: 0, // s after a stiff arm: no other one, and no tackle breaks by itself
    mv: null,
    sta: r.sta,
    stam: r.sta, // stamina cap and what is left of it this play (every snap starts full)
    str: r.str || 50,
    acc: r.acc || 50,
    might: r.pos === 'QB' || r.pos === 'K' ? STR_POS[r.pos] : r.str || 50, // strength in contact: an arm or a leg is not a body
    id: r.id,
    name: r.name,
    first: r.first,
    no: r.no,
    pos: r.pos,
    awr: r.awr,
    prs: r.prs,
    spd: r.spd,
    cth: r.cth,
    blk: r.blk,
    tkl: r.tkl,
    cov: r.cov,
    bsk: r.bsk || 0,
    juk: r.juk,
    trait: r.trait,
    base: him, // his ratings without tonight's boost or slump, for the arrows on his card
    badge: badgeOf(team, him), // shown over him, if any
    ovr: OVERALL[r.pos] && overall(r), // tonight's, so a boost or a slump shows in the color of his initials
    habit: habits(him), // what he tends to choose (archetypes.js)
    type: archetype(him)?.tag, // its short name, shown over his head while scouting; nothing for a balanced man
    speed: (34 + r.spd * 0.2 + Math.max(0, r.spd - 55) * 0.15) * (G.sky === 'snow' ? SNOW.speed : 1), // px/s; each point above 55 counts for more, so the fast pull away
    range: 140 + (r.str || 50) * 2.4, // longest throw, px
    catchR: 8 + r.cth * 0.07, // catch radius, px
    pickup: 14 + r.blk * 0.25, // how far a blocker looks for a rusher, px (a rusher outside this is not picked up until he is close)
    tkR: 5 + r.tkl * 0.05, // tackle radius, px
    tklLag: clamp(0.46 - r.tkl * 0.0044, 0.04, 0.32) * (G.sky === 'snow' ? SNOW.slip : 1), // how old his picture of the runner is, s
    down: 0, // s he is still on the ground
    stunT: 1.3 - r.tkl * 0.007, // seconds a juked tackler stumbles
    reach: 4 + (r.bsk || 0) * 0.075, // break-up radius, px
    cushion: clamp(15.75 - r.cov * 0.0975, 6.75, 12.75), // the gap he leaves his man, px
    cutLag: Math.min(0.58, clamp(0.56 - r.cov * 0.0056, 0.035, 0.385) * (G.sky === 'snow' ? SNOW.slip : 1)), // how long he goes on the old way when his man cuts, s
    react: Math.max(0.08, 0.45 - r.cov * 0.0035), // reaction delay after the snap, s
    brk: Math.min(0.9, 1.15 * Math.pow((r.bsk || 0) / 100, 2)), // chance a defender in position actually breaks the pass up
    ballDelay: clamp(0.455 - r.awr * 0.004225, 0.078, 0.39), // how long after the throw before he reads the ball and breaks for it, s
    jukeD: 8 + r.juk * 0.13, // side step distance, px
    jukeCd: 1.1 - r.juk * 0.004 // side step recharge, s
  };
}

/* Playing the ball. Where a defender stands counts. `place` is 1 in the throwing lane, between the passer and the spot, 0 level
   with the receiver and -1 behind him. Against a bullet the man in the lane reaches further into it and is the likeliest to pick
   it off; a lob goes over him. From behind he can mostly only knock the ball away. A pass rusher has his hands up but is not looking for the ball: now and then he bats one down. */
export const BAT = 0.05,
  HANDS_UP = 10, // px: a throw higher than this over a man's head goes over him,
  JUMP_UP = 8; // and this much more when he jumps
export const laneReach = (d, place, bullet) => d.reach * (d.jump > 0 ? 1.8 : 1) * (bullet && place > 0 ? 0.8 : 0.5);
export const pickChance = (d, place, bullet) =>
  (0.06 + d.bsk * 0.0035 + (d.jump > 0 ? 0.14 : 0)) * (place < 0 ? 0.4 : bullet && place > 0 ? 1.7 : 1);
export const isRusher = d => d.role === 'DL' || !!d.blitz;

/* A ball that reaches a receiver can still be dropped. The worse his hands, the more often. */
export const dropChance = p => clamp((96 - p.cth) * 0.0035, 0.01, 0.25) + (G.sky === 'rain' ? RAIN.drop : 0);

/* A crowd: two or more defenders within CROWD of the ball as it comes down spoil the catch by their numbers, on top of each one's
   own chance to break it up. Their ball skills only shift it a little. */
export const CROWD = 18; // px (2 yards)
export function crowdChance(near) {
  if (near.length < 2) return 0;
  const bsk = near.reduce((sum, d) => sum + d.bsk, 0) / near.length;
  return (near.length > 2 ? 0.5 : 0.3) + clamp((bsk - 62) * 0.002, -0.05, 0.05);
}

/* Stamina: a juke costs JUKE_COST and a stiff arm STIFF_COST, the juke more as it is the better move. Below his cap a player slows, down to half speed with none left. */
export const JUKE_COST = 30,
  STIFF_COST = 15;
export const CARRY_DRAIN = 4; // stamina a ball carrier loses every second he has the ball: protecting it slows him, and a long run lets the defense catch up
/* A workhorse spends less on carrying the ball and on stiff arms. Not on jukes: one or two more of those a run made him unstoppable. */
const EASY = 2 / 3,
  EASY_RUN = 0.75;
const tireless = p => p.trait === 'workhorse';
export const stiffCost = p => Math.round(STIFF_COST * (tireless(p) ? EASY : 1));
export const carryDrain = p => CARRY_DRAIN * (tireless(p) ? EASY_RUN : 1);
export const RUN_SAVED = 1 - EASY_RUN; // the share of it a workhorse is spared
/* Hit stick: a defender's lunge is a hit. It costs HIT_COST, and a tackle made with it is far more likely to jar the ball loose. */
export const HIT_COST = 25,
  HIT_MUL = 2.2;
/* Fumble chance on a tackle: a stronger tackler, a tired carrier and a hit all raise it. */
export const FUMBLE = { base: 0.01, str: 0.06, tired: 0.02 };
export function fumbleChance(tk, c, hit) {
  const diff = ((tk.might || 50) - (c.might || 50)) / 100,
    tir = 1 - Math.max(0, c.stam) / c.sta;
  return clamp(
    (FUMBLE.base + FUMBLE.str * diff + FUMBLE.tired * tir) * (hit ? HIT_MUL : 1) * (G.sky === 'rain' ? RAIN.fumble : 1),
    0.003,
    0.4
  );
}
/* Breaking a tackle: the carrier's strength against the tackler's TKL. The one who misses cannot bring the same man
   down again for MISS_TIME seconds. */
export const breakTackleChance = (c, d) => clamp(0.15 + (c.might - d.tkl) * 0.005, 0.03, 0.45);
export const MISS_TIME = 0.9;
/* The chance a juke beats a man who gets to him in the middle of it. Each man gets one go; if the juke fails he makes the tackle.
   The runner's JUK sets it, and each point of the tackler's TKL above or below JUKE_PAR takes away or adds half a point. */
const JUKE_PAR = 70;
export const jukeChance = (c, d) => clamp(0.2 + c.juk * 0.006 + (JUKE_PAR - d.tkl) * 0.005, 0.3, 0.85);
/* Stiff arm: the carrier's strength against the tackler's TKL again, at far better odds than a tackle broken by itself,
   but only against a man level with him or ahead, and worse against a hit. It costs STIFF_COST.
   The gamble: for STIFF_COOL he has no second arm and breaks no tackle, so it beats one man and leaves him open to the next. */
export const STIFF_TIME = 0.35, // s the arm stays out
  STIFF_COOL = 1.5, // s from putting it out until he is over it
  STIFF_MAX = 0.7,
  STIFF_HIT = 0.6, // share of the chance left against a big hit
  STIFF_SHOVE = 8; // px the beaten man is pushed away
export const stiffChance = (c, d, hit) => clamp(0.5 + (c.might - d.tkl) * 0.01, 0.2, STIFF_MAX) * (hit ? STIFF_HIT : 1);
export const canStiff = (c, d) => d.y - c.y <= Math.abs(d.x - c.x); // not from behind (the carrier runs up the field)
export const missed = (d, c, t) => d.missOn === c && d.missUntil > t;

/* Kicking. STR is how far (yards at full power), ACC how true. A swing over 80% of full power pulls the kick. */
export const kickRange = (k, kind) =>
  (30 + k.str * (kind === 'kickoff' ? 0.55 : kind === 'punt' ? 0.4 : 0.45)) * (G.sky === 'snow' ? SNOW.kick : 1);
export const kickPull = pwr => Math.max(0, pwr - 0.8) * 40; // degrees
export const kickSpread = k => 1 + (100 - k.acc) * 0.05; // how far off line the computer's kicker starts it, degrees
const longKick = D => 1 + Math.max(0, D - 25) / 25; // a longer field goal is struck less cleanly
export const powerSpread = k => 0.01 + (100 - k.acc) * 0.0008; // how unevenly he judges his power
/* A kick at the posts `D` yards away that carries `dist` yards, `deg` degrees off straight. */
export function kickResult(D, dist, deg) {
  const lat = Math.tan((deg * Math.PI) / 180) * D;
  return dist < D + 0.5 ? 'short' : Math.abs(lat) > 3.5 ? (lat < 0 ? 'left' : 'right') : 'good';
}
/* The computer's field goal or extra point: he swings to clear the bar with a few yards to spare. */
export function computerKick(k, D) {
  const max = kickRange(k, 'fg'),
    pwr = clamp((D + 6) / max + gauss() * powerSpread(k), 0.3, 1),
    deg = (Math.random() < 0.5 ? -1 : 1) * kickPull(pwr) + gauss() * kickSpread(k) * longKick(D);
  const blown = (drift(0.9 + D * 0.012) * (1 - KNOWS_WIND)) / PPY; // yards the wind takes it that he had not allowed for
  return kickResult(D, pwr * max, deg + (Math.atan(blown / D) * 180) / Math.PI);
}

/* A tackle: he leaves his feet for LUNGE_TIME seconds at LUNGE_PACE times his speed (tackle.js). */
export const LUNGE_TIME = 0.28,
  LUNGE_PACE = 1.6;

/* The defender's two actions, the same for the player's man and the computer's. Times are in seconds; DASH_SPEED multiplies his speed. */
export const DASH_SPEED = 2.3,
  JUMP_TIME = 0.55;
const DASH_TIME = 0.28,
  DASH_LOCK = 1.1,
  JUMP_LOCK = 0.9;
export function startDash(d, dx, dy) {
  const l = Math.hypot(dx, dy) || 1;
  d.stam -= HIT_COST;
  d.lunge = DASH_TIME;
  d.act = DASH_LOCK;
  d.ldx = dx / l;
  d.ldy = dy / l;
}
export function startJump(d) {
  d.jump = JUMP_TIME;
  d.act = JUMP_LOCK;
}

/* A bullet is a fast flat throw with a short reach: about 15 yards for a QB with 80 STR (a range of 332 px), more for a stronger arm and less for a weaker one. */
export const bulletMax = q => (15 * PPY * q.range) / 332;

export const tired = p => 1 - 0.5 * (1 - Math.max(0, p.stam) / p.sta);
/* The share of his top speed a defender has, the player's man and the computer's alike: less when tired, and less again while in the air. */
const JUMP_SLOW = 0.6;
export const defPace = d => tired(d) * (d.jump > 0 ? JUMP_SLOW : 1);

/* Quarterback runs. `legs` is how much of his coach's appetite for them a quarterback of this speed gets: next to nothing
   at 45, all of it at 80. `runRead` is how long a defender takes to see that the quarterback has taken off, in seconds:
   awareness decides it, a man watching the backfield in a zone sees it sooner, and one who has turned his back to run
   with his receiver sees it later. */
export const legs = q => clamp((q.spd - 42) / 38, 0, 1.2);
export const runRead = d => clamp(0.9 - d.awr * 0.0075, 0.15, 0.7) * (d.zone || d.deep ? 0.6 : d.turned ? 1.6 : 1);

/* Play action. The defender's awareness and coverage (awareness counts for more) are set against the back's overall
   rating (overall.js): the more he is feared, the more of them buy the fake handoff. The defender's awareness alone decides how long he
   goes on believing it, in seconds, give or take FAKE_SPREAD. */
const USUAL_BACK = 73; // an ordinary starting back: the fake works as well as the defender's ratings say
export const fakeOdds = (d, backOverall = USUAL_BACK) =>
  clamp((85 - (d.awr * 0.6 + d.cov * 0.4)) / 70 + (backOverall - USUAL_BACK) * 0.008, 0.05, 0.85);
export const fakeHold = p => clamp(1.4 - p.awr * 0.013, 0.25, 1.1);
export const FAKE_SPREAD = 0.2;

export function setRoute(p, wps, cont) {
  const pts = wps.map(([dx, dy]) => ({ x: clamp(p.sx + dx * PPY, 8, W - 8), y: p.sy - dy * PPY }));
  const l = pts[pts.length - 1];
  const show = [{ x: p.sx, y: p.sy }, ...pts];
  if (cont) {
    show.push({ x: l.x, y: l.y - 7 * PPY });
    pts.push({ x: l.x, y: l.y - 700 });
  }
  p.route = { pts, show, cont: !!cont };
}

export function routePos(r, t) {
  let x = r.x,
    y = r.y,
    rem = r.speed * t;
  if (r.scr) return { x: clamp(x + r.scr.x * rem, 8, W - 8), y: Math.max(2, y + r.scr.y * rem) }; // off his route, getting open
  const rt = r.route;
  if (!rt) return { x, y };
  for (let i = r.seg; i < rt.pts.length && rem > 0; i++) {
    const q = rt.pts[i],
      dx = q.x - x,
      dy = q.y - y,
      d = Math.hypot(dx, dy);
    if (d <= rem) {
      x = q.x;
      y = q.y;
      rem -= d;
    } else {
      x += (dx / d) * rem;
      y += (dy / d) * rem;
      rem = 0;
    }
  }
  return { x, y: Math.max(2, y) };
}

/* Where to throw it so that the ball and the receiver get there together. */
export function leadSpot(q, r, bullet) {
  let p = { x: r.x, y: r.y };
  for (let i = 0; i < 3; i++) p = routePos(r, airTime(Math.hypot(p.x - q.x, p.y - q.y), bullet));
  return p;
}

export function steer(p, speed, dt, inp) {
  p.x = clamp(p.x + inp.x * speed * dt, 0, W);
  p.y = clamp(p.y + inp.y * speed * dt, 2, WORLD_H);
}

const BLOCKED = 8; // px
export function followRoute(p, dt) {
  if (p.scr) {
    // off his route, getting open
    p.x = clamp(p.x + p.scr.x * p.speed * dt, 8, W - 8);
    p.y = Math.max(2, p.y + p.scr.y * p.speed * dt);
    return;
  }
  const r = p.route;
  if (!r) return;
  let rem = p.speed * dt;
  while (rem > 0 && p.seg < r.pts.length) {
    const t = r.pts[p.seg],
      dx = t.x - p.x,
      dy = t.y - p.y,
      d = Math.hypot(dx, dy);
    if (d > rem && d < BLOCKED && G.t - p.bumped < 0.1) {
      p.seg++; // somebody is standing on the spot: near enough
      continue;
    }
    if (d <= rem) {
      p.x = t.x;
      p.y = t.y;
      rem -= d;
      p.seg++;
    } else {
      p.x += (dx / d) * rem;
      p.y += (dy / d) * rem;
      rem = 0;
    }
  }
  p.y = Math.max(2, p.y);
}
