/* Keeping the season between visits: the one in progress, and a record of each finished one. Each is written to the
   browser's storage at once and, where the page has a database, to the viewer's private space. The newer copy wins. */
import { openStore } from './store.js';

const CURRENT = 'pocketbowl.season',
  HISTORY = 'pocketbowl.history';

export let season = null, // the season in progress (or just finished), or null
  history = [], // finished seasons, oldest first
  loading = true,
  savedWhere = 'checking'; // 'checking', 'account', 'device' or 'none'
let savedAt = 0,
  db = null,
  root = '',
  listener = () => {},
  writing = Promise.resolve();

/* The database has its own rules about what a document may hold, so each record goes in as one string. */
const pack = (data, at) => ({ v: 1, savedAt: at, json: JSON.stringify(data) });
const unpack = doc => {
  try {
    return { data: JSON.parse(doc.json), savedAt: doc.savedAt || 0 };
  } catch (_) {
    return null;
  }
};
/* The first seasons were eight games long, kept one team's stats and did not say their length. They are cleared away. */
const outdated = s => !s.weeks;
const currentRef = () => db.doc(root + 'lists/season/current');
const historyRef = id => db.doc(root + 'lists/history/' + id);

function local(key, value) {
  try {
    if (value === undefined) return JSON.parse(localStorage.getItem(key));
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (_) {
    return value === undefined ? null : false;
  }
}

/* Writes go to the database one at a time, in order. */
function remote(write) {
  if (!db) return;
  writing = writing.then(async () => {
    try {
      await write();
      savedWhere = 'account';
    } catch (_) {
      savedWhere = 'device';
    }
    listener();
  });
}

export function saveSeason(s) {
  season = s;
  savedAt = Date.now();
  const kept = local(CURRENT, { savedAt, data: s });
  if (!db && savedWhere !== 'checking') savedWhere = kept ? 'device' : 'none';
  const doc = pack(s, savedAt); // as it stands now, whatever changes before the write goes out
  remote(() => currentRef().set(doc));
}

/* A finished season joins the record once. */
export function fileSeason(entry) {
  if (history.some(h => h.id === entry.id)) return;
  history = [...history, entry];
  local(HISTORY, history);
  const doc = pack(entry, Date.now());
  remote(() => historyRef(entry.id).set(doc));
}

export const nextNumber = () => Math.max(0, ...history.map(h => h.number), season ? season.number : 0) + 1;

const merge = (a, b) => [...new Map([...a, ...b].map(h => [h.id, h])).values()].sort((x, y) => x.number - y.number);

async function connect() {
  const store = await openStore();
  if (!store) return;
  const base = store.db;
  const path = store.root + '/';
  const [now, past] = await Promise.all([
    base.doc(path + 'lists/season/current').get(),
    base.collection(path + 'lists/history').get()
  ]);
  db = base;
  root = path;
  savedWhere = 'account';

  let theirs = now.exists ? unpack(now.data()) : null;
  if (theirs && outdated(theirs.data)) {
    theirs = null;
    remote(() => currentRef().delete());
  }
  if (theirs && theirs.savedAt > savedAt) {
    season = theirs.data;
    savedAt = theirs.savedAt;
    local(CURRENT, { savedAt, data: season });
  } else if (season && (!theirs || theirs.savedAt < savedAt)) {
    const doc = pack(season, savedAt);
    remote(() => currentRef().set(doc));
  }

  const everything = past.docs.map(d => unpack(d.data())).filter(Boolean),
    stored = everything.filter(h => !outdated(h.data));
  for (const h of everything) if (outdated(h.data)) remote(() => historyRef(h.data.id).delete());
  const known = new Set(stored.map(h => h.data.id));
  for (const h of history)
    if (!known.has(h.id)) {
      const doc = pack(h, Date.now());
      remote(() => historyRef(h.id).set(doc));
    }
  history = merge(
    history,
    stored.map(h => h.data)
  );
  local(HISTORY, history);
}

/* Called once at start-up. onChange is told whenever what is saved, or where, changes. */
export function loadSeason(onChange) {
  listener = onChange;
  const kept = local(CURRENT);
  if (kept && kept.data && !outdated(kept.data)) {
    season = kept.data;
    savedAt = kept.savedAt || 0;
  } else if (kept) local(CURRENT, null);
  history = (local(HISTORY) || []).filter(h => !outdated(h));
  let done = false;
  const settle = () => {
    if (done) return;
    done = true;
    loading = false;
    if (savedWhere === 'checking') savedWhere = local(HISTORY, history) ? 'device' : 'none';
    listener();
  };
  const late = setTimeout(settle, 8000); // the database can take a long time to say it is not there
  connect()
    .catch(() => {})
    .finally(() => {
      clearTimeout(late);
      if (done) listener();
      settle();
    });
}
