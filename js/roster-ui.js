/* The roster screen: each team's ratings in a table, and an editor for one player at a time. */
import { archetype } from './archetypes.js';
import { COACHES, describe } from './coaches.js';
import { $, screenEl, el } from './constants.js';
import { changedIds, everyone, original, resetAll, resetPlayer, saved, setStat } from './edits.js';
import { overall } from './overall.js';
import { ROSTER, TEAMS } from './roster.js';
import { IDS } from './teams-ui.js';

/* The ratings that do something for each position. */
const SKILL = ['spd', 'cth', 'blk', 'juk', 'awr', 'sta', 'str'],
  DEFENDER = ['spd', 'tkl', 'cov', 'bsk', 'prs', 'awr', 'sta', 'str'],
  LINE = ['blk', 'str', 'spd'],
  USES = {
    QB: ['str', 'acc', 'spd', 'awr', 'juk', 'blk', 'sta'],
    WR: SKILL,
    TE: SKILL,
    RB: SKILL,
    LT: LINE,
    LG: LINE,
    C: LINE,
    RG: LINE,
    RT: LINE,
    DL: DEFENDER,
    LB: DEFENDER,
    CB: DEFENDER,
    S: DEFENDER,
    K: ['str', 'acc']
  };
const OFFENSE_COLS = ['spd', 'str', 'acc', 'cth', 'blk', 'juk', 'awr', 'sta'],
  DEFENSE_COLS = ['spd', 'tkl', 'cov', 'bsk', 'awr', 'prs', 'sta', 'str'];
const ABOUT = {
  spd: ['SPEED', 'How fast he runs.'],
  cth: ['CATCHING', 'Catch radius and fewer drops.'],
  blk: ['BLOCKING', 'Getting and holding blocks, and winning a dive.'],
  tkl: ['TACKLING', 'Tackle reach and recovery after a miss.'],
  cov: ['COVERAGE', 'How close he stays and how soon he reads a cut or a fake.'],
  bsk: ['BALL SKILLS', 'Break-ups and interceptions once he is at the ball.'],
  juk: ['JUKING', 'How often a juke works, its size, and how soon he can do it again.'],
  awr: ['AWARENESS', 'How quickly he reads the ball.'],
  prs: ['PASS RUSH', 'How fast he sheds a block.'],
  sta: ['STAMINA', 'How long before he tires.'],
  str: ['STRENGTH', 'Breaking tackles, fumbles, and moving the man in a block.'],
  acc: ['ACCURACY', 'Throws and kicks.']
};
/* What STR and ACC do for a lineman, a passer and a kicker. */
const LINE_STR = ['STRENGTH', 'Holding and driving his man on runs, and giving up less ground on passes.'];
const ABOUT_POS = {
  LT: { str: LINE_STR },
  LG: { str: LINE_STR },
  C: { str: LINE_STR },
  RG: { str: LINE_STR },
  RT: { str: LINE_STR },
  QB: {
    str: ['STRENGTH', "His longest throw. Tackles and fumbles do not read a passer's arm."],
    acc: ['ACCURACY', 'How close throws go to the aim. Under 85, or hurried, they stray.']
  },
  K: {
    str: ['STRENGTH', 'How far he kicks and punts.'],
    acc: ['ACCURACY', 'How true he kicks. Your aiming arrow sways slower.']
  }
};
const SAVED = {
  checking: 'LOOKING FOR YOUR SAVED CHANGES...',
  account: 'CHANGES ARE SAVED TO YOUR ACCOUNT.',
  device: 'CHANGES ARE SAVED ON THIS DEVICE.',
  none: 'CHANGES LAST ONLY UNTIL YOU CLOSE THE GAME.'
};

let team = 'dragons',
  defense = false,
  editing = null, // the player open in the editor
  armed = false, // RESET ALL has been pressed once
  coachOpen = false; // the coach's details are showing

const button = (cls, text, onClick) => {
  const b = el('button', cls, text);
  b.type = 'button';
  b.addEventListener('click', onClick);
  return b;
};
const DEPTH = ['DL', 'LB', 'CB', 'S'];
const squad = () => {
  const list = everyone(team).filter(p => TEAMS[team].def.includes(p) === defense);
  return defense ? list.sort((a, b) => DEPTH.indexOf(a.pos) - DEPTH.indexOf(b.pos)) : list; // the backup linemen are listed last (roster.js)
};
const isChanged = (p, k) => p[k] !== original(p, k);

/* The team's coach and what he likes to call. Folded away until tapped, so the players stay on screen. */
function buildCoach(host) {
  const coach = COACHES[TEAMS[team].coach],
    box = el('details', 'coach');
  box.open = coachOpen;
  box.addEventListener('toggle', () => (coachOpen = box.open));
  box.appendChild(el('summary', '', 'COACH ' + coach.name + ' - ' + coach.style));
  for (const [label, value] of describe(coach)) {
    const row = el('div');
    row.append(el('span', '', label), el('b', '', value));
    box.appendChild(row);
  }
  host.appendChild(box);
}

function buildList(host) {
  const cols = defense ? DEFENSE_COLS : OFFENSE_COLS,
    changed = changedIds();
  const head = el('div', 'rrow h');
  head.append(...['POS', 'NO', 'NAME', 'OVR', ...cols.map(k => k.toUpperCase())].map(t => el('span', '', t)));
  host.appendChild(head);
  for (const p of squad()) {
    const row = button('rrow', undefined, () => open(p));
    row.dataset.name = p.name;
    const who = el('span', changed.includes(p.id) ? 'new' : '', p.name);
    who.prepend(el('small', '', p.first));
    if (archetype(p)) who.append(el('small', 'type', archetype(p).name));
    row.append(el('span', '', p.pos), el('span', '', p.no), who, el('span', '', overall(p)));
    if (p.pos === 'K') row.appendChild(el('span', 'kick', 'STRENGTH ' + p.str + '   ACCURACY ' + p.acc));
    else
      for (const k of cols) {
        const used = USES[p.pos].includes(k);
        row.appendChild(el('span', used ? (isChanged(p, k) ? 'new' : '') : 'no', used ? p[k] : '-'));
      }
    host.appendChild(row);
  }
}

function statControl(p, k, changed) {
  const [label, help] = (ABOUT_POS[p.pos] || {})[k] || ABOUT[k],
    box = el('div', 'ed'),
    value = el('b'),
    was = el('small'),
    slider = el('input');
  const show = () => {
    value.textContent = p[k];
    slider.value = p[k];
    was.textContent = isChanged(p, k) ? 'WAS ' + original(p, k) : '';
    box.classList.toggle('new', isChanged(p, k));
  };
  const set = v => {
    setStat(p, k, v);
    show();
    changed();
    note();
  };
  slider.type = 'range';
  slider.min = 1;
  slider.max = 100;
  slider.dataset.k = k;
  slider.setAttribute('aria-label', label);
  slider.addEventListener('input', () => set(+slider.value));
  // a touch moves the slider the moment it lands. If it then turns out to be a scroll, put the rating back.
  let held;
  slider.addEventListener('pointerdown', () => (held = p[k]));
  slider.addEventListener('pointercancel', () => set(held));
  const top = el('div', 'top');
  top.append(el('span', '', label), was, value);
  const minus = button('step', '-', () => set(p[k] - 1)),
    plus = button('step', '+', () => set(p[k] + 1));
  minus.setAttribute('aria-label', 'Lower ' + label);
  plus.setAttribute('aria-label', 'Raise ' + label);
  box.append(top, minus, slider, plus, el('p', '', help));
  show();
  return box;
}

function buildEditor(host) {
  const p = editing,
    list = squad(),
    at = list.indexOf(p);
  const nav = el('div', 'who');
  const step = d => open(list[(at + d + list.length) % list.length]);
  const prev = button('step', '<', () => step(-1)),
    next = button('step', '>', () => step(1));
  prev.setAttribute('aria-label', 'Previous player');
  next.setAttribute('aria-label', 'Next player');
  const who = el('span'),
    label = () =>
      (who.textContent =
        '#' +
        p.no +
        ' ' +
        p.pos +
        '  OVR ' +
        overall(p) +
        '\n' +
        p.first +
        ' ' +
        p.name +
        (archetype(p) ? '\n' + archetype(p).name : ''));
  label();
  nav.append(prev, who, next);
  host.appendChild(nav);
  for (const k of USES[p.pos]) host.appendChild(statControl(p, k, label));
  host.appendChild(
    button('wide', 'RESET ' + p.name, () => {
      resetPlayer(p);
      build();
    })
  );
}

/* The line saying where changes are kept. */
function note() {
  $('rsave').textContent = SAVED[saved];
}

export function build() {
  const host = $('rbody');
  host.textContent = '';
  $('rtitle').textContent = editing ? 'EDIT PLAYER' : TEAMS[team].name + (defense ? ' DEFENSE' : ' OFFENSE');
  $('rtabs').hidden = !!editing;
  $('rreset').hidden = !!editing || !changedIds().length;
  $('rreset').textContent = armed ? 'TAP AGAIN TO RESET EVERYONE' : 'RESET ALL PLAYERS';
  for (const b of $('rtabs').children)
    b.classList.toggle('on', b.dataset.team === team || b.dataset.def === String(defense));
  note();
  if (editing) buildEditor(host);
  else {
    buildCoach(host);
    buildList(host);
  }
}

/* Saved ratings arrived, or a save finished. Not while a slider is being dragged: that would pull it from under the finger. */
export function refresh() {
  if (!screenEl.classList.contains('roster')) return;
  if (document.activeElement && document.activeElement.type === 'range') note();
  else build();
}

function open(p) {
  editing = p;
  armed = false;
  build();
  $('roster').scrollTop = 0;
}

export function openRoster() {
  team = ROSTER.home.id; // start on the team you are playing
  editing = null;
  armed = false;
  screenEl.classList.add('roster');
  build();
  $('roster').scrollTop = 0;
}

/* Escape or BACK: from the editor to the table, from the table out. */
export function rosterBack() {
  if (editing) open(null);
  else screenEl.classList.remove('roster');
}

export function initRoster() {
  const tab = (label, key, value, pick) => {
    const t = button('rt', label, () => {
      pick();
      armed = false;
      build();
    });
    t.dataset[key] = value;
    $('rtabs').appendChild(t);
  };
  for (const id of IDS) tab(TEAMS[id].name, 'team', id, () => (team = id));
  tab('OFFENSE', 'def', false, () => (defense = false));
  tab('DEFENSE', 'def', true, () => (defense = true));
  $('rback').addEventListener('click', rosterBack);
  $('rreset').addEventListener('click', () => {
    if (armed) resetAll();
    armed = !armed;
    build();
  });
  for (const id of ['rosterBtn', 'rosterBtn2', 'droster']) $(id).addEventListener('click', openRoster);
}
