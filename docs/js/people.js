/* Who the players of a franchise are besides their ratings: ages and potential for today's rosters, and new players made up
   from scratch. */
import { OVERALL, overall } from './overall.js';
import { TEAMS, everyone } from './roster.js';

export const LINEMEN = ['LT', 'LG', 'C', 'RG', 'RT'];
export const groupOf = pos => (LINEMEN.includes(pos) ? 'OL' : pos);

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

/* His potential as a grade: what you get to know of it. */
export const grade = p => (p.pot >= 88 ? 'A' : p.pot >= 80 ? 'B' : p.pot >= 72 ? 'C' : p.pot >= 64 ? 'D' : 'F');

const FIRST =
  'AARON ALVIN AMARI ANDRE BENNETT BRYCE CARLOS CEDRIC CLAY COOPER DAMON DARNELL DESHAWN DIEGO DREW ELI EMMETT EZRA FINLEY GAVIN GRANT HENRY IKE ISAAC JACE JAMIR JASPER JOEL KAI KEENAN KENDALL LANCE LEON LOGAN MALIK MASON MICAH NATE NICO OMAR PARKER QUENTIN RASHAD REGGIE RONAN RUBEN SAWYER SILAS TARIQ TATE TOBIAS TREVOR TYRELL VAUGHN WESLEY XAVI ZACK ZION'.split(
    ' '
  );
const LAST =
  'ALLRED ASHFORD BALLARD BANCROFT BARLOW BECKHAM BIRDSONG BLACKWOOD BOONE BRADSHER BRISCOE BROADNAX CALDER CANTRELL CARMODY CHILDRESS CLAYBORN COLBERT CONWAY CORRIGAN CRANSTON CUTLER DELACROIX DENTON DILLARD DORSETT DRUMMOND EASTMAN ECHOLS ELLISON FAIRCHILD FARROW FENWICK FORSYTHE FOXWORTH GALLOWAY GARRISON GENTRY GOODWIN GRESHAM HADLEY HALLOWAY HARTWELL HAWTHORNE HIGHTOWER HOLCOMB HUXLEY INGRAM IRONS JARDINE JESSUP KEATING KENDRICK KINGSLEY LANGFORD LATTIMORE LEDBETTER LOCKHART LOVELACE MABRY MARLOWE MCRAE MERCER MONTAGUE NETTLES NORWOOD OAKLEY OVERTON PAXTON PEMBROKE PICKETT PRUITT QUARLES RADFORD RAINEY RANDLE RIDGEWAY ROOKER SADLER SEABROOK SHELBY SILVA STANTON STOCKTON STRICKLAND TALBOT THORNE TILLMAN TRUITT UNDERWOOD VANCOURT WAKEFIELD WEATHERS WHITLOCK WINDHAM WOODARD YANCEY YATES ZELLER'.split(
    ' '
  );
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
    p = { ...model, id };
  for (const k of ['spd', 'cth', 'blk', 'tkl', 'cov', 'juk', 'awr', 'prs', 'bsk', 'str', 'acc'])
    if (p[k] !== undefined)
      p[k] = Math.max(10, Math.min(99, Math.round(p[k] + shift * (main.includes(k) ? 1 : 0.3) + noise())));
  p.first = pick(FIRST);
  p.name = pick(LAST.filter(n => !surnames.includes(n))) || pick(LAST);
  const [lo, hi] = NUMBERS[groupOf(pos)];
  p.no = lo + Math.floor(rng() * (hi - lo + 1));
  p.age = ageFrom(pos, rng(), rng(), rng());
  p.pot = potential(p, p.age, rng());
  return p;
}
