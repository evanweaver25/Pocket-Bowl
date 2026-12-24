/* The franchise's coach: who has the job, who is out of work, and one of them beside yours. */
import { COACHES, describe } from './coaches.js';
import { fit } from './coachfit.js';
import { el } from './constants.js';
import { clubs, coachOfClub, freeCoaches, mayHire } from './franchise.js';
import { saveFranchise } from './franchise-store.js';
import { pop } from './deal-ui.js';
import { top } from './office-ui.js';
import { cells, rated } from './parts-ui.js';
import { button, go, view } from './season-ui.js';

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
  if (f.looked !== f.year) {
    f.looked = f.year;
    saveFranchise(f);
  }
  top(host, f, 'COACH');
  list.append(entry(mine), ...freeCoaches(f).map(entry));
  host.append(list);
}

export function coachPage(host, f) {
  const { id } = view,
    mine = coachOfClub(f, f.team),
    his = describe(COACHES[id]),
    ours = describe(COACHES[mine]),
    habits = el('div', 'panel'),
    suits = el('div', 'panel'),
    cols = '32cqh 1fr 1fr',
    list = el('div', 'list'),
    reasons = el('div', 'list');
  top(host, f, COACHES[id].style, {
    sub: COACHES[id].name,
    also: mayHire(f) && id !== mine ? button('go', 'HIRE', () => pop({ kind: 'hire', coach: id })) : null
  });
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
  host.append(el('p', 'about', COACHES[id].about), suits, habits);
}
