/* THEY ADAPT. The defense remembers the last few plays the other side ran. When one kind makes up more than its share, it lines
   up for it: against the run everybody creeps up, against short passes the corners do, against deep ones everybody backs off,
   and after a lot of play action they back off too and hardly buy a fake, but are slow to believe a real handoff.
   A coach who adapts a lot (his flex) needs to see less of it. The next different calls talk him out of it again. */
import { CX, PPY } from './constants.js';
import { LAB } from './lab.js';
import { coachOf, other } from './roster.js';
import { G } from './state.js';

const MEMORY = 8, // plays
  FADE = 0.85, // how much less each older play counts
  ENOUGH = 4, // plays before he draws any conclusion
  SHARE = { RUN: 0.7, SHORT: 0.64, DEEP: 0.5, FAKE: 0.5 }, // of what he remembers
  SOONER = 0.12,
  FORGET = 0.85; // how much of the last pump fakes they still have in mind a play later
const KIND = { RUN: 'RUN', QB: 'RUN', SHORT: 'SHORT', DEEP: 'DEEP', 'P-ACT': 'FAKE' };

export function resetHabits() {
  G.habits = { home: [], away: [] };
  G.key = null;
  G.sold = { home: 0, away: 0 }; // pump fakes lately (pump.js)
}
export function sawPlay() {
  if (!G.habits || G.play.kind === 'ret') return;
  G.sold[G.off] *= FORGET;
  const list = G.habits[G.off];
  list.unshift(G.hot?.kind || KIND[G.play.tag] || 'OTHER'); // a hot route counts as what it turned the play into
  list.length = Math.min(list.length, MEMORY);
}
export function readHabits() {
  const was = G.key;
  G.key = null;
  const list = G.habits?.[G.off];
  if (!LAB.adapt || !list || list.length < ENOUGH || (G.off === 'away' && !G.auto)) return; // your own defense lines up as you call it
  const sum = {};
  let all = 0;
  list.forEach((kind, age) => {
    const w = FADE ** age;
    all += w;
    sum[kind] = (sum[kind] || 0) + w;
  });
  const less = SOONER * coachOf(other(G.off)).flex;
  let most = 0;
  for (const kind in SHARE) {
    const over = (sum[kind] || 0) / all / (SHARE[kind] - less);
    if (over >= 1 && over > most) [G.key, most] = [kind, over];
  }
  G.keyNew = G.key && G.key !== was;
}
export const KEYING = {
  RUN: 'THEY ARE CROWDING THE RUN',
  SHORT: 'THEY ARE SITTING ON SHORT PASSES',
  DEEP: 'THEY ARE BACKING OFF THE DEEP BALL',
  FAKE: 'THEY DO NOT BELIEVE THE FAKE'
};

/* How a defender lines up differently: yards closer to the line (less than 0 is further), the share of his usual cushion he
   keeps, and how long he takes to read a throw. Against the run one of two deep safeties comes down into the box, and the
   other has the whole deep field to himself. */
const SHIFT = {
  RUN: { up: { S: 1.5, LB: 0, CB: 1.5 }, cushion: 1, read: 1 },
  SHORT: { up: { S: 1, LB: 0, CB: 3.5 }, cushion: 0.45, read: 0.4 },
  DEEP: { up: { S: -3, LB: -1, CB: -2.5 }, cushion: 1.4, read: 0.6 },
  FAKE: { up: { S: -3, LB: -1, CB: -2.5 }, cushion: 1.4, read: 0.6 }
};
const BOX = 4; // yards off the line
export function lineUpFor(defs, y0) {
  const s = G.pkg !== 'goal' && SHIFT[G.key];
  if (!s) return;
  const down = G.key === 'RUN' && defs.find(d => d.ss && d.deep && !d.blitz);
  for (const d of defs) {
    const up = s.up[d.role];
    if (up === undefined) continue;
    d.y = d.homeY = Math.min(y0 - 1.5 * PPY, d.y + up * PPY);
    if (d.deep) d.deep.y = Math.min(y0 - 3 * PPY, d.deep.y + up * PPY);
    d.cushion *= s.cushion;
    d.ballDelay *= s.read;
    if (G.key === 'RUN' && d.role !== 'CB') d.delay *= 0.3; // on his toes
  }
  if (!down) return;
  const other = defs.find(d => d.role === 'S' && d !== down && d.deep);
  if (other) {
    other.deep = {
      ...other.deep,
      x: CX,
      lo: Math.min(other.deep.lo, down.deep.lo),
      hi: Math.max(other.deep.hi, down.deep.hi)
    };
    other.x = other.homeX = CX + (other.x - CX) * 0.4;
  }
  down.x = down.homeX = CX + Math.sign(down.x - CX) * 48;
  down.y = down.homeY = y0 - BOX * PPY;
  down.zone = { x: down.x, y: y0 - 7 * PPY, r: 40 };
  down.deep = null;
}
export const WARY = 0.1; // the share of the usual chance to buy a fake handoff after seeing a lot of them
export const BITE = 0.1; // how much likelier a defense crowding the run is to buy a fake handoff
