/* The franchise's office: the offseason's steps, your team and its pay, cuts, free agency and the depth chart. */
import { el } from './constants.js';
import {
  CAP,
  FULL,
  GROUPS,
  at,
  cut,
  cutBill,
  gaps,
  move,
  nextYear,
  openMarket,
  payroll,
  pool,
  room,
  signed,
  startSeason,
  takeTurn,
  worth
} from './franchise.js';
import { overall, tier } from './overall.js';
import { LINEMEN, grade, groupOf } from './people.js';
import { back, button, changed, footer, go, name, showRoster, view } from './season-ui.js';

export const money = v => '$' + v / 10 + 'M';
export const owed = p => (cutBill(p) ? 'YOU OWE ' + money(cutBill(p)) + '.' : 'YOU OWE NOTHING.');
export const rated = v => el('b', tier(v), v);
const OFFENSE = ['QB', 'RB', 'WR', 'TE', 'OL', 'K'];

/* A line of a table; each cell is text or something already built. */
export function cells(cls, cols, list) {
  const r = el('div', 'trow ' + cls);
  r.style.gridTemplateColumns = cols;
  for (const c of list) {
    const box = el('span');
    box.append(c);
    r.appendChild(box);
  }
  return r;
}
export const person = p => button('link', p.first[0] + '. ' + p.name, () => go('player', { id: p.id }));
/* Buttons side by side, one of them on; `set` is what a tap changes about the page. */
export function tabs(list, on, set) {
  const host = el('div', 'pick');
  for (const [value, label] of list)
    host.appendChild(
      button(value === on ? 'on' : '', label, () => {
        Object.assign(view, set(value));
        changed();
      })
    );
  return host;
}

function capBar(f) {
  const left = room(f, f.team),
    box = el('div', 'cap' + (left < 0 ? ' over' : '')),
    text = el('div'),
    bar = el('i'),
    used = el('i');
  text.append(
    'PAYROLL ' + money(payroll(f, f.team)) + ' OF ' + money(CAP) + '  ',
    el('b', left < 0 ? 'tier1' : 'tier4', left < 0 ? money(-left) + ' OVER' : money(left) + ' ROOM')
  );
  used.style.width = Math.min(100, (100 * payroll(f, f.team)) / CAP) + '%';
  bar.appendChild(used);
  box.append(text, bar);
  return box;
}

/* ---------- the offseason ---------- */

export function office(host, f) {
  const over = room(f, f.team) < 0,
    empty = gaps(f, f.team),
    now = over ? 0 : f.phase === 'ready' ? 3 : 1,
    steps = el('div', 'steps'),
    ending = signed(f, f.team).filter(p => p.deal.pay.length === 1).length;
  const step = (i, title, text, open, off) => {
    const b = button(i === now ? 'on' : '', i + 1 + ' ' + title, open);
    b.appendChild(el('small', '', text));
    b.disabled ||= off;
    steps.appendChild(b);
  };
  step(0, 'CUTS', over ? 'GET UNDER THE CAP' : 'YOU ARE UNDER THE CAP', () => go('pay'));
  step(
    1,
    'FREE AGENTS',
    { cuts: over ? 'CAP FIRST' : pool(f).length + ' TO SIGN', market: 'YOUR TURN', ready: 'OVER' }[f.phase],
    () => {
      if (f.phase === 'cuts') openMarket(f);
      go('market');
      changed();
    },
    over || f.phase === 'ready'
  );
  step(2, 'DEPTH CHART', 'PICK YOUR STARTERS', () => go('depth'));
  step(
    3,
    'START SEASON',
    f.phase !== 'ready' ? 'AFTER FREE AGENCY' : empty ? empty + ' STAND-IN' + (empty > 1 ? 'S' : '') : '16 GAMES',
    () => {
      startSeason(f);
      changed();
    },
    over || f.phase !== 'ready'
  );
  const note = el('div', 'panel');
  note.append(
    el('h3', '', 'NEXT YEAR'),
    'IF EVERYONE STAYS: ',
    el('b', nextYear(f, f.team) > CAP ? 'tier2' : 'tier4', money(nextYear(f, f.team))),
    el('p', 'small', 'RISING DEALS COST MORE EACH YEAR. ' + ending + ' DEALS END AFTER THIS SEASON.')
  );
  host.append(el('h2', '', name(f.team) + ' - YEAR ' + f.year + ' OFFSEASON'), capBar(f), steps, note);
  footer(host, [
    ['MY TEAM', () => go('pay')],
    ['ROSTERS', () => showRoster(f.team)]
  ]);
}

/* ---------- your team and its pay ---------- */

const emptyAt = (f, groups) =>
  groups.flatMap(g => Array(Math.max(0, GROUPS[g].places - f.depth[f.team][g].length)).fill(g));

export function payPage(host, f) {
  const groups = Object.keys(GROUPS).filter(g => OFFENSE.includes(g) !== !!view.def),
    open = f.phase !== 'season',
    cols = '1fr 9cqh 9cqh 10cqh 18cqh 13cqh 18cqh' + (open ? ' 17cqh' : ''),
    list = el('div', 'list'),
    empty = emptyAt(f, groups);
  list.appendChild(
    cells('h', cols, ['PLAYER', 'POS', 'AGE', 'OVR', 'THIS YEAR', 'YEARS', 'DEAL', ...(open ? [''] : [])])
  );
  for (const p of groups.flatMap(g => at(f, f.team, g)))
    list.appendChild(
      cells('', cols, [
        person(p),
        p.pos,
        p.age,
        rated(overall(p)),
        money(p.deal.pay[0]),
        p.deal.pay.length,
        p.deal.rising ? 'RISING' : 'FLAT',
        ...(open ? [button('cut', 'CUT', () => go('cut', { id: p.id }))] : [])
      ])
    );
  const head = el('div', 'bar');
  head.append(
    tabs(
      [
        [false, 'OFF'],
        [true, 'DEF']
      ],
      !!view.def,
      def => ({ def })
    ),
    capBar(f)
  );
  host.append(head, list);
  if (empty.length)
    host.appendChild(el('p', 'small', 'EMPTY: ' + empty.join(', ') + '. A STAND-IN PLAYS THERE FOR $1M.'));
  if (f.bills[f.team]) host.appendChild(el('p', 'small', 'OWED FOR CUTS THIS YEAR: ' + money(f.bills[f.team]) + '.'));
}

export function cutPage(host, f) {
  const p = f.players[view.id],
    fills = f.depth[f.team][groupOf(p.pos)].length <= GROUPS[groupOf(p.pos)].places;
  host.append(
    el('h2', '', 'CUT ' + p.first + ' ' + p.name + '?'),
    el('div', 'champ', p.pos + ', OVR ' + overall(p) + '. SAVES ' + money(p.deal.pay[0]) + ' THIS YEAR. ' + owed(p)),
    el(
      'p',
      'small',
      'HE BECOMES A FREE AGENT ANYONE CAN SIGN.' + (fills ? ' A $1M STAND-IN PLAYS UNTIL YOU FILL HIS PLACE.' : '')
    ),
    button('danger', 'CUT HIM', () => {
      cut(f, p.id);
      back();
      changed();
    }),
    button('big', 'KEEP HIM', back)
  );
}

/* ---------- free agency ---------- */

function newsLine(f) {
  const list = f.market.news.map(n => {
    const p = f.players[n.id];
    return name(n.team) + ' ' + n.what + ' ' + p.name + ' (' + p.pos + ' ' + overall(p) + ')';
  });
  return list.length
    ? 'SINCE YOUR LAST TURN: ' + list.join(', ') + '.'
    : 'NOBODY HAS MADE A MOVE SINCE YOUR LAST TURN.';
}

export function marketPage(host, f) {
  const open = f.phase === 'market',
    top = el('div', 'bar'),
    list = el('div', 'list'),
    cols = '1fr 10cqh 10cqh 11cqh 22cqh 16cqh 18cqh',
    pos = view.pos || 'ALL',
    turn = done => () => {
      takeTurn(f, { done });
      changed();
    };
  top.append(el('h2', '', open ? 'FREE AGENTS' : 'FREE AGENCY IS OVER'), capBar(f));
  host.append(top, el('p', 'small', newsLine(f)));
  if (!open) {
    host.appendChild(button('big', 'BACK TO THE OFFICE', back));
    return;
  }
  const choice = el('div', 'bar');
  choice.append(
    tabs(
      ['ALL', ...Object.keys(GROUPS)].map(g => [g, g]),
      pos,
      pos => ({ pos })
    ),
    button('', 'PASS', turn(false)),
    button('', 'DONE', turn(true))
  );
  list.appendChild(cells('h', cols, ['PLAYER', 'POS', 'AGE', 'OVR', 'POTENTIAL', 'ASKS', '']));
  const found = pool(f).filter(p => pos === 'ALL' || groupOf(p.pos) === pos);
  for (const p of found)
    list.appendChild(
      cells('', cols, [
        person(p),
        p.pos,
        p.age,
        rated(overall(p)),
        grade(p),
        money(worth(p)),
        button('go', 'SIGN', () => go('player', { id: p.id }))
      ])
    );
  if (!found.length) list.appendChild(el('p', 'small', 'NOBODY LEFT AT THIS POSITION.'));
  host.append(
    choice,
    list,
    el(
      'p',
      'small',
      signed(f, f.team).length +
        ' OF ' +
        FULL +
        ' SIGNED. ONE SIGNING A TURN. PASS LETS THE OTHERS GO AND YOU MAY GET ANOTHER TURN; DONE ENDS IT FOR YOU.'
    )
  );
}

/* ---------- the depth chart ---------- */

export function depthPage(host, f) {
  const g = view.pos && GROUPS[view.pos] ? view.pos : 'QB',
    { places, start } = GROUPS[g],
    cols = '14cqh 1fr 12cqh 12cqh 32cqh',
    list = el('div', 'list'),
    team = at(f, f.team, g);
  const arrow = (i, by, sign, label) => {
    const b = button('', sign, () => {
      move(f, f.team, g, i, by);
      changed();
    });
    b.setAttribute('aria-label', label + ' ' + team[i].name);
    b.disabled ||= !team[i + by];
    return b;
  };
  list.appendChild(cells('h', cols, ['SPOT', 'PLAYER', 'AGE', 'OVR', 'MOVE']));
  team.forEach((p, i) => {
    const pair = el('div', 'pick arrows');
    pair.append(arrow(i, -1, '▲', 'Move up'), arrow(i, 1, '▼', 'Move down'));
    list.appendChild(
      cells(i < start ? 'first' : i < places ? '' : 'out', cols, [
        g === 'OL' && i < places ? LINEMEN[i] : i < places ? g + (places > 1 ? i + 1 : '') : 'OUT',
        person(p),
        p.age,
        rated(overall(p)),
        pair
      ])
    );
  });
  host.append(
    el('h2', '', 'DEPTH CHART'),
    tabs(
      Object.keys(GROUPS).map(x => [x, x]),
      g,
      pos => ({ pos })
    ),
    list,
    el(
      'p',
      'small',
      (start < places ? 'GREEN SPOTS START. THE REST COME ON IN OTHER FORMATIONS.' : 'GREEN SPOTS START.') +
        (team.length > places ? ' OUT DOES NOT PLAY.' : '') +
        (team.length < places ? ' A STAND-IN FILLS EACH EMPTY SPOT.' : '')
    )
  );
}
