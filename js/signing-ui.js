/* Free agents and the draft in one layout, with your team beside the list; every pick so far; and what the winter changed. */
import { $, el } from './constants.js';
import { TERM, pop, quick } from './deal-ui.js';
import { saveFranchise } from './franchise-store.js';
import {
  FULL,
  GROUPS,
  SQUAD,
  at,
  gaps,
  held,
  maySquad,
  means,
  needs,
  onClock,
  pool,
  regulars,
  squad,
  squadRoom,
  takeTurn,
  worth
} from './franchise.js';
import { isLate, top } from './office-ui.js';
import { overall } from './overall.js';
import { LONG, box, kit, money, nameOf, rated, slot, tableRow } from './parts-ui.js';
import { boxed, playerTable } from './player-table.js';
import { grade, groupOf } from './people.js';
import { button, changed, go, name, refresh, view } from './season-ui.js';

/* Your team by position; tap a position to see only that one. */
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
  const kids = squad(f, f.team),
    r = button('nrow ps', '', () => go('pay', { tab: view.page === 'draft' ? '' : 'pay', def: 'squad' }));
  r.append(
    el('span', '', 'P SQUAD'),
    box(
      'men',
      ...kids.map(p => rated(overall(p))),
      ...Array.from({ length: SQUAD - kids.length }, () => el('b', 'hole ok', '_'))
    ),
    el('span'),
    el('small', '', kids.length + ' OF ' + SQUAD)
  );
  side.appendChild(r);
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
      : maySquad(p) && squadRoom(f, f.team)
        ? el('b', 'sq', 'P SQUAD')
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
          'nchip' + (p.team === f.team ? ' ours' : ''),
          (drafting ? n.number + ' ' + name(n.team) : name(n.team) + ' ' + n.what) +
            ' ' +
            p.name +
            ' ' +
            groupOf(p.pos) +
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
    live = drafting
      ? f.phase === 'draft' && !!now
      : f.phase === 'market' || (f.phase === 'ready' && gaps(f, f.team) > 0),
    pos = view.pos || 'ALL',
    found = (drafting ? held(f, 'draft') : pool(f)).filter(p => pos === 'ALL' || groupOf(p.pos) === pos),
    set = g => {
      view.pos = g;
      $('title').scrollTop = 0; // the new list from its top
      refresh();
    },
    turn = done => () => {
      takeTurn(f, { done });
      changed();
    };
  top(host, f, drafting ? 'DRAFT' : isLate(f) ? 'LATE SIGNINGS' : 'FREE AGENTS', {
    cap: true,
    sub: now
      ? 'ROUND ' + (now.round + 1) + ', PICK ' + now.number
      : live
        ? regulars(f, f.team).length + ' OF ' + FULL + ' SPOTS'
        : 'OVER',
    also:
      !drafting && live
        ? box(
            'pass',
            gaps(f, f.team) ? button('fillb', 'FILL ' + gaps(f, f.team), () => pop({ kind: 'fill' })) : null,
            ...(f.phase === 'market' ? [button('', 'SKIP', turn(false)), button('', 'STOP', turn(true))] : [])
          )
        : null
  });
  const line = drafting || f.market ? news(f, drafting) : null;
  if (line) host.appendChild(line);
  const mine = means(f),
    list = box('list tt plist' + (drafting ? ' rookies' : '')),
    heads = ['OVR', 'AGE', 'POT', ...(drafting ? ['FOR YOU', ''] : ['ASKS', 'FOR YOU', '', ''])];
  list.appendChild(tableRow('h', slot('POS'), el('span', 'nm', LONG[pos] || 'ALL PLAYERS'), heads));
  for (const p of found)
    list.appendChild(
      tableRow('', slot(groupOf(p.pos), 'first'), nameOf(p), [
        rated(overall(p)),
        p.age,
        grade(p),
        ...(drafting ? [] : [box('', money(worth(p)), el('small', '', TERM(p) + ' YR'))]),
        spot(f, p),
        ...(!live
          ? drafting
            ? ['']
            : ['', '']
          : drafting
            ? [button('go', 'DRAFT', () => pop({ kind: 'draft', id: p.id }))]
            : [quick(f, p, mine), button('', 'CONTRACT', () => pop({ kind: 'deal', id: p.id }))])
      ])
    );
  if (!found.length) list.appendChild(el('p', 'small', 'NOBODY LEFT.'));
  host.appendChild(box('split', list, teamBeside(f, pos, set)));
}
export function marketPage(host, f) {
  pickPage(host, f, false);
}
export function draftPage(host, f) {
  pickPage(host, f, true);
}
const his = p => () => go('player', { id: p.id });
export function picksPage(host, f) {
  top(host, f, 'ALL PICKS');
  const cols = [
      ['OVR', 11],
      ['POT', 11],
      ['PICK', 14],
      ['TEAM', 26]
    ],
    list = playerTable(
      'PLAYER',
      cols,
      [...(f.draft.log || [])].reverse().map(n => {
        const p = f.players[n.id];
        return {
          p,
          pos: groupOf(p.pos),
          ours: p.team === f.team,
          tap: his(p),
          vals: [boxed(p), grade(p), n.number, name(n.team)]
        };
      })
    );
  host.append(list);
}

/* ---------- player changes ---------- */

export function changesPage(host, f) {
  const { retired, changes } = f.news,
    ours = Object.keys(changes)
      .map(id => f.players[id])
      .filter(p => p && (p.team === f.team || p.held === f.team))
      .sort((a, b) => changes[b.id] - changes[a.id]);
  if (!f.news.seen) {
    f.news.seen = true;
    saveFranchise(f);
  }
  top(host, f, 'PLAYER CHANGES');
  const moved = p => el('b', changes[p.id] > 0 ? 'tier4' : 'tier1', (changes[p.id] > 0 ? '+' : '') + changes[p.id]);
  host.append(
    box(
      'two',
      playerTable(
        'CHANGES',
        [
          ['OVR', 11],
          ['AGE', 9],
          ['+/-', 11]
        ],
        ours.map(p => ({ p, tap: his(p), vals: [boxed(p), p.age, moved(p)] }))
      ),
      playerTable(
        'RETIRED',
        [
          ['OVR', 11],
          ['AGE', 9],
          ['TEAM', 20]
        ],
        [...retired]
          .sort((a, b) => (b.team === f.team) - (a.team === f.team))
          .map(p => ({
            pos: p.pos,
            name: p.name,
            sub: p.honored && 'HALL OF FAME',
            mine: p.team === f.team,
            vals: [boxed(p.ovr), p.age, name(p.team)]
          }))
      )
    )
  );
}
