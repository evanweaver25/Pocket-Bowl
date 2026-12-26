/* The one pop-up that settles every contract, pick, cut and hire, and the button that signs a man at once. */
import { COACHES } from './coaches.js';
import { $, el } from './constants.js';
import {
  ROUNDS,
  coachOfClub,
  cut,
  cutBill,
  deal,
  at,
  draftHim,
  fillers,
  fill,
  hasSpot,
  maySquad,
  promote,
  squad,
  squadRoom,
  sendDown,
  SQUAD,
  held,
  hire,
  longest,
  onClock,
  refusal,
  room,
  sign,
  takeTurn,
  worth
} from './franchise.js';
import { toMarket } from './office-ui.js';
import { overall } from './overall.js';
import { box, cells, money, payYears, rated, short, some } from './parts-ui.js';
import { LINEMEN, grade, groupOf } from './people.js';
import { ratingsOf } from './roster-ui.js';
import { back, button, changed, refresh, view } from './season-ui.js';
import { chooseTeams } from './teams-ui.js';

const cash = v => (v < 0 ? '-' : '') + money(Math.abs(v));
export function pop(ask) {
  view.ask = ask;
  refresh();
}
export const TERM = p => Math.min(3, longest(p)); // the years he asks for
/* It is done: from his own page, back to the list he came from. */
function settled() {
  if (view.page === 'player') back();
  changed();
}
function signHim(f, p, years, rising, how) {
  view.ask = null;
  if (p.held || f.phase === 'ready') sign(f, f.team, p.id, years, rising, how);
  else takeTurn(f, { id: p.id, years, rising, how });
  settled();
}
/* PROMOTE: at once into an empty spot, or ask who makes way. */
export const up = (f, p) =>
  button('go', 'PROMOTE', () => {
    if (!hasSpot(f, f.team, p)) return pop({ kind: 'move', act: 'up', id: p.id });
    promote(f, p.id);
    changed();
  });
export const down = (f, p) => {
  const b = button('', 'P SQUAD', () => {
    sendDown(f, p.id);
    changed();
  });
  b.disabled ||= !maySquad(p) || !squadRoom(f, f.team);
  return b;
};
/* Where a man may go when his position is full: in place of one there, onto the practice squad, or in place of one on it. */
function movePop(f, p, ask, b, close) {
  const team = f.team,
    g = groupOf(p.pos),
    act = ask.act,
    men = at(f, team, g),
    low = men.reduce((a, x) => (overall(x) <= overall(a) ? x : a)),
    young = act !== 'up' && maySquad(p),
    open = young && squadRoom(f, team),
    pick = ask.pick || (open && overall(p) <= overall(low) ? 'squad' : low.id),
    out = pick === 'squad' ? null : f.players[pick],
    fromSquad = !!out && squad(f, team).includes(out),
    pay =
      act === 'sign' ? deal(worth(p), ask.years, ask.rising).pay[0] : act === 'draft' ? ROUNDS[onClock(f).round] : 0,
    now = room(f, team),
    left = to => now - pay + (out && to === 'cut' ? out.deal.pay[0] - cutBill(out) : 0),
    choose = id => () => pop({ ...ask, pick: id }),
    chip = (id, label, ...more) => {
      const c = button(id === pick ? 'on' : '', '', choose(id));
      c.append(el('small', '', label), ...more);
      return c;
    },
    card = (tone, head, x, cost) =>
      box(
        'mcard ' + tone,
        el('small', '', head),
        el('b', '', short(x)),
        box('line', rated(overall(x)), el('span', '', 'AGE ' + x.age), el('span', '', 'POT ' + grade(x))),
        el('small', '', cost)
      ),
    verb = { sign: 'SIGN', draft: 'DRAFT', up: 'PROMOTE' }[act],
    go = how => () => {
      view.ask = null;
      if (act === 'sign') return signHim(f, p, ask.years, ask.rising, how);
      if (act === 'draft') draftHim(f, p.id, how);
      else promote(f, p.id, how);
      settled();
    },
    done = (cls, text, how, to) => {
      const y = button(cls + ' big', text, go(how));
      y.disabled ||= act === 'sign' && left(to) < 0;
      return y;
    };
  b.classList.add('move');
  b.replaceChildren(
    el('h2', '', verb + ' ' + short(p) + (act === 'up' ? '' : '?')),
    box(
      'mrow',
      card('in', verb, p, pay ? 'PAY ' + money(pay) : 'PAY ' + money(p.deal.pay[0])),
      out
        ? card(
            'off',
            'CUT',
            out,
            'PAY ' + money(out.deal.pay[0]) + (cutBill(out) ? ', IF CUT YOU OWE ' + money(cutBill(out)) : '')
          )
        : box(
            'mcard',
            el('small', '', 'GOES TO THE'),
            el('b', '', 'PRACTICE SQUAD'),
            box('line', el('span', '', squad(f, team).length + ' OF ' + SQUAD + ' TAKEN')),
            el('small', '', 'PLAYS ONCE PROMOTED')
          )
    ),
    box(
      'mpick',
      ...men.map((x, i) => chip(x.id, g === 'OL' ? LINEMEN[i] : g + (men.length > 1 ? i + 1 : ''), rated(overall(x)))),
      ...(!young
        ? []
        : open
          ? [chip('squad', 'PRACTICE', el('b', '', 'SQUAD'))]
          : squad(f, team).map(x => chip(x.id, 'P SQUAD', rated(overall(x)))))
    ),
    act === 'up'
      ? ''
      : box(
          'mcap',
          el('span', '', 'CAP SPACE REMAINING'),
          el('b', left('cut') < 0 ? 'tier1' : 'tier4', cash(left('cut')))
        )
  );
  const acts = box('macts');
  if (!out) acts.append(done('gold', verb + ' TO P SQUAD', { squad: true }));
  else {
    acts.append(done('gold', verb + ' + CUT ' + out.name, { out: out.id, to: 'cut', squad: fromSquad }, 'cut'));
    if (!fromSquad && maySquad(out) && (act === 'up' || squadRoom(f, team)))
      acts.append(
        done('', act === 'up' ? 'TRADE PLACES' : out.name + ' TO P SQUAD', { out: out.id, to: 'squad' }, 'squad')
      );
  }
  acts.append(button('', 'CLOSE', close));
  b.append(acts);
}
/* The cheapest free agents for the empty spots, to look at first. */
function fillPop(f, b, close) {
  const list = fillers(f, f.team),
    total = list.reduce((n, x) => n + worth(x.p), 0),
    left = room(f, f.team) - total,
    cols = '10cqh 1fr 9cqh 9cqh 14cqh',
    y = button('gold big', 'SIGN ' + (list.length > 1 ? 'ALL ' + list.length : 'HIM'), () => {
      view.ask = null;
      if (f.phase === 'market') takeTurn(f, { filled: true });
      else fill(f, f.team);
      settled();
    });
  y.disabled ||= left < 0;
  b.append(
    el('h2', '', 'FILL ' + some(list.length, 'SPOT')),
    box(
      'list',
      cells('h', cols, ['SPOT', 'CHEAPEST', 'OVR', 'AGE', 'PAY']),
      ...list.map(({ p, g, n }) =>
        cells('', cols, [
          g === 'OL' ? 'OL' : g + n,
          el('span', 'who', short(p)),
          rated(overall(p)),
          p.age,
          money(worth(p))
        ])
      )
    ),
    box('mcap', el('span', '', 'CAP SPACE REMAINING'), el('b', left < 0 ? 'tier1' : 'tier4', cash(left))),
    box('acts', y, button('', 'CLOSE', close))
  );
}
/* Sign him at once for what he asks. */
export function quick(f, p, means) {
  if (!hasSpot(f, f.team, p))
    return button('swap', 'SWAP', () => pop({ kind: 'move', act: 'sign', id: p.id, years: TERM(p), rising: false }));
  const b = button('go', 'SIGN', () => signHim(f, p, TERM(p), false));
  b.disabled ||= !!refusal(f, p, TERM(p), false, means);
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
            (p.team || (p.held && p.held !== 'draft') ? p.pos : groupOf(p.pos)) +
              ' ' +
              overall(p) +
              ', AGE ' +
              p.age +
              (ask.kind === 'cut' ? '' : ', POTENTIAL ' + grade(p))
          )
        : null
    ),
    foot = (yes, tone, off, act) => {
      const y = button(tone + ' big', yes, act);
      y.disabled ||= !!off;
      return box('acts', y, button('', ask.kind === 'cut' ? 'KEEP' : 'CLOSE', close));
    };
  if (ask.kind === 'move') movePop(f, p, ask, b, close);
  else if (ask.kind === 'fill') fillPop(f, b, close);
  else if (ask.kind === 'deal') {
    const most = longest(p),
      yrs = ask.years || TERM(p),
      rising = !!ask.rising && yrs > 1,
      full = !hasSpot(f, f.team, p),
      no = !full && refusal(f, p, yrs, rising),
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
      foot(no || (full ? 'NEXT: WHO TO CUT' : 'SIGN'), 'gold', no, () =>
        full ? pop({ kind: 'move', act: 'sign', id: p.id, years: yrs, rising }) : signHim(f, p, yrs, rising)
      )
    );
  } else if (ask.kind === 'draft') {
    const pay = ROUNDS[onClock(f).round],
      left = room(f, f.team) - pay;
    b.append(
      box('rates6', ...ratingsOf(p.pos).map(k => box('', el('small', '', k.toUpperCase()), rated(p[k])))),
      payYears(f, deal(pay, 3, false).pay),
      ...(left < 0 ? [el('p', 'tier2', 'PUTS YOU ' + money(-left) + ' OVER THE CAP')] : []),
      foot(hasSpot(f, f.team, p) ? 'DRAFT' : 'NEXT: WHERE HE GOES', 'gold', false, () => {
        if (!hasSpot(f, f.team, p)) return pop({ kind: 'move', act: 'draft', id: p.id });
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
