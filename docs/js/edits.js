/* The player's own changes to the ratings: applying them to the roster, and keeping them between visits.
   Where the page has a database (on claude.ai) they are saved to the viewer's private space, one record per player, under
   his permanent ID; the browser's own storage keeps a copy, and is all there is when the files are run elsewhere. */
import { measure } from './archetypes.js';
import { TEAMS } from './roster.js';
import { openStore } from './store.js';

const KEYS = ['spd', 'cth', 'blk', 'tkl', 'cov', 'bsk', 'juk', 'awr', 'prs', 'sta', 'str', 'acc'],
  VERSION = 3,
  CACHE = 'pocketbowl.roster.v3',
  BY_NAME = 'pocketbowl.roster.v2', // older copies, keyed by last name: read, never written
  BY_NAME_OLD = 'pocketbowl.roster'; // the same from before STR and ACC

export const everyone = team => {
  const t = TEAMS[team];
  return [t.qb, ...t.skill, ...t.bench, ...t.ol, t.k, ...t.def];
};
const all = Object.keys(TEAMS).flatMap(everyone),
  byId = new Map(all.map(p => [p.id, p])),
  byName = new Map(all.map(p => [p.name, p])); // only for reading records saved before players had IDs
const ORIGINAL = {}; // the ratings as shipped
measure(); // archetypes compare against these
for (const p of all) ORIGINAL[p.id] = Object.fromEntries(KEYS.filter(k => p[k] !== undefined).map(k => [k, p[k]]));
export const original = (p, k) => ORIGINAL[p.id][k];

let edits = {}; // id -> { stat: value }, only what differs from the original
const earlier = {}, // id -> what was saved for him before STR and ACC, kept beside the new record
  nameDoc = {}, // id -> his record under his last name, to be removed once he is saved under his ID
  touched = {}; // changes made since the page opened: these win over what the database says when it answers
let db = null,
  root = '',
  listener = () => {};
export let saved = 'checking'; // where changes are going: 'checking', 'account', 'device' or 'none'

/* Ratings saved before STR and ACC took over from THR, KPW and KAC, brought up to date. A passer's THR becomes both his
   STR and his ACC; a kicker's KPW his STR and his KAC his ACC. A passer's or kicker's old STR only ever decided
   fumbles, which no longer read it, so it is dropped rather than turned into arm or leg strength. */
export function upgrade(pos, stats) {
  const { thr, kpw, kac, str, ...out } = stats || {};
  if (pos === 'QB') {
    if (thr !== undefined) out.str = out.acc = thr;
  } else if (pos === 'K') {
    if (kpw !== undefined) out.str = kpw;
    if (kac !== undefined) out.acc = kac;
  } else if (str !== undefined) out.str = str;
  return out;
}
/* A copy keyed by last name, re-keyed by ID. */
const fromNames = (copy, old) =>
  Object.fromEntries(
    Object.entries(copy || {})
      .filter(([name]) => byName.has(name))
      .map(([name, stats]) => {
        const p = byName.get(name);
        return [p.id, old ? upgrade(p.pos, stats) : stats];
      })
  );

/* Stored data is only trusted as far as it names a real player, a real rating and a sensible number. */
function clean(id, stats) {
  const out = {};
  if (!byId.has(id) || !stats) return out;
  for (const k of KEYS) {
    const v = stats[k];
    if (Number.isInteger(v) && v >= 1 && v <= 100 && k in ORIGINAL[id] && v !== ORIGINAL[id][k]) out[k] = v;
  }
  return out;
}

function adopt(records) {
  edits = {};
  for (const [id, stats] of Object.entries(records || {})) {
    const c = clean(id, stats);
    if (Object.keys(c).length) edits[id] = c;
  }
  for (const [id, p] of byId) Object.assign(p, ORIGINAL[id], edits[id]);
}

function keepCopy() {
  try {
    localStorage.setItem(CACHE, JSON.stringify(edits));
    return true;
  } catch (_) {
    return false;
  }
}

const timers = {},
  writing = {};
/* One write at a time for each player, a moment after the last change. */
function save(id) {
  if (!db) return;
  clearTimeout(timers[id]);
  timers[id] = setTimeout(() => {
    writing[id] = (writing[id] || Promise.resolve()).then(async () => {
      try {
        const ref = db.doc(root + id);
        const before = earlier[id] && { before: earlier[id] };
        if (edits[id]) await ref.set({ id, stats: edits[id], v: VERSION, ...before });
        else await ref.delete();
        if (nameDoc[id]) {
          await db.doc(root + nameDoc[id]).delete();
          delete nameDoc[id];
        }
        saved = 'account';
      } catch (_) {
        saved = keepCopy() ? 'device' : 'none';
      }
      listener();
    });
  }, 400);
}

export function setStat(p, k, v) {
  v = Math.max(1, Math.min(100, Math.round(v)));
  (touched[p.id] || (touched[p.id] = {}))[k] = v;
  const e = { ...edits[p.id], [k]: v };
  if (v === ORIGINAL[p.id][k]) delete e[k];
  if (Object.keys(e).length) edits[p.id] = e;
  else delete edits[p.id];
  p[k] = v;
  if (!keepCopy() && !db && saved !== 'checking') saved = 'none';
  save(p.id);
}

export function resetPlayer(p) {
  for (const k in ORIGINAL[p.id]) if (p[k] !== ORIGINAL[p.id][k]) setStat(p, k, ORIGINAL[p.id][k]);
}

export const changedIds = () => Object.keys(edits);
export function resetAll() {
  for (const id of changedIds()) resetPlayer(byId.get(id));
}

/* What the database holds, as { id: stats }. A record under an ID wins over one still under the player's last name. */
function read(docs) {
  const records = {},
    named = {};
  for (const d of docs) {
    const data = d.data();
    if (!data) continue;
    if (byId.has(data.id)) {
      records[data.id] = data.stats;
      if (data.before) earlier[data.id] = data.before;
    } else if (byName.has(data.name)) {
      const p = byName.get(data.name),
        old = data.v !== 2;
      nameDoc[p.id] = data.name;
      named[p.id] = old ? upgrade(p.pos, data.stats) : data.stats;
      if (old || data.before) earlier[p.id] = old ? data.stats : data.before;
    }
  }
  return { ...named, ...records };
}

async function connect() {
  const store = await openStore();
  if (!store) return;
  const snap = await store.db.collection(store.root).get();
  // an empty answer from a cache does not mean nothing is stored: keep what we have then
  if (snap.docs.length || !(snap.metadata && snap.metadata.fromCache)) {
    const records = read(snap.docs);
    for (const id in touched) records[id] = { ...records[id], ...touched[id] };
    adopt(records);
    keepCopy();
  }
  db = store.db;
  root = store.root + '/';
  saved = 'account';
  for (const id in touched) save(id);
}

/* Called once at start-up. onChange is told whenever saved ratings arrive or the place they are saved changes. */
export function loadEdits(onChange) {
  listener = onChange;
  try {
    const stored = key => JSON.parse(localStorage.getItem(key));
    adopt(stored(CACHE) || (stored(BY_NAME) ? fromNames(stored(BY_NAME)) : fromNames(stored(BY_NAME_OLD), true)));
  } catch (_) {
    /* no storage here, or nothing readable in it */
  }
  const settle = () => {
    if (saved === 'checking') saved = keepCopy() ? 'device' : 'none';
    listener();
  };
  const late = setTimeout(settle, 10000); // the database can take a long time to say it is not there
  connect()
    .catch(() => {})
    .finally(() => {
      clearTimeout(late);
      settle();
    });
}
