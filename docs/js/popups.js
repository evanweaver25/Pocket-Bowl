/* Small words that pop up over a player when something happens to him: they float up a little, follow him and fade, each
   moving its own way (popfx.js). Gold is good for the player's team, red is bad. They are drawing only: nothing in a play reads them, and a simulated game makes none. */
import { FONT, H, TOP_GOAL, W, clamp, ctx } from './constants.js';
import { calm } from './moments.js';
import { drawEffect, drawWord } from './popfx.js';
import { hurried } from './passing.js';
import { JUKE_COST } from './players.js';
import { G, ball, userDef, userOff, world } from './state.js';
import { CROP, overPicture } from './view.js';

/* rank: a player shows one word at a time, and the bigger moment wins. good: whether it is good for the team of the man it is over.
   tells: it would give away who has the ball, so it stays hidden while your own defender is fooled by a fake.
   once: once a play. */
const KINDS = {
  confused: { text: 'CONFUSED', rank: 1, good: false },
  fooled: { text: 'FOOLED', rank: 3, good: false },
  hurried: { text: 'HURRIED', rank: 2, good: false, tells: true },
  tired: { text: 'TIRED', rank: 3, good: false, once: true },
  broken: { text: 'BROKEN TACKLE', rank: 4, good: true, tells: true },
  stiffArm: { text: 'STIFF ARM!', rank: 4, good: true, tells: true },
  whiff: { text: 'WHIFF', rank: 5.5, good: false, tells: true },
  juked: { text: 'JUKED!', rank: 4, good: false, tells: true },
  stride: { text: 'IN STRIDE', rank: 1, good: true },
  slowed: { text: 'OFF BALANCE', rank: 1, good: false },
  first: { text: 'FIRST DOWN', rank: 5, good: true, once: true },
  dropped: { text: 'DROPPED', rank: 6, good: false },
  tough: { text: 'WHAT A CATCH!', rank: 6, good: true },
  brokenUp: { text: 'BROKEN UP', rank: 6, good: true },
  batted: { text: 'BATTED', rank: 6, good: true },
  hit: { text: 'BIG HIT', rank: 7, good: true },
  sack: { text: 'SACK!', rank: 8, good: true },
  picked: { text: 'PICKED!', rank: 9, good: true },
  fumble: { text: 'FUMBLE!', rank: 9, good: false },
  gotIt: { text: 'GOT IT', rank: 10, good: true }
};
const LIFE = 1.1, // s, the last FADE of them fading out
  FADE = 0.4,
  RISE = 6; // px it floats up
export const NEXT = 0.8; // s after one word before the one that answers it (a fumble, then who has the ball)
/* Sizes are px of the picture, not of the field, so a word is as big at any zoom. 16/3 paints the font's 8 dots on whole canvas pixels. */
const SIZE = 16 / 3,
  DOT = SIZE / 8,
  HEAD = 9, // px of the field from a player's middle to clear his head, and to clear a receiver's number as well
  NUMBER = 16,
  GAP = 1.5; // between two words

export const clearPops = () => (G.pops = { list: [], done: new Set() });
clearPops();

/* Your own man has bought a fake: on your screen the ball is with the back (render.js). */
export const fakedOut = () => {
  const d = world.ctrl;
  return G.mode === 'live' && userDef() && !!d && d.fooled > 0 && ball.carrier === world.qb;
};

/* Put a word over player p, `wait` seconds from now. */
export function pop(p, kind, wait = 0) {
  const k = KINDS[kind],
    { list, done } = G.pops;
  if (G.sim || !p || (k.once && done.has(kind)) || (k.tells && fakedOut())) return;
  if (wait) {
    list.push({ p, kind, t: -wait });
    return;
  }
  const now = list.find(o => o.p === p && o.t >= 0);
  if (now) {
    const fading = now.t > LIFE - FADE;
    if (!fading && (now.kind === kind || KINDS[now.kind].rank > k.rank)) return;
    list.splice(list.indexOf(now), 1);
  }
  list.push({ p, kind, t: 0 });
  if (k.once) done.add(kind);
}

/* A play-action fake worked on him. Only you, on offense, are told, and not about the defensive line: they bite the most and it matters least. */
export const popFooled = d => userOff() && d.role !== 'DL' && pop(d, 'confused');

/* Your fake blitz worked on their quarterback: he threw without finding the man who dropped out. */
export const popRead = q => userDef() && pop(q, 'fooled');

/* What can be seen from the state of a live play, looked at every frame. One that loses out to a bigger word tries again. */
function watch() {
  const c = ball.carrier,
    q = world.qb;
  if (!c || ball.flying) return;
  if (c === q && G.play.kind === 'pass' && !q.crossed) {
    const faking = userDef() && G.play.fake && !G.faked && G.t < 0.75; // still looks like a run
    if (hurried(q) && q.trait !== 'ice' && !faking && !fakedOut()) {
      const up = G.pops.list.find(o => o.p === q && o.kind === 'hurried');
      if (up)
        up.t = Math.min(up.t, LIFE - FADE); // it stays for as long as he is
      else pop(q, 'hurried');
    }
    return;
  }
  if (c.y <= G.fdY && G.fdY > TOP_GOAL) pop(c, 'first');
  if (c.stam < JUKE_COST) pop(c, 'tired'); // too tired for another side step
}

export function tickPops(dt) {
  const P = G.pops;
  for (const o of P.list) {
    const waiting = o.t < 0;
    o.t += dt;
    if (o.t >= 0) o.age = (o.age || 0) + dt; // how long it has been moving: o.t is held back while a word stays up
    if (waiting && o.t >= 0) for (const x of P.list) if (x !== o && x.p === o.p && x.t >= 0) x.t = LIFE; // its turn
  }
  if (P.list.length) P.list = P.list.filter(o => o.t < LIFE && !(o.kind === 'hurried' && G.mode !== 'live')); // the pressure ends with the play
  if (G.mode === 'live') watch();
}

const hits = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
/* The nearest free place for a word: straight up past whatever is in the way, or down when there is no room over it. */
function settle(box, taken, top, bottom) {
  const start = clamp(box.y, top, bottom);
  for (const dir of [-1, 1]) {
    box.y = start;
    for (let i = 0; i <= taken.length; i++) {
      const b = taken.find(o => hits(box, o));
      if (!b) return;
      box.y = dir < 0 ? b.y - box.h - GAP : b.y + b.h + GAP;
      if (box.y < top || box.y > bottom) break;
    }
  }
  box.y = start;
}

/* A word in the game's lettering, outlined so it reads on any ground. x and y are its top left on the picture. */
function word(text, x, y, color) {
  const px = v => Math.round(v / DOT) * DOT;
  x = px(x);
  y = px(y);
  ctx.fillStyle = '#0a0e15';
  for (const dx of [-DOT, 0, DOT]) for (const dy of [-DOT, 0, DOT]) if (dx || dy) ctx.fillText(text, x + dx, y + dy);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}
function lettering() {
  ctx.font = SIZE + 'px ' + FONT;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
}

/* The archetypes, short, over everyone who has one, while the TYPES button has them shown: before the snap and through
   the play. Returns their boxes so the words stay clear of them. */
export function drawTypes(spot, numbers) {
  const boxes = [];
  if (!(G.mode === 'pre' || G.mode === 'live') || !G.types) return boxes;
  ctx.save();
  lettering();
  const h = SIZE + 2 * DOT;
  for (const p of [world.qb, ...world.recv, ...world.defs]) {
    if (!p.type) continue;
    const at = spot(p.x, p.y),
      w = ctx.measureText(p.type).width + 2 * DOT,
      over = (numbers.length && world.recv.includes(p) ? NUMBER : HEAD) * G.zoom,
      box = { x: at.x - w / 2, y: at.y - over - h, w, h };
    if (box.x < CROP || box.x + w > W - CROP || box.y < 0 || box.y > H - h) continue; // he is out of the picture
    settle(box, [...numbers, ...boxes], 2, H - h - 2);
    boxes.push(box);
    word(p.type, box.x + DOT, box.y + DOT, '#9fe3ff');
  }
  ctx.restore();
  return boxes;
}

/* `spot` turns a place on the field into one on the picture; `numbers` are the boxes of the receivers' numbers on the picture,
   and `types` those of the archetype tags. */
export function drawPops(spot, numbers, types = []) {
  const list = G.pops.list.filter(o => o.t >= 0);
  if (!list.length || (G.moments.party && G.bannerIn === null)) return; // the touchdown band has the picture
  ctx.save();
  lettering();
  const taken = [...numbers, ...types, ...overPicture()],
    edge = CROP + 2,
    h = SIZE + 2 * DOT;
  list.sort((a, b) => KINDS[b.kind].rank - KINDS[a.kind].rank);
  for (const o of list) {
    const { text } = KINDS[o.kind],
      at = spot(o.p.x, o.p.y),
      w = ctx.measureText(text).width + 2 * DOT,
      rise = calm.matches ? 0 : RISE * (1 - (1 - o.t / LIFE) ** 2),
      over = (numbers.length && world.recv.includes(o.p) ? NUMBER : HEAD) * G.zoom,
      box = { x: clamp(at.x - w / 2, edge, W - edge - w), y: at.y - over - rise - h, w, h };
    settle(box, taken, edge, H - edge - h);
    taken.push(box);
    o.box = box;
  }
  ctx.restore();
  // every effect goes under every word; then the words, the biggest moment on top
  for (const draw of [drawEffect, drawWord])
    for (const o of [...list].reverse()) {
      const { text, good } = KINDS[o.kind];
      draw(
        o.kind,
        (o.p.team === 'home') === good,
        text,
        o.box.x + o.box.w / 2,
        o.box.y + o.box.h / 2,
        DOT,
        o.age || 0,
        clamp((LIFE - o.t) / FADE, 0, 1)
      );
    }
}
