/* The franchise's office: the top of every page, the offseason and its steps, the team with its ratings, depth chart and
   contracts, free agents and the draft in one layout, and the one pop-up that settles every contract, pick, cut and hire.
   What it draws is decided in franchise.js. */
import { badge } from './badges.js';
import { COACHES } from './coaches.js';
import { $, el } from './constants.js';
import {
  CAP,
  FULL,
  GROUPS,
  LOWEST,
  ROUNDS,
  at,
  coachOfClub,
  cut,
  cutBill,
  deal,
  draftHim,
  gaps,
  held,
  hire,
  illegal,
  longest,
  move,
  myPicks,
  onClock,
  openMarket,
  payroll,
  pool,
  refusal,
  room,
  sign,
  signed,
  startSeason,
  takeTurn,
  worth
} from './franchise.js';
import { saveFranchise } from './franchise-store.js';
import { box, cells, kit, money, payYears, person, rated, short, some, tabs } from './parts-ui.js';
import { overall } from './overall.js';
import { LINEMEN, grade, groupOf } from './people.js';
import { ratingsOf } from './roster-ui.js';
import { TEAMS } from './roster.js';
import { standings } from './season.js';
import { back, button, changed, go, jump, name, path, view } from './season-ui.js';
import { traitOf } from './traits.js';
import { chooseTeams } from './teams-ui.js';

const NAMES = Object.keys(GROUPS),
  OFFENSE = ['QB', 'RB', 'WR', 'TE', 'OL', 'K'],
  LONG = {
    QB: 'QUARTERBACK',
    RB: 'RUNNING BACKS',
    WR: 'WIDE RECEIVERS',
    TE: 'TIGHT ENDS',
    OL: 'OFFENSIVE LINE',
    K: 'KICKER',
    DL: 'DEFENSIVE LINE',
    LB: 'LINEBACKERS',
    CB: 'CORNERBACKS',
    S: 'SAFETIES'
  },
  RATES = {
    off: ['spd', 'str', 'acc', 'cth', 'juk', 'blk', 'awr', 'sta'],
    def: ['spd', 'str', 'tkl', 'cov', 'bsk', 'prs', 'awr', 'sta']
  };
/* ---------- the top of every page ---------- */

function capBar(f) {
  const left = room(f, f.team),
    used = el('i');
  used.style.width = Math.min(100, (100 * payroll(f, f.team)) / CAP) + '%';
  return box(
    'capb' + (left < 0 ? ' over' : ''),
    el('b', '', left < 0 ? money(-left) + ' OVER' : money(left) + ' TO SPEND'),
    box('track', used),
    el('small', '', money(payroll(f, f.team)) + ' OF ' + money(CAP))
  );
}
/* `what` is the page's name, or the tabs that stand in for it. A page opened from a step's page belongs to that step. */
export function top(host, f, what, { cap = false, sub = '', also = null } = {}) {
  const { from, inside } = path(),
    step = f.season ? null : steps(f).find(s => s.page === from && (from !== 'market' || s.late === isLate(f))),
    bar = box('htop', inside ? button('hm', '< BACK', back) : button('hm', '< HOME', () => jump('hub')));
  if (typeof what === 'string') {
    const h = el('h2', '', what);
    if (sub) h.appendChild(el('small', '', sub));
    bar.append(h);
  } else bar.append(...what, el('i', 'gap'));
  if (also) bar.append(also);
  if (cap) bar.append(capBar(f));
  const n = step && !inside ? step.next() : null;
  if (n) {
    const b = button('nx', n.text || 'NEXT >', n.open);
    b.disabled ||= !!n.off;
    bar.append(b);
  }
  host.appendChild(box('head', step ? stepper(f, step) : null, bar));
}

/* ---------- the offseason ---------- */

const isLate = f => !!f.market?.late || (f.phase === 'draft' && !onClock(f));
function toMarket(f) {
  if (f.phase === 'cuts' || f.phase === 'draft') openMarket(f);
  saveFranchise(f);
  jump('market');
}
/* The steps of an offseason: whether each is done, open or still locked, and where NEXT leads from it. */
function steps(f) {
  const early = f.phase === 'cuts',
    wrong = illegal(f),
    up = held(f, f.team).length,
    clock = f.draft && onClock(f),
    late = isLate(f),
    over = room(f, f.team) < 0 ? money(-room(f, f.team)) + ' OVER' : wrong,
    toPay = () => jump('pay', { tab: 'pay' }),
    toTeam = () => jump('pay');
  const list = [
    f.news && {
      page: 'winter',
      title: 'PLAYER CHANGES',
      tag: 'CHANGES',
      fact: some(f.news.retired.length, 'PLAYER') + ' RETIRED',
      done: f.news.seen || !early
    },
    {
      page: 'coaches',
      title: 'COACH',
      tag: 'COACH',
      fact: COACHES[coachOfClub(f, f.team)].style,
      done: f.looked === f.year || !early
    },
    {
      page: 'pay',
      title: 'KEEP OR CUT',
      tag: 'KEEP/CUT',
      fact: [over || money(room(f, f.team)) + ' TO SPEND', up ? some(up, 'DEAL') + ' UP' : '']
        .filter(Boolean)
        .join(', '),
      bad: !!over,
      done: !early,
      go: toPay,
      next: () =>
        f.phase === 'ready'
          ? { text: 'START SEASON', off: !!wrong, open: () => begin(f) }
          : wrong
            ? { text: 'CUT MORE', off: true }
            : { open: () => (late ? toMarket(f) : !early ? jump('hub') : up ? pop({ kind: 'release' }) : toMarket(f)) }
    },
    {
      page: 'market',
      late: false,
      title: 'FREE AGENTS',
      tag: 'SIGN',
      fact: pool(f).length + ' TO SIGN',
      done: (!early && f.phase !== 'market') || late,
      locked: early,
      next: () => (f.phase === 'market' ? null : { open: f.draft ? () => jump('draft') : toTeam })
    },
    f.draft && {
      page: 'draft',
      title: 'DRAFT',
      tag: 'DRAFT',
      fact: clock ? 'PICKS ' + myPicks(f).join(', ') : '',
      done: !clock,
      locked: f.phase !== 'draft',
      next: () => (clock ? null : wrong ? { text: 'OVER THE CAP: CUT', open: toPay } : { open: () => toMarket(f) })
    },
    f.draft && {
      page: 'market',
      late: true,
      title: 'LAST SIGNINGS',
      tag: 'LAST CALL',
      fact: over && late ? over : pool(f).length + ' TO SIGN',
      bad: !!over && late,
      done: f.phase === 'ready',
      locked: !late,
      go: () => (wrong ? toPay() : toMarket(f)),
      next: () => (f.phase === 'market' ? null : { open: toTeam })
    },
    {
      page: 'start',
      title: 'START THE SEASON',
      tag: 'START',
      fact: gaps(f, f.team) ? some(gaps(f, f.team), 'EMPTY SPOT') : 'EVERY SPOT FILLED',
      done: false,
      locked: f.phase !== 'ready',
      go: toTeam
    }
  ].filter(Boolean);
  list.forEach((s, i) => {
    s.n = i + 1;
    s.go ||= () => jump(s.page);
    s.next ||= () => ({ open: list[i + 1].go });
    s.shut = !!s.locked || (s.done && (s.page === 'market' || s.page === 'draft'));
  });
  list.find(s => !s.done).now = true;
  return list;
}
function begin(f) {
  startSeason(f);
  saveFranchise(f);
  jump('hub');
}
const state = s => (s.now ? 'now' : s.done ? 'done' : 'later');
function stepper(f, here) {
  return box(
    'stepper',
    ...steps(f).map(s => {
      const at = s.n === here.n || (s.page === 'start' && s.now && here.page === 'pay'),
        b = button(state(s) + (at ? ' here' : ''), '', s.go);
      b.append(el('b', '', s.done ? 'OK' : s.n), el('span', '', s.tag));
      b.disabled ||= s.shut;
      return b;
    })
  );
}
/* The offseason's home: the steps along the top as on every step's page, the one to do now, and your team beside it. */
export function offHome(host, f) {
  const list = steps(f),
    now = list.find(s => s.now),
    weak = needs(f).filter(n => n.need),
    line = (label, value) => box('kv', el('span', '', label), value),
    head = banner(f, 'YEAR ' + f.year + ' OFFSEASON');
  head.prepend(stepper(f, now));
  host.append(
    head,
    box(
      'two wideleft grow',
      box(
        'card do',
        el('small', '', 'STEP ' + now.n + ' OF ' + list.length),
        el('h1', '', now.title),
        el('b', now.bad ? 'tier1' : 'tier4', now.fact),
        box(
          'acts',
          button('gold big', now.page === 'start' ? 'SET YOUR TEAM' : 'GO', now.go),
          now.page === 'start' ? button('gold2', 'START', () => begin(f)) : null
        )
      ),
      box(
        'card facts',
        el('h3', '', 'YOUR TEAM'),
        capBar(f),
        line('SIGNED', el('b', '', signed(f, f.team).length + ' OF ' + FULL)),
        line('NEEDS', el('b', weak.length ? 'tier2' : 'tier4', weak.map(n => n.g).join(' ') || 'NONE'))
      )
    ),
    navRow()
  );
}

const NAV = [
  ['pay', 'TEAM'],
  ['league', 'LEAGUE'],
  ['coaches', 'COACH'],
  ['more', 'MENU']
];
export const navRow = () => box('nav', ...NAV.map(([page, label]) => button('', label, () => jump(page))));
/* The top of a home screen: your team, its record and the year. */
export const banner = (f, right) =>
  box(
    'head',
    box(
      'htop',
      kit(el('h2', 'mine', name(f.team) + (f.season ? ' ' + record(f) : '')), f.team),
      el('small', 'right', right)
    )
  );
const record = f => {
  const me = standings(f.season).find(r => r.team === f.team);
  return me.w + '-' + me.l;
};

/* ---------- the team: ratings with the depth chart, and contracts ---------- */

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
      changed();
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
    list = box('tt ' + (pay ? 'pay' : 'rate')),
    row = (cls, no, nm, vals) => box('tr2 ' + cls, el('span', 'no', no), nm, ...vals.map(v => box('c', v))),
    who = (p, tag) =>
      box(
        'nm',
        button('link', short(p), () => go('player', { id: p.id })),
        badge(traitOf(p)) || '',
        tag
      );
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
      row(
        'h',
        'NO',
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
        row(
          i >= places ? 'out' : '',
          p.no,
          who(p, el('small', i < start ? 'first' : '', g === 'OL' && i < places ? LINEMEN[i] : g + (i + 1))),
          vals
        )
      );
    });
    if (pay)
      for (const p of held(f, f.team).filter(p => groupOf(p.pos) === g))
        sec.appendChild(
          row('up', p.no, who(p, el('small', '', p.pos)), [
            rated(overall(p)),
            p.age,
            money(worth(p)),
            el('small', 'tier2', 'DEAL UP'),
            button('', 'CONTRACT', () => pop({ kind: 'deal', id: p.id })),
            quick(f, p)
          ])
        );
    // those whose deals are up stand in the empty places, so that both tabs have the same rows
    const up = pay ? held(f, f.team).filter(p => groupOf(p.pos) === g).length : 0;
    for (let i = men.length + up; i < places; i++)
      sec.appendChild(
        row(
          'gap',
          '',
          box('nm', 'EMPTY'),
          heads.map((_, j) => (pay && j === 2 ? '$1M' : !pay && !j ? '' : el('b', 'dim', '-')))
        )
      );
    list.appendChild(sec);
  }
  host.appendChild(list);
  if (pay && f.bills[f.team]) host.appendChild(el('p', 'small', 'OWED FOR CUTS: ' + money(f.bills[f.team])));
}

/* ---------- the pop-up: a contract, a pick, a cut, or opening free agency ---------- */

export function pop(ask) {
  view.ask = ask;
  changed();
}
export const TERM = p => Math.min(3, longest(p)); // the years he asks for
/* It is done: from his own page, back to the list he came from. */
function settled() {
  if (view.page === 'player') back();
  changed();
}
function signHim(f, p, years, rising) {
  view.ask = null;
  if (p.held) sign(f, f.team, p.id, years, rising);
  else takeTurn(f, { id: p.id, years, rising });
  settled();
}
/* Sign him at once for what he asks. */
export function quick(f, p) {
  const b = button('go', 'SIGN', () => signHim(f, p, TERM(p), false));
  b.disabled ||= !!refusal(f, p, TERM(p), false);
  return b;
}
export function drawPop(f) {
  const host = $('pop'),
    ask = f && view.ask,
    p = ask && f.players[ask.id];
  host.textContent = '';
  host.classList.toggle('show', !!ask);
  if (!ask) return;
  const close = () => pop(null),
    b = box(
      'box',
      p ? el('h2', '', p.first + ' ' + p.name) : null,
      p
        ? el(
            'small',
            '',
            p.pos + ' ' + overall(p) + ', AGE ' + p.age + (ask.kind === 'cut' ? '' : ', POTENTIAL ' + grade(p))
          )
        : null
    ),
    foot = (yes, tone, off, act) => {
      const y = button(tone + ' big', yes, act);
      y.disabled ||= !!off;
      return box('acts', y, button('', ask.kind === 'cut' ? 'KEEP' : 'CLOSE', close));
    };
  if (ask.kind === 'deal') {
    const most = longest(p),
      yrs = ask.years || TERM(p),
      rising = !!ask.rising && yrs > 1,
      no = refusal(f, p, yrs, rising),
      choose = (list, on, set) =>
        box('pick', ...list.map(([v, t]) => button(v === on ? 'on' : '', t, () => pop({ ...ask, ...set(v) }))));
    b.append(
      choose(
        Array.from({ length: most }, (_, i) => [i + 1, i + 1 + ' YR']),
        yrs,
        years => ({ years })
      ),
      choose(
        [
          [false, 'FLAT'],
          [true, 'RISING +10%']
        ],
        rising,
        r => ({ rising: r })
      ),
      payYears(f, deal(worth(p), yrs, rising).pay),
      foot(no || 'SIGN', 'gold', no, () => signHim(f, p, yrs, rising))
    );
  } else if (ask.kind === 'draft') {
    const pay = ROUNDS[onClock(f).round],
      g = groupOf(p.pos),
      left = room(f, f.team) + (f.depth[f.team][g].length < GROUPS[g].places ? LOWEST : 0) - pay;
    b.append(
      box('rates6', ...ratingsOf(p.pos).map(k => box('', el('small', '', k.toUpperCase()), rated(p[k])))),
      payYears(f, deal(pay, 3, false).pay),
      left < 0 ? el('p', 'tier2', 'PUTS YOU ' + money(-left) + ' OVER THE CAP') : null,
      foot('DRAFT', 'gold', false, () => {
        view.ask = null;
        draftHim(f, p.id);
        settled();
      })
    );
  } else if (ask.kind === 'cut') {
    const owes = cutBill(p);
    b.append(
      box(
        'list',
        cells('h', '1fr 1fr', ['SAVES', 'YOU OWE']),
        cells('', '1fr 1fr', [money(p.deal.pay[0]), owes ? money(owes) : 'NOTHING'])
      ),
      foot('CUT', 'danger', false, () => {
        view.ask = null;
        cut(f, p.id);
        settled();
      })
    );
  } else if (ask.kind === 'hire') {
    const c = COACHES[ask.coach];
    b.append(
      el('h2', '', 'HIRE ' + c.name + '?'),
      el('small', '', c.style),
      el('p', '', COACHES[coachOfClub(f, f.team)].name + ' LEAVES. NO MORE CHANGES THIS YEAR.'),
      foot('HIRE', 'gold', false, () => {
        view.ask = null;
        hire(f, f.team, ask.coach);
        f.hired = f.year;
        back();
        changed();
      })
    );
  } else if (ask.kind === 'erase') {
    b.append(
      el('h2', '', 'ERASE THIS FRANCHISE?'),
      el('p', '', 'ITS PLAYERS, GAMES AND STATS ARE LOST.'),
      foot('ERASE', 'danger', false, () => {
        pop(null);
        chooseTeams('franchise');
      })
    );
  } else {
    const mine = held(f, f.team);
    b.append(
      el('h2', '', some(mine.length, 'PLAYER') + ' NOT RE-SIGNED'),
      box(
        'list',
        ...mine.map(m => cells('', '1fr 10cqh 10cqh', [el('span', 'who', short(m)), m.pos, rated(overall(m))]))
      ),
      foot('LET THEM GO', 'danger', false, () => {
        view.ask = null;
        toMarket(f);
      })
    );
  }
  host.onclick = e => e.target === host && close();
  host.appendChild(b);
}

/* ---------- the draft and free agency: one layout ---------- */

/* Your team by position: its players, the average of the starters (an empty spot counts as its stand-in, 50), and whether
   that is among the three worst of the eight teams or a starter is missing. */
function needs(f) {
  const mean = (team, g) => {
    const v = at(f, team, g).slice(0, GROUPS[g].start).map(overall);
    while (v.length < GROUPS[g].start) v.push(50);
    return v.reduce((a, b) => a + b) / v.length;
  };
  return NAMES.map(g => {
    const avg = mean(f.team, g),
      men = at(f, f.team, g).slice(0, GROUPS[g].places),
      better = Object.keys(TEAMS).filter(t => t !== f.team && mean(t, g) > avg).length;
    return { g, avg: Math.round(avg), men, need: better >= 5 || men.length < GROUPS[g].start };
  });
}
/* The same as a list; tap a position to see only that one. */
function teamBeside(f, pos, set) {
  const side = box('card beside'),
    all = button('nrow top' + (pos === 'ALL' ? ' on' : ''), '', () => set('ALL'));
  all.append(el('span', '', 'ALL'), el('span', '', 'YOUR TEAM'), el('span', '', 'AVG'), '');
  side.appendChild(all);
  for (const { g, avg, men, need } of needs(f)) {
    const r = button('nrow' + (need ? ' need' : '') + (g === pos ? ' on' : ''), '', () => set(g === pos ? 'ALL' : g)),
      holes = Array.from({ length: GROUPS[g].places - men.length }, () => el('b', 'hole', '_'));
    r.append(
      el('span', '', g),
      box('men', ...men.map(p => rated(overall(p))), ...holes),
      rated(avg),
      el('small', '', need ? 'NEED' : '')
    );
    side.appendChild(r);
  }
  return side;
}
/* Where he would stand on your depth chart. */
function spot(f, p) {
  const g = groupOf(p.pos),
    i = at(f, f.team, g).filter(x => overall(x) >= overall(p)).length;
  return i < GROUPS[g].start
    ? el('b', 'tier4', 'STARTS')
    : i < GROUPS[g].places
      ? el('b', '', 'BACKUP')
      : el('b', 'dim', 'NO SPOT');
}
/* What the others did since your last turn, in one line to swipe. */
function news(f, drafting) {
  const ovr = n => overall(f.players[n.id]),
    all = drafting ? [...f.draft.news].reverse() : [...f.market.news].sort((a, b) => ovr(b) - ovr(a)).slice(0, 12),
    strip = box('strip');
  for (const n of all) {
    const p = f.players[n.id];
    strip.appendChild(
      kit(
        el(
          'span',
          'nchip' + (n.team === f.team ? ' mine' : ''),
          (drafting ? n.number + ' ' + name(n.team) : name(n.team) + ' ' + n.what) +
            ' ' +
            p.name +
            ' ' +
            p.pos +
            ' ' +
            ovr(n)
        ),
        n.team
      )
    );
  }
  return all.length ? box('news', strip, drafting ? button('', 'ALL PICKS', () => go('picks')) : null) : null;
}
function pickPage(host, f, drafting) {
  const now = drafting && onClock(f),
    live = drafting ? f.phase === 'draft' && !!now : f.phase === 'market',
    pos = view.pos || 'ALL',
    found = (drafting ? held(f, 'draft') : pool(f)).filter(p => pos === 'ALL' || groupOf(p.pos) === pos),
    set = g => {
      view.pos = g;
      changed();
    },
    turn = done => () => {
      takeTurn(f, { done });
      changed();
    };
  top(host, f, drafting ? 'DRAFT' : isLate(f) ? 'LAST SIGNINGS' : 'FREE AGENTS', {
    cap: true,
    sub: now
      ? 'ROUND ' + (now.round + 1) + ', PICK ' + now.number
      : live
        ? signed(f, f.team).length + ' OF ' + FULL + ' SIGNED'
        : 'OVER',
    also:
      !drafting && live
        ? box('pass', button('', 'SKIP TURN', turn(false)), button('', 'STOP SIGNING', turn(true)))
        : null
  });
  const line = drafting || f.market ? news(f, drafting) : null;
  if (line) host.appendChild(line);
  const cols = 'minmax(0,1fr) 9cqh 7cqh ' + (drafting ? '16cqh 18cqh' : '13cqh 15cqh 12cqh 20cqh'),
    list = box(
      'list plist',
      cells('h', cols, ['PLAYER', 'OVR', 'POT', ...(drafting ? ['FOR YOU', ''] : ['ASKS', 'FOR YOU', '', ''])])
    );
  for (const p of found) {
    const small = t => el('small', '', t);
    list.appendChild(
      cells('', cols, [
        box('who', person(p), small(p.pos + ', ' + p.age)),
        rated(overall(p)),
        grade(p),
        ...(drafting ? [] : [box('', money(worth(p)), small(TERM(p) + ' YR'))]),
        spot(f, p),
        ...(!live
          ? drafting
            ? ['']
            : ['', '']
          : drafting
            ? [button('go', 'DRAFT', () => pop({ kind: 'draft', id: p.id }))]
            : [quick(f, p), button('', 'CONTRACT', () => pop({ kind: 'deal', id: p.id }))])
      ])
    );
  }
  if (!found.length) list.appendChild(el('p', 'small', 'NOBODY LEFT.'));
  host.appendChild(box('split', list, teamBeside(f, pos, set)));
}
export function marketPage(host, f) {
  pickPage(host, f, false);
}
export function draftPage(host, f) {
  pickPage(host, f, true);
}
export function picksPage(host, f) {
  const cols = '10cqh 1fr 1.4fr 10cqh 10cqh 10cqh',
    list = box('list', cells('h', cols, ['PICK', 'TEAM', 'PLAYER', 'POS', 'OVR', 'POT']));
  top(host, f, 'ALL PICKS');
  for (const n of [...(f.draft.log || [])].reverse()) {
    const p = f.players[n.id];
    list.appendChild(
      cells(n.team === f.team ? 'mine' : '', cols, [
        n.number,
        name(n.team),
        person(p),
        p.pos,
        rated(overall(p)),
        grade(p)
      ])
    );
  }
  host.append(list);
}

/* ---------- player changes ---------- */

export function changesPage(host, f) {
  const { retired, changes } = f.news,
    cols = 'minmax(0,1fr) 8cqh 8cqh 8cqh 12cqh',
    wide = 'minmax(0,1fr) 8cqh 8cqh 8cqh 17cqh',
    ours = Object.keys(changes)
      .map(id => f.players[id])
      .filter(p => p && (p.team === f.team || p.held === f.team))
      .sort((a, b) => changes[b.id] - changes[a.id]);
  f.news.seen = true;
  top(host, f, 'PLAYER CHANGES');
  host.append(
    box(
      'two halves',
      box(
        'card',
        el('h3', '', 'CHANGES'),
        box(
          'list',
          cells('h', cols, ['PLAYER', 'POS', 'AGE', 'OVR', '+/-']),
          ...ours.map(p =>
            cells('', cols, [
              person(p),
              p.pos,
              p.age,
              rated(overall(p)),
              el('b', changes[p.id] > 0 ? 'tier4' : 'tier1', (changes[p.id] > 0 ? '+' : '') + changes[p.id])
            ])
          )
        )
      ),
      box(
        'card',
        el('h3', '', 'RETIRED'),
        box(
          'list',
          cells('h', wide, ['PLAYER', 'POS', 'AGE', 'OVR', 'TEAM']),
          ...[...retired]
            .sort((a, b) => (b.team === f.team) - (a.team === f.team))
            .map(p =>
              cells(p.team === f.team ? 'mine' : '', wide, [
                el('span', 'who', p.name),
                p.pos,
                p.age,
                rated(p.ovr),
                name(p.team)
              ])
            )
        )
      )
    )
  );
}
