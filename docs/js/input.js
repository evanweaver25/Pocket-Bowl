/* Keyboard, mouse and touch input: the move stick, the throw stick and key shortcuts. */
import { $, DEAD_SKIP, H, aimEl, moveEl, screenEl } from './constants.js';
import { sfx, unlockAudio } from './sound.js';
import { closeMenu, menuOpen, openMenu } from './menu.js';
import { goForTwo, kickTry, nextPlay, resumeGame, snap, toMenu } from './game.js';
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
import { callTimeout, chooseNth, closeCall, openCall, showTitle, stepTab } from './ui.js';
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
function pickDefender(e) {
  const p = onField(at(e)),
    x = G.camX + p.x / G.zoom,
    y = G.cam + (G.flip ? H - p.y : p.y) / G.zoom;
  let best = null,
    bd = 30; // a generous reach: a near miss still picks the closest man
  for (const d of world.defs) {
    const dd = Math.hypot(d.x - x, d.y - y);
    if (dd < bd) {
      bd = dd;
      best = d;
    }
  }
  if (best) {
    world.ctrl = best;
    sfx.step();
  }
  return !!best;
}

/* A touch before the snap. Touching either black strip beside the field snaps, and the same touch carries on as that stick; a mouse click or a tap before a kick snaps from anywhere.
   On defense any other tap near a defender picks him. Returns false when the touch should do nothing more. */
function preSnap(e) {
  const mouse = e.pointerType === 'mouse',
    side = !mouse && !isKick(G.play) && !!strip(at(e));
  if (!side && userDef() && pickDefender(e)) return false;
  if (!side && !mouse && !isKick(G.play)) return false; // a tap on open grass does not snap
  if (performance.now() - G.preAt < 350) return false; // the second tap of a double tap (to clear the last play) does not snap the next one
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

function syncStickClasses() {
  screenEl.classList.toggle('mv', !!ptr.move);
  screenEl.classList.toggle('am', !!ptr.aim);
}

function endPointer(e) {
  for (const z of ['move', 'aim']) {
    const a = ptr[z];
    if (!a || a.id !== e.pointerId) continue;
    if (z === 'aim' && e.type === 'pointerup') {
      Object.assign(a, at(e));
      const thr = span() * 0.05;
      if (G.mode === 'live' && userDef() && a.live && a.max < thr && performance.now() - a.t0 < 320) defJump(); // a quick tap, like a button
      releaseAim();
    }
    ptr[z] = null;
    (z === 'move' ? moveEl : aimEl).style.display = 'none';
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
    const k = e.code.match(/^(?:Digit|Numpad)([1-8])$/);
    if (e.code === 'Escape') teamsBack();
    else if (k) pickTeam(IDS[k[1] - 1]);
    return;
  }
  const tests = $('title').dataset.view === 'tests',
    n = /^(?:Digit|Numpad)([1-5])$/.exec(e.code);
  let mode = null;
  if (tests) {
    if (e.code === 'Escape') showTitle('home');
    if (n) mode = TEST_MODES[n[1] - 1];
  } else {
    if (e.code === 'KeyT') showTitle('tests');
    if (e.code === 'KeyR') openRoster();
    const go = (e.code === 'Enter' || e.code === 'Space') && e.target === document.body;
    if (G.resume && (go || e.code === 'Escape')) {
      e.preventDefault();
      resumeGame();
      return;
    }
    if (go || (n && n[1] === '1')) mode = 'both';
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
      if (e.code === 'Escape') rosterBack(); // otherwise the keys belong to the sliders and buttons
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
    if (e.code === 'KeyM' && ['pre', 'huddle'].includes(G.mode)) {
      openMenu();
      return;
    }
    if (e.code === 'KeyM' && ['call', 'dcall'].includes(G.mode)) {
      toMenu();
      return;
    }
    if (G.mode === 'title') {
      titleKey(e);
      return;
    }
    if (G.mode === 'half' || G.mode === 'final') {
      if (!e.repeat && ['Enter', 'Space', 'Escape'].includes(e.code)) {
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
      else if (['Digit1', 'Numpad1', 'Enter', 'Space'].includes(e.code)) coachPlay();
      else if (['Digit2', 'Numpad2', 'KeyC'].includes(e.code)) pickPlay();
      else if (['Digit3', 'Numpad3'].includes(e.code)) {
        samePlay();
        simDefense(); // each only answers where its button shows
      }
      return;
    }
    if (G.mode === 'dcall') {
      if (e.code === 'KeyT') callTimeout();
      else if (e.code === 'Enter' || e.code === 'Space' || e.code === 'Escape') {
        e.preventDefault();
        breakDefense();
      }
      return;
    }
    if (G.mode === 'pat') {
      e.preventDefault();
      if (e.code === 'Digit1' || e.code === 'Numpad1' || e.code === 'Enter' || e.code === 'Space') kickTry();
      else if (e.code === 'Digit2' || e.code === 'Numpad2') goForTwo();
      return;
    }
    if (G.mode === 'call') {
      if (e.code === 'KeyT') callTimeout();
      const k = /^(?:Digit|Numpad)([1-4])$/.exec(e.code);
      if (k) chooseNth(+k[1] - 1);
      else if (e.code === 'ArrowLeft' || e.code === 'KeyA') stepTab(-1);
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
    if (e.code === 'Space' || e.code === 'Enter') {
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
    const m = /^(?:Digit|Numpad)([1-5])$/.exec(e.code);
    if (m && userOff()) autoThrow(world.recv[+m[1] - 1], e.shiftKey);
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
    }
  });
  screenEl.addEventListener('pointerup', endPointer);
  screenEl.addEventListener('pointercancel', endPointer);
  screenEl.addEventListener('contextmenu', e => e.preventDefault());
}
