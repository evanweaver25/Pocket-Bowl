/* The camera. The picture is wide and short, so it is set for what the moment needs: close on offense, further back on defense before the snap
   (so you can see your men and pick one) and for kicks. From the snap on defense it closes in on your man. During a play it backs off or pans as far as it must to keep in view the man you control, your receivers while
   you look for one, the spot you are aiming at, and where a pass is coming down. At zoom 1 the field is as wide as its window; below that the
   sidelines show. G.cam is the edge of the field at the top of the picture (the bottom, when it is mirrored), G.camX the one at its
   left, and G.zoom how close it is. */
import { H, PAD, PPY, W, WORLD_H, clamp } from './constants.js';
import { K } from './kicking.js';
import { aimTarget } from './passing.js';
import { G, ball, userDef, userOff, world } from './state.js';
import { CROP } from './view.js';

const ZOOM = { offense: 1, defense: 0.8, mine: 1.25, kick: 0.5, ret: 0.62, least: 0.6 }; // the player's own setting (G.view) multiplies these
const FAR = 0.35, // on defense it backs off as far as this to hold you, the quarterback and the deepest receiver
  DEEP = 6 * PPY; // past the line, where your man counts as playing deep (a safety always does)
const IN = 2.2, // how quickly it closes in, and backs off: it closes in gently, but what you need to see comes up at once
  OUT = 7,
  BEHIND = 0.24, // share of the picture behind the ball on offense; all the rest is upfield
  ABOVE = 0.15, // and above it on your defense, which faces up the screen: the rest is your men and the field they defend
  INSIDE = 0.1, // a kick in the air stays at least this share of the picture inside it
  ROOM = 18; // px of field kept clear around whatever has to be in view

/* How much of the field's length is in the picture, px. */
export const seen = (zoom = G.zoom) => H / zoom;

const zoomFor = what => ZOOM[what] * G.view;
const usual = () => zoomFor(G.flip ? 'defense' : 'offense');
const middle = w => (W - w) / 2;
const panX = (x, w) => (w >= W ? middle(w) : clamp(x, 0, W - w));

/* A cut to a new spot. `what` is one of the ZOOM settings. */
export function resetCamera(y, what) {
  G.zoom = what ? zoomFor(what) : usual();
  G.cam = y;
  G.camX = middle(W / G.zoom);
}
/* Where the picture starts with the ball at y. */
export const camAt = (y, zoom = usual()) => {
  const h = seen(zoom);
  return clamp(G.flip ? y - (1 - ABOVE) * h : y - (1 - BEHIND) * h, -PAD, WORLD_H - h + PAD);
};

const throwing = () => userOff() && G.play.kind === 'pass' && ball.carrier === world.qb && !world.qb.crossed;

/* Everything that has to be in the picture besides the ball. */
function mustSee(f) {
  const list = [];
  if (G.mode !== 'live') return list;
  if (throwing()) {
    const aim = aimTarget(),
      far = f.y - seen(zoomFor('least')) * (1 - BEHIND) + ROOM; // as deep as fits with the quarterback still in it
    for (const r of world.recv) if (r.y < f.y) list.push({ x: r.x, y: Math.max(far, r.y) });
    if (aim) list.push({ x: aim.tx, y: aim.ty });
  }
  if (ball.flying) list.push({ x: ball.tx, y: ball.ty });
  if (world.ctrl && (userDef() || userOff())) list.push(world.ctrl);
  if (userDef() && passLook() && playsDeep(world.ctrl))
    list.push(
      world.qb,
      world.recv.reduce((a, b) => (b.y < a.y ? b : a))
    ); // the offense attacks up the field here, so the deepest has the least y
  return list;
}
const passLook = () => ball.carrier === world.qb && !ball.flying && !world.qb.crossed;
const playsDeep = d => !!d && (d.role === 'S' || G.losY - d.y >= DEEP);
/* Your defender, while he is the one the picture is built around. */
const myMan = () =>
  G.mode === 'live' && userDef() && (G.play.kind === 'pass' || G.play.kind === 'run') ? world.ctrl : null;

/* The start of a window of length `size` that begins at `at` unless it has to move to hold lo..hi. */
const hold = (at, size, lo, hi, room) => Math.min(Math.max(at, hi + room - size), lo - room);

function zoomTo(want, f, dt) {
  const was = G.zoom;
  G.zoom += (want - was) * Math.min(1, dt * (want < was ? OUT : IN));
  if (Math.abs(want - G.zoom) < 0.002) G.zoom = want;
  // zoom about the ball, so it stays put on the screen while the picture changes around it
  G.cam += (f.y - G.cam) * (1 - was / G.zoom);
  G.camX += (f.x - G.camX) * (1 - was / G.zoom);
}

function followPlay(f, dt) {
  const also = mustSee(f),
    xs = [f.x, ...also.map(p => p.x)],
    ys = [f.y, ...also.map(p => p.y)],
    x0 = Math.max(0, Math.min(...xs) - ROOM),
    x1 = Math.min(W, Math.max(...xs) + ROOM),
    y0 = Math.min(...ys),
    y1 = Math.max(...ys),
    mine = myMan(),
    top = mine ? zoomFor('mine') : usual(),
    least = mine ? FAR : zoomFor('least');
  zoomTo(clamp(Math.min(top, W / (x1 - x0), H / (y1 - y0 + 2 * ROOM)), Math.min(top, least), top), f, dt);

  const w = W / G.zoom,
    h = seen(),
    base = mine ? mine.y - h / 2 : camAt(f.y, G.zoom), // your man in the middle, unless something else has to be in view
    mid = mine ? mine.x : f.x,
    edge = CROP / G.zoom, // hidden past the edge of the window
    start = also.length ? hold(base, h, y0, y1, ROOM * 0.8 + edge) : base,
    k = Math.min(1, dt * 5);
  G.cam += (clamp(start, -PAD, WORLD_H - h + PAD) - G.cam) * k;
  G.camX = panX(G.camX + (hold(mid - w / 2, w, x0, x1, 0) - G.camX) * k, w);
}

/* A kick, and a punt or kickoff in the air: from further back. */
function followKick(f, dt) {
  zoomTo(zoomFor(K.active ? 'kick' : 'ret'), f, dt);
  const h = seen();
  let target;
  if (K.active) target = Math.max(-60, Math.min(kickCam(), K.cfY - h * (G.flip ? 0.5 : 0.45)));
  else {
    // look ahead toward the landing ring so the player can see where it is coming down
    const u = Math.min(1, ball.t / 1.0),
      s = u * u * (3 - 2 * u),
      y = ball.y + (ball.ty - ball.y) * 0.65 * s,
      q = ball.q0 + (0.5 - ball.q0) * s;
    target = clamp(G.flip ? y - (1 - q) * h : y - q * h, -PAD, WORLD_H - h + PAD);
  }
  G.cam += (target - G.cam) * Math.min(1, dt * 5);
  if (!K.active) G.cam = clamp(G.cam, ball.y - h * (1 - INSIDE), ball.y - h * INSIDE); // however far ahead it looks, never past the ball
  G.camX = middle(W / G.zoom);
}
/* The kicker near the bottom of the picture, or near the top when the kick comes down the screen. */
export const kickCam = (h = seen(zoomFor('kick'))) => (G.flip ? K.spotY - h * 0.75 : Math.max(-60, K.spotY - h + 34));

export function updateCamera(dt) {
  if ((G.mode === 'dead' || G.mode === 'pat') && !K.active && !G.roam) return; // the play is over: the view holds while you read how it ended
  const f = ball.flying || ball.loose ? ball : G.downBall || ball.carrier || (G.mode === 'dead' ? ball : world.qb); // it stays on a free ball, and where a play ended
  if (K.active || (G.play && G.play.kind === 'ret' && ball.flying && ball.q0 !== undefined)) followKick(f, dt);
  else followPlay(f, dt);
}
