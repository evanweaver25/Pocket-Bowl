/* What this phone keeps for the game, as one file: reading it all out, checking a file, and putting one back.
   The game itself does the saving (js/edits.js, js/season-store.js); these are its own keys. */
const ROSTER = 'pocketbowl.roster.v3',
  SEASON = 'pocketbowl.season',
  HISTORY = 'pocketbowl.history',
  OPTIONS = ['pocketbowl.sound', 'pocket-bowl-zoom', 'pocket-bowl-speed', 'pocket-bowl-opp-art', 'pocket-bowl-types'],
  UNDO = 'pocketbowl.undo'; // what was here before the last restore
const PROGRESS = [ROSTER, SEASON, HISTORY],
  KEYS = [...PROGRESS, ...OPTIONS];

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
  Number.isInteger(s.number) &&
  Number.isInteger(s.weeks) &&
  Number.isInteger(s.week) &&
  Array.isArray(s.order) &&
  Array.isArray(s.games) &&
  s.games.length > 0 &&
  s.games.every(g => isObject(g) && typeof g.a === 'string' && typeof g.b === 'string' && Number.isInteger(g.week)) &&
  isObject(s.stats) &&
  isObject(s.post) &&
  isObject(s.logs);
const GOOD = {
  [ROSTER]: v => isObject(v) && Object.values(v).every(isObject),
  [SEASON]: v => v === null || (isObject(v) && (v.data === null || goodSeason(v.data))),
  [HISTORY]: v =>
    Array.isArray(v) && v.every(h => isObject(h) && typeof h.id === 'string' && Number.isInteger(h.number) && !!h.weeks)
};

/* The saves in a backup file's text. Throws, in words for the player, when it is not one that can be used. */
export function unpack(text) {
  const file = parse(text);
  if (!isObject(file) || file.app !== 'pocket-bowl' || !isObject(file.saves))
    throw new Error('THAT IS NOT A POCKET BOWL BACKUP.');
  if (file.format !== 1) throw new Error('THAT BACKUP IS FROM A NEWER VERSION. UPDATE THE GAME FIRST.');
  const saves = {};
  for (const k of KEYS) {
    const v = file.saves[k];
    if (v === undefined) continue;
    if (typeof v !== 'string' || (GOOD[k] && !GOOD[k](parse(v))))
      throw new Error('THAT BACKUP IS DAMAGED. NOTHING WAS CHANGED.');
    saves[k] = v;
  }
  return { saves, savedAt: file.savedAt };
}

/* In a few words, what a set of saves holds. */
export function describe(saves) {
  const s = parse(saves[SEASON] || 'null'),
    past = (parse(saves[HISTORY] || '[]') || []).length,
    players = Object.keys(parse(saves[ROSTER] || '{}') || {}).length,
    d = s && s.data,
    season = !d
      ? 'NO SEASON'
      : 'SEASON ' + d.number + ' (' + d.team.toUpperCase() + ', ' + (d.champion ? 'FINISHED' : 'WEEK ' + d.week) + ')';
  return season + ', ' + past + ' PAST, ' + players + ' EDITED PLAYER' + (players === 1 ? '' : 'S');
}

function put(saves) {
  for (const k of KEYS) {
    if (saves[k] !== undefined) localStorage.setItem(k, saves[k]);
    else if (PROGRESS.includes(k)) localStorage.removeItem(k); // a restore is the whole of your progress, not a mix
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

export const undoable = () => parse(localStorage.getItem(UNDO) || 'null') || null;
export function undo() {
  const before = undoable();
  if (before) restore(before);
}
