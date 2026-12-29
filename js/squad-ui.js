/* A team of the franchise: its ratings with the depth chart, or its contracts, in one table. */
import { el } from './constants.js';
import { down, pop, quick, up } from './deal-ui.js';
import { GROUPS, NAMES, SQUAD, at, cutBill, held, maySquad, move, squad, worth } from './franchise.js';
import { top } from './office-ui.js';
import { overall } from './overall.js';
import { LONG, box, money, nameOf, rated, slot, tableRow, tabs } from './parts-ui.js';
import { LINEMEN, grade, groupOf } from './people.js';
import { ratingsOf } from './roster-ui.js';
import { TEAMS } from './roster.js';
import { button, changed, go, name, refresh, view } from './season-ui.js';

const OFFENSE = ['QB', 'RB', 'WR', 'TE', 'OL', 'K'],
  RATES = {
    off: ['spd', 'str', 'acc', 'cth', 'juk', 'blk', 'awr', 'sta'],
    def: ['spd', 'str', 'tkl', 'cov', 'bsk', 'prs', 'awr', 'sta']
  };

const rateCells = (p, rates) => {
  const has = ratingsOf(p.pos);
  return rates.map(k => (has.includes(k) ? rated(p[k]) : el('b', 'dim', '-')));
};

export function teamPage(host, f) {
  const pay = view.tab === 'pay',
    kids = view.def === 'squad',
    def = view.def === true,
    team = pay || kids ? f.team : view.team || f.team,
    mine = team === f.team,
    open = f.phase !== 'season',
    pick = pay || kids ? null : el('select');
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
          [true, 'DEF'],
          ['squad', 'P SQUAD']
        ],
        kids ? 'squad' : def,
        d => ({ def: d })
      )
    ],
    { cap: pay || kids, also: pick }
  );
  if (kids) {
    squadPage(host, f, pay, open);
    return;
  }
  const rates = RATES[def ? 'def' : 'off'],
    heads = pay
      ? ['OVR', 'AGE', 'PAY', 'YRS', ...(open ? ['OWED', '', '', ''] : ['DEAL'])]
      : ['', 'OVR', ...rates.map(k => k.toUpperCase())],
    list = box('tt ' + (pay ? 'pay' : 'rate'));
  const find = g =>
    f.phase === 'market' || f.phase === 'ready' ? button('go', 'FIND', () => go('market', { pos: g })) : '';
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
    // a man of yours whose deal is up stays in his spot until he signs or leaves: where signing him would put him
    const rows = [...men];
    if (mine && open)
      for (const p of held(f, f.team).filter(p => groupOf(p.pos) === g)) {
        const worse = rows.findIndex(x => overall(x) < overall(p));
        rows.splice(worse < 0 ? rows.length : worse, 0, p);
      }
    const label = i => (g === 'OL' && i < places ? LINEMEN[i] : g + (i + 1)),
      rank = i => (i < start ? 'first' : '');
    rows.forEach((p, row) => {
      const i = men.indexOf(p); // his place among those signed, or -1
      if (i < 0) {
        const vals = pay
          ? [
              rated(overall(p)),
              p.age,
              money(worth(p)),
              '',
              el('small', 'tier2', 'DEAL UP'),
              '',
              button('', 'CONTRACT', () => pop({ kind: 'deal', id: p.id })),
              quick(f, p)
            ]
          : [el('small', 'tier2', 'DEAL UP'), rated(overall(p)), ...rateCells(p, rates)];
        sec.appendChild(
          tableRow('up' + (row >= places ? ' out' : ''), slot(label(row), rank(row)), nameOf(p, p.no), vals)
        );
        return;
      }
      const vals = pay
        ? [
            rated(overall(p)),
            p.age,
            money(p.deal.pay[0]),
            p.deal.pay.length,
            ...(open
              ? [
                  cutBill(p) ? money(cutBill(p)) : '-',
                  '',
                  maySquad(p) ? down(f, p) : '',
                  button('cut', 'CUT', () => pop({ kind: 'cut', id: p.id }))
                ]
              : [p.deal.rising ? 'RISING' : 'FLAT'])
          ]
        : [
            mine ? box('arrows2', arrow(i, -1, '▲', 'Move up'), arrow(i, 1, '▼', 'Move down')) : '',
            rated(overall(p)),
            ...rateCells(p, rates)
          ];
      sec.appendChild(tableRow(row >= places ? 'out' : '', slot(label(row), rank(row)), nameOf(p, p.no), vals));
    });
    if (mine && open)
      for (let i = rows.length; i < places; i++)
        sec.appendChild(
          tableRow('open', slot(label(i), rank(i)), box('nm', el('span', '', 'OPEN SPOT')), [
            ...(pay ? [el('b', 'dim', '-'), '', '', '', '', '', find(g)] : [find(g), el('b', 'dim', '-')])
          ])
        );
    list.appendChild(sec);
  }
  host.appendChild(list);
  if (pay && f.bills[f.team]) host.appendChild(el('p', 'small', 'OWED FOR CUTS: ' + money(f.bills[f.team])));
}

/* The practice squad, in the team's own table: young players who are paid and grow, and do not play until they are promoted. */
function squadPage(host, f, pay, open) {
  const men = squad(f, f.team),
    list = box('tt ' + (pay ? 'pay' : 'rate')),
    offense = p => OFFENSE.includes(groupOf(p.pos));
  let sec;
  const part = (title, rates, some) => {
    if (!some.length && title !== 'PRACTICE SQUAD') return;
    sec = el('section');
    sec.appendChild(
      tableRow(
        'h',
        slot('POS'),
        el('span', 'nm', title),
        (pay
          ? ['OVR', 'AGE', 'PAY', 'YRS', 'OWED', 'POT', '', '']
          : ['', 'OVR', ...rates.map(k => k.toUpperCase())]
        ).map(h => el('span', '', h))
      )
    );
    for (const p of some)
      sec.appendChild(
        tableRow(
          maySquad(p) ? '' : 'old',
          slot(groupOf(p.pos), 'first'),
          nameOf(p, p.no),
          pay
            ? [
                rated(overall(p)),
                maySquad(p) ? p.age : el('b', 'tier1', p.age),
                money(p.deal.pay[0]),
                p.deal.pay.length,
                cutBill(p) ? money(cutBill(p)) : '-',
                grade(p),
                open ? up(f, p) : '',
                open ? button('cut', 'CUT', () => pop({ kind: 'cut', id: p.id })) : ''
              ]
            : [open ? up(f, p) : '', rated(overall(p)), ...rateCells(p, rates)]
        )
      );
    list.appendChild(sec);
  };
  part('OFFENSE', RATES.off, men.filter(offense));
  part(
    'DEFENSE',
    RATES.def,
    men.filter(p => !offense(p))
  );
  if (!men.length) part('PRACTICE SQUAD', RATES.off, []);
  for (let i = men.length; i < SQUAD; i++)
    sec.appendChild(
      tableRow(
        'open',
        slot('-'),
        box('nm', el('span', '', 'OPEN')),
        pay ? [el('b', 'dim', '-')] : ['', el('b', 'dim', '-')]
      )
    );
  host.append(
    list,
    el(
      'p',
      'small',
      men.some(p => !maySquad(p))
        ? 'PROMOTE OR CUT ANYONE WHO IS 26.'
        : 'UNDER 26 ONLY. THEY COUNT AGAINST THE CAP AND KEEP GROWING, BUT DO NOT PLAY.'
    )
  );
}
