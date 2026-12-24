/* The one pop-up that settles every contract, pick, cut and hire, and the button that signs a man at once. */
import { COACHES } from './coaches.js';
import { $, el } from './constants.js';
import {
  ROUNDS,
  coachOfClub,
  cut,
  cutBill,
  deal,
  draftHim,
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
import { grade, groupOf } from './people.js';
import { ratingsOf } from './roster-ui.js';
import { back, button, changed, refresh, view } from './season-ui.js';
import { chooseTeams } from './teams-ui.js';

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
function signHim(f, p, years, rising) {
  view.ask = null;
  if (p.held) sign(f, f.team, p.id, years, rising);
  else takeTurn(f, { id: p.id, years, rising });
  settled();
}
/* Sign him at once for what he asks. */
export function quick(f, p, means) {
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
      left = room(f, f.team) - pay;
    b.append(
      box('rates6', ...ratingsOf(p.pos).map(k => box('', el('small', '', k.toUpperCase()), rated(p[k])))),
      payYears(f, deal(pay, 3, false).pay),
      ...(left < 0 ? [el('p', 'tier2', 'PUTS YOU ' + money(-left) + ' OVER THE CAP')] : []),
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
