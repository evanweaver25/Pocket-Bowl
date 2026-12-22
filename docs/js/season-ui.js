/* The season screens, a view of the title screen: the week, standings and next opponent, and the record of finished
   seasons. The stats are in season-stats.js, the rules in season.js and the keeping of it in season-store.js. */
import { awardsPage } from './awards-ui.js';
import { $, el } from './constants.js';
import { resumeGame, startGame } from './game.js';
import { quickGame } from './quicksim.js';
import { ROSTER, TEAMS, setTeams } from './roster.js';
import {
  FINAL,
  SEMIS,
  WEEKS,
  finish,
  gamesIn,
  inPlayoffs,
  isDone,
  isOut,
  myGame,
  newSeason,
  opponent,
  otherGames,
  plays,
  recordGame,
  roundOf,
  scoreFor,
  standings,
  summaryOf,
  winner
} from './season.js';
import {
  fileSeason,
  history,
  loadSeason,
  loading,
  nextNumber,
  saveSeason,
  savedWhere,
  season
} from './season-store.js';
import { gameLog, leaders, statTables } from './season-stats.js';
import { unlockAudio } from './sound.js';
import { G } from './state.js';
import { IDS, chooseTeams, setSeasonPick, summary } from './teams-ui.js';
import { showTitle } from './ui.js';

/* What is showing: `page` is 'hub', 'stats', 'leaders', 'log', 'history', 'past' or 'confirm'. With it go the finished season being
   looked at (past), the team whose stats are up (team) and, for a game log, the player. */
export let view = { page: 'hub' };
let trail = [], // the screens BACK leads through, each with how far down it was scrolled
  busy = '', // what is being simulated, while it is
  problem = '';

export const button = (cls, text, onClick) => {
  const b = el('button', cls, text);
  b.type = 'button';
  b.disabled = !!busy;
  b.addEventListener('click', () => {
    if (!busy) onClick();
  });
  return b;
};
export const name = id => TEAMS[id].name;
export function go(page, extra) {
  trail.push({ ...view, y: $('title').scrollTop });
  view = { page, ...extra };
  render();
  $('title').scrollTop = 0;
}
function back() {
  view = trail.pop() || { page: 'hub' };
  render();
  $('title').scrollTop = view.y || 0;
}
/* A row of cells laid out by `cols`, a grid template. */
export function row(cls, cols, cells) {
  const r = el('div', 'srow ' + cls);
  r.style.gridTemplateColumns = cols;
  for (const c of cells) r.appendChild(el('span', '', c));
  return r;
}

/* ---------- playing and simulating ---------- */

function enter(s, g, result) {
  const changed = recordGame(s, g.id, result);
  if (changed) saveSeason(s);
  if (s.champion) fileSeason(summaryOf(s));
}
/* The engine's "home" is `home`; the schedule's two sides are a and b. */
const resultFor = (g, home, box) => ({
  sa: home === g.a ? box.home : box.away,
  sb: home === g.a ? box.away : box.home,
  ot: box.ot,
  stats: box.stats
});

async function simulate(s, g) {
  const home = plays(g, s.team) ? s.team : g.a,
    away = opponent(g, home);
  busy = 'SIMMING ' + name(home) + ' VS ' + name(away) + '...';
  render();
  enter(s, g, resultFor(g, home, await quickGame(home, away)));
}

/* Everything left in week `week` that is not yours and, once you are out of the playoffs, everything after it too. */
async function simRest(s, week) {
  for (let g = otherGames(s)[0]; g && (g.week === week || isOut(s)); g = otherGames(s)[0]) await simulate(s, g);
}

async function run(work) {
  if (busy) return;
  problem = '';
  busy = 'SIMMING...';
  try {
    await work();
  } catch (e) {
    console.error(e);
    problem = 'THE SIMULATION FAILED. NOTHING ALREADY PLAYED IS LOST.';
  }
  busy = '';
  const s = season;
  if (s) lineUpNext(s);
  render();
}

// the roster screen and the field behind the menu show your club and your next opponent
function lineUpNext(s) {
  const g = myGame(s);
  setTeams(s.team, g ? opponent(g, s.team) : ROSTER.away.id === s.team ? IDS.find(t => t !== s.team) : ROSTER.away.id);
}

const playMine = (s, g) => {
  unlockAudio();
  startGame('both', s.team, opponent(g, s.team), { season: s.id, game: g.id });
};
const simMine = (s, g) =>
  run(async () => {
    await simulate(s, g);
    await simRest(s, g.week);
  });

/* Your season game has just ended on the field: the result is kept now, and the rest of the week is played once the final
   screen is closed. */
function record(fixture, box) {
  const s = season,
    g = s && s.id === fixture.season ? s.games.find(x => x.id === fixture.game) : null;
  if (g && !isDone(g)) enter(s, g, resultFor(g, s.team, box));
}
function backFromGame() {
  const s = season,
    last = s && s.games.filter(g => isDone(g) && plays(g, s.team)).pop();
  openSeason();
  if (last && otherGames(s).length) run(() => simRest(s, last.week));
}

function begin(team) {
  const s = newSeason(team, IDS, nextNumber());
  G.resume = null; // a game set aside belongs to what is being replaced
  G.fixture = null;
  saveSeason(s);
  lineUpNext(s);
  openSeason();
}

/* ---------- the screens ---------- */

const weekName = s =>
  s.champion
    ? 'FINAL'
    : roundOf(s) === SEMIS
      ? 'SEMIFINALS'
      : roundOf(s) === FINAL
        ? 'CHAMPIONSHIP GAME'
        : 'WEEK ' + s.week + ' OF ' + s.weeks;
const stage = (s, week) => ['WEEK ' + week, 'SEMIFINAL', 'TITLE GAME'][roundOf(s, week)];
const line = g => {
  if (!isDone(g)) return name(g.a) + ' VS ' + name(g.b);
  const w = winner(g),
    [f, a] = scoreFor(g, w);
  return name(w) + ' ' + f + ', ' + name(opponent(g, w)) + ' ' + a + (g.ot ? ' (OT)' : '');
};

function gameList(host, title, games, team) {
  if (!games.length) return;
  const box = el('div', 'sbox');
  box.appendChild(el('h3', '', title));
  for (const g of games) box.appendChild(el('div', 'gline' + (plays(g, team) ? ' mine' : ''), line(g)));
  host.appendChild(box);
}

function table(host, rows, team, seeds) {
  const box = el('div', 'sbox rank'),
    cols = '5cqh 1fr 8cqh 8cqh 11cqh 11cqh';
  box.appendChild(row('h', cols, ['#', 'TEAM', 'W', 'L', 'PTS', '+/-']));
  rows.forEach((r, i) => {
    const d = r.pf - r.pa,
      line = row('o' + (r.team === team ? ' mine' : '') + (i === 3 ? ' cut' : ''), cols, [
        i + 1,
        name(r.team),
        r.w,
        r.l,
        r.pf,
        (d > 0 ? '+' : '') + d
      ]);
    line.dataset.team = r.team;
    box.appendChild(line);
  });
  box.appendChild(
    el(
      'p',
      'small',
      seeds
        ? 'THE TOP FOUR REACHED THE PLAYOFFS.'
        : 'THE TOP FOUR MAKE THE PLAYOFFS. TIES: HEAD TO HEAD, THEN POINT DIFFERENCE.'
    )
  );
  host.appendChild(box);
}

function nextGame(host, s, g) {
  const id = opponent(g, s.team),
    t = TEAMS[id],
    them = standings(s).find(r => r.team === id),
    card = el('div', 'next');
  card.style.setProperty('--kit', t.kit.main);
  const head = el('span', 'tn', 'VS ' + t.name);
  head.appendChild(el('small', '', them.w + '-' + them.l + '  ' + t.style));
  const nums = el('span', 'tr');
  for (const [k, v] of Object.entries(summary(t))) {
    const n = el('span', v >= 85 ? 'hi' : v < 60 ? 'lo' : '', k + ' ');
    n.appendChild(el('b', '', v));
    nums.appendChild(n);
  }
  card.append(el('span', 'ta', 'NEXT: ' + stage(s, g.week)), head, nums);
  host.appendChild(card);
  const paused = G.resume && G.fixture && G.fixture.season === s.id && G.fixture.game === g.id;
  host.appendChild(button('big', paused ? 'RESUME GAME' : 'PLAY GAME', paused ? resumeGame : () => playMine(s, g)));
  host.appendChild(button('', 'SIM GAME', () => simMine(s, g)));
}

function hub(host, s) {
  const rows = standings(s),
    me = rows.find(r => r.team === s.team);
  host.appendChild(el('h2', '', 'SEASON ' + s.number + ' - ' + weekName(s)));
  const you = el('div', 'you', name(s.team) + '  ' + me.w + '-' + me.l);
  you.style.setProperty('--kit', TEAMS[s.team].kit.main);
  host.appendChild(you);

  if (s.champion) {
    const c = el('div', 'champ');
    c.style.setProperty('--kit', TEAMS[s.champion].kit.main);
    c.append(el('b', '', name(s.champion) + ' ARE CHAMPIONS'), el('span', '', 'YOU: ' + finish(s)));
    host.appendChild(c);
  }
  const mine = s.games.filter(g => isDone(g) && plays(g, s.team)).pop();
  if (mine) {
    const [f, a] = scoreFor(mine, s.team);
    host.appendChild(
      el(
        'div',
        'last',
        stage(s, mine.week) +
          ': YOU ' +
          (f > a ? 'BEAT THE ' : 'LOST TO THE ') +
          name(opponent(mine, s.team)) +
          ' ' +
          f +
          '-' +
          a
      )
    );
  }

  const g = myGame(s);
  if (busy) host.appendChild(el('div', 'busy', busy));
  else if (g) nextGame(host, s, g);
  else if (s.champion) host.appendChild(button('big', 'NEW SEASON', () => chooseTeams('season')));
  else
    host.appendChild(
      button('big', roundOf(s) ? 'SIM THE PLAYOFFS' : 'SIM THE REST OF THE WEEK', () => run(() => simRest(s, s.week)))
    );
  if (problem) host.appendChild(el('div', 'busy', problem));

  if (s.seeds)
    gameList(
      host,
      'PLAYOFFS',
      s.games.filter(x => inPlayoffs(s, x)),
      s.team
    );
  // the latest week with a result, or this week's card if none is in yet
  const lastWeek = Math.max(0, ...s.games.filter(x => isDone(x) && !inPlayoffs(s, x)).map(x => x.week));
  if (!s.seeds && lastWeek) gameList(host, 'WEEK ' + lastWeek + ' RESULTS', gamesIn(s, lastWeek), s.team);
  if (!s.champion && !roundOf(s) && s.week !== lastWeek)
    gameList(host, 'WEEK ' + s.week + ' GAMES', gamesIn(s, s.week), s.team);
  table(host, rows, s.team, s.seeds);

  const foot = el('div', 'foot');
  foot.append(
    button('', 'STATS', () => go('stats')),
    button('', 'LEAGUE LEADERS', () => go('leaders')),
    ...(s.seeds ? [button('', 'AWARDS', () => go('awards'))] : []), // once the regular season is over
    button('', 'HISTORY', () => go('history')),
    ...(s.champion ? [] : [button('', 'NEW SEASON', () => go('confirm'))]), // a finished season has its own big one above
    button('', 'MAIN MENU', () => showTitle('home'))
  );
  host.appendChild(foot);
  host.appendChild(
    el(
      'p',
      'small',
      savedWhere === 'account'
        ? 'SAVED TO YOUR ACCOUNT.'
        : savedWhere === 'device'
          ? 'SAVED ON THIS DEVICE.'
          : savedWhere === 'none'
            ? 'THIS BROWSER CANNOT SAVE: THE SEASON LASTS UNTIL YOU CLOSE THE GAME.'
            : ''
    )
  );
}

function historyList(host) {
  host.appendChild(el('h2', '', 'PAST SEASONS'));
  if (!history.length) host.appendChild(el('p', 'small', 'NONE FINISHED YET.'));
  for (const h of [...history].reverse()) {
    const r = h.standings.find(x => x.team === h.team),
      card = button('past', undefined, () => go('past', { past: h }));
    card.style.setProperty('--kit', TEAMS[h.champion].kit.main);
    card.append(
      el('span', 'tn', 'SEASON ' + h.number),
      el('span', 'ta', 'CHAMPION: ' + name(h.champion)),
      el('span', 'tc', 'YOU: ' + name(h.team) + ' ' + r.w + '-' + r.l + ', ' + h.finish)
    );
    host.appendChild(card);
  }
}

function historyOne(host, h) {
  host.append(
    el('h2', '', 'SEASON ' + h.number),
    el('div', 'champ', name(h.champion) + ' WERE CHAMPIONS. YOU: ' + h.finish)
  );
  gameList(host, 'PLAYOFFS', h.playoffs, h.team);
  table(host, h.standings, h.team, h.seeds);
  host.appendChild(button('', 'AWARDS', () => go('awards', { past: h })));
  host.appendChild(button('', 'LEAGUE LEADERS', () => go('leaders', { past: h })));
  statTables(host, h);
}

export function render() {
  const host = $('season'),
    s = season;
  host.textContent = '';
  const { page, past } = view;
  if (page !== 'hub') host.appendChild(button('back', '< BACK', back));
  if (page === 'history') historyList(host);
  else if (page === 'past') historyOne(host, past);
  else if (page === 'leaders' && past) {
    host.appendChild(el('h2', '', 'SEASON ' + past.number + ' LEADERS'));
    leaders(host, past);
  } else if (page === 'awards' && past) awardsPage(host, past, past.standings);
  else if (!s) {
    host.appendChild(el('h2', '', 'SEASON'));
    if (loading) host.appendChild(el('div', 'busy', 'LOOKING FOR YOUR SAVED SEASON...'));
    else {
      host.appendChild(
        el('p', 'small', 'PICK A TEAM AND PLAY ' + WEEKS + ' GAMES. THE TOP FOUR MEET IN THE PLAYOFFS.')
      );
      host.appendChild(button('big', 'START A SEASON', () => chooseTeams('season')));
      if (history.length) host.appendChild(button('', 'HISTORY', () => go('history')));
    }
    host.appendChild(button('', 'MAIN MENU', () => showTitle('home')));
  } else if (page === 'stats') {
    host.appendChild(el('h2', '', 'SEASON ' + s.number + ' STATS'));
    statTables(host, s);
  } else if (page === 'leaders') {
    host.appendChild(el('h2', '', 'SEASON ' + s.number + ' LEADERS'));
    leaders(host, s);
  } else if (page === 'log') gameLog(host, s);
  else if (page === 'awards') awardsPage(host, s, standings(s));
  else if (page === 'confirm') {
    const r = standings(s).find(x => x.team === s.team);
    host.append(
      el('h2', '', 'ERASE THIS SEASON?'),
      el('div', 'champ', name(s.team) + ', ' + weekName(s) + ', ' + r.w + '-' + r.l),
      el('p', 'small', 'ITS GAMES AND STATS ARE LOST. FINISHED SEASONS STAY IN YOUR HISTORY.'),
      button('danger', 'ERASE AND START NEW', () => chooseTeams('season')),
      button('big', 'KEEP MY SEASON', back)
    );
  } else hub(host, s);
}

function openSeason() {
  showTitle('season');
  if (!busy) {
    view = { page: 'hub' };
    trail = [];
  }
  render();
  $('title').scrollTop = 0;
}

export function seasonBack() {
  if (busy) return;
  if ($('title').dataset.view !== 'season') return;
  if (view.page === 'hub') showTitle('home');
  else back();
}

export function initSeason() {
  setSeasonPick(begin);
  G.season = { record, open: backFromGame };
  $('seasonBtn').addEventListener('click', openSeason);
  loadSeason(() => {
    if ($('title').dataset.view === 'season' && !busy) render();
  });
}
