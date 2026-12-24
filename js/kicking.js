/* Field goals and extra points: the snap, the swaying arrow, the power bar and the kick. */
import { $, CX, PPY, START_Y, TOP_GOAL, WORLD_H, clamp, gauss, screenEl, tri } from './constants.js';
import { camAt, kickCam, resetCamera } from './camera.js';
import { resetMoves } from './moves.js';
import { PLAYS, kickIdx } from './playbook.js';
import { kickPull, kickRange, kickResult, kickSpread, mk, powerSpread } from './players.js';
import { crowdReact } from './ambience.js';
import { drift } from './lab.js';
import { addScore, driveOver } from './rules.js';
import { ROSTER, other } from './roster.js';
import { kicked } from './stats.js';
import { beep, sfx } from './sound.js';
import { setupPunt, startPuntPlay, updatePuntRush } from './punt.js';
import { afterKickTag, showResult } from './play-end.js';
import { lineOf } from './setup.js';
import { G, ball, userOff, world } from './state.js';
import { tonight } from './traits.js';
import { setMode, updateHud } from './ui.js';

/* The kick being lined up or in the air. */
export const K = {
  active: false,
  kind: 'fg', // fg, xp, punt or kickoff
  free: false, // a punt or a kickoff: no goalposts to aim at
  phase: '', // pre, snap, aim, aimlock, power, fly, result
  t: 0, // s since the phase began
  D: 0, // yards to the goalposts, and the most he can reach
  maxD: 60,
  spotY: 0, // where it is kicked from
  ang: 0, // the swaying arrow, degrees; where in its sway it began; where it was stopped
  ph0: 0,
  err: 0,
  curPwr: 0, // the power bar, 0 to 1, and where it was stopped
  pwr: 0,
  plan: null, // the computer's: { err, pwr }
  bx: 0, // the ball, and its height
  by: 0,
  bh: 0,
  dirx: 0, // sideways px for each px it goes forward
  dist: 0, // yards the kick had in it, and how far it is shown going
  travel: 0,
  fdur: 1, // s in the air
  res: null, // good, short, left or right
  cfY: 0 // what the camera follows
};

export const XP_DIST = 32, // an extra point is a 32 yard kick (spotted 15 yards out)
  POST_HALF = 3.5 * PPY;
const AMP = 24; // degrees the arrow sways either way

export function setupKick(kind) {
  const y0 = G.losY,
    OT = G.off,
    DT = other(OT),
    kr = tonight(OT, ROSTER[OT].k);
  K.active = true;
  K.kind = kind;
  K.phase = 'pre';
  K.t = 0;
  K.res = null;
  G.play = kind === 'xp' ? { name: 'EXTRA POINT', kind: 'fg' } : PLAYS[kickIdx(kind)];
  const punt = kind === 'punt' || kind === 'kickoff'; // punts and kickoffs share the flying-ball-and-return scene
  K.free = punt;
  K.spotY = Math.min(y0 + (kind === 'kickoff' ? 1 : punt ? 14 : 7) * PPY, WORLD_H - 14);
  K.D = Math.round(K.spotY / PPY);
  K.maxD = kickRange(kr, kind === 'xp' ? 'fg' : kind);
  world.qb = mk(OT, 'QB', CX, K.spotY, ROSTER[OT].qb); // the holder
  const wings = [
    [-33, 2],
    [-44, 0],
    [33, 3],
    [44, 4]
  ];
  world.recv = wings.map(([dx, i]) => mk(OT, 'WR', CX + dx, y0 + 0.3 * PPY, ROSTER[OT].skill[i]));
  world.recv.push(mk(OT, 'K', CX - 9, K.spotY + 1.2 * PPY, ROSTER[OT].k));
  world.offAll = [world.qb, ...world.recv];
  world.oline = lineOf(OT, y0);
  const lay = [
    [-44, 1.3],
    [-30, 1.3],
    [-15, 1.3],
    [0, 1.3],
    [15, 1.3],
    [30, 1.3],
    [44, 1.3],
    [-62, 1.6],
    [62, 1.6],
    [-20, 9],
    [20, 9]
  ];
  if (punt) setupPunt();
  else
    world.defs = lay.map(([dx, yd], i) => {
      const d = mk(DT, ROSTER[DT].def[i].pos, CX + dx, Math.max(4, y0 - yd * PPY), ROSTER[DT].def[i]);
      d.homeX = d.x;
      d.homeY = d.y;
      return d;
    });
  ball.carrier = null;
  ball.flying = false;
  ball.loose = null;
  ball.x = CX;
  ball.y = y0 + 0.3 * PPY;
  K.bx = ball.x;
  K.by = ball.y;
  K.bh = 0;
  world.ctrl = world.qb;
  world.qb.crossed = false;
  G.fx = null;
  G.flip = punt && !G.auto && G.off !== 'home'; // the computer's punts come down the screen toward the player
  // a punt starts from the picture of the line of scrimmage and eases back from there; the others cut to the kick
  if (kind === 'punt') resetCamera(camAt(y0 + G.play.qbBack * PPY));
  else resetCamera(kickCam(), 'kick');
  K.cfY = K.spotY;
  screenEl.dataset.kind = 'kick';
  screenEl.dataset.side = 'off';
  $('chg').hidden = kind === 'xp' || kind === 'kickoff' || G.only === 'punt' || G.only === 'fg' || G.only === 'kickoff';
  $('pname').textContent =
    kind === 'kickoff'
      ? 'KICKOFF'
      : punt
        ? 'PUNT'
        : (kind === 'xp' ? 'EXTRA POINT' : 'FIELD GOAL') + ': ' + K.D + ' YD' + (K.D > K.maxD ? ' (OUT OF RANGE)' : '');
  $('dline').textContent = '';
  $('pdef').textContent = '';
  resetMoves();
}

export function startXP() {
  G.xpNext = false;
  G.losY = TOP_GOAL + 15 * PPY;
  G.fdY = TOP_GOAL;
  setupKick('xp');
  setMode('pre');
  updateHud();
}

export function beginKick() {
  setMode('kick');
  K.phase = 'snap';
  K.t = 0;
  sfx.snap();
}

export function kickTap() {
  if (!userOff()) return; // the computer's kicker taps for himself
  if (K.phase === 'aim') {
    K.err = K.ang;
    K.phase = 'aimlock';
    K.t = 0;
    sfx.step();
  } else if (K.phase === 'power') {
    K.pwr = K.curPwr;
    sfx.step();
    launchKick();
  }
}

function launchKick() {
  const over = kickPull(K.pwr); // swinging too hard pulls the kick
  const tot = (Math.random() < 0.5 ? -1 : 1) * over + K.err; // degrees off straight
  const dist = (K.dist = K.pwr * K.maxD),
    punt = K.free,
    travel = (K.travel = punt ? dist : Math.min(dist, K.D + 12));
  K.dirx = Math.tan((tot * Math.PI) / 180);
  K.fdur = K.kind === 'kickoff' ? 1.6 + travel * 0.04 : punt ? 1.3 + travel * 0.022 : 0.9 + travel * 0.012;
  if (G.wind) K.dirx += drift(K.fdur) / (travel * PPY); // it hangs, and the wind has it
  K.res = kickResult(K.D, dist, (Math.atan(K.dirx) * 180) / Math.PI);
  K.phase = 'fly';
  K.t = 0;
  sfx.throw();
  if (punt) {
    startPuntPlay();
    return;
  }
  beep(130, 0.12, 'sawtooth', 0.07, -50);
}

/* The computer's punter aims for the receiving team's 10 yard line, to a random side of the field. ACC decides how
   close his aim and power come to that. Returns the aim angle and power he will tap. */
function puntPlan() {
  const kicker = tonight(G.off, ROSTER[G.off].k);
  const dist = Math.max(25, (K.spotY - (TOP_GOAL + (K.kind === 'kickoff' ? 5 : 10) * PPY)) / PPY); // yards to the 10 (the 5 on a kickoff)
  const side = Math.random() < 0.5 ? -1 : 1,
    off = (45 + Math.random() * 40) * side; // pixels from the middle of the field
  const deg = (Math.atan(off / (dist * PPY)) * 180) / Math.PI + gauss() * kickSpread(kicker);
  return {
    err: clamp(deg, -AMP, AMP),
    pwr: clamp(dist / K.maxD + gauss() * powerSpread(kicker), 0.4, 0.97)
  };
}

export function updateKick(dt) {
  K.t += dt;
  const y0 = G.losY;
  if (K.kind === 'punt' && K.phase !== 'fly' && K.phase !== 'result') updatePuntRush(dt);
  if (K.phase === 'snap') {
    const p = Math.min(1, K.t / 0.4);
    K.bx = CX;
    K.by = y0 + 0.3 * PPY + (K.spotY - y0 - 0.3 * PPY) * p;
    K.bh = Math.sin(p * Math.PI) * 4;
    if (p >= 1) {
      K.phase = 'aim';
      K.t = 0;
      K.ph0 = Math.random();
      K.by = K.spotY;
      K.bh = 0;
    }
  } else if (K.phase === 'aim') {
    const per = 1.1 + tonight(G.off, ROSTER[G.off].k).acc * 0.011; // accurate kickers sway slower
    K.ang = AMP * Math.sin((K.t / per + K.ph0) * Math.PI * 2);
  } else if (K.phase === 'aimlock') {
    K.ang = K.err;
    if (K.t > 0.35) {
      K.phase = 'power';
      K.t = 0;
    }
  } else if (K.phase === 'power') {
    K.curPwr = tri(K.t / 1.5);
  } else if (K.phase === 'fly') {
    const p = Math.min(1, K.t / K.fdur),
      tr = K.travel * PPY * p;
    K.by = K.spotY - tr;
    K.bx = CX + K.dirx * tr;
    K.bh = Math.sin(p * Math.PI) * (K.free ? 20 + K.travel * 0.9 : 14 + K.travel * 0.5);
    const k = world.recv[4];
    if (K.t < 0.3) k.y -= 28 * dt; // the kicker swings through
    for (const d of world.defs) {
      const ty = y0 - 0.6 * PPY;
      if (d.y < ty) {
        d.y = Math.min(ty, d.y + 55 * dt);
        d.anim += 0.3;
      }
    }
    if (p >= 1) {
      K.phase = 'result';
      K.t = 0;
      if (!K.free) finishKick();
    }
  }
  if (!userOff()) {
    // the computer's kicker stops the arrow nearly straight and the bar near the sweet spot
    if (K.phase === 'aim' && K.t > 0.5) {
      K.plan = puntPlan(); // only punts and kickoffs are kicked on screen by the computer
      K.err = K.plan.err;
      K.phase = 'aimlock';
      K.t = 0;
    } else if (K.phase === 'power' && K.t > 0.9) {
      K.pwr = K.plan.pwr;
      launchKick();
    }
  }
  K.cfY = K.phase === 'fly' || K.phase === 'result' ? K.by : K.spotY;
}

function finishKick() {
  const xp = K.kind === 'xp',
    good = K.res === 'good',
    yd = Math.round(K.dist);
  kicked(ROSTER[G.off].k, xp ? 'xp' : 'fg', good, K.D);
  let title,
    sub,
    cls = '';
  if (good) {
    title = xp ? 'EXTRA POINT GOOD' : 'FIELD GOAL IS GOOD!';
    sub = (xp ? '+1' : '+3') + ' FOR ' + ROSTER[G.off].name + (xp ? '' : '  ' + K.D + ' YD');
    cls = 'td';
    addScore(G.off, xp ? 1 : 3);
    sfx.td();
    if (!G.auto) crowdReact(G.off === 'home', xp ? 0.4 : 0.8);
  } else {
    title = 'NO GOOD';
    cls = 'bad';
    sfx.miss();
    if (!G.auto) crowdReact(G.off !== 'home', 0.6);
    sub = K.res === 'short' ? 'SHORT. KICK TRAVELED ' + yd + ' YD' : 'WIDE ' + (K.res === 'left' ? 'LEFT' : 'RIGHT');
  }
  G.change = { team: other(G.off), losY: START_Y, kickoff: xp || good ? G.off : null }; // the scoring team kicks off
  if (!xp) driveOver(G.off);
  showResult(title, sub, afterKickTag(), cls);
}
