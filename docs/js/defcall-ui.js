/* The defensive play call: package, call and blitz, with a picture of how it lines up against their formation.
   It opens on your coach's suggestion; BREAK HUDDLE takes whatever is showing. In the offense test the same screen calls
   the computer's defense against you, and goes on to your play. */
import { areaOf } from './art.js';
import { $, PPY, W } from './constants.js';
import { breakHuddle } from './game.js';
import { openHuddle } from './huddle.js';
import { CALLS, PACKAGES } from './calls.js';
import { formationOf, isKick, PLAYS } from './playbook.js';
import { ROSTER } from './roster.js';
import { setupPlay } from './setup.js';
import { sfx } from './sound.js';
import { G, userDef, world } from './state.js';
import { ORD, openCall, setMode, syncTimeouts } from './ui.js';

const ROLES = ['LB', 'CB', 'S'];
const current = () => ({ pkg: G.pkg, call: G.call, blitz: [...G.blitzWho], fake: [...G.fakeWho] });
const doing = role => (G.blitzWho.includes(role) ? 'blitz' : G.fakeWho.includes(role) ? 'fake' : 'off');

let coachCall = null,
  openedAt = 0;

/* Whose defense is being called: theirs only in the offense test. */
const theirs = () => !userDef();

export function openDefCall() {
  if (theirs() && isKick(PLAYS[G.playIdx])) G.playIdx = 1; // there is no defense to see behind a kick
  const pick = G.defPick;
  G.defPick = null;
  setupPlay(); // lines up in the coach's call
  coachCall = current();
  if (pick) {
    G.defPick = pick;
    setupPlay();
  }
  setMode('dcall');
  openedAt = performance.now();
  show();
}

function call(change) {
  G.defPick = { ...current(), ...change };
  setupPlay();
  show();
}

function show() {
  const dist = G.fdY <= 90 ? 'GOAL' : Math.max(1, Math.round((G.losY - G.fdY) / PPY));
  const them = theirs(),
    down = G.two ? '2-PT TRY' : ORD[Math.min(G.down, 4)] + ' & ' + dist;
  $('dinfo').textContent = them
    ? ROSTER.away.name + ' DEFENSE.  ' + down
    : ROSTER.away.name + ' SHOW ' + formationOf(G.aiForm).label.join(', ') + '.  ' + down;
  $('dtitle').textContent = them ? 'PICK THEIR DEFENSE' : 'CALL THE DEFENSE';
  $('dgo').textContent = them ? 'PICK YOUR PLAY' : 'BREAK HUDDLE';
  $('dback').hidden = !them;
  for (const b of $('dpkg').children) b.classList.toggle('on', b.dataset.v === G.pkg);
  for (const b of $('dcalls').children) {
    b.hidden = b.dataset.pkg !== G.pkg;
    b.classList.toggle('on', b.dataset.v === G.call);
  }
  for (const b of $('dblitz').children) {
    b.dataset.is = doing(b.dataset.v);
    b.lastChild.textContent = b.dataset.is.toUpperCase();
  }
  $('dlast').disabled = !lastCall();
  syncTimeouts();
  drawPreview($('dprev'));
}

const lastCall = () => (theirs() ? G.testLast && G.testLast.def : G.lastCall);

/* The two teams as they stand, turned the way the field is for you: the other side at the top. */
function drawPreview(cvs) {
  const c = cvs.getContext('2d'),
    them = theirs(),
    LOS = them ? cvs.height - 44 : 62,
    y = sy => Math.round(LOS + (them ? sy - G.losY : G.losY - sy)),
    O = them ? ROSTER.home : ROSTER.away, // the team with the ball
    X = them ? ROSTER.away : ROSTER.home;
  c.clearRect(0, 0, W, cvs.height);
  for (let k = -8; k < 8; k++) {
    c.fillStyle = k % 2 ? '#2a7d35' : '#2f8c3b';
    c.fillRect(0, LOS + k * 5 * PPY, W, 5 * PPY);
  }
  c.fillStyle = '#6cb6ff';
  c.fillRect(0, LOS, W, 1);
  const RED = '#ff9a9a';
  c.lineWidth = 1;
  for (const d of world.defs) {
    const z = areaOf(d),
      rush = d.blitz || d.role === 'DL';
    c.strokeStyle = d.blitz ? '#ffd23f' : d.fake ? '#7fd4ff' : RED; // blue: a fake, and where he really goes
    c.setLineDash(rush ? [] : [3, 3]);
    c.beginPath();
    if (z) {
      c.arc(z.x, y(z.y), z.r, 0, Math.PI * 2);
      c.fillStyle = 'rgba(255,110,110,.14)';
      c.fill();
    } else if (rush) {
      const vx = world.qb.x - d.x,
        vy = y(world.qb.y) - y(d.y),
        l = Math.hypot(vx, vy) || 1,
        len = d.blitz ? Math.min(l - 8, 44) : 16;
      c.moveTo(d.x, y(d.y));
      c.lineTo(d.x + (vx / l) * len, y(d.y) + (vy / l) * len);
      c.lineWidth = d.blitz ? 3 : 1;
    } else if (d.cover) {
      c.moveTo(d.x, y(d.y));
      c.lineTo(d.cover.x, y(d.cover.y));
    }
    if (z && d.fake) {
      c.moveTo(d.x, y(d.y));
      c.lineTo(z.x, y(z.y));
    }
    c.stroke();
    c.lineWidth = 1;
  }
  c.setLineDash([]);
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.font = '8px "Press Start 2P", monospace';
  const dot = (p, color, label) => {
    c.fillStyle = '#0a0e15';
    c.fillRect(Math.round(p.x) - 5, y(p.y) - 5, 10, 10);
    c.fillStyle = color;
    c.fillRect(Math.round(p.x) - 4, y(p.y) - 4, 8, 8);
    if (label === undefined) return;
    c.fillStyle = '#000';
    c.fillText(label, p.x + 1, y(p.y) - 10);
    c.fillStyle = '#fff';
    c.fillText(label, p.x, y(p.y) - 11);
  };
  for (const o of world.oline) dot(o, O.kit.dark);
  dot(world.qb, O.kit.main, 'QB');
  for (const r of world.recv) dot(r, O.kit.main, r.no);
  for (const d of world.defs) dot(d, X.kit.main, d.role === 'DL' ? undefined : d.role); // the linemen are plain to see
}

/* The second tap of a double tap (to clear the last play) does not call the defense by itself. */
const settled = () => performance.now() - openedAt > 350;

export function breakDefense() {
  if (G.mode !== 'huddle' && (G.mode !== 'dcall' || !settled())) return; // from the huddle it is your coach's call
  if (theirs()) {
    G.defPick = current(); // as shown, the coach's call included
    openCall('huddle');
    return;
  }
  G.lastCall = current();
  if (!breakHuddle()) return;
  setMode('pre');
}

/* A button that makes part of the call; `change` says which part once it is tapped. */
function option(host, value, label, change) {
  const b = document.createElement('button');
  b.type = 'button';
  b.dataset.v = value;
  b.textContent = label;
  b.addEventListener('click', () => {
    sfx.step();
    call(change());
  });
  return $(host).appendChild(b);
}

/* A position's button goes round: he stays home, he comes, he only shows it. */
const NEXT = { off: 'blitz', blitz: 'fake', fake: 'off' };
function blitzer(role) {
  const b = document.createElement('button');
  b.type = 'button';
  b.dataset.v = role;
  b.append(role, document.createElement('small'));
  b.addEventListener('click', () => {
    const to = NEXT[doing(role)],
      { blitz, fake } = current(),
      rest = { blitz: blitz.filter(r => r !== role), fake: fake.filter(r => r !== role) };
    if (to !== 'off') rest[to].push(role);
    sfx.step();
    call(rest);
  });
  $('dblitz').appendChild(b);
}

export function initDefCall() {
  for (const [pkg, { name, calls }] of Object.entries(PACKAGES)) {
    option('dpkg', pkg, name, () => ({ pkg, call: calls.includes(G.call) ? G.call : calls[0] })); // the same call, where this package has it
    for (const id of calls) option('dcalls', id, CALLS[id].name, () => ({ pkg, call: id })).dataset.pkg = pkg;
  }
  ROLES.forEach(blitzer);
  $('dcoach').addEventListener('click', () => call(coachCall));
  $('dlast').addEventListener('click', () => lastCall() && call(lastCall()));
  $('dback').addEventListener('click', () => {
    G.defPick = null;
    setupPlay();
    openHuddle();
  });
  $('dgo').addEventListener('click', breakDefense);
}
