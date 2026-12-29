/* The screen's shape: a handheld console, the field in the middle and a strip for each thumb beside it. On a phone held (or locked) upright the whole
   screen is drawn turned a quarter, so the game is always played with the phone sideways. */
import { $, W, cv, screenEl, setHeight } from './constants.js';
import { G } from './state.js';

export const CROP = 3; // px of the picture past each edge of the field's window, so a shake never shows an edge
const SIDE = 0.125; // each strip's share of the screen's width (--side in the stylesheet)

export const turned = matchMedia('(orientation: portrait) and (pointer: coarse)'); // as in the stylesheet

/* Where a touch is on the screen as the player sees it, px from its top left corner. */
export function at(e) {
  const r = screenEl.getBoundingClientRect();
  return turned.matches
    ? { x: e.clientY - r.top, y: r.right - e.clientX }
    : { x: e.clientX - r.left, y: e.clientY - r.top };
}

/* Thumb travel is measured against the screen's short side. */
export const span = () => screenEl.clientHeight;

/* Which thumb's strip a spot is on, if any. */
export function strip(p) {
  const x = p.x / screenEl.clientWidth;
  return x < SIDE ? 'move' : x > 1 - SIDE ? 'aim' : null;
}

/* The spot on the picture, in field px at zoom 1. */
export function onField(p) {
  const box = $('field'),
    k = (W - 2 * CROP) / box.clientWidth;
  return { x: (p.x - box.offsetLeft) * k + CROP, y: (p.y - box.offsetTop) * k + CROP };
}

/* The other way, with you on offense: where a spot of the field is on the screen, px, and how many of those a field px takes. */
export function onScreen(x, y) {
  const box = $('field'),
    k = box.clientWidth / (W - 2 * CROP);
  return {
    x: box.offsetLeft + ((x - G.camX) * G.zoom - CROP) * k,
    y: box.offsetTop + ((y - G.cam) * G.zoom - CROP) * k,
    scale: G.zoom * k
  };
}

/* What lies over the picture near its top, the result of a play or a short message: boxes in px of the picture, reaching up to its top edge. */
export function overPicture() {
  const box = $('field'),
    k = (W - 2 * CROP) / box.clientWidth,
    banner = $('banner'),
    up = [];
  const add = (e, x, y) => {
    if (e.textContent)
      up.push({
        x: (x + e.offsetLeft - box.offsetLeft) * k + CROP,
        y: -999,
        w: e.offsetWidth * k,
        h: 999 + (y + e.offsetTop + e.offsetHeight - box.offsetTop) * k + CROP
      });
  };
  if (banner.classList.contains('show'))
    for (const id of ['bt', 'bs', 'bg']) add($(id), banner.offsetLeft, banner.offsetTop);
  if (!$('toast').hidden) add($('toastText'), $('toast').offsetLeft, $('toast').offsetTop);
  return up;
}

function fit() {
  const box = $('field');
  if (!box.clientWidth) return;
  const k = box.clientWidth / (W - 2 * CROP),
    h = Math.round(box.clientHeight / k) + 2 * CROP;
  setHeight(h);
  cv.style.width = W * k + 'px';
  cv.style.height = h * k + 'px';
  cv.style.left = cv.style.top = -CROP * k + 'px';
}
new ResizeObserver(fit).observe($('field'));
fit();
