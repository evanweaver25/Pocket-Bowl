/* Sound effects (the crowd and the music are in ambience.js). */
import { G } from './state.js';

export let ac = null,
  muted = false;

export function unlockAudio() {
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    if (ac.state === 'suspended') ac.resume();
  } catch (_) {}
}

export function beep(f, d, type, v, slide, delay) {
  if (muted || !ac || G.sim) return; // a simulated game makes no noise
  try {
    const t0 = ac.currentTime + (delay || 0),
      o = ac.createOscillator(),
      g = ac.createGain();
    o.type = type || 'square';
    o.frequency.setValueAtTime(f, t0);
    if (slide) o.frequency.linearRampToValueAtTime(Math.max(30, f + slide), t0 + d);
    g.gain.setValueAtTime(v || 0.04, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
    o.connect(g);
    g.connect(ac.destination);
    o.start(t0);
    o.stop(t0 + d + 0.02);
  } catch (_) {}
}

export const sfx = {
  snap: () => {
    beep(180, 0.06);
    beep(240, 0.06, 'square', 0.04, 0, 0.07);
  },
  throw: () => beep(420, 0.16, 'square', 0.04, 260),
  catch: () => {
    beep(660, 0.06);
    beep(990, 0.09, 'square', 0.04, 0, 0.06);
  },
  hit: () => beep(140, 0.22, 'sawtooth', 0.07, -90),
  miss: () => beep(220, 0.25, 'triangle', 0.06, -120),
  td: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => beep(f, 0.13, 'square', 0.045, 0, i * 0.12)),
  first: () => {
    beep(784, 0.08);
    beep(1175, 0.12, 'square', 0.04, 0, 0.09);
  },
  step: () => beep(520, 0.06, 'square', 0.03, 260),
  whiff: () => beep(260, 0.12, 'triangle', 0.05, -80)
};

export function toggleMuted() {
  muted = !muted;
}
