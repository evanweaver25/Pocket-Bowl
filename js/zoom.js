/* The player's own zoom: the - and + beside the field before the snap. It scales every setting in camera.js, and is remembered on this device. */
import { $, clamp } from './constants.js';
import { G } from './state.js';

const KEY = 'pocket-bowl-zoom',
  LEAST = 60,
  MOST = 140,
  STEP = 10; // percent

function set(pct) {
  pct = clamp(Math.round(pct / STEP) * STEP, LEAST, MOST);
  G.view = pct / 100;
  $('zoomAt').textContent = pct;
  $('zoomOut').disabled = pct === LEAST;
  $('zoomIn').disabled = pct === MOST;
  try {
    localStorage.setItem(KEY, pct);
  } catch (_) {
    /* no storage: it lasts until the page is closed */
  }
}

export function initZoom() {
  let saved = 0;
  try {
    saved = +localStorage.getItem(KEY);
  } catch (_) {
    /* as above */
  }
  set(saved || 100);
  for (const [id, dir] of [
    ['zoomOut', -1],
    ['zoomIn', 1]
  ])
    $(id).addEventListener('click', () => set(G.view * 100 + dir * STEP));
}
