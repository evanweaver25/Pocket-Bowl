/* The MENU button beside the field: your settings (game speed, zoom, defense art, player types), the LAB (lab.js) and the way
   back to the main menu. The settings themselves are speed.js, zoom.js and scout.js. */
import { $ } from './constants.js';
import { toMenu } from './game.js';

export const menuOpen = () => !$('opts').hidden;
export const closeMenu = () => ($('opts').hidden = true);
export const openMenu = () => ($('opts').hidden = false);

export function initMenu() {
  $('menuBtn').addEventListener('click', openMenu);
  $('optsBack').addEventListener('click', closeMenu);
  $('optsMain').addEventListener('click', toMenu); // setMode shuts the panel
  $('opts').addEventListener('click', e => {
    if (e.target === $('opts')) closeMenu(); // a tap beside the panel
  });
}
