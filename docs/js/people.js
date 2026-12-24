/* Who the players of a franchise are besides their ratings: ages and potential for today's rosters, and new players made up
   from scratch. */
import { OVERALL, overall } from './overall.js';
import { TEAMS, everyone } from './roster.js';
import { TRAITS } from './traits.js';

export const LINEMEN = ['LT', 'LG', 'C', 'RG', 'RT'];
export const groupOf = pos => (LINEMEN.includes(pos) ? 'OL' : pos);
export const defends = p => ['DL', 'LB', 'CB', 'S'].includes(p.pos);

/* A number from 0 to 1 that is always the same for the same words, so that today's players start every franchise alike. */
export function fixed(words) {
  let h = 2166136261;
  for (const c of words) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  h = Math.imul(h ^ (h >>> 15), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

const PRIME = 26, // the age from which nobody has room left to grow
  ROOM = 14; // the most a younger one may have, in OVR points
const lastsLonger = pos => pos === 'QB' || pos === 'K';
/* Three rolls from 0 to 1 make an age: most are in their middle twenties to about 30. */
const ageFrom = (pos, a, b, c) => 21 + Math.round(((a + b + c) / 3) * (lastsLonger(pos) ? 15 : 12));
const potential = (p, age, roll) => (age < PRIME ? Math.min(97, overall(p) + Math.round(roll * ROOM)) : overall(p));

/* One of today's players, with his age. */
export function aged(p) {
  const roll = what => fixed(p.id + what),
    age = ageFrom(p.pos, roll('a'), roll('b'), roll('c'));
  return { ...p, age, pot: potential(p, age, roll('pot')) };
}

/* His potential as a grade: what you get to know of it. A rookie's is the scouts' guess, which may `miss` by one letter, but
   is never below what he already is. After his first season it is right. */
const GRADES = 'ABCDF',
  MISSES = 0.35;
const letter = v => (v >= 88 ? 0 : v >= 80 ? 1 : v >= 72 ? 2 : v >= 64 ? 3 : 4);
export const grade = p => GRADES[Math.max(0, Math.min(letter(overall(p)), letter(p.pot) + (p.miss || 0)))];
export const scoutMiss = rng => (rng() < MISSES ? (rng() < 0.5 ? -1 : 1) : 0);
/* What a team looking ahead sees in him: halfway to the middle of his grade while he can still grow. */
const MIDDLE = { A: 91, B: 84, C: 76, D: 68, F: 60 };
export const promise = p => (p.age < PRIME ? Math.max(overall(p), (overall(p) + MIDDLE[grade(p)]) / 2) : overall(p));

/* ---------- traits ---------- */

const odds = v => (v >= 80 ? 0.5 : v >= 65 ? 0.25 : 0.1);
/* Everyone in a franchise who has not been looked at yet; today's players come with theirs (roster.js, `known`). A rookie's
   odds go by what he may become. The same franchise always gives the same answer, so nothing depends on when it is asked. */
export function giveTraits(f, known) {
  for (const p of Object.values(f.players)) {
    if (p.trait !== undefined) continue;
    const roll = what => fixed(f.id + p.id + what),
      fit = Object.keys(TRAITS).filter(k => TRAITS[k].on(groupOf(p.pos))),
      good = p.id[0] === 'r' ? Math.max(overall(p), p.pot) : overall(p);
    p.trait =
      p.id in known ? known[p.id] : roll('trait?') < odds(good) ? fit[Math.floor(roll('which') * fit.length)] : null;
  }
}

/* ---------- a year older ---------- */

/* Move the ratings that make up his OVR until it has changed by `by`. */
function reshape(p, by) {
  const to = Math.max(40, Math.min(97, overall(p) + by));
  for (let i = 0; i < 40 && overall(p) !== to; i++)
    for (const k of OVERALL[p.pos])
      if (overall(p) !== to) p[k] = Math.max(10, Math.min(99, p[k] + Math.sign(to - overall(p))));
}
const BREAKOUT = 0.1, // of the young, a year: a leap, past what was expected of him
  BUST = 0.12, // no progress, and less to hope for
  FADES = 30, // the age from which he may lose a step
  LEAVES = 32; // and from which he may retire
/* His birthday: the young grow in leaps toward their potential, those in their prime hold, and the old lose ground.
   Returns the change in OVR, which is none or enough to notice. */
export function grow(p, rng = Math.random) {
  const was = overall(p),
    span = (lo, hi) => lo + Math.floor(rng() * (hi - lo + 1)),
    young = p.age < PRIME;
  p.age++;
  delete p.miss;
  if (young) {
    const luck = rng(),
      left = p.pot - was;
    if (luck < BREAKOUT) {
      p.pot = Math.min(97, Math.max(p.pot, was + 8) + 2);
      reshape(p, span(8, 10));
    } else if (luck < BREAKOUT + BUST) p.pot = Math.max(was, p.pot - span(5, 10));
    else if (left >= 3) reshape(p, Math.min(left, 10, Math.max(3, Math.round(left * (0.35 + rng() * 0.4)))));
  } else if (p.age >= FADES) {
    const chance = Math.min(0.9, 0.45 + (p.age - FADES) * 0.12) * (lastsLonger(p.pos) ? 0.5 : 1);
    if (rng() < chance) reshape(p, -span(3, p.age >= 33 ? 8 : 5));
  }
  if (p.age >= PRIME) p.pot = overall(p);
  return overall(p) - was;
}
export const retires = (p, rng = Math.random) =>
  p.age >= LEAVES && rng() < (p.age - LEAVES + 1) * (lastsLonger(p.pos) ? 0.1 : 0.2);

const FIRST =
  'AARON ALVIN AMARI ANDRE BENNETT BRYCE CARLOS CEDRIC CLAY COOPER DAMON DARNELL DESHAWN DIEGO DREW ELI EMMETT EZRA FINLEY GAVIN GRANT HENRY IKE ISAAC JACE JAMIR JASPER JOEL KAI KEENAN KENDALL LANCE LEON LOGAN MALIK MASON MICAH NATE NICO OMAR PARKER QUENTIN RASHAD REGGIE RONAN RUBEN SAWYER SILAS TARIQ TATE TOBIAS TREVOR TYRELL VAUGHN WESLEY XAVI ZACK ZION'.split(
    ' '
  );
const LAST =
  'ALLRED ASHFORD BALLARD BANCROFT BARLOW BECKHAM BIRDSONG BLACKWOOD BOONE BRADSHER BRISCOE BROADNAX CALDER CANTRELL CARMODY CHILDRESS CLAYBORN COLBERT CONWAY CORRIGAN CRANSTON CUTLER DELACROIX DENTON DILLARD DORSETT DRUMMOND EASTMAN ECHOLS ELLISON FAIRCHILD FARROW FENWICK FORSYTHE FOXWORTH GALLOWAY GARRISON GENTRY GOODWIN GRESHAM HADLEY HALLOWAY HARTWELL HAWTHORNE HIGHTOWER HOLCOMB HUXLEY INGRAM IRONS JARDINE JESSUP KEATING KENDRICK KINGSLEY LANGFORD LATTIMORE LEDBETTER LOCKHART LOVELACE MABRY MARLOWE MCRAE MERCER MONTAGUE NETTLES NORWOOD OAKLEY OVERTON PAXTON PEMBROKE PICKETT PRUITT QUARLES RADFORD RAINEY RANDLE RIDGEWAY ROOKER SADLER SEABROOK SHELBY SILVA STANTON STOCKTON STRICKLAND TALBOT THORNE TILLMAN TRUITT UNDERWOOD VANCOURT WAKEFIELD WEATHERS WHITLOCK WINDHAM WOODARD YANCEY YATES ZELLER'.split(
    ' '
  );
/* Once they are free again, the last names of today's players are used too. */
const SURNAMES = [
  ...new Set([
    ...LAST,
    ...Object.values(TEAMS)
      .flatMap(everyone)
      .map(p => p.name)
  ])
];
/* The jersey numbers of each group, first to last. */
const NUMBERS = {
  QB: [1, 19],
  RB: [20, 39],
  WR: [10, 19],
  TE: [80, 89],
  OL: [50, 79],
  K: [1, 9],
  DL: [90, 99],
  LB: [40, 59],
  CB: [20, 39],
  S: [20, 49]
};
/* His own number if nobody on the team wears it, or the first free one for his position. */
export function freeNumber(p, taken) {
  if (!taken.includes(p.no)) return p.no;
  const [lo, hi] = NUMBERS[groupOf(p.pos)];
  for (let n = lo; n <= hi; n++) if (!taken.includes(n)) return n;
  for (let n = 1; n < 100; n++) if (!taken.includes(n)) return n;
}

/* A new player at a position with about this OVR: shaped like one of today's at the same place, moved up or down.
   `surnames` are the last names already in use, which stay apart so that banners are clear. */
export function invent(id, pos, ovr, surnames, rng = Math.random) {
  const pick = list => list[Math.floor(rng() * list.length)],
    model = pick(
      Object.values(TEAMS)
        .flatMap(everyone)
        .filter(p => p.pos === pos)
    ),
    main = OVERALL[pos],
    shift = ovr - overall(model),
    noise = () => Math.round((rng() - 0.5) * 8),
    p = { ...model, id, trait: undefined }; // his own is given to him later (traits.js)
  for (const k of ['spd', 'cth', 'blk', 'tkl', 'cov', 'juk', 'awr', 'prs', 'bsk', 'str', 'acc'])
    if (p[k] !== undefined)
      p[k] = Math.max(10, Math.min(99, Math.round(p[k] + shift * (main.includes(k) ? 1 : 0.3) + noise())));
  p.first = pick(FIRST);
  p.name = pick(SURNAMES.filter(n => !surnames.includes(n))) || pick(SURNAMES);
  const [lo, hi] = NUMBERS[groupOf(pos)];
  p.no = lo + Math.floor(rng() * (hi - lo + 1));
  p.age = ageFrom(pos, rng(), rng(), rng());
  p.pot = potential(p, p.age, rng());
  return p;
}
