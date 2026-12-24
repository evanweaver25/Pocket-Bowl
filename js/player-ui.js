/* One player of the franchise: who he is, his ratings, contract, years, awards and stats, and the place to sign or cut him. */
import { archetype } from './archetypes.js';
import { badge } from './badges.js';
import { el } from './constants.js';
import { ROUNDS, deal, draftHim, longest, onClock, refusal, sign, takeTurn, worth } from './franchise.js';
import { lockPct } from './awards.js';
import { overall } from './overall.js';
import { grade } from './people.js';
import { ratingsOf } from './roster-ui.js';
import { back, button, changed, go, name, view } from './season-ui.js';
import { playerStats } from './season-stats.js';
import { played } from './season.js';
import { LONGEST } from './stats.js';
import { cells, money, owed, rated, tabs } from './office-ui.js';
import { traitOf } from './traits.js';

function panel(title, ...inside) {
  const box = el('div', 'panel');
  box.append(el('h3', '', title), ...inside);
  return box;
}
/* What a deal pays, year by year. */
function payTable(f, pay) {
  const cols = 'repeat(' + pay.length + ',1fr)',
    box = el('div', 'list pays');
  box.append(
    cells(
      'h',
      cols,
      pay.map((_, i) => 'YEAR ' + (f.year + i))
    ),
    cells('', cols, pay.map(money))
  );
  return box;
}

function contract(f, p) {
  const d = p.deal,
    left = d.pay.length;
  return panel(
    'CONTRACT: ' + (d.rising ? 'RISING' : 'FLAT') + ', ' + left + (left > 1 ? ' YEARS' : ' YEAR'),
    payTable(f, d.pay),
    ...(p.team === f.team && f.phase !== 'season'
      ? [el('p', 'small', 'CUT NOW: SAVES ' + money(d.pay[0]) + ' THIS YEAR. ' + owed(p))]
      : [])
  );
}

/* Whether you may sign him now: your turn in free agency, or his deal with you ran out. */
const mayOffer = (f, p) => (p.held ? p.held === f.team : f.phase === 'market');
/* The terms to sign him on. */
function offer(f, p) {
  const most = longest(p),
    years = Math.min(view.years || Math.min(3, most), most),
    rising = !!view.rising && years > 1,
    no = refusal(f, p, years, rising),
    go = button('big', no || 'SIGN HIM', () => {
      if (p.held) sign(f, f.team, p.id, years, rising);
      else takeTurn(f, { id: p.id, years, rising });
      back();
      changed();
    });
  go.disabled ||= !!no;
  return panel(
    'OFFER',
    tabs(
      Array.from({ length: most }, (_, i) => [i + 1, i + 1 + 'YR']),
      years,
      years => ({ years })
    ),
    tabs(
      [
        [false, 'FLAT'],
        [true, 'RISING +10%']
      ],
      rising,
      rising => (years > 1 ? { rising } : {})
    ),
    payTable(f, deal(worth(p), years, rising).pay),
    go
  );
}

function pick(f, p) {
  const { round, number } = onClock(f);
  return panel(
    'ROUND ' + (round + 1) + ', PICK ' + number,
    payTable(f, deal(ROUNDS[round], 3, false).pay),
    button('big', 'DRAFT HIM', () => {
      draftHim(f, p.id);
      back();
      changed();
    })
  );
}

/* ---------- his seasons ---------- */

const defender = p => ['DL', 'LB', 'CB', 'S'].includes(p.pos);
const back4 = p => p.pos === 'CB' || p.pos === 'S';

/* A row of the STATS table: [label, value from a season's totals, false when PER GAME means nothing]. */
const n = (s, k) => s[k] || 0;
const sum = (label, ...keys) => [label, s => keys.reduce((t, k) => t + n(s, k), 0)];
const rate = (label, top, bottom, scale = 1) => [
  label,
  s => (s[bottom] ? +((scale * n(s, top)) / s[bottom]).toFixed(scale === 1 ? 1 : 0) : '-'),
  false
];
const best = (label, key) => [label, s => s[key] || '-', false];
const LOCK = ['LOCK %', s => lockPct(s) ?? '-', false];
const SCRIM = sum('SCRIMMAGE YDS', 'rsyd', 'ryd'),
  RUSH = sum('RUSH YDS', 'rsyd'),
  REC = sum('REC YDS', 'ryd'),
  TDS = sum('TOTAL TD', 'rtd', 'ctd'),
  FUM = sum('FUMBLES', 'fum');

/* What is shown for his position: the STATS rows, the four big numbers and the HISTORY columns. */
function sheet(p) {
  if (p.pos === 'QB') {
    const pass = sum('PASS YDS', 'pyd'),
      ptd = sum('PASS TD', 'ptd'),
      ints = sum('INTERCEPTIONS', 'int'),
      pct = rate('COMPLETION %', 'cmp', 'att', 100),
      tds = sum('TOTAL TD', 'ptd', 'rtd');
    return {
      rows: [
        pass,
        ptd,
        ints,
        pct,
        sum('COMPLETIONS', 'cmp'),
        sum('ATTEMPTS', 'att'),
        RUSH,
        sum('RUSH TD', 'rtd'),
        tds,
        FUM
      ],
      big: [pass, tds, ints, pct],
      cols: [
        ['PASS', pass],
        ['TD', ptd],
        ['INT', ints],
        ['RUSH', RUSH]
      ]
    };
  }
  if (p.pos === 'K') {
    const fg = sum('FIELD GOALS', 'fgm'),
      xp = sum('EXTRA POINTS', 'xpm'),
      long = best('LONGEST FG', 'fglng'),
      punt = rate('YDS / PUNT', 'puntyd', 'punts');
    return {
      rows: [fg, sum('FG TRIES', 'fga'), xp, sum('XP TRIES', 'xpa'), long, sum('PUNTS', 'punts'), punt],
      big: [fg, xp, long, punt],
      cols: [
        ['FG', fg],
        ['XP', xp],
        ['LONG', long],
        ['PUNTS', sum('PUNTS', 'punts')]
      ]
    };
  }
  if (defender(p)) {
    const tkl = sum('TACKLES', 'tkl'),
      sck = sum('SACKS', 'sck'),
      ints = sum('INTERCEPTIONS', 'int'),
      pbu = sum('PASSES BROKEN UP', 'brk'),
      lock = back4(p) ? [LOCK] : [];
    return {
      rows: [tkl, sck, ints, pbu, sum('FUMBLES FORCED', 'ff'), sum('FUMBLES RECOVERED', 'fr'), ...lock],
      big: back4(p) ? [tkl, ints, pbu, LOCK] : [tkl, sck, ints, pbu],
      cols: [['TKL', tkl], ['SACK', sck], ['INT', ints], ['PBU', pbu], ...(back4(p) ? [['LOCK', LOCK]] : [])]
    };
  }
  if (!['RB', 'WR', 'TE'].includes(p.pos)) return { rows: [], big: [], cols: [] }; // linemen: only the games they played
  return {
    rows: [
      SCRIM,
      RUSH,
      REC,
      TDS,
      sum('CARRIES', 'rush'),
      rate('YDS / CARRY', 'rsyd', 'rush'),
      sum('CATCHES', 'rec'),
      sum('RUSH TD', 'rtd'),
      sum('REC TD', 'ctd'),
      sum('DROPS', 'drp'),
      FUM
    ],
    big: [SCRIM, RUSH, REC, TDS],
    cols: [
      ['RUSH', RUSH],
      ['REC', REC],
      ['SCRIM', SCRIM],
      ['TD', TDS]
    ]
  };
}

/* His seasons, the latest first: the ones in his history, and the one being played. */
function seasons(f, p) {
  const list = p.past.map(y => ({ ...y })),
    s = f.season;
  if (s && p.team && !list.some(y => y.year === s.number))
    list.push({
      year: s.number,
      team: p.team,
      ovr: overall(p),
      games: played(s, p),
      stats: s.stats[p.id] || {},
      won: []
    });
  return list.sort((a, b) => b.year - a.year);
}
function career(list) {
  const stats = {};
  for (const y of list)
    for (const [k, v] of Object.entries(y.stats))
      stats[k] = LONGEST.includes(k) ? Math.max(stats[k] ?? v, v) : n(stats, k) + v;
  return { games: list.reduce((t, y) => t + y.games, 0), stats };
}

const shown = v => (typeof v === 'number' ? v.toLocaleString('en-US') : v);
const each = ([, value, divides = true], y) => (divides ? (y.games ? (value(y.stats) / y.games).toFixed(1) : '-') : '');
function table(cls, cols, heads, rows) {
  const box = el('div', 'list sheet ' + cls);
  box.appendChild(cells('h', cols, heads));
  for (const { list, mine } of rows) box.appendChild(cells(mine ? 'mine' : '', cols, list));
  return box;
}
const none = () => el('p', 'small', 'NO GAMES YET.');

function tiles(f, p, list) {
  const now = list[0];
  if (!now) return [none()];
  const box = el('div', 'tiles'),
    { big } = sheet(p),
    games = ['GAMES PLAYED', () => now.games, false];
  for (const row of big.length ? big : [games]) {
    const [label, value, divides = true] = row,
      tile = el('div', 'tile');
    tile.append(
      el('span', '', label),
      el('b', '', shown(value(now.stats))),
      el('small', '', divides ? each(row, now) + ' PER GAME' : '')
    );
    box.appendChild(tile);
  }
  return [
    el('h3', '', 'YEAR ' + now.year + ', ' + now.games + (now.games === 1 ? ' GAME' : ' GAMES') + ' PLAYED'),
    box
  ];
}

function statSheet(p, list) {
  const now = list[0];
  if (!now) return none();
  const all = career(list),
    games = y => [shown(y.games), ''];
  return table(
    'totals',
    '1fr 17cqh 15cqh 17cqh 15cqh',
    ['', 'YEAR ' + now.year, 'PER GAME', 'CAREER', 'PER GAME'],
    [
      { list: ['GAMES PLAYED', ...games(now), ...games(all)] },
      ...sheet(p).rows.map(row => ({
        list: [row[0], shown(row[1](now.stats)), each(row, now), shown(row[1](all.stats)), each(row, all)]
      }))
    ]
  );
}

function history(p, list) {
  if (!list.length) return none();
  const { cols } = sheet(p),
    grid = '1fr 2fr 1fr 1fr ' + '1.4fr '.repeat(cols.length) + '2fr',
    line = (y, won) =>
      cols
        .map(([label, [, value]]) => shown(value(y.stats)) + (label === 'LOCK' && value(y.stats) !== '-' ? '%' : ''))
        .concat(won);
  return table(
    'years',
    grid,
    ['YEAR', 'TEAM', 'GP', 'OVR', ...cols.map(c => c[0]), 'AWARDS'],
    [
      ...list.map(y => ({ list: [y.year, name(y.team), y.games, rated(y.ovr), ...line(y, y.won.join(', ') || '-')] })),
      { list: ['ALL', '', career(list).games, '', ...line(career(list), '')], mine: true }
    ]
  );
}

function ratings(p) {
  const type = archetype(p),
    all = el('div', 'rates');
  for (const k of ratingsOf(p.pos)) {
    const one = el('span', '', k.toUpperCase() + ' ');
    one.appendChild(rated(p[k]));
    all.appendChild(one);
  }
  return panel(type ? 'RATINGS: ' + type.name : 'RATINGS', all);
}

/* His deal in one line. */
function deal1(f, p) {
  const d = p.deal,
    box = el('div', 'deal');
  box.append(
    el('b', '', 'CONTRACT'),
    el('span', '', (d.rising ? 'RISING' : 'FLAT') + ', ' + d.pay.length + (d.pay.length > 1 ? ' YRS' : ' YR')),
    ...d.pay.map((v, i) => el('span', '', 'YEAR ' + (f.year + i) + ': ' + money(v)))
  );
  return box;
}

const status = p =>
  p.team ? name(p.team) : !p.held ? 'FREE AGENT' : p.held === 'draft' ? 'ROOKIE' : name(p.held) + ' (DEAL IS UP)';

const TABS = [
  ['summary', 'SUMMARY'],
  ['stats', 'STATS'],
  ['history', 'HISTORY'],
  ['ratings', 'RATINGS + DEAL']
];

export function playerPage(host, f) {
  const p = f.players[view.id],
    head = el('div', 'bar phead'),
    who = el('h2', '', '#' + p.no + ' ' + p.first + ' ' + p.name),
    chip = (label, value) => {
      const box = el('div', 'chip', label);
      box.appendChild(value);
      return box;
    };
  who.append(badge(traitOf(p)), el('small', '', p.pos + ' - ' + status(p)));
  head.append(who, chip('OVR', rated(overall(p))), chip('POT', el('b', '', grade(p))), chip('AGE', el('b', '', p.age)));
  if (p.team === f.team && f.phase !== 'season') head.appendChild(button('cut', 'CUT', () => go('cut', { id: p.id })));
  host.appendChild(head);
  if (view.tab === 'log') {
    playerStats(host, p, f.season);
    return;
  }
  const tab = TABS.some(([t]) => t === view.tab) ? view.tab : 'summary',
    list = seasons(f, p);
  const bar = tabs(TABS, tab, tab => ({ tab }));
  bar.classList.add('sections');
  host.appendChild(bar);
  if (tab === 'stats') host.appendChild(statSheet(p, list));
  else if (tab === 'history') host.appendChild(history(p, list));
  else if (tab === 'ratings') {
    host.appendChild(ratings(p));
    if (p.team) host.appendChild(contract(f, p));
  } else {
    // what you can do about him comes first
    if (!p.team && mayOffer(f, p)) host.appendChild(offer(f, p));
    else if (p.held === 'draft' && f.phase === 'draft') host.appendChild(pick(f, p));
    host.append(...tiles(f, p, list));
    if (p.team) host.appendChild(deal1(f, p));
  }
  if (f.season)
    host.appendChild(
      button('gamelog', 'YEAR ' + f.season.number + ' GAME LOG', () => go('player', { id: p.id, tab: 'log' }))
    );
}
