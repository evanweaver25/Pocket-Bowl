/* The defensive playbook: four packages with four calls each, and where all eleven line up for one of them.
   What a man does is his job, and defense.js plays it: `cover` a receiver, hold a `zone`, stay on top of a `deep` part of
   the field, or rush. Before the snap most calls look alike: everybody underneath lines up as if in man. */
import { LAB } from './lab.js';
import { CX, PPY, TOP_GOAL, W, clamp } from './constants.js';
import { G } from './state.js';

export const PACKAGES = {
  // in the order the call screen lists them
  base: { name: 'BASE', calls: ['c1', 'c2', 'c3', 'c4'] },
  nickel: { name: 'NICKEL', calls: ['robber', 'man2', 'c3', 'c4'] },
  dime: { name: 'DIME', calls: ['robber', 'man2', 'c4', 'c6'] },
  goal: { name: 'GOAL LINE', calls: ['lock', 'gap', 'edge', 'wall'] }
};
export const CALLS = {
  c1: { name: 'COVER 1', man: true },
  c2: { name: 'COVER 2' },
  c3: { name: 'COVER 3' },
  c4: { name: 'COVER 4' },
  c6: { name: 'COVER 6' },
  man2: { name: 'COVER 2 MAN', man: true },
  robber: { name: 'COVER 1 ROBBER', man: true },
  lock: { name: 'MAN LOCK', man: true },
  gap: { name: 'GAP JAM', man: true },
  edge: { name: 'EDGE CRASH', man: true },
  wall: { name: 'ZONE WALL' }
};
export const isMan = call => !!CALLS[call].man;
export const callName = ({ pkg, call }) => PACKAGES[pkg].name + ' ' + CALLS[call].name;

/* Calls saved before there were packages had a front and man or zone. */
const OLD = {
  43: ['base', 'c1', 'c2'],
  34: ['base', 'c1', 'c2'],
  nickel: ['nickel', 'man2', 'c4'],
  dime: ['dime', 'man2', 'c4']
};
export function asCall(d) {
  if (!d) return null;
  if (PACKAGES[d.pkg]?.calls.includes(d.call)) return d;
  const [pkg, man, zone] = OLD[d.align] || OLD[43];
  return { pkg, call: d.coverage === 'zone' ? zone : man, blitz: d.blitz || [], fake: d.fake || [] };
}

/* The men up front. dl is the x offset of each lineman, best rusher first, pinch and crash the same for GAP JAM and EDGE CRASH.
   lb and cb are how many linebackers and corners there are besides the outside linebacker who rushes in a 3-4 (`olb`).
   The coach decides which front his base and his goal line package use. */
const FRONTS = {
  '4-3': { dl: [-24, 24, -8, 8], lb: 3, cb: 2 },
  '3-4': { dl: [-26, 26, 0], olb: true, lb: 3, cb: 2 },
  '6-2': {
    dl: [-38, 38, -8, 8, -23, 23],
    pinch: [-34, 34, -5, 5, -16, 16],
    crash: [-46, 46, -8, 8, -23, 23],
    lb: 2,
    cb: 2
  },
  '5-3': { dl: [-34, 34, -16, 16, 0], pinch: [-30, 30, -10, 10, 0], crash: [-44, 44, -16, 16, 0], lb: 3, cb: 2 },
  nickel: { dl: [-24, 24, -8, 8], lb: 2, cb: 3 },
  dime: { dl: [-24, 24, -8, 8], lb: 1, cb: 4 }
};
const frontOf = (pkg, coach) => FRONTS[pkg === 'base' ? coach.baseFront : pkg === 'goal' ? coach.goalFront : pkg];

/* Zones underneath, left to right: [x from center, yards deep, radius]. In Cover 6 they are listed from the strong side. */
const UNDER = {
  c2: [
    [-105, 5, 38],
    [-45, 8, 42],
    [0, 9, 42],
    [45, 8, 42],
    [105, 5, 38]
  ],
  c3: [
    [-80, 6, 40],
    [-27, 8, 38],
    [27, 8, 38],
    [80, 6, 40]
  ],
  c4: [
    [-58, 7, 44],
    [0, 7, 44],
    [58, 7, 44]
  ],
  c6: [
    [75, 6, 42],
    [20, 8, 40],
    [-38, 8, 42]
  ]
};
const FLAT = [-105, 5, 38], // the corner on the weak side of a Cover 6
  HOLE = [0, 6, 36], // a spare linebacker in man
  LURK = [0, 10, 48]; // the robber
const CLOSE_CB = 3.5; // yards off the line for a corner in Cover 1
const WIDE = 65, // px from the middle where each of two deep safeties lines up,
  DEEP = 13, // how many yards back,
  CORNER = 10; // and how deep a corner plays with a deep part of the field
const RANK = { WR: 0, TE: 1, RB: 2 },
  USUAL = ['WR', 'RB', 'TE', 'WR', 'WR'],
  PLAIN = { baseFront: '4-3', goalFront: '6-2' };
const byX = (a, b) => a.x - b.x;
const deep = (x, yd, lo, hi) => ({ x, yd, lo, hi: hi === W ? W + 1 : hi });

/* Everybody's man if this were man: the best receivers (wide ones first) get the best cover men, corners before the safety
   before the linebackers. Then corners trade among themselves, and linebackers too, so that nobody runs across the field. */
function matchUp(men, players, pos) {
  const order = players
    .map((p, i) => ({ i, x: p.x, rank: RANK[pos[i]] }))
    .sort((a, b) => a.rank - b.rank || Math.abs(b.x - CX) - Math.abs(a.x - CX));
  men.forEach((m, k) => (m.man = order[k]));
  for (const role of ['CB', 'LB']) {
    const group = men.filter(m => m.role === role && m.man).sort((a, b) => a.home - b.home),
      theirs = group.map(m => m.man).sort(byX);
    group.forEach((m, k) => (m.man = theirs[k]));
  }
}

/* The eleven for a call against this play: { role, n (which man at his position), x, yd, and his job }. */
export function defLayout({ players, pos = USUAL, mirror }, pkg = 'base', call = 'c2', coach = PLAIN) {
  const F = frontOf(pkg, coach),
    man = isMan(call),
    goal = pkg === 'goal',
    te = pos.indexOf('TE'),
    // the strong side is the tight end's; without one, the side with more receivers
    s =
      Math.sign(te >= 0 ? players[te].x - CX : players.reduce((sum, p) => sum + Math.sign(p.x - CX), 0)) ||
      (mirror ? -1 : 1),
    line = (call === 'gap' && F.pinch) || (call === 'edge' && F.crash) || F.dl;
  const dl = line.map((dx, n) => ({ role: 'DL', n, x: CX + dx, yd: 1.3 }));
  if (goal) {
    dl.forEach((d, n) => {
      if (n < 2) d.edge = true;
      if (call !== 'wall') d.lane = d.x;
      if (call === 'edge' && n < 2) d.seal = true;
    });
  }
  const cbs = [-105, 105, 60 * s, -60 * s].slice(0, F.cb).map((home, n) => ({ role: 'CB', n, home })),
    lbs = [40 * s, -40 * s, 0].slice(0, F.lb).map((home, n) => ({ role: 'LB', n, home })),
    ss = { role: 'S', ss: true },
    fs = { role: 'S', fs: true };
  const inTheBox = goal || call === 'c1' || call === 'c3', // the strong safety comes down among the cover men
    men = inTheBox ? [...cbs, ss, ...lbs] : [...cbs, ...lbs];
  matchUp(men, players, pos);

  // where they stand
  const DEPTH = !goal ? { CB: 7, LB: 4.2, S: 6 } : man ? { CB: 1.6, LB: 2.4, S: 4 } : { CB: 5, LB: 3.4, S: 6 };
  for (const m of men) {
    const edge = m.role === 'CB' ? 16 : 40;
    m.x = m.man ? clamp(m.man.x, edge, W - edge) : CX;
    m.yd = LAB.smart && call === 'c1' && m.role === 'CB' ? CLOSE_CB : DEPTH[m.role];
  }
  if (call === 'gap') [...lbs].sort(byX).forEach((m, k) => (m.x = CX + (k - (lbs.length - 1) / 2) * 14));
  if (!goal) {
    const alone = inTheBox || call === 'robber';
    Object.assign(fs, { x: alone ? CX : CX - WIDE * s, yd: DEEP });
    if (call === 'robber') Object.assign(ss, { x: CX + 18 * s, yd: 10 });
    else if (!inTheBox) Object.assign(ss, { x: CX + WIDE * s, yd: DEEP });
  }

  // what they do
  const hand = (list, spots) => [...list].sort(byX).forEach((m, k) => (m.zone = spots[k]));
  const corners = [...cbs].sort(byX),
    left = corners[0],
    right = corners[corners.length - 1],
    inside = men.filter(m => m !== left && m !== right),
    half = (m, side) => (m.deep = deep(CX + side * WIDE, DEEP, side < 0 ? 0 : CX, side < 0 ? CX : W)),
    quarter = (m, k) =>
      (m.deep = deep((W * (k + 0.5)) / 4, m.role === 'S' ? DEEP : CORNER, (W * k) / 4, (W * (k + 1)) / 4));
  if (man) {
    for (const m of men) {
      if (m.man) m.cover = m.man.i;
      else Object.assign(m, { zone: HOLE, spare: true });
      if (goal) m.press = true;
    }
    if (call === 'man2') {
      half(ss, s);
      half(fs, -s);
    } else if (!goal) {
      fs.deep = deep(CX, DEEP, 0, W);
      if (call === 'robber') Object.assign(ss, { zone: LURK, rob: LAB.smart });
    }
  } else if (call === 'c2') {
    half(ss, s);
    half(fs, -s);
    hand(men, UNDER.c2);
  } else if (call === 'c3') {
    left.deep = deep(W / 6, CORNER, 0, W / 3);
    fs.deep = deep(CX, DEEP, W / 3, (W * 2) / 3);
    right.deep = deep((W * 5) / 6, CORNER, (W * 2) / 3, W);
    hand(inside, UNDER.c3);
  } else if (call === 'c4') {
    [left, ...[ss, fs].sort(byX), right].forEach(quarter);
    hand(inside, UNDER.c4);
  } else if (call === 'c6') {
    const [strong, weak] = s > 0 ? [right, left] : [left, right];
    quarter(strong, s > 0 ? 3 : 0);
    quarter(ss, s > 0 ? 2 : 1);
    half(fs, -s);
    weak.zone = [FLAT[0] * s, FLAT[1], FLAT[2]];
    hand(
      inside,
      UNDER.c6.map(([dx, yd, r]) => [dx * s, yd, r]).sort((a, b) => a[0] - b[0])
    );
  } else {
    // the wall: three share the goal line, or what is in front of them farther out, with the linebackers under them
    const yd = clamp((G.losY - TOP_GOAL + 8) / PPY, 4, 8);
    hand(
      [left, ss, right],
      [
        [-88, yd, 48],
        [0, yd, 44],
        [88, yd, 48]
      ]
    );
    hand(
      lbs,
      lbs.length === 2
        ? [
            [-36, 2.2, 36],
            [36, 2.2, 36]
          ]
        : [
            [-56, 2.2, 32],
            [0, 2.2, 32],
            [56, 2.2, 32]
          ]
    );
  }
  const olb = F.olb ? [{ role: 'LB', n: F.lb, x: CX + 40 * s, yd: 2.5, rush: true }] : [];
  return [...dl, ...men, ...olb, ...(inTheBox ? [] : [ss]), ...(goal ? [] : [fs])];
}
