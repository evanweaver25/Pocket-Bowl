/* How a play can end: the score, stats, possession and down, and the banner that tells it. What comes next is in game.js. */
import { sawScramble } from './spy.js';
import { crowdReact } from './ambience.js';
import { $, BANNER_WAIT, BANNER_WAIT_MISS, OWN_GOAL, PPY, START_Y, TOP_GOAL, WORLD_H, clamp } from './constants.js';
import { settleCoverage } from './coverage.js';
import { XP_DIST } from './kicking.js';
import { celebrate, moveChains, shake } from './moments.js';
import { computerKick } from './players.js';
import { NEXT, pop } from './popups.js';
import { ROSTER, other } from './roster.js';
import { RUNOFF, addScore, aiGoesForTwo, driveOver, otDecided } from './rules.js';
import { sfx } from './sound.js';
import { G, ball, userOff, world } from './state.js';
import { kicked, stat } from './stats.js';
import { startCoast } from './tackle.js';
import { countPass, tonight } from './traits.js';
import { setMode, updateHud } from './ui.js';

const teamName = t => ROSTER[t].name;
/* Where the other team takes over from a turnover at field position y, turned around to face their way. */
const takeoverAt = y => clamp(WORLD_H - y, TOP_GOAL + 5 * PPY, OWN_GOAL - PPY);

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

/* A kick settled it: the banner at once, and the pause after a play. */
export function showResult(title, sub, tag, cls) {
  showBanner(title, sub, tag, cls);
  G.deadT = 0;
  setMode('dead');
  updateHud();
}

/* What the banner says follows a field goal or extra point; G.change has already been set. */
export function afterKickTag() {
  if (otDecided()) return 'THAT ENDS IT';
  if (G.clockOn && G.clock <= 0 && (G.q === 2 || G.q === 4)) return G.q === 2 ? 'END OF THE HALF' : 'END OF REGULATION';
  if (G.only === 'fg') return 'NEXT KICK COMING UP';
  if (G.only === 'off' || G.only === 'def') return 'NEXT SERIES COMING UP';
  return G.only === 'both' && G.change.kickoff ? 'KICKOFF NEXT' : ROSTER[G.change.team].name + ' BALL AT THEIR 25';
}

function advanceDown(spotY) {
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

const ROAM = 2; // s after you score in the end zone that you can still run your scorer

/* The try for two: it is in or it is not. No yards or tackles are credited for it. */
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
    good ? '+2 FOR ' + teamName(off) : teamName(off) + ' MISS THE TRY',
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

/* Each of these settles one way a play can end: the score, stats, possession and down, then what the banner says.
   p is the play just run: c had the ball (nobody, on an incompletion), off had it, tk tackled him. */
function touchdown(p) {
  const { c, off, mine } = p,
    title = 'TOUCHDOWN!',
    cls = mine || G.auto ? 'td' : 'bad';
  let tag;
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
    tag = teamName(off) + ' GO FOR TWO';
  } else {
    const ok = computerKick(tonight(off, ROSTER[off].k), XP_DIST) === 'good';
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
  return [title, '+6 FOR ' + teamName(off), tag, cls];
}

function interception({ off, mine }, d) {
  stat(d).int++;
  stat(world.qb).int++;
  driveOver(off);
  if (!G.auto) crowdReact(off !== 'home', 0.9);
  const touchback = ball.y <= TOP_GOAL; // picked off in the intercepting team's own end zone
  G.change = { team: other(off), losY: touchback ? START_Y : takeoverAt(ball.y) };
  const tag = touchback ? 'TOUCHBACK. ' + teamName(other(off)) + ' AT THEIR 25' : teamName(other(off)) + ' TAKE OVER';
  G.fx = { x: ball.x, y: ball.y, t: 0 };
  sfx.hit();
  return ['INTERCEPTED!', 'BY ' + d.name + ' (' + teamName(other(off)) + ')', tag, mine ? 'bad' : 'td'];
}

function incompletion(why) {
  const tag = advanceDown(G.losY);
  sfx.miss();
  return [why || 'INCOMPLETE', 'NO GAIN', tag, ''];
}

/* Brought down behind his own goal line: two points and the ball to the other team. */
function safety({ off, mine }) {
  const sc = other(off);
  addScore(sc, 2);
  G.change = { team: sc, losY: START_Y };
  driveOver(off);
  if (G.ot) G.ot.safety = true;
  if (!G.auto) crowdReact(sc === 'home', 0.9);
  sfx.hit();
  return ['SAFETY', '+2 FOR ' + teamName(sc), teamName(sc) + ' GET THE BALL', mine ? 'bad' : 'td'];
}

/* The ball came out as he was hit: the defense recovers it half the time. Changes what the banner says. */
function fumbled({ c, off, mine }, fum, banner) {
  stat(c).fum++;
  stat(fum.by).ff++;
  pop(c, 'fumble');
  pop(fum.lost ? fum.by : c, 'gotIt', NEXT);
  banner.title = fum.hit ? 'FUMBLE! BIG HIT' : 'FUMBLE!';
  if (!fum.lost) {
    banner.sub = teamName(off) + ' RECOVER. ' + banner.gain;
    return;
  }
  banner.sub = 'RECOVERED BY ' + fum.by.name + ' (' + teamName(other(off)) + ')';
  banner.cls = mine ? 'bad' : 'td';
  stat(fum.by).fr++;
  G.change = { team: other(off), losY: takeoverAt(c.y) };
  driveOver(off);
  if (!G.auto) crowdReact(off !== 'home', 0.9);
  banner.tag = teamName(other(off)) + ' TAKE OVER';
}

/* Tackled, out of bounds or down after a dive, short of the end zone. */
function downed(p, kind, why, fum) {
  const { c, off, tk, sacked, mine } = p,
    spot = c.y,
    gain = Math.round((G.losY - spot) / PPY),
    ret = G.play.kind === 'ret',
    banner = {
      gain: gain > 0 ? 'GAIN OF ' + gain + ' YD' : gain === 0 ? 'NO GAIN' : 'LOSS OF ' + -gain + ' YD',
      cls: sacked ? (mine ? 'bad' : 'td') : ''
    };
  banner.title =
    kind === 'dive' ? why : kind === 'oob' ? 'OUT OF BOUNDS' : ret ? G.play.name : sacked ? 'SACKED' : 'TACKLED';
  banner.sub = (c === world.qb && !sacked && !ret ? 'QB RUN. ' : '') + banner.gain;
  if (ret) {
    G.change = { team: off, losY: spot };
    banner.tag = teamName(off) + ' BALL, 1ST & 10';
  } else banner.tag = advanceDown(spot);
  if (fum) shake('fumble');
  else if (sacked) shake('sack');
  else if (tk && tk.hit) shake('hit');
  if (fum) fumbled(p, fum, banner);
  sfx.hit();
  // tackled in bounds with the same team keeping the ball: the clock runs until the next snap, unless someone calls timeout
  if ((kind === 'tackle' || kind === 'dive') && !ret && !G.change && G.clockOn) G.runoff = RUNOFF;
  return [banner.title, banner.sub, banner.tag, banner.cls];
}

/* Yards and tackles, to the people involved. */
function creditPlay({ c, off, tk, sacked }, kind) {
  if (!c || kind === 'incomplete') return;
  const yds = Math.round((G.losY - c.y) / PPY);
  if (yds >= 15 && kind !== 'td' && !G.auto) crowdReact(off === 'home', 0.6);
  if (ball.rcv) {
    stat(world.qb).pyd += yds;
    stat(ball.rcv).ryd += yds;
  } else if (G.play.kind === 'run' || (c === world.qb && !sacked && G.play.kind === 'pass')) {
    const s = stat(c);
    s.rush++;
    s.rsyd += yds;
    if (G.play.kind === 'pass') sawScramble(yds);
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

export function endPlay(kind, why) {
  if (G.mode !== 'live') return;
  startCoast(kind, G.tackler);
  if (kind === 'incomplete' || kind === 'int') countPass(G.off, false); // a two-point try too
  const c = ball.carrier,
    off = G.off,
    tk = G.tackler;
  // a pass play that ends with the quarterback behind the line is a sack, scramble or not; anywhere else he was running
  const sacked =
    c === world.qb &&
    !ball.rcv &&
    G.play.kind === 'pass' &&
    (!world.qb.crossed || Math.round((G.losY - c.y) / PPY) < 0);
  if (tk && sacked && (kind === 'tackle' || kind === 'dive')) pop(tk, 'sack');
  else if (tk && kind === 'tackle' && tk.hit) pop(tk, 'hit');
  if (G.two) {
    endTry(kind, why);
    return;
  }
  const p = { c, off, tk, sacked, mine: off === 'home' && !G.auto };
  creditPlay(p, kind);
  G.tackler = null;
  const fum = G.fumble;
  G.fumble = null;
  let banner;
  if (kind === 'td') banner = touchdown(p);
  else if (kind === 'int') banner = interception(p, why);
  else if (kind === 'incomplete') banner = incompletion(why);
  else {
    G.fx = { x: c.x, y: c.y, t: 0 };
    banner = c.y >= OWN_GOAL ? safety(p) : downed(p, kind, why, fum);
  }
  G.pickedBy = kind === 'int' ? why : null; // he is seen holding it
  finishPlay(kind, banner);
}
