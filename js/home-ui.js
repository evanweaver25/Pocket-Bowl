/* The franchise between games: its home screen, the league and the rest. */
import { btn, el } from './constants.js';
import { clubs } from './franchise.js';
import { savedWhere } from './franchise-store.js';
import { pop } from './deal-ui.js';
import { banner, navRow, top } from './office-ui.js';
import { box, cells, kit, rated } from './parts-ui.js';
import {
  ROUNDS,
  THROUGH,
  finish,
  gamesIn,
  inPlayoffs,
  isDone,
  isOut,
  lastGame,
  myGame,
  opponent,
  plays,
  roundOf,
  scoreFor,
  standings,
  winner
} from './season.js';
import { freshLines } from './records.js';
import { TEAMS } from './roster.js';
import { act, button, go, name } from './season-ui.js';
import { summary } from './teams-ui.js';
import { showTitle } from './ui.js';

const stage = (s, week) => ROUNDS[roundOf(s, week)] || 'WEEK ' + week + ' OF ' + s.weeks;
/* A final score, the winner first. */
function score(g) {
  const w = winner(g),
    [a, b] = scoreFor(g, w);
  return name(w) + ' ' + a + ', ' + name(opponent(g, w)) + ' ' + b;
}
function lastLine(s) {
  const g = lastGame(s);
  if (!g) return el('p', '', 'NONE YET');
  const won = winner(g) === s.team;
  return box('lastg', el('b', won ? 'tier4' : 'tier1', won ? 'WON' : 'LOST'), el('span', '', score(g)));
}
function matchup(f, id) {
  const mine = summary(clubs(f)[f.team]),
    cols = '1fr repeat(4,minmax(0,1fr))',
    line = (label, t) => cells('', cols, [label, ...Object.values(t).map(rated)]);
  return box(
    'list match',
    cells('h', cols, ['', ...Object.keys(mine)]),
    line('YOU', mine),
    line('THEM', summary(clubs(f)[id]))
  );
}
function gameCard(f) {
  const s = f.season,
    g = myGame(s);
  if (act.busy()) {
    const season = act.stopping(),
      me = season && standings(s).find(x => x.team === s.team),
      stop = season && btn('gold2', season === 'stop' ? 'STOPPING AFTER THIS WEEK' : 'STOP', act.stop);
    if (stop) stop.disabled = season === 'stop';
    return box(
      'card do',
      season ? el('small', '', stage(s, s.week) + ' - YOU ARE ' + me.w + '-' + me.l) : null,
      el('h1', '', 'SIMMING'),
      el('p', '', act.busy()),
      stop ? box('acts', stop) : null
    );
  }
  if (s.champion)
    return kit(
      box(
        'card do kit',
        el('small', '', 'YEAR ' + s.number + ' CHAMPIONS'),
        el('h1', '', name(s.champion)),
        el('p', '', 'YOU: ' + finish(s)),
        box('acts', button('gold big', 'ON TO YEAR ' + (s.number + 1), act.nextYear))
      ),
      s.champion
    );
  if (!g)
    return box(
      'card do',
      el('h1', '', isOut(s) ? 'YOUR SEASON IS OVER' : 'A WEEK OFF'),
      isOut(s) ? null : el('p', '', 'FIRST PLACE GOES STRAIGHT TO THE CONFERENCE FINAL.'),
      act.problem() ? el('p', 'tier1', act.problem()) : null,
      box('acts', button('gold big', isOut(s) ? 'SIM THE REST' : 'SIM THE ' + stage(s, s.week), act.rest))
    );
  const id = opponent(g, s.team),
    r = standings(s).find(x => x.team === id);
  return kit(
    box(
      'card do kit',
      el('small', '', stage(s, g.week)),
      el('h1', '', 'VS ' + name(id) + ' ' + r.w + '-' + r.l),
      matchup(f, id),
      act.problem() ? el('p', 'tier1', act.problem()) : null,
      box(
        'acts',
        button('gold big', act.paused(g) ? 'RESUME GAME' : 'PLAY GAME', () => act.play(g)),
        button('gold2', 'SIM GAME', () => act.sim(g))
      ),
      inPlayoffs(s, g) ? null : box('acts', button('gold2', 'SIM TO PLAYOFFS', act.toPlayoffs))
    ),
    id
  );
}
/* A conference's standings, with a line under those who make the playoffs. */
function table(f, conf, brief) {
  const s = f.season,
    cols = brief ? '5cqh minmax(0,1fr) 13cqh 10cqh' : '5cqh minmax(0,1fr) 13cqh 9cqh 10cqh',
    t = box('list stand', cells('h', cols, ['#', conf, 'W-L', ...(brief ? [] : ['PTS']), '+/-']));
  standings(s, s.conferences[conf]).forEach((r, i) => {
    const d = (r.pf > r.pa ? '+' : '') + (r.pf - r.pa);
    t.appendChild(
      cells((r.team === s.team ? 'mine' : '') + (i === THROUGH - 1 ? ' line' : ''), cols, [
        i + 1,
        name(r.team),
        r.w + '-' + r.l,
        ...(brief ? [] : [r.pf]),
        d
      ])
    );
  });
  return t;
}
export function seasonHome(host, f) {
  host.append(
    banner(f, 'YEAR ' + f.season.number),
    box(
      'two grow',
      box(
        'col',
        gameCard(f),
        box('card slim', el('h3', '', 'LAST GAME'), lastLine(f.season), ...freshLines(f).map(t => el('p', 'record', t)))
      ),
      box('card', table(f, TEAMS[f.team].conf, true))
    ),
    navRow()
  );
}

/* ---------- league and more ---------- */

export function leaguePage(host, f) {
  const s = f.season;
  if (!s) {
    top(host, f, 'LEAGUE', {
      also: box(
        'pick',
        button('', 'RECORDS', () => go('records'))
      )
    });
    host.append(box('card', el('h3', '', 'PAST YEARS'), years(f)));
    return;
  }
  top(host, f, 'LEAGUE', {
    also: box(
      'pick',
      button('', 'LEADERS', () => go('leaders')),
      button('', 'ALL STATS', () => go('stats')),
      button('', 'RECORDS', () => go('records')),
      s.seeds ? button('', 'AWARDS', () => go('awards')) : null
    )
  });
  const done = Math.max(0, ...s.games.filter(x => isDone(x) && !inPlayoffs(s, x)).map(x => x.week)),
    line = g => {
      const mine = plays(g, s.team) ? 'gold' : '';
      if (!isDone(g)) return el('p', mine, name(g.a) + ' VS ' + name(g.b));
      return el('p', mine, score(g));
    },
    post = s.games.filter(x => inPlayoffs(s, x)),
    ahead = !post.length && done && done < s.week;
  host.append(
    box(
      'two',
      box('card stands', ...Object.keys(s.conferences).map(c => table(f, c))),
      box(
        'card games',
        ...(post.length ? [...new Set(post.map(x => x.week))].reverse() : ahead ? [done, s.week] : [done || 1]).flatMap(
          week => [el('h3', '', ROUNDS[roundOf(s, week)] || 'WEEK ' + week), ...gamesIn(s, week).map(line)]
        )
      )
    )
  );
}
function years(f) {
  const cols = '12cqh 1fr 16cqh 1fr',
    past = box('list', cells('h', cols, ['YEAR', 'CHAMPIONS', 'YOU', '']));
  for (const y of [...(f.years || [])].reverse())
    past.appendChild(cells('', cols, [y.year, name(y.champion), y.w + '-' + y.l, y.finish]));
  return f.years?.length ? past : el('p', '', 'THIS IS YOUR FIRST YEAR.');
}
const KEPT = {
  account: 'SAVED TO YOUR ACCOUNT.',
  device: 'SAVED ON THIS DEVICE.',
  none: 'THIS BROWSER CANNOT SAVE: THE FRANCHISE LASTS UNTIL YOU CLOSE THE GAME.'
};
export function morePage(host, f) {
  top(host, f, 'MORE');
  host.append(
    box(
      'two',
      button('', 'MAIN MENU', () => showTitle('home')),
      button('danger', 'ERASE AND START OVER', () => pop({ kind: 'erase' }))
    ),
    box('card', el('h3', '', 'PAST YEARS'), years(f)),
    el('p', 'small', KEPT[savedWhere] || '')
  );
}
