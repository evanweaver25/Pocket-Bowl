/* The OPP ART, TYPES and AUTO SUBS switches in the menu, for both sides of the ball. Your own play art is always drawn. OPP ART,
   off until you turn it on: the other team's too, their routes when you defend, and their call and assignments when you
   have the ball (without it you read them as they line up, and a man creeping up may only be showing blitz).
   TYPES: the archetype over each head. AUTO SUBS: your own tired men and specialists come off and on (jobs.js). Each is its own switch, remembered on this device. */
import { $ } from './constants.js';
import { showDefense } from './setup.js';
import { G, world } from './state.js';
import { recall, remember } from './store.js';

const SWITCHES = [
  // id: the button's, and the name of its setting in G
  { id: 'scout', key: 'pocket-bowl-opp-art', what: "the other team's play art" },
  { id: 'types', key: 'pocket-bowl-types', what: 'player types' },
  { id: 'subs', key: 'pocket-bowl-subs', what: 'automatic substitutions' }
];

export function initScout() {
  for (const { id, key, what } of SWITCHES) {
    const b = $(id),
      label = () => {
        b.setAttribute('aria-pressed', G[id]);
        b.setAttribute('aria-label', (G[id] ? 'Hide ' : 'Show ') + what);
      };
    const saved = recall(key);
    if (saved) G[id] = saved === 'on';
    label();
    b.addEventListener('click', () => {
      G[id] = !G[id];
      label();
      if (world.defs.length) showDefense();
      remember(key, G[id] ? 'on' : 'off');
    });
  }
}
