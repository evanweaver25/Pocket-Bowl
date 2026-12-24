/* SIM DEFENSE: their drive played out with the real engine, nothing drawn, your coach calling the defense. It stops as soon
   as there is something for you to do (game.js hands the game back): your ball, a punt or kickoff to return, halftime or
   the end. Your timeouts are left alone. */
import { breakHuddle, snap } from './game.js';
import { showBanner } from './play-end.js';
import { step } from './quicksim.js';
import { setupPlay } from './setup.js';
import { G, userDef } from './state.js';
import { setMode, updateHud } from './ui.js';

const LIMIT = 100000; // frames: far more than any drive needs

export const canSim = () => G.only === 'both' && userDef();

export function simDefense() {
  if (G.mode !== 'huddle' || !canSim()) return;
  if (!breakHuddle()) return; // the clock that was running ended the quarter
  const before = { home: G.home, away: G.away };
  G.simDrive = { plays: 0, end: '' };
  const drive = G.simDrive;
  G.sim = true;
  G.auto = true;
  try {
    setupPlay(); // lined up again, with your coach's call
    setMode('pre');
    for (let f = 0; G.simDrive && !G.ended; f++) {
      if (f > LIMIT) throw new Error('the drive never ended');
      if (G.mode === 'pre') {
        drive.plays++;
        snap();
      } else step();
    }
  } finally {
    G.simDrive = null;
    G.sim = false;
    G.auto = false;
  }
  updateHud();
  if (G.ended || G.mode === 'half') return; // the report has the screen
  const theirs = G.away - before.away,
    yours = G.home - before.home,
    result =
      theirs >= 6
        ? 'THEY SCORED A TOUCHDOWN'
        : theirs === 3
          ? 'THEY KICKED A FIELD GOAL'
          : yours === 2
            ? 'SAFETY'
            : drive.end;
  showBanner(
    'DRIVE SIMMED',
    result || 'YOUR DEFENSE HELD',
    drive.plays + (drive.plays === 1 ? ' PLAY' : ' PLAYS'),
    theirs ? 'bad' : 'td',
    2600
  );
}
