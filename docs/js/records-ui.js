/* The record book's page: the best games, seasons and careers, and the Hall of Fame (records.js keeps them). */
import { el } from './constants.js';
import { top } from './office-ui.js';
import { box, tabs } from './parts-ui.js';
import { commas, playerTable } from './player-table.js';
import { defends } from './people.js';
import { KINDS, NEEDED, bookOf, records } from './records.js';
import { go, name, view } from './season-ui.js';

const TABS = [
  ['game', 'GAME'],
  ['season', 'SEASON'],
  ['career', 'CAREER'],
  ['hall', 'HALL OF FAME']
];
const span = x => (x.from === x.to ? 'Y' + x.from : 'Y' + x.from + '-' + x.to);
const when = {
  game: x => 'Y' + x.year + (x.post ? ' POST' : ' WK ' + x.week),
  season: x => 'Y' + x.year,
  career: span
};

function lists(f, scope) {
  const host = box('two books'),
    book = records(f, scope),
    cols = [
      ['TEAM', 19],
      ['WHEN', { game: 24, season: 10, career: 16 }[scope]],
      ['', scope === 'game' ? 11 : 16]
    ];
  for (const [title, id] of KINDS) {
    const part = playerTable(
      title,
      cols,
      book[id].map(x => ({
        pos: x.pos,
        name: x.name,
        ours: f.players[x.id]?.team === f.team, // still with you
        mine: x.team === f.team,
        tap: f.players[x.id] && (() => go('player', { id: x.id, tab: 'history' })),
        vals: [name(x.team), when[scope](x), commas(x.v)]
      }))
    ); // no page once he has retired
    if (!book[id].length) part.appendChild(el('p', 'small', 'NONE YET.'));
    host.appendChild(part);
  }
  return host;
}

function numbers({ pos, sum }) {
  const v = k => sum[k] || 0;
  if (pos === 'QB') return commas(v('pyd')) + ' YD, ' + v('ptd') + ' TD';
  if (pos === 'K') return v('fgm') + ' FG';
  if (defends({ pos })) return commas(v('tkl')) + ' TKL, ' + v('sck') + ' SK, ' + v('int') + ' INT';
  return commas(v('rsyd') + v('ryd')) + ' YD, ' + (v('rtd') + v('ctd')) + ' TD';
}
function hall(f) {
  const men = [...bookOf(f).hall].reverse(),
    cols = [
      ['YEARS', 17],
      ['MVP', 9],
      ['POY', 9],
      ['AP-1', 11],
      ['TITLES', 14],
      ['CAREER', 69],
      ['PTS', 10]
    ],
    list = playerTable(
      'PLAYER',
      cols,
      men.map(x => ({
        pos: x.pos,
        name: x.name,
        sub: x.teams.map(name).join(', '),
        mine: x.teams.includes(f.team),
        vals: [span(x), x.mvp || '-', x.poy || '-', x.pro || '-', x.titles || '-', numbers(x), x.v]
      }))
    );
  return box(
    'card',
    men.length ? list : el('p', '', 'NOBODY YET. PLAYERS GO IN THE YEAR THEY RETIRE.'),
    el(
      'small',
      '',
      NEEDED +
        ' POINTS GET A PLAYER IN: MVP 5, OPOY OR DPOY 4, AP-1 3, AP-2 1, LEADING THE LEAGUE 1, A TITLE 1 (WITH 2 AP-1), A CAREER RECORD 3, CAREER YARDS 5 OR 10.'
    )
  );
}

export function recordsPage(host, f) {
  const tab = view.tab || 'game';
  top(host, f, 'RECORDS', { also: tabs(TABS, tab, tab => ({ tab })) });
  host.appendChild(tab === 'hall' ? hall(f) : lists(f, tab));
}
