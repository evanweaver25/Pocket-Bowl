/* The franchise's coach: who has the job, who is out of work, and one of them beside yours, with the button to hire him. */
import { COACHES, describe } from './coaches.js';
import { fit } from './coachfit.js';
import { el } from './constants.js';
import { clubs, coachOfClub, freeCoaches, hire, mayHire } from './franchise.js';
import { cells, rated } from './office-ui.js';
import { back, button, changed, go } from './season-ui.js';

export function coachesPage(host, f) {
  const cols = '44cqh 1fr 20cqh',
    list = el('div', 'list'),
    mine = coachOfClub(f, f.team),
    entry = id => {
      const c = COACHES[id],
        who = el('div', 'coach');
      who.append(el('b', '', c.style), el('small', '', c.name));
      return cells(id === mine ? 'first' : '', cols, [
        who,
        el('p', 'who', c.about),
        id === mine ? 'YOURS' : button('go', 'LOOK', () => go('coach', { id }))
      ]);
    };
  f.looked = f.year;
  list.append(entry(mine), ...freeCoaches(f).map(entry));
  host.append(
    el('h2', '', 'COACH'),
    el(
      'p',
      'small',
      mayHire(f)
        ? 'YOU MAY CHANGE COACHES ONCE EACH OFFSEASON. A COACH SETS HOW YOUR TEAM PLAYS, NOT HOW GOOD ANYONE IS.'
        : f.phase === 'season'
          ? 'COACHES CHANGE IN THE OFFSEASON.'
          : 'YOU HAVE CHANGED COACHES THIS YEAR.'
    ),
    list
  );
}

export function coachPage(host, f, { id }) {
  const mine = coachOfClub(f, f.team),
    his = describe(COACHES[id]),
    ours = describe(COACHES[mine]),
    head = el('div', 'bar'),
    who = el('h2', '', COACHES[id].style),
    habits = el('div', 'panel'),
    suits = el('div', 'panel'),
    cols = '32cqh 1fr 1fr',
    list = el('div', 'list'),
    reasons = el('div', 'list');
  who.appendChild(el('small', '', COACHES[id].name));
  head.appendChild(who);
  if (mayHire(f) && id !== mine) head.appendChild(button('go', 'HIRE', () => go('hire', { id })));
  list.appendChild(cells('h', cols, ['', 'THIS COACH', 'YOUR COACH']));
  his.forEach(([label, value], i) =>
    list.appendChild(cells(value === ours[i][1] ? 'lines' : 'lines first', cols, [label, value, ours[i][1]]))
  );
  habits.append(el('h3', '', 'PLAY CALLING'), list);
  const rows = fit(COACHES[id], clubs(f)[f.team]);
  for (const [habit, men, v] of rows)
    reasons.appendChild(cells('', '1fr 1fr 12cqh', [el('span', 'who', habit), 'YOUR ' + men, rated(v)]));
  suits.append(el('h3', '', 'LEANS ON'), reasons);
  if (rows.length < 3) suits.appendChild(el('p', 'small', 'FEW HABITS TO FIT. FOLLOWS THE PLAYERS INSTEAD.'));
  host.append(head, el('p', 'small', COACHES[id].about), suits, habits);
}

export function hirePage(host, f, { id }) {
  const old = COACHES[coachOfClub(f, f.team)];
  host.append(
    el('h2', '', 'HIRE ' + COACHES[id].name + '?'),
    el('div', 'champ', COACHES[id].style + ': ' + COACHES[id].about),
    el('p', 'small', old.name + ' LEAVES. YOU CANNOT CHANGE AGAIN UNTIL NEXT OFFSEASON.'),
    button('go big', 'HIRE THIS COACH', () => {
      hire(f, f.team, id);
      f.hired = f.year;
      back();
      back();
      changed();
    }),
    button('', 'NOT YET', back)
  );
}
