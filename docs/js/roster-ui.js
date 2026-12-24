/* The roster screen: one team's players and ratings, offense or defense, grouped by position, and its coach's tendencies. */
import { archetype } from './archetypes.js';
import { badge } from './badges.js';
import { COACHES, describe } from './coaches.js';
import { $, btn, el, screenEl } from './constants.js';
import { overall, tier } from './overall.js';
import { CLUBS, ROSTER, TEAMS, everyone } from './roster.js';
import { IDS } from './teams-ui.js';
import { TRAITS } from './traits.js';

/* The ratings that do something for each group of positions, in the order shown. */
const SKILL = ['spd', 'cth', 'blk', 'juk', 'awr', 'sta', 'str'],
  DEFENDER = ['spd', 'tkl', 'cov', 'bsk', 'prs', 'awr', 'sta', 'str'];
const OFFENSE = [
    ['QUARTERBACK', ['QB'], ['str', 'acc', 'spd', 'awr', 'juk', 'blk', 'sta']],
    ['RUNNING BACKS', ['RB'], SKILL],
    ['WIDE RECEIVERS', ['WR'], SKILL],
    ['TIGHT ENDS', ['TE'], SKILL],
    ['OFFENSIVE LINE', ['LT', 'LG', 'C', 'RG', 'RT'], ['blk', 'str', 'spd']],
    ['KICKER', ['K'], ['str', 'acc']]
  ],
  DEFENSE = [
    ['DEFENSIVE LINE', ['DL'], DEFENDER],
    ['LINEBACKERS', ['LB'], DEFENDER],
    ['CORNERBACKS', ['CB'], DEFENDER],
    ['SAFETIES', ['S'], DEFENDER]
  ];
export const ratingsOf = pos => [...OFFENSE, ...DEFENSE].find(g => g[1].includes(pos))[2];
/* The colors the ratings are shown in (style.css). */
const KEY = ['UNDER 50', '50-65', '66-79', '80-89', '90+'];

let clubs = TEAMS, // the league being looked at
  team = 'dragons',
  defense = false;

const rating = (v, cls = '') => el('span', cls + tier(v), v);

/* A player's line; `tap` is told of a tap on him, where there is more to see of him. With `deals` the traits about contracts show too. */
function row(p, cols, tap, deals) {
  const r = el('div', 'rrow'),
    name = el('span', 'nm', p.first + ' ' + p.name),
    type = archetype(p);
  r.dataset.name = p.name;
  if (p.trait && (deals || TRAITS[p.trait].play)) name.append(badge(p.trait));
  name.appendChild(el('small', '', p.pos + (type ? ' · ' + type.name : '')));
  if (tap && !p.standIn) {
    r.classList.add('more');
    r.tabIndex = 0;
    r.setAttribute('role', 'button');
    r.addEventListener('click', () => tap(p));
    r.addEventListener('keydown', e => e.code === 'Enter' && tap(p));
  }
  r.append(el('span', 'no', p.no), name, rating(overall(p), 'ovr '), ...cols.map(k => rating(p[k])));
  return r;
}

function group([title, positions, cols], players, tap, deals) {
  const box = el('section'),
    head = el('div', 'rrow h');
  box.style.setProperty('--n', cols.length);
  head.append(...['NO', title, 'OVR', ...cols.map(k => k.toUpperCase())].map(t => el('span', '', t)));
  box.append(head, ...players.filter(p => positions.includes(p.pos)).map(p => row(p, cols, tap, deals)));
  return box;
}

/* One club's ratings, offense or defense, under the color key. Also part of the franchise's MY TEAM page. */
export function ratingsList(club, def, tap, deals = !!tap) {
  const key = el('div', 'rkey'),
    players = everyone(club);
  key.append(...KEY.map((text, i) => el('span', 'tier' + (i + 1), text)));
  return [key, ...(def ? DEFENSE : OFFENSE).map(g => group(g, players, tap, deals))];
}

function build() {
  const host = $('rbody');
  host.textContent = '';
  host.append(...ratingsList(clubs[team], defense, null, clubs !== TEAMS));
  host.scrollTop = 0;
  $('rteam').value = team;
  $('rname').textContent = TEAMS[team].name;
  $('rpick').style.setProperty('--kit', TEAMS[team].kit.main);
  for (const b of $('rside').children) b.classList.toggle('on', b.dataset.def === String(defense));
}

/* The coach and what he likes to call, over the list. */
function showCoach(open) {
  const pop = $('rpop');
  pop.hidden = !open;
  $('rcoach').classList.toggle('on', open);
  $('rcoach').setAttribute('aria-expanded', open);
  if (!open) return;
  const coach = COACHES[clubs[team].coach],
    box = el('div', 'box'),
    close = btn('x', 'X', () => showCoach(false));
  close.setAttribute('aria-label', 'Close');
  box.append(close, el('h3', '', 'COACH ' + coach.name), el('p', '', coach.style + '. ' + coach.about));
  for (const [label, value] of describe(coach)) {
    const line = el('div');
    line.append(el('span', '', label), el('b', '', value));
    box.appendChild(line);
  }
  pop.textContent = '';
  pop.appendChild(box);
}

/* Today's teams, or those of a franchise, starting on one of them. */
export function openRoster(id = ROSTER.home.id, league = TEAMS) {
  clubs = league;
  team = id;
  screenEl.classList.add('roster');
  showCoach(false);
  build();
}

/* Escape or BACK: from the coach to the list, from the list out. */
export function rosterBack() {
  if ($('rpop').hidden) screenEl.classList.remove('roster');
  else showCoach(false);
}

export function initRoster() {
  for (const id of IDS) {
    const o = el('option', '', TEAMS[id].name);
    o.value = id;
    $('rteam').appendChild(o);
  }
  $('rteam').addEventListener('change', () => {
    team = $('rteam').value;
    showCoach(false);
    build();
  });
  for (const [label, def] of [
    ['OFF', false],
    ['DEF', true]
  ]) {
    const b = btn('', label, () => {
      defense = def;
      showCoach(false);
      build();
    });
    b.dataset.def = def;
    $('rside').appendChild(b);
  }
  $('rcoach').addEventListener('click', () => showCoach($('rpop').hidden));
  $('rpop').addEventListener('click', e => {
    if (e.target === $('rpop')) showCoach(false); // a tap outside the box closes it
  });
  $('rback').addEventListener('click', () => screenEl.classList.remove('roster'));
  $('rosterBtn2').addEventListener('click', () => openRoster());
  for (const id of ['rosterBtn', 'droster']) $(id).addEventListener('click', () => openRoster(ROSTER.home.id, CLUBS)); // in a game, those playing it
}
