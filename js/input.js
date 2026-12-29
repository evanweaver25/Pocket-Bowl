/* Mouse and touch input: the move stick, the throw stick and taps. The keys are in keyboard.js. */
import { canHot, closeHot, openHot, picking } from './hot.js';
import { pump } from './pump.js';
import { $, DEAD_SKIP, H, aimEl, moveEl, nearest, screenEl } from './constants.js';
import { initKeyboard } from './keyboard.js';
import { sfx, unlockAudio } from './sound.js';
import { nextPlay, snap } from './game.js';
import { kickTap } from './kicking.js';
import { MOMENT_TAP, clearMoments } from './moments.js';
import { isKick } from './playbook.js';
import { forward, releaseAim, toggleBullet } from './passing.js';
import { G, keys, ptr, userDef, userOff, world } from './state.js';
import { defJump } from './userdef.js';
import { settled } from './ui.js';
import { at, onField, span, strip } from './view.js';

export function getInput() {
  let x = 0,
    y = 0;
  if (ptr.move) {
    const dx = ptr.move.x - ptr.move.ox,
      dy = ptr.move.y - ptr.move.oy,
      l = Math.hypot(dx, dy);
    if (l > 9) {
      x = dx / l;
      y = dy / l;
    }
  } else {
    x = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
    y = (keys.down ? 1 : 0) - (keys.up ? 1 : 0);
    const l = Math.hypot(x, y);
    if (l > 1) {
      x /= l;
      y /= l;
    }
  }
  if (G.flip) y = -y; // the picture is mirrored while the player's team is on defense
  return { x, y, active: x !== 0 || y !== 0 };
}

/* Before the snap on defense: tap one of your players to control him for the play. */
function fieldSpot(e) {
  const p = onField(at(e));
  return {
    x: G.camX + p.x / G.zoom,
    y: G.cam + (G.flip ? H - p.y : p.y) / G.zoom
  };
}
function pickDefender(e) {
  const { x, y } = fieldSpot(e);
  const man = nearest(world.defs, x, y, 30); // a generous reach: a near miss still picks the closest man
  if (!man) return false;
  world.ctrl = man;
  sfx.step();
  return true;
}

/* Before the snap: the man under the finger, on either side. */
const LOOK_REACH = 16; // px of the field
function manAt(e) {
  const { x, y } = fieldSpot(e);
  return nearest([...world.offAll, ...world.oline, ...world.defs], x, y, LOOK_REACH) || null;
}

/* On your pass, a tap on a receiver offers him a hot route, and a tap elsewhere puts the offer away. */
function hotTap(e, mouse) {
  if (!userOff() || G.play.kind !== 'pass') return false;
  const p = fieldSpot(e),
    r = nearest(world.recv.filter(canHot), p.x, p.y, HOT_REACH);
  if (r) {
    openHot(r);
    return true;
  }
  if (!picking()) return false;
  closeHot();
  return mouse;
}
const HOT_REACH = 18; // px of the field

/* A touch before the snap. Touching either black strip beside the field snaps, and the same touch carries on as that stick; a mouse click or a tap before a kick snaps from anywhere.
   On defense any other tap near a defender picks him. Returns false when the touch should do nothing more. */
function preSnap(e) {
  if (G.simPlay) {
    if (settled()) snap(); // no need to wait for it
    return false;
  }
  const mouse = e.pointerType === 'mouse',
    side = !mouse && !isKick(G.play) && !!strip(at(e));
  // a tap on a man shows him in the side panel; your own defender you take over instead
  if (!side && !isKick(G.play)) {
    const man = manAt(e);
    G.look = userDef() && world.defs.includes(man) ? null : man;
  }
  if (!side && hotTap(e, mouse)) return false;
  if (!side && G.look) return false;
  if (!side && userDef() && pickDefender(e)) return false;
  if (!side && !mouse && !isKick(G.play)) return false; // a tap on open grass does not snap
  if (!settled()) return false;
  snap();
  return G.mode === 'live'; // a kick takes no stick
}

function zoneFor(e) {
  if (e.pointerType === 'mouse') return 'aim'; // desktop: keys move, mouse aims
  return at(e).x < screenEl.clientWidth / 2 ? 'move' : 'aim'; // during a play a thumb that strays onto the field still counts
}

function placeStick(el, e) {
  const p = at(e);
  el.style.left = p.x + 'px';
  el.style.top = p.y + 'px';
  el.firstElementChild.style.transform = '';
  el.style.display = 'block';
}

/* The pad and the button of the console lean with the thumb: x and y from -1 to 1. */
function lean(z, x, y) {
  $(z === 'move' ? 'dpad' : 'knob').style.translate = x * 14 + '% ' + y * 14 + '%';
}

function syncStickClasses() {
  screenEl.classList.toggle('mv', !!ptr.move);
  screenEl.classList.toggle('am', !!ptr.aim);
}

/* PUMP FAKES: a push of the throw stick up, or a fast swipe of it left or right, is a fake that way; a pull down is a lob. */
const FLICK = 180, // ms
  FLICK_FAR = 0.08; // of the screen's short side
function flick(a) {
  const dx = a.x - a.ox,
    dy = a.y - a.oy;
  // up means nothing else, so it may be slow
  const quick = performance.now() - a.t0 <= FLICK;
  if (!userOff() || !(quick || forward(dx, dy)) || Math.hypot(dx, dy) <= span() * FLICK_FAR) return false;
  return !(dy > Math.abs(dx)) && pump(Math.abs(dx) > -dy ? Math.sign(dx) : 0);
}

/* Let go of a stick without doing anything with it: no throw, fake or jump. */
function drop(z) {
  ptr[z] = null;
  (z === 'move' ? moveEl : aimEl).style.display = 'none';
  lean(z, 0, 0);
  syncStickClasses();
}
/* A phone does not always say that a thumb has lifted (a swipe from the edge, a notice, another app). The stick would stay held,
   and every new touch on that side be ignored, until the game was restarted. So let go of whatever can no longer be down. */
function dropStale(type) {
  for (const z of ['move', 'aim']) if (ptr[z] && (!type || ptr[z].type === type)) drop(z);
}
function watchLostTouches() {
  // a primary touch is the only one down, so any other we still hold has ended unheard
  addEventListener('pointerdown', e => e.isPrimary && dropStale(e.pointerType), true);
  // the screen has no finger left on it, yet a stick is still held: give the usual handlers their turn first
  for (const type of ['touchend', 'touchcancel'])
    addEventListener(type, e => e.touches.length || setTimeout(() => dropStale('touch')), true);
  addEventListener('blur', () => dropStale());
  addEventListener('pagehide', () => dropStale());
  document.addEventListener('visibilitychange', () => document.hidden && dropStale());
}

function endPointer(e) {
  for (const z of ['move', 'aim']) {
    const a = ptr[z];
    if (!a || a.id !== e.pointerId) continue;
    const thr = span() * 0.05;
    // a quick tap on the left while the right thumb holds a throw switches it between lob and bullet
    if (z === 'move' && e.type === 'pointerup' && ptr.aim && a.max < thr && performance.now() - a.t0 < 320)
      toggleBullet();
    if (z === 'aim' && e.type === 'pointerup') {
      Object.assign(a, at(e));
      if (G.mode === 'live' && userDef() && a.live && a.max < thr && performance.now() - a.t0 < 320) defJump(); // a quick tap, like a button
      if (!flick(a)) releaseAim();
    }
    ptr[z] = null;
    (z === 'move' ? moveEl : aimEl).style.display = 'none';
    lean(z, 0, 0);
  }
  syncStickClasses();
}

/* After a play: on to the next one, or, before the field has held long enough, just the end of any celebration. */
export function skipDead() {
  if (G.deadT > DEAD_SKIP) nextPlay();
  else if (G.deadT > MOMENT_TAP) clearMoments();
}

export function initInput() {
  initKeyboard();
  watchLostTouches();
  screenEl.addEventListener('pointerdown', e => {
    if (G.sim || e.target.closest('[data-ui]')) return;
    unlockAudio();
    if (G.mode === 'title') return; // the title buttons start the game
    if (G.mode === 'dead' && !G.roam) {
      skipDead();
      return;
    }
    if (G.mode === 'huddle') {
      G.look = manAt(e); // the buttons are their own: a tap on the field looks a man over
      return;
    }
    if (['call', 'dcall', 'pat', 'half', 'final'].includes(G.mode)) return;
    if (G.mode === 'kick') {
      kickTap();
      return;
    }
    const wasLive = G.mode === 'live';
    if (wasLive && G.simPlay) return; // you are only watching
    if (G.mode === 'pre' && !preSnap(e)) return;
    const z = G.roam ? 'move' : zoneFor(e); // running on after a score, either thumb (or the mouse) steers
    if (ptr[z]) return;
    const p = at(e);
    ptr[z] = {
      id: e.pointerId,
      type: e.pointerType,
      ox: p.x,
      oy: p.y,
      x: p.x,
      y: p.y,
      t0: performance.now(),
      max: 0,
      live: wasLive // a tap only counts as a jump if the play was already running
    };
    placeStick(z === 'move' ? moveEl : aimEl, e);
    syncStickClasses();
    try {
      screenEl.setPointerCapture(e.pointerId);
    } catch (_) {}
  });
  screenEl.addEventListener('pointermove', e => {
    for (const z of ['move', 'aim']) {
      const a = ptr[z];
      if (!a || a.id !== e.pointerId) continue;
      Object.assign(a, at(e));
      a.max = Math.max(a.max || 0, Math.hypot(a.x - a.ox, a.y - a.oy));
      const lim = span() * (z === 'move' ? 0.07 : 0.11);
      const dx = a.x - a.ox,
        dy = a.y - a.oy,
        l = Math.hypot(dx, dy) || 1,
        m = Math.min(l, lim);
      (z === 'move' ? moveEl : aimEl).firstElementChild.style.transform =
        'translate(' + (dx / l) * m + 'px,' + (dy / l) * m + 'px)';
      lean(z, (dx / l) * (m / lim), (dy / l) * (m / lim));
    }
  });
  screenEl.addEventListener('pointerup', endPointer);
  screenEl.addEventListener('pointercancel', endPointer);
  screenEl.addEventListener('lostpointercapture', e => {
    if (e.target !== screenEl) return; // a touch first belongs to what it lands on, which loses it to the screen
    // after a normal lift the stick is already gone
    for (const z of ['move', 'aim']) if (ptr[z]?.id === e.pointerId) drop(z);
  });
  screenEl.addEventListener('contextmenu', e => e.preventDefault());
}
