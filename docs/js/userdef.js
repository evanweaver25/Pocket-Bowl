/* The player's defender: moving, switching, dashing and jumping. */
import { HELP_PUSH } from './blocking.js';
import { W, WORLD_H, clamp } from './constants.js';
import { sfx } from './sound.js';
import { ball, world } from './state.js';
import { DASH_SPEED, HIT_COST, startDash, startJump, defPace } from './players.js';
import { say } from './ui.js';

/* Q or E before the snap: take the defender nearest in that direction. */
export function switchDef(dir) {
  const cur = world.ctrl;
  if (!cur) return;
  let best = null,
    bd = 1e9;
  for (const d of world.defs) {
    if (d === cur || (d.x - cur.x) * dir <= 1) continue;
    const dd = Math.hypot(d.x - cur.x, (d.y - cur.y) * 1.5) + Math.abs(d.x - cur.x) * 0.3;
    if (dd < bd) {
      bd = dd;
      best = d;
    }
  }
  if (best) {
    world.ctrl = best;
    sfx.step();
  }
}

/* The right stick on defense: drag it in any direction to DASH that way (a hit: faster, bigger tackle radius, costs stamina); tap it like a button to JUMP (swat or pick off the ball). */
export function defDash(dx, dy) {
  const d = world.ctrl;
  if (!d || d.act > 0 || d.block) return;
  if (d.stam < HIT_COST) {
    say('TOO TIRED TO HIT');
    return;
  }
  startDash(d, dx, dy);
  sfx.step();
}
export function defJump() {
  const d = world.ctrl;
  if (!d || d.act > 0 || d.block) return;
  startJump(d);
  sfx.step();
}
/* Keyboard F: dash straight at the ball carrier (or the ball), or at whoever he has been fooled into thinking has it. */
export function defAction() {
  const d = world.ctrl;
  if (!d) return;
  const t = d.fooled > 0 && ball.carrier === world.qb ? d.mark : ball.carrier || ball;
  defDash(t.x - d.x, t.y - d.y);
}

/* Every defender's jump, dash and lockout timers (the computer's defenders use them too). */
export function tickDefActions(dt) {
  for (const d of world.defs) {
    if (d.act > 0) d.act -= dt;
    if (d.jump > 0) d.jump -= dt;
    if (d.lunge > 0 && !d.leapt) {
      // a missed lunge leaves him on the ground a moment
      d.lunge -= dt;
      if (d.lunge <= 0) d.stun = Math.max(d.stun, d.stunT * 0.8);
    }
  }
}

/* Per frame: move the controlled defender. */
export function updateUserDef(dt, inp) {
  const d = world.ctrl;
  if (!d) return;
  d.px = d.x;
  d.py = d.y;
  let vx = 0,
    vy = 0,
    sp = d.speed;
  if (d.lunge > 0) {
    vx = d.ldx;
    vy = d.ldy;
    sp = d.speed * DASH_SPEED;
  } else if (inp.active) {
    vx = inp.x;
    vy = inp.y;
    sp = d.speed * defPace(d) * (d.block ? 0.25 * (d.helper ? HELP_PUSH : 1) : d.stun > 0 ? 0.35 : 1);
  }
  d.x = clamp(d.x + vx * sp * dt, 0, W);
  d.y = clamp(d.y + vy * sp * dt, 2, WORLD_H);
}
