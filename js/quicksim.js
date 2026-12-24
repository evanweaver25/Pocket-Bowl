/* A game the computer plays against itself with the real engine, frame by frame but with nothing drawn: the same ratings,
   coaches and rules as a game you watch. It borrows the live game state, so only one can run, and none during your own. */
import { nextPlay, snap, startGame } from './game.js';
import { updateKick } from './kicking.js';
import { updateDownBall } from './passing.js';
import { setTeams } from './roster.js';
import { updateLive } from './sim.js';
import { G } from './state.js';
import { setMode } from './ui.js';

const DT = 1 / 60,
  SLICE = 30, // ms of work before letting the screen breathe
  LIMIT = 400000; // frames: far more than any game needs

export function step() {
  if (G.mode === 'pre') snap();
  else if (G.mode === 'live') updateLive(DT);
  else if (G.mode === 'kick') updateKick(DT);
  else if (G.mode === 'dead') {
    G.deadT += DT;
    if (G.downBall) updateDownBall(DT);
    if (G.deadT > 1) nextPlay();
  } else throw new Error('the simulation stopped in mode ' + G.mode);
}

// hands the thread back without the 4 ms wait (or the background-tab slowdown) of a timer
const breathe = () =>
  new Promise(resolve => {
    const c = new MessageChannel();
    c.port1.onmessage = () => {
      c.port1.close();
      resolve();
    };
    c.port2.postMessage(0);
  });

/* Two clubs by id, of today's league or of `clubs`. Resolves to { home, away, ot, stats }. */
export async function quickGame(home, away, clubs) {
  G.sim = true;
  G.auto = true;
  G.resume = null; // a paused game cannot survive: the simulation uses the same field
  try {
    setTeams(home, away, clubs);
    startGame('both');
    let frames = 0,
      since = performance.now();
    while (!G.ended) {
      for (let i = 0; i < 100 && !G.ended; i++) step();
      if ((frames += 100) > LIMIT) throw new Error('the simulation never ended');
      if (performance.now() - since > SLICE) {
        await breathe();
        since = performance.now();
      }
    }
    return G.ended;
  } finally {
    G.sim = false;
    G.auto = false;
    setMode('title');
    G.started = false;
    G.clockOn = false;
  }
}
