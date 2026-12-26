/* A player off his feet: lunging, falling or on the ground. The same blocks he is built from standing (render.js drawBody), each
   sliding from its place on a man upright to its place on one stretched out along (dx, dy). */
import { ROSTER } from './roster.js';

const SKIN = '#e2b38a';
/* [along, across] of each block when he is flat, [x, y] when he stands, and its size */
const PARTS = {
  legs: [
    { flat: [-7, -2], up: [-1, 4], w: 3, h: 3 },
    { flat: [-7, 2], up: [2, 4], w: 3, h: 3 }
  ],
  hips: { flat: [-3, 0], up: [0, 1], w: 5, h: 5 },
  chest: { flat: [1, 0], up: [0, -1], w: 7, h: 5 },
  head: { flat: [6, 0], up: [0, -4], w: 5, h: 4 },
  arms: [
    { flat: [9, -3], up: [-4, 0], w: 2, h: 3 },
    { flat: [9, 3], up: [4, 0], w: 2, h: 3 }
  ],
  tucked: [
    { flat: [2, -4], up: [-4, 0], w: 2, h: 3 },
    { flat: [2, 4], up: [4, 0], w: 2, h: 3 }
  ]
};
export function drawFallen(ctx, p, x, y, { k, dx, dy, arms, air }, hasBall) {
  const kit = ROSTER[p.team].kit,
    home = p.team === 'home',
    lift = air ? 3 : 2 * (1 - k),
    flat = 0.85; // the field is seen from a little behind
  const put = (color, { flat: [a, c], up, w, h }, ox = 0, oy = 0) => {
    const fx = dx * a - dy * c,
      fy = (dy * a + dx * c) * flat + 2;
    ctx.fillStyle = color;
    ctx.fillRect(
      Math.round(x + up[0] + (fx - up[0]) * k - w / 2) + ox,
      Math.round(y + up[1] + (fy - up[1]) * k - h / 2 - lift) + oy,
      w,
      h
    );
  };
  ctx.fillStyle = 'rgba(0,0,0,.3)';
  const long = 4 + 5 * Math.abs(dx) * k;
  ctx.fillRect(Math.round(x - long), y + 4, Math.round(long * 2), 2 + Math.round(2 * Math.abs(dy) * k));
  for (const leg of PARTS.legs) put(home ? '#f3f3f3' : '#cfd4de', leg);
  const limbs = arms ? PARTS.arms : PARTS.tucked;
  put(kit.main, PARTS.hips);
  if (!arms) for (const a of limbs) put(SKIN, a);
  put(kit.main, PARTS.chest);
  put(kit.trim, { ...PARTS.chest, flat: [-1, 0], w: Math.abs(dx) > 0.6 ? 1 : 5, h: Math.abs(dx) > 0.6 ? 5 : 1 });
  if (arms) for (const a of limbs) put(SKIN, a);
  put(kit.dark, PARTS.head);
  put(home ? '#ffffff' : '#e6e9f0', { ...PARTS.head, w: 3, h: 1 }, 0, -1);
  if (hasBall) {
    const b = { flat: [3, 5], up: [4, -1], w: 3, h: 3 };
    put('#7a4a1e', b);
    put('#fff', { ...b, w: 1, h: 1 });
  }
}
