/* The keyboard: every key does what the screen in front of you calls for. */
import { $, screenEl } from './constants.js';
import { unlockAudio } from './sound.js';
import { closeLab, labOpen } from './lab.js';
import { closeMenu, menuOpen, openMenu } from './menu.js';
import { goForTwo, kickTry, resumeGame, snap } from './game.js';
import { breakDefense, openDefCall } from './defcall-ui.js';
import { coachPlay, pickPlay, samePlay, simPlay } from './huddle.js';
import { simDefense } from './simdrive.js';
import { IDS, chooseTeams, pickTeam, teamsBack } from './teams-ui.js';
import { seasonBack } from './season-ui.js';
import { toggleGuide } from './guide.js';
import { toggleStats } from './stats.js';
import { kickTap } from './kicking.js';
import { closeReport } from './report.js';
import { doDive, doSidestep, doStiffArm, movesMode } from './moves.js';
import { autoThrow, toggleBullet } from './passing.js';
import { openRoster, rosterBack } from './roster-ui.js';
import { G, keys, userDef, userOff, world } from './state.js';
import { defAction, defJump, switchDef } from './userdef.js';
import { callPicked, callTimeout, closeCall, openCall, pickNth, showTitle, stepTab } from './ui.js';
import { skipDead } from './input.js';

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

/* Keys while you pick a play. */
function huddleKey(e) {
  e.preventDefault();
  if (e.code === 'KeyT') callTimeout();
  else if (digit(e) === 1 || isGo(e)) coachPlay();
  else if (digit(e) === 2 || e.code === 'KeyC') pickPlay();
  else if (digit(e) === 3) {
    samePlay();
    simPlay(); // each only answers where its button shows
  } else if (digit(e) === 4) simDefense();
}
function defCallKey(e) {
  if (e.code === 'KeyT') callTimeout();
  else if (isGo(e) || e.code === 'Escape') {
    e.preventDefault();
    breakDefense();
  }
}
function tryKey(e) {
  e.preventDefault();
  if (digit(e) === 1 || isGo(e)) kickTry();
  else if (digit(e) === 2) goForTwo();
}
function callKey(e) {
  if (e.code === 'KeyT') callTimeout();
  if (digit(e)) pickNth(digit(e) - 1);
  else if (isGo(e)) {
    e.preventDefault();
    callPicked();
  } else if (e.code === 'ArrowLeft' || e.code === 'KeyA') stepTab(-1);
  else if (e.code === 'ArrowRight' || e.code === 'KeyD') stepTab(1);
  else if (e.code === 'Escape') closeCall();
}
const PICKING = { huddle: huddleKey, dcall: defCallKey, pat: tryKey, call: callKey };

/* Keys on the field: at the line, during the play and after it. */
function fieldKey(e) {
  const pre = G.mode === 'pre',
    live = G.mode === 'live';
  if (pre && userDef() && (e.code === 'KeyQ' || e.code === 'KeyE')) switchDef(e.code === 'KeyE' ? 1 : -1);
  else if (pre && (e.code === 'KeyC' || e.code === 'Escape')) {
    // same rule as the CHANGE button: not on extra points or kickoffs
    if ($('chg').disabled) return;
    if (userDef()) openDefCall();
    else openCall();
  } else if (isGo(e)) {
    e.preventDefault();
    if (pre) snap();
    else if (G.mode === 'kick') kickTap();
    else if (G.mode === 'dead') skipDead();
  } else if (live && userDef()) {
    if (e.code === 'KeyF') defAction();
    else if (e.code === 'KeyG') defJump();
  } else {
    if (live && movesMode()) {
      if (e.code === 'KeyQ') doSidestep(-1);
      else if (e.code === 'KeyE') doSidestep(1);
      else if (e.code === 'KeyF') doDive();
      else if (e.code === 'KeyG') doStiffArm();
    }
    if (e.code === 'KeyB') toggleBullet(); // for a throw held with the mouse
    if (digit(e) && userOff()) autoThrow(world.recv[digit(e) - 1], e.shiftKey);
  }
}

/* Whatever lies over the field has the keys to itself. True when something does. */
function coveredKey(e) {
  const over = name => screenEl.classList.contains(name),
    escape = e.code === 'Escape';
  if (over('roster')) {
    if (escape) rosterBack(); // otherwise the keys belong to the list and buttons
  } else if (over('guide') || over('stats')) {
    if (escape) {
      toggleGuide(false);
      toggleStats(false);
    }
  } else if (labOpen()) {
    if (escape) closeLab(); // otherwise the keys belong to its switches
  } else if (menuOpen()) {
    if (escape || e.code === 'KeyM') closeMenu(); // otherwise the keys belong to its buttons and slider
  } else if (e.code === 'KeyM' && ['pre', 'huddle', 'call', 'dcall'].includes(G.mode)) openMenu();
  else if (G.mode === 'title') titleKey(e);
  else if (G.mode === 'half' || G.mode === 'final') {
    if (!e.repeat && (isGo(e) || escape)) {
      e.preventDefault();
      closeReport();
    }
  } else return false;
  return true;
}

function keyDown(e) {
  if (e.metaKey || e.ctrlKey || e.altKey || G.sim || coveredKey(e)) return;
  if (KEYMAP[e.code]) {
    keys[KEYMAP[e.code]] = true;
    e.preventDefault();
  }
  if (e.repeat || e.code === 'Tab') return;
  unlockAudio();
  (PICKING[G.mode] || fieldKey)(e);
}

export function initKeyboard() {
  addEventListener('keydown', keyDown);
  addEventListener('keyup', e => {
    if (KEYMAP[e.code]) keys[KEYMAP[e.code]] = false;
  });
  addEventListener('blur', () => {
    for (const k in keys) keys[k] = false;
  });
}
