/* The rules of play flow: snap, ending a play, down and distance, next play. */
import { aiCall, aiFieldGoal } from './ai.js';
import { $, BANNER_WAIT, BANNER_WAIT_MISS, OWN_GOAL, PPY, START_Y, TOP_GOAL, WORLD_H, clamp } from './constants.js';
import { K, XP_DIST, beginKick, startXP } from './kicking.js';
import { PLAYS, formationOf, isKick, playable, tooLong } from './playbook.js';
import { openDefCall } from './defcall-ui.js';
import { settleCoverage } from './coverage.js';
import { openHuddle } from './huddle.js';
import { crowdReact } from './ambience.js';
import {
  RUNOFF,
  TIMEOUTS,
  addScore,
  aiGoesForTwo,
  aiWantsTimeout,
  driveOver,
  newRules,
  otDecided,
  spendRunoff,
  startOvertime,
  useTimeout
} from './rules.js';
import { rollPlay, setupPlay } from './setup.js';
import { computerKick } from './players.js';
import { celebrate, clearMoments, moveChains, shake } from './moments.js';
import { NEXT, clearPops, pop } from './popups.js';
import { openReport } from './report.js';
import { ROSTER, coachOf, other, setTeams } from './roster.js';
import { favoriteSet } from './coaches.js';
import { sfx } from './sound.js';
import { G, ball, ptr, userDef, userOff, world } from './state.js';
import { ST, kicked, resetStats, stat } from './stats.js';
import { openCall, say, setMode, showTitle, updateHud } from './ui.js';

/* only: 'both' plays offense and defense; 'off' or 'def' skips the other team's possessions. */
/* Offense or defense only: every series starts at the yard line picked on the title screen (yards from the offense's own goal line). */
const seriesY = () => OWN_GOAL - G.startYd * PPY;

export function startGame(only = 'both', mine, theirs, fixture = null) {
  if (mine) setTeams(mine, theirs); // without teams (the test scripts), the ones already in are kept
  G.fixture = fixture; // { season, game }: set when this is your season game
  G.ended = null; // the box score, once the game is over
  // everything a finished game leaves behind is reset here
  G.started = true;
  G.only = only;
  resetStats();
  newRules();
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
  G.clockOn = only === 'both' || only === 'off' || only === 'def'; // the test modes have no clock
  $('final').textContent = '';
  G.resume = null;
  G.startYd = +($('startYd') || {}).value || 25;
  G.drill = ($('drill') || {}).value || '';
  if (only === 'off' || only === 'def') {
    G.losY = seriesY();
    G.fdY = Math.max(G.losY - 10 * PPY, TOP_GOAL);
  }
  G.off = only === 'def' ? 'away' : 'home';
  if (only === 'both') {
    // the game opens with a kickoff to the player
    G.off = 'away';
    G.losY = KICK_Y;
    G.kickoffNext = true;
  }
  if (only === 'kickoff') {
    G.off = 'home';
    G.losY = KICK_Y;
    G.kickoffNext = true;
  }
  if (!G.sim) $('title').style.display = 'none';
  nextPlay();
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
    beginKick();
    return;
  }
  G.seenHint[userDef() ? 'def' : 'off'] = true;
  if (G.only === 'off')
    G.testLast = {
      idx: G.playIdx,
      form: G.form,
      mirror: G.mirror,
      def: { align: G.align, coverage: G.coverage, blitz: [...G.blitzWho], fake: [...G.fakeWho] }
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

/* A change of possession is recorded when the play ends and applied when the next play starts, so the banner is shown on the old picture. */
const KICK_Y = OWN_GOAL - 35 * PPY; // kickoffs are from the kicking team's 35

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

export function showBanner(title, sub, tag, cls, ms) {
  if (G.sim) return;
  const b = $('banner'),
    look = 'show ' + (cls || ''),
    up = b.className === look && $('bt').textContent === title; // already up: fill in the rest without slamming it in again
  $('bt').textContent = title;
  $('bs').textContent = sub;
  $('bg').textContent = tag;
  if (!up) {
    b.className = '';
    void b.offsetWidth;
    b.className = look;
  }
  const tok = (G.bannerTok = (G.bannerTok || 0) + 1);
  if (ms)
    setTimeout(() => {
      if (G.bannerTok === tok) b.className = '';
    }, ms); // a banner that no play result will clear takes itself down
}

/* What the banner says follows a field goal or extra point; G.change has already been set. */
export function afterKickTag() {
  if (otDecided()) return 'THAT ENDS IT';
  if (G.clockOn && G.clock <= 0 && (G.q === 2 || G.q === 4)) return G.q === 2 ? 'END OF THE HALF' : 'END OF REGULATION';
  if (G.only === 'fg') return 'NEXT KICK COMING UP';
  if (G.only === 'off' || G.only === 'def') return 'NEXT SERIES COMING UP';
  return G.only === 'both' && G.change.kickoff ? 'KICKOFF NEXT' : ROSTER[G.change.team].name + ' BALL AT THEIR 25';
}

export function advanceDown(spotY) {
  let tag = '';
  G.losY = spotY;
  if (spotY <= G.fdY) {
    const from = G.fdY;
    G.down = 1;
    G.fdY = Math.max(spotY - 10 * PPY, TOP_GOAL);
    moveChains(from, G.fdY);
    tag = 'FIRST DOWN!';
    pop(ball.carrier, 'first'); // if he only got there on the last step
    sfx.first();
    if (userOff()) crowdReact(true, 0.35);
  } else {
    G.down++;
    if (G.down > 4) {
      G.change = { team: other(G.off), losY: START_Y };
      driveOver(G.off);
      if (!G.auto) crowdReact(G.off !== 'home', 0.7);
      tag = 'TURNOVER ON DOWNS';
    }
  }
  return tag;
}

/* The try for two: it is in or it is not. No yards or tackles are credited for it. */
const ROAM = 2; // s after you score in the end zone that you can still run your scorer

function endTry(kind, why) {
  const off = G.off,
    good = kind === 'td';
  if (good) addScore(off, 2);
  G.change = { team: other(off), losY: START_Y, kickoff: off };
  if (!G.auto) crowdReact(good === (off === 'home'), 0.9);
  G.tackler = null;
  G.fumble = null;
  G.pickedBy = kind === 'int' ? why : null;
  const title = good ? 'TWO POINTS!' : 'NO GOOD',
    cls = good === (off === 'home') || G.auto ? 'td' : 'bad';
  if (good) {
    // shown the way a touchdown is: the box at once, your man's run-on, then the details
    const c = ball.carrier;
    if (off === 'home' && !G.auto) G.roam = { p: c, left: ROAM };
    G.fx = { x: c.x, y: c.y, t: 0 };
    celebrate(c, off, '2 PT ' + (ball.rcv ? 'CATCH' : 'RUN'));
    showBanner(title, '', '', cls);
    sfx.td();
  } else sfx.miss();
  finishPlay(kind, [
    title,
    good ? '+2 FOR ' + ROSTER[off].name : ROSTER[off].name + ' MISS THE TRY',
    otDecided() ? 'THAT ENDS IT' : 'KICKOFF NEXT',
    cls
  ]);
}

/* The result comes up a beat later (main.js), so the last moment of the play can be seen. */
function finishPlay(kind, args) {
  settleCoverage();
  G.bannerIn = { at: kind === 'incomplete' ? BANNER_WAIT_MISS : BANNER_WAIT, args };
  ball.flying = false;
  G.deadT = 0;
  setMode('dead');
  updateHud();
}

export function endPlay(kind, why) {
  if (G.mode !== 'live') return;
  const c = ball.carrier,
    off = G.off,
    nm = t => ROSTER[t].name,
    mine = off === 'home' && !G.auto;
  const tk = G.tackler;
  // a pass play that ends with the quarterback behind the line is a sack, scramble or not; anywhere else he was running
  const sacked =
    c === world.qb &&
    !ball.rcv &&
    G.play.kind === 'pass' &&
    (!world.qb.crossed || Math.round((G.losY - c.y) / PPY) < 0);
  if (tk && sacked && (kind === 'tackle' || kind === 'dive')) pop(tk, 'sack');
  else if (tk && kind === 'tackle' && tk.lunge > 0) pop(tk, 'hit');
  if (G.two) {
    endTry(kind, why);
    return;
  }
  let inBounds = false; // a tackle that leaves the clock running
  if (c && kind !== 'incomplete') {
    // credit the play to the people involved
    const yds = Math.round((G.losY - c.y) / PPY);
    if (yds >= 15 && kind !== 'td' && !G.auto) crowdReact(off === 'home', 0.6);
    if (ball.rcv) {
      stat(world.qb).pyd += yds;
      stat(ball.rcv).ryd += yds;
    } else if (G.play.kind === 'run' || (c === world.qb && !sacked && G.play.kind === 'pass')) {
      const s = stat(c);
      s.rush++;
      s.rsyd += yds;
      s.rlng = s.rush === 1 ? yds : Math.max(s.rlng, yds);
    }
    if (tk && (kind === 'tackle' || kind === 'dive')) {
      stat(tk).tkl++;
      if (sacked) {
        stat(tk).sck++;
        if (!G.auto) crowdReact(off !== 'home', 0.6);
      }
    }
  }
  G.tackler = null;
  const fum = G.fumble;
  G.fumble = null;
  let title = '',
    sub = '',
    tag = '',
    cls = '';
  if (kind === 'td') {
    title = 'TOUCHDOWN!';
    sub = '+6 FOR ' + nm(off);
    cls = mine || G.auto ? 'td' : 'bad';
    addScore(off, 6);
    if (ball.rcv) {
      stat(world.qb).ptd++;
      stat(ball.rcv).ctd++;
    } else if (G.play.kind === 'run' || (c === world.qb && world.qb.crossed)) stat(c).rtd++;
    G.change = { team: other(off), losY: START_Y, kickoff: off }; // the scoring team kicks off
    driveOver(off);
    if (!G.auto) crowdReact(off === 'home', 1);
    if (otDecided() && G[off] > G[other(off)])
      tag = 'THAT WINS IT!'; // no try once overtime is settled
    else if (mine) {
      G.xpNext = true;
      tag = 'KICK IT OR GO FOR TWO?';
    } else if (aiGoesForTwo(off)) {
      G.twoNext = true;
      tag = nm(off) + ' GO FOR TWO';
    } else {
      const ok = computerKick(ROSTER[off].k, XP_DIST) === 'good';
      kicked(ROSTER[off].k, 'xp', ok, XP_DIST);
      if (ok) addScore(off, 1);
      tag = ok ? 'EXTRA POINT GOOD' : 'EXTRA POINT NO GOOD';
    }
    if (mine) G.roam = { p: c, left: ROAM }; // your man runs on before the call comes up
    G.fx = { x: c.x, y: c.y, t: 0 };
    const yd = Math.round((G.losY - c.y) / PPY);
    celebrate(c, off, yd + ' YD ' + (ball.rcv ? 'CATCH' : G.play.kind === 'ret' ? 'RETURN' : 'RUN'));
    showBanner(title, '', '', cls); // the box is up the moment he is in; the details follow
    sfx.td();
  } else if (kind === 'int') {
    const d = why;
    stat(d).int++;
    stat(world.qb).int++;
    driveOver(off);
    if (!G.auto) crowdReact(off !== 'home', 0.9);
    title = 'INTERCEPTED!';
    sub = 'BY ' + d.name + ' (' + nm(other(off)) + ')';
    cls = mine ? 'bad' : 'td';
    const touchback = ball.y <= TOP_GOAL; // picked off in the intercepting team's own end zone
    G.change = {
      team: other(off),
      losY: touchback ? START_Y : clamp(WORLD_H - ball.y, TOP_GOAL + 5 * PPY, OWN_GOAL - PPY)
    };
    tag = touchback ? 'TOUCHBACK. ' + nm(other(off)) + ' AT THEIR 25' : nm(other(off)) + ' TAKE OVER';
    G.fx = { x: ball.x, y: ball.y, t: 0 };
    sfx.hit();
  } else if (kind === 'incomplete') {
    title = why || 'INCOMPLETE';
    sub = 'NO GAIN';
    tag = advanceDown(G.losY);
    sfx.miss();
  } else {
    G.fx = { x: c.x, y: c.y, t: 0 };
    const spot = c.y,
      gain = Math.round((G.losY - spot) / PPY);
    const gtxt = gain > 0 ? 'GAIN OF ' + gain + ' YD' : gain === 0 ? 'NO GAIN' : 'LOSS OF ' + -gain + ' YD';
    if (spot >= OWN_GOAL) {
      const sc = other(off);
      title = 'SAFETY';
      sub = '+2 FOR ' + nm(sc);
      cls = mine ? 'bad' : 'td';
      addScore(sc, 2);
      G.change = { team: sc, losY: START_Y };
      driveOver(off);
      if (G.ot) G.ot.safety = true;
      if (!G.auto) crowdReact(sc === 'home', 0.9);
      tag = nm(sc) + ' GET THE BALL';
      sfx.hit();
    } else {
      title =
        kind === 'dive'
          ? why
          : kind === 'oob'
            ? 'OUT OF BOUNDS'
            : G.play.kind === 'ret'
              ? G.play.name
              : sacked
                ? 'SACKED'
                : 'TACKLED';
      if (sacked) cls = mine ? 'bad' : 'td';
      sub = (c === world.qb && !sacked && G.play.kind !== 'ret' ? 'QB RUN. ' : '') + gtxt;
      if (G.play.kind === 'ret') {
        G.change = { team: off, losY: spot };
        tag = nm(off) + ' BALL, 1ST & 10';
      } else tag = advanceDown(spot);
      if (fum) shake('fumble');
      else if (sacked) shake('sack');
      else if (tk && tk.lunge > 0) shake('hit');
      inBounds = (kind === 'tackle' || kind === 'dive') && G.play.kind !== 'ret';
      if (fum) {
        // the ball came out: the defense recovers it half the time
        stat(c).fum++;
        stat(fum.by).ff++;
        pop(c, 'fumble');
        pop(fum.lost ? fum.by : c, 'gotIt', NEXT);
        title = fum.hit ? 'FUMBLE! BIG HIT' : 'FUMBLE!';
        if (fum.lost) {
          sub = 'RECOVERED BY ' + fum.by.name + ' (' + nm(other(off)) + ')';
          cls = mine ? 'bad' : 'td';
          stat(fum.by).fr++;
          G.change = { team: other(off), losY: clamp(WORLD_H - spot, TOP_GOAL + 5 * PPY, OWN_GOAL - PPY) };
          driveOver(off);
          if (!G.auto) crowdReact(off !== 'home', 0.9);
          tag = nm(other(off)) + ' TAKE OVER';
        } else {
          sub = nm(off) + ' RECOVER. ' + gtxt;
        }
      }
      sfx.hit();
    }
  }
  // tackled in bounds with the same team keeping the ball: the clock runs until the next snap, unless someone calls timeout
  if (inBounds && !G.change && G.clockOn) G.runoff = RUNOFF;
  G.pickedBy = kind === 'int' ? why : null; // he is seen holding it
  finishPlay(kind, [title, sub, tag, cls]);
}

/* Quarters and the clock. The clock runs while a play is live (sim.js), goes on running after a tackle in bounds (rules.js), and stays stopped for incompletions, out of bounds, scores, kicks and changes of possession. */
export const QUARTER = 180; // seconds

/* Full games stop for a halftime and a final screen; one-sided practice and games between two computers do not. */
const reported = () => G.only === 'both' && !G.auto;

function gameOver() {
  const h = G.home,
    a = G.away;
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
  if (G.mode === 'dead') {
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
  if (G.xpNext) {
    openTry();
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
        G.to = { home: TIMEOUTS, away: TIMEOUTS };
        // the second half starts with a kickoff the other way from the first; whatever was pending ends with the half
        if (G.only === 'both') G.change = { team: 'away', losY: START_Y, kickoff: 'home' };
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
  if (G.only === 'kickoff') {
    // test mode: every play is a kickoff, and whoever just received it kicks next
    G.kickoffNext = true;
    G.losY = KICK_Y;
  }
  if (G.kickoffNext) {
    G.kickoffNext = false;
    G.fdY = G.losY - 10 * PPY;
    G.down = 1;
    G.playIdx = PLAYS.findIndex(p => p.kind === 'kickoff');
    setupPlay();
    if (userOff()) setMode('pre');
    else beginKick();
    updateHud();
    return;
  }
  if (G.only === 'fg') {
    // test mode: the player kicks a field goal on every play, from a different distance each time
    const kd = 20 + Math.floor(Math.random() * 36);
    G.off = 'home';
    G.losY = TOP_GOAL + Math.max(1, kd - 17) * PPY;
    G.fdY = TOP_GOAL;
    G.down = 4;
    G.playIdx = PLAYS.findIndex(p => p.kind === 'fg');
    setupPlay();
    setMode('pre');
    updateHud();
    return;
  }
  if (G.only === 'punt') {
    // test mode: every play is a punt, and whoever just received it punts next
    G.playIdx = PLAYS.findIndex(p => p.kind === 'punt');
    setupPlay();
    if (userOff()) setMode('pre');
    else beginKick();
    updateHud();
    return;
  }
  scrimmage();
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
    G.playIdx = PLAYS.findIndex(p => p.kind === 'punt');
    if (G.simDrive) handBack('THEY PUNT TO YOU'); // the return is yours
    setupPlay();
    beginKick();
    updateHud();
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

/* After your touchdown: kick the extra point or go for two. */
function openTry() {
  setMode('pat');
  updateHud();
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
