/* The season's stats screens: every team's players, the league leaders and one player's game log. They read a `book`, which
   is a season in progress or a finished one from the history. */
import { lockPct } from './awards.js';
import { $, el } from './constants.js';
import { everyone } from './edits.js';
import { overall } from './overall.js';
import { TEAMS } from './roster.js';
import { FINAL, inPlayoffs, isDone, opponent, plays, roundOf } from './season.js';
import { button, go, name, render, row, view } from './season-ui.js';
import { IDS } from './teams-ui.js';

let statTab = 0,
  perGame = false,
  playoffs = false; // showing the playoffs' stats, not the regular season's

/* What the screens need to know, the same for a season in progress and a finished one. The regular season and the playoffs
   are two sets of totals, and `post` says which is showing. */
function open(book) {
  const past = !!book.standings, // a finished season is kept as a summary
    choose = past || !!book.seeds, // have the playoffs begun?
    post = choose && playoffs;
  const count = (games, team) => games.filter(g => isDone(g) && plays(g, team)).length;
  return {
    team: book.team,
    stats: post ? book.post : book.stats,
    choose,
    post,
    logs: (!past && book.logs) || null,
    // a summary keeps its playoff games, and plays the regular season out in full
    games(team) {
      if (past) return post ? count(book.playoffs, team) : book.weeks;
      return count(
        book.games.filter(g => inPlayoffs(book, g) === post),
        team
      );
    }
  };
}

const n = (s, k) => s[k] || 0;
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
    who: (p, team) => TEAMS[team].def.includes(p),
    cols: [
      ['TKL', s => n(s, 'tkl'), true],
      ['SACK', s => n(s, 'sck'), true],
      ['INT', s => n(s, 'int'), true],
      ['PBU', s => n(s, 'brk'), true],
      ['FF', s => n(s, 'ff'), true],
      ['LOCK', (s, games, each, p) => (p.pos === 'CB' && s.cvr ? lockPct(s) + '%' : '-')] // cornerbacks only: it is not reliable for the rest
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
  TD: 6.2,
  INT: 6.2,
  LNG: 6.2,
  BRK: 6.2,
  FUM: 6.2,
  LOCK: 8.6
}; // or 9.4
const gridOf = cols => cols.map(c => (WIDTH[c[0]] || 9.4) + 'cqh').join(' ');

/* A row that opens a player's game log, where there are logs. */
function playerRow(b, p, team, cls, grid, cells) {
  if (!b.logs) return row(cls, grid, cells);
  const r = button('srow ' + cls, undefined, () => go('log', { player: p, team, past: view.past }));
  r.style.gridTemplateColumns = grid;
  for (const c of cells) r.appendChild(el('span', '', c));
  return r;
}

/* One team's players, with the other teams a tap away. */
export function statTables(host, book) {
  const b = open(book),
    team = view.team || b.team,
    games = b.games(team);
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
    ),
    amounts(),
    el(
      'p',
      'small',
      name(team) + ', ' + games + (games === 1 ? ' GAME' : ' GAMES') + (b.logs ? '. TAP A PLAYER FOR HIS GAMES.' : '')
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
  const listed = everyone(team)
    .filter(p => t.who(p, team))
    .map(p => ({ p, s: b.stats[p.id] || {} }))
    .sort((x, y) => t.sort(y.s) - t.sort(x.s));
  for (const { p, s } of listed) {
    const cells = cols.map(([, value, count]) =>
      perGame && count === true ? per(value(s, games), games) : value(s, games, perGame, p)
    );
    const line = playerRow(b, p, team, 'o', grid, [p.name, overall(p), ...cells]);
    line.dataset.id = p.id;
    box.appendChild(line);
  }
  host.append(
    box,
    el(
      'p',
      'small',
      'PBU: PASSES BROKEN UP. BRK: TACKLES BROKEN ON RUNS. FF: FUMBLES FORCED. LOCK: SHARE OF COVERAGE SNAPS A CORNERBACK LOCKED HIS MAN DOWN.'
    )
  );
}

const defends = (p, team) => TEAMS[team].def.includes(p); // `int` is thrown by a quarterback and caught by a defender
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
export function leaders(host, book) {
  const b = open(book);
  halves(host, b);
  host.append(
    amounts(),
    el(
      'p',
      'small',
      (b.post ? 'PLAYOFFS ONLY.' : 'REGULAR SEASON ONLY.') + (b.logs ? ' TAP A PLAYER FOR HIS GAMES.' : '')
    )
  );
  const all = IDS.flatMap(team => everyone(team).map(p => ({ p, team, s: b.stats[p.id] || {} }))),
    grid = '5cqh 1fr 18cqh 14cqh';
  for (const [title, key, who] of LEADERS) {
    const box = el('div', 'sbox stat lead5'),
      worth = x => (perGame ? n(x.s, key) / (b.games(x.team) || 1) : n(x.s, key)),
      best = all
        .filter(x => n(x.s, key) > 0 && (!who || who(x.p, x.team)))
        .sort((x, y) => worth(y) - worth(x))
        .slice(0, SHOWN);
    box.dataset.key = key;
    box.appendChild(el('h3', '', title));
    if (!best.length) box.appendChild(el('p', 'small', 'NONE YET.'));
    best.forEach((x, i) =>
      box.appendChild(
        playerRow(b, x.p, x.team, 'o' + (x.team === b.team ? ' mine' : ''), grid, [
          i + 1,
          x.p.first[0] + '. ' + x.p.name,
          name(x.team),
          perGame ? worth(x).toFixed(1) : worth(x)
        ])
      )
    );
    host.appendChild(box);
  }
}

/* One player, game by game: the regular season, then the playoffs, each with its own totals. */
export function gameLog(host, book) {
  const { player: p, team } = view,
    fits = TABLES.map((t, i) => [i, t.tab]).filter(([i]) => TABLES[i].who(p, team)),
    tab = fits.some(([i]) => i === statTab) ? statTab : fits[0][0],
    cols = TABLES[tab].cols.filter(c => c[2] !== 'total'),
    grid = '6cqh 1fr ' + gridOf(cols);
  host.append(
    el('h2', '', '#' + p.no + ' ' + p.first + ' ' + p.name),
    el('p', 'small', name(team) + ' ' + p.pos + ', OVR ' + overall(p)),
    choices('', fits, tab, i => (statTab = i))
  );
  for (const [title, post, totals] of [
    ['REGULAR SEASON', false, book.stats],
    ['PLAYOFFS', true, book.post]
  ]) {
    const games = book.games.filter(g => isDone(g) && plays(g, team) && inPlayoffs(book, g) === post),
      total = totals[p.id] || {},
      box = el('div', 'sbox stat log');
    if (post && !games.length) continue;
    box.appendChild(el('h3', '', title));
    if (!games.length) box.appendChild(el('p', 'small', 'NO GAMES YET.'));
    else {
      box.appendChild(row('h', grid, ['WK', 'VS', ...cols.map(c => c[0])]));
      for (const g of games) {
        const s = book.logs[g.id][p.id] || {};
        box.appendChild(
          row('o', grid, [
            post ? (roundOf(book, g.week) === FINAL ? 'F' : 'SF') : g.week,
            name(opponent(g, team)),
            ...cols.map(([, value]) => value(s, 1, false, p))
          ])
        );
      }
      const each = ([, value, count]) =>
        count === true ? per(value(total, games.length), games.length) : value(total, games.length, true, p);
      box.append(
        row('o mine', grid, ['', 'TOTAL', ...cols.map(([, value]) => value(total, games.length, false, p))]),
        row('o', grid, ['', 'PER GAME', ...cols.map(each)])
      );
    }
    host.appendChild(box);
  }
}
