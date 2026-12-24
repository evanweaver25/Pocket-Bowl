/* How a coach suits a team: each habit he is known for, beside the men it leans on. */
import { passShares } from './coaches.js';

const mean = (men, k) => Math.round(men.reduce((n, p) => n + p[k], 0) / men.length),
  line = t => mean(t.ol, 'blk'),
  receivers = t => [...t.skill, ...t.bench].filter(p => p.pos === 'WR'),
  ends = t => [...t.skill, ...t.bench].filter(p => p.pos === 'TE'),
  at = (t, pos, n) => t.def.filter(p => p.pos === pos).slice(0, n),
  share = (c, sets) => sets.reduce((n, s) => n + (c.sets[s] || 0), 0) / Object.values(c.sets).reduce((a, b) => a + b),
  pct = v => Math.round(v * 100) + '%';

/* [has he the habit, how it reads, whom it leans on, their rating] */
const HABITS = [
  [c => c.run >= 0.58, c => 'RUNS ' + pct(c.run) + ' ON 1ST DOWN', 'LINE BLK', line],
  [c => c.run <= 0.42, c => 'PASSES ' + pct(1 - c.run) + ' ON 1ST DOWN', 'QB ACC', t => t.qb.acc],
  [c => passShares(c).DEEP >= 0.28, () => 'THROWS DEEP', 'QB STR', t => t.qb.str],
  [c => passShares(c).DEEP >= 0.28, () => 'THROWS DEEP', 'WR SPD', t => mean(receivers(t).slice(0, 3), 'spd')],
  [c => passShares(c).DEEP <= 0.12, () => 'THROWS SHORT', 'WR CTH', t => mean(receivers(t).slice(0, 3), 'cth')],
  [c => c.qbRun >= 0.18, () => 'RUNS THE QB', 'QB SPD', t => t.qb.spd],
  [
    c => share(c, ['4wr', '5wr']) >= 0.45,
    () => 'SPREADS THE FIELD',
    '3RD AND 4TH WR CTH',
    t => mean(receivers(t).slice(2, 4), 'cth')
  ],
  [c => share(c, ['2te']) >= 0.45, () => 'USES 2 TIGHT ENDS', 'TE BLK', t => mean(ends(t), 'blk')],
  [c => share(c, ['2te']) >= 0.45, () => 'USES 2 TIGHT ENDS', 'TE CTH', t => mean(ends(t), 'cth')],
  [c => c.man >= 0.65, c => 'PLAYS ' + pct(c.man) + ' MAN', 'CB COV', t => mean(at(t, 'CB', 3), 'cov')],
  [c => c.man <= 0.25, c => 'PLAYS ' + pct(1 - c.man) + ' ZONE', 'LB COV', t => mean(at(t, 'LB', 3), 'cov')],
  [c => c.man <= 0.25, c => 'PLAYS ' + pct(1 - c.man) + ' ZONE', 'S COV', t => mean(at(t, 'S', 2), 'cov')],
  [c => c.blitz >= 0.3, c => 'BLITZES ' + pct(c.blitz), 'LB PRS', t => mean(at(t, 'LB', 3), 'prs')],
  [c => c.blitz <= 0.1, () => 'SELDOM BLITZES', 'DL PRS', t => mean(at(t, 'DL', 4), 'prs')],
  [c => c.baseFront === '3-4', () => 'LINES UP IN A 3-4', '4 LB TKL', t => mean(at(t, 'LB', 4), 'tkl')]
];

/* What to look at before hiring him: [habit, whom it leans on, their rating]. */
export const fit = (coach, club) =>
  HABITS.filter(([has]) => has(coach)).map(([, says, who, rating]) => [says(coach), who, rating(club)]);

/* The coach of `list` whose habits lean most on what this team does better than the league. */
export function bestFit(list, club, league) {
  const score = c => {
    const mine = HABITS.filter(([has]) => has(c)).map(([, , , rating]) => rating),
      ahead = rating => rating(club) - league.reduce((n, t) => n + rating(t), 0) / league.length;
    return mine.reduce((n, r) => n + ahead(r), 0) / Math.max(1, mine.length);
  };
  return list.reduce((a, b) => (score(b) > score(a) ? b : a));
}
