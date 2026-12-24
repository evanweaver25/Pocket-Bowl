/* Traits: what sets a player apart besides his ratings. He has one at most. Two are about his contract (franchise.js), the
   others about how he plays. Who has which: people.js. */
import { G } from './state.js';

const all = () => true,
  only = pos => at => at === pos;
/* `about` is what it does, or `moods` for the two sides of one that comes and goes (tips.js). `on` is the positions that can have it (people.js groupOf), `play` whether it counts on the field. */
export const TRAITS = {
  greedy: { name: 'GREEDY', about: 'New deals cost 10% more.', on: all },
  loyal: { name: 'LOYAL', about: 'Re-signs with his team for 15% less.', on: all },
  ice: { name: 'ICY VEINS', about: 'Pressure does not hurt his throws.', on: only('QB'), play: true },
  workhorse: { name: 'WORKHORSE', about: 'Runs and stiff arms tire him less.', on: only('RB'), play: true },
  clutch: {
    name: 'CLUTCH',
    about: '+8 to his ratings in the 4th quarter and overtime when the score is within 8.',
    on: at => at !== 'OL',
    play: true
  },
  streaky: {
    name: 'STREAKY',
    moods: { hot: '+8 after 3 catches in a row', cold: '-8 after 3 misses in a row' },
    on: only('QB'),
    play: true
  }
};
/* What there is to know of his: a rookie's shows once he is drafted. */
export const traitOf = p => (p.held === 'draft' ? null : p.trait || null);

/* ---------- on the field ---------- */

const BOOST = 8, // points on or off his ratings
  RUN = 3, // completions in a row that make a streaky quarterback hot, or misses that make him cold
  CLOSE = 8; // the most points between the teams for it to be a close game
const MOVED = ['spd', 'cth', 'blk', 'tkl', 'cov', 'juk', 'awr', 'prs', 'bsk', 'str', 'acc']; // all but stamina

const clutchTime = () => G.only === 'both' && G.q >= 4 && Math.abs(G.home - G.away) <= CLOSE;
/* A pass was caught or not: caught ones in a row count up from 0, the others down. */
export function countPass(side, caught) {
  const n = G.streak[side];
  G.streak[side] = caught ? Math.max(0, n) + 1 : Math.min(0, n) - 1;
}
const mood = side => (G.streak[side] >= RUN ? 'hot' : G.streak[side] <= -RUN ? 'cold' : null);

/* The badge over his head right now, or null: only while the trait does something. */
export function badgeOf(side, p) {
  if (p.trait === 'clutch') return clutchTime() ? 'clutch' : null;
  if (p.trait === 'streaky') return mood(side);
  return TRAITS[p.trait]?.play ? p.trait : null;
}
/* His ratings as they are at this moment. */
export function tonight(side, p) {
  const by = { clutch: BOOST, hot: BOOST, cold: -BOOST }[badgeOf(side, p)];
  if (!by) return p;
  const now = { ...p };
  for (const k of MOVED) if (p[k] !== undefined) now[k] = Math.max(1, Math.min(99, p[k] + by));
  return now;
}
