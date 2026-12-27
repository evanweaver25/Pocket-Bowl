/* Who is on the field, and who does what there. The best men play, but a type can earn a job of its own: the power back with a yard
   to go, the receiving back on third and long, the deep threat on the deepest route. A specialist only takes over from a man who is
   less than LOSES better than he is, and a tired man sits down whatever his job (stamina.js).
   Your own team does this too, unless AUTO SUBS is off in the menu; then your starters stay in. */
import { is } from './archetypes.js';
import { PPY, TOP_GOAL } from './constants.js';
import { fit, overall } from './overall.js';
import { ROSTER } from './roster.js';
import { left, resting } from './stamina.js';
import { G, yardsToGo } from './state.js';

const LOSES = 10; // OVR points

/* What the down asks for: 'short' for a yard or two or at the goal line, 'long' when everybody expects a pass. */
export function moment() {
  const toGo = yardsToGo();
  if (G.two || toGo <= 2 || G.losY - TOP_GOAL <= 3 * PPY) return 'short';
  return G.down >= 3 && toGo >= 5 ? 'long' : '';
}
const changes = side => side !== 'home' || G.auto || G.subs;

/* `list` best first: the rested ones, the specialist in front of them if the job calls for one, then those who need a rest. */
function lineup(side, list, want) {
  if (!changes(side)) return list;
  const ready = list.filter(p => !resting(side, p)),
    tired = list.filter(p => resting(side, p)).sort((a, b) => left(side, b) / b.sta - left(side, a) / a.sta),
    man = want && !is(ready[0], want) && ready.find(p => is(p, want) && overall(ready[0]) - overall(p) < LOSES);
  return [...(man ? [man, ...ready.filter(p => p !== man)] : ready), ...tired];
}

const JOBS = {
  RB: { short: 'POWER', long: 'RECEIVING' },
  TE: { short: 'BLOCKER', long: 'RECEIVING' }
};
const atSpot = (side, pos) => {
  const { skill, bench } = ROSTER[side];
  return lineup(
    side,
    [...skill, ...bench].filter(p => p.pos === pos),
    JOBS[pos]?.[moment()]
  );
};
/* The back who would be handed the ball now. */
export const backOf = side => atSpot(side, 'RB')[0];

/* The five skill players for a formation (`pos` lists the position at each spot) and, on a pass, their routes. A starter keeps his
   own spot when it still calls for his position; any other spot takes the next man at that position. */
export function personnel(side, pos, play) {
  const depth = { WR: atSpot(side, 'WR'), RB: atSpot(side, 'RB'), TE: atSpot(side, 'TE') },
    next = { WR: 0, RB: 0, TE: 0 },
    first = ROSTER[side].skill.map(p => depth[p.pos][next[p.pos]++]),
    all = [...first, ...Object.values(depth).flat()],
    used = new Set(first.filter((p, i) => p && p.pos === pos[i]));
  // short of receivers, the back or the tight end who would be best at it
  const spare = () =>
    all.filter(p => p && !pos.includes(p.pos) && !used.has(p)).reduce((a, b) => (fit(b, 'WR') > fit(a, 'WR') ? b : a));
  const five = pos.map((at, i) => {
    if (first[i]?.pos === at) return first[i];
    const man = all.find(p => p && p.pos === at && !used.has(p)) || spare();
    used.add(man);
    return man;
  });
  if (play?.kind === 'pass') routes(five, play);
  return five;
}

/* The receivers trade places so that each type gets the route for him. Not every time, or the deep man would give it away. */
const USUALLY = 0.7,
  DEEP = 12, // yards: how far a route must go to count as deep
  GOES_ON = 10, // yards it is worth more if he keeps running
  CLOSE = 3; // yards: near enough to the one he wants
const reach = ({ route, cont }) => (route.length ? route[route.length - 1][1] : 0) + (cont ? GOES_ON : 0);
function routes(five, { players }) {
  if (G.trade > USUALLY) return;
  const spots = five.map((p, i) => i).filter(i => five[i].pos === 'WR'),
    far = i => reach(players[i]),
    set = new Set(),
    find = (type, k) => spots.filter(i => !set.has(i) && is(five[i], type)).sort((a, b) => five[b][k] - five[a][k])[0],
    give = (from, good, to) => {
      if (from === undefined) return;
      if (!good(from) && !set.has(to)) {
        [five[from], five[to]] = [five[to], five[from]];
        set.add(to);
      } else set.add(from);
    };
  if (spots.length < 2) return;
  const deepest = spots.reduce((a, b) => (far(b) > far(a) ? b : a)),
    shortest = spots.reduce((a, b) => (far(b) < far(a) ? b : a)),
    inside = i => i > 0 && i < 4;
  if (far(deepest) >= DEEP) give(find('DEEP THREAT', 'spd'), i => far(i) >= far(deepest) - CLOSE, deepest);
  give(find('POSSESSION', 'cth'), i => far(i) <= far(shortest) + CLOSE, shortest);
  if (spots.some(inside)) give(find('PLAYMAKER', 'juk'), inside, spots.filter(inside).pop());
}

/* The men for a defensive layout (calls.js). Where a team has too few at a position, the one of the others who would be best
   there comes on. */
export function eleven(side, layout, five) {
  const { def } = ROSTER[side],
    goal = G.pkg === 'goal',
    small = G.pkg === 'nickel' || G.pkg === 'dime',
    now = moment(),
    want = {
      DL: goal || now === 'short' ? 'RUN STUFFER' : now === 'long' ? 'RUSHER' : null,
      LB: small ? 'COVERAGE' : 'RUN STOPPER'
    },
    on = {};
  for (const pos of ['DL', 'LB', 'CB'])
    on[pos] = chosen(
      side,
      def.filter(p => p.pos === pos),
      layout.filter(L => L.role === pos).length,
      want[pos]
    );
  // with three corners or more, a ball hawk plays outside
  if (on.CB.length > 2) on.CB.sort((a, b) => is(b, 'BALL HAWK') - is(a, 'BALL HAWK'));
  const men = layout.map(L => (L.role === 'S' ? safety(side, L.ss) : on[L.role][L.n]));
  shadow(layout, men, five);
  layout.forEach(
    (L, i) => (men[i] ||= def.filter(p => !men.includes(p)).reduce((a, b) => (fit(b, L.role) > fit(a, L.role) ? b : a)))
  );
  return men;
}
/* In man coverage a lockdown corner takes their best receiver, wherever he lines up. */
function shadow(layout, men, five) {
  const wide = five.filter(p => p.pos === 'WR');
  if (!wide.length) return;
  const star = five.indexOf(wide.reduce((a, b) => (overall(b) > overall(a) ? b : a))),
    there = layout.findIndex(L => L.role === 'CB' && L.cover === star),
    [him] = men.filter((p, i) => layout[i].role === 'CB' && is(p, 'LOCKDOWN')).sort((a, b) => b.cov - a.cov);
  if (there < 0 || !him) return;
  const from = men.indexOf(him);
  [men[there], men[from]] = [him, men[there]];
}
/* The best `n`, but each specialist on the bench replaces the worst of those who are not, if he is nearly as good. */
function chosen(side, list, n, want) {
  if (!changes(side)) return list.slice(0, n);
  const order = lineup(side, list),
    on = order.slice(0, n);
  if (!want) return on;
  for (const man of order.slice(n).filter(p => is(p, want) && !resting(side, p))) {
    const worst = on.filter(p => !is(p, want)).reduce((a, b) => (a && overall(a) <= overall(b) ? a : b), null);
    if (worst && overall(worst) - overall(man) < LOSES) on[on.indexOf(worst)] = man;
  }
  return on;
}
/* The strong safety, or the free one: the better cover man stays deep, unless their types say otherwise. */
function safety(side, strong) {
  const two = ROSTER[side].def.filter(p => p.pos === 'S').sort((a, b) => b.cov - a.cov),
    [a, b] = two,
    deep = p => is(p, 'CENTER FIELD') - is(p, 'ENFORCER');
  if (b && deep(b) > deep(a)) two.reverse();
  return two[strong ? 1 : 0];
}
