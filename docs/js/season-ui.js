/* The franchise screens, a view of the title screen: which one is up, the season's own page and the playing and simulating
   of its games. The offseason and the team are in office-ui.js, a player in player-ui.js, the stats in season-stats.js; the
   rules are in franchise.js and season.js, and the keeping of it in franchise-store.js. */
import { awardsPage } from './awards-ui.js';
import { $, btn, el, screenEl } from './constants.js';
import { coachPage, coachesPage, hirePage } from './coach-ui.js';
import { closeYear, clubs, newFranchise, nextOffseason } from './franchise.js';
import { franchise, loadFranchise, loading, saveFranchise, savedWhere } from './franchise-store.js';
import { resumeGame, startGame } from './game.js';
import {
  cutPage,
  depthPage,
  draftPage,
  marketPage,
  office,
  payPage,
  releasePage,
  resignPage,
  winterPage
} from './office-ui.js';
import { playerPage } from './player-ui.js';
import { quickGame } from './quicksim.js';
import { ROSTER, TEAMS, setTeams } from './roster.js';
import { openRoster } from './roster-ui.js';
import {
  FINAL,
  SEMIS,
  WEEKS,
  finish,
  gamesIn,
  inPlayoffs,
  isDone,
  isOut,
  lastGame,
  myGame,
  opponent,
  otherGames,
  plays,
  recordGame,
  roundOf,
  scoreFor,
  standings,
  winner
} from './season.js';
import { leaders, statTables } from './season-stats.js';
import { unlockAudio } from './sound.js';
import { G } from './state.js';
import { row } from './stats.js';
import { IDS, chooseTeams, setClubPick, strengths } from './teams-ui.js';
import { showTitle } from './ui.js';

/* What is showing: `page` is 'hub' or one of PAGES below.
   With it goes what that page needs: the player (id), the tab, the position, the team whose stats are up. */
export let view = { page: 'hub' };
let trail = [], // the screens BACK leads through, each with how far down it was scrolled
  busy = '', // what is being simulated, while it is
  problem = '';

export const button = (cls, text, onClick) => {
  const b = btn(cls, text, () => {
    if (!busy) onClick();
  });
  b.disabled = !!busy;
  return b;
};
export const name = id => TEAMS[id].name;
export function go(page, extra) {
  trail.push({ ...view, y: $('title').scrollTop, roster: null });
  view = { page, ...extra };
  render();
  $('title').scrollTop = 0;
}
export function back() {
  view = trail.pop() || { page: 'hub' };
  render();
  $('title').scrollTop = view.y || 0;
  if (view.roster) showRoster(view.roster);
}
/* Keep what a tap changed, and show it where the screen stands. */
export function changed() {
  saveFranchise(franchise);
  const y = $('title').scrollTop;
  render();
  $('title').scrollTop = y;
}
/* Everyone's players, over the screens; from a player's page BACK leads to it again. */
export function showRoster(team) {
  openRoster(team, clubs(franchise), (p, from) => {
    go('player', { id: p.id });
    trail[trail.length - 1].roster = from;
  });
}

/* ---------- playing and simulating ---------- */

function enter(s, g, result) {
  if (!recordGame(s, g.id, result)) return;
  if (s.champion) closeYear(franchise);
  saveFranchise(franchise);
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
  enter(s, g, resultFor(g, home, await quickGame(home, away, clubs(franchise))));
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
  lineUpNext(franchise.season);
  render();
}

// the roster screen and the field behind the menu show your club and your next opponent
function lineUpNext(s) {
  const g = myGame(s);
  setTeams(
    s.team,
    g ? opponent(g, s.team) : ROSTER.away.id === s.team ? IDS.find(t => t !== s.team) : ROSTER.away.id,
    clubs(franchise)
  );
}

const playMine = (s, g) => {
  unlockAudio();
  lineUpNext(s);
  startGame('both', null, null, { season: s.id, game: g.id });
};
const simMine = (s, g) =>
  run(async () => {
    await simulate(s, g);
    await simRest(s, g.week);
  });

/* Your season game has just ended on the field: the result is kept now, and the rest of the week is played once the final
   screen is closed. */
function record(fixture, box) {
  const s = franchise?.season,
    g = s?.id === fixture.season ? s.games.find(x => x.id === fixture.game) : null;
  if (g && !isDone(g)) enter(s, g, resultFor(g, s.team, box));
}
function backFromGame() {
  const s = franchise?.season,
    last = s && lastGame(s);
  openFranchise();
  if (last && otherGames(s).length) run(() => simRest(s, last.week));
}

function begin(team) {
  G.resume = null; // a game set aside belongs to what is being replaced
  G.fixture = null;
  saveFranchise(newFranchise(team));
  openFranchise();
}
/* The two teams of a franchise game that was on when the page was replaced (main.js). */
export const franchiseTeams = (mine, theirs) => franchise && setTeams(mine, theirs, clubs(franchise));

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
    t = clubs(franchise)[id],
    them = standings(s).find(r => r.team === id),
    card = el('div', 'next');
  card.style.setProperty('--kit', t.kit.main);
  const head = el('span', 'tn', 'VS ' + t.name);
  head.appendChild(el('small', '', them.w + '-' + them.l + '  ' + t.style));
  card.append(el('span', 'ta', 'NEXT: ' + stage(s, g.week)), head, strengths(t));
  host.appendChild(card);
  const paused = G.resume && G.fixture && G.fixture.season === s.id && G.fixture.game === g.id;
  host.appendChild(button('big', paused ? 'RESUME GAME' : 'PLAY GAME', paused ? resumeGame : () => playMine(s, g)));
  host.appendChild(button('', 'SIM GAME', () => simMine(s, g)));
}

function hub(host, s) {
  const rows = standings(s),
    me = rows.find(r => r.team === s.team);
  host.appendChild(el('h2', '', 'YEAR ' + s.number + ' - ' + weekName(s)));
  const you = el('div', 'you', name(s.team) + '  ' + me.w + '-' + me.l);
  you.style.setProperty('--kit', TEAMS[s.team].kit.main);
  host.appendChild(you);

  if (s.champion) {
    const c = el('div', 'champ');
    c.style.setProperty('--kit', TEAMS[s.champion].kit.main);
    c.append(el('b', '', name(s.champion) + ' ARE CHAMPIONS'), el('span', '', 'YOU: ' + finish(s)));
    host.appendChild(c);
  }
  const mine = lastGame(s);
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
  else if (s.champion)
    host.appendChild(
      button('big', 'ON TO YEAR ' + (s.number + 1), () => {
        G.resume = null;
        nextOffseason(franchise);
        changed();
        $('title').scrollTop = 0;
      })
    );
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

  footer(host, [
    ['MY TEAM', () => go('pay')],
    ['DEPTH CHART', () => go('depth')],
    ['COACH', () => go('coaches')],
    ['ROSTERS', () => showRoster(s.team)],
    ['STATS', () => go('stats')],
    ['LEAGUE LEADERS', () => go('leaders')],
    ...(s.seeds ? [['AWARDS', () => go('awards')]] : []) // once the regular season is over
  ]);
}

/* The way to the other screens, and where the franchise is kept. */
export function footer(host, links) {
  const foot = el('div', 'foot');
  foot.append(
    ...[...links, ['NEW FRANCHISE', () => go('confirm')], ['MAIN MENU', () => showTitle('home')]].map(([text, open]) =>
      button('', text, open)
    )
  );
  host.append(
    foot,
    el(
      'p',
      'small',
      {
        account: 'SAVED TO YOUR ACCOUNT.',
        device: 'SAVED ON THIS DEVICE.',
        none: 'THIS BROWSER CANNOT SAVE: THE FRANCHISE LASTS UNTIL YOU CLOSE THE GAME.'
      }[savedWhere] || ''
    )
  );
}

function welcome(host) {
  host.appendChild(el('h2', '', 'FRANCHISE'));
  if (loading) host.appendChild(el('div', 'busy', 'LOOKING FOR YOUR FRANCHISE...'));
  else
    host.append(
      el(
        'p',
        'small',
        'RUN ONE TEAM. GET UNDER THE SALARY CAP, SIGN FREE AGENTS, SET YOUR DEPTH CHART, THEN PLAY ' +
          WEEKS +
          ' GAMES. THE TOP FOUR MEET IN THE PLAYOFFS.'
      ),
      button('big', 'START A FRANCHISE', () => chooseTeams('franchise'))
    );
  host.appendChild(button('', 'MAIN MENU', () => showTitle('home')));
}
function confirmNew(host, f) {
  host.append(
    el('h2', '', 'ERASE THIS FRANCHISE?'),
    el('div', 'champ', name(f.team) + ', YEAR ' + f.year),
    el('p', 'small', 'THERE IS ROOM FOR ONE. ITS PLAYERS, GAMES AND STATS ARE LOST.'),
    button('danger', 'ERASE AND START NEW', () => chooseTeams('franchise')),
    button('big', 'KEEP MY FRANCHISE', back)
  );
}

/* Each page but the hub: how it is drawn, and whether it takes the whole width. */
const PAGES = {
  pay: { draw: payPage, wide: true },
  cut: { draw: cutPage },
  market: { draw: marketPage, wide: true },
  winter: { draw: winterPage, wide: true },
  resign: { draw: resignPage, wide: true },
  release: { draw: releasePage },
  draft: { draw: draftPage, wide: true },
  coaches: { draw: coachesPage, wide: true },
  coach: { draw: coachPage, wide: true },
  hire: { draw: hirePage },
  depth: { draw: depthPage, wide: true },
  player: { draw: playerPage, wide: true },
  confirm: { draw: confirmNew },
  stats: {
    title: 'STATS',
    draw(host, f) {
      statTables(host, f.season, clubs(f));
    }
  },
  leaders: {
    title: 'LEADERS',
    draw(host, f) {
      leaders(host, f.season, clubs(f));
    }
  },
  awards: { draw: (host, f) => awardsPage(host, f.season, clubs(f)) }
};

export function render() {
  const host = $('season'),
    f = franchise,
    page = f && PAGES[view.page];
  host.textContent = '';
  host.classList.toggle('wide', page ? !!page.wide : !!f && !f.season);
  if (page) {
    host.appendChild(button('back', '< BACK', back));
    if (page.title) host.appendChild(el('h2', '', 'YEAR ' + f.year + ' ' + page.title));
    page.draw(host, f, view);
  } else if (!f) welcome(host);
  else if (f.season) hub(host, f.season);
  else office(host, f);
}

function openFranchise() {
  showTitle('season');
  if (!busy) {
    view = { page: 'hub' };
    trail = [];
  }
  render();
  $('title').scrollTop = 0;
}

export function seasonBack() {
  if (busy || screenEl.classList.contains('roster')) return;
  if ($('title').dataset.view !== 'season') return;
  if (view.page === 'hub') showTitle('home');
  else back();
}

export function initSeason() {
  setClubPick(begin);
  G.season = { record, open: backFromGame };
  $('seasonBtn').addEventListener('click', openFranchise);
  loadFranchise(() => {
    if ($('title').dataset.view === 'season' && !busy) render();
  });
}
