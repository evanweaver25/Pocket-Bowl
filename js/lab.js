/* The LAB screen: the experiments, each with its own switch, remembered on this device. What each one does lives with the part of
   the game it changes. */
import { $, el } from './constants.js';
import { recall, remember } from './store.js';

export const LAB = {
  adapt: true,
  jump: true,
  weather: true,
  hands: true,
  pump: true,
  past: true,
  stride: true,
  momentum: false
};
/* MOMENTUM (momentum.js): s to stop from a full run, how much of the defenders' delays is left with it, and how a receiver goes
   up for the ball (catching.js). */
export const FEEL = { stop: 0.14, delays: 'HALF', catch: 'AIM' };
const CHOICES = { delays: ['FULL', 'HALF', 'NONE', 'SHARP'], catch: ['EASY', 'AIM', 'SET'] };
const QUICK = 10, // hundredths of a second
  HEAVY = 20,
  STEP = 2;

const ABOUT = {
  adapt: [
    'THEY ADAPT',
    'LEAN ON ONE KIND OF PLAY, OR ON YOUR QB RUNNING, AND THEY STOP IT BUT LEAVE SOMETHING ELSE OPEN.'
  ],
  jump: ['THEY JUMP ROUTES', 'KEEP THROWING THE SAME ROUTE AND THEY BREAK FOR IT EARLY. SHOW IT, THEN RUN ANOTHER.'],
  hands: ['OPEN MEN CATCH IT', 'SPACE HELPS THE CATCH. GOOD HANDS COUNT MOST IN TRAFFIC.'],
  past: ['RUN PAST THEM', 'A FASTER RECEIVER SLIPS PAST THE MAN ON HIM INSTEAD OF GETTING STUCK BEHIND HIM.'],
  stride: ['HIT HIM IN STRIDE', 'RECEIVERS CARRY MOMENTUM. LEAD HIM. A QUICK THROW BEHIND HIM CATCHES HIM TURNING.'],
  pump: ['PUMP FAKES', 'FLICK THE THROW STICK LEFT, RIGHT OR UP. SOME DEFENDERS BITE.'],
  weather: ['WEATHER', 'SOME GAMES HAVE RAIN, SNOW OR WIND. PICK IT WHEN YOU PICK TEAMS. COUNTS FROM THE NEXT GAME.']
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

/* It lies over whatever opened it: the title screen or the menu of a game. */
export const labOpen = () => !$('labs').hidden;
export const closeLab = () => ($('labs').hidden = true);

export function initLab() {
  initAim();
  for (const id of ['labBtn', 'optsLab']) $(id).addEventListener('click', () => ($('labs').hidden = false));
  $('labBack').addEventListener('click', closeLab);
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
  $('labList').appendChild(momentumCard());
}

/* The one with settings of its own. */
function momentumCard() {
  const card = el('div', 'labSwitch labFeel'),
    button = (label, name, go) => {
      const b = el('button', '', label);
      b.type = 'button';
      if (name) b.setAttribute('aria-label', name);
      b.addEventListener('click', go);
      return b;
    },
    onOff = el('b'),
    stop = el('b'),
    picked = { delays: el('b'), catch: el('b') },
    show = () => {
      power.setAttribute('aria-pressed', LAB.momentum);
      card.classList.toggle('on', LAB.momentum);
      onOff.textContent = LAB.momentum ? 'ON' : 'OFF';
      stop.textContent = FEEL.stop.toFixed(2) + 'S';
      for (const key in picked) picked[key].textContent = FEEL[key];
      const at = Math.round(FEEL.stop * 100);
      less.disabled = !LAB.momentum || at <= QUICK;
      more.disabled = !LAB.momentum || at >= HEAVY;
      for (const b of cycles) b.disabled = !LAB.momentum;
    },
    change = (key, value) => {
      (key === 'momentum' ? LAB : FEEL)[key] = value;
      remember(KEY + key, key === 'momentum' ? (value ? 'on' : 'off') : value);
      show();
    },
    step = by => change('stop', Math.round(FEEL.stop * 100 + by) / 100),
    power = button('MOMENTUM', '', () => change('momentum', !LAB.momentum)),
    less = button('-', 'Quicker stops', () => step(-STEP)),
    more = button('+', 'Slower stops', () => step(STEP)),
    cycles = ['delays', 'catch'].map(key => {
      const all = CHOICES[key],
        b = button(key === 'delays' ? 'DEF DELAYS' : 'CATCH', '', () =>
          change(key, all[(all.indexOf(FEEL[key]) + 1) % all.length])
        );
      b.append(picked[key]);
      return b;
    }),
    row = el('div', 'feelRow', 'STOP');
  power.append(onOff);
  row.append(stop, less, more);
  card.append(power, row, ...cycles);
  LAB.momentum = recall(KEY + 'momentum') === 'on';
  if (recall(KEY + 'half') === 'off') FEEL.delays = 'FULL'; // as it was kept before there were more of them
  for (const key in CHOICES) {
    const was = recall(KEY + key);
    if (CHOICES[key].includes(was)) FEEL[key] = was;
  }
  const saved = +recall(KEY + 'stop');
  if (saved * 100 >= QUICK && saved * 100 <= HEAVY) FEEL.stop = saved;
  show();
  return card;
}
