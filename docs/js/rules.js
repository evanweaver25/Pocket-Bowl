/* The rules that sit around the plays: the running clock and timeouts, the try after a touchdown, and overtime. */
import { other } from './roster.js';
import { G } from './state.js';

export const RUNOFF = 10, // seconds that run off between plays after a tackle in bounds
  PLAY = 6, // seconds a coach allows for a play
  TIMEOUTS = 3; // per half

/* Points on the board, and in the quarter they were scored (overtime is the fifth). */
export function addScore(side, points) {
  G[side] += points;
  G.line[side][G.q - 1] += points;
}

export function newRules() {
  G.line = { home: [0, 0, 0, 0, 0], away: [0, 0, 0, 0, 0] };
  G.ot = null;
  G.two = false;
  G.twoNext = false;
  G.runoff = 0;
  G.to = { home: TIMEOUTS, away: TIMEOUTS };
}

/* A timeout is only worth anything while the clock is running between plays. */
export const canTimeout = side => G.clockOn && G.runoff > 0 && G.to[side] > 0;
export function useTimeout(side) {
  if (!canTimeout(side)) return false;
  G.to[side]--;
  G.runoff = 0;
  return true;
}
export function spendRunoff() {
  G.clock = Math.max(0, G.clock - G.runoff);
  G.runoff = 0;
}
/* The computer stops the clock late in a half when it still needs it: trailing by two scores or less at the end of
   the game (or level with the ball), or driving at the end of the first half. `toGoal` is in yards. */
export function aiWantsTimeout(side, toGoal) {
  if (!canTimeout(side)) return false;
  const lead = G[side] - G[other(side)];
  // the last one he keeps until he would have no time for a play without it: it may be what lets him kick
  if (G.off === side && G.to[side] === 1 && G.clock - G.runoff > PLAY) return false;
  if (G.q === 4) return G.clock <= 40 && ((lead < 0 && lead >= -16) || (lead === 0 && G.off === side));
  return G.q === 2 && G.clock <= 30 && G.off === side && toGoal <= 60;
}

/* Asked with the touchdown's six already counted: late in a game, go for two when one more point changes what the other side needs. */
export const aiGoesForTwo = side => G.q >= 4 && [-10, -5, -2, 1, 4, 5].includes(G[side] - G[other(side)]);

/* Overtime is not timed. Each team gets the ball, and once both have had it the first lead wins. A safety ends it at once. */
export function startOvertime() {
  G.ot = { had: { home: false, away: false }, safety: false };
}
export function driveOver(side) {
  if (G.ot) G.ot.had[side] = true;
}
export const otDecided = () => !!G.ot && G.home !== G.away && (G.ot.safety || (G.ot.had.home && G.ot.had.away));
