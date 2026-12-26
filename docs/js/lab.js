/* The LAB screen: the experiments, each with its own switch, remembered on this device. What each one does lives with the part of
   the game it changes; with all of them off the game plays as it did at 1.20.1. */
import { $, el } from './constants.js';
import { recall, remember } from './store.js';

export const LAB = {
  adapt: true,
  jump: true,
  smart: true,
  weather: true,
  hands: true,
  pump: true,
  square: true,
  stride: true
};

const ABOUT = {
  adapt: [
    'THEY ADAPT',
    'LEAN ON ONE KIND OF PLAY, OR ON YOUR QB RUNNING, AND THEY STOP IT BUT LEAVE SOMETHING ELSE OPEN.'
  ],
  jump: ['THEY JUMP ROUTES', 'KEEP THROWING THE SAME ROUTE AND THEY BREAK FOR IT EARLY. SHOW IT, THEN RUN ANOTHER.'],
  smart: ['SMARTER DEFENSE', 'THE ROBBER JUMPS CROSSERS. MAN COVERAGE AND DEEP SAFETIES SEE A HANDOFF LATER.'],
  hands: ['OPEN MEN CATCH IT', 'SPACE HELPS THE CATCH. GOOD HANDS COUNT MOST IN TRAFFIC.'],
  square: ['ARM TACKLES', 'SQUARE HITS ARE HARD TO BREAK. MAKE HIM REACH AND YOU CAN RUN THROUGH HIS ARMS.'],
  stride: [
    'HIT HIM IN STRIDE',
    'LEAD A RECEIVER AND HE KEEPS HIS SPEED. THROW BEHIND OR WIDE AND HE MAY DROP IT, OR SLOW DOWN.'
  ],
  pump: ['PUMP FAKES', 'FLICK THE THROW STICK LEFT, RIGHT OR UP. SOME DEFENDERS BITE.'],
  weather: ['WEATHER', 'SOME GAMES HAVE RAIN, SNOW OR WIND. PICK IT WHEN YOU PICK TEAMS.']
};

const KEY = 'pocket-bowl-lab-';

/* How much you are shown while you aim a throw, picked in the menu during a game. Each one adds to the one before it (render.js). */
export const AIM = { LINE: 1, CIRCLE: 2, BOX: 3, GREEN: 4 };
export let aimShows = AIM.GREEN;
function initAim() {
  const buttons = Object.keys(AIM).map(name => {
      const b = el('button', '', name);
      b.type = 'button';
      b.addEventListener('click', () => {
        pick(name);
        b.blur();
      });
      $('aimHelp').appendChild(b);
      return b;
    }),
    pick = name => {
      aimShows = AIM[name];
      for (const b of buttons) b.setAttribute('aria-pressed', b.textContent === name);
      remember(KEY + 'aim', name);
    },
    saved = recall(KEY + 'aim');
  pick(AIM[saved] ? saved : 'GREEN');
}

export function initLab() {
  initAim();
  $('labBtn').addEventListener('click', () => ($('title').dataset.view = 'labs'));
  $('labBack').addEventListener('click', () => ($('title').dataset.view = 'home'));
  for (const [id, [name, what]] of Object.entries(ABOUT)) {
    const b = el('button', 'labSwitch'),
      state = el('b'),
      show = () => {
        b.setAttribute('aria-pressed', LAB[id]);
        state.textContent = LAB[id] ? 'ON' : 'OFF';
      };
    b.type = 'button';
    b.append(el('span', '', name), state, el('small', '', what));
    const saved = recall(KEY + id);
    if (saved) LAB[id] = saved === 'on';
    show();
    b.addEventListener('click', () => {
      LAB[id] = !LAB[id];
      remember(KEY + id, LAB[id] ? 'on' : 'off');
      show();
    });
    $('labList').appendChild(b);
  }
}
