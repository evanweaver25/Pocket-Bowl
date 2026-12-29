/* The top of every franchise page, and the offseason: its steps and its home. What it draws is decided in franchise.js. */
import { COACHES } from './coaches.js';
import { el } from './constants.js';
import { pop } from './deal-ui.js';
import { saveFranchise } from './franchise-store.js';
import {
  CAP,
  FULL,
  SQUAD,
  regulars,
  squad,
  coachOfClub,
  gaps,
  held,
  illegal,
  myPicks,
  needs,
  onClock,
  openMarket,
  payroll,
  pool,
  room,
  startSeason
} from './franchise.js';
import { box, kit, money, some } from './parts-ui.js';
import { back, button, jump, name, path } from './season-ui.js';
import { standings } from './season.js';

/* ---------- the top of every page ---------- */

function capBar(f, label = ' CAP SPACE') {
  const left = room(f, f.team),
    used = el('i');
  used.style.width = Math.min(100, (100 * payroll(f, f.team)) / CAP) + '%';
  return box(
    'capb' + (left < 0 ? ' over' : ''),
    el('b', '', left < 0 ? money(-left) + ' OVER' : money(left) + label),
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

export const isLate = f => !!f.market?.late || (f.phase === 'draft' && !onClock(f));
export function toMarket(f) {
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
      fact: some(f.news.retired.filter(p => p.team === f.team).length, 'PLAYER') + ' RETIRED',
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
      fact: [over || money(room(f, f.team)) + ' CAP SPACE REMAINING', up ? some(up, 'DEAL') + ' UP' : '']
        .filter(Boolean)
        .join(', '),
      bad: !!over,
      done: !early,
      go: toPay,
      next: () =>
        f.phase === 'ready'
          ? !wrong && gaps(f, f.team)
            ? { text: 'FILL ' + some(gaps(f, f.team), 'SPOT'), open: () => pop({ kind: 'fill' }) }
            : { text: 'START SEASON', off: !!wrong, open: () => begin(f) }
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
      title: 'LATE SIGNINGS',
      tag: 'LATE SIGNINGS',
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
      fact: gaps(f, f.team) ? some(gaps(f, f.team), 'SPOT') + ' TO FILL' : 'EVERY SPOT FILLED',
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
          now.page !== 'start'
            ? null
            : gaps(f, f.team)
              ? button('gold2', 'FILL', () => pop({ kind: 'fill' }))
              : button('gold2', 'START', () => begin(f))
        )
      ),
      box(
        'card facts',
        el('h3', '', 'YOUR TEAM'),
        capBar(f, ' CAP SPACE REMAINING'),
        line(
          'SPOTS',
          el('b', regulars(f, f.team).length !== FULL ? 'tier2' : 'tier4', regulars(f, f.team).length + ' OF ' + FULL)
        ),
        line('PRACTICE SQUAD', el('b', '', squad(f, f.team).length + ' OF ' + SQUAD)),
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
  ['more', 'MORE']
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
