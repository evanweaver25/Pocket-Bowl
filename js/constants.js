/* Field dimensions, shared helpers and the DOM handles the rest of the game draws into. */

export const W = 270,
  CX = W / 2,
  PPY = 9;
/* How much of the field's length the picture shows at zoom 1, px. It follows the shape of the screen (view.js). */
export let H = 164;

export const END = 10 * PPY; // end zone depth

export const TOP_GOAL = END; // y of the goal line we attack (top of screen)

export const OWN_GOAL = END + 100 * PPY; // y of our own goal line

export const WORLD_H = OWN_GOAL + END;

export const START_Y = OWN_GOAL - 25 * PPY; // drives start at our own 25

/* Grass shown beyond the back line of each end zone (px): the camera may travel this far past the ends of the field, so the whole end zone is visible with room behind it. */
export const PAD = 150;
const BALL_V = 185, // px/s, a lob of up to LONG_FROM
  BULLET_V = 330,
  LONG_FROM = 12 * PPY,
  LONG_FULL = 22 * PPY,
  LONG_GAIN = 0.3;
/* How long a throw of `d` px is in the air. A longer lob is thrown harder, up to 30% faster from LONG_FULL on, so that the whole
   secondary does not have time to gather under it. Everyone who leads a receiver goes by this too. */
export const airTime = (d, bullet) =>
  d / (bullet ? BULLET_V : BALL_V * (1 + LONG_GAIN * clamp((d - LONG_FROM) / (LONG_FULL - LONG_FROM), 0, 1)));
export const OB = 3; // px inside each sideline that count as out of bounds

/* Game time runs at this share of real time while a play is on, with the speed slider at 100%. It slows everything alike: the
   players, the ball, reactions, blocks. So a speed or a time in the code is in game seconds; divide a time by TEMPO for real ones. */
export const TEMPO = 0.85;

export const peakFor = d => Math.min(40, 6 + d * 0.12);

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export const FONT = '"Press Start 2P", ui-monospace, monospace';

export const $ = id => document.getElementById(id);

/* The one of `list` nearest to (x, y) and closer than `reach`, or null. */
export function nearest(list, x, y, reach = Infinity) {
  let best = null;
  for (const p of list) {
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < reach) {
      reach = d;
      best = p;
    }
  }
  return best;
}

/* A new element with a class and some text. */
export const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
};
/* A new button. */
export const btn = (cls, text, onClick) => {
  const b = el('button', cls, text);
  b.type = 'button';
  if (onClick) b.addEventListener('click', onClick);
  return b;
};

/* Every on and off switch reads the same: its name, then ON or OFF. */
export function setSwitch(b, name, on) {
  b.setAttribute('aria-pressed', on);
  b.classList.add('switch');
  b.replaceChildren(el('span', '', name), el('b', '', on ? 'ON' : 'OFF'));
}

export const cv = $('cv'),
  ctx = cv.getContext('2d');
ctx.imageSmoothingEnabled = false;
/* The field is laid out on a W x H grid but painted finer than that, so its pixels stay even when the camera closes in. */
export const RES = 6;
export function setHeight(h) {
  H = h;
  cv.width = W * RES;
  cv.height = H * RES;
  ctx.imageSmoothingEnabled = false; // a resized canvas forgets its settings
  ctx.scale(RES, RES);
}

export const screenEl = $('screen');

export const tri = x => {
  x = ((x % 1) + 1) % 1;
  return x < 0.5 ? x * 2 : 2 - x * 2;
};

export const moveEl = $('stick'),
  aimEl = $('astick');

/* After a play, s: the field holds for a beat before the result comes up (longer after an incompletion, to watch the ball hit the ground),
   a tap cannot skip ahead until DEAD_SKIP, and the next play comes by itself at DEAD_AUTO. */
export const BANNER_WAIT = 0.45,
  BANNER_WAIT_MISS = 0.75,
  DEAD_SKIP = 1.2,
  DEAD_AUTO = 3.2;

/* A random number from the bell curve: mostly near 0, spread 1. */
export const gauss = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(Math.PI * 2 * Math.random());
