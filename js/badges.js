/* The round badge of each trait, drawn from pixels: as a picture beside a name, and on the field at a player's feet. */
import { el } from './constants.js';
import { TRAITS } from './traits.js';

/* 13 x 13 each: # in the first color, o in the second, x in the third. `back` is the disc, `ring` the edge. */
const ART = {
  greedy: {
    back: '#1f6b3a',
    ring: '#7be495',
    ink: ['#ffd23f'],
    px: '......#......|....#####....|...##.#.##...|..##..#......|..##..#......|...#####.....|.....#####...|......#..##..|......#..##..|...##.#.##...|....#####....|......#......|.............'
  },
  loyal: {
    back: '#5c1730',
    ring: '#ff8fab',
    ink: ['#ff4d6d', '#ffd6e0'],
    px: '.............|..###...###..|.#####.#####.|.#oo########.|.#oo########.|.###########.|.###########.|..#########..|...#######...|....#####....|.....###.....|......#......|.............'
  },
  ice: {
    back: '#0b4a57',
    ring: '#6ff0e6',
    ink: ['#a8f4f0', '#ffffff'],
    px: '.............|.............|..#########..|..#oo######..|..#o###.###..|..#o###.#o#..|..#o###.#o#..|...#o#..##...|...#o#...#...|...#o#...#...|....#........|....#....o...|....#........'
  },
  workhorse: {
    back: '#5a3413',
    ring: '#f0a860',
    ink: ['#f3e3cf'],
    px: '.####...####.|.####...####.|.###.....###.|.#.#.....#.#.|.###.....###.|.#.#.....#.#.|.###.....###.|.#.#.....#.#.|.####...####.|..#.#####.#..|..#########..|...###.###...|.....###.....'
  },
  clutch: {
    back: '#3d1f6e',
    ring: '#c39bff',
    ink: ['#f3f0e2', '#ff5a4d'],
    px: '.....###.....|......#......|....#####....|..##.....##..|.##...o...##.|.#....o....#.|##....o....##|#.....ooo...#|##.........##|.#.........#.|.##.......##.|..##.....##..|....#####....'
  },
  hot: {
    back: '#5a1208',
    ring: '#ff9a3c',
    ink: ['#ff6a1a', '#ffb52e', '#fff6d8'],
    px: '......#......|......##.....|.....###.....|....#####....|...######.#..|..##########.|..####oo####.|.####oooo###.|.###ooxxoo##.|.###oxxxxo##.|..##oxxxxo#..|...##oxxo#...|....#####....'
  },
  cold: {
    back: '#1567dd',
    ring: '#9fd4ff',
    ink: ['#ffffff'],
    px: '......#......|....#.#.#....|.#...###...#.|..#...#...#..|.#.#..#..#.#.|....#.#.#....|.....###.....|....#.#.#....|.#.#..#..#.#.|..#...#...#..|.#...###...#.|....#.#.#....|......#......'
  }
};
const N = 21, // pixels across, the 13 of the picture in the middle
  EDGE = 10.4, // where the ring ends
  DISC = 8.55; // and where it begins

const made = {},
  urls = {};
/* The badge on a canvas of its own, a pixel for a pixel. */
function picture(key) {
  if (made[key]) return made[key];
  const c = (made[key] = el('canvas')),
    pen = c.getContext('2d');
  c.width = c.height = N;
  if (key === 'streaky') {
    // he can go either way: fire below the diagonal, ice above it
    for (let y = 0; y < N; y++) {
      pen.drawImage(picture('hot'), 0, y, y + 1, 1, 0, y, y + 1, 1);
      if (y < N - 1) pen.drawImage(picture('cold'), y + 1, y, N - 1 - y, 1, y + 1, y, N - 1 - y, 1);
    }
    return c;
  }
  const { back, ring, ink, px } = ART[key],
    rows = px.split('|');
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const far = Math.hypot(x - 10, y - 10),
        dot = '#ox'.indexOf(rows[y - 4]?.[x - 4] || '.');
      if (far > EDGE) continue;
      pen.fillStyle = far > DISC ? ring : dot < 0 ? back : ink[dot];
      pen.fillRect(x, y, 1, 1);
    }
  return c;
}

/* Beside his name; nothing for a man without a trait. */
export function badge(key) {
  if (!key) return '';
  const i = el('img', 'badge');
  i.src = urls[key] ||= picture(key).toDataURL();
  i.dataset.trait = key;
  i.onclick = () => {}; // tips.js answers; this makes a touch land on it and not on the button beside it
  i.alt = TRAITS[key]?.name || '';
  return i;
}
/* A little arrow beside a rating his trait has moved, in the badge's color: up for more, down for less. */
const ARROW = ['...#...', '..###..', '.#####.', '#######', '..###..', '..###..', '..###..'];
export function arrow(key, up) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'),
    path = document.createElementNS('http://www.w3.org/2000/svg', 'path'),
    rows = up ? ARROW : [...ARROW].reverse();
  svg.setAttribute('viewBox', '0 0 7 7');
  svg.setAttribute('class', 'arrow');
  svg.setAttribute('aria-label', up ? 'up' : 'down');
  path.setAttribute('fill', ART[key].ring);
  path.setAttribute(
    'd',
    rows.flatMap((row, y) => [...row].map((c, x) => (c === '#' ? `M${x} ${y}h1v1h-1z` : ''))).join('')
  );
  svg.appendChild(path);
  return svg;
}
const SIZE = 12; // px on the field
export function drawBadge(ctx, key, x, y, size = SIZE) {
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(picture(key), x - size / 2, y, size, size);
  ctx.restore();
}
