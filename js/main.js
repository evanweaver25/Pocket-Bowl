/* Entry point: the frame loop, boot and hot reload. */
import { ROSTER, TEAMS, setTeams } from './roster.js';
import { initTeams } from './teams-ui.js';
import { $, DEAD_AUTO, aimEl } from './constants.js';
import { QUARTER, nextPlay, showBanner, snap, startTwo } from './game.js';
import { updateDownBall } from './passing.js';
import { initInput } from './input.js';
import { K, updateKick } from './kicking.js';
import { movesMode } from './moves.js';
import { asCall } from './calls.js';
import { PLAYS } from './playbook.js';
import { draw } from './render.js';
import { rollPlay, setupPlay } from './setup.js';
import { updateLive, updateRoam } from './sim.js';
import { updateCamera } from './camera.js';
import { ST } from './stats.js';
import { loadEdits } from './edits.js';
import { initSeason } from './season-ui.js';
import { initReport } from './report.js';
import { initRoster, refresh } from './roster-ui.js';
import { initAmbience, tickAmbience } from './ambience.js';
import { initDefCall } from './defcall-ui.js';
import { initHuddle, openHuddle } from './huddle.js';
import { initScout } from './scout.js';
import { initZoom } from './zoom.js';
import { initMenu } from './menu.js';
import { TIMEOUTS, newRules } from './rules.js';
import { tickPops } from './popups.js';
import { initSpeed, pace } from './speed.js';
import { G, ball, userDef, userOff, world } from './state.js';
import { buildCards, setMode, updateHud } from './ui.js';

let lastMM = '',
  lastWho = null;

export function update(dt) {
  tickAmbience(dt);
  const ud = userDef(),
    who = ud ? world.ctrl : ball.carrier || world.ctrl;
  if (who && who !== lastWho) {
    lastWho = who;
    $('who').innerHTML =
      '<b>#' +
      who.no +
      ' ' +
      who.first +
      ' ' +
      who.name +
      '</b><br>' +
      (ud
        ? 'SPD ' +
          who.spd +
          ' TKL ' +
          who.tkl +
          ' COV ' +
          who.cov +
          (who.role === 'DL' ? ' PRS ' + who.prs : ' BSK ' + who.bsk)
        : 'SPD ' +
          who.spd +
          ' STR ' +
          who.str +
          (who.pos === 'QB' ? ' ACC ' + who.acc : ' CTH ' + who.cth) +
          ' JUK ' +
          who.juk);
  }
  const mm = ud || movesMode(),
    lab = ud ? (G.mode === 'pre' ? 'DASH' : 'DASH\nTAP:JUMP') : mm ? 'MOVES' : 'THROW';
  if (lab !== lastMM) {
    lastMM = lab;
    $('ringR').textContent = lab;
    aimEl.classList.toggle('mvs', mm);
  }
  if (G.auto && G.mode === 'pre') snap();
  const sc = userOff()
    ? ball.carrier && ball.carrier.sta
      ? ball.carrier
      : null
    : userDef() && G.mode === 'live' && world.ctrl
      ? world.ctrl
      : null; // stamina bar for the player's ball carrier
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
  else if (G.roam)
    updateRoam(dt); // the score is already in: the banner and the rest of the pause wait for him
  else if (G.mode === 'dead') {
    G.deadT += dt;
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

let last = 0,
  lastClock = -1;

function loop(ts) {
  const dt = Math.min(0.05, (ts - last) / 1000 || 0.016);
  last = ts;
  if (!G.sim) {
    // a season game being simulated has the field to itself
    update(Math.min(0.05, dt * pace()));
    draw();
  }
  requestAnimationFrame(loop);
}

function boot(d) {
  initMenu();
  initZoom();
  initSpeed();
  initScout();
  initRoster();
  initTeams();
  initDefCall();
  initHuddle();
  initSeason();
  initReport();
  newRules();
  if (d && d.teams && d.teams.every(id => TEAMS[id])) setTeams(...d.teams);
  loadEdits(refresh); // saved ratings, before the first players line up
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
    G.clockOn = d.clockOn ?? ['both', 'off', 'def'].includes(G.only);
    G.startYd = d.startYd || 20;
    G.drill = $('drill').value = d.drill || '';
    G.form = d.form || '3wr';
    G.mirror = !!d.mirror;
    G.aiForm = d.aiForm || '3wr';
    G.change = d.change || null;
    G.kickoffNext = !!d.kickoffNext;
    G.xpNext = !!d.xp;
    G.twoNext = !!d.twoNext;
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
  buildCards();
  updateHud();
  requestAnimationFrame(loop);
}

try {
  document.fonts && document.fonts.load('14px "Press Start 2P"');
} catch (_) {}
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
