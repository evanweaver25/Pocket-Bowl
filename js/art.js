/* Play art: route lines, defensive assignment art and the cards in the play menu. */
import * as pixel from './pixel.js';
import { ROSTER } from './roster.js';
import { CX, PPY, W, clamp, ctx } from './constants.js';
import { defLayout } from './calls.js';
import { LINE, isKick } from './playbook.js';
import { overall } from './overall.js';
import { INITIALS_WIDE, drawTiered } from './render.js';
import { tonight } from './traits.js';
import { G, world } from './state.js';

function strokeRoute(c, pts, o) {
  const q = pts.filter((p, i) => i === 0 || Math.hypot(p.x - pts[i - 1].x, p.y - pts[i - 1].y) > 0.5);
  if (q.length < 2) return;
  if (o.pixel) return pixel.route(c, q, o); // the play card; on the field the lines stay smooth
  c.save();
  c.strokeStyle = c.fillStyle = o.color;
  c.lineWidth = o.w;
  c.lineJoin = 'round';
  c.setLineDash(o.dash || []);
  c.beginPath();
  c.moveTo(q[0].x, q[0].y);
  for (let i = 1; i < q.length; i++) c.lineTo(q[i].x, q[i].y);
  c.stroke();
  c.setLineDash([]);
  const a = q[q.length - 2],
    b = q[q.length - 1],
    ang = Math.atan2(b.y - a.y, b.x - a.x),
    s = o.head;
  c.beginPath();
  c.moveTo(b.x + Math.cos(ang) * s * 0.4, b.y + Math.sin(ang) * s * 0.4);
  c.lineTo(b.x - Math.cos(ang - 0.55) * s, b.y - Math.sin(ang - 0.55) * s);
  c.lineTo(b.x - Math.cos(ang + 0.55) * s, b.y - Math.sin(ang + 0.55) * s);
  c.closePath();
  c.fill();
  c.restore();
}

/* The part of the field a defender looks after, as a circle; nothing for a man in man or a rusher. */
export const areaOf = d =>
  d.blitz
    ? null
    : d.zone ||
      (d.deep
        ? {
            x: d.deep.x,
            y: d.deep.y - 14,
            r: clamp((d.deep.hi - d.deep.lo) * 0.42, 28, 44)
          }
        : null);

export function drawDefArt(cy) {
  // light red: circles where defenders drop in zone, arrows at the man each one covers, arrows for rushers
  if (isKick(G.play)) return;
  const RED = 'rgba(255,128,128,.9)';
  for (const d of world.defs) {
    const z = areaOf(d),
      dx0 = d.x,
      dy0 = d.y - cy;
    if (z) {
      ctx.save();
      ctx.setLineDash([3, 3]);
      ctx.lineWidth = 1;
      ctx.strokeStyle = RED;
      ctx.fillStyle = 'rgba(255,110,110,.12)';
      ctx.beginPath();
      ctx.arc(z.x, z.y - cy, z.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      if (Math.hypot(z.x - d.x, z.y - d.y) > 14)
        strokeRoute(
          ctx,
          [
            { x: dx0, y: dy0 },
            { x: z.x, y: z.y - cy }
          ],
          { color: RED, w: 1, dash: [2, 3], head: 4 }
        );
    } else if (d.blitz || d.role === 'DL') {
      const vx = world.qb.x - d.x,
        vy = world.qb.y - d.y,
        l = Math.hypot(vx, vy) || 1;
      strokeRoute(
        ctx,
        [
          { x: dx0, y: dy0 },
          { x: dx0 + (vx / l) * 20, y: dy0 + (vy / l) * 20 }
        ],
        { color: RED, w: d.blitz ? 2 : 1, head: 5 }
      );
    } else if (d.cover) {
      strokeRoute(
        ctx,
        [
          { x: dx0, y: dy0 },
          { x: d.cover.x, y: d.cover.y - cy }
        ],
        { color: RED, w: 1.6, dash: [3, 2], head: 6 }
      );
    }
  }
}

/* A tight end told to block: a short line ahead of him with a bar across its end. */
function blockMark(x, y) {
  ctx.fillStyle = '#ffd23f';
  ctx.fillRect(Math.round(x) - 1, Math.round(y) - 17, 2, 6);
  ctx.fillRect(Math.round(x) - 6, Math.round(y) - 19, 12, 2);
}
export function drawFieldRoutes(cy) {
  if (G.play.qbPath) {
    const q = world.qb;
    strokeRoute(
      ctx,
      [
        { x: q.x, y: q.y - cy },
        ...G.play.qbPath.map(([dx, dy]) => ({
          x: q.x + dx * PPY,
          y: q.y - dy * PPY - cy
        }))
      ],
      {
        color: '#ffd23f',
        w: 2,
        head: 6
      }
    );
  }
  for (const r of world.recv) {
    if (r.stays) blockMark(r.x, r.y - cy);
    if (!r.route || r.stays) continue;
    const fake = G.play.fake && r === world.recv[1];
    strokeRoute(
      ctx,
      r.route.show.map(p => ({ x: p.x, y: p.y - cy })),
      r.handoff
        ? { color: '#ffd23f', w: 2, head: 6 }
        : r.hot
          ? { color: '#ffd23f', w: 1.5, head: 5 }
          : fake
            ? { color: '#ffd23f', w: 1.5, dash: [3, 3], head: 5 }
            : { color: 'rgba(255,255,255,.85)', w: 1, dash: [3, 3], head: 5 }
    );
  }
}

/* `five` are your receivers and backs in the play's order: each is marked with his initials, in the color of his OVR. */
export function drawPlayArt(cvs, pl, five) {
  const c = cvs.getContext('2d'),
    S = 0.4,
    Y = 3.6,
    LOS = Math.round(27 * Y);
  c.imageSmoothingEnabled = false;
  for (let k = -8; k < 8; k++) {
    c.fillStyle = k % 2 ? '#2a7d35' : '#2f8c3b';
    c.fillRect(0, LOS - (k + 1) * 5 * Y, 108, 5 * Y + 1);
  }
  c.fillStyle = '#6cb6ff';
  c.fillRect(0, LOS, 108, 1);
  // defense shown as faint x marks
  const faint = 'rgba(255,255,255,.4)';
  defLayout(pl).forEach(({ x, yd }) => {
    const px = Math.round(x * S),
      py = Math.round(LOS - yd * Y);
    for (const s of [1, -1])
      pixel.line(
        c,
        [
          { x: px - 2, y: py - 2 * s },
          { x: px + 2, y: py + 2 * s }
        ],
        faint
      );
  });
  const cp = (x, yd) => ({ x: x * S, y: Math.max(4, LOS - yd * Y) });
  if (pl.qbPath)
    strokeRoute(c, [cp(CX, -pl.qbBack), ...pl.qbPath.map(([dx, dy]) => cp(CX + dx * PPY, dy - pl.qbBack))], {
      color: '#ffd23f',
      w: 2.2,
      head: 5,
      pixel: true
    });
  pl.players.forEach((d, i) => {
    const pts = [cp(d.x, -d.back)];
    d.route.forEach(([dx, dy]) => pts.push(cp(clamp(d.x + dx * PPY, 8, W - 8), -d.back + dy)));
    if (d.cont) {
      const l = pts[pts.length - 1];
      pts.push({ x: l.x, y: Math.max(3, l.y - 8 * Y) });
    }
    const fake = pl.fake && i === 1,
      style = d.handoff
        ? { color: '#ffd23f', w: 2.2, head: 5 }
        : fake
          ? { color: '#ffd23f', w: 1.6, dash: [2, 2], head: 4 }
          : { color: '#ffffff', w: 1.3, head: 4 };
    strokeRoute(c, pts, { ...style, pixel: true });
  });
  pl.players.forEach((d, i) => {
    const p = cp(d.x, -d.back);
    c.fillStyle = '#0a0e15';
    c.fillRect(p.x - 3, p.y - 3, 7, 7);
    c.fillStyle = ROSTER.home.kit.main;
    c.fillRect(p.x - 2, p.y - 2, 5, 5);
  });
  LINE.forEach(dx => {
    const o = cp(CX + dx, -0.3);
    c.fillStyle = '#0a0e15';
    c.fillRect(Math.round(o.x) - 3, Math.round(o.y) - 2, 6, 5);
    c.fillStyle = ROSTER.home.kit.dark;
    c.fillRect(Math.round(o.x) - 2, Math.round(o.y) - 1, 4, 3);
  });
  const q = cp(CX, -pl.qbBack);
  pixel.disc(c, q.x, q.y, 4, '#0a0e15');
  pixel.disc(c, q.x, q.y, 3, '#ffd23f');
  if (isKick(pl)) return;
  pl.players.forEach((d, i) => {
    const p = cp(d.x, -d.back),
      edge = INITIALS_WIDE / 2 + 1; // the letters and their outline stay inside the picture
    drawTiered(
      c,
      five[i],
      overall(tonight('home', five[i])),
      Math.round(clamp(p.x, edge, cvs.width - edge)),
      Math.min(Math.round(p.y) + 5, cvs.height - 6)
    );
  });
}
