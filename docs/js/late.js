/* What the clock and the score ask of a coach's offense at the end of a half. It goes by the time left, what runs off after a
   tackle and his timeouts; until those matter he calls the game his own way. */
import { TOP_GOAL, PPY, clamp } from './constants.js';
import { kickRange } from './players.js';
import { PLAY, RUNOFF } from './rules.js';
import { ROSTER, other } from './roster.js';
import { G } from './state.js';

const MAX_KICK = 50, // yards: the longest field goal he tries
  SNAP_BACK = 17, // yards a field goal is longer than the ball is from the goal
  A_DRIVE = 60, // yards he counts for every score he needs after this one
  EASY = 5, // yards a play he can make in his own way; at HARD he no longer runs
  HARD = 8,
  SITS = 150, // s left in the game when a team ahead starts to run more, to use up the clock
  ANSWER = 65; // s it takes to stop them, get the ball back and score, less RUNOFF for each timeout

/* The field goal from here in yards, or 0 if it is too far for his kicker. */
export function kickFrom(toGoal) {
  const far = Math.round(toGoal + SNAP_BACK);
  return toGoal + SNAP_BACK <= Math.min(MAX_KICK, kickRange(ROSTER[G.off].k, 'fg') - 3) ? far : 0;
}

/* How many plays he can run in `time` seconds if every one ends with a tackle in bounds. */
function playsIn(time, timeouts) {
  let n = 0;
  for (let left = time; left > 0; n++) left -= PLAY + (n < timeouts ? 0 : RUNOFF);
  return n;
}

/* kickNow: there is no time for another play and then a kick. On fourth down, go: three points will not do; noPunt: he would not
   get the ball back in time.
   heave: this is the last play. hurry (0 to 1): how far he gives up the run. sit (0 to 1): how far he leans to it. */
export function plan() {
  const side = G.off,
    lead = G[side] - G[other(side)],
    calm = { kickNow: false, go: false, noPunt: false, heave: false, hurry: 0, sit: 0 };
  if (G.ot && !G.two)
    return { ...calm, go: lead < -3 && G.ot.had[other(side)], noPunt: lead < 0 && G.ot.had[other(side)] };
  if (G.only !== 'both' || !G.clockOn || G.two || (G.q !== 2 && G.q !== 4)) return calm;
  const time = G.clock - G.runoff,
    timeouts = G.to[side],
    toGoal = (G.losY - TOP_GOAL) / PPY,
    ends = G.q === 4;
  if (ends && lead > 0) return { ...calm, sit: clamp(1.5 * (1 - time / SITS), 0, 1) };
  const three = !ends || lead >= -3, // a field goal is what he needs, or as good as anything
    last = time - PLAY <= (timeouts ? 0 : RUNOFF),
    scores = three ? 1 : Math.ceil(-lead / 8),
    yards = (three ? (kickFrom(toGoal) ? 0 : toGoal - (MAX_KICK - SNAP_BACK)) : toGoal) + (scores - 1) * A_DRIVE,
    late = ends && lead < 0 && time < ANSWER - timeouts * RUNOFF;
  return {
    kickNow: three && last,
    go: late && !three,
    noPunt: late,
    heave: time <= (timeouts ? PLAY / 2 : PLAY + 2) && !(three && kickFrom(toGoal)),
    hurry: clamp((yards / Math.max(1, playsIn(time, timeouts)) - EASY) / (HARD - EASY), 0, 1),
    sit: 0
  };
}
