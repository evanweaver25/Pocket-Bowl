/* The player's own game speed: the slider in the side column before the snap. It stretches time itself while a play runs, so
   everything keeps step: running, the ball, reactions, blocks, cooldowns, stamina and the clock. No setting favors a side,
   and a simulated game is the same at any of them. Remembered on this device. */
import { $, TEMPO, clamp } from './constants.js';
import { G } from './state.js';

const KEY = 'pocket-bowl-speed',
  LEAST = 50,
  MOST = 150,
  STEP = 5; // percent

function set(pct) {
  pct = clamp(Math.round(pct / STEP) * STEP, LEAST, MOST);
  G.speed = pct / 100;
  $('speedAt').textContent = pct + '%';
  $('speedBar').value = pct;
  $('speedDown').disabled = pct === LEAST;
  $('speedUp').disabled = pct === MOST;
  try {
    localStorage.setItem(KEY, pct);
  } catch (_) {
    /* no storage: it lasts until the page is closed */
  }
}

/* How much game time passes in a second, 100% being TEMPO. Between plays everything runs as usual. */
export const pace = () => (G.mode === 'live' || G.mode === 'kick' ? G.speed * TEMPO : 1);

export function initSpeed() {
  let saved = 0;
  try {
    saved = +localStorage.getItem(KEY);
  } catch (_) {
    /* as above */
  }
  const bar = $('speedBar');
  Object.assign(bar, { min: LEAST, max: MOST, step: STEP });
  set(saved || 100);
  bar.addEventListener('input', () => set(+bar.value));
  bar.addEventListener('change', () => bar.blur()); // the arrow keys go back to the players
  $('speedDown').addEventListener('click', () => set(G.speed * 100 - STEP));
  $('speedUp').addEventListener('click', () => set(G.speed * 100 + STEP));
}
