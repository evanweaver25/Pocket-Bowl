/* Lines both teams up for the called play. */
import { pickSpy } from './spy.js';
import { sendWeight } from './archetypes.js';
import { camAt, resetCamera } from './camera.js';
import { $, CX, PPY, TOP_GOAL, W, screenEl } from './constants.js';
import { K, setupKick } from './kicking.js';
import { clearHot, closeHot, resetHot } from './hot.js';
import { resetPumps } from './pump.js';
import { resetMoves } from './moves.js';
import { callName, defLayout, isMan } from './calls.js';
import { PLAYS, formationOf, isKick, LINE, lineUp, playable, tooLong } from './playbook.js';
import { defCall } from './coaches.js';
import { lineUpFor } from './adapt.js';
import { mk, setRoute } from './players.js';
import { ROSTER, coachOf, other, personnel, pickDef, safety } from './roster.js';
import { G, ball, userDef, userOff, world, yardsToGo } from './state.js';

const PRESS = 0.5, // share of his usual cushion a man leaves in press coverage
  EDGE_WAIT = 0.9; // s later the ends of a goal line front come on a pass: there are more of them than blockers

/* The five linemen of the team with the ball, on a line of scrimmage at y0. */
export const lineOf = (team, y0) =>
  LINE.map((dx, i) => {
    const o = mk(team, 'OL', CX + dx, y0 + 0.3 * PPY, ROSTER[team].ol[i]);
    o.hx = o.x;
    o.hy = o.y;
    return o;
  });

const DROP = 2; // yards the computer's quarterback lines up closer on a pass, and then drops back (ai.js)

export function setupPlay() {
  const y0 = G.losY,
    OT = G.off,
    DT = other(G.off),
    form = formationOf(userOff() ? G.form : G.aiForm); // the computer's coach picks its formation
  if (!playable(PLAYS[G.playIdx], form) || tooLong(PLAYS[G.playIdx])) G.playIdx = 1; // e.g. the computer's last run, while your formation has no back
  const pl = lineUp(PLAYS[G.playIdx], form);
  G.flip = userDef();
  G.play = pl;
  K.active = false;
  $('chg').hidden = false;
  if (isKick(pl)) {
    setupKick(pl.kind);
    return;
  }
  callDefense(DT, form);
  const drops = pl.kind === 'pass' && !pl.fake && !userOff(), // not on play action, where it would change the fake
    depth = y0 + pl.qbBack * PPY;
  world.qb = mk(OT, 'QB', CX, drops ? y0 + Math.max(1, pl.qbBack - DROP) * PPY : depth, ROSTER[OT].qb);
  world.qb.dropTo = drops ? depth : 0;
  const five = personnel(OT, form.pos);
  world.recv = pl.players.map((def, i) => {
    const p = mk(OT, 'WR', def.x, y0 + def.back * PPY, five[i]);
    setRoute(p, def.route, def.cont);
    p.handoff = !!def.handoff;
    return p;
  });
  world.offAll = [world.qb, ...world.recv];
  world.oline = lineOf(OT, y0);
  if (pl.side) pullGuards(pl.side);

  const readRun = pl.kind === 'run' && pl.qbRun !== 'draw' ? 0.8 : 1, // the defense reads a run a bit faster
    at = yd => Math.max(4, y0 - yd * PPY);
  world.defs = defLayout(pl, G.pkg, G.call, coachOf(DT)).map(L => {
    const d = mk(DT, L.role, L.x, at(L.yd), L.role === 'S' ? safety(DT, L.ss) : pickDef(DT, L.role, L.n));
    d.homeX = d.x;
    d.homeY = d.y;
    if (L.cover !== undefined) d.cover = world.recv[L.cover];
    if (L.zone)
      d.zone = {
        x: CX + L.zone[0],
        y: Math.max(10, y0 - L.zone[1] * PPY),
        r: L.zone[2]
      };
    if (L.deep) d.deep = { ...L.deep, y: at(L.deep.yd) };
    if (L.lane) d.lane = { x: L.lane, y: y0 + (L.seal ? 0 : PPY), seal: L.seal };
    if (L.press) d.cushion *= PRESS;
    if (L.rush) d.blitz = true; // the outside linebacker who is the fourth rusher in a 3-4
    d.rob = !!L.rob;
    d.ss = !!L.ss;
    d.spare = !!L.spare;
    d.delay = d.react * readRun + (L.edge && pl.kind === 'pass' ? EDGE_WAIT : 0);
    return d;
  });
  lineUpFor(world.defs, y0); // for what the other side keeps running (adapt.js)
  for (const role of G.blitzWho) showBlitz(role, true);
  for (const role of G.fakeWho) showBlitz(role, false);
  pickSpy();
  G.committed = false; // the quarterback has not taken off (defense.js)
  G.handed = false; // the back has not been given the ball yet (sim.js)
  G.faked = false; // play action: the handoff has not been faked yet (sim.js)
  ball.carrier = world.qb;
  ball.flying = false;
  ball.loose = null;
  ball.rcv = null;
  ball.x = world.qb.x;
  ball.y = world.qb.y;
  world.ctrl = world.qb;
  world.qb.crossed = false;
  if (userDef()) {
    // the player runs one defender: start with the linebacker nearest the middle
    const pool = world.defs.filter(d => d.role === 'LB'),
      all = pool.length ? pool : world.defs;
    world.ctrl = all.reduce((a, b) => (Math.abs(b.x - CX) < Math.abs(a.x - CX) ? b : a));
  }
  resetPumps();
  resetHot();
  G.fx = null;
  G.coast = null;
  G.downBall = null;
  G.pickedBy = null;
  resetCamera(camAt(depth)); // framed for where he throws from
  screenEl.dataset.kind = pl.kind;
  screenEl.dataset.side = userDef() ? 'def' : 'off';
  $('pname').textContent = userDef() ? '' : pl.name;
  showDefense();
  resetMoves();
  // TE BLOCK is only offered with a tight end out there, and never carries over from the play before
  screenEl.dataset.te = world.recv.some(p => p.pos === 'TE') ? 'yes' : '';
  $('teblock').setAttribute('aria-pressed', 'false');
}

/* TE BLOCK, before the snap of your pass or play action: every tight end stays in and protects like a sixth lineman,
   runs no route and cannot be thrown to. */
function toggleTeBlock() {
  if (G.mode !== 'pre' || !userOff() || G.play.kind !== 'pass') return;
  const on = $('teblock').getAttribute('aria-pressed') !== 'true';
  $('teblock').setAttribute('aria-pressed', on);
  for (const p of world.recv)
    if (p.pos === 'TE') {
      p.stays = on;
      p.hx = p.x; // where he protects from
      p.hy = p.y;
    }
  closeHot();
  if (G.hot?.r.stays) clearHot(); // he is not running it after all
}
export const initTeBlock = () => $('teblock').addEventListener('click', toggleTeBlock);

/* Showing blitz: one man of this position creeps up to the line. If he is `coming` he goes after the quarterback; if not it is a fake,
   and at the snap he drops to the man or the zone he had all along. The two line up exactly alike, the other safety's help
   included, so that nothing before the snap tells them apart. */
const SLOT = 90, // px from the middle within which a corner counts as inside
  CREEP = {
    LB: { wide: 200, yd: 3 },
    CB: { wide: 72, yd: 4 },
    S: { wide: 56, yd: 4 }
  }, // no further than this from the middle (px), yards off the line
  ELBOW = 14, // px kept between him and a man already standing there
  SLIDE = 0.4; // how much of his usual width the other safety keeps
/* The one to send, or to pretend to: usually the man best suited to it. */
function likeliest(pool) {
  let left = Math.random() * pool.reduce((sum, d) => sum + sendWeight(d), 0);
  return pool.find(d => (left -= sendWeight(d)) < 0) || pool[0];
}
function showBlitz(role, coming) {
  // of the safeties it is always the strong one, so that the other stays deep
  const pool = world.defs.filter(d => d.role === role && !d.blitz && (role !== 'S' || d.ss));
  if (!pool.length) return;
  const slot = role === 'CB' && pool.find(d => Math.abs(d.x - CX) < SLOT), // a corner already inside is the one to send
    d = slot || likeliest(pool);
  d.blitz = coming;
  d.fake = !coming;
  creep(d);
  const spare = coming && d.cover && world.defs.find(o => o.spare && o !== d && !o.blitz);
  if (spare) {
    // the spare linebacker takes the man he leaves
    spare.cover = d.cover;
    spare.zone = null;
    spare.spare = false;
  }
  const deep = role === 'S' && world.defs.find(o => o.role === 'S' && o !== d && o.deep);
  if (!deep) return;
  deep.x = CX + (deep.x - CX) * SLIDE;
  if (coming) {
    // he is on his own back there: the middle, and all of the field that no corner has deep
    let lo = 0,
      hi = W + 1;
    for (const c of world.defs)
      if (c.role === 'CB' && c.deep) c.deep.x < CX ? (lo = Math.max(lo, c.deep.hi)) : (hi = Math.min(hi, c.deep.lo));
    deep.deep = { ...deep.deep, x: CX, lo, hi };
  }
}
/* Only where he stands: his job (homeX, homeY, cover, zone, deep) stays as it was. */
function creep(d) {
  const to = CREEP[d.role],
    side = Math.sign(d.x - CX) || 1,
    y = Math.max(d.y, G.losY - to.yd * PPY); // up, never back
  let wide = Math.min(Math.abs(d.x - CX), to.wide);
  // beside anyone already standing there, not on top of him: nearest the middle first, so one pass finds the gap
  const near = world.defs.filter(o => o !== d && Math.abs(o.y - y) < 2 * PPY).map(o => (o.x - CX) * side);
  for (const at of near.sort((a, b) => a - b)) if (Math.abs(at - wide) < ELBOW) wide = at + ELBOW;
  d.x = CX + side * wide;
  d.y = y;
}

/* A quarterback sweep: both guards leave the line at the snap to get out in front of him. */
function pullGuards(side) {
  for (const [i, dx] of [
    [2 - side, 34],
    [2 + side, 46]
  ]) {
    world.oline[i].hx = CX + side * dx;
    world.oline[i].hy = G.losY - PPY;
  }
}

/* The defense in words, with any blitz on a line of its own. */
export const defenseName = () => callWords(currentCall(), ':');
export const callWords = (d, mark = '') =>
  callName(d) +
  (d.blitz.length ? '\nBLITZ' + mark + ' ' + d.blitz.join('+') : '') +
  (d.fake.length ? '\nFAKE' + mark + ' ' + d.fake.join('+') : '');

/* The defense as it is lined up now, as a call that can be kept or changed. */
export const currentCall = () => ({
  pkg: G.pkg,
  call: G.call,
  blitz: [...G.blitzWho],
  fake: [...G.fakeWho]
});

/* The defense's call under your score, every play: your own always, theirs while OPP ART is on (scout.js). */
export function showDefense() {
  $('pdef').textContent = userDef() || G.scout ? defenseName() : '';
}

/* Roll the dice for the next play: what they mean for the defense depends on the formation the offense then shows. Also
   which way round the offense lines up, settled now so that your play menu shows it. */
export function rollPlay() {
  G.dice = [Math.random(), Math.random(), Math.random(), Math.random()];
  G.mirror = Math.random() < 0.5;
}

/* What the defensive coach goes by: who they have out there, and the down, distance and time. */
function situation(form) {
  const toGo = G.two ? 2 : yardsToGo();
  return {
    wr: form.pos.filter(p => p === 'WR').length,
    toGoal: (G.losY - TOP_GOAL) / PPY,
    short: !G.two && G.down >= 3 && toGo <= 1,
    long: (G.down >= 3 && toGo >= 8) || (G.clockOn && (G.q === 2 || G.q === 4) && G.clock <= LATE)
  };
}
const LATE = 30; // s left in a half when he starts to play for the deep ball

/* The defensive coach's call against this formation, or yours when you have made one. */
function callDefense(side, form) {
  const call =
    ((userDef() || G.only === 'off') && G.defPick) || // in the offense test you may call theirs too
    defCall(coachOf(side), situation(form), G.dice, ROSTER[side].def);
  G.pkg = call.pkg;
  G.call = call.call;
  G.coverage = isMan(call.call) ? 'man' : 'zone';
  G.blitzWho = [...call.blitz];
  G.fakeWho = [...(call.fake || [])]; // a call saved before there were fakes has none
}
