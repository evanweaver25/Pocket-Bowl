/* The coaches: how each likes to attack and to defend. A team names its coach in roster.js; in a franchise it can change
   (franchise.js), and the coaches no team names there start without a job. The computer's offense and both defenses are called from here.

   run     share of runs on 1st down (other downs move up or down from it)
   qbRun   share of his run calls that go to the quarterback, and
   scramble  share of pass plays on which the quarterback takes off. Both are scaled by the quarterback's SPD
   action  share of early passes that are play action, if not the usual, which grows with `run`
   depth   how much he likes short, medium and deep passes (1 = ordinary)
   sets    how often he lines up in each formation
   baseFront  how his base package lines up, '4-3' or '3-4', and
   goalFront  his goal line package, '6-2' or '5-3' (calls.js)
   nickel  how often he brings in the nickel against three receivers
   dime    how often he goes to dime against four receivers (more often against five); otherwise nickel
   man     share of man coverage; the rest is zone
   single  how much he likes calls with one safety deep (Cover 1 and 3) over two or four
   goal    his favorite man call on the goal line
   blitz   how often he sends an extra man, and `send` the positions he may send
   fake    how often one of those only shows blitz, and drops back at the snap
   flex    how far he bends his calls to what his players do best (0 not at all, 1 fully; archetypes.js) */
import { blitzPull, is, nudge, pull } from './archetypes.js';
import { clamp } from './constants.js';
import { legs } from './players.js';

export const COACHES = {
  calloway: {
    name: 'ROY CALLOWAY',
    style: 'MIX IT UP',
    about: 'RUNS AND PASSES EVENLY FROM EVERY FORMATION. PLAYS MAN AND BLITZES NOW AND THEN.',
    run: 0.5,
    qbRun: 0.1,
    scramble: 0.08,
    depth: { SHORT: 1, MEDIUM: 1.1, DEEP: 1.1 },
    sets: { '5wr': 1, '4wr': 2, '3wr': 4, '2te': 2, '2rb': 1 },
    baseFront: '4-3',
    goalFront: '6-2',
    nickel: 0.3,
    dime: 0.3,
    man: 0.65,
    single: 0.5,
    goal: 'lock',
    blitz: 0.2,
    fake: 0.12,
    flex: 0.5,
    send: [['LB'], ['CB'], ['S']]
  },
  harlow: {
    name: 'DEX HARLOW',
    style: 'AIR IT OUT',
    about: 'THROWS ON MOST DOWNS WITH 3 OR 4 RECEIVERS. BRINGS EXTRA DEFENSIVE BACKS AND SELDOM BLITZES.',
    run: 0.38,
    qbRun: 0,
    scramble: 0.04,
    depth: { SHORT: 1, MEDIUM: 1.15, DEEP: 1.1 },
    sets: { '5wr': 1, '4wr': 4, '3wr': 5 },
    baseFront: '4-3',
    goalFront: '6-2',
    nickel: 0.5,
    dime: 0.35,
    man: 0.5,
    single: 0.35,
    goal: 'edge',
    blitz: 0.12,
    fake: 0.08,
    flex: 0.4,
    send: [['LB']]
  },
  grimes: {
    name: 'MACK GRIMES',
    style: 'SMASHMOUTH',
    about: 'RUNS AGAIN AND AGAIN BEHIND TIGHT ENDS AND EXTRA BACKS. STAYS BIG ON DEFENSE AND PLAYS ZONE.',
    run: 0.72,
    qbRun: 0.05,
    scramble: 0.05,
    depth: { SHORT: 1.4, MEDIUM: 1, DEEP: 0.6 },
    sets: { '3wr': 2, '2te': 5, '2rb': 3 },
    baseFront: '4-3',
    goalFront: '6-2',
    nickel: 0.15,
    dime: 0.15,
    man: 0.2,
    single: 0.55,
    goal: 'gap',
    blitz: 0.15,
    fake: 0.05,
    flex: 0.6,
    send: [['LB']]
  },
  bigsby: {
    name: 'HAL BIGSBY',
    style: 'PLAY IT SAFE',
    about: 'RUNS FIRST AND THROWS SHORT. KEEPS TWO SAFETIES DEEP AND SELDOM BLITZES.',
    run: 0.6,
    qbRun: 0.05,
    scramble: 0.1,
    depth: { SHORT: 1.7, MEDIUM: 0.8, DEEP: 0.35 },
    sets: { '4wr': 1, '3wr': 6, '2te': 3, '2rb': 1 },
    baseFront: '4-3',
    goalFront: '6-2',
    nickel: 0.35,
    dime: 0.25,
    man: 0.25,
    single: 0.2,
    goal: 'lock',
    blitz: 0.08,
    fake: 0.05,
    flex: 0.2,
    send: [['LB']]
  },
  strand: {
    name: 'VIVIAN STRAND',
    style: 'SHUT IT DOWN',
    about: 'RUNS AND THROWS SHORT. FILLS THE FIELD WITH DEFENSIVE BACKS IN TIGHT MAN COVERAGE.',
    run: 0.55,
    qbRun: 0.05,
    scramble: 0.05,
    depth: { SHORT: 1.7, MEDIUM: 0.85, DEEP: 0.45 },
    sets: { '4wr': 1, '3wr': 5, '2te': 3, '2rb': 1 },
    baseFront: '4-3',
    goalFront: '6-2',
    nickel: 0.7,
    dime: 0.6,
    man: 0.8,
    single: 0.35,
    goal: 'lock',
    blitz: 0.05,
    fake: 0.08,
    flex: 0.3,
    send: [['LB']]
  },
  vollmer: {
    name: 'RICK VOLLMER',
    style: 'GO DEEP',
    about: 'SPREADS THE FIELD AND THROWS LONG. MIXES COVERAGES AND BLITZES NOW AND THEN.',
    run: 0.35,
    qbRun: 0.2,
    scramble: 0.12,
    depth: { SHORT: 0.7, MEDIUM: 1, DEEP: 2.2 },
    sets: { '5wr': 4, '4wr': 5, '3wr': 2 },
    baseFront: '4-3',
    goalFront: '6-2',
    nickel: 0.4,
    dime: 0.35,
    man: 0.5,
    single: 0.45,
    goal: 'edge',
    blitz: 0.2,
    fake: 0.12,
    flex: 0.7,
    send: [['LB'], ['CB']]
  },
  demarco: {
    name: 'SAL DEMARCO',
    style: 'BRING HEAT',
    about: 'RUNS AND PASSES EVENLY. BLITZES FROM EVERYWHERE OUT OF A 3-4 WITH MAN COVERAGE BEHIND IT.',
    run: 0.5,
    qbRun: 0.12,
    scramble: 0.1,
    depth: { SHORT: 1, MEDIUM: 1, DEEP: 1 },
    sets: { '4wr': 2, '3wr': 4, '2te': 2, '2rb': 1 },
    baseFront: '3-4',
    goalFront: '6-2',
    nickel: 0.25,
    dime: 0.2,
    man: 0.85,
    single: 0.75,
    goal: 'edge',
    blitz: 0.4,
    fake: 0.2,
    flex: 0.5,
    send: [['LB'], ['S'], ['CB']]
  },
  prior: {
    name: 'HELEN PRIOR',
    style: 'DEATH BY INCHES',
    about: 'THROWS SHORT AND MEDIUM WITH 2 TIGHT ENDS. SITS IN ZONE AND ALMOST NEVER BLITZES.',
    run: 0.4,
    qbRun: 0,
    scramble: 0.03,
    depth: { SHORT: 1.5, MEDIUM: 1.35, DEEP: 0.3 },
    sets: { '4wr': 1, '3wr': 3, '2te': 6 },
    baseFront: '4-3',
    goalFront: '6-2',
    nickel: 0.4,
    dime: 0.35,
    man: 0.15,
    single: 0.25,
    goal: 'gap',
    blitz: 0.02,
    fake: 0.12,
    flex: 0.3,
    send: [['LB']]
  },
  tolliver: {
    name: 'WES TOLLIVER',
    style: 'RUN THE OPTION',
    about: 'RUNS THE QUARTERBACK AND OFTEN USES TWO BACKS. PLAYS A LITTLE OF EVERYTHING ON DEFENSE.',
    run: 0.5,
    qbRun: 0.45,
    scramble: 0.18,
    depth: { SHORT: 1.2, MEDIUM: 1, DEEP: 0.9 },
    sets: { '4wr': 1, '3wr': 3, '2te': 1, '2rb': 5 },
    baseFront: '4-3',
    goalFront: '6-2',
    nickel: 0.3,
    dime: 0.25,
    man: 0.45,
    single: 0.5,
    goal: 'edge',
    blitz: 0.18,
    fake: 0.1,
    flex: 0.5,
    send: [['LB'], ['S']]
  },
  lindqvist: {
    name: 'INGRID LINDQVIST',
    style: 'TWIN TOWERS',
    about: 'LIVES IN 2 TIGHT ENDS AND SELLS PLAY ACTION. STAYS BIG ON DEFENSE AND PLAYS MAN.',
    run: 0.52,
    qbRun: 0.03,
    scramble: 0.05,
    action: 0.45,
    depth: { SHORT: 1.4, MEDIUM: 1.2, DEEP: 0.6 },
    sets: { '3wr': 1, '2te': 8, '2rb': 1 },
    baseFront: '4-3',
    goalFront: '6-2',
    nickel: 0.15,
    dime: 0.2,
    man: 0.65,
    single: 0.6,
    goal: 'gap',
    blitz: 0.15,
    fake: 0.08,
    flex: 0.4,
    send: [['LB']]
  },
  okafor: {
    name: 'JUNE OKAFOR',
    style: 'SPREAD AND RUN',
    about: 'SPREADS 4 RECEIVERS TO THROW, THEN RUNS AT THE GAPS. MATCHES WITH NICKEL ON DEFENSE.',
    run: 0.6,
    qbRun: 0.18,
    scramble: 0.12,
    depth: { SHORT: 1.2, MEDIUM: 1.1, DEEP: 1 },
    sets: { '5wr': 1, '4wr': 6, '3wr': 4 },
    baseFront: '4-3',
    goalFront: '6-2',
    nickel: 0.6,
    dime: 0.3,
    man: 0.5,
    single: 0.55,
    goal: 'edge',
    blitz: 0.15,
    fake: 0.1,
    flex: 0.5,
    send: [['LB'], ['CB']]
  },
  castellan: {
    name: 'OTTO CASTELLAN',
    style: 'SMOKE AND MIRRORS',
    about: 'RUNS AND PASSES EVENLY. SHOWS BLITZ FROM A 3-4, THEN DROPS INTO ZONE.',
    run: 0.48,
    qbRun: 0.05,
    scramble: 0.06,
    depth: { SHORT: 1.1, MEDIUM: 1.2, DEEP: 0.8 },
    sets: { '4wr': 2, '3wr': 5, '2te': 2 },
    baseFront: '3-4',
    goalFront: '5-3',
    nickel: 0.35,
    dime: 0.35,
    man: 0.12,
    single: 0.35,
    goal: 'lock',
    blitz: 0.1,
    fake: 0.45,
    flex: 0.4,
    send: [['LB'], ['S'], ['CB']]
  },
  raines: {
    name: 'DELLA RAINES',
    style: 'HIT AND HIDE',
    about: 'LEANS TOWARD THE PASS. BLITZES OFTEN, WITH ZONE BEHIND IT.',
    run: 0.42,
    qbRun: 0.08,
    scramble: 0.08,
    depth: { SHORT: 1, MEDIUM: 1.2, DEEP: 1.2 },
    sets: { '5wr': 1, '4wr': 2, '3wr': 5, '2te': 1 },
    baseFront: '4-3',
    goalFront: '6-2',
    nickel: 0.4,
    dime: 0.3,
    man: 0.18,
    single: 0.35,
    goal: 'edge',
    blitz: 0.32,
    fake: 0.12,
    flex: 0.5,
    send: [['LB'], ['CB'], ['S']]
  },
  whittaker: {
    name: 'SAM WHITTAKER',
    style: 'FIT THE ROSTER',
    about: 'HAS NO STRONG HABITS. LEANS HARDEST ON WHATEVER THE PLAYERS DO BEST.',
    run: 0.5,
    qbRun: 0.14,
    scramble: 0.1,
    depth: { SHORT: 1, MEDIUM: 1, DEEP: 1 },
    sets: { '5wr': 1, '4wr': 2, '3wr': 3, '2te': 2, '2rb': 1 },
    baseFront: '4-3',
    goalFront: '6-2',
    nickel: 0.4,
    dime: 0.35,
    man: 0.5,
    single: 0.5,
    goal: 'lock',
    blitz: 0.2,
    fake: 0.12,
    flex: 1,
    send: [['LB'], ['CB'], ['S']]
  },
  okonkwo: {
    name: 'GRACE OKONKWO',
    style: 'SELL THE FAKE',
    about: 'RUNS JUST ENOUGH TO MAKE PLAY ACTION WORK, THEN THROWS DEEP. ONE SAFETY BACK AND ZONE ON DEFENSE.',
    run: 0.56,
    qbRun: 0.04,
    scramble: 0.08,
    action: 0.6,
    depth: { SHORT: 0.8, MEDIUM: 1, DEEP: 1.6 },
    sets: { '3wr': 6, '2te': 2, '2rb': 2 },
    baseFront: '4-3',
    goalFront: '5-3',
    nickel: 0.3,
    dime: 0.25,
    man: 0.22,
    single: 0.8,
    goal: 'gap',
    blitz: 0.16,
    fake: 0.1,
    flex: 0.4,
    send: [['LB'], ['S']]
  },
  marchand: {
    name: 'THEO MARCHAND',
    style: 'EMPTY SETS',
    about: 'SENDS 4 OR 5 RECEIVERS OUT AND THROWS IT QUICK. LIVES IN DIME WITH TWO SAFETIES DEEP.',
    run: 0.3,
    qbRun: 0.2,
    scramble: 0.1,
    depth: { SHORT: 1.7, MEDIUM: 1, DEEP: 0.4 },
    sets: { '5wr': 5, '4wr': 4, '3wr': 2 },
    baseFront: '4-3',
    goalFront: '6-2',
    nickel: 0.65,
    dime: 0.75,
    man: 0.4,
    single: 0.15,
    goal: 'lock',
    blitz: 0.08,
    fake: 0.15,
    flex: 0.3,
    send: [['CB'], ['LB']]
  },
  dragan: {
    name: 'BRUNO DRAGAN',
    style: 'BULLY BALL',
    about: 'TWO BACKS AND A CLOUD OF DUST. MAN COVERAGE OUT OF A 3-4, AND THE LINEBACKERS KEEP COMING.',
    run: 0.66,
    qbRun: 0.02,
    scramble: 0.03,
    depth: { SHORT: 1.1, MEDIUM: 1.1, DEEP: 0.8 },
    sets: { '3wr': 2, '2te': 2, '2rb': 6 },
    baseFront: '3-4',
    goalFront: '5-3',
    nickel: 0.1,
    dime: 0.1,
    man: 0.75,
    single: 0.8,
    goal: 'gap',
    blitz: 0.34,
    fake: 0.05,
    flex: 0.5,
    send: [['LB']]
  },
  ferreira: {
    name: 'LUZ FERREIRA',
    style: 'KEEP THEM GUESSING',
    about:
      'LINES UP IN EVERY FORMATION AND LEANS ON MEDIUM THROWS. SWITCHES COVERAGES AND SHOWS BLITZES THAT NEVER COME.',
    run: 0.46,
    qbRun: 0.12,
    scramble: 0.12,
    action: 0.3,
    depth: { SHORT: 0.8, MEDIUM: 1.6, DEEP: 0.8 },
    sets: { '5wr': 2, '4wr': 2, '3wr': 2, '2te': 2, '2rb': 2 },
    baseFront: '3-4',
    goalFront: '6-2',
    nickel: 0.45,
    dime: 0.45,
    man: 0.5,
    single: 0.5,
    goal: 'edge',
    blitz: 0.22,
    fake: 0.35,
    flex: 0.2,
    send: [['S'], ['CB'], ['LB']]
  }
};

/* One of the keys of `weights`, chosen by r (0 to 1) in proportion to their values. */
function weighted(weights, r = Math.random()) {
  const list = Object.entries(weights);
  let left = r * list.reduce((sum, [, w]) => sum + w, 0);
  for (const [key, w] of list) if ((left -= w) < 0) return key;
  return list[list.length - 1][0];
}

/* How passes split by situation before the coach's taste is applied. */
const SPLIT = {
  short: { SHORT: 1, MEDIUM: 0, DEEP: 0 },
  long: { SHORT: 0.32, MEDIUM: 0.43, DEEP: 0.25 },
  first: { SHORT: 0.56, MEDIUM: 0.29, DEEP: 0.15 },
  other: { SHORT: 0.43, MEDIUM: 0.36, DEEP: 0.21 }
};
const passWeights = (coach, when) =>
  Object.fromEntries(Object.entries(SPLIT[when]).map(([tag, w]) => [tag, w * coach.depth[tag]]));

/* How his passes split on an ordinary down, as shares of 1. */
export function passShares(coach) {
  const w = passWeights(coach, 'other'),
    all = w.SHORT + w.MEDIUM + w.DEEP;
  return { SHORT: w.SHORT / all, MEDIUM: w.MEDIUM / all, DEEP: w.DEEP / all };
}
export const playAction = coach => coach.action ?? 0.08 + coach.run * 0.25;

/* His men talk him into a few more of what suits them: the share of `tag` moves, the others keep their balance. */
function more(w, tag, coach, lean) {
  const all = Object.values(w).reduce((a, b) => a + b, 0),
    share = (w[tag] || 0) / all,
    want = Math.min(0.99, nudge(share, coach.flex, lean));
  return want === share ? w : { ...w, [tag]: ((all - w[tag]) * want) / (1 - want) };
}
/* A big arm: deep passes. A field general: medium ones. */
const passes = (w, coach, qb) =>
  w.DEEP && is(qb, 'GUNSLINGER')
    ? more(w, 'DEEP', coach, 1)
    : w.MEDIUM && is(qb, 'FIELD GENERAL')
      ? more(w, 'MEDIUM', coach, 1)
      : w;
/* A blocking tight end: more sets with two of them, from a coach who uses them. A receiving one: fewer sets without any. */
function favorites(coach, end) {
  if (is(end, 'BLOCKER') && coach.sets['2te']) return more(coach.sets, '2te', coach, 1);
  if (!is(end, 'RECEIVING') || !coach.sets['5wr']) return coach.sets;
  const all = Object.values(coach.sets).reduce((a, b) => a + b, 0),
    none = coach.sets['5wr'] / all,
    want = 1 - nudge(1 - none, coach.flex, 1);
  return { ...coach.sets, '5wr': ((all - coach.sets['5wr']) * want) / (1 - want) };
}
/* Which run or short pass it is, out of those `can` be called: a power back brings more dives, an elusive one more sweeps and
   draws, a receiving one more screens. A sweep or a counter goes behind the maulers when one side has more of them. */
export function whichPlay(coach, tag, can, back, line) {
  const named = part => can.filter(n => n.includes(part)),
    even = Object.fromEntries(can.map(n => [n, 1]));
  if (tag === 'SHORT' && is(back, 'RECEIVING') && can.includes('RB SCREEN'))
    return weighted(more(even, 'RB SCREEN', coach, 1));
  if (tag !== 'RUN' && !(tag === 'QB' && can.length > 1)) return weighted(even); // a sneak is the only one of its kind
  const kind = Object.fromEntries(['DIVE', 'SWEEP', 'DRAW', 'COUNTER'].map(k => [k, named(k).length]));
  let w = kind;
  if (tag === 'RUN' && is(back, 'POWER')) w = more(kind, 'DIVE', coach, 1);
  if (tag === 'RUN' && is(back, 'ELUSIVE')) {
    const less = 1 - nudge(1 - kind.DIVE / can.length, coach.flex, 1);
    w = { ...kind, DIVE: ((can.length - kind.DIVE) * less) / (1 - less) };
  }
  const pick = weighted(w);
  if (pick !== 'SWEEP' && pick !== 'COUNTER') return named(pick)[0];
  const count = pos => line.filter(p => pos.includes(p.pos) && is(p, 'MAULER')).length,
    side = Math.sign(count(['RG', 'RT']) - count(['LT', 'LG'])) || (Math.random() < 0.5 ? -1 : 1);
  return named(pick + (side < 0 ? ' LEFT' : ' RIGHT'))[0];
}

const SITTING = 0.85; // the share of runs of a team that only wants the clock to run out
const runs = (share, hurry, sit) => share * (1 - hurry) + Math.max(0, SITTING - share) * sit;

/* The kind of play and the formation for this down and distance. A handoff only comes from a formation with a running
   back; a quarterback run comes from any. With a yard to go the quarterback run is a sneak, which takes no speed.
   `drill` (defense only practice) settles the kind of play: RUN, PASS, P-ACT or QB. The last argument is what the clock asks
   of him (late.js). */
export function offCall(
  coach,
  qb,
  end,
  down,
  toGo,
  toGoal,
  hasBack,
  drill = '',
  { hurry = 0, sit = 0, heave = false } = {}
) {
  const likesBest = favorites(coach, end);
  const when = toGo <= 2 ? 'short' : toGo >= 8 && down >= 2 ? 'long' : down === 1 ? 'first' : 'other';
  const scale = { short: 1.1, long: 0.22, first: 1, other: 0.55 }[when];
  const run = drill
    ? drill === 'RUN' || drill === 'QB'
    : Math.random() < runs(clamp(coach.run * scale, 0, 0.9), hurry, sit);
  const w = passes(passWeights(coach, when), coach, qb),
    all = w.SHORT + w.MEDIUM + w.DEEP; // in a hurry he gives up some of the short ones for deep ones
  let tag = run
    ? 'RUN'
    : heave
      ? 'DEEP'
      : weighted({ ...w, SHORT: w.SHORT * (1 - hurry / 2), DEEP: w.DEEP + (hurry * all) / 4 });
  if (toGoal < 8 && tag === 'DEEP') tag = 'MEDIUM';
  const sneak = toGo <= 1;
  if (
    run &&
    (drill
      ? drill === 'QB'
      : Math.random() < (sneak ? coach.qbRun : nudge(coach.qbRun * legs(qb), coach.flex, pull(qb, 'SCRAMBLER'))))
  )
    return { tag: 'QB', sneak, form: weighted(likesBest) };
  const sets = Object.entries(likesBest).filter(([id]) => !(run || drill === 'P-ACT') || hasBack(id));
  return { tag, form: weighted(Object.fromEntries(sets)) };
}

/* How often he sends out each package against `wr` receivers. The goal line comes out near his own goal, and now and then
   with a yard to go, but seldom against a field full of receivers. */
function packages(coach, { wr, toGoal, short }) {
  const goal = toGoal <= 3 ? (wr > 3 ? 0.25 : 0.85) : wr > 3 ? 0 : toGoal <= 5 ? 0.4 : short ? 0.35 : 0,
    dime = wr >= 4 ? coach.dime + (wr === 5 ? 0.25 : 0) : wr === 3 ? 0.07 : 0,
    nickel = wr >= 4 ? (1 - dime) * 0.85 : wr === 3 ? coach.nickel : 0.15,
    rest = 1 - goal;
  return { goal, dime: dime * rest, nickel: nickel * rest, base: (1 - dime - nickel) * rest };
}

/* What he likes in each package, first in man and then in zone. `one` is his share of calls with a single deep safety; when
   they need a lot of yards or time is short, he leans to those with more men deep. */
function likes(coach, pkg, man, long) {
  const one = coach.single * (long ? 0.6 : 1),
    two = 1 - one,
    four = long ? 0.75 : 0.45; // Cover 4 rather than Cover 2 or 6
  if (pkg === 'goal') return man ? { lock: 1, gap: 1, edge: 1, [coach.goal]: 2 } : { wall: 1 };
  if (man) return pkg === 'base' ? { c1: 1 } : { robber: one, man2: two };
  if (pkg === 'base') return { c3: one, c4: two * four, c2: two * (1 - four) };
  return pkg === 'nickel' ? { c3: one, c4: two } : { c4: four, c6: 1 - four };
}

/* The defense he sends out in this situation (setup.js). The dice are rolled once a play, so changing plays within a
   formation gets the same answer. `def` is his defense: a blitzer among the men he sends brings more blitzes. */
export function defCall(coach, when, dice, def) {
  const pkg = weighted(packages(coach, when), dice[0]),
    [corner] = def.filter(p => p.pos === 'CB'),
    deep = def.some(p => is(p, 'CENTER FIELD')),
    // a lockdown corner is an argument for man, a ball hawk for zone, and a center fielder for one man deep
    inMan = is(corner, 'BALL HAWK')
      ? 1 - nudge(1 - coach.man, coach.flex, 1)
      : nudge(coach.man, coach.flex, pull(corner, 'LOCKDOWN')),
    man = dice[1] < inMan,
    call = weighted(
      likes({ ...coach, single: nudge(coach.single, coach.flex, +deep) }, pkg, man, when.long),
      man ? dice[1] / inMan : (dice[1] - inMan) / (1 - inMan)
    ),
    who = coach.send[Math.floor(dice[3] * coach.send.length)],
    rate = nudge(coach.blitz, coach.flex, Math.max(...who.map(role => blitzPull(def, role)))),
    comes = dice[2] < rate,
    shows = !comes && dice[2] < rate + coach.fake;
  return { pkg, call, blitz: comes ? who : [], fake: shows ? who : [] };
}

/* His tendencies in words, as [label, value] rows. */
export function describe(coach) {
  const pct = v => Math.round(v * 100) + '%',
    w = passShares(coach);
  const SETS = { '5wr': 'EMPTY, 5 WIDE', '4wr': '4 WR', '3wr': '3 WR', '2te': '2 TIGHT ENDS', '2rb': '2 BACKS' };
  return [
    ['1ST DOWN', 'RUN ' + pct(coach.run) + '  PASS ' + pct(1 - coach.run)],
    ['QB RUNS', pct(coach.qbRun) + ' OF RUNS'],
    ['SCRAMBLES', pct(coach.scramble) + ' OF PASSES'],
    ['PASSES', 'SHORT ' + pct(w.SHORT) + '  MID ' + pct(w.MEDIUM) + '  DEEP ' + pct(w.DEEP)],
    ['PLAY ACTION', pct(playAction(coach)) + ' OF EARLY PASSES'],
    ['LIKES', SETS[favoriteSet(coach)]],
    ['BASE', coach.baseFront + ', GOAL LINE ' + coach.goalFront + '\nNICKEL VS 3 WR ' + pct(coach.nickel)],
    ['VS 4+ WR', 'DIME ' + pct(coach.dime) + ', ELSE MOSTLY NICKEL'],
    ['COVERAGE', 'MAN ' + pct(coach.man) + '  ZONE ' + pct(1 - coach.man) + '\nONE SAFETY DEEP ' + pct(coach.single)],
    ['BLITZ', pct(coach.blitz) + ' (' + coach.send.map(s => s.join('+')).join(', ') + ')\nFAKES IT ' + pct(coach.fake)],
    ['ADAPTS', (coach.flex >= 0.6 ? 'A LOT' : coach.flex >= 0.4 ? 'SOME' : 'A LITTLE') + ' TO THE PLAYERS']
  ];
}

/* His most used formation: the one your play menu opens on. */
export const favoriteSet = coach => Object.entries(coach.sets).sort((a, b) => b[1] - a[1])[0][0];
