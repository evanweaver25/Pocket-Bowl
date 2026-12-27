/* Stamina from one snap to the next. STA is the most a man can have. What he spends on a play stays spent: he gets a little back
   after every snap, more if he never had the ball, and most while he is off the field. Halftime fills everybody up. */
import { G, world } from './state.js';

export const BACK = { ball: 12, on: 20, off: 35 }, // points after a snap
  RUSHING = { pass: 10, run: 8 }, // points a second it takes a defensive lineman to fight his blocker,
  LONGEST = 4; // for this many seconds at most
export const GOES_OFF = 0.4, // the share of his stamina below which he needs a rest,
  COMES_BACK = 0.7; // and with which he returns

export function freshen() {
  G.stam = { home: {}, away: {} }; // id -> { v: what he has, max }; those who are full are not listed
  G.resting = { home: {}, away: {} }; // id -> true
}
export const left = (side, p) => G.stam?.[side][p.id]?.v ?? p.sta;
export const resting = (side, p) => !!G.resting?.[side][p.id];

/* After a play, once. On a kick or its return everybody else is resting, and the returner's run is let go. */
export function rest() {
  if (!G.stam) freshen();
  const { kind } = G.play,
    ordinary = kind === 'pass' || kind === 'run',
    on = new Map();
  if (ordinary)
    for (const p of [...world.offAll, ...world.defs]) {
      if (p.role === 'DL') p.stam -= RUSHING[kind] * Math.min(G.t, LONGEST);
      on.set(p.team + p.id, true);
      const had = p.carried ? BACK.ball : BACK.on;
      put(p.team, p.id, Math.max(0, p.stam) + had, p.sta);
    }
  for (const side of ['home', 'away'])
    for (const [id, s] of Object.entries(G.stam[side])) if (!on.has(side + id)) put(side, id, s.v + BACK.off, s.max);
}
function put(side, id, v, max) {
  if (v >= max) delete G.stam[side][id];
  else G.stam[side][id] = { v, max };
  if (v < max * GOES_OFF) G.resting[side][id] = true;
  else if (v >= max * COMES_BACK) delete G.resting[side][id];
}
