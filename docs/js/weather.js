/* WEATHER. Settled once a game, the same for both sides. Rain: the ball is slick. Snow: everybody is slower and slips on a cut.
   Wind: whatever hangs in the air drifts across the field, so a bullet cuts through it and a lob does not. */
import { $, el } from './constants.js';
import { LAB } from './lab.js';
import { G } from './state.js';
import { recall, remember } from './store.js';

const SKIES = { clear: 0.6, rain: 0.14, snow: 0.12, wind: 0.14 };
export function rollSky() {
  G.sky = 'clear';
  G.wind = 0;
  if (!LAB.weather) return;
  // a franchise game, played or simulated, takes what comes; any other has what was picked for it
  const pick = G.fixture || G.sim ? 'random' : skyPick[game(G.only)];
  if (pick !== 'random') G.sky = pick;
  let left = Math.random();
  for (const id in SKIES)
    if (pick === 'random' && (left -= SKIES[id]) < 0) {
      G.sky = id;
      break;
    }
  if (G.sky === 'wind') G.wind = (Math.random() < 0.5 ? -1 : 1) * (6 + Math.random() * 5);
}

/* The weather picker beside the teams: one setting for PLAY, which starts out random, and one for the test scenarios, which start out clear. */
const skyPick = { play: 'random', test: 'clear' },
  game = only => (only === 'both' ? 'play' : 'test');
let picking = 'play';
export function initSkyPick() {
  const list = $('skyPick');
  for (const id of ['random', ...Object.keys(SKIES)]) {
    const o = el('option', '', id.toUpperCase());
    o.value = id;
    list.appendChild(o);
  }
  for (const k in skyPick) {
    const saved = recall('pocket-bowl-sky-' + k);
    if (saved === 'random' || SKIES[saved]) skyPick[k] = saved;
  }
  list.addEventListener('change', () => {
    skyPick[picking] = list.value;
    remember('pocket-bowl-sky-' + picking, list.value);
    list.blur();
  });
}
/* Not shown for a new franchise, nor with WEATHER off. */
export function showSkyPick(mode) {
  $('skyRow').hidden = mode === 'franchise' || !LAB.weather;
  picking = game(mode);
  $('skyPick').value = skyPick[picking];
}
export const SKY_WORDS = {
  rain: ['RAIN', 'DROPS, FUMBLES AND WILD THROWS'],
  snow: ['SNOW', 'SLOWER, AND SLIPPERY ON CUTS'],
  wind: ['WIND', 'LOBS AND KICKS DRIFT. BULLETS DO NOT']
};
export const RAIN = { drop: 0.05, fumble: 1.8, stray: 1.3 },
  SNOW = { speed: 0.92, slip: 1.4, kick: 0.93 };
export const drift = secs => (G.wind || 0) * secs; // px across the field
export const KNOWS_WIND = 0.65; // how much of the drift the computer's players allow for
