/* Lines, arrows and ovals built from whole game pixels, like the sprites and the landing ring. A canvas line or arc is
   smoothed, and stands out against them. Each takes the context to draw on. */
const SHADOW = 'rgba(0,0,0,.45)',
  RIM = '#0a0e15';
const key = (x, y) => x + ',' + y,
  xy = k => k.split(',').map(Number);

/* The pixels of `set` in one color, over their shadow on the grass if `shadow`. */
function paint(c, set, color, shadow) {
  const layers = shadow
    ? [
        [SHADOW, 1],
        [color, 0]
      ]
    : [[color, 0]];
  for (const [col, down] of layers) {
    c.fillStyle = col;
    for (const k of set) {
      const [x, y] = xy(k);
      c.fillRect(x, y + down, 1, 1);
    }
  }
}

/* A run of pixels along the points, `w` thick; `dash` is [on, off] in pixels. */
function along(pts, w, dash, set = new Set()) {
  const o = Math.floor((w - 1) / 2);
  let n = 0;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1],
      b = pts[i],
      steps = Math.max(1, Math.ceil(Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y))));
    for (let s = i > 1 ? 1 : 0; s <= steps; s++, n++) {
      if (dash && n % (dash[0] + dash[1]) >= dash[0]) continue;
      const x = Math.round(a.x + ((b.x - a.x) * s) / steps),
        y = Math.round(a.y + ((b.y - a.y) * s) / steps);
      for (let dx = 0; dx < w; dx++) for (let dy = 0; dy < w; dy++) set.add(key(x - o + dx, y - o + dy));
    }
  }
  return set;
}

/* Every pixel whose middle is inside the shape. */
function inside(pts, set = new Set()) {
  const ys = pts.map(p => p.y);
  for (let y = Math.floor(Math.min(...ys)); y <= Math.ceil(Math.max(...ys)); y++) {
    const m = y + 0.5,
      xs = [];
    pts.forEach((a, i) => {
      const b = pts[(i + 1) % pts.length];
      if (a.y <= m !== b.y <= m) xs.push(a.x + ((m - a.y) / (b.y - a.y)) * (b.x - a.x));
    });
    xs.sort((p, q) => p - q);
    for (let i = 0; i + 1 < xs.length; i += 2)
      for (let x = Math.round(xs[i]); x < Math.round(xs[i + 1]); x++) set.add(key(x, y));
  }
  return set;
}

/* The three corners of an arrowhead s long, at b, pointing away from a. */
function headOf(a, b, s) {
  const g = Math.atan2(b.y - a.y, b.x - a.x);
  return [
    { x: b.x + Math.cos(g) * s * 0.6, y: b.y + Math.sin(g) * s * 0.6 },
    { x: b.x - Math.cos(g - 0.65) * s, y: b.y - Math.sin(g - 0.65) * s },
    { x: b.x - Math.cos(g + 0.65) * s, y: b.y - Math.sin(g + 0.65) * s }
  ];
}

export function line(c, pts, color, w = 1, shadow = false) {
  paint(c, along(pts, w, null), color, shadow);
}

/* A line with an arrowhead, for a play diagram. `o` is as in strokeRoute (art.js). */
export function route(c, pts, o) {
  const dash = o.dash?.length ? [o.dash[0], o.dash[1] ?? o.dash[0]] : null,
    set = along(pts, Math.max(1, Math.round(o.w)), dash);
  inside(headOf(pts[pts.length - 2], pts[pts.length - 1], o.head), set);
  paint(c, set, o.color, true);
}

export function shape(c, pts, color) {
  paint(c, inside(pts), color, true);
}

/* A big arrow from a to b with a dark rim: the kicker's. */
export function arrow(c, a, b, color) {
  const set = along([a, b], 3, null);
  inside(headOf(a, b, 11), set);
  const rim = new Set();
  for (const k of set) {
    const [x, y] = xy(k);
    for (let dx = -1; dx <= 1; dx++)
      for (let dy = -1; dy <= 1; dy++) if (!set.has(key(x + dx, y + dy))) rim.add(key(x + dx, y + dy));
  }
  paint(c, rim, RIM, false);
  paint(c, set, color, false);
}

/* The edge of an ellipse, `w` pixels wide with no doubled corners; `dash` is [on, off] in pixels. */
export function oval(c, cx, cy, rx, ry, color, { dash = null, shadow = false, w = 1 } = {}) {
  cx = Math.round(cx);
  cy = Math.round(cy);
  const a = Math.round(rx),
    b = Math.round(ry),
    within = (x, y, p, q) => (x * x) / (p + 0.3) ** 2 + (y * y) / (q + 0.3) ** 2 <= 1,
    edge = [];
  for (let x = -a; x <= a; x++)
    for (let y = -b; y <= b; y++) {
      if (!within(x, y, a, b) || (a > w && b > w && within(x, y, a - w, b - w))) continue;
      edge.push([x, y, Math.atan2(y / b, x / a)]);
    }
  edge.sort((p, q) => p[2] - q[2]); // dashes go round in order
  const set = new Set();
  edge.forEach(([x, y], i) => {
    if (!dash || i % (dash[0] + dash[1]) < dash[0]) set.add(key(cx + x, cy + y));
  });
  paint(c, set, color, shadow);
}

export function disc(c, cx, cy, r, color) {
  cx = Math.round(cx);
  cy = Math.round(cy);
  c.fillStyle = color;
  for (let y = -Math.round(r); y <= Math.round(r); y++) {
    const half = Math.floor(Math.sqrt(Math.max(0, (r + 0.3) ** 2 - y * y)));
    c.fillRect(cx - half, cy + y, 2 * half + 1, 1);
  }
}
