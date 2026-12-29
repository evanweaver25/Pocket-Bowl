/* The season's awards: MVP (offense), DMVP (defense) and the two All-Pro teams, from regular season totals. No screen and no
   storage here: give it the players, their totals and the standings. */

import { didSomething } from './stats.js';

/* What a season's numbers are worth. */
const offenseScore = s =>
  (s.pyd || 0) / 25 +
  (s.ptd || 0) * 4 -
  (s.int || 0) * 2 +
  ((s.rsyd || 0) + (s.ryd || 0)) / 10 +
  ((s.rtd || 0) + (s.ctd || 0)) * 6 -
  (s.fum || 0) * 3;
const tackleScore = s =>
  (s.tkl || 0) / 2 + (s.sck || 0) * 5 + (s.int || 0) * 10 + (s.brk || 0) * 2 + (s.ff || 0) * 5 + (s.fr || 0) * 3;
const kickScore = s => (s.fgm || 0) * 4 - (s.fga || 0) + (s.xpm || 0) * 2 - (s.xpa || 0);

export const LOCK_POINTS = 3.5, // for each locked snap above the average share at his position
  LOCK_MIN = { CB: 150, S: 65 }; // coverage snaps to qualify; a safety is in far fewer
const QB_BOOST = 1.75; // quarterbacks' MVP scores, so that a great year can beat a great runner's
const OFFENSE = ['QB', 'RB', 'WR', 'TE'],
  DEFENSE = ['DL', 'LB', 'CB', 'S'],
  STARTERS = { QB: 8, SKILL: 40, DL: 32, LB: 32, CB: 32, S: 16 }; // in the league: who sets the average
// how many of each position make an All-Pro team; the best are the first team (AP-1), the next as many the second (AP-2)
const ALL_PRO = { QB: 1, RB: 1, WR: 2, TE: 1, K: 1, DL: 4, LB: 3, CB: 2, S: 2 };

export const lockPct = s => (s.cvr ? Math.round((100 * (s.lck || 0)) / s.cvr) : null);

/* `players` are { id, pos, team, ... }, `stats` their totals by id, `records` { team: { w, l } }. */
export function awards(players, stats, records) {
  const list = players.filter(p => didSomething(stats[p.id])).map(p => ({ p, s: stats[p.id] }));
  // cornerbacks and safeties are each measured against their own, safeties being counted as locked far more often
  const locked = {};
  for (const [pos, min] of Object.entries(LOCK_MIN)) {
    const men = list.filter(x => x.p.pos === pos && x.s.cvr >= min),
      share = men.reduce((n, x) => n + (x.s.lck || 0), 0) / (men.reduce((n, x) => n + x.s.cvr, 0) || 1);
    locked[pos] = { men, share };
  }
  for (const x of list) {
    const pos = x.p.pos;
    const l = locked[pos];
    x.bonus = l?.men.includes(x) ? Math.max(0, (x.s.lck || 0) - l.share * x.s.cvr) * LOCK_POINTS : 0;
    x.points = OFFENSE.includes(pos) ? offenseScore(x.s) : pos === 'K' ? kickScore(x.s) : tackleScore(x.s) + x.bonus;
  }
  // how far above the other starters in his role, in standard deviations, then what his team won
  const groups = {};
  for (const x of list)
    if (x.p.pos !== 'K') (groups[OFFENSE.includes(x.p.pos) && x.p.pos !== 'QB' ? 'SKILL' : x.p.pos] ||= []).push(x);
  for (const [name, group] of Object.entries(groups)) {
    const top = group
        .map(x => x.points)
        .sort((a, b) => b - a)
        .slice(0, STARTERS[name]),
      mean = top.reduce((n, v) => n + v, 0) / top.length,
      sd = Math.sqrt(top.reduce((n, v) => n + (v - mean) ** 2, 0) / top.length) || 1;
    for (const x of group) {
      const z = (x.points - mean) / sd,
        r = records[x.p.team] || { w: 0, l: 0 },
        winning = 0.7 + 0.6 * (r.w / (r.w + r.l || 1));
      x.score = z > 0 ? z * winning * (name === 'QB' ? QB_BOOST : 1) : z;
    }
  }
  const race = which =>
    list.filter(x => which.includes(x.p.pos)).sort((a, b) => b.score - a.score || b.points - a.points);
  return {
    mvp: race(OFFENSE).slice(0, 5),
    dmvp: race(DEFENSE).slice(0, 5),
    allPro: Object.entries(ALL_PRO).flatMap(([pos, n]) =>
      list
        .filter(x => x.p.pos === pos)
        .sort((a, b) => b.points - a.points)
        .slice(0, 2 * n)
        .map((x, i) => ({ ...x, prize: i < n ? 'AP-1' : 'AP-2' }))
    )
  };
}
