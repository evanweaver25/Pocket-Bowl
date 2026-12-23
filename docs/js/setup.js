/* Lines both teams up for the called play. */
import { sendWeight } from './archetypes.js';
import { camAt, resetCamera } from './camera.js';
import { $, CX, PPY, W, screenEl } from './constants.js';
import { K, setupKick } from './kicking.js';
import { resetMoves } from './moves.js';
import { ALIGNS, ALIGN_NAMES, PLAYS, defLayout, formationOf, isKick, lineUp, playable, tooLong } from './playbook.js';
import { defCall } from './coaches.js';
import { mk, setRoute } from './players.js';
import { ROSTER, coachOf, other, personnel, pickDef } from './roster.js';
import { G, ball, userDef, userOff, world } from './state.js';

export function setupPlay() {
  const y0 = G.losY,
    cx = W / 2,
    OT = G.off,
    DT = other(G.off),
    form = formationOf(userOff() ? G.form : G.aiForm); // the computer's coach picks its formation
  if (!playable(PLAYS[G.playIdx], form) || tooLong(PLAYS[G.playIdx])) G.playIdx = 1; // e.g. the computer's last run, while your formation has no back
  const pl = lineUp(PLAYS[G.playIdx], form);
  G.flip = userDef();
  G.play = pl;
  K.active = false;
  $('chg').hidden = false;
  $('chgw').textContent = userDef() ? 'CALL' : 'PLAY';
  if (isKick(pl)) {
    setupKick(pl.kind);
    return;
  }
  callDefense(DT, form);
  world.qb = mk(OT, 'QB', cx, y0 + pl.qbBack * PPY, ROSTER[OT].qb);
  const five = personnel(OT, form.pos);
  world.recv = pl.players.map((def, i) => {
    const p = mk(OT, 'WR', def.x, y0 + def.back * PPY, five[i]);
    setRoute(p, def.route, def.cont);
    p.handoff = !!def.handoff;
    return p;
  });
  world.offAll = [world.qb, ...world.recv];
  world.oline = [-22, -11, 0, 11, 22].map((dx, i) => {
    const o = mk(OT, 'OL', cx + dx, y0 + 0.3 * PPY, ROSTER[OT].ol[i]);
    o.hx = o.x;
    o.hy = o.y;
    return o;
  });
  if (pl.side) pullGuards(pl.side);

  const readRun = pl.kind === 'run' && pl.qbRun !== 'draw' ? 0.8 : 1; // the defense reads a run a bit faster
  const cov = G.coverage,
    used = { DL: 0, CB: 0, S: 0 };
  world.defs = defLayout(pl, G.align).map(L => {
    const d = mk(DT, L.role, L.x, Math.max(4, y0 - L.yd * PPY), pickDef(DT, L.role, L.depth ?? used[L.role]++));
    d.homeX = d.x;
    d.homeY = d.y;
    if (L.cover !== undefined) d.cover = world.recv[L.cover];
    if (L.rush && cov === 'man') d.blitz = true; // the extra 3-4 linebacker is the fourth rusher in man
    d.delay = d.react * readRun;
    return d;
  });
  if (cov === 'zone') {
    // corners and linebackers each take a zone, left to right
    const Z = ALIGNS[G.align].zones;
    for (const role of ['LB', 'CB', 'ALL']) {
      const ds = world.defs
        .filter(d => (role === 'ALL' ? d.role === 'LB' || d.role === 'CB' : d.role === role))
        .sort((a, b) => a.x - b.x);
      (Z[role] || []).forEach(([dx, yd, r], k) => {
        if (ds[k]) ds[k].zone = { x: cx + dx, y: y0 - yd * PPY, r };
      });
    }
  }
  for (const role of G.blitzWho) showBlitz(role, true);
  for (const role of G.fakeWho) showBlitz(role, false);
  G.committed = false; // the quarterback has not taken off (defense.js)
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
    world.ctrl = all.reduce((a, b) => (Math.abs(b.x - cx) < Math.abs(a.x - cx) ? b : a));
  }
  G.fx = null;
  G.downBall = null;
  G.pickedBy = null;
  resetCamera(camAt(world.qb.y));
  screenEl.dataset.kind = pl.kind;
  screenEl.dataset.side = userDef() ? 'def' : 'off';
  $('pname').textContent = userDef() ? ROSTER.away.name + ' BALL' : 'PLAY: ' + pl.name;
  showDefense();
  resetMoves();
}

/* Showing blitz: one man of this position creeps up to the line. If he is `coming` he goes after the quarterback; if not it is a fake,
   and at the snap he drops to the man or the zone he had all along. The two line up exactly alike, the other safety's help
   included, so that nothing before the snap tells them apart. */
const SLOT = 90, // px from the middle within which a corner counts as inside
  CREEP = { LB: { wide: 200, yd: 3 }, CB: { wide: 72, yd: 4 }, S: { wide: 56, yd: 4 } }, // no further than this from the middle (px), yards off the line
  ELBOW = 14, // px kept between him and a man already standing there
  SLIDE = 0.4; // how much of his usual width the other safety keeps
/* The one to send, or to pretend to: usually the man best suited to it. */
function likeliest(pool) {
  let left = Math.random() * pool.reduce((sum, d) => sum + sendWeight(d), 0);
  return pool.find(d => (left -= sendWeight(d)) < 0) || pool[0];
}
function showBlitz(role, coming) {
  const pool = world.defs.filter(d => d.role === role && !d.blitz);
  if (!pool.length) return;
  const slot = role === 'CB' && pool.find(d => Math.abs(d.x - CX) < SLOT), // a corner already inside is the one to send
    d = slot || likeliest(pool);
  d.blitz = coming;
  d.fake = !coming;
  creep(d);
  const deep = role === 'S' && world.defs.find(o => o.role === 'S' && o !== d);
  if (!deep) return;
  deep.x = CX + (deep.x - CX) * SLIDE;
  if (coming) {
    // he is on his own back there: the deep middle, and the whole width of the field (defense.js)
    deep.single = true;
    deep.homeX = CX;
  }
}
/* Only where he stands: his job (homeX, homeY, cover, zone) stays as it was. */
function creep(d) {
  const to = CREEP[d.role],
    side = Math.sign(d.x - CX) || 1,
    y = Math.max(4, G.losY - to.yd * PPY);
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
export const defenseName = () =>
  ALIGN_NAMES[G.align] +
  (G.coverage === 'zone' ? ' ZONE' : ' MAN') +
  (G.blitzWho.length ? '\nBLITZ: ' + G.blitzWho.join('+') : '') +
  (G.fakeWho.length ? '\nFAKE: ' + G.fakeWho.join('+') : '');

/* The defense's call in the top left, every play: your own always, theirs while OPP ART is on (scout.js). In the strip
   before the snap, on its own after it. */
export function showDefense() {
  const text = userDef() || G.scout ? 'DEF: ' + defenseName() : '';
  $('pdef').textContent = text;
  $('dline').textContent = text;
}

/* Roll the dice for the next play: what they mean for the defense depends on the formation the offense then shows. Also
   which way round the offense lines up, settled now so that your play menu shows it. */
export function rollPlay() {
  G.dice = [Math.random(), Math.random(), Math.random(), Math.random()];
  G.mirror = Math.random() < 0.5;
}

/* The defensive coach's call against this formation, or yours when you have made one. */
function callDefense(side, form) {
  const wr = form.pos.filter(p => p === 'WR').length,
    call =
      ((userDef() || G.only === 'off') && G.defPick) || // in the offense test you may call theirs too
      defCall(coachOf(side), wr, G.dice, ROSTER[side].def);
  G.align = call.align;
  G.coverage = call.coverage;
  G.blitzWho = [...call.blitz];
  G.fakeWho = [...(call.fake || [])]; // a call saved before there were fakes has none
}
