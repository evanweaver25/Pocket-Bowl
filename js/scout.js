/* The DEF button beside the field, before the snap on offense: whether you see what the defense has called and who does what.
   With it off you have to read them as they line up, and a man creeping up may only be showing blitz. Remembered on this device. */
import { $ } from './constants.js';
import { showDefense } from './setup.js';
import { G, world } from './state.js';

const KEY = 'pocket-bowl-scout';

function label() {
  $('scout').textContent = 'DEF ' + (G.scout ? 'SHOWN' : 'HIDDEN');
  $('scout').setAttribute('aria-pressed', G.scout);
}

export function initScout() {
  try {
    G.scout = localStorage.getItem(KEY) !== 'off';
  } catch (_) {
    /* no storage: it lasts until the page is closed */
  }
  label();
  $('scout').addEventListener('click', () => {
    G.scout = !G.scout;
    label();
    if (world.defs.length) showDefense();
    try {
      localStorage.setItem(KEY, G.scout ? 'on' : 'off');
    } catch (_) {
      /* as above */
    }
  });
}
