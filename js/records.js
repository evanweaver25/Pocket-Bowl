/* The record book and the Hall of Fame of a franchise. The best games, seasons and careers in the league are kept in f.book,
   where they outlast the players; whoever is still playing is read from the franchise itself. No screen here. */
import { defends } from './people.js';
import { inPlayoffs, isDone } from './season.js';
import { LONGEST } from './stats.js';

const KEPT = 5; // on each list
const n = (s, k) => s[k] || 0;
/* What there are records for: [title, id, value from his numbers, who counts]. */
export const KINDS = [
  ['PASSING YARDS', 'pyd', s => n(s, 'pyd')],
  ['PASSING TD', 'ptd', s => n(s, 'ptd')],
  ['RUSHING YARDS', 'rsyd', s => n(s, 'rsyd')],
  ['RECEIVING YARDS', 'ryd', s => n(s, 'ryd')],
  ['TOUCHDOWNS', 'td', s => n(s, 'rtd') + n(s, 'ctd')],
  ['TACKLES', 'tkl', s => n(s, 'tkl'), defends],
  ['SACKS', 'sck', s => n(s, 'sck'), defends],
  ['INTERCEPTIONS', 'int', s => n(s, 'int'), defends]
];
const each = make => Object.fromEntries(KINDS.map(kind => [kind[1], make(kind)]));

const line = (p, team, v, more) => ({ id: p.id, name: p.first[0] + '. ' + p.name, pos: p.pos, team, v, ...more });
/* The best of a list and some more lines; of two equals the older one stays ahead. */
const best = (list, more) => [...list, ...more.filter(x => x.v > 0)].sort((a, b) => b.v - a.v).slice(0, KEPT);
/* [player, his team, his numbers, more] for each of `rows`, put into a set of lists. */
const enter = (lists, rows) =>
  each(([, id, value, who]) =>
    best(
      lists[id] || [],
      rows.filter(([p]) => !who || who(p)).map(([p, team, stats, more]) => line(p, team, value(stats), more))
    )
  );

const add = (sum, stats) => {
  for (const [k, v] of Object.entries(stats || {}))
    sum[k] = LONGEST.includes(k) ? Math.max(n(sum, k), v) : n(sum, k) + v;
  return sum;
};
/* This year's numbers, until they are in his history. */
const now = (f, p) => (f.season && !f.season.champion && p.team && f.season.stats[p.id]) || null;
const total = (f, p) =>
  add(
    p.past.reduce((sum, y) => add(sum, y.stats), {}),
    now(f, p)
  );
const career = (f, p) => {
  const years = [...p.past.map(y => y.year), ...(now(f, p) ? [f.season.number] : [])];
  return [p, p.team || p.past.at(-1)?.team, total(f, p), { from: years[0], to: years.at(-1) }];
};
const gameRows = (f, g) =>
  Object.entries(f.season.logs[g.id] || {})
    .map(([id, stats]) => [f.players[id], stats])
    .filter(([p]) => p?.team)
    .map(([p, stats]) => [p, p.team, stats, { year: f.season.number, week: g.week, post: inPlayoffs(f.season, g) }]);
const seasonRows = f =>
  Object.values(f.players)
    .filter(p => now(f, p))
    .map(p => [p, p.team, now(f, p), { year: f.season.number }]);

/* A franchise begun before there was a book gets one from what is still known: this season's games, and the years of those still playing. */
export function bookOf(f) {
  if (f.book) return f.book;
  const men = Object.values(f.players);
  f.book = {
    game: enter(
      {},
      (f.season?.games || []).filter(isDone).flatMap(g => gameRows(f, g))
    ),
    season: enter(
      {},
      men.flatMap(p => p.past.map(y => [p, y.team, y.stats, { year: y.year }]))
    ),
    career: {}, // of those who have retired
    hall: [],
    said: [], // the season and career records already told of this year
    fresh: null // the records your team broke in its last game: { game, list }
  };
  return f.book;
}

/* The lists as they stand today: 'game', 'season' or 'career'. */
export function records(f, scope) {
  const book = bookOf(f);
  if (scope === 'game') return book.game;
  if (scope === 'season') return enter(book.season, seasonRows(f));
  return enter(
    book.career,
    Object.values(f.players).map(p => career(f, p))
  );
}

/* ---------- broken records ---------- */

/* A record means something once enough has been played: for a game half a season, for a season one year, for a career three. */
const COUNTS = {
  game: f => f.year > 1 || f.season.week > f.season.weeks / 2,
  season: f => f.year > 1,
  career: f => f.year > 3
};
const SCOPES = Object.keys(COUNTS);
/* Puts a game of yours or anyone's into the book. `play` records it in the season and says whether it did. */
export function noteGame(f, g, play) {
  bookOf(f);
  const mine = g.a === f.team || g.b === f.team,
    before = mine && Object.fromEntries(SCOPES.map(s => [s, records(f, s)]));
  if (!play()) return false;
  f.book.game = enter(f.book.game, gameRows(f, g));
  if (!mine) return true;
  const list = [];
  for (const scope of SCOPES) {
    if (!COUNTS[scope](f)) continue;
    const after = records(f, scope);
    for (const [title, id] of KINDS) {
      const was = before[scope][id][0],
        is = after[id][0];
      if (!was || is.team !== f.team || is.v <= was.v) continue;
      // your own man adding to what he already held is not news, a better game than his best is
      if (scope !== 'game' && was.id === is.id && was.year === is.year) continue;
      // and two men trading a record back and forth make it once a year
      const said = [f.season.number, scope, id, is.id].join();
      if (scope !== 'game' && f.book.said.includes(said)) continue;
      f.book.said = [...f.book.said.filter(x => x.startsWith(f.season.number + ',')), said];
      list.push({ scope, title, name: is.name, v: is.v });
    }
  }
  f.book.fresh = { game: g.id, year: f.season.number, list };
  return true;
}
export const freshLines = f =>
  (f.book?.fresh?.year === f.season?.number ? f.book.fresh.list : []).map(
    r => 'NEW ' + r.scope.toUpperCase() + ' RECORD: ' + r.name + ', ' + r.v.toLocaleString('en-US') + ' ' + r.title
  );

/* ---------- the end of a year ---------- */

/* The season is in everyone's history: it goes into the book, and leading the league at something is noted with the year. */
export function noteYear(f) {
  const book = bookOf(f),
    year = f.season.number,
    rows = Object.values(f.players)
      .filter(p => p.team && p.past.at(-1)?.year === year)
      .map(p => [p, p.team, p.past.at(-1).stats, { year }]);
  book.season = enter(book.season, rows);
  for (const [, , value, who] of KINDS) {
    const men = rows.filter(([p]) => !who || who(p)),
      most = Math.max(1, ...men.map(([, , s]) => value(s)));
    for (const [p, , s] of men) if (value(s) === most) p.past.at(-1).led = n(p.past.at(-1), 'led') + 1;
  }
}

/* ---------- the Hall of Fame ---------- */

export const NEEDED = 18;
const POINTS = { mvp: 5, poy: 4, pro: 3, second: 1, led: 1, title: 1, record: 3 },
  STARS = 2, // first-team All-Pro years before his titles count
  OLD = 8; // years before holding a career record counts
/* Career yards, and the points for reaching the first mark or the second. */
const CATCHES = ['ryd', 5500, 8000],
  YARDS = { QB: ['pyd', 18000, 25000], RB: ['rsyd', 6000, 8500], WR: CATCHES, TE: CATCHES },
  FIRST = 5,
  SECOND = 10;

function caseFor(f, p) {
  const won = what => p.past.filter(y => y.won.includes(what)).length,
    sum = total(f, p),
    [key, low, high] = YARDS[p.pos] || [],
    mvp = won('MVP'),
    poy = won('OPOY') + won('DPOY'),
    pro = won('AP-1'),
    titles = p.past.filter(y => f.years.some(x => x.year === y.year && x.champion === y.team)).length,
    led = p.past.reduce((t, y) => t + n(y, 'led'), 0),
    tops = f.years.length < OLD ? 0 : Object.values(records(f, 'career')).filter(l => l[0]?.id === p.id).length,
    yards = !key || sum[key] < low ? 0 : sum[key] < high ? FIRST : SECOND;
  return {
    points:
      mvp * POINTS.mvp +
      poy * POINTS.poy +
      pro * POINTS.pro +
      won('AP-2') * POINTS.second +
      led * POINTS.led +
      (pro >= STARS ? titles * POINTS.title : 0) +
      tops * POINTS.record +
      (yards || 0),
    mvp,
    poy,
    pro,
    titles,
    sum
  };
}
/* He is done playing: his career goes into the book and, if it was good enough, he goes into the Hall. True if he does. */
export function retire(f, p) {
  if (!p.past.length) return false;
  const book = bookOf(f),
    { points, mvp, poy, pro, titles, sum } = caseFor(f, p),
    row = career(f, p);
  book.career = enter(book.career, [row]);
  if (points < NEEDED) return false;
  const kept = ['pyd', 'ptd', 'rsyd', 'ryd', 'rtd', 'ctd', 'tkl', 'sck', 'int', 'fgm'].filter(k => sum[k]);
  book.hall.push({
    ...line(p, row[1], points, row[3]),
    teams: [...new Set(p.past.map(y => y.team))],
    year: f.year - 1,
    mvp,
    poy,
    pro,
    titles,
    sum: Object.fromEntries(kept.map(k => [k, sum[k]]))
  });
  return true;
}
