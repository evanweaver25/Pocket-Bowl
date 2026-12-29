/* Your settings: game speed, zoom, sound, what the field shows and the throw aim (speed.js, zoom.js, ambience.js, scout.js, lab.js).
   PAUSE beside the field opens them with the ways out of a game, SETTINGS on the main menu opens them alone. */
import { $ } from './constants.js';
import { toMenu } from './game.js';
import { G } from './state.js';

export const menuOpen = () => !$('opts').hidden;
export const closeMenu = () => ($('opts').hidden = true);
export function openMenu() {
  const playing = G.mode !== 'title';
  $('optsName').textContent = playing ? 'PAUSE' : 'SETTINGS';
  $('optsGo').hidden = !playing;
  $('optsOut').hidden = playing;
  $('opts').hidden = false;
}

export function initMenu() {
  for (const id of ['menuBtn', 'setBtn']) $(id).addEventListener('click', openMenu);
  for (const id of ['optsBack', 'optsOut']) $(id).addEventListener('click', closeMenu);
  $('optsMain').addEventListener('click', toMenu); // setMode shuts the panel
  $('opts').addEventListener('click', e => {
    if (e.target === $('opts')) closeMenu(); // a tap beside the panel
  });
}
