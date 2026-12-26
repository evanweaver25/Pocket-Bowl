/* The experiments, each with its own switch on the LAB screen, remembered on this device. Everything they need that does not
   belong to one part of the game lives here; with all of them off the game plays as it did at 1.20.1. */
import { $, CX, PPY, el } from './constants.js';
import { coachOf, other } from './roster.js';
import { G } from './state.js';
import { recall, remember } from './store.js';

export const LAB = {
  adapt: true,
  jump: true,
  smart: true,
  weather: true,
  hands: true,
  pump: true,
  square: true,
  stride: true
};

const ABOUT = {
  adapt: [
    'THEY ADAPT',
    'LEAN ON ONE KIND OF PLAY, OR ON YOUR QB RUNNING, AND THEY STOP IT BUT LEAVE SOMETHING ELSE OPEN.'
  ],
  jump: ['THEY JUMP ROUTES', 'KEEP THROWING THE SAME ROUTE AND THEY BREAK FOR IT EARLY. SHOW IT, THEN RUN ANOTHER.'],
  smart: ['SMARTER DEFENSE', 'THE ROBBER JUMPS CROSSERS. MAN COVERAGE AND DEEP SAFETIES SEE A HANDOFF LATER.'],
  hands: ['OPEN MEN CATCH IT', 'SPACE HELPS THE CATCH. GOOD HANDS COUNT MOST IN TRAFFIC.'],
  square: ['ARM TACKLES', 'SQUARE HITS ARE HARD TO BREAK. MAKE HIM REACH AND YOU CAN RUN THROUGH HIS ARMS.'],
  stride: [
    'HIT HIM IN STRIDE',
    'LEAD A RECEIVER AND HE KEEPS HIS SPEED. THROW BEHIND OR WIDE AND HE MAY DROP IT, OR SLOW DOWN.'
  ],
  pump: ['PUMP FAKES', 'FLICK THE THROW STICK LEFT, RIGHT OR UP. SOME DEFENDERS BITE.'],
  weather: ['WEATHER', 'SOME GAMES HAVE RAIN, SNOW OR WIND. PICK IT WHEN YOU PICK TEAMS.']
};

const KEY = 'pocket-bowl-lab-';

/* How much you are shown while you aim a throw, picked in the menu during a game. Each one adds to the one before it (render.js). */
export const AIM = { LINE: 1, CIRCLE: 2, BOX: 3, GREEN: 4 };
export let aimShows = AIM.GREEN;
function initAim() {
  const buttons = Object.keys(AIM).map(name => {
      const b = el('button', '', name);
      b.type = 'button';
      b.addEventListener('click', () => {
        pick(name);
        b.blur();
      });
      $('aimHelp').appendChild(b);
      return b;
    }),
    pick = name => {
      aimShows = AIM[name];
      for (const b of buttons) b.setAttribute('aria-pressed', b.textContent === name);
      remember(KEY + 'aim', name);
    },
    saved = recall(KEY + 'aim');
  pick(AIM[saved] ? saved : 'GREEN');
}

export function initLab() {
  initAim();
  initSkyPick();
  $('labBtn').addEventListener('click', () => ($('title').dataset.view = 'labs'));
  $('labBack').addEventListener('click', () => ($('title').dataset.view = 'home'));
  for (const [id, [name, what]] of Object.entries(ABOUT)) {
    const b = el('button', 'labSwitch'),
      state = el('b'),
      show = () => {
        b.setAttribute('aria-pressed', LAB[id]);
        state.textContent = LAB[id] ? 'ON' : 'OFF';
      };
    b.type = 'button';
    b.append(el('span', '', name), state, el('small', '', what));
    const saved = recall(KEY + id);
    if (saved) LAB[id] = saved === 'on';
    show();
    b.addEventListener('click', () => {
      LAB[id] = !LAB[id];
      remember(KEY + id, LAB[id] ? 'on' : 'off');
      show();
    });
    $('labList').appendChild(b);
  }
}

/* THEY ADAPT. The defense remembers the last few plays the other side ran. When one kind makes up more than its share, it lines
   up for it: against the run everybody creeps up, against short passes the corners do, against deep ones everybody backs off,
   and after a lot of play action they back off too and hardly buy a fake, but are slow to believe a real handoff.
   A coach who adapts a lot (his flex) needs to see less of it. The next different calls talk him out of it again. */
const MEMORY = 8, // plays
  FADE = 0.85, // how much less each older play counts
  ENOUGH = 4, // plays before he draws any conclusion
  SHARE = { RUN: 0.7, SHORT: 0.64, DEEP: 0.5, FAKE: 0.5 }, // of what he remembers
  SOONER = 0.12,
  FORGET = 0.85; // how much of the last pump fakes they still have in mind a play later
const KIND = { RUN: 'RUN', QB: 'RUN', SHORT: 'SHORT', DEEP: 'DEEP', 'P-ACT': 'FAKE' };

export function newGame() {
  G.habits = { home: [], away: [] };
  G.key = null;
  G.sold = { home: 0, away: 0 }; // pump fakes lately (pump.js)
  rollSky();
}
export function sawPlay() {
  if (!G.habits || G.play.kind === 'ret') return;
  G.sold[G.off] *= FORGET;
  const list = G.habits[G.off];
  list.unshift(G.hot?.kind || KIND[G.play.tag] || 'OTHER'); // a hot route counts as what it turned the play into
  list.length = Math.min(list.length, MEMORY);
}
export function readHabits() {
  const was = G.key;
  G.key = null;
  const list = G.habits?.[G.off];
  if (!LAB.adapt || !list || list.length < ENOUGH || (G.off === 'away' && !G.auto)) return; // your own defense lines up as you call it
  const sum = {};
  let all = 0;
  list.forEach((kind, age) => {
    const w = FADE ** age;
    all += w;
    sum[kind] = (sum[kind] || 0) + w;
  });
  const less = SOONER * coachOf(other(G.off)).flex;
  let most = 0;
  for (const kind in SHARE) {
    const over = (sum[kind] || 0) / all / (SHARE[kind] - less);
    if (over >= 1 && over > most) [G.key, most] = [kind, over];
  }
  G.keyNew = G.key && G.key !== was;
}
export const KEYING = {
  RUN: 'THEY ARE CROWDING THE RUN',
  SHORT: 'THEY ARE SITTING ON SHORT PASSES',
  DEEP: 'THEY ARE BACKING OFF THE DEEP BALL',
  FAKE: 'THEY DO NOT BELIEVE THE FAKE'
};

/* How a defender lines up differently: yards closer to the line (less than 0 is further), the share of his usual cushion he
   keeps, and how long he takes to read a throw. Against the run one of two deep safeties comes down into the box, and the
   other has the whole deep field to himself. */
const SHIFT = {
  RUN: { up: { S: 1.5, LB: 0, CB: 1.5 }, cushion: 1, read: 1 },
  SHORT: { up: { S: 1, LB: 0, CB: 3.5 }, cushion: 0.45, read: 0.4 },
  DEEP: { up: { S: -3, LB: -1, CB: -2.5 }, cushion: 1.4, read: 0.6 },
  FAKE: { up: { S: -3, LB: -1, CB: -2.5 }, cushion: 1.4, read: 0.6 }
};
const BOX = 4; // yards off the line
export function lineUpFor(defs, y0) {
  const s = G.pkg !== 'goal' && SHIFT[G.key];
  if (!s) return;
  const down = G.key === 'RUN' && defs.find(d => d.ss && d.deep && !d.blitz);
  for (const d of defs) {
    const up = s.up[d.role];
    if (up === undefined) continue;
    d.y = d.homeY = Math.min(y0 - 1.5 * PPY, d.y + up * PPY);
    if (d.deep) d.deep.y = Math.min(y0 - 3 * PPY, d.deep.y + up * PPY);
    d.cushion *= s.cushion;
    d.ballDelay *= s.read;
    if (G.key === 'RUN' && d.role !== 'CB') d.delay *= 0.3; // on his toes
  }
  if (!down) return;
  const other = defs.find(d => d.role === 'S' && d !== down && d.deep);
  if (other) {
    other.deep = {
      ...other.deep,
      x: CX,
      lo: Math.min(other.deep.lo, down.deep.lo),
      hi: Math.max(other.deep.hi, down.deep.hi)
    };
    other.x = other.homeX = CX + (other.x - CX) * 0.4;
  }
  down.x = down.homeX = CX + Math.sign(down.x - CX) * 48;
  down.y = down.homeY = y0 - BOX * PPY;
  down.zone = { x: down.x, y: y0 - 7 * PPY, r: 40 };
  down.deep = null;
}
export const WARY = 0.1; // the share of the usual chance to buy a fake handoff after seeing a lot of them
export const BITE = 0.1; // how much likelier a defense crowding the run is to buy a fake handoff

/* OPEN MEN CATCH IT. Whether a ball that reaches a receiver is caught depends on how much room he has, with no line anywhere
   that a defender is either inside or outside of. `traffic` is 0 with nobody within ROOM of him and 1 with a man right on him;
   each further defender adds HELP of his own share. `clear` is how much of a way to the ball a defender has (passing.js). */
const ROOM = 30, // px, a little over three yards
  HELP = 0.5;
export function traffic(r, defs, clear = () => 1) {
  const each = defs
    .map(
      d => Math.max(0, 1 - Math.hypot(d.x - r.x, d.y - r.y) / ROOM) ** 1.25 * (0.65 + (d.bsk || 0) * 0.005) * clear(d)
    )
    .sort((a, b) => b - a);
  return Math.min(1.2, (each[0] || 0) + HELP * ((each[1] || 0) + (each[2] || 0)));
}
/* How far from him he can still get to it, px: hardly his hands, mostly whether anybody is in his way. */
export const reachFor = (r, busy) => 11.5 + r.cth * 0.02 + 4.5 * Math.max(0, 1 - busy * 1.6);
/* `off` is how far from him it came down, px. Good hands help a little in the open and a lot in traffic. */
export function catchChance(r, busy, off) {
  const clean = 0.89 + r.cth * 0.001 - (G.sky === 'rain' ? RAIN.drop : 0),
    fight = busy * (0.96 - r.cth * 0.0066),
    stretch = Math.min(1, Math.max(0, (off - 9) / 8)) * (0.32 - r.cth * 0.0022);
  return Math.min(0.99, Math.max(0.05, clean - fight - stretch));
}
export const TOUGH = 0.55; // a catch with less of a chance than this is worth a word

/* ARM TACKLES. `off` is how far from the runner's middle the tackler's way passes, as a share of his reach: 0 is chest to
   chest, 1 is fingertips. It scales the usual chance to break the tackle, STR against TKL. */
export const SQUARE = 0.3,
  ARMS = 1.9;
export const breakBy = off => SQUARE + (ARMS - SQUARE) * Math.min(1, off);
export const SOLID = 0.6; // a big hit has to land nearer the middle than this

/* HIT HIM IN STRIDE. A receiver on the run has an EASY window around where his route takes him: a step ahead is fine, behind is not.
   What the ball makes him do beyond it costs him that share of his speed at the catch, and he gets it back over GATHER seconds.
   (dx, dy) is from where he would have been to where the ball comes down, px, and (hx, hy) his heading, 0 for a man standing still. */
export const MOST = 0.65; // the most of his speed it can cost him
const EASY = { behind: 2, ahead: 9, wide: 4, still: 6 },
  FULL = 22; // px beyond it that would stop him
export const GATHER = 0.8;
export function broken(dx, dy, hx, hy) {
  let extra;
  if (!hx && !hy) extra = Math.max(0, Math.hypot(dx, dy) - EASY.still);
  else {
    const along = dx * hx + dy * hy,
      wide = Math.abs(dx * hy - dy * hx);
    extra =
      1.3 * Math.max(0, -along - EASY.behind) + 0.5 * Math.max(0, along - EASY.ahead) + Math.max(0, wide - EASY.wide);
  }
  return Math.min(MOST, extra / FULL);
}

/* And how much less likely he is to hold on to it, with his body going one way and the ball the other. Good hands help. */
export const twisted = r => (LAB.stride ? (r.brokenBy || 0) * (0.75 - r.cth * 0.004) : 0);

/* WEATHER. Settled once a game, the same for both sides. Rain: the ball is slick. Snow: everybody is slower and slips on a cut.
   Wind: whatever hangs in the air drifts across the field, so a bullet cuts through it and a lob does not. */
const SKIES = { clear: 0.6, rain: 0.14, snow: 0.12, wind: 0.14 };
function rollSky() {
  G.sky = 'clear';
  G.wind = 0;
  if (!LAB.weather) return;
  // a franchise game, played or simulated, takes what comes; any other has what was picked for it
  const pick = G.fixture || G.sim ? 'random' : skyPick[game(G.only)];
  if (pick !== 'random') G.sky = pick;
  let left = Math.random();
  for (const id in SKIES)
    if (pick === 'random' && (left -= SKIES[id]) < 0) {
      G.sky = id;
      break;
    }
  if (G.sky === 'wind') G.wind = (Math.random() < 0.5 ? -1 : 1) * (6 + Math.random() * 5);
}

/* The weather picker beside the teams: one setting for PLAY, which starts out random, and one for the test scenarios, which start out clear. */
const skyPick = { play: 'random', test: 'clear' },
  game = only => (only === 'both' ? 'play' : 'test');
let picking = 'play';
function initSkyPick() {
  const list = $('skyPick');
  for (const id of ['random', ...Object.keys(SKIES)]) {
    const o = el('option', '', id.toUpperCase());
    o.value = id;
    list.appendChild(o);
  }
  for (const k in skyPick) {
    const saved = recall('pocket-bowl-sky-' + k);
    if (saved === 'random' || SKIES[saved]) skyPick[k] = saved;
  }
  list.addEventListener('change', () => {
    skyPick[picking] = list.value;
    remember('pocket-bowl-sky-' + picking, list.value);
    list.blur();
  });
}
/* Not shown for a new franchise, nor with WEATHER off. */
export function showSkyPick(mode) {
  $('skyRow').hidden = mode === 'franchise' || !LAB.weather;
  picking = game(mode);
  $('skyPick').value = skyPick[picking];
}
export const SKY_WORDS = {
  rain: ['RAIN', 'DROPS, FUMBLES AND WILD THROWS'],
  snow: ['SNOW', 'SLOWER, AND SLIPPERY ON CUTS'],
  wind: ['WIND', 'LOBS AND KICKS DRIFT. BULLETS DO NOT']
};
export const RAIN = { drop: 0.05, fumble: 1.8, stray: 1.3 },
  SNOW = { speed: 0.92, slip: 1.4, kick: 0.93 };
export const drift = secs => (G.wind || 0) * secs; // px across the field
export const KNOWS_WIND = 0.65; // how much of the drift the computer's players allow for
