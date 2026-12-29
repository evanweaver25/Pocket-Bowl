/* The franchise screens, a view of the title screen: which one is up, the season's own page and the playing and simulating
   of its games. Home, league and menu are in home-ui.js, the offseason in office-ui.js, the team in squad-ui.js,
   signings and the draft in signing-ui.js, the pop-up in deal-ui.js, a player in player-ui.js,
   the stats in season-stats.js; the rules are in franchise.js and season.js, and the keeping of it in franchise-store.js. */
import { awardsPage } from './awards-ui.js';
import { $, btn, el, screenEl } from './constants.js';
import { box } from './parts-ui.js';
import { coachPage, coachesPage } from './coach-ui.js';
import { closeYear, clubs, newFranchise, nextOffseason } from './franchise.js';
import { franchise, loadFranchise, loading, saveFranchise } from './franchise-store.js';
import { resumeGame, startGame } from './game.js';
import { leaguePage, morePage, seasonHome } from './home-ui.js';
import { drawPop } from './deal-ui.js';
import { offHome } from './office-ui.js';
import { changesPage, draftPage, marketPage, picksPage } from './signing-ui.js';
import { teamPage } from './squad-ui.js';
import { playerPage } from './player-ui.js';
import { freshLines, noteGame } from './records.js';
import { recordsPage } from './records-ui.js';
import { quickGame } from './quicksim.js';
import { ROSTER, TEAMS, setTeams } from './roster.js';
import { WEEKS, isDone, isOut, lastGame, myGame, opponent, otherGames, plays, recordGame, roundOf } from './season.js';
import { leaders, statTables } from './season-stats.js';
import { unlockAudio } from './sound.js';
import { G } from './state.js';
import { IDS, chooseTeams, setClubPick } from './teams-ui.js';
import { showTitle } from './ui.js';

/* What is showing: `page` is one of PAGES below.
   With it goes what that page needs: the player (id), the tab, the position, the team whose stats are up, what the pop-up asks. */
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
/* The page is built with the scroll at the top and moved after: iPhone Safari can lose a panel that follows the scroll
   (the team beside the free agents) when a shorter page is built under an old scroll. */
function show(y) {
  $('title').scrollTop = 0;
  render();
  $('title').scrollTop = y;
}
export function go(page, extra) {
  trail.push({ ...view, y: $('title').scrollTop });
  view = { page, ...extra };
  show(0);
}
/* A page straight from a home screen: BACK leads there. */
export function jump(page, extra) {
  trail = page === 'hub' ? [] : [{ page: 'hub' }];
  view = { page, ...extra };
  show(0);
}
/* The page opened from the home screen that led to this one, and whether this is a page inside it. */
export const path = () => ({ from: (trail[1] || view).page, inside: trail.length > 1 });
export function back() {
  view = trail.pop() || { page: 'hub' };
  show(view.y || 0);
}
/* Show the page again where it stands, after a tap that changed only what is on it. */
export function refresh() {
  show($('title').scrollTop);
}
/* The same after a tap that changed the franchise, which is saved. */
export function changed() {
  saveFranchise(franchise);
  refresh();
}
/* ---------- playing and simulating ---------- */

function enter(s, g, result) {
  if (!noteGame(franchise, g, () => recordGame(s, g.id, result))) return;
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

/* The rest of the regular season, yours included. Every game is kept as it ends, so STOP loses nothing: it waits for the
   week to be over. */
let toPost = ''; // 'on' while it runs, 'stop' once you have asked it to stop
async function simSeason(s) {
  toPost = 'on';
  try {
    while (!roundOf(s) && toPost === 'on')
      for (const { week } = s; s.week === week;) await simulate(s, myGame(s) || otherGames(s)[0]);
  } finally {
    toPost = '';
  }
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
  if (!g || isDone(g)) return;
  enter(s, g, resultFor(g, s.team, box));
  box.news = freshLines(franchise); // for the final screen
}
function backFromGame() {
  const s = franchise?.season,
    last = s && lastGame(s);
  openFranchise();
  if (last && otherGames(s).length) run(() => simRest(s, last.week));
}

const isPaused = g => !!(G.resume && G.fixture && G.fixture.season === franchise.season.id && G.fixture.game === g.id);
/* What the home screen's buttons do, and what it has to tell. */
export const act = {
  busy: () => busy,
  problem: () => problem,
  paused: isPaused,
  play: g => (isPaused(g) ? resumeGame() : playMine(franchise.season, g)),
  sim: g => simMine(franchise.season, g),
  toPlayoffs: () => run(() => simSeason(franchise.season)),
  stopping: () => toPost, // '' unless the rest of the regular season is being simulated
  stop() {
    toPost = 'stop';
    render();
  },
  rest: () => run(() => simRest(franchise.season, franchise.season.week)),
  nextYear() {
    G.resume = null;
    nextOffseason(franchise);
    saveFranchise(franchise);
    jump('hub');
  }
};

function begin(team) {
  G.resume = null; // a game set aside belongs to what is being replaced
  G.fixture = null;
  saveFranchise(newFranchise(team));
  openFranchise();
}
/* The two teams of a franchise game that was on when the page was replaced (main.js). */
export const franchiseTeams = (mine, theirs) => franchise && setTeams(mine, theirs, clubs(franchise));

/* ---------- the screens ---------- */

function welcome(host) {
  host.appendChild(
    box(
      'head',
      box(
        'htop',
        button('hm', '< BACK', () => showTitle('home')),
        el('h2', '', 'FRANCHISE')
      )
    )
  );
  if (loading) host.appendChild(el('div', 'busy', 'LOOKING FOR YOUR FRANCHISE...'));
  else
    host.append(
      el(
        'p',
        'small',
        'RUN ONE TEAM. GET UNDER THE SALARY CAP, SIGN FREE AGENTS, SET YOUR DEPTH CHART, THEN PLAY ' +
          WEEKS +
          ' GAMES. THE TOP THREE OF EACH CONFERENCE MAKE THE PLAYOFFS.'
      ),
      button('gold big', 'START A FRANCHISE', () => chooseTeams('franchise'))
    );
}
const PAGES = {
  hub: (host, f) => (f.season ? seasonHome(host, f) : offHome(host, f)),
  league: leaguePage,
  more: morePage,
  pay: teamPage,
  winter: changesPage,
  market: marketPage,
  draft: draftPage,
  picks: picksPage,
  coaches: coachesPage,
  coach: coachPage,
  player: playerPage,
  stats: statTables,
  leaders,
  awards: awardsPage,
  records: recordsPage
};

export function render() {
  const host = $('season'),
    f = franchise;
  host.textContent = '';
  host.classList.add('fran');
  if (f) PAGES[view.page](host, f);
  else welcome(host);
  drawPop(f);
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
  if (view.ask) {
    view.ask = null;
    render();
  } else if (view.page === 'hub') showTitle('home');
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
