/* What kind of player he is. Ratings decide whether something works and how fast; the archetype decides how often he tries it.
   It is worked out from his ratings as they stand, set against the ratings his position shipped with, so changing one on the
   roster screen can change it at once.

   Who decides what: the coach decides what is called, and leans toward his players as far as he is flexible (nudge);
   the archetype decides who does it and what he chooses during the play; the ratings decide how it turns out. */
import { clamp } from './constants.js';
import { TEAMS } from './roster.js';

const RUSH = 0.2, // how often a defender near the ball carrier goes for the big hit, each time he thinks about it,
  RUSH_QB = 0.45; // and near the quarterback

/* An ordinary player's choices. An archetype lists only what it changes. */
const PLAIN = {
  lean: 0, // how strongly he pulls his coach toward what he does best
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
  // defenders
  send: 2, // his share of the blitzes among those who could go
  hit: RUSH,
  sack: RUSH_QB,
  jump: 1 // how often he jumps for the ball
};

/* Each position's types: `fit` weighs the ratings that make him one, `does` is what it changes. */
const COVER = [
  { name: 'BALL HAWK', tag: 'BH', fit: { bsk: 0.7, spd: 0.3 }, does: { jump: 1.6, send: 1 } },
  { name: 'LOCKDOWN', tag: 'LCK', fit: { cov: 1 }, does: { jump: 0.8, hit: 0.12, send: 1 } },
  { name: 'ENFORCER', tag: 'EN', fit: { tkl: 1 }, does: { hit: 0.32, sack: 0.55, send: 6, lean: 0.5 } }
];
const CATCHER = [
  { name: 'DEEP THREAT', tag: 'DP', fit: { spd: 1 }, does: { deep: 7 } },
  { name: 'POSSESSION', tag: 'POS', fit: { cth: 0.6, awr: 0.4 }, does: { short: 6 } }
];
const TYPES = {
  QB: [
    {
      name: 'GUNSLINGER',
      tag: 'GS',
      fit: { str: 1, acc: -0.6, awr: -0.4 },
      does: { lean: 1, downfield: 0.16, nerve: 0.75 }
    },
    {
      name: 'FIELD GENERAL',
      tag: 'FG',
      fit: { acc: 0.5, awr: 0.5 },
      does: { patience: 1.3, nerve: 1.1, scramble: 0.6 }
    },
    { name: 'SCRAMBLER', tag: 'SC', fit: { spd: 1, awr: -0.3 }, does: { lean: 1, scramble: 1.5 } }
  ],
  RB: [
    { name: 'POWER', tag: 'PWR', fit: { str: 1 }, does: { trust: 0.45, alone: 35 } },
    { name: 'ELUSIVE', tag: 'ELU', fit: { juk: 0.7, spd: 0.3 }, does: { trust: 0.65 } },
    { name: 'RECEIVING', tag: 'REC', fit: { cth: 1, juk: -0.5 }, does: { short: 10, wait: 0.4 } }
  ],
  WR: CATCHER,
  TE: [...CATCHER, { name: 'BLOCKER', tag: 'BLK', fit: { blk: 0.7, str: 0.3 }, does: { short: -5, deep: -5 } }],
  LB: [
    { name: 'BLITZER', tag: 'BLZ', fit: { prs: 1 }, does: { send: 8, sack: 0.6, lean: 1 } },
    { name: 'COVERAGE', tag: 'COV', fit: { cov: 1 }, does: { send: 1, jump: 1.3 } },
    { name: 'RUN STOPPER', tag: 'RS', fit: { tkl: 1 }, does: { hit: 0.32 } }
  ],
  CB: COVER,
  S: COVER
};
const STANDS_OUT = 0.5; // how far above his position he must be, in standard deviations

/* The average and spread of each rating at each position, as shipped: edits.js has it measured before it changes any rating. */
let NORMS = null;
export function measure() {
  if (NORMS) return;
  NORMS = {};
  for (const pos in TYPES) {
    const at = Object.values(TEAMS)
      .flatMap(t => [t.qb, ...t.skill, ...t.bench, ...t.def])
      .filter(p => p.pos === pos);
    NORMS[pos] = Object.fromEntries(
      [...new Set(TYPES[pos].flatMap(t => Object.keys(t.fit)))].map(k => {
        const mean = at.reduce((sum, p) => sum + p[k], 0) / at.length;
        return [k, { mean, sd: Math.sqrt(at.reduce((sum, p) => sum + (p[k] - mean) ** 2, 0) / at.length) || 1 }];
      })
    );
  }
}
const BALANCED = { name: 'BALANCED', does: {} };
/* The type he fits best. Linemen and kickers have none: they have no such choices to make. */
export function archetype(p) {
  const types = TYPES[p.pos];
  if (!types) return null;
  measure();
  let best = BALANCED,
    most = STANDS_OUT;
  for (const t of types) {
    const fit = Object.entries(t.fit).reduce(
      (sum, [k, w]) => sum + (w * (p[k] - NORMS[p.pos][k].mean)) / NORMS[p.pos][k].sd,
      0
    );
    if (fit > most) {
      most = fit;
      best = t;
    }
  }
  return best;
}
/* Everything he does more or less of. */
export const habits = p => ({ ...PLAIN, ...(archetype(p) || BALANCED).does });

/* His share of the blitzes: what kind he is, and among equals the better pass rusher. */
export const sendWeight = p => p.habit.send * Math.pow(p.prs / 70, 6);

/* A coach's rate, moved toward what his man does best, as far as the coach is flexible and never by more than MOST. */
const MOST = 0.1;
export const nudge = (rate, flex, lean) => rate + clamp(rate * flex * lean, -MOST, MOST);
/* How strongly a type pulls the calls: the quarterback for one play or another, the best blitzer at a position. */
export const pull = (p, name) => (archetype(p)?.name === name ? habits(p).lean : 0);
export const blitzPull = (def, role) => Math.max(0, ...def.filter(p => p.pos === role).map(p => habits(p).lean));
