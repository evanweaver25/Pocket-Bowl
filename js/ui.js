/* Screens and overlays: the HUD, the play-call menu, the try after a touchdown and the menu buttons. */
import { drawPlayArt } from './art.js';
import { $, OWN_GOAL, PPY, TOP_GOAL, screenEl } from './constants.js';
import { closeMenu } from './menu.js';
import { choose, goForTwo, kickTry, resumeGame, toMenu } from './game.js';
import { openDefCall } from './defcall-ui.js';
import { openHuddle } from './huddle.js';
import { canTimeout, useTimeout } from './rules.js';
import { chooseTeams } from './teams-ui.js';
import { K } from './kicking.js';
import { FORMATIONS, PLAYS, formationOf, isKick, lineUp, playable, tooLong } from './playbook.js';
import { ROSTER, personnel } from './roster.js';
import { unlockAudio } from './sound.js';
import { G, userDef } from './state.js';
import { STAB, setStatTab, toggleStats } from './stats.js';
import { toggleGuide } from './guide.js';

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
  closeMenu();
  if (m !== 'dead') G.roam = null;
  $('prompt').classList.toggle('show', m === 'pre');
  if (m === 'pre' || m === 'pat' || m === 'huddle') G.preAt = performance.now();
  if (m === 'pre') G.tookTimeout = false;
  if (m === 'pre')
    $('prompt').classList.toggle('nohint', !!G.seenHint[isKick(G.play) ? 'kick' : userDef() ? 'def' : 'off']);
}

export const TABS = ['RUN', 'SHORT', 'MEDIUM', 'DEEP', 'P-ACT', 'QB', 'KICK'];

const hasPlays = (t, f) => PLAYS.some(p => p.tag === TABS[t] && playable(p, f) && !(G.two && isKick(p))); // no kicking on a try for two

function showTab(t) {
  const f = formationOf(G.formPick);
  if (!hasPlays(t, f)) t = TABS.indexOf('SHORT'); // the run tab without a back
  G.tab = t;
  let n = 0;
  document.querySelectorAll('.card').forEach(c => {
    const on = c.dataset.tag === TABS[t] && playable(PLAYS[+c.dataset.i], f);
    c.hidden = !on;
    if (on) c.querySelector('.n b').textContent = String(++n);
    c.classList.toggle('sel', +c.dataset.i === G.playIdx);
    c.disabled = tooLong(PLAYS[+c.dataset.i]);
  });
  document.querySelectorAll('.ptab').forEach((b, i) => {
    b.classList.toggle('on', i === t);
    b.disabled = !hasPlays(i, f);
  });
}

/* Left and right arrows: the next tab that has plays in it. */
export function stepTab(dir) {
  const f = formationOf(G.formPick);
  let t = G.tab;
  do t = (t + dir + TABS.length) % TABS.length;
  while (!hasPlays(t, f));
  showTab(t);
}

/* Show the play menu for a formation: the diagrams are redrawn with its players lined up. */
function showForm(id) {
  G.formPick = id;
  const f = formationOf(id);
  document.querySelectorAll('.fbtn').forEach(b => b.classList.toggle('on', b.dataset.form === f.id));
  document.querySelectorAll('.card').forEach(c => {
    const pl = lineUp(PLAYS[+c.dataset.i], f);
    drawPlayArt(
      c.querySelector('canvas'),
      pl,
      personnel('home', f.pos).map(p => p.no)
    );
    let desc = pl.desc; // no back or no tight end: the descriptions name whoever is in that spot instead
    if (f.pos[1] !== 'RB') desc = desc.replace(/\bRB\b/g, 'slot man');
    if (f.pos[2] !== 'TE') desc = desc.replace(/\bTE\b/g, 'tight slot');
    c.querySelector('.d').textContent = desc;
  });
  showTab(G.tab);
}

export function chooseNth(n) {
  const c = [...document.querySelectorAll('.card')].filter(c => !c.hidden)[n];
  if (c) choose(+c.dataset.i);
}

let from = 'huddle'; // where BACK leads: the huddle, or the line of scrimmage after CHANGE PLAY
export function openCall(back) {
  if (back || G.mode === 'huddle' || G.mode === 'pre') from = back || G.mode;
  setMode('call');
  syncTimeouts();
  G.tab = Math.max(0, TABS.indexOf(PLAYS[G.playIdx].tag));
  showForm(G.form);
}

export function closeCall() {
  if (from === 'pre') setMode('pre');
  else openHuddle();
}

export function buildCards() {
  const host = $('cards');
  PLAYS.forEach((pl, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'card';
    b.dataset.tag = pl.tag;
    b.dataset.i = i;
    const cvs = document.createElement('canvas');
    cvs.width = 108;
    cvs.height = 120;
    const n = document.createElement('span');
    n.className = 'n';
    const bb = document.createElement('b');
    bb.textContent = '';
    n.append(bb, pl.name);
    const t = document.createElement('span');
    t.className = 't';
    t.textContent = pl.tag;
    const d = document.createElement('span');
    d.className = 'd';
    d.textContent = pl.desc;
    b.append(cvs, n, t, d);
    b.addEventListener('click', () => {
      unlockAudio();
      choose(i);
    });
    host.appendChild(b);
    drawPlayArt(
      cvs,
      pl,
      personnel('home', formationOf(G.form).pos).map(p => p.no)
    );
  });
  FORMATIONS.forEach(f => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'fbtn';
    b.dataset.form = f.id;
    b.append(f.label[0], document.createElement('br'), f.label[1]);
    b.addEventListener('click', () => showForm(f.id));
    $('forms').appendChild(b);
  });
  TABS.forEach((name, t) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'ptab';
    b.textContent = name;
    b.addEventListener('click', () => showTab(t));
    $('ptabs').appendChild(b);
  });
  $('back').addEventListener('click', closeCall);
  $('testBtn').addEventListener('click', () => showTitle('tests'));
  for (const id of ['callMenu', 'dmenu']) $(id).addEventListener('click', toMenu);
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
  STAB.forEach((t, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'stab';
    b.textContent = t.name;
    b.addEventListener('click', () => {
      setStatTab(i);
    });
    $('stabs').appendChild(b);
  });
  $('chg').addEventListener('pointerdown', e => {
    e.stopPropagation();
    e.preventDefault();
    if (userDef()) openDefCall();
    else openCall();
  });
  for (const b of document.querySelectorAll('.tobtn')) b.addEventListener('click', callTimeout);
  // the second tap of a double tap (to clear the touchdown) does not choose the try
  const settled = () => performance.now() - G.preAt > 350;
  $('patKick').addEventListener('click', () => settled() && kickTry());
  $('patTwo').addEventListener('click', () => settled() && goForTwo());
}

/* The timeout bar in the huddle and on both play-call screens: there while the clock is running between plays. */
export function syncTimeouts() {
  const left = G.to ? G.to.home : 0,
    running = G.clockOn && G.runoff > 0;
  for (const bar of document.querySelectorAll('.tobar')) {
    bar.hidden = !running && !G.tookTimeout;
    bar.querySelector('span').textContent = running ? 'CLOCK IS RUNNING' : 'TIMEOUT. CLOCK STOPPED';
    const b = bar.querySelector('button');
    b.disabled = !canTimeout('home');
    b.textContent = 'TIMEOUT (' + left + ')';
  }
}

export function callTimeout() {
  if (!['huddle', 'call', 'dcall'].includes(G.mode) || !useTimeout('home')) return;
  G.tookTimeout = true;
  syncTimeouts();
  updateHud();
}

export function say(text) {
  if (G.sim) return;
  G.toast = { t: 1.6 };
  $('toastText').textContent = text;
  $('toast').hidden = false;
}

export const ORD = ['', '1ST', '2ND', '3RD', '4TH'];

export function updateHud() {
  if (G.sim) return;
  $('hn').textContent = ROSTER.home.name;
  $('an').textContent = ROSTER.away.name;
  $('hud').style.setProperty('--home', ROSTER.home.kit.main);
  $('hud').style.setProperty('--away', ROSTER.away.kit.main);
  $('sh').textContent = String(G.home).padStart(2, '0');
  $('sa').textContent = String(G.away).padStart(2, '0');
  const dist = G.fdY <= TOP_GOAL ? 'GOAL' : Math.max(1, Math.round((G.losY - G.fdY) / PPY));
  const trying = G.mode === 'pat' || G.two || (K.active && K.kind === 'xp' && K.phase !== 'result');
  const dn = !trying
    ? ORD[Math.min(G.down, 4)] + ' & ' + dist
    : G.two
      ? '2-PT TRY'
      : G.mode === 'pat'
        ? 'THE TRY'
        : 'EXTRA POINT';
  const yd = Math.round((OWN_GOAL - G.losY) / PPY);
  const spot = yd < 50 ? 'OWN ' + yd : yd === 50 ? '50' : 'OPP ' + (100 - yd);
  if (G.clockOn) {
    const s = Math.ceil(G.clock);
    $('dd').textContent = 'Q' + G.q + '  ' + Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
    $('bo').textContent = trying ? dn : dn + '\n' + spot;
  } else {
    $('dd').textContent = (G.ot ? 'OT  ' : '') + dn;
    $('bo').textContent = trying ? '' : 'BALL ON\n' + spot;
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
