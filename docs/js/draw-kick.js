/* Drawing for kicks: the goalposts, aim arrow and power bar. */
import { FONT, H, PPY, W, ctx } from './constants.js';
import { K, POST_HALF } from './kicking.js';
import { upright } from './render.js';
import { G, userOff } from './state.js';

const UP_H = 46;
export function drawGoalposts(cy) {
  const x0 = W / 2,
    y = 5 - cy;
  ctx.fillStyle = '#ffd23f';
  ctx.fillRect(x0 - 1, y, 3, 10); // stem
  ctx.fillRect(x0 - POST_HALF - 1, y - 1, POST_HALF * 2 + 3, 3); // crossbar
  ctx.fillRect(x0 - POST_HALF - 1, y - UP_H, 3, UP_H);
  ctx.fillRect(x0 + POST_HALF - 1, y - UP_H, 3, UP_H); // uprights, tall enough to read as posts and not look cut off
}

/* A kicked ball goes end over end: long, shorter, round as it points at the camera, and long again. Eight pictures make one turn, and the laces come round once.
   d: edge, b: leather, h: shine, w: laces. The frames are for a ball travelling up the screen. */
const LACED = ['..d..', '.dbd.', 'dbhbd', 'dbwbd', 'dbwbd', 'dbwbd', 'dbhbd', '.dbd.', '..d..'];
const LONG = ['..d..', '.dbd.', 'dbhbd', 'dbhbd', 'dbhbd', 'dbhbd', 'dbhbd', '.dbd.', '..d..'];
const MID = ['.ddd.', 'dbbbd', 'dbhbd', 'dbhbd', 'dbhbd', 'dbbbd', '.ddd.'];
const MID_LACES_LOW = ['.ddd.', 'dbbbd', 'dbhbd', 'dbhbd', 'dbwbd', 'dbwbd', '.ddd.'];
const MID_LACES_HIGH = ['.ddd.', 'dbwbd', 'dbwbd', 'dbhbd', 'dbhbd', 'dbbbd', '.ddd.'];
const ROUND = ['.ddd.', 'dbbbd', 'dbhbd', 'dbbbd', '.ddd.'];
const TUMBLE = [LACED, MID_LACES_LOW, ROUND, MID, LONG, MID, ROUND, MID_LACES_HIGH];
const TURNS_PER_SEC = 1.6;
const LEATHER = { d: '#3d2208', b: '#9a5a24', h: '#b8743a', w: '#ffffff' };

/* (x, y) is the middle of the ball, t the seconds it has been in the air; `down` is true when it travels down the screen, so it turns the other way. */
export function drawTumblingBall(x, y, t, down) {
  const n = TUMBLE.length,
    i = Math.floor(t * TURNS_PER_SEC * n) % n,
    rows = TUMBLE[down ? (n - i) % n : i],
    top = y - (rows.length >> 1);
  rows.forEach((row, r) => {
    for (let c = 0; c < row.length; c++) {
      if (row[c] === '.') continue;
      ctx.fillStyle = LEATHER[row[c]];
      ctx.fillRect(x - 2 + c, top + r, 1, 1);
    }
  });
}

export function drawKick(cy) {
  const cx = W / 2,
    sy = Math.round(K.spotY - cy);
  // the ball
  if (K.phase !== 'pre') {
    const bx = Math.round(K.bx),
      by = Math.round(K.by - cy),
      h = Math.round(K.bh);
    upright(by, () => {
      ctx.fillStyle = 'rgba(0,0,0,.35)';
      ctx.fillRect(bx - 2, by + 1, 5, 2);
      if (K.phase === 'fly') {
        drawTumblingBall(bx, by - h - 1, K.t, false);
        return;
      }
      ctx.fillStyle = '#7a4a1e';
      ctx.fillRect(bx - 1, by - h - 3, 3, 5);
      ctx.fillStyle = '#fff';
      ctx.fillRect(bx, by - h - 1, 1, 1);
    });
  } else {
    ctx.fillStyle = '#7a4a1e';
    ctx.fillRect(cx - 1, Math.round(G.losY + 0.3 * PPY - cy) - 3, 3, 5);
  }
  if (userOff() && (K.phase === 'aim' || K.phase === 'aimlock' || K.phase === 'power')) {
    const a = (K.ang * Math.PI) / 180,
      L = 74,
      ex = cx + Math.sin(a) * L,
      ey = sy - 8 - Math.cos(a) * L;
    const straight = Math.abs(K.ang) < 3,
      col = straight ? '#7dff7d' : '#ffd23f';
    ctx.fillStyle = 'rgba(255,255,255,.35)'; // the straight-ahead guide
    for (let i = 10; i < 120; i += 8) ctx.fillRect(cx, sy - 8 - i, 1, 3);
    ctx.strokeStyle = '#0a0e15';
    ctx.lineWidth = 6;
    ctx.lineCap = 'butt';
    ctx.beginPath();
    ctx.moveTo(cx, sy - 8);
    ctx.lineTo(ex, ey);
    ctx.stroke();
    ctx.strokeStyle = col;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, sy - 8);
    ctx.lineTo(ex, ey);
    ctx.stroke();
    const hx = Math.sin(a),
      hy = -Math.cos(a),
      px = -hy,
      py = hx;
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(ex + hx * 9, ey + hy * 9);
    ctx.lineTo(ex + px * 7, ey + py * 7);
    ctx.lineTo(ex - px * 7, ey - py * 7);
    ctx.closePath();
    ctx.fill();
  }
}

/* The words and the power bar: over the picture, whatever its zoom. */
export function drawKickPanel() {
  if (!userOff()) return;
  if (K.phase === 'aim' || K.phase === 'power') {
    const text = K.phase === 'aim' ? 'TAP TO STOP THE ARROW' : 'TAP TO SET POWER';
    ctx.font = '5px ' + FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(10,14,21,.8)';
    ctx.fillRect(W / 2 - text.length * 2.5 - 4, 8, text.length * 5 + 8, 11);
    ctx.fillStyle = '#fff';
    ctx.fillText(text, W / 2, 14);
  }
  if (K.phase === 'power' || K.phase === 'aimlock') {
    const bx = W - 38,
      top = 24,
      bh = H - 52,
      w = 16,
      p = K.phase === 'power' ? K.curPwr : 0;
    ctx.fillStyle = '#0a0e15';
    ctx.fillRect(bx - 2, top - 2, w + 4, bh + 4);
    ctx.fillStyle = '#26303f';
    ctx.fillRect(bx, top, w, bh);
    const hot = Math.round(bh * 0.2);
    ctx.fillStyle = '#5a2020';
    ctx.fillRect(bx, top, w, hot); // overswing zone
    const fh = Math.round(bh * p);
    ctx.fillStyle = p > 0.8 ? '#ff5a3d' : p > 0.6 ? '#ffd23f' : '#7dff7d';
    ctx.fillRect(bx, top + bh - fh, w, fh);
    const need = K.free ? 0 : K.D / K.maxD,
      ny = top + bh - Math.round(bh * Math.min(1, need));
    ctx.font = '5px ' + FONT;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    if (!K.free) {
      ctx.fillStyle = '#fff';
      ctx.fillRect(bx - 6, ny, w + 12, 2);
      ctx.fillText(need > 1 ? 'TOO FAR' : K.D + ' YD', bx - 8, ny + 1);
    }
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd23f';
    ctx.fillText('POWER', bx + w / 2, top - 10);
  }
}
