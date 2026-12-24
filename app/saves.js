/* What this phone keeps for the game, as one file: reading it all out, checking a file, and putting one back.
   The game itself does the saving (js/franchise-store.js and the menu switches); these are its own keys. */
const FRANCHISE = 'pocketbowl.franchise',
  RETIRED = ['pocketbowl.season', 'pocketbowl.history'], // season mode's, in backups from before franchises
  OPTIONS = ['pocketbowl.sound', 'pocket-bowl-zoom', 'pocket-bowl-speed', 'pocket-bowl-opp-art', 'pocket-bowl-types'],
  UNDO = 'pocketbowl.undo'; // what was here before the last restore
const KEYS = [FRANCHISE, ...OPTIONS];
const outdated = saves => !saves[FRANCHISE] && RETIRED.some(k => saves[k] !== undefined);

const isObject = v => !!v && typeof v === 'object' && !Array.isArray(v);
const parse = text => {
  try {
    return JSON.parse(text);
  } catch (_) {
    return undefined;
  }
};

/* Every saved thing by its key, as the text the game stored. */
export function collect() {
  const saves = {};
  for (const k of KEYS) {
    const v = localStorage.getItem(k);
    if (v !== null) saves[k] = v;
  }
  return saves;
}

export const pack = version =>
  JSON.stringify(
    { app: 'pocket-bowl', format: 1, version, savedAt: new Date().toISOString(), saves: collect() },
    null,
    1
  );

const goodSeason = s =>
  isObject(s) &&
  typeof s.id === 'string' &&
  typeof s.team === 'string' &&
  Number.isInteger(s.weeks) &&
  Number.isInteger(s.week) &&
  Array.isArray(s.games) &&
  s.games.length > 0 &&
  s.games.every(g => isObject(g) && typeof g.a === 'string' && typeof g.b === 'string' && Number.isInteger(g.week)) &&
  isObject(s.stats) &&
  isObject(s.post) &&
  isObject(s.logs);
const goodFranchise = f =>
  isObject(f) &&
  typeof f.id === 'string' &&
  typeof f.phase === 'string' &&
  Number.isInteger(f.year) &&
  isObject(f.players) &&
  isObject(f.bills) &&
  isObject(f.depth) &&
  isObject(f.depth[f.team]) &&
  Object.values(f.depth).every(t => Object.values(t).every(ids => ids.every(id => isObject(f.players[id])))) &&
  (f.season === null || goodSeason(f.season));
const good = v => isObject(v) && (v.data === null || goodFranchise(v.data));

/* The saves in a backup file's text. Throws, in words for the player, when it is not one that can be used. */
export function unpack(text) {
  const file = parse(text);
  if (!isObject(file) || file.app !== 'pocket-bowl' || !isObject(file.saves))
    throw new Error('THAT IS NOT A POCKET BOWL BACKUP.');
  if (file.format !== 1) throw new Error('THAT BACKUP IS FROM A NEWER VERSION. UPDATE THE GAME FIRST.');
  if (outdated(file.saves)) throw new Error('THAT BACKUP IS FROM THE OLD SEASON MODE. NOTHING WAS CHANGED.');
  const saves = {};
  for (const k of KEYS) {
    const v = file.saves[k];
    if (v === undefined) continue;
    if (typeof v !== 'string' || (k === FRANCHISE && !good(parse(v))))
      throw new Error('THAT BACKUP IS DAMAGED. NOTHING WAS CHANGED.');
    saves[k] = v;
  }
  return { saves, savedAt: file.savedAt };
}

/* In a few words, what a set of saves holds. */
export function describe(saves) {
  const f = parse(saves[FRANCHISE] || 'null')?.data;
  if (!f) return 'NO FRANCHISE';
  const s = f.season,
    when = !s ? 'OFFSEASON' : s.champion ? 'FINISHED' : 'WEEK ' + s.week;
  return 'FRANCHISE (' + f.team.toUpperCase() + ', YEAR ' + f.year + ', ' + when + ')';
}

function put(saves) {
  for (const k of KEYS) {
    if (saves[k] !== undefined) localStorage.setItem(k, saves[k]);
    else if (k === FRANCHISE) localStorage.removeItem(k); // a restore is the whole of your progress, not a mix
  }
}

/* Replace what is here, keeping it aside so that it can be undone. If the phone runs out of room, nothing changes. */
export function restore(saves) {
  const before = collect();
  localStorage.removeItem(UNDO);
  try {
    put(saves);
    localStorage.setItem(UNDO, JSON.stringify(before));
  } catch (_) {
    for (const k of KEYS) localStorage.removeItem(k);
    put(before);
    throw new Error('NOT ENOUGH ROOM ON THIS PHONE. NOTHING WAS CHANGED.');
  }
}

export function undoable() {
  const before = parse(localStorage.getItem(UNDO) || 'null');
  return before && !outdated(before) ? before : null;
}
export function undo() {
  const before = undoable();
  if (before) restore(before);
}
