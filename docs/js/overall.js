/* A player's overall rating (OVR): the plain average of the ratings that do the most for his position. It is worked out
   from his ratings as they stand, so changing one on the roster screen changes it at once. */
const LINE = ['blk', 'str'];
export const OVERALL = {
  QB: ['acc', 'str', 'awr'],
  RB: ['spd', 'juk', 'str'],
  WR: ['spd', 'cth', 'awr'],
  TE: ['cth', 'blk', 'spd'],
  LT: LINE,
  LG: LINE,
  C: LINE,
  RG: LINE,
  RT: LINE,
  DL: ['prs', 'str', 'tkl'],
  LB: ['tkl', 'cov', 'awr'],
  CB: ['cov', 'bsk', 'spd'],
  S: ['cov', 'bsk', 'tkl'],
  K: ['str', 'acc']
};
export const overall = p => {
  const parts = OVERALL[p.pos];
  return Math.round(parts.reduce((sum, k) => sum + p[k], 0) / parts.length);
};

/* How good he would be at another position. */
export const fit = (p, pos) => overall({ ...p, pos });

/* A team's overall: the average of its starters' OVR, eleven on each side (the quarterback, five receivers and backs and
   five linemen; four linemen, three linebackers, two corners and two safeties on defense). The kicker is left out. */
export const teamOverall = t => {
  const first = (pos, n) => t.def.filter(p => p.pos === pos).slice(0, n),
    starters = [t.qb, ...t.skill, ...t.ol, ...first('DL', 4), ...first('LB', 3), ...first('CB', 2), ...first('S', 2)];
  return Math.round(starters.reduce((sum, p) => sum + overall(p), 0) / starters.length);
};

/* Which of the five colors a rating is shown in: under 50, 50 to 65, 66 to 79, 80 to 89, 90 and up. */
export const tier = v => 'tier' + (v >= 90 ? 5 : v >= 80 ? 4 : v >= 66 ? 3 : v >= 50 ? 2 : 1);
