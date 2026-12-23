/* How each pop-up word looks: gold when it is good for your team and red when it is bad, the way its letters move and a small effect around it, all over by the time the
   word is. popups.js decides which words show and where. Everything here is drawing only, measured in the lettering's dots
   from the middle of the word, and `t` is the seconds the word has been up. */
import { clamp, ctx } from './constants.js';

const INK = '#0a0e15',
  ADV = 8; // dots from one letter to the next

/* what it is colored: gold or red, and the paler shade it flashes to */
const GOOD = { main: '#ffd23f', pale: '#fff1b0' },
  BAD = { main: '#ff6a55', pale: '#ffc2b8' };

/* motion, effect */
const STYLES = {
  hit: ['slam'],
  sack: ['slam', 'ring'],
  picked: ['pop', 'sparkle'],
  brokenUp: ['crack', 'slash'],
  batted: ['smack', 'lines'],
  broken: ['crack', 'debris'],
  stiffArm: ['punch', 'star'],
  juked: ['zig', 'ghost'],
  whiff: ['swoosh', 'wind'],
  first: ['hop', 'arrows'],
  tired: ['sag', 'sweat'],
  hurried: ['jitter', 'sweat'],
  confused: ['wave', 'question'],
  fooled: ['sway', 'swirl'],
  dropped: ['drop'],
  fumble: ['tumble'],
  gotIt: ['pop', 'sparkle']
};

/* Where letter i of n is at time t: moved by x, y and sized s. */
const MOTIONS = {
  slam: t => ({
    s: 1 + 1.1 * (1 - clamp(t / 0.13, 0, 1)),
    x: t > 0.13 && t < 0.34 ? (Math.floor(t * 40) % 2 ? 1 : -1) : 0
  }),
  pop: t => ({ s: t < 0.1 ? 0.4 + t * 9 : t < 0.2 ? 1.3 - (t - 0.1) * 3 : 1 }),
  crack: (t, i, n) => {
    const c = clamp((t - 0.12) / 0.15, 0, 1),
      side = i < (n - 1) / 2 ? -1 : 1;
    return { x: side * 2 * c, y: side * 1.5 * c * (1 - clamp((t - 0.5) / 0.3, 0, 1)) };
  },
  smack: t => ({ x: -14 * (1 - clamp(t / 0.18, 0, 1)) + Math.sin(clamp((t - 0.18) / 0.25, 0, 1) * Math.PI) * 4 }),
  punch: t => ({
    x: -9 * (1 - clamp(t / 0.18, 0, 1)),
    s: 1 + 0.35 * Math.sin(clamp((t - 0.12) / 0.2, 0, 1) * Math.PI)
  }),
  zig: t => ({ x: t < 0.5 ? Math.sin(t * 25) * 6 * (1 - t / 0.5) : 0 }),
  swoosh: (t, i) => ({ x: -20 * (1 - clamp((t - i * 0.025) / 0.2, 0, 1)) ** 2 }),
  hop: (t, i) => ({ y: -Math.sin(clamp((t - i * 0.045) / 0.22, 0, 1) * Math.PI) * 5 }),
  sag: (t, i, n) => ({ y: clamp((t - 0.15) / 0.6, 0, 1) * (4 - Math.abs(i - (n - 1) / 2) * 0.3) }),
  jitter: (t, i) => ({ x: Math.sin(t * 90 + i * 2) * 0.9, y: Math.cos(t * 73 + i * 5) * 0.9 }),
  wave: (t, i) => ({ y: Math.sin(t * 14 - i * 0.9) * 2.5 }),
  sway: (t, i) => ({ x: Math.sin(t * 9) * 3, y: Math.cos(t * 9 + i * 0.5) }),
  drop: (t, i, n) => ({ y: clamp((t - 0.3 - ((i * 7) % n) * 0.04) / 0.45, 0, 1) ** 2 * 16 }),
  tumble: (t, i, n) => ({
    x: (i - (n - 1) / 2) * clamp(t / 0.6, 0, 1) * 1.2,
    y: -Math.abs(Math.sin(t * 11 + i * 1.7)) * 6 * (1 - clamp(t / 0.9, 0, 1))
  })
};

/* One letter, or a word, with a dark rim so it reads on any ground. */
function glyph(text, color) {
  ctx.fillStyle = INK;
  for (const dx of [-1, 0, 1]) for (const dy of [-1, 0, 1]) if (dx || dy) ctx.fillText(text, dx, dy);
  ctx.fillStyle = color;
  ctx.fillText(text, 0, 0);
}
function dot(x, y, w, h, color) {
  x = Math.round(x);
  y = Math.round(y);
  ctx.fillStyle = INK;
  ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}
function star(x, y, r, color) {
  x = Math.round(x);
  y = Math.round(y);
  ctx.fillStyle = color;
  ctx.fillRect(x - r, y, r * 2 + 1, 1);
  ctx.fillRect(x, y - r, 1, r * 2 + 1);
  ctx.fillRect(x - 1, y - 1, 3, 3);
}

/* What goes around a word. `half` is half its width. */
const EFFECTS = {
  ring(t, half, color) {
    if (t >= 0.45) return;
    const u = t / 0.5;
    ctx.globalAlpha *= 1 - u;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, half * (0.5 + u * 1.1), 6 + u * 18, 0, 0, Math.PI * 2);
    ctx.stroke();
  },
  sparkle(t, half, color) {
    for (let i = 0; i < 5; i++) {
      const a = (t * 2.2 + i * 0.31) % 0.6;
      if (a < 0.25) star(Math.sin(i * 9.3) * (half + 5), Math.cos(i * 4.1) * 10, a < 0.12 ? 2 : 1, color);
    }
  },
  slash(t, half, color) {
    if (t >= 0.45) return;
    const k = clamp(t / 0.12, 0, 1);
    ctx.globalAlpha *= clamp((1 - t / 0.5) * 2, 0, 1);
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-half, 9);
    ctx.lineTo(-half + 2 * half * k, 9 - 18 * k);
    ctx.stroke();
  },
  lines(t, half, color) {
    if (t >= 0.5) return;
    const u = t / 0.5;
    for (let i = 0; i < 3; i++)
      dot(-half - 12 - i * 2 + u * 6, -5 + i * 5, Math.max(2, Math.round(9 * (1 - u))), 1, color);
  },
  wind(t, half, color) {
    if (t >= 0.7) return;
    for (let i = 0; i < 4; i++) {
      const k = (t * 2 + i * 0.27) % 1;
      dot(-half - 8 + k * half * 2, -10 + i * 6 + (i > 1 ? 3 : 0), 8, 1, color);
    }
  },
  debris(t, half, color) {
    if (t >= 0.6) return;
    for (let i = 0; i < 8; i++) {
      const a = i * 0.9 + 0.3,
        size = i % 3 ? 2 : 3;
      dot(Math.cos(a) * (8 + t * 70), Math.sin(a) * (4 + t * 30) + t * t * 40, size, size, color);
    }
  },
  star(t, half, color) {
    if (t < 0.4) star(half + 5, 0, Math.round(2 + 5 * Math.sin((t / 0.5) * Math.PI)), color);
  },
  arrows(t, half, color) {
    ctx.fillStyle = color;
    for (let i = 0; i < 3; i++) {
      const x = Math.round(half + 3 + ((t * 18 + i * 4) % 12));
      for (let j = 0; j < 3; j++) {
        ctx.fillRect(x + j, -3 + j, 2, 1);
        ctx.fillRect(x + j, 3 - j, 2, 1);
      }
    }
  },
  sweat(t, half, color) {
    for (let i = 0; i < 4; i++) {
      const k = (t * 1.8 + i * 0.25) % 1,
        side = i % 2 ? 1 : -1;
      dot(side * (half + 1 + k * 6), -6 + k * k * 16, 2, 3, color);
    }
  },
  question(t, half, color) {
    ctx.font = '6px "Press Start 2P", monospace';
    for (let i = 0; i < 2; i++) {
      ctx.save();
      ctx.translate(
        Math.round((i ? 1 : -1) * (half + 3) + Math.sin(t * 8 + i * 3) * 2),
        Math.round(-5 - Math.sin(t * 10 + i * 2) * 3)
      );
      glyph('?', color);
      ctx.restore();
    }
  },
  swirl(t, half, color) {
    for (let i = 0; i < 3; i++) {
      const a = t * 9 + i * 2.09;
      star(Math.cos(a) * half * 0.7, -9 + Math.sin(a) * 3, 1, color);
    }
  }
};

/* (x, y) is the middle of the word on the picture and `unit` the size of one dot there. */
function placed(x, y, unit, fade, draw) {
  ctx.save();
  ctx.translate(Math.round(x / unit) * unit, Math.round(y / unit) * unit);
  ctx.scale(unit, unit);
  ctx.font = '8px "Press Start 2P", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.globalAlpha = fade;
  draw();
  ctx.restore();
}

export function drawEffect(kind, good, text, x, y, unit, t, fade) {
  const [, effect] = STYLES[kind],
    color = (good ? GOOD : BAD).main;
  if (effect && effect !== 'ghost') placed(x, y, unit, fade, () => EFFECTS[effect](t, (text.length * ADV) / 2, color));
}

export function drawWord(kind, good, text, x, y, unit, t, fade) {
  const [motion, effect] = STYLES[kind],
    shade = good ? GOOD : BAD,
    n = text.length,
    half = (n * ADV) / 2,
    color = (kind === 'picked' || kind === 'sack') && t < 0.45 && Math.floor(t * 14) % 2 ? shade.pale : shade.main,
    trail = effect === 'ghost' && t < 0.5 ? [2, 1, 0] : [0]; // afterimages, the oldest first
  for (const back of trail)
    for (let i = 0; i < n; i++) {
      if (text[i] === ' ') continue;
      const m = MOTIONS[motion](Math.max(0, t - back * 0.06), i, n),
        s = 1 + ((m.s ?? 1) - 1) * Math.min(1, 40 / half); // a long word swells less
      placed(x, y, unit, fade * (back ? 0.25 : 1), () => {
        ctx.translate(Math.round(((i + 0.5) * ADV - half) * s + (m.x || 0)), Math.round(m.y || 0));
        ctx.scale(s, s);
        glyph(text[i], color);
      });
    }
}
