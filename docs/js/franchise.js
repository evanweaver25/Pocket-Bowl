/* The rules of a franchise: contracts, the salary cap, cuts, free agency and the depth chart. The season inside it is
   season.js. No screen and no storage here: a franchise is a plain object that can be saved as it is.
   Money is in units of $100,000, so 155 is $15.5M. */
import { awards } from './awards.js';
import { overall } from './overall.js';
import { LINEMEN, aged, fixed, freeNumber, groupOf, invent } from './people.js';
import { TEAMS, everyone } from './roster.js';
import { newSeason, standings } from './season.js';

export const CAP = 2000,
  FULL = 32, // players a team may have signed
  LOWEST = 10; // the least anyone is paid, a stand-in too
const OPENING = 2080; // a strong team's opening payroll comes down to about this, so that it has someone to lose

/* The places at each position, how many of them start, and what a player there earns a year at 90, 75 and 60 OVR. */
export const GROUPS = {
  QB: { places: 1, start: 1, pay: [240, 120, 40] },
  RB: { places: 2, start: 1, pay: [90, 45, 15] },
  WR: { places: 5, start: 3, pay: [160, 80, 20] },
  TE: { places: 2, start: 1, pay: [90, 45, 15] },
  OL: { places: 5, start: 5, pay: [120, 60, 15] },
  K: { places: 1, start: 1, pay: [40, 20, 10] },
  DL: { places: 6, start: 4, pay: [160, 80, 20] },
  LB: { places: 4, start: 3, pay: [110, 55, 15] },
  CB: { places: 4, start: 2, pay: [140, 70, 20] },
  S: { places: 2, start: 2, pay: [100, 50, 15] }
};
const NAMES = Object.keys(GROUPS);

/* ---------- contracts ---------- */

/* What he is worth a year on a flat deal, to the nearest $500,000. */
export function worth(p) {
  const [elite, decent, bad] = GROUPS[groupOf(p.pos)].pay,
    v = overall(p),
    between = (lo, hi, from) => lo + ((hi - lo) * (v - from)) / 15,
    pay = v >= 90 ? elite : v >= 75 ? between(decent, elite, 75) : between(bad, decent, 60);
  return Math.max(LOWEST, Math.round(pay / 5) * 5);
}
/* A rising deal starts below the flat price and ends above it, and costs PREMIUM more in all. */
const PREMIUM = 1.1,
  RISING = { 2: [0.75, 1.45], 3: [0.75, 1.1, 1.45], 4: [0.75, 0.96, 1.21, 1.48] };
export const longest = p => (p.age >= 30 ? 2 : 4); // years he can sign for
/* { rate: the flat price, rising, pay: each year still to come, served, paid: years played under it and what they cost }. */
export const deal = (rate, years, rising) => ({
  rate,
  rising: rising && years > 1,
  pay: Array.from({ length: years }, (_, i) =>
    rising && years > 1 ? Math.max(LOWEST, Math.round(rate * RISING[years][i])) : rate
  ),
  served: 0,
  paid: 0
});
/* What cutting him costs against this year's cap: on a rising deal, the part of the years he played that is still unpaid. */
export const cutBill = ({ deal: d }) => (d.rising ? Math.max(0, Math.round(d.served * d.rate * PREMIUM) - d.paid) : 0);

/* ---------- a team's players ---------- */

/* Its players at a position in the order of the depth chart. */
export const at = (f, team, group) => f.depth[team][group].map(id => f.players[id]);
export const signed = (f, team) => NAMES.flatMap(g => at(f, team, g));
export const gaps = (f, team) => NAMES.reduce((n, g) => n + Math.max(0, GROUPS[g].places - f.depth[team][g].length), 0);
/* This year's payroll: salaries, the bills for cuts, and a stand-in for every empty place. */
export const payroll = (f, team) =>
  signed(f, team).reduce((n, p) => n + p.deal.pay[0], 0) + f.bills[team] + gaps(f, team) * LOWEST;
export const room = (f, team) => CAP - payroll(f, team);
export const nextYear = (f, team) => signed(f, team).reduce((n, p) => n + (p.deal.pay[1] || 0), 0);
export const pool = f =>
  Object.values(f.players)
    .filter(p => !p.team)
    .sort((a, b) => overall(b) - overall(a));

export function cut(f, id) {
  const p = f.players[id],
    order = f.depth[p.team][groupOf(p.pos)];
  f.bills[p.team] += cutBill(p);
  order.splice(order.indexOf(id), 1);
  p.team = null;
  p.deal = null;
}
/* He joins ahead of the first man at his position who is not as good. */
export function sign(f, team, id, years, rising) {
  const p = f.players[id],
    order = f.depth[team][groupOf(p.pos)],
    ahead = order.findIndex(x => overall(f.players[x]) < overall(p));
  p.no = freeNumber(
    p,
    signed(f, team).map(x => x.no)
  );
  p.team = team;
  p.deal = deal(worth(p), years, rising);
  order.splice(ahead < 0 ? order.length : ahead, 0, id);
}
/* Why your team cannot sign him on these terms, or ''. */
export function refusal(f, p, years, rising) {
  if (signed(f, f.team).length >= FULL) return 'ROSTER FULL: CUT A PLAYER FIRST';
  const fills = f.depth[f.team][groupOf(p.pos)].length < GROUPS[groupOf(p.pos)].places,
    left = room(f, f.team) + (fills ? LOWEST : 0) - deal(worth(p), years, rising).pay[0];
  return left < 0 ? 'NOT ENOUGH CAP ROOM' : '';
}
/* Swap a man with the one above or below him. */
export function move(f, team, group, i, by) {
  const order = f.depth[team][group];
  if (order[i + by] === undefined) return;
  [order[i], order[i + by]] = [order[i + by], order[i]];
}

/* An empty place on the field is taken by a stand-in, who is not good at anything. */
const WEAK = 50;
function standIn(team, pos, i) {
  const words = team + pos + i,
    p = invent('x-' + words, pos, WEAK, [], () => fixed(words + 'weak'));
  return { ...p, no: 60 + Math.floor(fixed(words) * 39), first: 'A', name: 'STAND-IN', standIn: true, team };
}
/* The eight clubs as the game engine knows them (roster.js), with the players of the franchise. */
export function clubs(f) {
  return Object.fromEntries(
    Object.keys(TEAMS).map(id => {
      const men = Object.fromEntries(
        NAMES.map(g => [
          g,
          Array.from(
            { length: GROUPS[g].places },
            (_, i) => f.players[f.depth[id][g][i]] || standIn(id, g === 'OL' ? LINEMEN[i] : g, i)
          )
        ])
      );
      const { QB, RB, WR, TE, OL, K, DL, LB, CB, S } = men;
      return [
        id,
        {
          ...TEAMS[id],
          qb: QB[0],
          skill: [WR[0], RB[0], TE[0], WR[1], WR[2]],
          bench: [WR[3], WR[4], TE[1], RB[1]],
          ol: OL,
          k: K[0],
          def: [...DL.slice(0, 4), ...LB, ...CB, ...S, ...DL.slice(4)]
        }
      ];
    })
  );
}

/* ---------- a new franchise ---------- */

/* Free agents there are to begin with, by position, and how good: most are ordinary, a few would start anywhere. */
const FREE = { QB: 3, RB: 4, WR: 6, TE: 4, OL: 6, K: 2, DL: 6, LB: 4, CB: 5, S: 4 },
  GOOD = 0.15;

/* Today's contracts: dearer players have more years left, and nobody of 30 more than two. */
function opening(p) {
  const rate = worth(p),
    years = 1 + Math.floor(fixed(p.id + 'years') * 4);
  return deal(rate, Math.min(longest(p), rate >= 80 ? Math.max(2, years) : years), false);
}

export function newFranchise(team, rng = Math.random) {
  const f = {
    v: 1,
    id: 'F' + Date.now().toString(36) + Math.floor(rng() * 1e6).toString(36),
    team,
    year: 1,
    phase: 'cuts', // then 'market', 'ready' and 'season'
    players: {},
    depth: {}, // team -> position -> player ids, best first
    bills: {}, // team -> what its cuts cost this year
    market: null,
    season: null
  };
  for (const [id, t] of Object.entries(TEAMS)) {
    f.depth[id] = Object.fromEntries(NAMES.map(g => [g, []]));
    f.bills[id] = 0;
    for (const p of everyone(t)) {
      f.players[p.id] = { ...aged(p), team: id, deal: opening(p), past: [] };
      f.depth[id][groupOf(p.pos)].push(p.id);
    }
    // a payroll far over the cap is brought down with rising deals, the dearest first: the bill comes later
    const dear = signed(f, id)
      .filter(p => p.deal.pay.length > 1)
      .sort((a, b) => b.deal.rate - a.deal.rate);
    for (const p of dear) if (payroll(f, id) > OPENING) p.deal = deal(p.deal.rate, p.deal.pay.length, true);
  }
  const surnames = Object.values(f.players).map(p => p.name);
  let n = 0;
  for (const [g, count] of Object.entries(FREE))
    for (let i = 0; i < count; i++) {
      const ovr = rng() < GOOD ? 78 + rng() * 9 : 56 + rng() * 18,
        id = 'f' + String(++n).padStart(3, '0'),
        p = invent(id, g === 'OL' ? LINEMEN[i % 5] : g, Math.round(ovr), surnames, rng);
      surnames.push(p.name);
      f.players[id] = { ...p, team: null, deal: null, past: [] };
    }
  return f;
}

/* ---------- the computer's teams ---------- */

/* How much a team's players at a position are worth on the field: starters count in full, the rest a little. */
const MATTERS = { QB: 3, K: 0.5 },
  BACKUP = 0.2;
function strength(group, ovrs) {
  const { places, start } = GROUPS[group],
    best = [...ovrs, ...Array(places).fill(WEAK)].sort((a, b) => b - a).slice(0, places);
  return best.reduce((n, v, i) => n + v * (i < start ? 1 : BACKUP), 0) * (MATTERS[group] || 1);
}
const ovrsAt = (f, team, group, except) =>
  at(f, team, group)
    .filter(p => p !== except)
    .map(overall);
const loss = (f, team, p) => {
  const g = groupOf(p.pos);
  return strength(g, ovrsAt(f, team, g)) - strength(g, ovrsAt(f, team, g, p));
};

/* Over the cap: the least missed man whose salary is enough goes, or else the one who saves most for what he is worth. */
function trim(f, team) {
  while (room(f, team) < 0) {
    const list = signed(f, team).map(p => ({
        p,
        saves: p.deal.pay[0] - LOWEST - cutBill(p),
        lost: Math.max(0.5, loss(f, team, p))
      })),
      enough = list.filter(x => x.saves >= -room(f, team)).sort((a, b) => a.lost - b.lost),
      out = enough[0] || list.sort((a, b) => b.saves / b.lost - a.saves / a.lost)[0];
    if (out.saves <= 0) return;
    news(f, team, 'CUT', out.p);
    cut(f, out.p.id);
  }
}

const WANTED = 2; // the least improvement worth a signing
/* One turn in free agency: the free agent who would help most and fits under the cap, in place of the last man there if
   the position is full. True if someone was signed. */
function shop(f, team) {
  let best = null;
  for (const p of pool(f)) {
    const g = groupOf(p.pos),
      now = at(f, team, g),
      out = now.length < GROUPS[g].places ? null : now.reduce((a, b) => (overall(b) < overall(a) ? b : a)),
      gain = strength(g, [...ovrsAt(f, team, g, out), overall(p)]) - strength(g, ovrsAt(f, team, g));
    if (gain < WANTED || (best && gain <= best.gain)) continue;
    const have = room(f, team) + (out ? out.deal.pay[0] - cutBill(out) : LOWEST),
      years = Math.min(longest(p), overall(p) >= 75 ? 3 : 1),
      rising = deal(worth(p), years, false).pay[0] > have;
    if (deal(worth(p), years, rising).pay[0] <= have) best = { p, out, gain, years, rising };
  }
  if (!best) return false;
  if (best.out) cut(f, best.out.id);
  sign(f, team, best.p.id, best.years, best.rising);
  news(f, team, 'SIGNED', best.p);
  return true;
}

/* ---------- free agency ---------- */

const TURNS = 400; // far more than it ever takes
function news(f, team, what, p) {
  f.market.news.push({ team, what, id: p.id });
}

/* The computer's teams get under the cap, then everyone takes turns from the weakest up until a whole round passes. */
export function openMarket(f) {
  const total = id => signed(f, id).reduce((n, p) => n + overall(p), 0);
  f.phase = 'market';
  f.market = {
    order: f.season
      ? standings(f.season)
          .map(r => r.team)
          .reverse()
      : Object.keys(TEAMS).sort((a, b) => total(a) - total(b)),
    turn: 0,
    passes: 0,
    turns: 0,
    out: false, // you have said you are done
    news: [] // since your last turn
  };
  for (const id of f.market.order) if (id !== f.team) trim(f, id);
  play(f);
}
function next(f, acted) {
  const m = f.market;
  m.passes = acted ? 0 : m.passes + 1;
  m.turn = (m.turn + 1) % m.order.length;
  m.turns++;
}
/* The computer's turns, up to yours or to the end. */
function play(f) {
  const m = f.market;
  while (m.passes < m.order.length && m.turns < TURNS) {
    const team = m.order[m.turn];
    if (team === f.team && !m.out) return;
    next(f, team !== f.team && shop(f, team));
  }
  f.phase = 'ready';
}
/* Your turn: sign him, pass, or leave the rest to the others. */
export function takeTurn(f, { id, years, rising, done } = {}) {
  if (id) sign(f, f.team, id, years, rising);
  f.market.out ||= !!done;
  f.market.news = [];
  next(f, !!id);
  play(f);
}

/* ---------- the year ---------- */

export function startSeason(f) {
  f.season = newSeason(f.team, Object.keys(TEAMS), f.year);
  f.phase = 'season';
}

/* Who won what on the regular season so far, with the teams' records. */
export function seasonAwards(s, clubs) {
  const players = Object.values(clubs).flatMap(t => everyone(t).map(p => ({ ...p, team: t.id }))),
    records = Object.fromEntries(standings(s).map(r => [r.team, r]));
  return { records, won: awards(players, s.stats, records) };
}

/* The season is over: each player's year goes into his history. */
export function closeYear(f) {
  const s = f.season,
    { won } = seasonAwards(s, clubs(f)),
    prizes = { MVP: won.mvp.slice(0, 1), DMVP: won.dmvp.slice(0, 1), 'ALL-PRO': won.allPro };
  for (const p of Object.values(f.players))
    if (p.team)
      p.past.push({
        year: f.year,
        team: p.team,
        ovr: overall(p),
        games: s.weeks,
        stats: s.stats[p.id] || {},
        won: Object.keys(prizes).filter(k => prizes[k].some(x => x.p.id === p.id))
      });
}
