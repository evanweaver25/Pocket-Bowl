/* The rules of a franchise: contracts, the salary cap, cuts, free agency, the depth chart, and from one year to the
   next the re-signings and the draft. The season inside it is season.js. No screen and no storage here: a franchise is a plain object that can be saved as it is.
   Money is in units of $100,000, so 155 is $15.5M. */
import { awards } from './awards.js';
import { COACHES } from './coaches.js';
import { bestFit } from './coachfit.js';
import { overall } from './overall.js';
import {
  LINEMEN,
  aged,
  fixed,
  freeNumber,
  giveTraits,
  groupOf,
  grow,
  invent,
  promise,
  retires,
  scoutMiss
} from './people.js';
import { noteYear, retire } from './records.js';
import { TEAMS, everyone, listed } from './roster.js';
import { finish, newSeason, standings, played } from './season.js';

export const CAP = 2000,
  FULL = 29, // spots on the team, every one of them to be filled
  SQUAD = 3, // and on the practice squad, which may stay empty
  YOUNG = 26, // the age from which nobody may be on it
  LOWEST = 10; // the least anyone is paid
const OPENING = 2080; // a strong team's opening payroll comes down to about this, so that it has someone to lose

/* The places at each position, how many of them start, and what a player there earns a year at 90, 75 and 60 OVR. */
export const GROUPS = {
  QB: { places: 1, start: 1, pay: [240, 120, 40] },
  RB: { places: 2, start: 1, pay: [90, 45, 15] },
  WR: { places: 4, start: 3, pay: [160, 80, 20] },
  TE: { places: 2, start: 1, pay: [90, 45, 15] },
  OL: { places: 5, start: 5, pay: [120, 60, 15] },
  K: { places: 1, start: 1, pay: [40, 20, 10] },
  DL: { places: 4, start: 4, pay: [160, 80, 20] },
  LB: { places: 4, start: 3, pay: [110, 55, 15] },
  CB: { places: 4, start: 2, pay: [140, 70, 20] },
  S: { places: 2, start: 2, pay: [100, 50, 15] }
};
export const NAMES = Object.keys(GROUPS);

/* ---------- contracts ---------- */

/* What he asks a year on a flat deal, to the nearest $500,000. A greedy man wants more; a loyal one takes less from the club
   he was with, which is the only one that can sign him while he is `held`. */
const GREED = 1.1,
  LOYALTY = 0.85;
export function worth(p) {
  const [elite, decent, bad] = GROUPS[groupOf(p.pos)].pay,
    v = overall(p),
    between = (lo, hi, from) => lo + ((hi - lo) * (v - from)) / 15,
    pay = v >= 90 ? elite : v >= 75 ? between(decent, elite, 75) : between(bad, decent, 60);
  const flat = Math.max(LOWEST, Math.round(pay / 5) * 5),
    share = p.trait === 'greedy' ? GREED : p.trait === 'loyal' && p.held ? LOYALTY : 1;
  return Math.max(LOWEST, Math.round(flat * share));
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
export const regulars = (f, team) => NAMES.flatMap(g => at(f, team, g));
export const squad = (f, team) => (f.squad?.[team] || []).map(id => f.players[id]);
export const signed = (f, team) => [...regulars(f, team), ...squad(f, team)];
export const hasSpot = (f, team, p) => f.depth[team][groupOf(p.pos)].length < GROUPS[groupOf(p.pos)].places;
export const maySquad = p => p.age < YOUNG;
export const squadRoom = (f, team) => f.squad[team].length < SQUAD;
const leave = (f, p) => {
  for (const list of [f.depth[p.team][groupOf(p.pos)], f.squad[p.team]])
    if (list.includes(p.id)) list.splice(list.indexOf(p.id), 1);
};
/* Up from the practice squad or down to it. `how`: { out, to } is who makes way and whether he is 'cut' or goes to the 'squad'. */
function makeWay(f, how) {
  if (!how?.out) return;
  if (how.to === 'squad') sendDown(f, how.out);
  else cut(f, how.out);
}
export function sendDown(f, id) {
  const p = f.players[id];
  leave(f, p);
  f.squad[p.team].push(id);
}
export function promote(f, id, how) {
  const p = f.players[id];
  leave(f, p);
  makeWay(f, how);
  enter(f, p.team, p);
}
function enter(f, team, p) {
  const order = f.depth[team][groupOf(p.pos)],
    ahead = order.findIndex(x => overall(f.players[x]) < overall(p));
  order.splice(ahead < 0 ? order.length : ahead, 0, p.id);
}
export const gaps = (f, team) => NAMES.reduce((n, g) => n + Math.max(0, GROUPS[g].places - f.depth[team][g].length), 0);
/* This year's payroll: salaries and the bills for cuts. An empty place costs nothing. */
export const payroll = (f, team) => signed(f, team).reduce((n, p) => n + p.deal.pay[0], 0) + f.bills[team];
export const room = (f, team) => CAP - payroll(f, team);
export const pool = f =>
  Object.values(f.players)
    .filter(p => !p.team && !p.held)
    .sort((a, b) => overall(b) - overall(a));
/* Those without a team whom not everyone may sign yet: `by` is the club whose deal with them ran out, or 'draft'. */
export const held = (f, by) =>
  Object.values(f.players)
    .filter(p => p.held === by)
    .sort((a, b) => overall(b) - overall(a));

export function cut(f, id) {
  const p = f.players[id];
  f.bills[p.team] += cutBill(p);
  leave(f, p);
  p.team = null;
  p.deal = null;
}
/* He joins ahead of the first man at his position who is not as good. */
export function sign(f, team, id, years, rising, how) {
  join(f, team, id, deal(worth(f.players[id]), years, rising), how);
}
function join(f, team, id, terms, how) {
  const p = f.players[id];
  makeWay(f, how);
  p.no = freeNumber(
    p,
    signed(f, team).map(x => x.no)
  );
  p.team = team;
  p.held = null;
  p.deal = terms;
  if (how?.squad) f.squad[team].push(id);
  else enter(f, team, p);
}
/* What you have to sign players with: how many you have, and the room under the cap. */
export const means = f => ({ left: room(f, f.team) });
/* Why your team cannot sign him on these terms, or ''. */
export function refusal(f, p, years, rising, { left } = means(f)) {
  return left < deal(worth(p), years, rising).pay[0] ? 'NOT ENOUGH CAP ROOM' : '';
}
/* Swap a man with the one above or below him. */
export function move(f, team, group, i, by) {
  const order = f.depth[team][group];
  if (order[i + by] === undefined) return;
  [order[i], order[i + by]] = [order[i + by], order[i]];
}

/* An empty place, which there can only be in the offseason, counts as a man who is not good at anything (`standIn`). He
   is there for the sums only: he never plays and no list of players shows him. */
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
            { length: Math.max(GROUPS[g].places, f.depth[id][g].length) },
            (_, i) => f.players[f.depth[id][g][i]] || standIn(id, g === 'OL' ? LINEMEN[i] : g, i)
          )
        ])
      );
      const { QB, RB, WR, TE, OL, K, DL, LB, CB, S } = men;
      return [
        id,
        {
          ...TEAMS[id],
          coach: coachOfClub(f, id),
          style: COACHES[coachOfClub(f, id)].style,
          qb: QB[0],
          skill: [WR[0], RB[0], TE[0], WR[1], WR[2]],
          bench: [...WR.slice(3), ...TE.slice(1), ...RB.slice(1)],
          ol: OL,
          k: K[0],
          def: [...DL.slice(0, 4), ...LB, ...CB, ...S, ...DL.slice(4)]
        }
      ];
    })
  );
}

/* ---------- coaches ---------- */

export const coachOfClub = (f, team) => f.coaches?.[team] || TEAMS[team].coach;
export function freeCoaches(f) {
  const busy = Object.keys(TEAMS).map(t => coachOfClub(f, t));
  return Object.keys(COACHES).filter(id => !busy.includes(id));
}
export const mayHire = f => f.phase !== 'season' && f.hired !== f.year;
export function hire(f, team, id) {
  f.coaches = { ...f.coaches, [team]: id };
}
const PATIENCE = 3; // years in a row a computer's team may miss the playoffs before it changes coaches
/* The computer's changes after a season, from the weakest up: [{ team, out, coach }]. */
function coachMoves(f, order, seeds) {
  const league = clubs(f),
    moves = [];
  f.missed ||= {};
  for (const team of order) {
    f.missed[team] = seeds.includes(team) ? 0 : (f.missed[team] || 0) + 1;
    if (team === f.team || f.missed[team] < PATIENCE) continue;
    const free = freeCoaches(f).map(id => COACHES[id]),
      best = bestFit(free, league[team], Object.values(league)),
      coach = Object.keys(COACHES).find(id => COACHES[id] === best);
    moves.push({ team, out: coachOfClub(f, team), coach });
    hire(f, team, coach);
    f.missed[team] = 0;
  }
  return moves;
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

/* Those beyond the places at a position, the least promising first: onto the practice squad if they may, or else off the
   team if `out`. */
function squeeze(f, team, out) {
  for (const g of NAMES)
    while (f.depth[team][g].length > GROUPS[g].places) {
      const p = at(f, team, g).reduce(lesser);
      if (maySquad(p) && squadRoom(f, team)) sendDown(f, p.id);
      else if (out) cut(f, p.id);
      else break;
    }
}
/* A franchise from before the 29 spots. In midseason everyone it has plays on and the empty spots are filled; in the
   offseason your own team keeps those it has too many of until you have chosen (`illegal`). */
export function upgrade(f) {
  traits(f);
  if (f.squad) {
    if (f.phase === 'season') fillAll(f); // begun when there were fewer spots
    return;
  }
  const teams = Object.keys(f.depth);
  f.squad = Object.fromEntries(teams.map(id => [id, []]));
  if (f.phase === 'season') fillAll(f);
  else for (const id of teams) squeeze(f, id, id !== f.team);
}

export function newFranchise(team, rng = Math.random) {
  const f = {
    v: 1,
    id: 'F' + Date.now().toString(36) + Math.floor(rng() * 1e6).toString(36),
    team,
    year: 1,
    phase: 'cuts', // then 'market', from the second year 'draft' and 'market' again, 'ready' and 'season'
    players: {},
    depth: {}, // team -> position -> player ids, best first
    squad: {}, // team -> the practice squad's player ids
    bills: {}, // team -> what its cuts cost this year
    coaches: {}, // team -> its coach, where he is not today's (coaches.js)
    missed: {}, // team -> years in a row without the playoffs
    market: null,
    draft: null, // from the second year: { order, pick, news }
    news: null, // and what the winter did: { retired, changes, coaches, seen }
    years: [], // how each past one ended
    season: null
  };
  for (const [id, t] of Object.entries(TEAMS)) {
    f.depth[id] = Object.fromEntries(NAMES.map(g => [g, []]));
    f.bills[id] = 0;
    f.squad[id] = [];
    for (const p of everyone(t)) {
      f.players[p.id] = { ...aged(p), team: id, deal: opening(p), past: [] };
      f.depth[id][groupOf(p.pos)].push(p.id);
    }
    squeeze(f, id, true);
    // a payroll far over the cap is brought down with rising deals, the dearest first: the bill comes later
    const dear = signed(f, id)
      .filter(p => p.deal.pay.length > 1)
      .sort((a, b) => b.deal.rate - a.deal.rate);
    for (const p of dear) if (payroll(f, id) > OPENING) p.deal = deal(p.deal.rate, p.deal.pay.length, true);
  }
  arrive(f, 'f', FREE, () => (rng() < GOOD ? 78 + rng() * 9 : 56 + rng() * 18), rng);
  traits(f);
  return f;
}
/* Whoever has not been given his trait yet gets it, those of a franchise begun before there were any too. */
const KNOWN = Object.fromEntries(
  Object.values(TEAMS)
    .flatMap(everyone)
    .map(p => [p.id, p.trait || null])
);
export const traits = f => giveTraits(f, KNOWN);
/* New players without a team, `counts` at each position; `ovr` rolls how good each is. */
function arrive(f, prefix, counts, ovr, rng) {
  const surnames = Object.values(f.players).map(p => p.name),
    list = [];
  for (const [g, count] of Object.entries(counts))
    for (let i = 0; i < count; i++) {
      const pos = g === 'OL' ? LINEMEN[i % 5] : g,
        id = prefix + String(list.length + 1).padStart(3, '0'),
        p = invent(id, pos, Math.round(ovr()), surnames, rng);
      surnames.push(p.name);
      list.push((f.players[id] = { ...p, team: null, deal: null, past: [] }));
    }
  return list;
}

/* ---------- the computer's teams ---------- */

/* How much a team's players at a position are worth on the field: starters count in full, the rest a little. */
const MATTERS = { QB: 3, K: 0.5 },
  BACKUP = 0.2;
const lesser = (a, b) => (promise(b) < promise(a) ? b : a);
function strength(group, ovrs) {
  const { places, start } = GROUPS[group],
    best = [...ovrs, ...Array(places).fill(WEAK)].sort((a, b) => b - a).slice(0, places);
  return best.reduce((n, v, i) => n + v * (i < start ? 1 : BACKUP), 0) * (MATTERS[group] || 1);
}
const ovrsAt = (f, team, group, except) =>
  at(f, team, group)
    .filter(p => p !== except)
    .map(promise);
const loss = (f, team, p) => {
  const g = groupOf(p.pos);
  return strength(g, ovrsAt(f, team, g)) - strength(g, ovrsAt(f, team, g, p));
};

const CHEAP = 20; // what a man signed only to fill a spot asks at most, and so what a computer's team keeps for each empty one
const spare = (f, team) => room(f, team) - CHEAP * gaps(f, team);
/* What cutting each of a team's players would save, and how much he would be missed. */
const costs = (f, team) =>
  signed(f, team).map(p => ({
    p,
    saves: p.deal.pay[0] - cutBill(p) - (f.squad[team].includes(p.id) ? 0 : CHEAP),
    lost: f.squad[team].includes(p.id) ? Math.max(0.5, (promise(p) - 66) / 3) : Math.max(0.5, loss(f, team, p))
  }));
const leastMissed = (list, short) =>
  list.filter(x => x.saves >= short).reduce((a, b) => (a && a.lost <= b.lost ? a : b), null);

/* Over the cap: the least missed man whose salary is enough goes, or else the one who saves most for what he is worth. */
export function trim(f, team) {
  while (spare(f, team) < 0) {
    const list = costs(f, team),
      out = leastMissed(list, -spare(f, team)) || list.sort((a, b) => b.saves / b.lost - a.saves / a.lost)[0];
    if (out.saves <= 0) return;
    news(f, team, 'CUT', out.p);
    cut(f, out.p.id);
  }
}

const WANTED = 2; // the least improvement worth a signing
/* One signing from `list`: the one who would help most and fits under the cap, in place of the last man there if the
   position is full. If need be, someone who would be missed less goes to make room. True if someone was signed. */
export function shop(f, team, list = pool(f), what = 'SIGNED') {
  const picks = f.phase === 'market' && f.draft && !f.market.late ? ROOKIES : 0;
  const others = costs(f, team);
  let best = null;
  for (const p of list) {
    const g = groupOf(p.pos),
      now = at(f, team, g),
      out = now.length < GROUPS[g].places ? null : now.reduce(lesser),
      gain = strength(g, [...ovrsAt(f, team, g, out), promise(p)]) - strength(g, ovrsAt(f, team, g));
    if (gain < WANTED || (best && gain <= best.gain)) continue;
    const have = spare(f, team) - picks + (out ? out.deal.pay[0] - cutBill(out) : CHEAP),
      rising = worth(p) > have,
      years = Math.min(longest(p), rising || overall(p) >= 75 ? 3 : 1),
      short = deal(worth(p), years, rising).pay[0] - have,
      makeRoom =
        short > 0
          ? leastMissed(
              others.filter(x => groupOf(x.p.pos) !== g),
              short
            )
          : null,
      net = gain - (makeRoom ? makeRoom.lost : 0);
    if ((short <= 0 || makeRoom) && net >= WANTED && (!best || net > best.gain))
      best = { p, outs: [out, makeRoom?.p].filter(Boolean), gain: net, years, rising };
  }
  if (!best) return false;
  for (const out of best.outs) {
    news(f, team, 'CUT', out);
    cut(f, out.id);
  }
  sign(f, team, best.p.id, best.years, best.rising);
  news(f, team, what, best.p);
  return true;
}

/* ---------- free agency ---------- */

const TURNS = 400; // far more than it ever takes
function news(f, team, what, p) {
  f.market.news.push({ team, what, id: p.id });
}

/* The computer's teams get under the cap and keep whom they can of those whose deals ran out. Then everyone takes turns
   from the weakest up until a whole round passes. It opens again, `late`, after the draft. */
export function openMarket(f) {
  const total = id => signed(f, id).reduce((n, p) => n + overall(p), 0);
  const late = f.phase === 'draft';
  stock(f);
  f.phase = 'market';
  f.market = {
    order: f.draft ? f.draft.order : Object.keys(TEAMS).sort((a, b) => total(a) - total(b)),
    late,
    turn: 0,
    passes: 0,
    turns: 0,
    out: false, // you have said you are done
    news: [] // since your last turn
  };
  for (const id of f.market.order)
    if (id !== f.team) {
      trim(f, id);
      while (shop(f, id, held(f, id), 'KEPT'));
    }
  if (!late) for (const p of Object.values(f.players)) if (p.held !== 'draft') p.held = null;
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
  f.phase = f.draft && !m.late ? 'draft' : 'ready';
  if (f.phase === 'ready') {
    for (const team of m.order)
      if (team !== f.team) {
        stock(f);
        trim(f, team);
        fill(f, team);
      }
    stock(f);
  }
  if (f.phase === 'draft') pickOn(f);
}
/* There is always someone at every position who plays for little, so that no spot has to stay empty. */
function stock(f) {
  const cheap = g => pool(f).filter(p => groupOf(p.pos) === g && worth(p) <= CHEAP).length;
  f.stocked = (f.stocked || 0) + 1;
  arrive(
    f,
    'w' + f.stocked + '-',
    Object.fromEntries(NAMES.map(g => [g, Math.max(0, GROUPS[g].places + 1 - cheap(g))])),
    () => 52 + Math.random() * 7,
    Math.random
  );
  traits(f);
}
function fillAll(f) {
  for (const team of Object.keys(f.depth)) {
    if (!gaps(f, team)) continue;
    stock(f);
    fill(f, team);
  }
}
/* The cheapest free agent for every empty spot, the best of those who ask the same. */
export function fillers(f, team) {
  const used = new Set(),
    list = [];
  for (const g of NAMES)
    for (let n = f.depth[team][g].length; n < GROUPS[g].places; n++) {
      const p = pool(f)
        .filter(p => groupOf(p.pos) === g && !used.has(p))
        .reduce((a, b) => (a && worth(a) <= worth(b) ? a : b), null);
      if (p) list.push({ p, g, n: n + 1 });
      used.add(p);
    }
  return list;
}
export function fill(f, team) {
  for (const { p } of fillers(f, team)) sign(f, team, p.id, 1, false);
}
/* The computer's practice squad after a winter: up goes whoever is better than a regular, and nobody stays too long. */
function tend(f, team) {
  for (const p of squad(f, team)) {
    if (hasSpot(f, team, p)) {
      promote(f, p.id);
      continue;
    }
    const last = at(f, team, groupOf(p.pos)).reduce((a, b) => (overall(b) < overall(a) ? b : a));
    if (overall(p) > overall(last)) promote(f, p.id, { out: last.id, to: maySquad(last) ? 'squad' : 'cut' });
    else if (!maySquad(p)) cut(f, p.id);
  }
}
/* Where the computer puts a new man, and who makes way. */
function wayFor(f, team, p) {
  if (hasSpot(f, team, p)) return null;
  const last = at(f, team, groupOf(p.pos)).reduce(lesser),
    stash = maySquad(p) && squadRoom(f, team);
  if (overall(p) <= overall(last) && stash) return { squad: true };
  if (maySquad(last) && squadRoom(f, team)) return { out: last.id, to: 'squad' };
  return { out: last.id, to: 'cut' };
}
/* Your turn: sign him, pass, or leave the rest to the others. */
export function takeTurn(f, { id, years, rising, done, how, filled } = {}) {
  if (id) sign(f, f.team, id, years, rising, how);
  if (filled) fill(f, f.team);
  f.market.out ||= !!done;
  f.market.news = [];
  next(f, !!id || !!filled);
  play(f);
}

/* ---------- the draft ---------- */

export const ROUNDS = [40, 20, 10]; // what a pick of each round is paid, for three years
const TERM = 3,
  ROOKIES = 70; // the cap room a computer's team keeps for its picks
/* A class of 40: a few stars, many who will never start. */
const CLASS = { QB: 3, RB: 3, WR: 6, TE: 3, OL: 6, K: 1, DL: 7, LB: 4, CB: 4, S: 3 };
const readiness = rng => 52 + rng() * 16 + (rng() < 0.2 ? 4 + rng() * 10 : 0),
  ceiling = (now, rng) => Math.min(97, Math.round(now + 3 + 25 * rng() * Math.sqrt(rng())));

function draftClass(f, rng) {
  for (const p of arrive(f, 'r' + f.year + '-', CLASS, () => readiness(rng), rng)) {
    p.age = 21 + Math.floor(rng() * 3);
    p.pot = ceiling(overall(p), rng);
    p.miss = scoutMiss(rng);
    p.held = 'draft';
  }
  traits(f);
}
/* Whose pick it is, and which: { team, round, number }; null once it is over. */
export function onClock(f) {
  const { order, pick } = f.draft,
    round = Math.floor(pick / order.length);
  return round < ROUNDS.length ? { team: order[pick % order.length], round, number: pick + 1 } : null;
}
export const myPicks = f =>
  ROUNDS.map((_, r) => r * f.draft.order.length + f.draft.order.indexOf(f.team) + 1).filter(n => n > f.draft.pick);
function take(f, id, how) {
  const { team, round, number } = onClock(f);
  join(f, team, id, deal(ROUNDS[round], TERM, false), how);
  f.draft.news.push({ team, id, number });
  (f.draft.log ||= []).push({ team, id, number });
  f.draft.pick++;
}
/* The computer's pick: who helps most, now and later, and between equals whoever has the most to him. */
function choose(f, team) {
  const score = p => {
    const g = groupOf(p.pos),
      out = at(f, team, g).length < GROUPS[g].places ? null : at(f, team, g).reduce(lesser);
    return strength(g, [...ovrsAt(f, team, g, out), promise(p)]) - strength(g, ovrsAt(f, team, g)) + promise(p) / 2;
  };
  return held(f, 'draft').reduce((a, b) => (score(b) > score(a) ? b : a)).id;
}
/* The computer's picks, up to yours or to the end. */
function pickOn(f) {
  for (let now = onClock(f); now; now = onClock(f)) {
    if (now.team === f.team) return;
    const id = choose(f, now.team);
    take(f, id, wayFor(f, now.team, f.players[id]));
  }
  for (const p of held(f, 'draft')) p.held = null; // the undrafted can be signed by anyone
}
export function draftHim(f, id, how) {
  f.draft.news = [];
  take(f, id, how);
  pickOn(f);
}

/* ---------- the year ---------- */

/* Why your team cannot go on as it is, or ''. */
export function illegal(f) {
  if (room(f, f.team) < 0) return 'OVER THE CAP';
  const over = NAMES.find(g => f.depth[f.team][g].length > GROUPS[g].places);
  if (over) return 'TOO MANY ' + over;
  return squad(f, f.team).some(p => !maySquad(p)) ? 'P SQUAD: OVER ' + (YOUNG - 1) : '';
}

/* The season is behind you: some retire, everyone is a year older, contracts run down and a new class is ready. */
export function nextOffseason(f, rng = Math.random) {
  const rows = standings(f.season),
    me = rows.find(r => r.team === f.team),
    brief = p => ({
      name: p.first[0] + '. ' + p.name,
      pos: p.pos,
      age: p.age,
      ovr: overall(p),
      team: p.team || p.past.at(-1)?.team
    }),
    { seeds } = f.season,
    retired = [],
    changes = {}; // player id -> what the winter did to his OVR, of those on a team
  f.years = [
    ...(f.years || []),
    { year: f.year, champion: f.season.champion, w: me.w, l: me.l, finish: finish(f.season) }
  ];
  f.year++;
  f.phase = 'cuts';
  f.market = f.season = null;
  f.draft = { order: rows.map(r => r.team).reverse(), pick: 0, news: [] };
  for (const [id, p] of Object.entries(f.players)) {
    const idle = !p.team && (p.age >= 29 || promise(p) < 70), // a year without a team is the end for most
      by = grow(p, rng);
    if (idle || retires(p, rng)) {
      const honored = retire(f, p);
      if (p.team || honored) retired.push({ ...brief(p), honored });
      delete f.players[id];
      continue;
    }
    if (!p.team) continue;
    if (by) changes[id] = by;
    const d = p.deal;
    d.paid += d.pay.shift();
    d.served++;
    if (!d.pay.length) {
      p.held = p.team;
      p.team = p.deal = null;
    }
  }
  for (const team of Object.keys(f.depth)) {
    f.bills[team] = 0;
    f.squad[team] = f.squad[team].filter(id => f.players[id]?.team === team);
    for (const g of NAMES)
      f.depth[team][g] = f.depth[team][g]
        .filter(id => f.players[id]?.team === team)
        .sort((a, b) => overall(f.players[b]) - overall(f.players[a]));
  }
  f.news = { retired: retired.sort((a, b) => b.ovr - a.ovr), changes, seen: false };
  for (const team of Object.keys(f.squad)) {
    if (team !== f.team) tend(f, team);
    squeeze(f, team, team !== f.team);
  }
  f.news.coaches = coachMoves(f, f.draft.order, seeds);
  draftClass(f, rng);
}

export function startSeason(f) {
  fillAll(f);
  f.season = newSeason(f.team, Object.keys(TEAMS), f.year);
  f.phase = 'season';
}

/* Who won what on the regular season so far, with the teams' records. */
export function seasonAwards(s, clubs) {
  const players = Object.values(clubs).flatMap(t => listed(t).map(p => ({ ...p, team: t.id }))),
    records = Object.fromEntries(standings(s).map(r => [r.team, r]));
  return { records, won: awards(players, s.stats, records) };
}

/* What is kept of a player's season. */
export const yearOf = (s, p, won = []) => ({
  year: s.number,
  team: p.team,
  ovr: overall(p),
  games: played(s, p),
  stats: s.stats[p.id] || {},
  won
});
/* The season is over: each player's year goes into his history. */
export function closeYear(f) {
  const s = f.season,
    { won } = seasonAwards(s, clubs(f)),
    prizes = { MVP: won.mvp.slice(0, 1), DMVP: won.dmvp.slice(0, 1), 'ALL-PRO': won.allPro };
  for (const p of Object.values(f.players))
    if (p.team)
      p.past.push(
        yearOf(
          s,
          p,
          Object.keys(prizes).filter(k => prizes[k].some(x => x.p.id === p.id))
        )
      );
  noteYear(f);
}

/* Your team by position: its players, the average of the starters (an empty spot counts as its stand-in, 50), and whether
   that is among the three worst of the eight teams or a starter is missing. */
export function needs(f) {
  const mean = (team, g) => {
    const v = at(f, team, g).slice(0, GROUPS[g].start).map(overall);
    while (v.length < GROUPS[g].start) v.push(50);
    return v.reduce((a, b) => a + b) / v.length;
  };
  return NAMES.map(g => {
    const avg = mean(f.team, g),
      men = at(f, f.team, g).slice(0, GROUPS[g].places),
      better = Object.keys(TEAMS).filter(t => t !== f.team && mean(t, g) > avg).length;
    return { g, avg: Math.round(avg), men, need: better >= 5 || men.length < GROUPS[g].places };
  });
}
