/* The rules of a season: the schedule, results, standings, playoffs and every player's totals. No screen and no storage here,
   and nothing that reads the live roster: a season is a plain object that can be saved as it is, so a franchise mode can
   keep a list of them, move players between teams or add rounds without touching the game engine. */
import { LONGEST } from './stats.js';

export const WEEKS = 16; // regular season games in a new season
/* How far into the playoffs a week is: 0 in the regular season, then the semifinals and the title game. */
export const SEMIS = 1,
  FINAL = 2;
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

/* Every team plays every week. A lap is a round robin, each of the other seven once; the laps repeat, each in an order of
   its own, until the weeks are full. Nobody meets the same side two weeks running. */
function schedule(teams, rng = Math.random) {
  const order = shuffle(teams, rng),
    n = order.length,
    rounds = [];
  for (let r = 0; r < n - 1; r++) {
    // the circle method: the first team stays put while the rest go round
    const ring = [order[0], ...order.slice(1).map((_, i) => order[1 + ((i + r) % (n - 1))])];
    rounds.push(Array.from({ length: n / 2 }, (_, i) => [ring[i], ring[n - 1 - i]]));
  }
  const weeks = [...rounds];
  while (weeks.length < WEEKS) {
    const lap = shuffle(rounds, rng);
    if (lap[0] !== weeks[weeks.length - 1]) weeks.push(...lap);
  }
  return weeks.slice(0, WEEKS).flatMap((pairs, w) => pairs.map(([a, b], i) => game(w + 1, i, a, b)));
}

export function newSeason(team, teams, number, rng = Math.random) {
  return {
    id: 'S' + Date.now().toString(36) + Math.floor(rng() * 1e6).toString(36),
    number,
    team,
    weeks: WEEKS, // a season keeps the length it was started with
    order: shuffle(teams, rng), // the last tiebreaker, drawn once at the start
    games: schedule(teams, rng),
    week: 1,
    seeds: null,
    champion: null,
    stats: {}, // player id -> regular season totals, all teams. What awards should be judged on
    post: {}, // the same for the playoffs, never mixed with the regular season
    logs: {} // game id -> player id -> his line in it, zeros left out. Not kept once the season is history
  };
}

export const isDone = g => g.sa !== null;
export const gamesIn = (s, week = s.week) => s.games.filter(g => g.week === week);
export const plays = (g, team) => g.a === team || g.b === team;
export const myGame = s => (s.champion ? null : gamesIn(s).find(g => !isDone(g) && plays(g, s.team)) || null);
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

export function standings(s) {
  const rows = s.order.map(t => record(s, t)),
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
        s.seeds = standings(s)
          .slice(0, 4)
          .map(r => r.team);
        const [a, b, c, d] = s.seeds;
        s.games.push(game(s.week + 1, 0, a, d), game(s.week + 1, 1, b, c));
      } else if (roundOf(s) === SEMIS) {
        const [a, b] = gamesIn(s).map(winner);
        s.games.push(game(s.week + 1, 0, a, b));
      }
      s.week++;
    }
  }
}

/* Out of it: nothing left for your team to play, now or later. */
export function isOut(s) {
  if (s.champion || !roundOf(s)) return false;
  return !gamesIn(s).some(g => plays(g, s.team) && !isDone(g)) && !aliveAfter(s);
}
// you have won this week's playoff game and wait for the other one
const aliveAfter = s => gamesIn(s).some(g => isDone(g) && plays(g, s.team) && winner(g) === s.team);

export function finish(s) {
  if (s.champion === s.team) return 'CHAMPIONS';
  if (s.seeds && !s.seeds.includes(s.team)) return 'MISSED THE PLAYOFFS';
  const lost = s.games.find(g => inPlayoffs(s, g) && isDone(g) && plays(g, s.team) && winner(g) !== s.team);
  return lost ? (roundOf(s, lost.week) === FINAL ? 'LOST THE TITLE GAME' : 'LOST IN THE SEMIFINAL') : '';
}

/* What is kept of a finished season: everything but the game logs. */
export function summaryOf(s) {
  return {
    id: s.id,
    number: s.number,
    team: s.team,
    champion: s.champion,
    finish: finish(s),
    seeds: s.seeds,
    standings: standings(s),
    playoffs: s.games.filter(g => inPlayoffs(s, g)),
    weeks: s.weeks,
    stats: s.stats,
    post: s.post
  };
}
