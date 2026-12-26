/* The team picker on the title screen: first your team, then the opponent. */
import { COACHES } from './coaches.js';
import { $, btn, el } from './constants.js';
import { overall, teamOverall, tier } from './overall.js';
import { startGame } from './game.js';
import { showSkyPick } from './weather.js';
import { unlockAudio } from './sound.js';
import { TEAMS } from './roster.js';
import { showTitle } from './ui.js';

export const IDS = ['dragons', 'bears', 'wolves', 'sharks', 'comets', 'vipers', 'owls', 'mules'];

let mode = 'both', // what is being set up: the game, or one of the test scenarios
  mine = null; // your pick, once made

const avg = list => Math.round(list.reduce((a, b) => a + b, 0) / list.length);
/* Four numbers that show what a team is good at, worked out from its ratings as they stand (your changes included). */
export function summary(t) {
  const at = (list, pos) => list.filter(p => p.pos === pos),
    wr = at(t.skill, 'WR'),
    back = at(t.skill, 'RB')[0];
  return {
    PASS: avg([avg([t.qb.str, t.qb.acc]), avg(wr.map(p => p.cth)), avg(wr.map(p => p.spd))]),
    RUN: avg([overall(back), avg(t.ol.map(overall))]),
    RUSH: avg(
      at(t.def, 'DL')
        .slice(0, 4)
        .map(p => p.prs)
    ),
    COVER: avg([...at(t.def, 'CB').slice(0, 2), ...at(t.def, 'S').slice(0, 2)].map(p => avg([p.cov, p.bsk])))
  };
}

function strengths(t) {
  const box = el('span', 'tr');
  for (const [k, v] of Object.entries(summary(t))) {
    const n = el('span', '', k + ' ');
    n.appendChild(el('b', tier(v), v));
    box.appendChild(n);
  }
  return box;
}

function build() {
  $('teamsHead').textContent = mine ? 'PICK THE OPPONENT' : 'PICK YOUR TEAM';
  $('teamsSub').textContent = mine ? 'YOU ARE THE ' + TEAMS[mine].name : '';
  const host = $('teamList');
  host.textContent = '';
  IDS.forEach(id => {
    const t = TEAMS[id],
      b = btn('team-card', undefined, () => pickTeam(id));
    b.dataset.team = id;
    b.disabled = id === mine; // a team cannot play itself
    b.style.setProperty('--kit', t.kit.main);
    const name = el('span', 'tn', t.name);
    name.appendChild(el('small', '', id === mine ? 'YOUR TEAM' : t.style));
    const c = COACHES[t.coach],
      coach = el('span', 'tc', 'COACH ' + c.name.split(' ')[1] + ': ' + c.style),
      ovr = el('span', 'to', 'OVR '),
      v = teamOverall(t);
    ovr.appendChild(el('b', tier(v), v));
    b.append(name, ovr, el('span', 'ta', t.about), coach, strengths(t));
    host.appendChild(b);
  });
}

let onClubPick = () => {}; // told which club was picked for a new franchise
export const setClubPick = f => (onClubPick = f);

/* Open the picker for a game, a test scenario or a new franchise. */
export function chooseTeams(only) {
  mode = only;
  mine = null;
  build();
  showSkyPick(only);
  showTitle('teams');
}

export function pickTeam(id) {
  if (!TEAMS[id] || id === mine) return;
  if (mode === 'franchise') {
    onClubPick(id); // it needs only your own club
    return;
  }
  if (!mine) {
    mine = id;
    build();
    return;
  }
  unlockAudio();
  startGame(mode, mine, id);
}

/* BACK or Escape: from the opponent to your team, from there to where you came from. */
export function teamsBack() {
  if (mine) {
    mine = null;
    build();
  } else showTitle(mode === 'franchise' || mode === 'both' ? 'home' : 'tests');
}

export function initTeams() {
  $('teamsBack').addEventListener('click', teamsBack);
}
