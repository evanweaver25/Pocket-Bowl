/* Hot routes: before the snap of a pass, tap a receiver and give him another route. One man a play. */
import { $, CX, PPY, el } from './constants.js';
import { setRoute } from './players.js';
import { G, world } from './state.js';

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
  }
};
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
  clearHot();
  if (name) {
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
/* Who can be given one: not a man kept in to protect, nor the back who takes the play action fake. */
export const canHot = r => !r.stays && !(G.play.fake && r === world.recv[1]);
/* Offers the routes for r, beside the spot touched (px of the screen). */
export function openHot(r, at) {
  man = r;
  const box = $('hot');
  box.replaceChildren(
    ...[...Object.keys(ROUTES), ...(r.hot ? ['UNDO'] : [])].map(name => {
      const b = el('button', '', name);
      b.type = 'button';
      b.setAttribute('aria-pressed', r.hot && G.hot.name === name);
      b.addEventListener('click', () => give(r, name === 'UNDO' ? null : name));
      return b;
    })
  );
  box.hidden = false;
  const room = box.offsetParent,
    right = at.x < room.clientWidth / 2;
  box.style.left = (right ? at.x + 24 : at.x - 24 - box.offsetWidth) + 'px';
  box.style.top = Math.max(4, Math.min(room.clientHeight - box.offsetHeight - 4, at.y - box.offsetHeight / 2)) + 'px';
}
