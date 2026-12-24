/* The franchise's office: the offseason's steps, what the winter changed, re-signing, your team and its pay,
   cuts, free agency, the draft and the depth chart. */
import { badge } from './badges.js';
import { COACHES } from './coaches.js';
import { el } from './constants.js';
import {
  CAP,
  FULL,
  GROUPS,
  ROUNDS,
  at,
  clubs,
  coachOfClub,
  cut,
  cutBill,
  gaps,
  held,
  illegal,
  move,
  myPicks,
  nextYear,
  onClock,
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
import { ratingsList } from './roster-ui.js';
import { LINEMEN, grade, groupOf } from './people.js';
import { back, button, changed, footer, go, name, view } from './season-ui.js';
import { TRAITS, traitOf } from './traits.js';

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
/* His name, which opens his page, and the badge of his trait. */
export function person(p) {
  const both = el('span', 'who');
  both.append(
    button('link', p.first[0] + '. ' + p.name, () => go('player', { id: p.id })),
    badge(traitOf(p))
  );
  return both;
}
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

const some = (n, one, many = one + 'S') => n + ' ' + (n === 1 ? one : many);

/* What free agency is up to: { on: your turn has come, over, text }. The second time round is after the draft. */
function marketState(f, late) {
  const over = f.phase === 'ready' || (!late && (f.phase === 'draft' || !!f.market?.late)),
    on = f.phase === 'market' && f.market.late === late,
    next = f.phase === (late ? 'draft' : 'cuts') && (!late || !onClock(f));
  return {
    over,
    on,
    next,
    text: over
      ? 'OVER'
      : on
        ? 'YOUR TURN'
        : late && !next
          ? 'AFTER THE DRAFT'
          : illegal(f)
            ? 'CUT FIRST'
            : pool(f).length + ' TO SIGN'
  };
}
function toMarket(f) {
  if (f.phase === 'cuts' || f.phase === 'draft') openMarket(f);
  go('market');
  changed();
}

/* The steps, each { title, text, open, off, now }: `now` marks the one to do next, the first that asks for it. */
function stepList(f) {
  const wrong = illegal(f),
    winter = f.news,
    mine = held(f, f.team).length,
    first = marketState(f, false),
    last = marketState(f, true),
    clock = f.draft && onClock(f),
    empty = gaps(f, f.team);
  return [
    ...(winter
      ? [
          {
            title: 'WHAT CHANGED',
            text: some(winter.retired.length, 'PLAYER') + ' RETIRED',
            open: () => go('winter'),
            now: !winter.seen
          }
        ]
      : []),
    {
      title: 'COACH',
      text: COACHES[coachOfClub(f, f.team)].style,
      open: () => go('coaches'),
      now: f.phase === 'cuts' && f.looked !== f.year
    },
    ...(winter
      ? [
          {
            title: 'RE-SIGN',
            text: mine ? some(mine, 'DEAL IS', 'DEALS ARE') + ' UP' : 'NOBODY LEFT',
            open: () => go('resign'),
            off: !mine,
            now: mine && !winter.asked && !wrong
          }
        ]
      : []),
    {
      title: 'CUTS',
      text: wrong || 'YOU ARE UNDER THE CAP',
      open: () => go('pay'),
      now: !!wrong && !clock
    },
    {
      title: 'FREE AGENTS',
      text: first.text,
      open: () => (mine ? go('release') : toMarket(f)),
      off: first.over || !!wrong || !(first.on || first.next),
      now: first.on || first.next
    },
    ...(f.draft
      ? [
          {
            title: 'DRAFT',
            text: !clock ? 'OVER' : f.phase === 'draft' ? 'YOUR PICK' : 'SEE THE ROOKIES',
            open: () => go('draft'),
            off: !clock,
            now: f.phase === 'draft' && !!clock
          },
          {
            title: 'LAST SIGNINGS',
            text: last.text,
            open: () => toMarket(f),
            off: last.over || !!wrong || !(last.on || last.next),
            now: last.on || last.next
          }
        ]
      : []),
    { title: 'DEPTH CHART', text: 'PICK YOUR STARTERS', open: () => go('depth') },
    {
      title: 'START SEASON',
      text: f.phase !== 'ready' ? 'WHEN ALL IS DONE' : empty ? some(empty, 'STAND-IN') : '16 GAMES',
      open() {
        startSeason(f);
        changed();
      },
      off: !!wrong || f.phase !== 'ready',
      now: f.phase === 'ready'
    }
  ];
}

export function office(host, f) {
  const steps = el('div', 'steps'),
    list = stepList(f),
    now = list.find(s => s.now),
    ending = signed(f, f.team).filter(p => p.deal.pay.length === 1).length;
  list.forEach((s, i) => {
    const b = button(s === now ? 'on' : '', i + 1 + ' ' + s.title, s.open);
    b.appendChild(el('small', '', s.text));
    b.disabled ||= !!s.off;
    steps.appendChild(b);
  });
  const note = el('div', 'panel');
  note.append(
    el('h3', '', 'NEXT YEAR'),
    'IF EVERYONE STAYS: ',
    el('b', nextYear(f, f.team) > CAP ? 'tier2' : 'tier4', money(nextYear(f, f.team))),
    el(
      'p',
      'small',
      'RISING DEALS COST MORE EACH YEAR. ' + some(ending, 'DEAL ENDS', 'DEALS END') + ' AFTER THIS SEASON.'
    )
  );
  host.append(el('h2', '', name(f.team) + ' - YEAR ' + f.year + ' OFFSEASON'), capBar(f), steps, note);
  if (f.years?.length) {
    const cols = '10cqh 1fr 16cqh 1fr',
      past = el('div', 'list');
    past.appendChild(cells('h', cols, ['YEAR', 'CHAMPIONS', 'YOU', '']));
    for (const y of [...f.years].reverse())
      past.appendChild(cells('', cols, [y.year, name(y.champion), y.w + '-' + y.l, y.finish]));
    host.appendChild(past);
  }
  footer(host, [['MY TEAM', () => go('pay')]]);
}

/* ---------- what the winter changed, and deals that ran out ---------- */

const signedBy = n => (n > 0 ? '+' : '') + n;

export function winterPage(host, f) {
  const { retired, changes, coaches = [] } = f.news,
    halves = el('div', 'halves'),
    ours = Object.keys(changes)
      .map(id => f.players[id])
      .filter(p => p && (p.team === f.team || p.held === f.team))
      .sort((a, b) => changes[b.id] - changes[a.id]),
    table = (title, cols, heads, rows, none) => {
      const box = el('div', 'panel'),
        body = el('div', 'list');
      body.append(cells('h', cols, heads), ...rows);
      box.append(el('h3', '', title), body);
      if (!rows.length) box.appendChild(el('p', 'small', none));
      return box;
    };
  f.news.seen = true;
  halves.append(
    table(
      'YOUR PLAYERS',
      '1fr 8cqh 8cqh 8cqh 11cqh',
      ['PLAYER', 'POS', 'AGE', 'OVR', 'CHANGE'],
      ours.map(p =>
        cells('', '1fr 8cqh 8cqh 8cqh 11cqh', [
          person(p),
          p.pos,
          p.age,
          rated(overall(p)),
          el('b', changes[p.id] > 0 ? 'tier4' : 'tier1', signedBy(changes[p.id]))
        ])
      ),
      'NOBODY CHANGED.'
    ),
    table(
      'RETIRED',
      '1fr 8cqh 8cqh 8cqh 17cqh',
      ['PLAYER', 'POS', 'AGE', 'OVR', 'TEAM'],
      [...retired]
        .sort((a, b) => (b.team === f.team) - (a.team === f.team))
        .map(p =>
          cells(p.team === f.team ? 'first' : '', '1fr 8cqh 8cqh 8cqh 17cqh', [
            el('span', 'who', p.name),
            p.pos,
            p.age,
            rated(p.ovr),
            name(p.team)
          ])
        ),
      'NOBODY RETIRED.'
    )
  );
  const moves = coaches.map(
    m =>
      name(m.team) + ' HIRE ' + COACHES[m.coach].name + ' (' + COACHES[m.coach].style + ') FOR ' + COACHES[m.out].name
  );
  host.append(
    el('h2', '', 'WHAT CHANGED'),
    ...(moves.length ? [el('p', 'small', 'NEW COACHES: ' + moves.join(', ') + '.')] : []),
    halves,
    el(
      'p',
      'small',
      'UNDER 26 GROW TOWARD THEIR POTENTIAL, 26 TO 29 HOLD, FROM 30 THEY FADE AND FROM 32 THEY MAY RETIRE.'
    )
  );
}

/* People to pick from: a row each, with a gold button that opens his page. */
function choices(f, players, label) {
  const priced = players.some(p => p.held !== 'draft'),
    cols = '1fr 10cqh 10cqh 11cqh 22cqh' + (priced ? ' 16cqh' : '') + (label ? ' 20cqh' : ''),
    list = el('div', 'list');
  list.appendChild(
    cells('h', cols, ['PLAYER', 'POS', 'AGE', 'OVR', 'POTENTIAL', ...(priced ? ['ASKS'] : []), ...(label ? [''] : [])])
  );
  for (const p of players)
    list.appendChild(
      cells('', cols, [
        person(p),
        p.pos,
        p.age,
        rated(overall(p)),
        grade(p),
        ...(priced ? [money(worth(p))] : []),
        ...(label ? [button('go', label, () => go('player', { id: p.id }))] : [])
      ])
    );
  return list;
}

export function resignPage(host, f) {
  const mine = held(f, f.team),
    top = el('div', 'bar');
  f.news.asked = true;
  top.append(el('h2', '', 'RE-SIGN'), capBar(f));
  host.append(
    top,
    el('p', 'small', 'THEIR DEALS ARE UP. ONLY YOU CAN SIGN THEM UNTIL FREE AGENCY OPENS.'),
    mine.length ? choices(f, mine, 'OFFER') : el('p', 'small', 'NOBODY LEFT TO RE-SIGN.')
  );
}
export function releasePage(host, f) {
  const mine = held(f, f.team);
  host.append(
    el('h2', '', 'OPEN FREE AGENCY?'),
    el(
      'div',
      'champ',
      some(mine.length, 'PLAYER') +
        ' NOT RE-SIGNED: ' +
        mine.map(p => p.name + ' (' + p.pos + ' ' + overall(p) + ')').join(', ')
    ),
    el('p', 'small', 'ANY TEAM CAN SIGN THEM ONCE IT OPENS.'),
    button('danger', 'LET THEM GO', () => {
      back();
      toMarket(f);
    }),
    button('big', 'NOT YET', back)
  );
}

/* ---------- your team and its pay ---------- */

const emptyAt = (f, groups) =>
  groups.flatMap(g => Array(Math.max(0, GROUPS[g].places - f.depth[f.team][g].length)).fill(g));

/* Your team as its contracts or its ratings; the ratings can be turned to any other team's. */
export function payPage(host, f) {
  const views = tabs(
      [
        [false, 'CONTRACTS'],
        [true, 'RATINGS']
      ],
      !!view.ratings,
      ratings => ({ ratings })
    ),
    sides = tabs(
      [
        [false, 'OFF'],
        [true, 'DEF']
      ],
      !!view.def,
      def => ({ def })
    );
  if (view.ratings) ratingsView(host, f, views, sides);
  else payView(host, f, views, sides);
}

function ratingsView(host, f, views, sides) {
  const head = el('div', 'bar'),
    pick = el('select'),
    team = view.team || f.team,
    list = el('div', 'rview');
  for (const id of Object.keys(clubs(f))) {
    const o = el('option', '', name(id));
    o.value = id;
    pick.appendChild(o);
  }
  pick.value = team;
  pick.setAttribute('aria-label', 'Team');
  pick.addEventListener('change', () => {
    view.team = pick.value;
    changed();
  });
  list.append(...ratingsList(clubs(f)[team], !!view.def, p => go('player', { id: p.id })));
  head.append(views, sides, pick);
  host.append(head, list);
}

function payView(host, f, views, sides) {
  const groups = Object.keys(GROUPS).filter(g => OFFENSE.includes(g) !== !!view.def),
    open = f.phase !== 'season',
    cols = '1fr 9cqh 9cqh 10cqh 18cqh 13cqh 18cqh' + (open ? ' 20cqh 17cqh' : ''),
    list = el('div', 'list'),
    empty = emptyAt(f, groups);
  list.appendChild(
    cells('h', cols, [
      'PLAYER',
      'POS',
      'AGE',
      'OVR',
      'THIS YEAR',
      'YEARS',
      'DEAL',
      ...(open ? ['OWED IF CUT', ''] : [])
    ])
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
        ...(open ? [cutBill(p) ? money(cutBill(p)) : '-', button('cut', 'CUT', () => go('cut', { id: p.id }))] : [])
      ])
    );
  const head = el('div', 'bar');
  head.append(views, sides, capBar(f));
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

const inFull = (f, n, trait) => {
  const p = f.players[n.id],
    has = trait && TRAITS[traitOf(p)];
  return p.name + ' (' + p.pos + ' ' + overall(p) + (has ? ', ' + has.name : '') + ')';
};
const TOLD = 8; // moves the news has room for
/* What the others did since your last turn: the best players' moves, in the order they were made. */
function newsLine(f) {
  const all = f.market.news,
    ovr = n => overall(f.players[n.id]),
    least = [...all].sort((a, b) => ovr(b) - ovr(a))[TOLD - 1],
    told = all.filter(n => all.length <= TOLD || ovr(n) >= ovr(least)).slice(0, TOLD),
    more = all.length - told.length;
  if (!all.length) return 'NOBODY HAS MADE A MOVE SINCE YOUR LAST TURN.';
  return (
    'SINCE YOUR LAST TURN: ' +
    told.map(n => name(n.team) + ' ' + n.what + ' ' + inFull(f, n)).join(', ') +
    (more ? ', AND ' + some(more, 'SMALLER MOVE') : '') +
    '.'
  );
}
const positions = pos =>
  tabs(
    ['ALL', ...Object.keys(GROUPS)].map(g => [g, g]),
    pos,
    pos => ({ pos })
  );
const atPosition = (list, pos) => list.filter(p => pos === 'ALL' || groupOf(p.pos) === pos);
const NOBODY = 'NOBODY LEFT AT THIS POSITION.';

export function marketPage(host, f) {
  const open = f.phase === 'market',
    top = el('div', 'bar'),
    pos = view.pos || 'ALL',
    turn = done => () => {
      takeTurn(f, { done });
      changed();
    };
  top.append(el('h2', '', !open ? 'FREE AGENCY IS OVER' : f.market.late ? 'LAST SIGNINGS' : 'FREE AGENTS'), capBar(f));
  host.append(top, el('p', 'small', newsLine(f)));
  if (!open) {
    host.appendChild(button('big', f.phase === 'draft' ? 'ON TO THE DRAFT' : 'BACK TO THE OFFICE', back));
    return;
  }
  const choice = el('div', 'bar'),
    found = atPosition(pool(f), pos);
  choice.append(positions(pos), button('', 'PASS', turn(false)), button('', 'DONE', turn(true)));
  host.append(
    choice,
    found.length ? choices(f, found, 'SIGN') : el('p', 'small', NOBODY),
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

/* ---------- the draft ---------- */

export function draftPage(host, f) {
  const now = onClock(f),
    on = f.phase === 'draft' && !!now,
    top = el('div', 'bar'),
    pos = view.pos || 'ALL',
    { news } = f.draft,
    found = atPosition(held(f, 'draft'), pos);
  top.append(
    el(
      'h2',
      '',
      on ? 'ROUND ' + (now.round + 1) + ', PICK ' + now.number : now ? "THIS YEAR'S ROOKIES" : 'THE DRAFT IS OVER'
    ),
    capBar(f)
  );
  host.appendChild(top);
  if (news.length)
    host.appendChild(
      el('p', 'small', news.map(n => n.number + ' ' + name(n.team) + ' ' + inFull(f, n, true)).join(', ') + '.')
    );
  if (!now) {
    host.append(
      el('p', 'small', 'ROOKIES NOBODY PICKED ARE FREE AGENTS NOW.'),
      button('big', 'BACK TO THE OFFICE', back)
    );
    return;
  }
  host.append(
    el(
      'p',
      'small',
      (on ? '' : 'THE DRAFT IS AFTER FREE AGENCY. ') +
        'YOUR PICKS: ' +
        myPicks(f).join(', ') +
        '. A YEAR FOR 3 YEARS: ' +
        ROUNDS.map((pay, i) => 'ROUND ' + (i + 1) + ' ' + money(pay)).join(', ') +
        ". A ROOKIE'S POTENTIAL IS A GUESS THAT CAN BE OFF BY ONE GRADE. A TRAIT SHOWS ONCE HE IS PICKED."
    ),
    positions(pos),
    found.length ? choices(f, found, on ? 'DRAFT' : '') : el('p', 'small', NOBODY)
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
