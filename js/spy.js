/* The spy, part of THEY ADAPT (LAB). A quarterback who keeps taking off on pass plays gets a man of his own: he leaves his coverage,
   stays level with the quarterback in front of the line, and sees him go at once. He still has to run him down and tackle him.
   What he leaves behind is the hole in the middle. Throwing makes them call him off again. */
import { CX, PPY } from './constants.js';
import { coachOf, other } from './roster.js';
import { LAB } from './lab.js';
import { G, ball, world } from './state.js';

const LONG = 10, // yards that make a scramble count as 1
  WORST = 1.5, // the most that one can count,
  MOST = 2.5, // and all of them together
  FADE = 0.85, // how much of it is left a pass play later
  ENOUGH = 0.95, // what brings the spy out,
  SOONER = 0.25, // less for a coach who adapts a lot (his flex),
  LEAVES = 0.6, // and the share of it at which he goes back to covering
  DEPTH = 4 * PPY, // how far off the line he waits
  AHEAD = { wait: 0.25, run: 0.35 }; // s of the quarterback's run he plays ahead of

export const resetSpy = () => {
  G.ran = { home: 0, away: 0 };
  G.spied = { home: false, away: false };
};
/* At the snap of a pass; and at the end of one that he ran with, for `yds`. */
export function fadeRuns() {
  if (G.ran && G.play.kind === 'pass') G.ran[G.off] *= FADE;
}
export function sawScramble(yds) {
  if (G.ran) G.ran[G.off] = Math.min(MOST, G.ran[G.off] + Math.min(WORST, Math.max(0, yds / LONG)));
}
/* Once a down: is there going to be one? True when it has just been decided. */
export function readRuns() {
  if (!G.ran) resetSpy();
  const was = G.spied[G.off],
    enough = ENOUGH - SOONER * coachOf(other(G.off)).flex;
  G.spied[G.off] = LAB.adapt && (G.off === 'home' || G.auto) && G.ran[G.off] >= enough * (was ? LEAVES : 1); // your own defense plays as you call it
  return G.spied[G.off] && !was;
}

/* A linebacker with nobody to cover, else the one on the back, else the one nearest the middle. */
export function pickSpy() {
  world.spy = null;
  if (!G.spied?.[G.off] || G.pkg === 'goal' || !(G.play.kind === 'pass' || G.play.qbRun === 'draw')) return;
  const free = d => (d.spare ? 2 : d.cover?.pos === 'RB' ? 1 : 0),
    wide = d => Math.abs((d.zone || d).x - CX),
    able = world.defs.filter(d => !d.blitz && !d.deep && (d.role === 'LB' || d.ss));
  world.spy = able.sort((a, b) => free(b) - free(a) || wide(a) - wide(b))[0] || null;
}
/* Where he waits while the quarterback has the ball. */
export const spySpot = q => ({ x: q.x + (q.vx || 0) * AHEAD.wait, y: G.losY - DEPTH });
/* How far across he cuts him off once he runs, from l px away. */
export const cutOff = (d, c, l) =>
  d === world.spy && c === world.qb ? (c.vx || 0) * Math.min(AHEAD.run, l / d.speed) : 0;
export const spying = d => d === world.spy && ball.carrier === world.qb && !ball.flying && !G.committed && !d.block;
