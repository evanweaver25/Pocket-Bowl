/* What type of player he is, and what that changes. A type is what he does best for his own level: his ratings are set against
   his position's, how good he is overall is taken out, and what still stands out names him. BALANCED when nothing does.
   In a franchise it is settled when he enters the league and never changes (people.js).

   A type can matter in three places:
   the call: his coach leans toward what suits him, as far as he is flexible (coaches.js);
   the job:  when he is on the field and where he lines up (jobs.js);
   the play: what he chooses to do when nobody is steering him, the `does` below. His ratings decide how it turns out. */
import { clamp } from './constants.js';
import { TEAMS } from './roster.js';

const RUSH = 0.2, // how often a defender near the ball carrier goes for the big hit, each time he thinks about it,
  RUSH_QB = 0.45; // and near the quarterback

/* An ordinary player's choices. A type lists only what it changes. */
const PLAIN = {
  // quarterback
  downfield: 0.1, // on a longer pass play, how much he likes a man further down the field, px of openness for each px
  nerve: 1, // how much extra room he wants before a long throw
  patience: 1, // how long he gives the longer routes
  scramble: 1, // how often he looks to run
  // receivers and backs: how much more open he looks to his own quarterback, px
  deep: 0,
  short: 0,
  wait: 0.8, // s after his read before the quarterback will look at him, for a back
  // ball carrier
  trust: 0.55, // the odds he wants before he stiff arms a man instead of juking him,
  alone: 60, // and no second man this close, px
  juke: 1, // how many of the men he meets he tries to juke,
  early: 14, // from how far off, px,
  fresh: 14, // and in the first moment after a catch
  cut: 0.3, // s he sticks with a cut before he can go back the other way
  // linemen
  climb: false, // on a run, with nobody to block, he goes on to the next man
  helps: false, // on a pass, with nobody to block, he helps the man beside him
  // defenders
  send: 2, // his share of the blitzes among those who could go
  hit: RUSH,
  sack: RUSH_QB,
  jump: 1, // how often he jumps for the ball
  held: 1, // how long a pass block holds him,
  stuck: 1, // and a run block
  bite: 1, // how easily he buys a fake handoff,
  pump: 1, // and a pump fake
  sees: 1, // how long he takes to see who has the ball
  range: 0 // px deeper a deep man stays; he breaks sooner for a long ball too
};

/* Each position's types: `fit` weighs what he must stand out in, `does` is what it changes on the field. */
const DEEP = { name: 'DEEP THREAT', tag: 'DP', fit: { spd: 1 }, does: { deep: 7 } },
  HAWK = { name: 'BALL HAWK', tag: 'BH', fit: { bsk: 1 }, does: { jump: 1.6, send: 1, pump: 1.6 } };
const LINE = [
  { name: 'MAULER', tag: 'MLR', fit: { str: 1 }, does: { climb: true } },
  { name: 'PROTECTOR', tag: 'PRO', fit: { blk: 1 }, does: { helps: true } }
];
const TYPES = {
  QB: [
    { name: 'GUNSLINGER', tag: 'GS', fit: { str: 1 }, does: { downfield: 0.16, nerve: 0.75 } },
    {
      name: 'FIELD GENERAL',
      tag: 'FG',
      fit: { acc: 0.5, awr: 0.5 },
      does: { patience: 1.3, nerve: 1.1, scramble: 0.6 }
    },
    { name: 'SCRAMBLER', tag: 'SC', fit: { spd: 1 }, does: { scramble: 1.5 } }
  ],
  RB: [
    { name: 'POWER', tag: 'PWR', fit: { str: 1 }, does: { trust: 0.45, alone: 35, juke: 0.6 } },
    { name: 'ELUSIVE', tag: 'ELU', fit: { juk: 0.6, spd: 0.4 }, does: { trust: 0.65, early: 17, cut: 0.2 } },
    { name: 'RECEIVING', tag: 'REC', fit: { cth: 1 }, does: { short: 10, wait: 0.4 } }
  ],
  WR: [
    DEEP,
    { name: 'POSSESSION', tag: 'POS', fit: { cth: 0.6, awr: 0.4 }, does: { short: 6 } },
    { name: 'PLAYMAKER', tag: 'PLY', fit: { juk: 1 }, does: { fresh: 22 } }
  ],
  TE: [
    { name: 'RECEIVING', tag: 'REC', fit: { cth: 0.7, spd: 0.3 }, does: {} },
    { name: 'BLOCKER', tag: 'BLK', fit: { blk: 1 }, does: { short: -5, deep: -5 } }
  ],
  LT: LINE,
  LG: LINE,
  C: LINE,
  RG: LINE,
  RT: LINE,
  DL: [
    { name: 'RUSHER', tag: 'RSH', fit: { prs: 1 }, does: { held: 0.88, stuck: 1.1, sees: 1.4 } },
    { name: 'RUN STUFFER', tag: 'STF', fit: { str: 0.5, tkl: 0.5 }, does: { held: 1.1, stuck: 0.85, sees: 0.6 } }
  ],
  LB: [
    { name: 'BLITZER', tag: 'BLZ', fit: { prs: 1 }, does: { send: 8, sack: 0.6 } },
    { name: 'COVERAGE', tag: 'COV', fit: { cov: 1 }, does: { send: 1, jump: 1.3 } },
    { name: 'RUN STOPPER', tag: 'RS', fit: { tkl: 1 }, does: { hit: 0.32, bite: 1.35, sees: 0.6 } }
  ],
  CB: [HAWK, { name: 'LOCKDOWN', tag: 'LCK', fit: { cov: 1 }, does: { jump: 0.8, hit: 0.12, send: 1, pump: 0.6 } }],
  S: [
    HAWK,
    { name: 'ENFORCER', tag: 'EN', fit: { tkl: 1 }, does: { hit: 0.32, sack: 0.55, send: 6 } },
    { name: 'CENTER FIELD', tag: 'CF', fit: { cov: 0.6, spd: 0.4 }, does: { send: 1, range: 6 } }
  ]
};
const PLAINLY = 0.43; // the share of today's players at each position whose ratings make them BALANCED; a few of them are given a type (roster.js)
const BALANCED = { name: 'BALANCED', does: {} };

/* The average and spread of each rating at each position, and how much he must stand out there. */
let NORMS = null;
const groupOf = pos => (TYPES[pos] === LINE ? 'OL' : pos);
function measure() {
  if (NORMS) return;
  NORMS = {};
  const all = Object.values(TEAMS).flatMap(t => [t.qb, ...t.skill, ...t.bench, ...t.ol, ...t.def]);
  for (const pos in TYPES) {
    const group = groupOf(pos);
    if (NORMS[group]) continue;
    const at = all.filter(p => groupOf(p.pos) === group),
      norm = (NORMS[group] = { keys: {}, enough: 0 });
    for (const k of new Set(TYPES[pos].flatMap(t => Object.keys(t.fit)))) {
      const mean = at.reduce((sum, p) => sum + p[k], 0) / at.length;
      norm.keys[k] = { mean, sd: Math.sqrt(at.reduce((sum, p) => sum + (p[k] - mean) ** 2, 0) / at.length) || 1 };
    }
    const most = at.map(p => best(p).most).sort((a, b) => a - b);
    norm.enough = most[Math.round(most.length * PLAINLY)];
  }
}
/* The type he fits best, and how far that stands out from the rest of him. */
function best(p) {
  const { keys } = NORMS[groupOf(p.pos)],
    over = Object.fromEntries(Object.entries(keys).map(([k, { mean, sd }]) => [k, (p[k] - mean) / sd])),
    level = Object.values(over).reduce((a, b) => a + b, 0) / Object.keys(over).length;
  let most = -9,
    type = null;
  for (const t of TYPES[p.pos]) {
    const fit = Object.entries(t.fit).reduce((sum, [k, w]) => sum + w * (over[k] - level), 0);
    if (fit > most) [most, type] = [fit, t];
  }
  return { most, type };
}
/* What his ratings make him. */
export function typeFrom(p) {
  if (!TYPES[p.pos]) return null;
  measure();
  const { most, type } = best(p);
  return most >= NORMS[groupOf(p.pos)].enough ? type : BALANCED;
}
/* His type: the one he came into the league with, or what his ratings make him. A kicker has none. */
export const archetype = p =>
  p.type && TYPES[p.pos] ? TYPES[p.pos].find(t => t.name === p.type) || BALANCED : typeFrom(p);
export const is = (p, name) => !!p && archetype(p)?.name === name;
/* Everything he does more or less of. */
export const habits = p => ({ ...PLAIN, ...(archetype(p) || BALANCED).does });

/* His share of the blitzes: what kind he is, and among equals the better pass rusher. */
export const sendWeight = p => p.habit.send * Math.pow(p.prs / 70, 6);

/* A coach's rate, moved toward what his man does best, as far as the coach is flexible and never by more than MOST. */
const MOST = 0.1;
export const nudge = (rate, flex, lean) => clamp(rate + clamp(rate * flex * lean, -MOST, MOST), 0, 1);
/* Whether a type pulls the calls: 1 or 0. */
export const pull = (p, name) => (is(p, name) ? 1 : 0);
const BRINGS = { BLITZER: 1, ENFORCER: 0.5 };
export const blitzPull = (def, role) =>
  Math.max(0, ...def.filter(p => p.pos === role).map(p => BRINGS[archetype(p).name] || 0));
