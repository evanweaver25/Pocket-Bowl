/* Keyboard, mouse and touch input: the move stick, the throw stick and key shortcuts. */
import { canHot, closeHot, openHot, picking } from './hot.js';
import { pump } from './pump.js';
import { $, DEAD_SKIP, H, aimEl, moveEl, nearest, screenEl } from './constants.js';
import { sfx, unlockAudio } from './sound.js';
import { closeMenu, menuOpen, openMenu } from './menu.js';
import { goForTwo, kickTry, nextPlay, resumeGame, snap } from './game.js';
import { breakDefense, openDefCall } from './defcall-ui.js';
import { coachPlay, pickPlay, samePlay } from './huddle.js';
import { simDefense } from './simdrive.js';
import { IDS, chooseTeams, pickTeam, teamsBack } from './teams-ui.js';
import { seasonBack } from './season-ui.js';
import { toggleGuide } from './guide.js';
import { toggleStats } from './stats.js';
import { kickTap } from './kicking.js';
import { MOMENT_TAP, clearMoments } from './moments.js';
import { closeReport } from './report.js';
import { isKick } from './playbook.js';
import { doDive, doSidestep, doStiffArm, movesMode } from './moves.js';
import { autoThrow, releaseAim } from './passing.js';
import { openRoster, rosterBack } from './roster-ui.js';
import { G, keys, ptr, userDef, userOff, world } from './state.js';
import { defAction, defJump, switchDef } from './userdef.js';
import { callPicked, callTimeout, closeCall, openCall, pickNth, settled, showTitle, stepTab } from './ui.js';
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

/* The number on a digit key, on either part of the keyboard; 0 for any other key. */
const digit = e => +(/^(?:Digit|Numpad)(\d)$/.exec(e.code) || [])[1] || 0;
const isGo = e => e.code === 'Enter' || e.code === 'Space';

const KEYMAP = {
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  ArrowUp: 'up',
  KeyW: 'up',
  ArrowDown: 'down',
  KeyS: 'down'
};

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

/* On your pass, a tap on a receiver offers him a hot route, and a tap elsewhere puts the offer away. */
function hotTap(e, mouse) {
  if (!userOff() || G.play.kind !== 'pass') return false;
  const p = fieldSpot(e),
    r = nearest(world.recv.filter(canHot), p.x, p.y, HOT_REACH);
  if (r) {
    openHot(r, at(e));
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
  const mouse = e.pointerType === 'mouse',
    side = !mouse && !isKick(G.play) && !!strip(at(e));
  if (!side && hotTap(e, mouse)) return false;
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

/* PUMP FAKES: a fast swipe of the throw stick left, right or up is a fake that way; a downward one is still a lob. */
const FLICK = 180, // ms
  FLICK_FAR = 0.08; // of the screen's short side
function flick(a) {
  const dx = a.x - a.ox,
    dy = a.y - a.oy;
  if (!userOff() || performance.now() - a.t0 > FLICK || Math.hypot(dx, dy) <= span() * FLICK_FAR) return false;
  return !(dy > Math.abs(dx)) && pump(Math.abs(dx) > -dy ? Math.sign(dx) : 0);
}

function endPointer(e) {
  for (const z of ['move', 'aim']) {
    const a = ptr[z];
    if (!a || a.id !== e.pointerId) continue;
    if (z === 'aim' && e.type === 'pointerup') {
      Object.assign(a, at(e));
      const thr = span() * 0.05;
      if (G.mode === 'live' && userDef() && a.live && a.max < thr && performance.now() - a.t0 < 320) defJump(); // a quick tap, like a button
      if (!flick(a)) releaseAim();
    }
    ptr[z] = null;
    (z === 'move' ? moveEl : aimEl).style.display = 'none';
    lean(z, 0, 0);
  }
  syncStickClasses();
}

/* Title screen keys: 1 (or Enter or Space when no control is focused) plays, T opens the test scenarios; there 1-5 pick one and Esc goes back.
   Arrows, Tab, Enter and Space otherwise belong to the yard dropdown and the buttons. */
const TEST_MODES = ['off', 'def', 'punt', 'fg', 'kickoff'];
function titleKey(e) {
  if (e.repeat || e.target.tagName === 'SELECT') return;
  if ($('title').dataset.view === 'season') {
    if (e.code === 'Escape') seasonBack();
    return;
  }
  if ($('title').dataset.view === 'teams') {
    if (e.code === 'Escape') teamsBack();
    else pickTeam(IDS[digit(e) - 1]);
    return;
  }
  if ($('title').dataset.view === 'labs') {
    if (e.code === 'Escape') showTitle('home');
    return;
  }
  let mode = null;
  if ($('title').dataset.view === 'tests') {
    if (e.code === 'Escape') showTitle('home');
    mode = TEST_MODES[digit(e) - 1];
  } else {
    if (e.code === 'KeyT') showTitle('tests');
    if (e.code === 'KeyR') openRoster();
    const go = isGo(e) && e.target === document.body;
    if (G.resume && (go || e.code === 'Escape')) {
      e.preventDefault();
      resumeGame();
      return;
    }
    if (go || digit(e) === 1) mode = 'both';
  }
  if (!mode) return;
  e.preventDefault();
  chooseTeams(mode);
}

/* After a play: on to the next one, or, before the field has held long enough, just the end of any celebration. */
function skipDead() {
  if (G.deadT > DEAD_SKIP) nextPlay();
  else if (G.deadT > MOMENT_TAP) clearMoments();
}

export function initInput() {
  addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey || G.sim) return;
    if (screenEl.classList.contains('roster')) {
      if (e.code === 'Escape') rosterBack(); // otherwise the keys belong to the list and buttons
      return;
    }
    if (screenEl.classList.contains('guide') || screenEl.classList.contains('stats')) {
      if (e.code === 'Escape') {
        toggleGuide(false);
        toggleStats(false);
      }
      return;
    }
    if (menuOpen()) {
      if (e.code === 'Escape' || e.code === 'KeyM') closeMenu(); // otherwise the keys belong to its buttons and slider
      return;
    }
    if (e.code === 'KeyM' && ['pre', 'huddle', 'call', 'dcall'].includes(G.mode)) {
      openMenu();
      return;
    }
    if (G.mode === 'title') {
      titleKey(e);
      return;
    }
    if (G.mode === 'half' || G.mode === 'final') {
      if (!e.repeat && (isGo(e) || e.code === 'Escape')) {
        e.preventDefault();
        closeReport();
      }
      return;
    }
    if (KEYMAP[e.code]) {
      keys[KEYMAP[e.code]] = true;
      e.preventDefault();
    }
    if (e.repeat || e.code === 'Tab') return;
    unlockAudio();
    if (G.mode === 'huddle') {
      e.preventDefault();
      if (e.code === 'KeyT') callTimeout();
      else if (digit(e) === 1 || isGo(e)) coachPlay();
      else if (digit(e) === 2 || e.code === 'KeyC') pickPlay();
      else if (digit(e) === 3) {
        samePlay();
        simDefense(); // each only answers where its button shows
      }
      return;
    }
    if (G.mode === 'dcall') {
      if (e.code === 'KeyT') callTimeout();
      else if (isGo(e) || e.code === 'Escape') {
        e.preventDefault();
        breakDefense();
      }
      return;
    }
    if (G.mode === 'pat') {
      e.preventDefault();
      if (digit(e) === 1 || isGo(e)) kickTry();
      else if (digit(e) === 2) goForTwo();
      return;
    }
    if (G.mode === 'call') {
      if (e.code === 'KeyT') callTimeout();
      if (digit(e)) pickNth(digit(e) - 1);
      else if (isGo(e)) {
        e.preventDefault();
        callPicked();
      } else if (e.code === 'ArrowLeft' || e.code === 'KeyA') stepTab(-1);
      else if (e.code === 'ArrowRight' || e.code === 'KeyD') stepTab(1);
      else if (e.code === 'Escape') closeCall();
      return;
    }
    if (G.mode === 'pre' && userDef() && (e.code === 'KeyQ' || e.code === 'KeyE')) {
      switchDef(e.code === 'KeyE' ? 1 : -1);
      return;
    }
    if (G.mode === 'pre' && (e.code === 'KeyC' || e.code === 'Escape')) {
      // same rule as the CHANGE button: not on extra points or kickoffs
      if (!$('chg').hidden) {
        if (userDef()) openDefCall();
        else openCall();
      }
      return;
    }
    if (isGo(e)) {
      e.preventDefault();
      if (G.mode === 'pre') snap();
      else if (G.mode === 'kick') kickTap();
      else if (G.mode === 'dead') skipDead();
      return;
    }
    if (G.mode === 'live' && userDef()) {
      if (e.code === 'KeyF') defAction();
      else if (e.code === 'KeyG') defJump();
      return;
    }
    if (G.mode === 'live' && movesMode()) {
      if (e.code === 'KeyQ') doSidestep(-1);
      else if (e.code === 'KeyE') doSidestep(1);
      else if (e.code === 'KeyF') doDive();
      else if (e.code === 'KeyG') doStiffArm();
    }
    if (digit(e) && userOff()) autoThrow(world.recv[digit(e) - 1], e.shiftKey);
  });
  addEventListener('keyup', e => {
    if (KEYMAP[e.code]) keys[KEYMAP[e.code]] = false;
  });
  addEventListener('blur', () => {
    for (const k in keys) keys[k] = false;
  });

  screenEl.addEventListener('pointerdown', e => {
    if (G.sim || e.target.closest('[data-ui]')) return;
    unlockAudio();
    if (G.mode === 'title') return; // the title buttons start the game
    if (G.mode === 'dead' && !G.roam) {
      skipDead();
      return;
    }
    if (['huddle', 'call', 'dcall', 'pat', 'half', 'final'].includes(G.mode)) return;
    if (G.mode === 'kick') {
      kickTap();
      return;
    }
    const wasLive = G.mode === 'live';
    if (G.mode === 'pre' && !preSnap(e)) return;
    const z = G.roam ? 'move' : zoneFor(e); // running on after a score, either thumb (or the mouse) steers
    if (ptr[z]) return;
    const p = at(e);
    ptr[z] = {
      id: e.pointerId,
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
  screenEl.addEventListener('contextmenu', e => e.preventDefault());
}
