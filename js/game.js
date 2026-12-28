/* The rules of play flow: starting a game, the snap, the clock and quarters, and the next play. How a play ends is in play-end.js. */
import { aiCall, aiFieldGoal } from './ai.js';
import { crowdReact } from './ambience.js';
import { favoriteSet } from './coaches.js';
import { $, OWN_GOAL, PPY, START_Y, TOP_GOAL } from './constants.js';
import { openDefCall } from './defcall-ui.js';
import { openHuddle } from './huddle.js';
import { K, beginKick, startXP } from './kicking.js';
import { fadeJumps, readJumps, resetJumps } from './jump.js';
import { fadeRuns, readRuns, resetSpy } from './spy.js';
import { KEYING, resetHabits, readHabits, sawPlay } from './adapt.js';
import { SKY_WORDS, rollSky } from './weather.js';
import { clearMoments } from './moments.js';
import { showBanner } from './play-end.js';
import { PLAYS, formationOf, isKick, kickIdx, playable, tooLong } from './playbook.js';
import { clearPops } from './popups.js';
import { openReport } from './report.js';
import { ROSTER, coachOf, other, setTeams } from './roster.js';
import { TIMEOUTS, aiWantsTimeout, newRules, otDecided, spendRunoff, startOvertime, useTimeout } from './rules.js';
import { freshen } from './stamina.js';
import { currentCall, rollPlay, setupPlay } from './setup.js';
import { sfx } from './sound.js';
import { G, ball, ptr, userDef, userOff, world } from './state.js';
import { ST, resetStats, stat } from './stats.js';
import { openCall, say, setMode, showTitle, updateHud } from './ui.js';

/* Offense or defense only: every series starts at the yard line picked on the title screen (yards from the offense's own goal line). */
const seriesY = () => OWN_GOAL - G.startYd * PPY;

/* only: 'both' plays offense and defense; 'off' or 'def' skips the other team's possessions; the rest are the kicking tests. */
export function startGame(only = 'both', mine, theirs, fixture = null) {
  if (mine) setTeams(mine, theirs); // without teams (the test scripts), the ones already in are kept
  G.fixture = fixture; // { season, game }: set when this is your season game
  G.ended = null; // the box score, once the game is over
  // everything a finished game leaves behind is reset here
  G.started = true;
  G.only = only;
  resetStats();
  newRules();
  resetHabits();
  freshen();
  rollSky();
  resetJumps();
  resetSpy();
  G.defPick = null;
  G.testLast = null;
  G.playIdx = 1;
  G.form = favoriteSet(coachOf('home')); // your play menu opens on your coach's favorite formation
  G.formPick = G.form;
  G.tackler = null;
  G.fumble = null;
  G.home = 0;
  G.away = 0;
  G.down = 1;
  G.losY = START_Y;
  G.fdY = START_Y - 10 * PPY;
  G.xpNext = false;
  G.change = null;
  G.kickoffNext = false;
  K.active = false;
  ball.loose = null;
  G.q = 1;
  G.clock = QUARTER;
  G.clockOn = keepsTime(only);
  $('final').textContent = '';
  G.resume = null;
  G.startYd = +($('startYd') || {}).value || 25;
  G.drill = ($('drill') || {}).value || '';
  if (only === 'off' || only === 'def') {
    G.losY = seriesY();
    G.fdY = Math.max(G.losY - 10 * PPY, TOP_GOAL);
  }
  G.opens = Math.random() < 0.5 ? 'home' : 'away'; // the coin toss: who gets the opening kickoff; the other side gets the one after halftime
  G.off = only === 'both' ? other(G.opens) : only === 'def' ? 'away' : 'home';
  if (only === 'both' || only === 'kickoff') {
    G.losY = KICK_Y;
    G.kickoffNext = true;
  }
  if (!G.sim) $('title').style.display = 'none';
  nextPlay();
  const sky = SKY_WORDS[G.sky];
  if (only === 'both') showBanner('COIN TOSS', ROSTER[G.opens].name + ' RECEIVE', sky ? sky[0] : '', '', 2600);
  else if (sky) showBanner(...sky, '', '', 2600);
}

/* Break the huddle with this play, in this formation. */
export function callPlay(i, form) {
  if (!breakHuddle()) return;
  G.form = form;
  G.playIdx = i;
  setupPlay();
  setMode('pre');
}

export function choose(i) {
  if (G.mode !== 'call' || !PLAYS[i] || !playable(PLAYS[i], formationOf(G.formPick)) || tooLong(PLAYS[i])) return;
  callPlay(i, G.formPick);
}

export function snap() {
  if (G.mode !== 'pre') return;
  if (isKick(G.play)) {
    G.seenHint.kick = true;
    stat(ROSTER[G.off].k);
    beginKick();
    return;
  }
  if (!G.simPlay) G.seenHint[userDef() ? 'def' : 'off'] = true;
  sawPlay();
  fadeJumps();
  fadeRuns();
  for (const p of [world.qb, ...world.recv, ...world.oline, ...world.defs]) stat(p); // on the field: he played in this game
  if (G.only === 'off')
    G.testLast = {
      idx: G.playIdx,
      form: G.form,
      mirror: G.mirror,
      def: currentCall()
    };
  const a = ptr.aim; // a right thumb already down starts from where it is now, so the snap cannot throw or dash by itself
  if (a) {
    a.ox = a.x;
    a.oy = a.y;
  }
  setMode('live');
  G.t = 0;
  sfx.snap();
}

const KICK_Y = OWN_GOAL - 35 * PPY; // kickoffs are from the kicking team's 35

/* A change of possession is recorded when the play ends and applied when the next play starts, so the banner is shown on the old picture. */
function applyChange() {
  const ch = G.change;
  if (!ch) return;
  G.change = null;
  G.off = ch.team;
  G.losY = ch.losY;
  if (ch.kickoff && (G.only === 'both' || G.only === 'kickoff')) {
    G.off = ch.kickoff;
    G.losY = KICK_Y;
    G.kickoffNext = true;
  }
  if (G.only === 'fg') {
    G.off = 'home';
    G.losY = START_Y;
  } else if ((G.only === 'off' && G.off === 'away') || (G.only === 'def' && G.off === 'home')) {
    G.off = other(G.off);
    G.losY = seriesY();
  }
  G.fdY = Math.max(G.losY - 10 * PPY, TOP_GOAL);
  G.down = 1; // (a skipped side never gets the ball)
}

/* The kicking tests have no clock. */
export const keepsTime = only => ['both', 'off', 'def'].includes(only);

/* Quarters and the clock. The clock runs while a play is live (sim.js), goes on running after a tackle in bounds (rules.js), and stays stopped for incompletions, out of bounds, scores, kicks and changes of possession. */
export const QUARTER = 180; // seconds

/* Full games stop for a halftime and a final screen; one-sided practice and games between two computers do not. */
const reported = () => G.only === 'both' && !G.auto;

function gameOver() {
  const h = G.home,
    a = G.away;
  for (const id in ST) ST[id].gp = 1;
  G.ended = { home: h, away: a, ot: !!G.ot, stats: JSON.parse(JSON.stringify(ST)) };
  G.clockOn = false;
  G.started = false;
  G.resume = null;
  if (G.sim) {
    setMode('title');
    return;
  }
  $('final').textContent =
    (G.ot ? 'FINAL (OT): ' : 'FINAL: ') +
    ROSTER.home.name +
    ' ' +
    h +
    ', ' +
    ROSTER.away.name +
    ' ' +
    a +
    (h === a ? '. TIE GAME.' : h > a ? '. YOU WIN!' : '. YOU LOSE.');
  if (!G.auto && h !== a) crowdReact(h > a, 1);
  const fixture = G.fixture;
  G.fixture = null;
  if (fixture) G.season.record(fixture, G.ended); // kept at once, whatever happens on the final screen
  const leave = () => {
    setMode('title');
    $('title').style.display = '';
    if (fixture) G.season.open();
    else showTitle('home');
  };
  if (reported()) openReport('final', leave);
  else leave();
}

/* Leave for the main menu between plays. The game is set aside as it stands and RESUME picks it up. */
export function toMenu() {
  if (!['pre', 'huddle', 'call', 'dcall'].includes(G.mode)) return;
  G.resume = G.mode;
  $('banner').className = '';
  setMode('title');
  showTitle('home');
  $('title').style.display = '';
}

export function resumeGame() {
  const m = G.resume;
  if (!m) return;
  G.resume = null;
  $('title').style.display = 'none';
  if (m === 'huddle') openHuddle();
  else if (m === 'call') openCall();
  else if (m === 'dcall') openDefCall();
  else {
    if (!isKick(G.play)) setupPlay(); // line up again, so ratings changed on the roster screen count at once
    setMode('pre');
  }
  updateHud();
}

/* A simulated drive goes back to you once the next thing to happen is yours: your ball, a kickoff, halftime or the end. */
function handBack(end) {
  G.simDrive.end = end;
  G.simDrive = null;
  G.sim = false;
  G.auto = false;
}
function driveIsOver() {
  if (G.twoNext) return false; // their try for two comes first
  const halfOver = G.clockOn && G.clock <= 0 && (G.q === 2 || G.q >= 4);
  return otDecided() || halfOver || !!(G.change && (G.change.kickoff || G.change.team === 'home'));
}

export function nextPlay() {
  if (G.simDrive && driveIsOver()) {
    const last = G.bannerIn && G.bannerIn.args[0];
    handBack(
      G.clock <= 0
        ? 'TIME RAN OUT'
        : !last
          ? 'THEY MISSED A FIELD GOAL'
          : /^(INTERCEPTED|FUMBLE)/.test(last)
            ? last
            : 'STOPPED ON DOWNS'
    );
  }
  $('banner').className = '';
  if (G.mode === 'dead' && (!G.sim || G.simDrive)) {
    // ease in to the next spot: a short fade instead of a hard cut
    const cv = $('cv');
    cv.classList.remove('cut');
    void cv.offsetWidth;
    cv.classList.add('cut');
  }
  G.bannerIn = null;
  clearMoments();
  clearPops();
  G.downBall = null;
  G.pickedBy = null;
  G.two = false;
  G.defPick = null;
  G.simPlay = false;
  if (G.xpNext) {
    setMode('pat'); // after your touchdown: kick the extra point or go for two
    updateHud();
    return;
  }
  if (G.twoNext) {
    startTwo();
    return;
  }
  if (otDecided()) {
    gameOver();
    return;
  }
  if (G.clockOn && G.clock <= 0) {
    // the quarter ran out
    G.runoff = 0;
    if (G.q >= 4) {
      if (G.only !== 'both' || G.home !== G.away) {
        gameOver();
        return;
      }
      overtime();
    } else {
      const done = G.q;
      G.q++;
      G.clock = QUARTER;
      if (done === 2) {
        freshen();
        G.to = { home: TIMEOUTS, away: TIMEOUTS };
        // the second half starts with a kickoff the other way from the first; whatever was pending ends with the half
        if (G.only === 'both') G.change = { team: other(G.opens), losY: START_Y, kickoff: G.opens };
        if (reported()) {
          openReport('half', nextPlay);
          updateHud();
          return;
        }
      }
      showBanner(done === 2 ? 'HALFTIME' : 'END OF QUARTER ' + done, 'QUARTER ' + G.q + ' NEXT', '', '', 2200);
    }
  }
  applyChange();
  rollPlay();
  readHabits();
  G.watching = readJumps();
  if (readRuns()) G.spyNew = true;
  else if (!G.spied[G.off]) G.spyNew = false;
  if (G.only === 'kickoff') {
    // test mode: every play is a kickoff, and whoever just received it kicks next
    G.kickoffNext = true;
    G.losY = KICK_Y;
  }
  if (G.kickoffNext) {
    G.kickoffNext = false;
    G.fdY = G.losY - 10 * PPY;
    G.down = 1;
    lineUpKick('kickoff');
    return;
  }
  if (G.only === 'fg') {
    // test mode: the player kicks a field goal on every play, from a different distance each time
    const kd = 20 + Math.floor(Math.random() * 36);
    G.off = 'home';
    G.losY = TOP_GOAL + Math.max(1, kd - 17) * PPY;
    G.fdY = TOP_GOAL;
    G.down = 4;
    lineUpKick('fg');
    return;
  }
  if (G.only === 'punt') {
    // test mode: every play is a punt, and whoever just received it punts next
    lineUpKick('punt');
    return;
  }
  scrimmage();
}

/* A kick: you snap your own, the computer goes straight into its. */
function lineUpKick(kind) {
  G.playIdx = kickIdx(kind);
  setupPlay();
  if (userOff()) setMode('pre');
  else beginKick();
  updateHud();
}

/* An ordinary down, or the try for two: the computer may stop the clock, then each side makes its call. */
function scrimmage() {
  if (isKick(PLAYS[G.playIdx])) G.playIdx = 1;
  G.advice = null;
  for (const side of ['home', 'away'])
    if (
      ((G.auto && !G.simDrive) || side === 'away') &&
      aiWantsTimeout(side, (G.losY - TOP_GOAL) / PPY) &&
      useTimeout(side)
    )
      say(ROSTER[side].name + ' CALL TIMEOUT');
  if (userOff()) {
    setupPlay();
    if (G.watching) say('THEY ARE WATCHING FOR ' + G.watching);
    else if (G.spyNew) {
      say('THEY ARE SPYING ' + world.qb.name);
      G.spyNew = false;
    } else if (G.keyNew) say(KEYING[G.key]);
    G.watching = null;
    G.keyNew = false;
    openHuddle();
    updateHud();
    return;
  }
  const c = aiCall(); // the AI picks the play; the player only sees the formation
  if (c.kick || c.punt) {
    if (!breakHuddle()) return;
    if (c.kick) {
      aiFieldGoal(c.dist);
      return;
    }
    if (G.simDrive) handBack('THEY PUNT TO YOU'); // the return is yours
    lineUpKick('punt');
    return;
  }
  G.playIdx = c.idx;
  G.aiForm = c.form;
  setupPlay();
  if (userDef())
    openHuddle(); // you answer their formation
  else {
    if (!breakHuddle()) return;
    setMode('pre');
  }
  updateHud();
}

/* The play is called: whatever was running off the clock comes off now. False if that ends the quarter. */
export function breakHuddle() {
  if (!G.runoff) return true;
  spendRunoff();
  updateHud();
  if (G.clock > 0) return true;
  nextPlay();
  return false;
}

/* Level after four quarters: a coin toss for the ball, then a kickoff. */
function overtime() {
  startOvertime();
  G.q = 5;
  G.clockOn = false;
  const gets = Math.random() < 0.5 ? 'home' : 'away';
  G.change = { team: gets, losY: START_Y, kickoff: other(gets) };
  showBanner('OVERTIME', ROSTER[gets].name + ' RECEIVE', 'BOTH GET THE BALL, THEN NEXT SCORE WINS', '', 3000);
}

export function kickTry() {
  if (G.mode !== 'pat') return;
  startXP();
}
export function goForTwo() {
  if (G.mode !== 'pat') return;
  startTwo();
}

/* One play from the 2 yard line for two points. No clock, and no kicking. */
export function startTwo() {
  G.xpNext = false;
  G.twoNext = false;
  G.two = true;
  G.change = null;
  G.runoff = 0;
  G.losY = TOP_GOAL + 2 * PPY;
  G.fdY = TOP_GOAL;
  G.down = 1;
  rollPlay();
  scrimmage();
}
