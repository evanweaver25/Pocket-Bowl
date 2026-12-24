/* The crowd and the music, both made on the spot with Web Audio: there are no sound files, and the tune is our own.
   The crowd is built like an old console's: square-wave voices, one-bit grit, and volumes that move in steps.
   SND OFF silences everything; CROWD and MUSIC each turn only their own part off. */
import { $ } from './constants.js';
import { ac, muted, toggleMuted, unlockAudio } from './sound.js';
import { G, ball, userDef } from './state.js';
import { recallJson, remember } from './store.js';

let musicOn = true,
  crowdOn = true;
const KEY = 'pocketbowl.sound';

const BEAT = 0.16, // s between the steps of the crowd's murmur and chant
  FRAME = 1 / 20; // s between volume steps in a cheer or a groan

let bus = null, // the audio nodes, built the first time there is a context
  wait = 0;

/* One-bit noise from a 15-bit shift register, each bit held for a while: the crunch of an old noise channel, not a hiss. */
function grit() {
  const n = Math.floor(ac.sampleRate * 1.5),
    buf = ac.createBuffer(1, n, ac.sampleRate),
    d = buf.getChannelData(0),
    hold = ac.sampleRate / 3200;
  let reg = 1;
  for (let i = 0, next = 0; i < n; i++) {
    if (i >= next) {
      reg = (reg >> 1) | (((reg ^ (reg >> 1)) & 1) << 14);
      next += hold;
    }
    d[i] = reg & 1 ? 1 : -1;
  }
  return buf;
}

function build() {
  const master = ac.createGain(),
    music = ac.createGain();
  master.connect(ac.destination);
  music.gain.value = 0;
  music.connect(master);
  const hiss = ac.createBuffer(1, Math.floor(ac.sampleRate * 0.2), ac.sampleRate),
    d = hiss.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const crowd = ac.createGain();
  crowd.gain.value = 0;
  crowd.connect(master);
  bus = { music, crowd, hiss, grit: grit(), step: 0, next: 0, beat: 0, nextBeat: 0 };
}

/* How loud the stands are while nothing special is happening. */
function crowdBase() {
  if (G.mode === 'title' || G.sim) return 0;
  if (G.mode === 'pre') return userDef() ? 0.6 : 0.32; // they make noise when you are on defense and hush for your snap
  if (G.mode === 'live') return ball.flying ? 0.75 : userDef() ? 0.55 : 0.45;
  if (G.mode === 'kick') return 0.45;
  return 0.28;
}

/* Set a volume in even steps along `shape`, a list from 0 to 15 as the old sound chips had it. */
function steps(gain, t, shape, vol) {
  gain.value = 0; // silent until the first step, or a new voice opens with a click
  shape.forEach((v, i) => gain.setValueAtTime((v / 15) * vol, t + i * FRAME));
  gain.setValueAtTime(0, t + shape.length * FRAME);
}

/* A burst of grit. A higher `rate` is brighter. */
function crunch(t, shape, vol, rate) {
  const s = ac.createBufferSource(),
    g = ac.createGain();
  s.buffer = bus.grit;
  s.loop = true;
  s.playbackRate.value = rate;
  steps(g.gain, t, shape, vol);
  s.connect(g);
  g.connect(bus.crowd);
  s.start(t, Math.random());
  s.stop(t + shape.length * FRAME + 0.02);
}

/* A voice that hops through `notes` (MIDI numbers), one volume step each. */
function voice(t, notes, shape, vol, detune) {
  const o = ac.createOscillator(),
    g = ac.createGain();
  o.type = 'square';
  o.detune.value = detune;
  notes.forEach((n, i) => o.frequency.setValueAtTime(hz(n), t + i * FRAME));
  steps(g.gain, t, shape, vol);
  o.connect(g);
  g.connect(bus.crowd);
  o.start(t);
  o.stop(t + shape.length * FRAME + 0.02);
}

/* A play went well (or badly) for the home side. `level` runs from 0 to 1. */
export function crowdReact(good, level) {
  if (!ac || !bus || muted || !crowdOn) return;
  if (good) cheer(level);
  else groan(level);
}

/* "Yeaaah!": voices climb together and hold with a wobble over a crunchy roar, with whistles for the biggest plays. */
function cheer(level) {
  const t = ac.currentTime + 0.02,
    n = Math.round(12 + 20 * level),
    shape = Array.from({ length: n }, (_, i) => Math.round(15 * Math.min((i + 1) / 4, 1) * (1 - i / n)));
  crunch(t, shape, 0.05 * level, 0.8);
  [52, 59, 64, 67].forEach((top, k) => {
    const notes = shape.map((_, i) => top - Math.max(0, 6 - i) + (i > 6 && (i >> 1) % 2 ? 1 : 0));
    voice(t + k * 0.03, notes, shape, 0.018 * level, k * 9 - 14);
  });
  if (level < 0.8) return;
  for (const at of [0.35, 0.8]) voice(t + at, [84, 88, 91, 91, 88, 84], [6, 12, 15, 12, 8, 4], 0.012, 0);
}

/* "Awww": the same voices sinking a step at a time. */
function groan(level) {
  const t = ac.currentTime + 0.02,
    shape = Array.from({ length: 24 }, (_, i) => Math.round(15 * Math.min((i + 1) / 3, 1) * (1 - i / 26)));
  [47, 52, 55, 59].forEach((top, k) => {
    const notes = shape.map((_, i) => top - Math.floor(i / 4));
    voice(t + k * 0.03, notes, shape, 0.018 * level, k * 11 - 16);
  });
}

/* One step of the stands between plays: a few short low voices, and a stomp, stomp, clap when your defense is lined up. */
const MURMUR = [40, 43, 45, 47, 50, 52, 55];
function murmur(i, t, level) {
  for (let k = 0; k < 2; k++) {
    if (Math.random() > 0.3 + level * 0.6) continue;
    const n = MURMUR[Math.floor(Math.random() * MURMUR.length)];
    voice(t + Math.random() * 0.08, [n, n + 1, n], [9, 13, 6], 0.022 * level, Math.random() * 40 - 20);
  }
  if (G.mode !== 'pre' || !userDef()) return;
  const s = i % 8;
  if (s === 0 || s === 2) note(t, 120, 0.13, 'triangle', 0.16, 48, bus.crowd);
  if (s === 4) crunch(t, [15, 9, 4], 0.05, 1.8);
}

/* ---- music: eight bars in E minor ---- */
const STEP = 60 / 118 / 4; // one sixteenth note, s
const BASS = [40, 40, 36, 38, 40, 40, 43, 38]; // the root of each bar (MIDI note numbers)
const LEAD = [
  '64 . 67 . 71 . . . 69 . 67 . 64 . . .',
  '64 . 67 . 71 . 74 . 71 . . . . . . .',
  '72 . . 71 . . 67 . 64 . 67 . 72 . . .',
  '74 . . 72 . . 69 . 66 . 69 . 74 . . .',
  '76 . . . 71 . . . 67 . 69 . 71 . . .',
  '76 . . . 79 . 76 . 74 . 71 . . . . .',
  '74 . 71 . 67 . 71 . 74 . . . 79 . . .',
  '78 . 76 . 74 . 69 . 71 . . . . . . .'
].map(bar => bar.split(' ').map(Number));
const hz = n => 440 * Math.pow(2, (n - 69) / 12);

function note(t, freq, len, type, vol, slide, out = bus.music) {
  const o = ac.createOscillator(),
    g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + len);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g);
  g.connect(out);
  o.start(t);
  o.stop(t + len + 0.02);
}

function hit(t, len, vol, freq) {
  const s = ac.createBufferSource(),
    f = ac.createBiquadFilter(),
    g = ac.createGain();
  s.buffer = bus.hiss;
  f.type = 'highpass';
  f.frequency.value = freq;
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  s.connect(f);
  f.connect(g);
  g.connect(bus.music);
  s.start(t);
  s.stop(t + len + 0.02);
}

function playStep(i, t) {
  const bar = Math.floor(i / 16),
    s = i % 16,
    lead = LEAD[bar][s];
  if (lead) note(t, hz(lead), STEP * 1.8, 'square', 0.028);
  if ([0, 3, 6, 8, 11, 14].includes(s))
    note(t, hz(BASS[bar] + (s === 6 || s === 14 ? 12 : 0)), STEP * 1.7, 'triangle', 0.11);
  if (s === 0 || s === 8 || s === 10) note(t, 130, 0.11, 'sine', 0.16, 45); // kick drum
  if (s === 4 || s === 12) hit(t, 0.1, 0.06, 1500); // snare
  if (s % 2 === 0) hit(t, 0.03, 0.022, 7000); // hat
}

// a season game being simulated runs through every mode behind the menus: the menu's music goes on
const musicLevel = () =>
  G.sim || G.mode === 'title' ? 1 : ['huddle', 'call', 'dcall', 'pat', 'half', 'final'].includes(G.mode) ? 0.55 : 0;

/* Called every frame. */
export function tickAmbience(dt) {
  if (!ac || ac.state !== 'running') return;
  if (!bus) build();
  const now = ac.currentTime,
    tune = musicOn && !muted ? musicLevel() : 0,
    stands = crowdOn && !muted ? crowdBase() : 0;
  if (tune) {
    if (bus.next < now) {
      // starting again after a gap: from the top of a bar
      bus.step -= bus.step % 16;
      bus.next = now + 0.05;
    }
    while (bus.next < now + (G.sim ? 0.6 : 0.2)) {
      // further ahead while a simulation keeps the phone busy
      playStep(bus.step, bus.next);
      bus.step = (bus.step + 1) % (LEAD.length * 16);
      bus.next += STEP;
    }
  }
  if (stands) {
    if (bus.nextBeat < now) {
      bus.beat = 0;
      bus.nextBeat = now + 0.05;
    }
    while (bus.nextBeat < now + 0.2) {
      murmur(bus.beat++, bus.nextBeat, stands);
      bus.nextBeat += BEAT;
    }
  }
  if ((wait -= dt) > 0) return;
  wait = 0.08;
  bus.crowd.gain.setTargetAtTime(crowdOn && !muted ? 1 : 0, now, 0.03);
  bus.music.gain.setTargetAtTime(tune, now, 0.12);
}

/* The buttons on the main menu say ON or OFF; the small ones during a game are crossed out when off. */
const BUTTONS = {
  SND: { ids: ['mute', 'sndBtn'], on: () => !muted, flip: toggleMuted },
  CROWD: { ids: ['crowd', 'crowdBtn'], on: () => crowdOn, flip: () => (crowdOn = !crowdOn) },
  MUSIC: { ids: ['music', 'musBtn'], on: () => musicOn, flip: () => (musicOn = !musicOn) }
};

function labels() {
  for (const [name, { ids, on }] of Object.entries(BUTTONS)) {
    $(ids[1]).textContent = name + (on() ? ' ON' : ' OFF');
    for (const id of ids) {
      $(id).setAttribute('aria-pressed', on());
      $(id).classList.toggle('silent', !on() || muted);
    }
  }
}

export function initAmbience() {
  const s = recallJson(KEY) || {};
  if (s.muted) toggleMuted();
  musicOn = s.musicOn !== false;
  crowdOn = s.crowdOn !== false;
  for (const { ids, flip } of Object.values(BUTTONS))
    for (const id of ids)
      $(id).addEventListener('click', () => {
        flip();
        unlockAudio();
        labels();
        remember(KEY, JSON.stringify({ muted, musicOn, crowdOn }));
      });
  labels();
  // browsers only let a page make sound after a tap or a key
  for (const ev of ['pointerdown', 'touchend', 'click', 'keydown']) addEventListener(ev, unlockAudio, true);
  // a phone should go quiet when the page is put away
  document.addEventListener('visibilitychange', () => {
    if (!ac) return;
    if (document.hidden) ac.suspend();
    else ac.resume();
  });
}
