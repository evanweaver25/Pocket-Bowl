/* The rules of a season: the schedule, results, standings, playoffs and every player's totals. No screen and no storage here,
   and nothing that reads the live roster: a season is a plain object, kept inside its franchise (franchise.js). */
import { LONGEST } from './stats.js';

export const WEEKS = 16; // regular season games in a new season
/* How far into the playoffs a week is: 0 in the regular season, then the wild card games, the conference finals and the
   title game. Three teams go through from each conference, and the first of them skips the wild card. */
export const WILD = 1,
  FINAL = 3,
  THROUGH = 3;
export const ROUNDS = ['', 'WILD CARD', 'CONFERENCE FINAL', 'TITLE GAME'];
export const roundOf = (s, week = s.week) => Math.max(0, week - s.weeks);
export const inPlayoffs = (s, g) => roundOf(s, g.week) > 0;

const shuffle = (list, rng) => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const game = (week, i, a, b) => ({ id: 'w' + week + 'g' + i, week, a, b, sa: null, sb: null, ot: false });

/* A round robin: the weeks it takes for everyone to meet everyone once. */
function roundRobin(order) {
  const n = order.length;
  return Array.from({ length: n - 1 }, (_, r) => {
    // the circle method: the first team stays put while the rest go round
    const ring = [order[0], ...order.slice(1).map((_, i) => order[1 + ((i + r) % (n - 1))])];
    return Array.from({ length: n / 2 }, (_, i) => [ring[i], ring[n - 1 - i]]);
  });
}
/* Every team plays every week: the five others of its conference twice, once in each half of the season, and the six of the
   other conference once. Nobody meets the same side two weeks running. */
function schedule(conferences, rng = Math.random) {
  const [east, west] = Object.values(conferences).map(c => shuffle(c, rng)),
    rounds = roundRobin(east).map((games, r) => [...games, ...roundRobin(west)[r]]),
    across = east.map((_, r) => east.map((t, i) => [t, west[(i + r) % west.length]])),
    half = among => shuffle([...rounds, ...among], rng),
    first = half(across.slice(0, 3));
  let second = half(across.slice(3));
  while (second[0] === first.at(-1)) second = half(across.slice(3));
  const weeks = [...first, ...second];
  return weeks.slice(0, WEEKS).flatMap((pairs, w) => pairs.map(([a, b], i) => game(w + 1, i, a, b)));
}

/* `conferences` is { name: the ids of its teams }. */
export function newSeason(team, conferences, number, rng = Math.random) {
  return {
    id: 'S' + Date.now().toString(36) + Math.floor(rng() * 1e6).toString(36),
    number,
    team,
    weeks: WEEKS, // a season keeps the length it was started with
    conferences,
    order: shuffle(Object.values(conferences).flat(), rng), // the last tiebreaker, drawn once at the start
    games: schedule(conferences, rng),
    week: 1,
    seeds: null, // who is in the playoffs: the first three of each conference, best first
    champion: null,
    stats: {}, // player id -> regular season totals, all teams. What awards should be judged on
    post: {}, // the same for the playoffs, never mixed with the regular season
    logs: {} // game id -> player id -> his line in it, zeros left out
  };
}

export const isDone = g => g.sa !== null;
export const gamesIn = (s, week = s.week) => s.games.filter(g => g.week === week);
export const plays = (g, team) => g.a === team || g.b === team;
export const myGame = s => (s.champion ? null : gamesIn(s).find(g => !isDone(g) && plays(g, s.team)) || null);
/* How many finished games he was on the field for. A game saved before that was recorded counts for all of his team. */
export const played = (s, p, post = false) =>
  s.games.filter(g => {
    if (!isDone(g) || !plays(g, p.team) || inPlayoffs(s, g) !== post) return false;
    const log = s.logs[g.id] || {};
    return !!log[p.id]?.gp || !Object.values(log).some(line => line.gp);
  }).length;
export const lastGame = s => s.games.filter(g => isDone(g) && plays(g, s.team)).pop(); // the last one your team played
export const otherGames = s => (s.champion ? [] : gamesIn(s).filter(g => !isDone(g) && !plays(g, s.team)));
export const winner = g => (g.sa > g.sb ? g.a : g.b);
export const opponent = (g, team) => (g.a === team ? g.b : g.a);
export const scoreFor = (g, team) => (g.a === team ? [g.sa, g.sb] : [g.sb, g.sa]);

/* A record over the regular season, counting only games against `among` when it is given. */
function record(s, team, among) {
  const r = { team, w: 0, l: 0, pf: 0, pa: 0 };
  for (const g of s.games) {
    if (inPlayoffs(s, g) || !isDone(g) || !plays(g, team)) continue;
    if (among && !among.includes(opponent(g, team))) continue;
    const [f, a] = scoreFor(g, team);
    r.pf += f;
    r.pa += a;
    r[f > a ? 'w' : 'l']++;
  }
  return r;
}

/* Level teams: the record in the games among themselves, then point difference, then points scored, then the draw made at
   the start. When the games among them separate some but not all, those still level are compared among themselves again. */
function breakTie(s, rows) {
  if (rows.length < 2) return rows;
  const names = rows.map(r => r.team),
    share = new Map(
      names.map(t => {
        const h = record(s, t, names);
        return [t, h.w + h.l ? h.w / (h.w + h.l) : 0.5];
      })
    ),
    groups = new Map();
  for (const r of rows) {
    const k = share.get(r.team);
    groups.set(k, [...(groups.get(k) || []), r]);
  }
  if (groups.size > 1) return [...groups.keys()].sort((a, b) => b - a).flatMap(k => breakTie(s, groups.get(k)));
  return [...rows].sort(
    (a, b) => b.pf - b.pa - (a.pf - a.pa) || b.pf - a.pf || s.order.indexOf(a.team) - s.order.indexOf(b.team)
  );
}

/* The table of the whole league, or of `among`. */
export function standings(s, among = s.order) {
  const rows = s.order.filter(t => among.includes(t)).map(t => record(s, t)),
    wins = [...new Set(rows.map(r => r.w))].sort((a, b) => b - a);
  return wins.flatMap(w =>
    breakTie(
      s,
      rows.filter(r => r.w === w)
    )
  );
}

/* Put a finished game into the season. `result` is { sa, sb, ot, stats }, sa being team a's points and stats every
   player's line by ID. A game already recorded is left alone. */
export function recordGame(s, id, result) {
  const g = s.games.find(x => x.id === id);
  if (!g || isDone(g) || result.sa === result.sb) return false;
  g.sa = result.sa;
  g.sb = result.sb;
  g.ot = !!result.ot;
  const totals = inPlayoffs(s, g) ? s.post : s.stats,
    log = (s.logs[id] = {});
  for (const [pid, line] of Object.entries(result.stats || {})) {
    const did = Object.entries(line).filter(([, v]) => v);
    if (!did.length) continue;
    const total = totals[pid] || (totals[pid] = {});
    for (const [k, v] of did) total[k] = LONGEST.includes(k) ? Math.max(total[k] ?? v, v) : (total[k] || 0) + v;
    log[pid] = Object.fromEntries(did);
  }
  advance(s);
  return true;
}

/* When every game of the week is in, move on: the next week, the playoffs, or a champion. */
function advance(s) {
  while (!s.champion && gamesIn(s).length && gamesIn(s).every(isDone)) {
    if (roundOf(s) === FINAL) s.champion = winner(gamesIn(s)[0]);
    else {
      if (s.week === s.weeks) {
        const best = Object.values(s.conferences).map(c =>
          standings(s, c)
            .slice(0, THROUGH)
            .map(r => r.team)
        );
        s.seeds = best.flat();
        s.games.push(...best.map(([, b, c], i) => game(s.week + 1, i, b, c)));
      } else if (roundOf(s)) {
        const won = gamesIn(s).map(winner);
        if (roundOf(s) === WILD) s.games.push(...won.map((w, i) => game(s.week + 1, i, s.seeds[i * THROUGH], w)));
        else s.games.push(game(s.week + 1, 0, ...won));
      }
      s.week++;
    }
  }
}

/* Out of it: nothing left for your team to play, now or later. */
export function isOut(s) {
  return !s.champion && !!roundOf(s) && (!s.seeds.includes(s.team) || !!beaten(s));
}
// the playoff game your team lost
const beaten = s => s.games.find(g => inPlayoffs(s, g) && isDone(g) && plays(g, s.team) && winner(g) !== s.team);

export function finish(s) {
  if (s.champion === s.team) return 'CHAMPIONS';
  if (s.seeds && !s.seeds.includes(s.team)) return 'MISSED THE PLAYOFFS';
  const lost = beaten(s);
  return lost ? 'LOST THE ' + ROUNDS[roundOf(s, lost.week)] : '';
}
