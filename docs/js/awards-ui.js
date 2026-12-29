/* The season's awards screen (awards.js decides them). */
import { lockPct, LOCK_MIN } from './awards.js';
import { el } from './constants.js';
import { clubs, seasonAwards } from './franchise.js';
import { top } from './office-ui.js';
import { box } from './parts-ui.js';
import { defends } from './people.js';
import { commas, playerTable } from './player-table.js';
import { go, name } from './season-ui.js';

/* The numbers behind a score, short. */
function line({ p, s }) {
  const v = k => s[k] || 0;
  if (p.pos === 'QB') return commas(v('pyd')) + ' YD, ' + v('ptd') + ' TD, ' + v('int') + ' INT';
  if (p.pos === 'K') return v('fgm') + '/' + v('fga') + ' FG, ' + v('xpm') + ' XP';
  if (['RB', 'WR', 'TE'].includes(p.pos)) return commas(v('rsyd') + v('ryd')) + ' YD, ' + (v('rtd') + v('ctd')) + ' TD';
  const lock = p.pos in LOCK_MIN && s.cvr ? ', ' + lockPct(s) + '% LOCK' : '';
  return v('tkl') + ' TKL, ' + v('sck') + ' SK, ' + v('int') + ' INT, ' + v('brk') + ' PBU' + lock;
}

const team = x => x.prize;
export function awardsPage(host, f) {
  const book = f.season,
    { records, won } = seasonAwards(book, clubs(f));
  const off = box(''),
    def = box('');
  let side = off; // the lists go under each other on it: the offense's on the left, the defense's on the right
  // `place` is what stands at the end of a row; the best get it in green
  const list = (title, entries, place) => {
    const best = place(entries[0] || {}, 0);
    const row = (x, i) => {
      const r = records[x.p.team];
      return {
        p: x.p,
        sub: line(x),
        mine: x.p.team === book.team,
        tap: () => go('player', { id: x.p.id }),
        vals: [name(x.p.team) + ' ' + r.w + '-' + r.l, el('b', place(x, i) === best ? 'tier4' : '', place(x, i))]
      };
    };
    side.appendChild(
      playerTable(
        title,
        [
          ['TEAM', 34],
          ['', 13]
        ],
        entries.map(row)
      )
    );
  };
  top(host, f, 'AWARDS');
  list('MOST VALUABLE PLAYER', won.mvp, (x, i) => (i ? i + 1 : 'MVP'));
  list('OFFENSIVE PLAYER', won.opoy, (x, i) => (i ? i + 1 : 'OPOY'));
  list(
    'ALL-PRO OFFENSE',
    won.allPro.filter(x => !defends(x.p)),
    team
  );
  side = def;
  list('DEFENSIVE PLAYER', won.dpoy, (x, i) => (i ? i + 1 : 'DPOY'));
  list(
    'ALL-PRO DEFENSE',
    won.allPro.filter(x => defends(x.p)),
    team
  );
  host.appendChild(box('two', off, def));
}
