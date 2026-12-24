/* The round badge of each trait, drawn from pixels: as a picture beside a name, and on the field at a player's feet. */
import { el } from './constants.js';
import { TRAITS } from './traits.js';

const BOLT =
  '.......####..|......####...|.....####....|....####.....|...####......|...########..|..########...|.....####....|....####.....|....###......|...###.......|...##........|...#.........';
/* 13 x 13 each: # in the first color, o in the second. `back` is the disc, `ring` the edge. */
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
    back: '#123a63',
    ring: '#8fdcff',
    ink: ['#e8f8ff'],
    px: '......#......|....#.#.#....|.#...###...#.|..#...#...#..|.#.#..#..#.#.|....#.#.#....|.....###.....|....#.#.#....|.#.#..#..#.#.|..#...#...#..|.#...###...#.|....#.#.#....|......#......'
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
  streaky: { back: '#39424f', ring: '#aab6c6', ink: ['#ffe27a'], px: BOLT },
  hot: { back: '#f0620a', ring: '#ffc08a', ink: ['#fff6d8'], px: BOLT },
  cold: { back: '#1567dd', ring: '#9fd4ff', ink: ['#ffffff'], px: BOLT }
};
const N = 21, // pixels across, the 13 of the picture in the middle
  EDGE = 10.4, // where the ring ends
  DISC = 8.55; // and where it begins

const made = {};
/* The badge on a canvas of its own, a pixel for a pixel. */
function picture(key) {
  if (made[key]) return made[key];
  const { back, ring, ink, px } = ART[key],
    rows = px.split('|'),
    c = (made[key] = el('canvas')),
    pen = c.getContext('2d');
  c.width = c.height = N;
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const far = Math.hypot(x - 10, y - 10),
        dot = '#o'.indexOf(rows[y - 4]?.[x - 4] || '.');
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
  i.src = picture(key).toDataURL();
  i.alt = i.title = TRAITS[key].name;
  return i;
}
const SIZE = 12; // px on the field
export function drawBadge(ctx, key, x, y, size = SIZE) {
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(picture(key), x - size / 2, y, size, size);
  ctx.restore();
}
