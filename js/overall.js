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
