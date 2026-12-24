/* Game stats and the stats screen. */
import { $, el, screenEl } from './constants.js';
import { overall } from './overall.js';
import { ROSTER } from './roster.js';

export const ST = {};

export const resetStats = () => {
  for (const k in ST) delete ST[k];
};

/* Everything counted for a player in one game. `int` is thrown for a quarterback and caught for a defender. */
const blankStats = () => ({
  gp: 0, // 1 once the game is over, for anyone who was on the field
  cmp: 0,
  att: 0,
  pyd: 0,
  ptd: 0,
  rec: 0,
  ryd: 0,
  ctd: 0,
  drp: 0,
  rush: 0,
  rsyd: 0,
  rtd: 0,
  rlng: 0,
  cbt: 0,
  rbt: 0,
  cvr: 0,
  lck: 0,
  tkl: 0,
  brk: 0,
  sck: 0,
  int: 0,
  fum: 0,
  ff: 0,
  fr: 0,
  fgm: 0,
  fga: 0,
  fglng: 0,
  xpm: 0,
  xpa: 0,
  punts: 0,
  puntyd: 0
});
export const LONGEST = ['rlng', 'fglng']; // kept as the best one, not added up

export const stat = p => ST[p.id] || (ST[p.id] = blankStats());
/* Did more than take the field. */
export const didSomething = s => Object.entries(s || {}).some(([k, v]) => k !== 'gp' && v);

/* A field goal ('fg') or extra point ('xp') by a kicker, from D yards. */
export function kicked(k, kind, good, D) {
  const s = stat(k);
  s[kind + 'a']++;
  if (!good) return;
  s[kind + 'm']++;
  if (kind === 'fg') s.fglng = Math.max(s.fglng, D);
}

const used = () => ROSTER.home.bench.filter(p => didSomething(ST[p.id])); // bench players who have done something

export const STAB = [
  {
    name: 'QB',
    cols: ['CMP', 'ATT', 'PASS YDS', 'INT'],
    keys: ['cmp', 'att', 'pyd', 'int'],
    list: () => [ROSTER.home.qb]
  },
  {
    name: 'RECEIVING',
    cols: ['CATCH', 'YDS', 'DROPS', 'BRK TKL'],
    keys: ['rec', 'ryd', 'drp', 'cbt'],
    list: () => [...ROSTER.home.skill, ...used()],
    pos: true
  },
  {
    name: 'RUSHING',
    cols: ['RUSHES', 'RUSH YDS', 'AVG', 'BRK TKL'],
    keys: ['rush', 'rsyd', 'avg', 'rbt'],
    list: () => [ROSTER.home.qb, ...ROSTER.home.skill, ...used()],
    pos: true
  },
  {
    name: 'DEFENSE',
    cols: ['TKL', 'BRK', 'SACKS', 'INT'],
    keys: ['tkl', 'brk', 'sck', 'int'],
    list: () => ROSTER.home.def,
    pos: true
  }
];

/* A row of cells laid out by `cols`, a grid template. */
export function row(cls, cols, cells) {
  const r = el('div', 'srow ' + cls);
  r.style.gridTemplateColumns = cols;
  for (const c of cells) r.appendChild(el('span', '', c));
  return r;
}

let statTab = 0;
export function setStatTab(i) {
  statTab = i;
  buildStats();
}

function buildStats() {
  const t = STAB[statTab],
    host = $('sbody');
  host.textContent = '';
  document.querySelectorAll('.stab').forEach((b, i) => b.classList.toggle('on', i === statTab));
  const cols = '1fr 6cqh ' + (t.pos ? '6cqh ' : '') + t.cols.map(() => '11.6cqh').join(' ');
  host.appendChild(row('h', cols, ['PLAYER', 'OVR', ...(t.pos ? ['POS'] : []), ...t.cols]));
  const rows = t
    .list()
    .filter(p => !p.standIn)
    .map(p => ({ p, s: stat(p) }));
  const score = x =>
    statTab === 3 ? x.tkl + x.brk + x.sck + x.int : statTab === 0 ? x.pyd : statTab === 1 ? x.ryd : x.rsyd;
  rows.sort((a, b) => score(b.s) - score(a.s));
  for (const { p, s } of rows) {
    const v = t.keys.map(k => (k === 'avg' ? (s.rush ? (s.rsyd / s.rush).toFixed(1) : '-') : s[k] || 0));
    host.appendChild(
      row('o', cols, ['#' + p.no + ' ' + p.first[0] + '. ' + p.name, overall(p), ...(t.pos ? [p.pos] : []), ...v])
    );
  }
}

export function toggleStats(on) {
  screenEl.classList.toggle('stats', on);
  if (on) buildStats();
}
