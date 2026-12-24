/* The season's stats screens: every team's players, the league leaders and one player's games and years. They read a `book`,
   which is a season (season.js), and the franchise's clubs. */
import { lockPct } from './awards.js';
import { $, el } from './constants.js';
import { overall } from './overall.js';
import { TEAMS, everyone } from './roster.js';
import { FINAL, inPlayoffs, isDone, opponent, played, plays, roundOf } from './season.js';
import { clubs } from './franchise.js';
import { top } from './office-ui.js';
import { box, short } from './parts-ui.js';
import { button, go, name, render, view } from './season-ui.js';
import { row } from './stats.js';
import { IDS } from './teams-ui.js';

let statTab = 0,
  perGame = false,
  playoffs = false; // showing the playoffs' stats, not the regular season's

/* What the screens need to know. The regular season and the playoffs are two sets of totals, and `post` says which is showing. */
function open(book) {
  const choose = !!book.seeds, // have the playoffs begun?
    post = choose && playoffs;
  return {
    team: book.team,
    stats: post ? book.post : book.stats,
    choose,
    post,
    games: team => book.games.filter(g => isDone(g) && plays(g, team) && inPlayoffs(book, g) === post).length
  };
}

const n = (s, k) => s[k] || 0;
const defends = p => ['DL', 'LB', 'CB', 'S'].includes(p.pos); // `int` is thrown by a quarterback and caught by a defender
/* Each table: who is listed, and its columns as [heading, value, is it a count that PER GAME divides]. */
const TABLES = [
  {
    tab: 'PASS',
    who: p => p.pos === 'QB',
    cols: [
      ['CMP', s => n(s, 'cmp'), true],
      ['ATT', s => n(s, 'att'), true],
      ['PCT', s => (s.att ? Math.round((100 * n(s, 'cmp')) / s.att) : '-')],
      ['YDS', s => n(s, 'pyd'), true],
      ['Y/G', (s, games) => per(n(s, 'pyd'), games), 'total'],
      ['TD', s => n(s, 'ptd'), true],
      ['INT', s => n(s, 'int'), true]
    ],
    sort: s => n(s, 'att')
  },
  {
    tab: 'RUSH',
    who: p => p.pos === 'QB' || p.pos === 'RB' || p.pos === 'WR' || p.pos === 'TE',
    cols: [
      ['CAR', s => n(s, 'rush'), true],
      ['YDS', s => n(s, 'rsyd'), true],
      ['Y/G', (s, games) => per(n(s, 'rsyd'), games), 'total'],
      ['AVG', s => (s.rush ? (n(s, 'rsyd') / s.rush).toFixed(1) : '-')],
      ['TD', s => n(s, 'rtd'), true],
      ['LNG', s => (s.rush ? n(s, 'rlng') : '-')],
      ['BRK', s => n(s, 'rbt'), true],
      ['FUM', s => n(s, 'fum'), true]
    ],
    sort: s => n(s, 'rush') * 1000 + n(s, 'rsyd')
  },
  {
    tab: 'REC',
    who: p => p.pos === 'WR' || p.pos === 'RB' || p.pos === 'TE',
    cols: [
      ['REC', s => n(s, 'rec'), true],
      ['YDS', s => n(s, 'ryd'), true],
      ['Y/G', (s, games) => per(n(s, 'ryd'), games), 'total'],
      ['TD', s => n(s, 'ctd'), true],
      ['DROP', s => n(s, 'drp'), true]
    ],
    sort: s => n(s, 'ryd') * 1000 + n(s, 'rec')
  },
  {
    tab: 'DEF',
    who: defends,
    cols: [
      ['TKL', s => n(s, 'tkl'), true],
      ['SACK', s => n(s, 'sck'), true],
      ['INT', s => n(s, 'int'), true],
      ['PBU', s => n(s, 'brk'), true],
      ['FF', s => n(s, 'ff'), true],
      ['LOCK', (s, games, each, p) => (['CB', 'S'].includes(p.pos) && s.cvr ? lockPct(s) + '%' : '-')] // defensive backs only
    ],
    sort: s => n(s, 'tkl') + n(s, 'sck') + n(s, 'int') * 2 + n(s, 'brk')
  },
  {
    tab: 'KICK',
    who: p => p.pos === 'K',
    cols: [
      [
        'FG',
        (s, games, each) =>
          each ? per(n(s, 'fgm'), games) + '/' + per(n(s, 'fga'), games) : n(s, 'fgm') + '/' + n(s, 'fga')
      ],
      [
        'XP',
        (s, games, each) =>
          each ? per(n(s, 'xpm'), games) + '/' + per(n(s, 'xpa'), games) : n(s, 'xpm') + '/' + n(s, 'xpa')
      ],
      ['LONG', s => (s.fgm ? n(s, 'fglng') : '-')],
      ['PUNTS', s => n(s, 'punts'), true],
      ['AVG', s => (s.punts ? (n(s, 'puntyd') / s.punts).toFixed(1) : '-')]
    ],
    sort: () => 0
  }
];
const per = (v, games) => (games ? (v / games).toFixed(1) : '-');

/* Buttons side by side, one of them on. */
function choices(cls, list, on, pick) {
  const host = el('div', 'tabs ' + cls);
  for (const [value, label] of list)
    host.appendChild(
      button(value === on ? 'on' : '', label, () => {
        pick(value);
        const y = $('title').scrollTop;
        render();
        $('title').scrollTop = y;
      })
    );
  return host;
}
const amounts = () =>
  choices(
    'two',
    [
      [false, 'TOTALS'],
      [true, 'PER GAME']
    ],
    perGame,
    v => (perGame = v)
  );
const halves = (host, b) => {
  if (!b.choose) return;
  host.appendChild(
    choices(
      'two half',
      [
        [false, 'REGULAR SEASON'],
        [true, 'PLAYOFFS']
      ],
      playoffs,
      v => (playoffs = v)
    )
  );
};
const WIDTH = {
  FG: 15,
  XP: 15,
  'Y/G': 10.2,
  PUNTS: 10.6,
  YDS: 8.6,
  CAR: 8.2,
  AVG: 8.2,
  TD: 8,
  INT: 8,
  LNG: 6.2,
  BRK: 6.2,
  FUM: 6.2,
  LOCK: 8.6
}; // or 9.4
const gridOf = cols => cols.map(c => (WIDTH[c[0]] || 9.4) + 'cqh').join(' ');

/* A row that opens a player's page, at his games. */
function playerRow(p, cls, grid, cells) {
  if (p.standIn) return row(cls, grid, cells);
  const r = button('srow ' + cls, undefined, () => go('player', { id: p.id, tab: 'stats' }));
  r.style.gridTemplateColumns = grid;
  for (const c of cells) r.appendChild(el('span', '', c));
  return r;
}

/* One team's players, with the other teams a tap away. */
export function statTables(host, f) {
  const b = open(f.season),
    team = view.team || b.team,
    games = b.games(team);
  top(host, f, 'ALL STATS', { also: amounts() });
  halves(host, b);
  host.appendChild(
    choices(
      'four',
      IDS.map(id => [id, name(id)]),
      team,
      id => (view.team = id)
    )
  );
  host.append(
    choices(
      '',
      TABLES.map((t, i) => [i, t.tab]),
      statTab,
      i => (statTab = i)
    )
  );

  if (b.post && !games) {
    host.appendChild(el('div', 'champ', 'THE ' + name(team) + ' DID NOT MAKE THE PLAYOFFS.'));
    return;
  }
  const t = TABLES[statTab],
    cols = t.cols.filter(c => !(perGame && c[2] === 'total')),
    grid = '1fr 6.2cqh ' + gridOf(cols),
    box = el('div', 'sbox stat');
  box.appendChild(row('h', grid, ['PLAYER', 'OVR', ...cols.map(c => c[0])]));
  const listed = everyone(clubs(f)[team])
    .filter(p => t.who(p))
    .map(p => ({ p, s: b.stats[p.id] || {} }))
    .sort((x, y) => t.sort(y.s) - t.sort(x.s));
  for (const { p, s } of listed) {
    const cells = cols.map(([, value, count]) =>
      perGame && count === true ? per(value(s, games), games) : value(s, games, perGame, p)
    );
    const line = playerRow(p, 'o', grid, [p.name, overall(p), ...cells]);
    line.dataset.id = p.id;
    box.appendChild(line);
  }
  host.append(
    box,
    el(
      'p',
      'small',
      'PBU: PASSES BROKEN UP. BRK: TACKLES BROKEN ON RUNS. FF: FUMBLES FORCED. LOCK: SHARE OF COVERAGE SNAPS A CORNERBACK OR SAFETY LOCKED HIS MAN DOWN.'
    )
  );
}

const LEADERS = [
  ['PASSING YARDS', 'pyd'],
  ['RUSHING YARDS', 'rsyd'],
  ['RECEIVING YARDS', 'ryd'],
  ['TACKLES', 'tkl', defends],
  ['SACKS', 'sck', defends],
  ['INTERCEPTIONS', 'int', defends]
];
const SHOWN = 5;

/* The best five in the league at each thing. Per game divides by the games his team has played. */
export function leaders(host, f) {
  const b = open(f.season),
    lists = box('two');
  top(host, f, 'LEADERS', { also: amounts() });
  halves(host, b);
  const all = IDS.flatMap(team => everyone(clubs(f)[team]).map(p => ({ p, team, s: b.stats[p.id] || {} }))),
    grid = '5cqh 1fr 18cqh 14cqh';
  for (const [title, key, who] of LEADERS) {
    const box = el('div', 'sbox stat lead5'),
      worth = x => (perGame ? n(x.s, key) / (b.games(x.team) || 1) : n(x.s, key)),
      best = all
        .filter(x => n(x.s, key) > 0 && (!who || who(x.p)))
        .sort((x, y) => worth(y) - worth(x))
        .slice(0, SHOWN);
    box.dataset.key = key;
    box.appendChild(el('h3', '', title));
    if (!best.length) box.appendChild(el('p', 'small', 'NONE YET.'));
    best.forEach((x, i) => {
      const line = playerRow(x.p, 'o' + (x.team === b.team ? ' mine' : ''), grid, [
        i + 1,
        short(x.p),
        name(x.team),
        perGame ? worth(x).toFixed(1) : worth(x)
      ]);
      line.children[1].appendChild(el('small', '', x.p.pos));
      box.appendChild(line);
    });
    lists.appendChild(box);
  }
  host.appendChild(lists);
}

/* A table of one player's stats: a line for each entry of `list`, { cells, stats, games, each, mine }. */
function lines(title, heads, widths, cols, list) {
  const box = el('div', 'sbox stat log'),
    grid = widths + ' ' + gridOf(cols);
  box.append(el('h3', '', title), row('h', grid, [...heads, ...cols.map(c => c[0])]));
  for (const { cells, p, stats, games, each, mine } of list)
    box.appendChild(
      row('o' + (mine ? ' mine' : ''), grid, [
        ...cells,
        ...cols.map(([, value, count]) =>
          each && count === true ? per(value(stats, games), games) : value(stats, games, each, p)
        )
      ])
    );
  return box;
}

/* One player: this year game by game with totals, and each year before it as totals and per game. */
export function playerStats(host, p, book) {
  const fits = TABLES.map((t, i) => [i, t.tab]).filter(([i]) => TABLES[i].who(p));
  if (!fits.length) {
    host.appendChild(el('p', 'small', 'NO STATS ARE KEPT FOR OFFENSIVE LINEMEN.'));
    return;
  }
  const tab = fits.some(([i]) => i === statTab)
      ? statTab
      : (fits.find(([, t]) => t === 'REC' && p.pos !== 'RB') || fits[0])[0],
    cols = TABLES[tab].cols.filter(c => c[2] !== 'total');
  if (fits.length > 1) host.appendChild(choices('', fits, tab, i => (statTab = i)));
  const both = (name, stats, games, mine) => [
    { cells: [name, 'TOTAL'], p, stats, games, mine },
    { cells: ['', 'PER GAME'], p, stats, games, each: true }
  ];
  if (book && p.team)
    for (const [title, post, totals] of [
      ['YEAR ' + book.number + ' REGULAR SEASON', false, book.stats],
      ['YEAR ' + book.number + ' PLAYOFFS', true, book.post]
    ]) {
      const games = book.games.filter(g => isDone(g) && plays(g, p.team) && inPlayoffs(book, g) === post);
      if (!games.length) continue;
      host.appendChild(
        lines(title, ['WK', 'VS'], '6cqh 1fr', cols, [
          ...games.map(g => ({
            cells: [post ? (roundOf(book, g.week) === FINAL ? 'F' : 'SF') : g.week, TEAMS[opponent(g, p.team)].name],
            p,
            stats: book.logs[g.id][p.id] || {},
            games: 1
          })),
          ...both('', totals[p.id] || {}, played(book, p, post), true)
        ])
      );
    }
  const past = p.past.filter(y => !book || y.year !== book.number);
  if (past.length)
    host.appendChild(
      lines(
        'PAST YEARS',
        ['YR', ''],
        '6cqh 1fr',
        cols,
        [...past].reverse().flatMap(y => both(y.year, y.stats, y.games))
      )
    );
  if (host.lastElementChild.className !== 'sbox stat log') host.appendChild(el('p', 'small', 'NO GAMES YET.'));
}
