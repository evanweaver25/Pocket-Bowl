/* The weather, drawn over the field in screen pixels: rain, snow, or streaks going the way the wind does. */
import { H, W, ctx } from './constants.js';
import { G } from './state.js';

const BITS = Array.from({ length: 90 }, () => ({ x: Math.random(), y: Math.random(), v: 0.7 + Math.random() * 0.6 }));
const wrap = v => ((v % 1) + 1) % 1;

export function drawSky() {
  if (!G.sky || G.sky === 'clear' || G.mode === 'title') return;
  const t = performance.now() / 1000;
  if (G.sky === 'rain') {
    ctx.fillStyle = 'rgba(20,34,58,.22)';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(190,215,245,.55)';
    for (const b of BITS) ctx.fillRect(Math.round(b.x * W), Math.round(wrap(b.y + t * 1.7 * b.v) * H), 1, 5);
  } else if (G.sky === 'snow') {
    ctx.fillStyle = '#ffffff';
    for (const b of BITS)
      ctx.fillRect(
        Math.round(wrap(b.x + Math.sin(t * b.v + b.y * 9) * 0.02) * W),
        Math.round(wrap(b.y + t * 0.16 * b.v) * H),
        b.v > 1 ? 2 : 1,
        b.v > 1 ? 2 : 1
      );
  } else {
    const dir = Math.sign(G.wind);
    ctx.fillStyle = 'rgba(255,255,255,.3)';
    for (const b of BITS.slice(0, 16))
      ctx.fillRect(
        Math.round(wrap(b.x + dir * t * 0.05 * Math.abs(G.wind) * b.v) * (W + 30) - 15),
        Math.round(b.y * H),
        14,
        1
      );
  }
}
