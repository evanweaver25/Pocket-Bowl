/* Hot routes: before the snap of a pass, tap a receiver and give him another route. One man a play.
   A tight end can also be told to BLOCK, which does not use up the hot route. */
import { $, CX, PPY, W, clamp, el } from './constants.js';
import { setRoute } from './players.js';
import { G, world } from './state.js';
import { onScreen } from './view.js';

/* Each route as [px toward the middle in yards, yards past the line], and the kind THEY ADAPT counts it as. */
const ROUTES = {
  GO: { wps: [[0, 30]], cont: true, kind: 'DEEP' },
  SLANT: {
    wps: [
      [0, 2],
      [5, 6]
    ],
    cont: true,
    kind: 'SHORT'
  },
  HITCH: {
    wps: [
      [0, 6],
      [0, 4.5]
    ],
    kind: 'SHORT'
  },
  OUT: {
    wps: [
      [0, 6],
      [-7, 6.5]
    ],
    kind: 'SHORT'
  },
  DRAG: {
    wps: [
      [0, 1.5],
      [18, 3]
    ],
    kind: 'SHORT'
  },
  COMEBACK: {
    wps: [
      [0, 12],
      [-1, 9.5]
    ],
    kind: 'MEDIUM'
  }
};
/* Who is offered what: a man split wide has no room for an out, so he comes back to the ball instead. */
const WIDE = 5 * PPY, // px from the sideline
  OFFERS = {
    back: ['GO', 'SLANT', 'HITCH', 'OUT'],
    wide: ['GO', 'SLANT', 'HITCH', 'DRAG', 'COMEBACK'],
    slot: ['GO', 'SLANT', 'HITCH', 'DRAG', 'OUT']
  };
const offers = r =>
  OFFERS[r.pos === 'RB' && r.sy > G.losY + 2 * PPY ? 'back' : Math.min(r.sx, W - r.sx) < WIDE ? 'wide' : 'slot'];
const REACH = 10, // px of the field from the middle of a man to clear his feet and his ring
  EDGE = 4; // px of the screen kept between the buttons and the edge of the field
let man = null; // the receiver whose routes are on offer

export const picking = () => (G.mode === 'pre' && !$('hot').hidden ? man : null);
export function closeHot() {
  $('hot').hidden = true;
}
/* A new play: nothing is changed. */
export function resetHot() {
  G.hot = null;
  closeHot();
}
export function clearHot() {
  if (!G.hot) return;
  const { r, route } = G.hot;
  r.route = route;
  r.hot = false;
  G.hot = null;
}
function give(r, name) {
  if (r.stays) keepIn(r, false);
  else if (!name) clearHot();
  if (name) {
    clearHot();
    const { wps, cont } = ROUTES[name],
      in_ = Math.sign(CX - r.sx) || 1,
      back = (r.sy - G.losY) / PPY; // yards behind the line he starts
    G.hot = { r, name, route: r.route, kind: ROUTES[name].kind };
    r.hot = true;
    setRoute(
      r,
      wps.map(([dx, dy]) => [dx * in_, dy + back]),
      cont
    );
  }
  closeHot();
}
/* BLOCK: a tight end stays in and protects like a sixth lineman, runs no route and cannot be thrown to. */
function keepIn(r, on) {
  r.stays = on;
  if (!on) return;
  if (G.hot?.r === r) clearHot(); // he is not running it after all
  r.hx = r.x; // where he protects from
  r.hy = r.y;
  closeHot();
}
/* Who can be given one: not the back who takes the play action fake. */
export const canHot = r => !(G.play.fake && r === world.recv[1]);
/* Offers the routes for r, under him. */
export function openHot(r) {
  man = r;
  const box = $('hot');
  box.replaceChildren(
    ...[...offers(r), ...(r.pos === 'TE' ? ['BLOCK'] : []), ...(r.hot || r.stays ? ['UNDO'] : [])].map(name => {
      const b = el('button', '', name);
      b.type = 'button';
      b.setAttribute('aria-pressed', name === 'BLOCK' ? !!r.stays : r.hot && G.hot.name === name);
      b.addEventListener('click', () => (name === 'BLOCK' ? keepIn(r, true) : give(r, name === 'UNDO' ? null : name)));
      return b;
    })
  );
  box.hidden = false;
  const room = $('field'),
    at = onScreen(r.x, r.y),
    under = at.y + REACH * at.scale,
    left = room.offsetLeft + EDGE,
    lowest = () => room.offsetTop + room.clientHeight - box.offsetHeight - EDGE;
  box.classList.remove('line');
  if (under > lowest()) box.classList.add('line'); // a back deep in the field: all in one row, to fit below him
  box.style.left =
    clamp(at.x - box.offsetWidth / 2, left, room.offsetLeft + room.clientWidth - box.offsetWidth - EDGE) + 'px';
  box.style.top = Math.min(under, lowest()) + 'px';
}
