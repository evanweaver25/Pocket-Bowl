/* Entry point: the frame loop, boot and hot reload. */
import { ROSTER, TEAMS, setTeams } from './roster.js';
import { initTeams } from './teams-ui.js';
import { $, DEAD_AUTO, aimEl, el, screenEl } from './constants.js';
import { QUARTER, keepsTime, nextPlay, snap, startTwo } from './game.js';
import { showBanner } from './play-end.js';
import { updateDownBall } from './passing.js';
import { initInput } from './input.js';
import { K, updateKick } from './kicking.js';
import { initLab } from './lab.js';
import { initSkyPick } from './weather.js';
import { movesMode } from './moves.js';
import { asCall } from './calls.js';
import { PLAYS } from './playbook.js';
import { draw } from './render.js';
import { rollPlay, setupPlay } from './setup.js';
import { updateLive, updateRoam } from './sim.js';
import { updateCamera } from './camera.js';
import { ST } from './stats.js';
import { franchiseTeams, initSeason } from './season-ui.js';
import { initReport } from './report.js';
import { initRoster } from './roster-ui.js';
import { initAmbience, tickAmbience } from './ambience.js';
import { initDefCall } from './defcall-ui.js';
import { initHuddle, openHuddle } from './huddle.js';
import { initScout } from './scout.js';
import { initZoom } from './zoom.js';
import { initMenu, menuOpen } from './menu.js';
import { TIMEOUTS, newRules } from './rules.js';
import { coast } from './tackle.js';
import { tickPops } from './popups.js';
import { initSpeed, pace } from './speed.js';
import { G, ball, userDef, userOff, world } from './state.js';
import { buildCalls, setMode, updateHud } from './ui.js';
import { archetype } from './archetypes.js';
import { DEFENSE, statLines } from './panel.js';

let lastMM = '', // what the HUD last showed, so it is only redrawn when that changes
  lastPanel = '',
  lastClock = -1,
  atSnap = null; // everybody's stats when the ball was snapped: the panel holds them until the play is over

// types too long for one line of the player panel
const SHORT_TYPES = {
  'FIELD GENERAL': 'FIELD GEN',
  'CENTER FIELD': 'CTR FIELD',
  'RUN STUFFER': 'RUN STUFF',
  'RUN STOPPER': 'RUN STOP',
  'DEEP THREAT': 'DEEP THRT'
};
const BLOCKERS = ['LT', 'LG', 'C', 'RG', 'RT'];
const onTheField = p => world.offAll.includes(p) || world.oline.includes(p) || world.defs.includes(p);
const LOOK = 1100; // ms you see them lined up before a play you only watch

function update(dt) {
  tickAmbience(dt);
  // the man tapped is let go at the snap, or when others line up
  if (G.look && !(['pre', 'huddle'].includes(G.mode) && onTheField(G.look))) G.look = null;
  const ud = userDef() && !G.simPlay,
    who = G.look || (ud ? world.ctrl : ball.carrier || world.ctrl);
  if (G.mode !== 'live') atSnap = null;
  else atSnap ||= structuredClone(ST);
  const lines = who ? statLines(who, (atSnap || ST)[who.id]) : [],
    panel = who ? who.id + lines.join() : '';
  if (who && panel !== lastPanel) {
    lastPanel = panel;
    const stats = DEFENSE.includes(who.pos)
      ? ['spd', 'tkl', 'cov', who.pos === 'DL' ? 'prs' : 'bsk']
      : BLOCKERS.includes(who.pos)
        ? ['spd', 'str', 'blk', 'awr']
        : ['spd', 'str', who.pos === 'QB' ? 'acc' : 'cth', 'juk'];
    const type = archetype(who);
    $('who').replaceChildren(
      el('b', who.name.length > 9 ? 'long' : '', who.name),
      el('br'),
      ...(type ? [el('em', '', SHORT_TYPES[type.name] || type.name), el('br')] : []),
      stats.map(k => k.toUpperCase() + ' ' + who[k]).join('\n'),
      ...(lines.length ? [el('span', 'rule')] : []),
      ...lines.flatMap(([label, numbers]) => [
        el('span', 'key', label),
        el('span', numbers.length > 9 ? 'num long' : 'num', numbers)
      ])
    );
  }
  const mm = ud || movesMode(),
    lab = ud ? (G.mode === 'pre' ? 'DASH' : 'DASH\nTAP:JUMP') : mm || G.play.kind === 'run' ? 'MOVES' : 'THROW';
  if (lab !== lastMM) {
    lastMM = lab;
    $('ringR').textContent = lab;
    aimEl.classList.toggle('mvs', mm);
  }
  if (G.auto && G.mode === 'pre') snap();
  if (G.simPlay && G.mode === 'pre') {
    if (menuOpen() || hidden()) G.openedAt = performance.now();
    else if (performance.now() - G.openedAt > LOOK) snap();
  }
  const sc = G.look
    ? G.look.sta
      ? G.look
      : null
    : userOff()
      ? ball.carrier && ball.carrier.sta
        ? ball.carrier
        : null
      : userDef() && G.mode === 'live' && world.ctrl
        ? world.ctrl
        : null; // stamina bar for the player's ball carrier, or the man looked at
  $('sta').classList.toggle('on', !!sc);
  if (sc) {
    const f = Math.max(0, sc.stam) / sc.sta;
    $('stab').style.width = f * 100 + '%';
    $('stab').style.background = f > 0.5 ? '#7dff7d' : f > 0.25 ? '#ffd23f' : '#ff5a3d';
    $('stat').textContent = 'STA ' + Math.max(0, Math.round(sc.stam)) + '/' + sc.sta;
  }
  if (G.clockOn) {
    // redraw the HUD when the displayed second changes
    const cs = Math.ceil(G.clock) * 10 + G.q;
    if (cs !== lastClock) {
      lastClock = cs;
      updateHud();
    }
  }
  if (G.mode === 'live') updateLive(dt);
  else if (G.mode === 'kick') updateKick(dt);
  else if (G.roam) {
    coast(dt);
    updateRoam(dt); // the score is already in: the banner and the rest of the pause wait for him
  } else if (G.mode === 'dead') {
    G.deadT += dt;
    coast(dt);
    if (G.fx) G.fx.t += dt;
    if (G.downBall) updateDownBall(dt);
    if (G.bannerIn && G.deadT >= G.bannerIn.at) {
      showBanner(...G.bannerIn.args);
      G.bannerIn = null;
    }
    if (G.deadT > DEAD_AUTO) nextPlay();
  }
  tickPops(dt);
  updateCamera(dt);
  if (G.toast) {
    G.toast.t -= dt;
    if (G.toast.t <= 0) {
      G.toast = null;
      $('toast').hidden = true;
    }
  }
}

let last = 0;

/* A page that covers the whole screen is up, so there is no field to see. */
const COVERS = ['season', 'teams'], // views of the title screen that have a solid background; the others let the field through
  hidden = () =>
    ['roster', 'guide', 'stats'].some(c => screenEl.classList.contains(c)) ||
    G.mode === 'half' ||
    G.mode === 'final' ||
    ($('title').style.display !== 'none' && COVERS.includes($('title').dataset.view));

function loop(ts) {
  requestAnimationFrame(loop); // asked for first: a mistake in one frame must not stop the ones after it
  const dt = Math.min(0.05, (ts - last) / 1000 || 0.016);
  last = ts;
  if (!G.sim) {
    // a season game being simulated has the field to itself
    update(Math.min(0.05, dt * pace()));
    if (!hidden()) draw();
  } else tickAmbience(dt); // only the menu's music
}

function boot(d) {
  initMenu();
  initZoom();
  initSpeed();
  initScout();
  initLab();
  initSkyPick();
  initRoster();
  initTeams();
  initDefCall();
  initHuddle();
  initSeason();
  initReport();
  newRules();
  if (d && d.teams && d.teams.every(id => TEAMS[id])) {
    if (d.fixture) franchiseTeams(...d.teams);
    else setTeams(...d.teams);
  }
  if (d && d.started) {
    G.home = d.home | 0;
    G.away = d.away | 0;
    G.down = d.down || 1;
    G.losY = d.losY;
    G.fdY = d.fdY;
    G.started = true;
    G.off = d.off === 'away' ? 'away' : 'home';
    G.only = d.only || 'both';
    G.playIdx = PLAYS[d.playIdx] ? d.playIdx : 1;
    $('title').style.display = 'none';
    G.q = d.q || 1;
    G.clock = d.clock ?? QUARTER;
    G.clockOn = d.clockOn ?? keepsTime(G.only);
    G.startYd = d.startYd || 20;
    G.drill = $('drill').value = d.drill || '';
    G.form = d.form || '3wr';
    G.mirror = !!d.mirror;
    G.aiForm = d.aiForm || '3wr';
    G.change = d.change || null;
    G.kickoffNext = !!d.kickoffNext;
    G.xpNext = !!d.xp;
    G.twoNext = !!d.twoNext;
    G.sky = d.sky || 'clear';
    G.wind = d.wind || 0;
    G.habits = d.habits || null;
    if (d.stam) [G.stam, G.resting] = [d.stam, d.resting];
    G.trade = d.trade ?? 0;
    G.sold = d.sold || { home: 0, away: 0 };
    G.jumps = d.jumps || { home: {}, away: {} };
    G.ran = d.ran || { home: 0, away: 0 };
    G.spied = d.spied || { home: false, away: false };
    G.opens = d.opens || 'home';
    G.to = d.to || { home: TIMEOUTS, away: TIMEOUTS };
    G.runoff = d.runoff || 0;
    G.ot = d.ot || null;
    if (d.line) G.line = d.line;
    G.defPick = asCall(d.defPick);
    G.testLast = d.testLast ? { ...d.testLast, def: asCall(d.testLast.def) } : null;
    Object.assign(ST, d.stats);
    G.fixture = d.fixture || null;
    // between plays, carry on with whatever was owed
    if (d.mode === 'dead' || d.mode === 'half' || d.xp || d.twoNext) nextPlay();
    else if (d.two) startTwo();
    else if (d.mode === 'huddle') {
      setupPlay();
      openHuddle();
    } else {
      setupPlay();
      setMode('pre');
    }
  } else {
    rollPlay();
    setupPlay();
    setMode('title');
  }
  buildCalls();
  updateHud();
  requestAnimationFrame(loop);
}

document.fonts?.load('14px "Press Start 2P"').catch(() => {});
window.claude?.hot?.snapshot(() => ({
  started: G.started,
  teams: [ROSTER.home.id, ROSTER.away.id],
  home: G.home,
  away: G.away,
  down: G.down,
  losY: G.losY,
  fdY: G.fdY,
  playIdx: G.playIdx,
  off: G.off,
  only: G.only,
  q: G.q,
  clock: G.clock,
  clockOn: G.clockOn,
  startYd: G.startYd,
  drill: G.drill,
  form: G.form,
  mirror: G.mirror,
  aiForm: G.aiForm,
  stats: { ...ST },
  mode: G.mode,
  change: G.change,
  kickoffNext: G.kickoffNext,
  two: G.two,
  twoNext: G.twoNext,
  sky: G.sky,
  wind: G.wind,
  habits: G.habits,
  stam: G.stam,
  resting: G.resting,
  trade: G.trade,
  sold: G.sold,
  jumps: G.jumps,
  ran: G.ran,
  spied: G.spied,
  opens: G.opens,
  to: G.to,
  runoff: G.runoff,
  ot: G.ot,
  line: G.line,
  defPick: G.defPick,
  testLast: G.testLast,
  xp: G.xpNext || (K.active && K.kind === 'xp' && G.mode !== 'dead'),
  fixture: G.fixture
})); // xp: an extra point is still owed
initInput();
initAmbience();
window.claude?.hot?.ready ? window.claude.hot.ready(boot) : boot(window.claude?.hot?.data ?? {});
