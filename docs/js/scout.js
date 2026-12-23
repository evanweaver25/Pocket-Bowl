/* The OPP ART and TYPES switches in the menu, for both sides of the ball. Your own play art is always drawn. OPP ART,
   off until you turn it on: the other team's too, their routes when you defend, and their call and assignments when you
   have the ball (without it you read them as they line up, and a man creeping up may only be showing blitz).
   TYPES: the archetype over each head. Each is its own switch, remembered on this device. */
import { $ } from './constants.js';
import { showDefense } from './setup.js';
import { G, world } from './state.js';

const SWITCHES = [
  { id: 'scout', flag: 'scout', key: 'pocket-bowl-opp-art', what: "the other team's play art" },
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
      const saved = localStorage.getItem(key);
      if (saved) G[flag] = saved === 'on';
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
