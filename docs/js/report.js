/* The halftime and final screens: the score by quarter and each team's best players so far. */
import { $, btn, el } from './constants.js';
import { everyone, ROSTER } from './roster.js';
import { G } from './state.js';
import { ST } from './stats.js';
import { setMode } from './ui.js';

const SETTLE = 500; // ms before a tap counts, so the tap that ended the last play does not close it
let shownAt = 0,
  next = null;

/* The best player at something: the one with the most of `score`, among those it `counts` for. */
function best(list, counts, score) {
  let top = null;
  for (const p of list) {
    const s = ST[p.id];
    if (s && counts(s) && (!top || score(s) > score(top.s))) top = { p, s };
  }
  return top;
}
const some = (n, word) => (n ? ', ' + n + ' ' + word : '');

/* [heading, player, line] for a side ('home' or 'away'). The quarterback is always there; the others once they have done something. */
export function leaders(side) {
  const team = ROSTER[side],
    all = everyone(team),
    q = ST[team.qb.id] || { cmp: 0, att: 0, pyd: 0, ptd: 0, int: 0 },
    offense = all.filter(p => !team.def.includes(p)),
    run = best(
      offense,
      s => s.rush,
      s => s.rsyd * 100 + s.rush
    ),
    rec = best(
      offense,
      s => s.rec,
      s => s.ryd * 100 + s.rec
    ),
    def = best(
      team.def,
      s => s.tkl + s.sck + s.int + s.brk,
      s => s.tkl + s.sck * 2 + s.int * 3 + s.brk * 1.5
    );
  return [
    ['QB', team.qb, q.cmp + '/' + q.att + ', ' + q.pyd + ' YD, ' + q.ptd + ' TD, ' + q.int + ' INT'],
    ['RUN', run && run.p, run && run.s.rush + ' CAR, ' + run.s.rsyd + ' YD, ' + run.s.rtd + ' TD'],
    ['REC', rec && rec.p, rec && rec.s.rec + ' REC, ' + rec.s.ryd + ' YD, ' + rec.s.ctd + ' TD'],
    [
      'DEF',
      def && def.p,
      def && def.s.tkl + ' TKL' + some(def.s.sck, 'SACK') + some(def.s.int, 'INT') + some(def.s.brk, 'PBU')
    ]
  ];
}

function scoreTable(half) {
  const box = el('div', 'qtable'),
    cols = ['1', '2', '3', '4', ...(G.ot ? ['OT'] : [])];
  box.style.gridTemplateColumns = '1fr ' + cols.map(() => '9cqh').join(' ') + ' 14cqh';
  const cells = (cls, list) => list.forEach((text, i) => box.appendChild(el('span', cls + (i ? '' : ' nm'), text)));
  cells('h', ['', ...cols, 'T']);
  for (const side of ['home', 'away']) {
    const line = G.line[side];
    cells(side === 'home' ? 'mine' : '', [
      ROSTER[side].name,
      ...cols.map((_, i) => (half && i > 1 ? '-' : line[i] || 0)),
      G[side]
    ]);
  }
  return box;
}

/* kind: 'half' or 'final'. `then` runs when the player taps on. */
export function openReport(kind, then) {
  const host = $('report'),
    half = kind === 'half',
    lead = G.home - G.away;
  host.textContent = '';
  host.append(
    el('h2', '', half ? 'HALFTIME' : G.ot ? 'FINAL (OVERTIME)' : 'FINAL'),
    el('p', 'how', half ? 'FIRST HALF' : lead > 0 ? 'YOU WIN!' : lead < 0 ? 'YOU LOSE' : 'TIE GAME'),
    ...((!half && G.ended?.news) || []).map(text => el('p', 'record', text)),
    scoreTable(half)
  );
  for (const side of ['home', 'away']) {
    const box = el('div', 'lead');
    box.style.setProperty('--kit', ROSTER[side].kit.main);
    box.appendChild(el('h3', '', ROSTER[side].name));
    for (const [label, p, line] of leaders(side)) {
      const row = el('div');
      row.append(el('span', 'k', label), el('b', '', p ? p.name : '-'), el('span', 'v', line || ''));
      box.appendChild(row);
    }
    host.appendChild(box);
  }
  host.appendChild(btn('', half ? 'TAP FOR THE 3RD QUARTER' : 'TAP TO CONTINUE')); // a tap anywhere does it
  next = then;
  shownAt = performance.now();
  setMode(kind);
  host.scrollTop = 0;
}

export function closeReport() {
  if (!next || performance.now() - shownAt < SETTLE) return;
  const then = next;
  next = null;
  then();
}

export function initReport() {
  $('report').addEventListener('click', closeReport);
}
