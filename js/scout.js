/* The DEF and TYPES buttons beside the field before the snap, on both sides of the ball. DEF: what the defense has called and
   who does what; with it off you have to read them as they line up, and a man creeping up may only be showing blitz.
   TYPES: the archetype over each head. Each is its own switch, remembered on this device. */
import { $ } from './constants.js';
import { showDefense } from './setup.js';
import { G, world } from './state.js';

const SWITCHES = [
  { id: 'scout', flag: 'scout', key: 'pocket-bowl-scout', what: "the defense's call and art" },
  { id: 'types', flag: 'types', key: 'pocket-bowl-types', what: 'player types' }
];

export function initScout() {
  for (const { id, flag, key, what } of SWITCHES) {
    const b = $(id),
      label = () => {
        b.setAttribute('aria-pressed', G[flag]);
        b.setAttribute('aria-label', (G[flag] ? 'Hide ' : 'Show ') + what);
      };
    try {
      G[flag] = localStorage.getItem(key) !== 'off';
    } catch (_) {
      /* no storage: it lasts until the page is closed */
    }
    label();
    b.addEventListener('click', () => {
      G[flag] = !G[flag];
      label();
      if (world.defs.length) showDefense();
      try {
        localStorage.setItem(key, G[flag] ? 'on' : 'off');
      } catch (_) {
        /* as above */
      }
    });
  }
}
