/* The one table for players outside the team pages: position, name, then what the screen needs. The team pages, free agents
   and the draft have the same left side with buttons in their rows (tableRow, parts-ui.js). */
import { btn, el } from './constants.js';
import { overall, tier } from './overall.js';

const wide = n => 'calc(var(--u)*' + n + ')';
/* 3,549: a stat as every season and career screen writes it. Anything but a number stays as it is. */
export const commas = v => (typeof v === 'number' ? v.toLocaleString('en-US') : v);
/* How good he is, boxed: a player, or a number for one who has retired. */
export const boxed = p => {
  const v = typeof p === 'number' ? p : overall(p);
  return el('b', 'obox ' + tier(v), v);
};

function line(cls, grid, pos, name, vals, tap) {
  const r = tap ? btn('pr ' + cls, undefined, tap) : el('div', 'pr ' + cls);
  r.style.gridTemplateColumns = grid;
  r.append(el('span', 'ps', pos), name);
  for (const v of vals) {
    const c = el('span', 'pc');
    c.append(v);
    r.appendChild(c);
  }
  return r;
}

/* `cols` is a [heading, width] for each column after the name. Each of `rows`:
   { p: him, or pos and name for one who is gone; vals: a value per column; pos: other than his own; no: show his number;
     sub: a second line; ours: on your team now (green); mine: a total, or someone who was yours (gold); low: not a starter; tap: what a tap on the row does }
   One player's own games and years use it too, with `first` over the week or the year. */
export function playerTable(title, cols, rows, first = 'POS') {
  const host = el('div', 'pt'),
    grid = [wide(10), 'minmax(0,1fr)', ...cols.map(c => wide(c[1]))].join(' ');
  host.appendChild(
    line(
      'h',
      grid,
      first,
      el('span', 'pn', title),
      cols.map(c => c[0])
    )
  );
  for (const { p, pos = p.pos, name = p.first[0] + '. ' + p.name, vals, no, sub, mine, ours, low, tap } of rows) {
    const who = el('span', 'pn', name);
    if (no) who.appendChild(el('em', '', p.no));
    if (sub) who.appendChild(el('small', '', sub));
    host.appendChild(
      line(
        (ours ? 'ours ' : mine ? 'mine ' : '') + (low ? 'low ' : '') + (sub ? 'tall' : ''),
        grid,
        pos,
        who,
        vals,
        tap
      )
    );
  }
  return host;
}
