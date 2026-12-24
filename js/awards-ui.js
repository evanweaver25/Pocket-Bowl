/* The season's awards screen (awards.js decides them). */
import { lockPct, LOCK_MIN } from './awards.js';
import { el } from './constants.js';
import { clubs, seasonAwards } from './franchise.js';
import { top } from './office-ui.js';
import { box, short } from './parts-ui.js';
import { name } from './season-ui.js';

/* The numbers behind a score, short. */
function line({ p, s }) {
  const v = k => s[k] || 0;
  if (p.pos === 'QB') return v('pyd') + ' YD, ' + v('ptd') + ' TD, ' + v('int') + ' INT';
  if (p.pos === 'K') return v('fgm') + '/' + v('fga') + ' FG, ' + v('xpm') + ' XP';
  if (['RB', 'WR', 'TE'].includes(p.pos)) return v('rsyd') + v('ryd') + ' YD, ' + (v('rtd') + v('ctd')) + ' TD';
  const lock = p.pos in LOCK_MIN && s.cvr ? ', ' + lockPct(s) + '% LOCK' : '';
  return v('tkl') + ' TKL, ' + v('sck') + ' SK, ' + v('int') + ' INT, ' + v('brk') + ' PBU' + lock;
}

const position = x => x.p.pos;
export function awardsPage(host, f) {
  const book = f.season,
    { records, won } = seasonAwards(book, clubs(f));
  const lists = box('two');
  const list = (title, entries, label) => {
    const part = el('div', 'sbox stat lead5');
    part.appendChild(el('h3', '', title));
    entries.forEach((x, i) => {
      const r = records[x.p.team],
        item = el('div', 'award' + (x.p.team === book.team ? ' mine' : '')),
        who = el('b', '', label(x, i) + ' ' + short(x.p));
      if (label !== position) who.appendChild(el('small', '', x.p.pos));
      item.append(who, el('span', '', name(x.p.team) + ' ' + r.w + '-' + r.l + '. ' + line(x)));
      part.appendChild(item);
    });
    lists.appendChild(part);
  };
  top(host, f, 'AWARDS');
  list('MOST VALUABLE PLAYER', won.mvp, (x, i) => (i ? i + 1 + '.' : 'MVP'));
  list('DEFENSIVE MVP', won.dmvp, (x, i) => (i ? i + 1 + '.' : 'DMVP'));
  list('ALL-PRO TEAM', won.allPro, position);
  host.appendChild(lists);
}
