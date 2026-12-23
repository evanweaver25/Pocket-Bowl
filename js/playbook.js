/* Offensive plays and defensive alignments (4-3, 3-4, nickel, dime) with their man and zone assignments. */
import { CX, PPY, W, clamp } from './constants.js';
import { G } from './state.js';

export const isKick = p => p.kind === 'fg' || p.kind === 'punt' || p.kind === 'kickoff';

/* Formations. The five skill spots in every play are, in order: wide left (WR), backfield (RB), tight right (TE), right slot (WR), wide right (WR).
   A formation says who fills each spot (pos) and where a spot lines up when that changes it (move). */
export const FORMATIONS = [
  { id: '5wr', label: ['5 WR', 'EMPTY'], pos: ['WR', 'WR', 'WR', 'WR', 'WR'], move: { 1: { x: 62, back: .6 }, 2: { x: 176, back: .6 } } },
  { id: '4wr', label: ['4 WR', 'TE'], pos: ['WR', 'WR', 'TE', 'WR', 'WR'], move: { 1: { x: 62, back: .6 } } },
  { id: '3wr', label: ['3 WR', 'TE RB'], pos: ['WR', 'RB', 'TE', 'WR', 'WR'], move: {} },
  { id: '2te', label: ['2 WR', '2TE RB'], pos: ['WR', 'RB', 'TE', 'TE', 'WR'], move: { 3: { x: 190, back: 1.2 } } },
  { id: '2rb', label: ['2 WR', 'TE 2RB'], pos: ['WR', 'RB', 'TE', 'RB', 'WR'], move: { 3: { back: 4.5 } } }
];
const DEFAULT_FORMATION = '3wr';
export const formationOf = id => FORMATIONS.find(f => f.id === id) || FORMATIONS.find(f => f.id === DEFAULT_FORMATION);

/* Handoffs and the screen need a running back, so they are not offered without one. */
export const playable = (pl, f) => isKick(pl) || f.pos[1] === 'RB' || !!pl.qbRun || (pl.kind !== 'run' && !pl.needsBack);
/* The sneak is for short yardage only. */
const SNEAK_MAX = 2;
export const tooLong = pl => pl.qbRun === 'sneak' && Math.round((G.losY - G.fdY) / PPY) > SNEAK_MAX;

/* Half the time a play is run the other way round (G.mirror), so the tight end and the slot are not always on the right. */
const SIDES = { left: 'right', right: 'left', LEFT: 'RIGHT', RIGHT: 'LEFT' };
const otherSide = text => text.replace(/\b(left|right)\b/gi, w => SIDES[w]);
/* A play named for a side still goes to that side: flipped, SWEEP LEFT is SWEEP RIGHT the other way round. */
const twin = pl => PLAYS.find(q => q.name === otherSide(pl.name));
const flipRoute = route => route && route.map(([dx, dy]) => [-dx, dy]);
const mirrored = pl => ({
  ...pl,
  mirror: true,
  name: otherSide(pl.name),
  desc: otherSide(pl.desc),
  side: pl.side && -pl.side,
  qbPath: flipRoute(pl.qbPath),
  players: pl.players.map(d => ({ ...d, x: W - d.x, route: flipRoute(d.route) }))
});

/* The play as this formation runs it. A back's spot split out wide takes the play's `flex` route; a second back leaks into the flat on his side (on deep plays he runs the route of the man he replaced). */
export function lineUp(call, f) {
  if (isKick(call)) return call;
  const pl = G.mirror ? twin(call) : call;
  const players = pl.players.map((d, i) => {
    const m = f.move[i];
    if (!m) return d;
    let { route, cont } = d;
    if (i === 1) ({ route, cont } = pl.flex || d);
    let at = m;
    if (i === 3 && f.pos[i] === 'RB') {   // the second back stands on the other side of the quarterback from the first
      const side = pl.players[1].x > CX ? -1 : 1;
      at = { ...m, x: CX + side * 22 };
      if (pl.tag !== 'DEEP') { route = [[7 * side, 1], [11 * side, 3]]; cont = false; }
    }
    return { ...d, ...at, route, cont };
  });
  return G.mirror ? mirrored({ ...pl, players }) : { ...pl, players };
}

/* Field goals, punts and kickoffs all line up the same way. */
const KICK_LINE = [[-33, .3], [-44, .3], [33, .3], [44, .3], [-8, 5.2]].map(([dx, back]) => ({ x: CX + dx, back, route: [] }));

export const PLAYS = [
  { name: 'RB DIVE', kind: 'run', tag: 'RUN', qbBack: 1.6,
    desc: 'Hand off to the RB. You steer him up the middle.',
    players: [
      { x: 22, back: .6, route: [[0, 6]] },
      { x: CX, back: 4.8, route: [[0, 8]], cont: true, handoff: true },
      { x: 169, back: .3, route: [[0, 5]] },
      { x: 205, back: .5, route: [[0, 6]] },
      { x: 248, back: .6, route: [[0, 6]] } ] },
  { name: 'QUICK SLANTS', kind: 'pass', tag: 'SHORT', qbBack: 3,
    desc: 'Fast throws. Two slants, a flat and a TE hitch.',
    flex: { route: [[0, 3], [-4, 4]] },
    players: [
      { x: 22, back: .6, route: [[0, 2], [5, 6]], cont: true },
      { x: CX - 18, back: 4.5, route: [[-8, 1], [-10, 3]] },
      { x: 169, back: .3, route: [[0, 5], [0, 3.5]] },
      { x: 205, back: .5, route: [[0, 2], [-5, 6]], cont: true },
      { x: 248, back: .6, route: [[0, 6], [0, 4.5]] } ] },
  { name: 'CROSSERS', kind: 'pass', tag: 'MEDIUM', qbBack: 3.5,
    desc: 'Two receivers cross the middle. The TE runs the seam.',
    flex: { route: [[0, 10], [8, 11]], cont: true },
    players: [
      { x: 22, back: .6, route: [[0, 3], [14, 5]] },
      { x: CX - 18, back: 4.5, route: [[8, 1], [11, 5]] },
      { x: 169, back: .3, route: [[0, 14]], cont: true },
      { x: 205, back: .5, route: [[0, 10], [.5, 8]] },
      { x: 248, back: .6, route: [[0, 8], [-15, 14]], cont: true } ] },
  { name: 'FOUR VERTS', kind: 'pass', tag: 'DEEP', qbBack: 4.5,
    desc: 'Four receivers sprint deep and the RB flares. Safeties wait.',
    flex: { route: [[1, 10], [2, 30]], cont: true },
    players: [
      { x: 22, back: .6, route: [[0, 30]], cont: true },
      { x: CX - 18, back: 4.5, route: [[-6, 1], [-8, 6]] },
      { x: 169, back: .3, route: [[0, 30]], cont: true },
      { x: 205, back: .5, route: [[0, 30]], cont: true },
      { x: 248, back: .6, route: [[0, 30]], cont: true } ] },

  /* ---- runs ---- */
  { name: 'SWEEP LEFT', kind: 'run', tag: 'RUN', qbBack: 1.6,
    desc: 'Handoff, then bounce it outside to the left.',
    players: [
      { x: 22, back: .6, route: [[0, 6]] },
      { x: CX + 14, back: 4, route: [[-1.5, 2.4], [-6, 4], [-12, 9]], handoff: true },
      { x: 169, back: .3, route: [[0, 5]] },
      { x: 205, back: .5, route: [[0, 6]] },
      { x: 248, back: .6, route: [[0, 6]] } ] },
  { name: 'SWEEP RIGHT', kind: 'run', tag: 'RUN', qbBack: 1.6,
    desc: 'Handoff, then bounce it outside to the right.',
    players: [
      { x: 22, back: .6, route: [[0, 6]] },
      { x: CX - 14, back: 4, route: [[1.5, 2.4], [6, 4], [12, 9]], handoff: true },
      { x: 169, back: .3, route: [[0, 5]] },
      { x: 205, back: .5, route: [[0, 6]] },
      { x: 248, back: .6, route: [[0, 6]] } ] },
  { name: 'DRAW', kind: 'run', tag: 'RUN', qbBack: 4,
    desc: 'The QB drops like a pass. Late handoff up the gut.',
    players: [
      { x: 22, back: .6, route: [[0, 15]], cont: true },
      { x: CX, back: 8, route: [[0, 4], [0, 12]], handoff: true },
      { x: 169, back: .3, route: [[0, 10]] },
      { x: 205, back: .5, route: [[0, 15]], cont: true },
      { x: 248, back: .6, route: [[0, 15]], cont: true } ] },

  /* ---- short passes ---- */
  { name: 'HITCHES', kind: 'pass', tag: 'SHORT', qbBack: 2.5,
    desc: 'Everyone stops 5 yards out. Quick and safe.',
    flex: { route: [[0, 6], [0, 4.5]] },
    players: [
      { x: 22, back: .6, route: [[0, 6], [0, 4.5]] },
      { x: CX - 18, back: 4.5, route: [[-8, 1], [-10, 3]] },
      { x: 169, back: .3, route: [[0, 4], [0, 3]] },
      { x: 205, back: .5, route: [[0, 6], [0, 4.5]] },
      { x: 248, back: .6, route: [[0, 6], [0, 4.5]] } ] },
  { name: 'RB SCREEN', kind: 'pass', tag: 'SHORT', qbBack: 4.5,
    desc: 'Receivers run deep. Dump it to the RB in the flat.',
    needsBack: true,
    players: [
      { x: 22, back: .6, route: [[0, 12]], cont: true },
      { x: CX - 18, back: 4.5, route: [[-9, .5], [-11, 5]] },
      { x: 169, back: .3, route: [[0, 10]], cont: true },
      { x: 205, back: .5, route: [[0, 14]], cont: true },
      { x: 248, back: .6, route: [[0, 14]], cont: true } ] },
  { name: 'MESH', kind: 'pass', tag: 'SHORT', qbBack: 3,
    desc: 'Two shallow crossers rub across the middle.',
    flex: { route: [[0, 6], [-4, 9]] },
    players: [
      { x: 22, back: .6, route: [[0, 2.5], [18, 3]] },
      { x: CX - 18, back: 4.5, route: [[-6, 1], [-8, 3]] },
      { x: 169, back: .3, route: [[0, 9], [0, 7.5]] },
      { x: 205, back: .5, route: [[0, 12], [0, 10]] },
      { x: 248, back: .6, route: [[0, 3.5], [-18, 4]] } ] },

  /* ---- medium passes ---- */
  { name: 'OUTS AND DIGS', kind: 'pass', tag: 'MEDIUM', qbBack: 3.5,
    desc: 'Wide outs to the sideline, slot digs across.',
    flex: { route: [[0, 8], [9, 9]], cont: true },
    players: [
      { x: 22, back: .6, route: [[0, 10], [-12, 10]] },
      { x: CX - 18, back: 4.5, route: [[8, 1], [11, 4]] },
      { x: 169, back: .3, route: [[0, 6], [0, 4.5]] },
      { x: 205, back: .5, route: [[0, 10], [-9, 10]] },
      { x: 248, back: .6, route: [[0, 10], [12, 10]] } ] },
  { name: 'SMASH', kind: 'pass', tag: 'MEDIUM', qbBack: 3.5,
    desc: 'Hitch underneath, corner over the top on the right.',
    flex: { route: [[0, 5], [0, 3.5]] },
    players: [
      { x: 22, back: .6, route: [[0, 9], [8, 18]], cont: true },
      { x: CX - 18, back: 4.5, route: [[-8, 1], [-10, 3]] },
      { x: 169, back: .3, route: [[0, 5], [0, 3.5]] },
      { x: 205, back: .5, route: [[0, 8], [8, 16]] },
      { x: 248, back: .6, route: [[0, 6], [0, 4.5]] } ] },
  { name: 'FLOOD', kind: 'pass', tag: 'MEDIUM', qbBack: 4,
    desc: 'Three levels to the right: flat, out, and deep.',
    flex: { route: [[0, 3], [14, 5]], cont: true },
    players: [
      { x: 22, back: .6, route: [[0, 10], [8, 20]], cont: true },
      { x: CX - 18, back: 4.5, route: [[8, 1], [11, 5]] },
      { x: 169, back: .3, route: [[0, 2], [6, 3]] },
      { x: 205, back: .5, route: [[0, 12], [8, 12.2]] },
      { x: 248, back: .6, route: [[0, 24]], cont: true } ] },

  /* ---- deep passes ---- */
  { name: 'POST AND CORNER', kind: 'pass', tag: 'DEEP', qbBack: 4.5,
    desc: 'WR1 posts, the right WR breaks to the corner.',
    flex: { route: [[0, 5], [6, 6]] },
    players: [
      { x: 22, back: .6, route: [[0, 10], [10, 22]], cont: true },
      { x: CX - 18, back: 4.5, route: [[-7, 1], [-9, 3]] },
      { x: 169, back: .3, route: [[0, 8], [0, 6.5]] },
      { x: 205, back: .5, route: [[0, 30]], cont: true },
      { x: 248, back: .6, route: [[0, 12], [8, 22]], cont: true } ] },
  { name: 'BOMB', kind: 'pass', tag: 'DEEP', qbBack: 5,
    desc: 'Go routes outside, slot post, dumps underneath.',
    flex: { route: [[0, 8], [-4, 16]], cont: true },
    players: [
      { x: 22, back: .6, route: [[0, 32]], cont: true },
      { x: CX - 18, back: 4.5, route: [[-6, 1], [-8, 3]] },
      { x: 169, back: .3, route: [[0, 4], [0, 3]] },
      { x: 205, back: .5, route: [[0, 12], [-10, 26]], cont: true },
      { x: 248, back: .6, route: [[0, 32]], cont: true } ] },
  { name: 'WHEEL', kind: 'pass', tag: 'DEEP', qbBack: 4,
    desc: 'RB flares out, then wheels up the left sideline.',
    flex: { route: [[-3, 1], [-5, 3], [-5, 28]], cont: true },
    players: [
      { x: 22, back: .6, route: [[0, 30]], cont: true },
      { x: CX - 18, back: 4.5, route: [[-8, 1], [-11, 3], [-11, 28]], cont: true },
      { x: 169, back: .3, route: [[0, 30]], cont: true },
      { x: 205, back: .5, route: [[0, 10], [.5, 8]] },
      { x: 248, back: .6, route: [[0, 10], [-10, 22]], cont: true } ] },
  /* ---- play action: a faked handoff draws the linebackers and safeties up, then the routes go in behind them ---- */
  { name: 'PA SLANTS', kind: 'pass', tag: 'P-ACT', qbBack: 3.5, needsBack: true, fake: true,
    desc: 'Fake the dive. Quick breaks behind the linebackers.',
    players: [
      { x: 22, back: .6, route: [[0, 6], [7, 12]], cont: true },
      { x: CX, back: 6, route: [[0, 4.5], [-2, 6], [-10, 7.5]] },
      { x: 169, back: .3, route: [[0, 10], [0, 8.5]] },
      { x: 205, back: .5, route: [[0, 7], [-7, 13]], cont: true },
      { x: 248, back: .6, route: [[0, 12], [0, 10.5]] } ] },
  { name: 'PA CROSS', kind: 'pass', tag: 'P-ACT', qbBack: 4, needsBack: true, fake: true,
    desc: 'Fake the dive. Deep crossers from both sides.',
    players: [
      { x: 22, back: .6, route: [[0, 11], [17, 15]], cont: true },
      { x: CX, back: 6, route: [[0, 4.5], [2, 6], [11, 7.5]] },
      { x: 169, back: .3, route: [[0, 6], [8, 9]], cont: true },
      { x: 205, back: .5, route: [[0, 30]], cont: true },
      { x: 248, back: .6, route: [[0, 14], [-17, 19]], cont: true } ] },
  { name: 'PA SHOT', kind: 'pass', tag: 'P-ACT', qbBack: 4.5, needsBack: true, fake: true,
    desc: 'Fake the dive, then throw it deep past the safeties.',
    players: [
      { x: 22, back: .6, route: [[0, 14], [9, 28]], cont: true },
      { x: CX, back: 6, route: [[0, 4.5], [-2, 6], [-10, 7.5]] },
      { x: 169, back: .3, route: [[0, 6], [0, 4.5]] },
      { x: 205, back: .5, route: [[0, 30]], cont: true },
      { x: 248, back: .6, route: [[0, 14], [-7, 27]], cont: true } ] },

  /* ---- quarterback runs: no handoff, so they work from every formation. qbPath is where he goes, for the play art;
     side is the way a sweep goes, and its guards pull that way ---- */
  { name: 'QB DRAW', kind: 'run', tag: 'QB', qbBack: 4, qbRun: 'draw', qbPath: [[0, 1.5], [0, 12]],
    desc: 'Show pass for a moment, then the QB runs it up the middle.',
    flex: { route: [[0, 12]], cont: true },
    players: [
      { x: 22, back: .6, route: [[0, 15]], cont: true },
      { x: CX - 18, back: 4.5, route: [[-8, 1], [-10, 4]] },
      { x: 169, back: .3, route: [[0, 10]] },
      { x: 205, back: .5, route: [[0, 15]], cont: true },
      { x: 248, back: .6, route: [[0, 15]], cont: true } ] },
  { name: 'QB SWEEP LEFT', kind: 'run', tag: 'QB', qbBack: 2.5, qbRun: 'sweep', side: -1, qbPath: [[-8, 0], [-10, 9]],
    desc: 'The QB keeps it and runs wide left behind his blockers.',
    flex: { route: [[0, 6]] },
    players: [
      { x: 22, back: .6, route: [[0, 6]] },
      { x: CX - 20, back: 3.5, route: [[-6, 2], [-8, 7]] },
      { x: 169, back: .3, route: [[0, 5]] },
      { x: 205, back: .5, route: [[0, 6]] },
      { x: 248, back: .6, route: [[0, 6]] } ] },
  { name: 'QB SWEEP RIGHT', kind: 'run', tag: 'QB', qbBack: 2.5, qbRun: 'sweep', side: 1, qbPath: [[8, 0], [10, 9]],
    desc: 'The QB keeps it and runs wide right behind his blockers.',
    flex: { route: [[0, 6]] },
    players: [
      { x: 22, back: .6, route: [[0, 6]] },
      { x: CX + 20, back: 3.5, route: [[6, 2], [8, 7]] },
      { x: 169, back: .3, route: [[0, 5]] },
      { x: 205, back: .5, route: [[0, 6]] },
      { x: 248, back: .6, route: [[0, 6]] } ] },
  { name: 'QB SNEAK', kind: 'run', tag: 'QB', qbBack: 1, qbRun: 'sneak', qbPath: [[0, 5]],
    desc: 'Short yardage only: the QB pushes in behind the center.',
    flex: { route: [[0, 5]] },
    players: [
      { x: 22, back: .6, route: [[0, 5]] },
      { x: CX, back: 4, route: [[0, 6]] },
      { x: 169, back: .3, route: [[0, 5]] },
      { x: 205, back: .5, route: [[0, 5]] },
      { x: 248, back: .6, route: [[0, 5]] } ] },
  { name: 'FIELD GOAL', kind: 'fg', tag: 'KICK', qbBack: 4.5,
    desc: 'Kick from here. Stop the swaying arrow straight, then stop the power bar.',
    players: KICK_LINE },
  { name: 'PUNT', kind: 'punt', tag: 'KICK', qbBack: 4.5,
    desc: 'Kick it away. Same arrow and power bar. Your team then covers the return.',
    players: KICK_LINE },
  { name: 'KICKOFF', kind: 'kickoff', tag: 'HIDDEN', qbBack: 4.5,
    desc: 'Kick it away. Same arrow and power bar. Your team then covers the return.',
    players: KICK_LINE }
];


/* Defensive alignments. Everybody has two safeties deep. dl is the x offset of each lineman. cov lists, left to right, the position that covers
   each receiver in man (receivers are ranked by x). extra is an additional linebacker who rushes in man and drops in zone (3-4).
   lb says which linebacker on the depth chart (0 is the best) takes each of those LB spots: the best man has the tight end, where the
   ball goes most. zones are [x from center, yards deep, radius] for the corners and linebackers, left to right, in zone. */
export const ALIGN_NAMES = { 43: '4-3', 34: '3-4', nickel: 'NICKEL', dime: 'DIME' };
export const ALIGNS = {
  '43':     { dl: [-24, 24, -8, 8], cov: ['CB', 'LB', 'LB', 'LB', 'CB'], lb: [2, 0, 1],
              zones: { CB: [[-105, 5, 38], [105, 5, 38]], LB: [[-45, 8, 42], [0, 9, 42], [45, 8, 42]] } },
  '34':     { dl: [-26, 26, 0], cov: ['CB', 'LB', 'LB', 'LB', 'CB'], lb: [2, 0, 1], extra: { role: 'LB', x: CX + 40, yd: 2.5 },
              zones: { CB: [[-105, 5, 38], [105, 5, 38]], LB: [[-62, 8, 36], [-21, 9, 36], [21, 9, 36], [62, 8, 36]] } },
  'nickel': { dl: [-24, 24, -8, 8], cov: ['CB', 'LB', 'LB', 'CB', 'CB'], lb: [1, 0], // three corners and two backers share five spots, whoever stands nearest
              zones: { ALL: [[-105, 5, 40], [-45, 8, 40], [0, 9, 40], [45, 8, 40], [105, 5, 40]] } },
  'dime':   { dl: [-24, 24, -8, 8], cov: ['CB', 'LB', 'CB', 'CB', 'CB'], lb: [0],
              zones: { CB: [[-105, 5, 38], [-42, 6.5, 34], [42, 6.5, 34], [105, 5, 38]], LB: [[0, 9.5, 48]] } }
};

export function defLayout({ players: spots, mirror }, align) {
  const players = mirror ? spots.map(p => ({ x: W - p.x })) : spots; // worked out the usual way round, then flipped with the play
  const A = ALIGNS[align || '43'], L = [];
  const rs = players.map((p, i) => ({ i, x: p.x })).sort((a, b) => a.x - b.x);
  let lb = 0;
  A.dl.forEach(dx => L.push({ role: 'DL', x: CX + dx, yd: 1.3 }));
  A.cov.forEach((role, k) => {
    const i = rs[k].i, cb = role === 'CB';
    L.push({ role, x: clamp(players[i].x, cb ? 16 : 40, W - (cb ? 16 : 40)), yd: cb ? 7 : 4.2, cover: i, depth: cb ? undefined : A.lb[lb++] });
  });
  if (A.extra) L.push({ role: A.extra.role, x: A.extra.x, yd: A.extra.yd, rush: true, depth: lb });
  if (mirror) for (const d of L) d.x = W - d.x;
  L.push({ role: 'S', x: 70, yd: 13 }, { role: 'S', x: W - 70, yd: 13 }); // each safety keeps his own side of the field
  return L;
}
