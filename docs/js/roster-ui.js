/* The roster screen: one team's players and ratings, offense or defense, grouped by position, and its coach's tendencies. */
import { archetype } from './archetypes.js';
import { COACHES, describe } from './coaches.js';
import { $, btn, el, screenEl } from './constants.js';
import { GROUPS } from './franchise.js';
import { tier } from './overall.js';
import { boxed, playerTable } from './player-table.js';
import { CLUBS, ROSTER, TEAMS, listed } from './roster.js';
import { IDS } from './teams-ui.js';

/* The ratings that do something for each group of positions, in the order of RATES below, as on every screen. */
const SKILL = ['spd', 'str', 'cth', 'juk', 'blk', 'awr', 'sta'],
  DEFENDER = ['spd', 'str', 'tkl', 'cov', 'bsk', 'prs', 'awr', 'sta'];
const OFFENSE = [
    ['QUARTERBACK', ['QB'], ['spd', 'str', 'acc', 'juk', 'blk', 'awr', 'sta']],
    ['RUNNING BACKS', ['RB'], SKILL],
    ['WIDE RECEIVERS', ['WR'], SKILL],
    ['TIGHT ENDS', ['TE'], SKILL],
    ['OFFENSIVE LINE', ['LT', 'LG', 'C', 'RG', 'RT'], ['spd', 'str', 'blk']],
    ['KICKER', ['K'], ['str', 'acc']]
  ],
  DEFENSE = [
    ['DEFENSIVE LINE', ['DL'], DEFENDER],
    ['LINEBACKERS', ['LB'], DEFENDER],
    ['CORNERBACKS', ['CB'], DEFENDER],
    ['SAFETIES', ['S'], DEFENDER]
  ];
export const ratingsOf = pos => [...OFFENSE, ...DEFENSE].find(g => g[1].includes(pos))[2];
/* The columns of a team's ratings, here and on the franchise's team page. */
export const RATES = {
  off: ['spd', 'str', 'acc', 'cth', 'juk', 'blk', 'awr', 'sta'],
  def: ['spd', 'str', 'tkl', 'cov', 'bsk', 'prs', 'awr', 'sta']
};
/* The colors the ratings are shown in (style.css). */
const KEY = ['UNDER 50', '50-65', '66-79', '80-89', '90+'];

let clubs = TEAMS, // the league being looked at
  team = 'dragons',
  defense = false;

/* A group's table: the ratings in the order of the franchise's team page, a dash where one does nothing for him. */
function group([title, positions, has], players, rates) {
  const line = positions.length > 1; // the offensive line, by position
  return playerTable(
    title,
    [['', 24], ['OVR', 11], ...rates.map(k => [k.toUpperCase(), 11])],
    players
      .filter(p => positions.includes(p.pos))
      .map((p, i) => ({
        p,
        pos: line ? p.pos : p.pos + (i + 1),
        low: !line && i >= GROUPS[p.pos].start,
        no: true,
        vals: [
          el('small', '', archetype(p)?.name || ''),
          boxed(p),
          ...rates.map(k => (has.includes(k) ? el('b', tier(p[k]), p[k]) : el('b', 'dim', '-')))
        ]
      }))
  );
}

/* One club's ratings, offense or defense, under the color key. */
function ratingsList(club, def) {
  const key = el('div', 'rkey'),
    players = listed(club);
  key.append(...KEY.map((text, i) => el('span', 'tier' + (i + 1), text)));
  return [key, ...(def ? DEFENSE : OFFENSE).map(g => group(g, players, RATES[def ? 'def' : 'off']))];
}

function build() {
  const host = $('rbody');
  host.textContent = '';
  host.append(...ratingsList(clubs[team], defense));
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
