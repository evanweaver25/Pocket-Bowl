/* One player of the franchise: who he is, his ratings, contract, years, awards and stats, and the place to sign or cut him. */
import { archetype } from './archetypes.js';
import { badge } from './badges.js';
import { el } from './constants.js';
import { ROUNDS, deal, draftHim, longest, onClock, refusal, sign, takeTurn, worth } from './franchise.js';
import { overall } from './overall.js';
import { grade } from './people.js';
import { ratingsOf } from './roster-ui.js';
import { back, button, changed, go, name, view } from './season-ui.js';
import { playerStats } from './season-stats.js';
import { cells, money, owed, rated, tabs } from './office-ui.js';
import { TRAITS, traitOf } from './traits.js';

function panel(title, ...inside) {
  const box = el('div', 'panel');
  box.append(el('h3', '', title), ...inside);
  return box;
}
/* What a deal pays, year by year. */
function payTable(f, pay) {
  const cols = 'repeat(' + pay.length + ',1fr)',
    box = el('div', 'list pays');
  box.append(
    cells(
      'h',
      cols,
      pay.map((_, i) => 'YEAR ' + (f.year + i))
    ),
    cells('', cols, pay.map(money))
  );
  return box;
}

function contract(f, p) {
  const d = p.deal,
    left = d.pay.length;
  return panel(
    'CONTRACT: ' + (d.rising ? 'RISING' : 'FLAT') + ', ' + left + (left > 1 ? ' YEARS' : ' YEAR'),
    payTable(f, d.pay),
    ...(p.team === f.team && f.phase !== 'season'
      ? [el('p', 'small', 'CUT NOW: SAVES ' + money(d.pay[0]) + ' THIS YEAR. ' + owed(p))]
      : [])
  );
}

/* Whether you may sign him now: your turn in free agency, or his deal with you ran out. */
const mayOffer = (f, p) => (p.held ? p.held === f.team : f.phase === 'market');
/* The terms to sign him on. */
function offer(f, p) {
  const most = longest(p),
    years = Math.min(view.years || Math.min(3, most), most),
    rising = !!view.rising && years > 1,
    no = refusal(f, p, years, rising),
    go = button('big', no || 'SIGN HIM', () => {
      if (p.held) sign(f, f.team, p.id, years, rising);
      else takeTurn(f, { id: p.id, years, rising });
      back();
      changed();
    });
  go.disabled ||= !!no;
  return panel(
    'OFFER',
    tabs(
      Array.from({ length: most }, (_, i) => [i + 1, i + 1 + 'YR']),
      years,
      years => ({ years })
    ),
    tabs(
      [
        [false, 'FLAT'],
        [true, 'RISING +10%']
      ],
      rising,
      rising => (years > 1 ? { rising } : {})
    ),
    payTable(f, deal(worth(p), years, rising).pay),
    go
  );
}

function pick(f, p) {
  const { round, number } = onClock(f);
  return panel(
    'ROUND ' + (round + 1) + ', PICK ' + number,
    payTable(f, deal(ROUNDS[round], 3, false).pay),
    button('big', 'DRAFT HIM', () => {
      draftHim(f, p.id);
      back();
      changed();
    })
  );
}

function years(f, p) {
  const cols = '10cqh 12cqh 1fr',
    box = el('div', 'list');
  box.appendChild(cells('h', cols, ['YEAR', 'OVR', 'AWARDS']));
  if (!p.past.some(y => y.year === f.year)) box.appendChild(cells('', cols, [f.year, rated(overall(p)), '-']));
  for (const y of [...p.past].reverse())
    box.appendChild(cells('', cols, [y.year, rated(y.ovr), y.won.join(', ') || '-']));
  return panel('HISTORY', box);
}

const status = p =>
  p.team ? name(p.team) : !p.held ? 'FREE AGENT' : p.held === 'draft' ? 'ROOKIE' : name(p.held) + ' (DEAL IS UP)';

export function playerPage(host, f) {
  const p = f.players[view.id],
    type = archetype(p),
    trait = traitOf(p),
    head = el('div', 'bar'),
    who = el('h2', '', '#' + p.no + ' ' + p.first + ' ' + p.name);
  who.append(
    el('span', 'pos', p.pos),
    badge(trait),
    el('small', '', status(p) + (trait ? ' - ' + TRAITS[trait].name + ': ' + TRAITS[trait].about : ''))
  );
  head.append(
    who,
    tabs(
      [
        ['profile', 'PROFILE'],
        ['stats', 'STATS']
      ],
      view.tab || 'profile',
      tab => ({ tab })
    )
  );
  if (p.team === f.team && f.phase !== 'season') head.appendChild(button('cut', 'CUT', () => go('cut', { id: p.id })));
  host.appendChild(head);
  if (view.tab === 'stats') {
    playerStats(host, p, f.season);
    return;
  }
  const top = el('div', 'bar top'),
    big = (title, value) => {
      const box = panel(title, value);
      box.classList.add('one');
      return box;
    },
    all = el('div', 'rates');
  for (const k of ratingsOf(p.pos)) {
    const one = el('span', '', k.toUpperCase() + ' ');
    one.appendChild(rated(p[k]));
    all.appendChild(one);
  }
  top.append(
    big('OVERALL', rated(overall(p))),
    big('POTENTIAL', el('b', '', grade(p))),
    big('AGE', el('b', '', p.age)),
    panel(type ? 'RATINGS: ' + type.name : 'RATINGS', all)
  );
  const low = el('div', 'halves');
  if (p.team) low.appendChild(contract(f, p));
  else if (mayOffer(f, p)) low.appendChild(offer(f, p));
  else if (p.held === 'draft' && f.phase === 'draft') low.appendChild(pick(f, p));
  low.appendChild(years(f, p));
  host.append(top, low);
}
