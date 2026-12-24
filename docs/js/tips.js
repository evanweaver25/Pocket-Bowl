/* What a trait does, in a bubble beside its badge: a tap on a badge in any menu opens it, and the next touch, key or
   scroll closes it. Nothing on the field. */
import { badge } from './badges.js';
import { $, el, screenEl } from './constants.js';
import { TRAITS } from './traits.js';
import { at, span } from './view.js';

/* In hundredths of the screen's height (cqh in the stylesheet). */
const NEAR = 4.6, // how far off a badge a tap may be
  WIDE = 62,
  GAP = 3, // from the middle of the badge to the point of the bubble
  EDGE = 2;

let open = null, // the badge whose bubble it is
  last = null; // the one this touch closed, so that a second tap on a badge does not open it again

function hide() {
  last = open;
  open = null;
  $('tip').hidden = true;
}

/* The bubble of a badge whose middle is at `x`, `y`. */
function show(mark, x, y) {
  if (mark === last) return;
  open = mark;
  const key = mark.dataset.trait,
    { name, about, moods } = TRAITS[key],
    tip = $('tip'),
    words = el('div'),
    wide = (100 * screenEl.clientWidth) / span(),
    left = Math.max(EDGE, Math.min(wide - WIDE - EDGE, x - 10)),
    up = y > 60;
  words.appendChild(el('h3', '', name));
  if (about) words.appendChild(el('p', '', about));
  for (const [mood, text] of Object.entries(moods || {})) {
    const line = el('p', 'mood');
    line.append(badge(mood), el('span', '', text));
    words.appendChild(line);
  }
  tip.replaceChildren(badge(key), words);
  tip.classList.toggle('up', up);
  tip.style.left = left + 'cqh';
  tip.style.top = up ? '' : y + GAP + 'cqh';
  tip.style.bottom = up ? 100 - y + GAP + 'cqh' : '';
  tip.style.setProperty('--ax', x - left + 'cqh');
  tip.hidden = false;
}

/* The badges are small, so a tap close to one counts, unless it was on a button. */
function tap(e) {
  if (e.target.closest('button, select, #tip')) return;
  const menu = e.target.closest('#season, #roster, #pop');
  if (!menu) return;
  const unit = span() / 100,
    here = at(e);
  let best = null;
  for (const mark of menu.querySelectorAll('.badge')) {
    const r = mark.getBoundingClientRect(),
      p = at({ clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 }),
      far = Math.hypot(p.x - here.x, p.y - here.y) / unit;
    if (far < (best ? best.far : NEAR)) best = { mark, p, far };
  }
  if (best) show(best.mark, best.p.x / unit, best.p.y / unit);
}

export function initTips() {
  addEventListener('pointerdown', hide, true);
  addEventListener('scroll', () => open && hide(), true);
  addEventListener('resize', hide);
  addEventListener(
    'keydown',
    e => {
      if (!open) return;
      hide();
      if (e.code === 'Escape') e.stopImmediatePropagation(); // it closes the bubble only
    },
    true
  );
  screenEl.addEventListener('click', tap);
}
