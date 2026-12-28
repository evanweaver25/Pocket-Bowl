/* The game so far of the man in the player panel: a small label and one line of numbers under his ratings. */
export const DEFENSE = ['DL', 'LB', 'CB', 'S'];

/* [label, numbers] pairs from his stats, `s` (undefined until he has some). Linemen and kickers have none. A running back's
   catches, and a quarterback's or a receiver's carries, get their own line once there is one. */
export function statLines(p, s = {}) {
  const n = key => s[key] || 0,
    line = (label, ...keys) => [label, keys.map(n).join('-')];
  if (DEFENSE.includes(p.pos)) return [line('TKL-SCK-INT', 'tkl', 'sck', 'int')];
  const carries = line('CAR-YDS-TD', 'rush', 'rsyd', 'rtd'),
    catches = line('REC-YDS-TD', 'rec', 'ryd', 'ctd'),
    ran = n('rush') ? [carries] : [];
  if (p.pos === 'QB') return [['C/A-YDS-TD', n('cmp') + '/' + line('', 'att', 'pyd', 'ptd')[1]], ...ran];
  if (p.pos === 'RB') return n('rec') ? [carries, catches] : [carries];
  if (p.pos === 'WR' || p.pos === 'TE') return [catches, ...ran];
  return [];
}
