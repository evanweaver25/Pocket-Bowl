/* Between plays: run what your coach suggests, or open the full menu and pick for yourself. On defense the same, for the
   call. His suggestion is made once a play and shown on the button. The offense test can call both sides: their defense
   then your play, or the last snap over again. */
import { aiCall } from './ai.js';
import { $ } from './constants.js';
import { breakDefense, openDefCall } from './defcall-ui.js';
import { callPlay } from './game.js';
import { ALIGN_NAMES, PLAYS, formationOf, tooLong } from './playbook.js';
import { defenseName } from './setup.js';
import { unlockAudio } from './sound.js';
import { canSim, simDefense } from './simdrive.js';
import { G, userDef } from './state.js';
import { openCall, setMode, syncTimeouts } from './ui.js';

/* Your coach's play, found the way the computer finds its own. */
function advise() {
  const c = aiCall(),
    kick = c.kick ? 'fg' : c.punt ? 'punt' : null;
  return kick ? { idx: PLAYS.findIndex(p => p.kind === kick), form: G.form, kick } : c;
}

export function openHuddle() {
  let text;
  if (userDef()) text = defenseName();
  else {
    G.advice ||= advise();
    const { idx, form, kick } = G.advice;
    text = PLAYS[idx].name + (kick ? '' : '\n' + formationOf(form).label.join(' '));
  }
  const test = G.only === 'off' && !userDef(),
    last = test && G.testLast;
  setMode('huddle');
  $('huddle').classList.toggle('three', test || canSim());
  $('hsim').hidden = !canSim();
  $('hsame').hidden = !test;
  $('hsame').disabled = !last || tooLong(PLAYS[last.idx]);
  $('hsameN').textContent = last ? PLAYS[last.idx].name + '\nVS ' + called(last.def) : 'NOTHING YET';
  $('hcoachT').textContent = userDef() ? "COACH'S CALL" : "COACH'S PLAY";
  $('hcoachN').textContent = text;
  $('hpickT').textContent = userDef() ? 'PICK A CALL' : test ? 'PICK BOTH SIDES' : 'PICK A PLAY';
  syncTimeouts();
}

const called = d =>
  ALIGN_NAMES[d.align] +
  ' ' +
  d.coverage.toUpperCase() +
  (d.blitz.length ? '\nBLITZ ' + d.blitz.join('+') : '') +
  (d.fake.length ? '\nFAKE ' + d.fake.join('+') : '');

/* The second tap of a double tap (to clear the last play) does not choose. */
const settled = () => G.mode === 'huddle' && performance.now() - G.preAt > 350;

export function coachPlay() {
  if (!settled()) return;
  if (userDef()) breakDefense();
  else {
    G.defPick = null; // their coach's defense again
    callPlay(G.advice.idx, G.advice.form);
  }
}

export function pickPlay() {
  if (!settled()) return;
  if (userDef() || G.only === 'off') openDefCall();
  else openCall();
}

/* Offense test: the last snap again, the same play the same way round against the same call. */
export function samePlay() {
  const last = G.testLast;
  if (!settled() || G.only !== 'off' || !last || tooLong(PLAYS[last.idx])) return;
  G.mirror = last.mirror;
  G.defPick = last.def;
  callPlay(last.idx, last.form);
}

export function initHuddle() {
  for (const [id, go] of [
    ['hcoach', coachPlay],
    ['hpick', pickPlay],
    ['hsame', samePlay],
    ['hsim', () => settled() && simDefense()]
  ])
    $(id).addEventListener('click', () => {
      unlockAudio();
      go();
    });
}
