/* The big moments, drawn while the field holds after a play: a shake on big hits, sacks and fumbles, a touchdown
   celebration, and the chains moving on a first down. They live inside the pause that is there anyway, so they never add to
   the wait; a tap ends them, and the next play clears them. */
import { FONT, H, W, clamp, ctx } from './constants.js';
import { drawBody, upright } from './render.js';
import { ROSTER } from './roster.js';
import { G } from './state.js';

// people who ask their device for less motion get the words and colors without the movement
export const calm = matchMedia('(prefers-reduced-motion: reduce)');

const SHAKES = { hit: [2, 0.22], sack: [3, 0.32], fumble: [3, 0.5] }; // size (px) and length (s)
const CHAIN_WAIT = 0.35, // s the play is left alone before the chains move
  CHAIN_TIME = 0.7,
  CHAIN_HOLD = 0.5;
const PARTY_WAIT = 0.45, // with the banner (BANNER_WAIT)
  BAND = 118; // height of the touchdown band, px
export const MOMENT_TAP = 0.5; // s before a tap can end them, so a thumb still coming off the stick does not

const none = () => ({ shake: null, party: null, chain: null });
export const clearMoments = () => (G.moments = none());
clearMoments();

export function shake(kind) {
  if (G.sim || calm.matches) return;
  const [size, dur] = SHAKES[kind];
  G.moments.shake = { size, dur };
}

/* How far the picture is off this frame. The sides crop 3 px, so it never shows an edge. */
export function shakeOffset() {
  const s = G.moments.shake;
  if (!s || G.mode !== 'dead' || G.deadT >= s.dur) return { x: 0, y: 0 };
  const k = s.size * (1 - G.deadT / s.dur),
    n = Math.floor(G.deadT * 40);
  return { x: Math.round(k * (n % 2 ? 1 : -1)), y: Math.round(k * [1, -1, 0][n % 3]) };
}

/* The yellow line walks from the old marker to the new one. */
export function moveChains(from, to) {
  if (!G.sim) G.moments.chain = { from, to };
}
const chainAt = () => {
  const c = G.moments.chain,
    k = calm.matches ? 1 : clamp((G.deadT - CHAIN_WAIT) / CHAIN_TIME, 0, 1);
  return c.from + (c.to - c.from) * k * k * (3 - 2 * k);
};
/* Where the first down line is drawn: on its way, while the chains are moving. */
export const firstDownY = () => (G.moments.chain && G.mode === 'dead' ? chainAt() : G.fdY);

/* The two marker poles, the ground gained and the call. */
export function drawChains(cy) {
  const c = G.moments.chain;
  if (!c || G.mode !== 'dead' || G.deadT < CHAIN_WAIT) return;
  const t = G.deadT - CHAIN_WAIT;
  if (t > CHAIN_TIME + CHAIN_HOLD) return;
  const y = Math.round(chainAt() - cy),
    from = Math.round(c.from - cy);
  ctx.fillStyle = 'rgba(255,210,63,.16)';
  ctx.fillRect(0, y, W, Math.max(0, from - y));
  if (!calm.matches) {
    // chevrons running upfield behind the line
    ctx.fillStyle = 'rgba(255,210,63,.7)';
    for (let i = 0; i < 3; i++) {
      const top = y + 14 + i * 13 + (Math.floor(t * 18) % 3) * 2;
      if (top > from + 10) continue;
      for (const x of [58, W - 58])
        for (let k = 0; k < 7; k++) {
          ctx.fillRect(x - k - 1, top + k, 3, 2);
          ctx.fillRect(x + k - 1, top + k, 3, 2);
        }
    }
  }
  for (const x of [9, W - 10])
    upright(y, () => {
      ctx.fillStyle = '#0a0e15';
      ctx.fillRect(x - 6, y - 27, 13, 13);
      ctx.fillRect(x - 2, y - 15, 5, 17);
      ctx.fillStyle = '#ff7a1a';
      ctx.fillRect(x - 5, y - 26, 11, 11);
      ctx.fillRect(x - 1, y - 14, 3, 15);
      ctx.fillStyle = '#0a0e15';
      ctx.fillRect(x - 3, y - 23, 1, 5); // the 10 on the marker
      ctx.fillRect(x, y - 23, 3, 5);
      ctx.fillStyle = '#ff7a1a';
      ctx.fillRect(x + 1, y - 22, 1, 3);
    });
}

/* Touchdown: his team's colors come across the field with the scorer jumping in front of them. */
export function celebrate(p, side, how) {
  if (G.sim) return;
  const { main, trim } = ROSTER[side].kit,
    colors = [main, trim, '#ffd23f', '#ffffff'];
  G.moments.party = {
    p,
    side,
    how,
    wait: PARTY_WAIT,
    bits: Array.from({ length: calm.matches ? 0 : 46 }, (_, i) => ({
      x: Math.random() * W,
      y: -Math.random() * H * 0.9,
      v: 120 + Math.random() * 130,
      sway: Math.random() * 6,
      color: colors[i % colors.length]
    }))
  };
}

/* Drawn last and never mirrored. */
export function drawParty() {
  const m = G.moments.party,
    t = m ? G.deadT - m.wait : 0;
  if (!m || G.mode !== 'dead' || t < 0) return;
  const { kit } = ROSTER[m.side],
    slide = calm.matches ? 1 : clamp(t / 0.22, 0, 1),
    k = (H * 0.5) / BAND, // the band takes the lower half, under the banner
    wide = W / k,
    top = (H * 0.46) / k;
  ctx.save();
  ctx.translate(Math.round(-W * (1 - slide)), 0);
  ctx.scale(k, k);
  ctx.fillStyle = '#0a0e15';
  ctx.fillRect(0, top - 4, wide, BAND + 8);
  ctx.fillStyle = kit.dark;
  ctx.fillRect(0, top, wide, BAND);
  ctx.fillStyle = kit.main;
  for (let i = 0; i < wide / 46 + 3; i++) {
    // slanted stripes running across the band
    const x = ((i * 46 + Math.floor(calm.matches ? 0 : t * 60)) % (wide + 138)) - 60;
    ctx.beginPath();
    ctx.moveTo(x + 24, top);
    ctx.lineTo(x + 46, top);
    ctx.lineTo(x + 22, top + BAND);
    ctx.lineTo(x, top + BAND);
    ctx.fill();
  }
  // his name on a plate, so it reads on any colors
  ctx.fillStyle = 'rgba(10,14,21,.86)';
  ctx.fillRect(92, top + 24, wide - 92, 70);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#f3f0e2';
  ctx.font = '8px ' + FONT;
  ctx.fillText('#' + m.p.no + ' ' + m.p.first, 100, top + 39);
  ctx.fillText(m.how, 100, top + 80);
  ctx.fillStyle = '#ffd23f';
  ctx.font = '14px ' + FONT;
  ctx.fillText(m.p.name, 100, top + 59, wide - 106);
  // the scorer, six times life size, hopping with the ball
  const hop = calm.matches ? 0 : Math.abs(Math.sin(t * 7)) * 3;
  ctx.translate(46, top + BAND - 40);
  ctx.scale(6, 6);
  drawBody({ team: m.side, role: 'WR', anim: Math.floor(t * 6), jump: 0 }, 0, -Math.round(hop), {
    front: true,
    hasBall: true
  });
  ctx.restore();
  for (const b of m.bits) {
    const y = b.y + b.v * t;
    if (y < 0 || y > H) continue;
    ctx.fillStyle = b.color;
    ctx.fillRect(
      Math.round(b.x + Math.sin(t * 5 + b.sway) * 5),
      Math.round(y),
      3,
      Math.floor(t * 9 + b.sway) % 2 ? 3 : 2
    );
  }
}
