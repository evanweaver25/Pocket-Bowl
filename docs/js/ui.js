/* Screens and overlays: the HUD, the play-call menu, the try after a touchdown and the menu buttons. */
import { drawPlayArt } from './art.js';
import { $, OWN_GOAL, PPY, TOP_GOAL, btn, el, screenEl } from './constants.js';
import { closeMenu } from './menu.js';
import { choose, goForTwo, kickTry, resumeGame } from './game.js';
import { leaveDefCall, openDefCall } from './defcall-ui.js';
import { openHuddle } from './huddle.js';
import { canTimeout, useTimeout } from './rules.js';
import { chooseTeams } from './teams-ui.js';
import { K } from './kicking.js';
import { FORMATIONS, PLAYS, formationOf, isKick, lineUp, playable, tooLong } from './playbook.js';
import { personnel } from './jobs.js';
import { left } from './stamina.js';
import { ROSTER } from './roster.js';
import { unlockAudio } from './sound.js';
import { G, userDef, yardsToGo } from './state.js';
import { STAB, setStatTab, toggleStats } from './stats.js';
import { toggleGuide } from './guide.js';

/* Has this screen been up long enough for a tap to be meant for it? The second tap of a double tap, to clear the last play, is not. */
export const settled = () => performance.now() - G.openedAt > 350;

/* Which part of the title screen is up: 'home' (play and test buttons), 'tests' (the test scenarios) or 'teams' (the team picker). */
export function showTitle(view) {
  $('title').dataset.view = view;
  // with a game set aside, RESUME is the main button and PLAY starts over
  $('title').classList.toggle('paused', !!G.resume);
  $('resumeBtn').hidden = !G.resume;
  $('playBtn').textContent = G.resume ? 'NEW GAME' : 'PLAY';
}

export function setMode(m) {
  G.mode = m;
  screenEl.dataset.mode = m;
  screenEl.classList.toggle('watch', G.simPlay);
  closeMenu();
  if (m !== 'dead') G.roam = null;
  $('prompt').classList.toggle('show', m === 'pre' && !G.simPlay);
  if (['pre', 'pat', 'huddle', 'call', 'dcall'].includes(m)) G.openedAt = performance.now();
  if (m !== 'pre') return;
  G.tookTimeout = false;
  $('prompt').classList.toggle('nohint', !!G.seenHint[isKick(G.play) ? 'kick' : userDef() ? 'def' : 'off']);
}

const TABS = ['RUN', 'SHORT', 'MEDIUM', 'DEEP', 'P-ACT', 'QB', 'KICK'];

const hasPlays = (t, f) => PLAYS.some(p => p.tag === TABS[t] && playable(p, f) && !(G.two && isKick(p))); // no kicking on a try for two

let picked = 0; // the play CALL PLAY would run

/* What the backs in this formation have left. */
function showLegs(five) {
  $('legs').replaceChildren(
    ...five
      .filter(p => p.pos === 'RB')
      .map(p => {
        const f = left('home', p) / p.sta,
          bar = el('i'),
          full = el('b');
        full.style.width = f * 100 + '%';
        full.style.background = f > 0.7 ? '#7dff7d' : f > 0.4 ? '#ffd23f' : '#ff5a3d';
        bar.appendChild(full);
        const one = el('span', '', p.name);
        one.appendChild(bar);
        return one;
      })
  );
}
/* Marks a play in the list and draws it large beside it. */
function pick(i) {
  picked = i;
  const f = formationOf(G.formPick);
  for (const b of $('plays').children) b.classList.toggle('on', +b.dataset.i === i);
  $('goPlay').disabled = tooLong(PLAYS[i]);
  const pl = lineUp(PLAYS[i], f),
    five = personnel('home', f.pos, pl);
  drawPlayArt($('pprev'), pl, five);
  showLegs(five);
}

function showTab(t) {
  const f = formationOf(G.formPick);
  if (!hasPlays(t, f)) t = TABS.indexOf('SHORT'); // the run tab without a back
  G.tab = t;
  const list = [...$('plays').children].filter(b => {
    const pl = PLAYS[+b.dataset.i];
    b.hidden = pl.tag !== TABS[t] || !playable(pl, f);
    b.disabled = tooLong(pl);
    return !b.hidden;
  });
  list.forEach((b, i) => (b.firstChild.textContent = i + 1 + ' '));
  document.querySelectorAll('.ptab').forEach((b, i) => {
    b.classList.toggle('on', i === t);
    b.disabled = !hasPlays(i, f);
  });
  // the play that was picked, where it is in this tab
  const at = list.find(b => +b.dataset.i === picked && !b.disabled) || list.find(b => !b.disabled) || list[0];
  pick(+at.dataset.i);
}

/* Left and right arrows: the next tab that has plays in it. */
export function stepTab(dir) {
  const f = formationOf(G.formPick);
  let t = G.tab;
  do t = (t + dir + TABS.length) % TABS.length;
  while (!hasPlays(t, f));
  showTab(t);
}

/* Show the play menu for a formation. */
function showForm(id) {
  G.formPick = id;
  document.querySelectorAll('.fbtn').forEach(b => b.classList.toggle('on', b.dataset.form === formationOf(id).id));
  showTab(G.tab);
}

export function pickNth(n) {
  const b = [...$('plays').children].filter(b => !b.hidden)[n];
  if (b && !b.disabled) pick(+b.dataset.i);
}
export const callPicked = () => settled() && choose(picked);

let from = 'huddle'; // where BACK leads: the huddle, or the line of scrimmage after CHANGE PLAY
export function openCall(back) {
  if (back || G.mode === 'huddle' || G.mode === 'pre') from = back || G.mode;
  setMode('call');
  picked = G.playIdx;
  syncTimeouts();
  G.tab = Math.max(0, TABS.indexOf(PLAYS[G.playIdx].tag));
  showForm(G.form);
}

export function closeCall() {
  if (from === 'pre') setMode('pre');
  else openHuddle();
}

export function buildCalls() {
  PLAYS.forEach((pl, i) => {
    const b = btn('', undefined, () => pick(i));
    b.dataset.i = i;
    b.append(el('span', 'kbd'), pl.name); // the span is its number in the tab
    $('plays').appendChild(b);
  });
  $('goPlay').addEventListener('click', () => {
    unlockAudio();
    callPicked();
  });
  FORMATIONS.forEach(f => {
    const b = btn('fbtn', undefined, () => showForm(f.id));
    b.dataset.form = f.id;
    b.append(f.label[0], el('br'), f.label[1]);
    $('forms').appendChild(b);
  });
  TABS.forEach((name, t) => $('ptabs').appendChild(btn('ptab', name, () => showTab(t))));
  $('back').addEventListener('click', () => settled() && (G.mode === 'dcall' ? leaveDefCall() : closeCall()));
  $('testBtn').addEventListener('click', () => showTitle('tests'));
  $('resumeBtn').addEventListener('click', resumeGame);
  $('drill').addEventListener('change', e => (G.drill = e.target.value)); // also changes a game you go back to, from its next play
  $('testBack').addEventListener('click', () => showTitle('home'));
  document
    .querySelectorAll('#title button[data-only]')
    .forEach(b => b.addEventListener('click', () => chooseTeams(b.dataset.only)));
  for (const id of ['statsBtn', 'dstats']) $(id).addEventListener('click', () => toggleStats(true));
  for (const id of ['guideBtn', 'guideBtn2', 'dguide']) $(id).addEventListener('click', () => toggleGuide(true));
  $('gclose').addEventListener('click', () => toggleGuide(false));
  $('sclose').addEventListener('click', () => toggleStats(false));
  STAB.forEach((t, i) => $('stabs').appendChild(btn('stab', t.name, () => setStatTab(i))));
  $('chg').addEventListener('click', () => {
    // not on the way down: BACK takes this spot, and the same tap would press it
    if (userDef()) openDefCall();
    else openCall();
  });
  for (const b of document.querySelectorAll('.tobtn')) b.addEventListener('click', callTimeout);
  $('patKick').addEventListener('click', () => settled() && kickTry());
  $('patTwo').addEventListener('click', () => settled() && goForTwo());
}

/* The timeout bar in the huddle, and the button beside both play-call screens: there while the clock is running between plays. */
export function syncTimeouts() {
  const left = G.to ? G.to.home : 0,
    running = G.clockOn && G.runoff > 0;
  $('tobar').hidden = !running && !G.tookTimeout;
  $('tobar').firstElementChild.textContent = running ? 'CLOCK IS RUNNING' : 'TIMEOUT. CLOCK STOPPED';
  $('tobar').lastElementChild.textContent = 'TIMEOUT (' + left + ')';
  for (const b of document.querySelectorAll('.tobtn')) b.disabled = !canTimeout('home');
}

export function callTimeout() {
  if (!['huddle', 'call', 'dcall'].includes(G.mode) || !useTimeout('home')) return;
  G.tookTimeout = true;
  G.advice = null; // your coach thinks again: there is more time now
  if (G.mode === 'huddle') openHuddle();
  syncTimeouts();
  if (G.mode !== 'huddle') say('TIMEOUT. CLOCK STOPPED');
  updateHud();
}

export function say(text) {
  if (G.sim) return;
  G.toast = { t: 1.6 };
  $('toastText').textContent = text;
  $('toast').hidden = false;
}

const ORD = ['', '1ST', '2ND', '3RD', '4TH'];
const downAndDistance = () => ORD[Math.min(G.down, 4)] + ' & ' + (G.fdY <= TOP_GOAL ? 'GOAL' : yardsToGo());

/* Whether a color (#rrggbb) is too light for white letters. */
const isLight = c => {
  const part = i => parseInt(c.slice(i, i + 2), 16);
  return part(1) * 0.299 + part(3) * 0.587 + part(5) * 0.114 > 190;
};
export function updateHud() {
  if (G.sim) return;
  $('hn').textContent = ROSTER.home.name;
  $('an').textContent = ROSTER.away.name;
  for (const side of ['home', 'away']) {
    const { main, dark } = ROSTER[side].kit;
    $('hud').style.setProperty('--' + side, main);
    $('hud').style.setProperty('--' + side + 'Name', isLight(main) ? dark : '#fff');
  }
  $('sh').textContent = String(G.home).padStart(2, '0');
  $('sa').textContent = String(G.away).padStart(2, '0');
  const trying = G.mode === 'pat' || G.two || (K.active && K.kind === 'xp' && K.phase !== 'result');
  const dn = !trying ? downAndDistance() : G.two ? '2-PT TRY' : G.mode === 'pat' ? 'THE TRY' : 'EXTRA POINT';
  const yd = Math.round((OWN_GOAL - G.losY) / PPY);
  const spot = yd < 50 ? 'OWN ' + yd : yd === 50 ? '50' : 'OPP ' + (100 - yd);
  if (G.clockOn) {
    const s = Math.ceil(G.clock);
    const late = (G.q === 2 || G.q === 4) && s > 0 && s <= 30; // the half or the game is about to end
    const time = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
    // late on, the quarter goes in beside the time by CSS, so that only the time flashes
    $('dd').dataset.q = 'Q' + G.q + ' ';
    $('dd').textContent = late ? time : 'Q' + G.q + '  ' + time;
    $('dd').classList.toggle('late', late);
    $('bo').textContent = trying ? dn : dn + '\n' + spot;
  } else {
    $('dd').textContent = (G.ot ? 'OT  ' : '') + dn;
    $('dd').classList.remove('late');
    $('bo').textContent = trying ? '' : spot;
  }
  // timeouts left, as marks under each team (only when there is a clock)
  for (const [side, id] of [
    ['home', 'th'],
    ['away', 'ta']
  ]) {
    $(id).hidden = !G.clockOn;
    [...$(id).children].forEach((m, i) => m.classList.toggle('used', i >= (G.to ? G.to[side] : 0)));
  }
  $('hh').classList.toggle('has', G.off === 'home');
  $('ha').classList.toggle('has', G.off === 'away');
}
