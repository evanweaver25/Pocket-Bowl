/* The pieces the franchise pages are built from. */
import { badge } from './badges.js';
import { el } from './constants.js';
import { tier } from './overall.js';
import { TEAMS } from './roster.js';
import { button, go, refresh, view } from './season-ui.js';
import { traitOf } from './traits.js';

export const money = v => '$' + v / 10 + 'M';
export const rated = v => el('b', tier(v), v);
export const some = (n, one, many = one + 'S') => n + ' ' + (n === 1 ? one : many);
export const short = p => p.first[0] + '. ' + p.name;
export const box = (cls, ...inside) => {
  const b = el('div', cls);
  b.append(...inside.filter(x => x !== null && x !== undefined && x !== ''));
  return b;
};
/* Gives a box the color of a team. */
export const kit = (node, team) => (node.style.setProperty('--kit', TEAMS[team].kit.main), node);

/* A line of a table; each cell is text or something already built. */
export function cells(cls, cols, list) {
  const r = el('div', 'trow ' + cls);
  r.style.gridTemplateColumns = cols;
  for (const c of list) {
    const box = el('span');
    box.append(c);
    r.appendChild(box);
  }
  return r;
}
/* His name, which opens his page, and the badge of his trait. */
export function person(p) {
  const both = el('span', 'who');
  both.append(
    button('link', short(p), () => go('player', { id: p.id })),
    badge(traitOf(p))
  );
  return both;
}
/* Buttons side by side, one of them on; `set` is what a tap changes about the page. */
export function tabs(list, on, set) {
  const host = el('div', 'pick');
  for (const [value, label] of list)
    host.appendChild(
      button(value === on ? 'on' : '', label, () => {
        Object.assign(view, set(value));
        refresh();
      })
    );
  return host;
}

/* What a deal pays, year by year. */
export function payYears(f, pay) {
  const cols = 'repeat(' + pay.length + ',1fr)';
  return box(
    'list pays',
    cells(
      'h',
      cols,
      pay.map((_, i) => 'YEAR ' + (f.year + i))
    ),
    cells('', cols, pay.map(money))
  );
}

/* A line of the one table for players: his position on the left, his name, then the columns. */
export const slot = (text, cls = '') => el('span', 'slot ' + cls, text),
  tableRow = (cls, place, nm, vals) => box('tr2 ' + cls, place, nm, ...vals.map(v => box('c', v))),
  nameOf = (p, no) =>
    box(
      'nm',
      button('link', short(p), () => go('player', { id: p.id })),
      badge(traitOf(p)) || '',
      no ? el('em', 'num', no) : ''
    );
export const LONG = {
  QB: 'QUARTERBACK',
  RB: 'RUNNING BACKS',
  WR: 'WIDE RECEIVERS',
  TE: 'TIGHT ENDS',
  OL: 'OFFENSIVE LINE',
  K: 'KICKER',
  DL: 'DEFENSIVE LINE',
  LB: 'LINEBACKERS',
  CB: 'CORNERBACKS',
  S: 'SAFETIES'
};
