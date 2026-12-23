/* The season's awards screen (awards.js decides them). */
import { everyone } from './roster.js';
import { awards, lockPct, LOCK_MIN, LOCK_POINTS } from './awards.js';
import { el } from './constants.js';
import { name } from './season-ui.js';
import { IDS } from './teams-ui.js';

/* The numbers behind a score, short. */
function line({ p, s }) {
  const v = k => s[k] || 0;
  if (p.pos === 'QB') return v('pyd') + ' YD, ' + v('ptd') + ' TD, ' + v('int') + ' INT';
  if (p.pos === 'K') return v('fgm') + '/' + v('fga') + ' FG, ' + v('xpm') + ' XP';
  if (['RB', 'WR', 'TE'].includes(p.pos)) return v('rsyd') + v('ryd') + ' YD, ' + (v('rtd') + v('ctd')) + ' TD';
  const lock = p.pos === 'CB' && s.cvr ? ', ' + lockPct(s) + '% LOCK' : '';
  return v('tkl') + ' TKL, ' + v('sck') + ' SK, ' + v('int') + ' INT, ' + v('brk') + ' PBU' + lock;
}

export function awardsPage(host, book, rows) {
  const players = IDS.flatMap(team => everyone(team).map(p => ({ ...p, team }))),
    records = Object.fromEntries(rows.map(r => [r.team, r])),
    won = awards(players, book.stats, records);
  const list = (title, entries, label) => {
    const box = el('div', 'sbox stat lead5');
    box.appendChild(el('h3', '', title));
    entries.forEach((x, i) => {
      const r = records[x.p.team],
        item = el('div', 'award' + (x.p.team === book.team ? ' mine' : ''));
      item.append(
        el('b', '', label(x, i) + ' ' + x.p.first[0] + '. ' + x.p.name),
        el('span', '', name(x.p.team) + ' ' + r.w + '-' + r.l + '. ' + line(x))
      );
      box.appendChild(item);
    });
    host.appendChild(box);
  };
  host.appendChild(el('h2', '', 'SEASON ' + book.number + ' AWARDS'));
  list('MOST VALUABLE PLAYER', won.mvp, (x, i) => (i ? i + 1 + '.' : 'MVP'));
  list('DEFENSIVE MVP', won.dmvp, (x, i) => (i ? i + 1 + '.' : 'DMVP'));
  list('ALL-PRO TEAM', won.allPro, x => x.p.pos);
  host.appendChild(
    el(
      'p',
      'small',
      'REGULAR SEASON ONLY. MVP AND DMVP WEIGH TEAM WINS. LOCK IS THE SHARE OF COVERAGE SNAPS A CORNERBACK WAS SEEN AS ' +
        'COVERED AND NOT THROWN AT; ABOVE AVERAGE EARNS ' +
        LOCK_POINTS +
        ' POINTS A SNAP, FROM ' +
        LOCK_MIN +
        ' SNAPS UP.'
    )
  );
}
