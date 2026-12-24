/* A team of the franchise: its ratings with the depth chart, or its contracts, in one table. */
import { el } from './constants.js';
import { pop, quick } from './deal-ui.js';
import { GROUPS, NAMES, at, cutBill, held, move, worth } from './franchise.js';
import { top } from './office-ui.js';
import { overall } from './overall.js';
import { LONG, box, money, nameOf, rated, slot, tableRow, tabs } from './parts-ui.js';
import { LINEMEN, groupOf } from './people.js';
import { ratingsOf } from './roster-ui.js';
import { TEAMS } from './roster.js';
import { button, changed, name, refresh, view } from './season-ui.js';

const OFFENSE = ['QB', 'RB', 'WR', 'TE', 'OL', 'K'],
  RATES = {
    off: ['spd', 'str', 'acc', 'cth', 'juk', 'blk', 'awr', 'sta'],
    def: ['spd', 'str', 'tkl', 'cov', 'bsk', 'prs', 'awr', 'sta']
  };

export function teamPage(host, f) {
  const pay = view.tab === 'pay',
    def = !!view.def,
    team = pay ? f.team : view.team || f.team,
    mine = team === f.team,
    open = f.phase !== 'season',
    pick = pay ? null : el('select');
  if (pick) {
    for (const id of Object.keys(TEAMS)) {
      const o = el('option', '', name(id));
      o.value = id;
      pick.appendChild(o);
    }
    pick.value = team;
    pick.setAttribute('aria-label', 'Team');
    pick.addEventListener('change', () => {
      view.team = pick.value;
      refresh();
    });
  }
  top(
    host,
    f,
    [
      tabs(
        [
          ['', 'RATINGS'],
          ['pay', 'CONTRACTS']
        ],
        pay ? 'pay' : '',
        tab => ({ tab })
      ),
      tabs(
        [
          [false, 'OFF'],
          [true, 'DEF']
        ],
        def,
        d => ({ def: d })
      )
    ],
    { cap: pay, also: pick }
  );
  const rates = RATES[def ? 'def' : 'off'],
    heads = pay
      ? ['OVR', 'AGE', 'PAY', 'YEARS', ...(open ? ['OWED', ''] : ['DEAL'])]
      : ['', 'OVR', ...rates.map(k => k.toUpperCase())],
    list = box('tt ' + (pay ? 'pay' : 'rate'));
  for (const g of NAMES.filter(g => OFFENSE.includes(g) !== def)) {
    const men = at(f, team, g),
      { places, start } = GROUPS[g],
      sec = el('section'),
      arrow = (i, by, sign, label) => {
        const b = button('', sign, () => {
          move(f, f.team, g, i, by);
          changed();
        });
        b.setAttribute('aria-label', label + ' ' + men[i].name);
        b.disabled ||= !men[i + by];
        return b;
      };
    sec.appendChild(
      tableRow(
        'h',
        slot('POS'),
        el('span', 'nm', LONG[g]),
        heads.map(h => el('span', '', h))
      )
    );
    men.forEach((p, i) => {
      const has = ratingsOf(p.pos),
        vals = pay
          ? [
              rated(overall(p)),
              p.age,
              money(p.deal.pay[0]),
              p.deal.pay.length,
              ...(open
                ? [cutBill(p) ? money(cutBill(p)) : '-', button('cut', 'CUT', () => pop({ kind: 'cut', id: p.id }))]
                : [p.deal.rising ? 'RISING' : 'FLAT'])
            ]
          : [
              mine ? box('arrows2', arrow(i, -1, '▲', 'Move up'), arrow(i, 1, '▼', 'Move down')) : '',
              rated(overall(p)),
              ...rates.map(k => (has.includes(k) ? rated(p[k]) : el('b', 'dim', '-')))
            ];
      sec.appendChild(
        tableRow(
          i >= places ? 'out' : '',
          slot(g === 'OL' && i < places ? LINEMEN[i] : g + (i + 1), i < start ? 'first' : ''),
          nameOf(p, p.no),
          vals
        )
      );
    });
    if (pay)
      for (const p of held(f, f.team).filter(p => groupOf(p.pos) === g))
        sec.appendChild(
          tableRow('up', slot(p.pos), nameOf(p, p.no), [
            rated(overall(p)),
            p.age,
            money(worth(p)),
            el('small', 'tier2', 'DEAL UP'),
            button('', 'CONTRACT', () => pop({ kind: 'deal', id: p.id })),
            quick(f, p)
          ])
        );
    list.appendChild(sec);
  }
  host.appendChild(list);
  if (pay && f.bills[f.team]) host.appendChild(el('p', 'small', 'OWED FOR CUTS: ' + money(f.bills[f.team])));
}
