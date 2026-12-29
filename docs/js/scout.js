/* The OPP ART, TYPES and AUTO SUBS switches in the settings, for both sides of the ball. Your own play art is always drawn. OPP ART,
   off until you turn it on: the other team's too, their routes when you defend, and their call and assignments when you
   have the ball (without it you read them as they line up, and a man creeping up may only be showing blitz).
   TYPES: the archetype over each head. AUTO SUBS: your own tired men and specialists come off and on (jobs.js). Each is its own switch, remembered on this device. */
import { $, setSwitch } from './constants.js';
import { showDefense } from './setup.js';
import { G, world } from './state.js';
import { recall, remember } from './store.js';

const SWITCHES = [
  // id: the button's, and its setting in G
  { id: 'scout', key: 'pocket-bowl-opp-art', name: 'OPP ART' },
  { id: 'types', key: 'pocket-bowl-types', name: 'TYPES' },
  { id: 'subs', key: 'pocket-bowl-subs', name: 'AUTO SUBS' }
];

export function initScout() {
  for (const { id, key, name } of SWITCHES) {
    const b = $(id),
      label = () => setSwitch(b, name, G[id]);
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
