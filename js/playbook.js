/* Offensive plays and defensive alignments (4-3, 3-4, nickel, dime) with their man and zone assignments. */
import { CX, PPY, W } from './constants.js';
import { G } from './state.js';

export const isKick = p => p.kind === 'fg' || p.kind === 'punt' || p.kind === 'kickoff';
/* Where a kicking play ('fg', 'punt' or 'kickoff') is in PLAYS. */
export const kickIdx = kind => PLAYS.findIndex(p => p.kind === kind);

/* The five linemen, left to right: px from the middle of the field. */
export const LINE = [-22, -11, 0, 11, 22];

/* Formations. The five skill spots in every play are, in order: wide left (WR), backfield (RB), tight right (TE), right slot (WR), wide right (WR).
   A formation says who fills each spot (pos) and where a spot lines up when that changes it (move). */
export const FORMATIONS = [
  { id: '5wr', label: ['5 WIDE', 'EMPTY'], pos: ['WR', 'WR', 'WR', 'WR', 'WR'], move: { 1: { x: 62, back: .6 }, 2: { x: 176, back: .6 } } },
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
  return G.mirror ? mirrored({ ...pl, players, pos: f.pos }) : { ...pl, players, pos: f.pos };
}

/* Field goals, punts and kickoffs all line up the same way. */
const KICK_LINE = [[-33, .3], [-44, .3], [33, .3], [44, .3], [-8, 5.2]].map(([dx, back]) => ({ x: CX + dx, back, route: [] }));

export const PLAYS = [
  { name: 'RB DIVE', kind: 'run', tag: 'RUN', qbBack: 1.6,
    players: [
      { x: 22, back: .6, route: [[0, 6]] },
      { x: CX, back: 4.8, route: [[0, 8]], cont: true, handoff: true },
      { x: 169, back: .3, route: [[0, 5]] },
      { x: 205, back: .5, route: [[0, 6]] },
      { x: 248, back: .6, route: [[0, 6]] } ] },
  { name: 'QUICK SLANTS', kind: 'pass', tag: 'SHORT', qbBack: 3,
    flex: { route: [[0, 3], [-4, 4]] },
    players: [
      { x: 22, back: .6, route: [[0, 2], [5, 6]], cont: true },
      { x: CX - 18, back: 4.5, route: [[-8, 1], [-10, 3]] },
      { x: 169, back: .3, route: [[0, 5], [0, 3.5]] },
      { x: 205, back: .5, route: [[0, 2], [-5, 6]], cont: true },
      { x: 248, back: .6, route: [[0, 6], [0, 4.5]] } ] },
  { name: 'CROSSERS', kind: 'pass', tag: 'MEDIUM', qbBack: 3.5,
    flex: { route: [[0, 10], [8, 11]], cont: true },
    players: [
      { x: 22, back: .6, route: [[0, 3], [14, 5]] },
      { x: CX - 18, back: 4.5, route: [[8, 1], [11, 5]] },
      { x: 169, back: .3, route: [[0, 14]], cont: true },
      { x: 205, back: .5, route: [[0, 10], [.5, 8]] },
      { x: 248, back: .6, route: [[0, 8], [-15, 14]], cont: true } ] },
  { name: 'FOUR VERTS', kind: 'pass', tag: 'DEEP', qbBack: 4.5,
    flex: { route: [[1, 10], [2, 30]], cont: true },
    players: [
      { x: 22, back: .6, route: [[0, 30]], cont: true },
      { x: CX - 18, back: 4.5, route: [[-6, 1], [-8, 6]] },
      { x: 169, back: .3, route: [[0, 30]], cont: true },
      { x: 205, back: .5, route: [[0, 30]], cont: true },
      { x: 248, back: .6, route: [[0, 30]], cont: true } ] },

  /* ---- runs ---- */
  { name: 'SWEEP LEFT', kind: 'run', tag: 'RUN', qbBack: 1.6,
    players: [
      { x: 22, back: .6, route: [[0, 6]] },
      { x: CX + 14, back: 4, route: [[-1.5, 2.4], [-6, 4], [-12, 9]], handoff: true },
      { x: 169, back: .3, route: [[0, 5]] },
      { x: 205, back: .5, route: [[0, 6]] },
      { x: 248, back: .6, route: [[0, 6]] } ] },
  { name: 'SWEEP RIGHT', kind: 'run', tag: 'RUN', qbBack: 1.6,
    players: [
      { x: 22, back: .6, route: [[0, 6]] },
      { x: CX - 14, back: 4, route: [[1.5, 2.4], [6, 4], [12, 9]], handoff: true },
      { x: 169, back: .3, route: [[0, 5]] },
      { x: 205, back: .5, route: [[0, 6]] },
      { x: 248, back: .6, route: [[0, 6]] } ] },
  { name: 'DRAW', kind: 'run', tag: 'RUN', qbBack: 4,
    players: [
      { x: 22, back: .6, route: [[0, 15]], cont: true },
      { x: CX, back: 8, route: [[0, 4], [0, 12]], handoff: true },
      { x: 169, back: .3, route: [[0, 10]] },
      { x: 205, back: .5, route: [[0, 15]], cont: true },
      { x: 248, back: .6, route: [[0, 15]], cont: true } ] },

  /* ---- short passes ---- */
  { name: 'HITCHES', kind: 'pass', tag: 'SHORT', qbBack: 2.5,
    flex: { route: [[0, 6], [0, 4.5]] },
    players: [
      { x: 22, back: .6, route: [[0, 6], [0, 4.5]] },
      { x: CX - 18, back: 4.5, route: [[-8, 1], [-10, 3]] },
      { x: 169, back: .3, route: [[0, 4], [0, 3]] },
      { x: 205, back: .5, route: [[0, 6], [0, 4.5]] },
      { x: 248, back: .6, route: [[0, 6], [0, 4.5]] } ] },
  { name: 'RB SCREEN', kind: 'pass', tag: 'SHORT', qbBack: 4.5,
    needsBack: true,
    players: [
      { x: 22, back: .6, route: [[0, 12]], cont: true },
      { x: CX - 18, back: 4.5, route: [[-9, .5], [-11, 5]] },
      { x: 169, back: .3, route: [[0, 10]], cont: true },
      { x: 205, back: .5, route: [[0, 14]], cont: true },
      { x: 248, back: .6, route: [[0, 14]], cont: true } ] },
  { name: 'MESH', kind: 'pass', tag: 'SHORT', qbBack: 3,
    flex: { route: [[0, 6], [-4, 9]] },
    players: [
      { x: 22, back: .6, route: [[0, 2.5], [18, 3]] },
      { x: CX - 18, back: 4.5, route: [[-6, 1], [-8, 3]] },
      { x: 169, back: .3, route: [[0, 9], [0, 7.5]] },
      { x: 205, back: .5, route: [[0, 12], [0, 10]] },
      { x: 248, back: .6, route: [[0, 3.5], [-18, 4]] } ] },

  /* ---- medium passes ---- */
  { name: 'OUTS AND DIGS', kind: 'pass', tag: 'MEDIUM', qbBack: 3.5,
    flex: { route: [[0, 8], [9, 9]], cont: true },
    players: [
      { x: 22, back: .6, route: [[0, 10], [-12, 10]] },
      { x: CX - 18, back: 4.5, route: [[8, 1], [11, 4]] },
      { x: 169, back: .3, route: [[0, 6], [0, 4.5]] },
      { x: 205, back: .5, route: [[0, 10], [-9, 10]] },
      { x: 248, back: .6, route: [[0, 10], [12, 10]] } ] },
  { name: 'SMASH', kind: 'pass', tag: 'MEDIUM', qbBack: 3.5,
    flex: { route: [[0, 5], [0, 3.5]] },
    players: [
      { x: 22, back: .6, route: [[0, 9], [8, 18]], cont: true },
      { x: CX - 18, back: 4.5, route: [[-8, 1], [-10, 3]] },
      { x: 169, back: .3, route: [[0, 5], [0, 3.5]] },
      { x: 205, back: .5, route: [[0, 8], [8, 16]] },
      { x: 248, back: .6, route: [[0, 6], [0, 4.5]] } ] },
  { name: 'FLOOD', kind: 'pass', tag: 'MEDIUM', qbBack: 4,
    flex: { route: [[0, 3], [14, 5]], cont: true },
    players: [
      { x: 22, back: .6, route: [[0, 10], [8, 20]], cont: true },
      { x: CX - 18, back: 4.5, route: [[8, 1], [11, 5]] },
      { x: 169, back: .3, route: [[0, 2], [6, 3]] },
      { x: 205, back: .5, route: [[0, 12], [8, 12.2]] },
      { x: 248, back: .6, route: [[0, 24]], cont: true } ] },

  /* ---- deep passes ---- */
  { name: 'POST AND CORNER', kind: 'pass', tag: 'DEEP', qbBack: 4.5,
    flex: { route: [[0, 5], [6, 6]] },
    players: [
      { x: 22, back: .6, route: [[0, 10], [10, 22]], cont: true },
      { x: CX - 18, back: 4.5, route: [[-7, 1], [-9, 3]] },
      { x: 169, back: .3, route: [[0, 8], [0, 6.5]] },
      { x: 205, back: .5, route: [[0, 30]], cont: true },
      { x: 248, back: .6, route: [[0, 12], [8, 22]], cont: true } ] },
  { name: 'BOMB', kind: 'pass', tag: 'DEEP', qbBack: 5,
    flex: { route: [[0, 8], [-4, 16]], cont: true },
    players: [
      { x: 22, back: .6, route: [[0, 32]], cont: true },
      { x: CX - 18, back: 4.5, route: [[-6, 1], [-8, 3]] },
      { x: 169, back: .3, route: [[0, 4], [0, 3]] },
      { x: 205, back: .5, route: [[0, 12], [-10, 26]], cont: true },
      { x: 248, back: .6, route: [[0, 32]], cont: true } ] },
  { name: 'WHEEL', kind: 'pass', tag: 'DEEP', qbBack: 4,
    flex: { route: [[-3, 1], [-5, 3], [-5, 28]], cont: true },
    players: [
      { x: 22, back: .6, route: [[0, 30]], cont: true },
      { x: CX - 18, back: 4.5, route: [[-8, 1], [-11, 3], [-11, 28]], cont: true },
      { x: 169, back: .3, route: [[0, 30]], cont: true },
      { x: 205, back: .5, route: [[0, 10], [.5, 8]] },
      { x: 248, back: .6, route: [[0, 10], [-10, 22]], cont: true } ] },
  /* ---- play action: a faked handoff draws the linebackers and safeties up, then the routes go in behind them ---- */
  { name: 'PA SLANTS', kind: 'pass', tag: 'P-ACT', qbBack: 3.5, needsBack: true, fake: true,
    players: [
      { x: 22, back: .6, route: [[0, 6], [7, 12]], cont: true },
      { x: CX, back: 6, route: [[0, 4.5], [-2, 6], [-10, 7.5]] },
      { x: 169, back: .3, route: [[0, 10], [0, 8.5]] },
      { x: 205, back: .5, route: [[0, 7], [-7, 13]], cont: true },
      { x: 248, back: .6, route: [[0, 12], [0, 10.5]] } ] },
  { name: 'PA CROSS', kind: 'pass', tag: 'P-ACT', qbBack: 4, needsBack: true, fake: true,
    players: [
      { x: 22, back: .6, route: [[0, 11], [17, 15]], cont: true },
      { x: CX, back: 6, route: [[0, 4.5], [2, 6], [11, 7.5]] },
      { x: 169, back: .3, route: [[0, 6], [8, 9]], cont: true },
      { x: 205, back: .5, route: [[0, 30]], cont: true },
      { x: 248, back: .6, route: [[0, 14], [-17, 19]], cont: true } ] },
  { name: 'PA SHOT', kind: 'pass', tag: 'P-ACT', qbBack: 4.5, needsBack: true, fake: true,
    players: [
      { x: 22, back: .6, route: [[0, 14], [9, 28]], cont: true },
      { x: CX, back: 6, route: [[0, 4.5], [-2, 6], [-10, 7.5]] },
      { x: 169, back: .3, route: [[0, 6], [0, 4.5]] },
      { x: 205, back: .5, route: [[0, 30]], cont: true },
      { x: 248, back: .6, route: [[0, 14], [-7, 27]], cont: true } ] },

  /* ---- quarterback runs: no handoff, so they work from every formation. qbPath is where he goes, for the play art;
     side is the way a sweep goes, and its guards pull that way ---- */
  { name: 'QB DRAW', kind: 'run', tag: 'QB', qbBack: 4, qbRun: 'draw', qbPath: [[0, 1.5], [0, 12]],
    flex: { route: [[0, 12]], cont: true },
    players: [
      { x: 22, back: .6, route: [[0, 15]], cont: true },
      { x: CX - 18, back: 4.5, route: [[-8, 1], [-10, 4]] },
      { x: 169, back: .3, route: [[0, 10]] },
      { x: 205, back: .5, route: [[0, 15]], cont: true },
      { x: 248, back: .6, route: [[0, 15]], cont: true } ] },
  { name: 'QB SWEEP LEFT', kind: 'run', tag: 'QB', qbBack: 2.5, qbRun: 'sweep', side: -1, qbPath: [[-8, 0], [-10, 9]],
    flex: { route: [[0, 6]] },
    players: [
      { x: 22, back: .6, route: [[0, 6]] },
      { x: CX - 20, back: 3.5, route: [[-6, 2], [-8, 7]] },
      { x: 169, back: .3, route: [[0, 5]] },
      { x: 205, back: .5, route: [[0, 6]] },
      { x: 248, back: .6, route: [[0, 6]] } ] },
  { name: 'QB SWEEP RIGHT', kind: 'run', tag: 'QB', qbBack: 2.5, qbRun: 'sweep', side: 1, qbPath: [[8, 0], [10, 9]],
    flex: { route: [[0, 6]] },
    players: [
      { x: 22, back: .6, route: [[0, 6]] },
      { x: CX + 20, back: 3.5, route: [[6, 2], [8, 7]] },
      { x: 169, back: .3, route: [[0, 5]] },
      { x: 205, back: .5, route: [[0, 6]] },
      { x: 248, back: .6, route: [[0, 6]] } ] },
  { name: 'QB SNEAK', kind: 'run', tag: 'QB', qbBack: 1, qbRun: 'sneak', qbPath: [[0, 5]],
    flex: { route: [[0, 5]] },
    players: [
      { x: 22, back: .6, route: [[0, 5]] },
      { x: CX, back: 4, route: [[0, 6]] },
      { x: 169, back: .3, route: [[0, 5]] },
      { x: 205, back: .5, route: [[0, 5]] },
      { x: 248, back: .6, route: [[0, 5]] } ] },
  { name: 'FIELD GOAL', kind: 'fg', tag: 'KICK', qbBack: 4.5,
    players: KICK_LINE },
  { name: 'PUNT', kind: 'punt', tag: 'KICK', qbBack: 4.5,
    players: KICK_LINE },
  { name: 'KICKOFF', kind: 'kickoff', tag: 'HIDDEN', qbBack: 4.5,
    players: KICK_LINE },

  /* ---- newer ones go last: a game set aside remembers its play by its place in this list ---- */
  /* the back steps one way, then takes the ball back behind the guards who pull to `side` */
  { name: 'COUNTER LEFT', kind: 'run', tag: 'RUN', qbBack: 1.6, side: -1,
    players: [
      { x: 22, back: .6, route: [[0, 6]] },
      { x: CX + 4, back: 5, route: [[2.5, 1], [0, 2.6], [-5, 4.5], [-8, 10]], handoff: true },
      { x: 169, back: .3, route: [[0, 5]] },
      { x: 205, back: .5, route: [[0, 6]] },
      { x: 248, back: .6, route: [[0, 6]] } ] },
  { name: 'COUNTER RIGHT', kind: 'run', tag: 'RUN', qbBack: 1.6, side: 1,
    players: [
      { x: 22, back: .6, route: [[0, 6]] },
      { x: CX - 4, back: 5, route: [[-2.5, 1], [0, 2.6], [5, 4.5], [8, 10]], handoff: true },
      { x: 169, back: .3, route: [[0, 5]] },
      { x: 205, back: .5, route: [[0, 6]] },
      { x: 248, back: .6, route: [[0, 6]] } ] },
  /* the slot clears out the middle and the wide man digs in behind him */
  { name: 'DAGGER', kind: 'pass', tag: 'MEDIUM', qbBack: 4,
    flex: { route: [[0, 5], [-4, 5.5]] },
    players: [
      { x: 22, back: .6, route: [[0, 12], [0, 10]] },
      { x: CX - 18, back: 4.5, route: [[-8, 1], [-10, 3]] },
      { x: 169, back: .3, route: [[0, 3], [-14, 4.5]] },
      { x: 205, back: .5, route: [[0, 30]], cont: true },
      { x: 248, back: .6, route: [[0, 13], [-14, 13.5]] } ] },
  /* a slant, then gone: for defenders who jump slants */
  { name: 'SLUGGO', kind: 'pass', tag: 'DEEP', qbBack: 4.5,
    flex: { route: [[0, 8], [6, 9]] },
    players: [
      { x: 22, back: .6, route: [[0, 2], [3, 5], [3.5, 30]], cont: true },
      { x: CX - 18, back: 4.5, route: [[-6, 1], [-8, 3]] },
      { x: 169, back: .3, route: [[0, 6], [0, 4.5]] },
      { x: 205, back: .5, route: [[0, 10], [.5, 8]] },
      { x: 248, back: .6, route: [[0, 2], [-3, 5], [-3.5, 30]], cont: true } ] },
  /* everybody ends up on one side, at three depths, for a quarterback who rolls that way */
  { name: 'PA BOOT', kind: 'pass', tag: 'P-ACT', qbBack: 4, needsBack: true, fake: true,
    players: [
      { x: 22, back: .6, route: [[0, 11], [20, 13]], cont: true },
      { x: CX, back: 6, route: [[0, 4.5], [-2, 6], [-10, 7.5]] },
      { x: 169, back: .3, route: [[-3, 1.5], [4, 2], [9, 4]] },
      { x: 205, back: .5, route: [[0, 6], [8, 7]] },
      { x: 248, back: .6, route: [[0, 14], [0, 12]] } ] }
];
