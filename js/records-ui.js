/* The record book's page: the best games, seasons and careers, and the Hall of Fame (records.js keeps them). */
import { el } from './constants.js';
import { top } from './office-ui.js';
import { box, cells, tabs } from './parts-ui.js';
import { defends } from './people.js';
import { KINDS, NEEDED, bookOf, records } from './records.js';
import { button, go, name, view } from './season-ui.js';
import { row } from './stats.js';

const TABS = [
  ['game', 'GAME'],
  ['season', 'SEASON'],
  ['career', 'CAREER'],
  ['hall', 'HALL OF FAME']
];
const count = v => v.toLocaleString('en-US'),
  span = x => (x.from === x.to ? 'Y' + x.from : 'Y' + x.from + '-' + x.to);
const when = {
  game: x => 'Y' + x.year + (x.post ? ' PLAYOFFS' : ' WK ' + x.week),
  season: x => 'Y' + x.year,
  career: span
};

function lists(f, scope) {
  const host = box('two books'),
    book = records(f, scope),
    grid = '4cqh minmax(0,1fr) 14.5cqh ' + { game: '19cqh', season: '8cqh', career: '14cqh' }[scope] + ' 13cqh';
  for (const [title, id] of KINDS) {
    const part = box('sbox stat lead5', el('h3', '', title));
    if (!book[id].length) part.appendChild(el('p', 'small', 'NONE YET.'));
    book[id].forEach((x, i) => {
      const cls = 'o' + (x.team === f.team ? ' mine' : ''),
        list = [i + 1, x.name, name(x.team), when[scope](x), count(x.v)];
      let r;
      if (f.players[x.id]) {
        r = button('srow ' + cls, undefined, () => go('player', { id: x.id, tab: 'history' }));
        r.style.gridTemplateColumns = grid;
        for (const c of list) r.appendChild(el('span', '', c));
      } else r = row(cls, grid, list); // he has retired
      r.children[1].appendChild(el('small', '', x.pos));
      part.appendChild(r);
    });
    host.appendChild(part);
  }
  return host;
}

function numbers({ pos, sum }) {
  const v = k => sum[k] || 0;
  if (pos === 'QB') return count(v('pyd')) + ' YD, ' + v('ptd') + ' TD';
  if (pos === 'K') return v('fgm') + ' FG';
  if (defends({ pos })) return v('tkl') + ' TKL, ' + v('sck') + ' SK, ' + v('int') + ' INT';
  return count(v('rsyd') + v('ryd')) + ' YD, ' + (v('rtd') + v('ctd')) + ' TD';
}
function hall(f) {
  const men = [...bookOf(f).hall].reverse(),
    cols = 'minmax(0,1.5fr) 6cqh minmax(0,1.3fr) 12cqh 7cqh 9cqh 10.5cqh minmax(0,2fr) 7cqh',
    list = box(
      'list hall',
      cells('h', cols, ['PLAYER', 'POS', 'TEAM', 'YEARS', 'MVP', 'ALL-PRO', 'TITLES', 'CAREER', 'PTS'])
    );
  for (const x of men)
    list.appendChild(
      cells(x.teams.includes(f.team) ? 'mine' : '', cols, [
        x.name,
        x.pos,
        x.teams.map(name).join(', '),
        span(x),
        x.mvp || '-',
        x.pro || '-',
        x.titles || '-',
        numbers(x),
        x.v
      ])
    );
  return box(
    'card',
    men.length ? list : el('p', '', 'NOBODY YET. PLAYERS GO IN THE YEAR THEY RETIRE.'),
    el(
      'small',
      '',
      NEEDED +
        ' POINTS GET A PLAYER IN: MVP OR DMVP 5, ALL-PRO 3, LEADING THE LEAGUE 1, A TITLE 1 (WITH 2 ALL-PROS), A CAREER RECORD 3, CAREER YARDS 5 OR 10.'
    )
  );
}

export function recordsPage(host, f) {
  const tab = view.tab || 'game';
  top(host, f, 'RECORDS', { also: tabs(TABS, tab, tab => ({ tab })) });
  host.appendChild(tab === 'hall' ? hall(f) : lists(f, tab));
}
