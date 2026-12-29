/* Keeping the franchise between visits. There is one, written to the browser's storage at once and, where the page has a
   database, to the viewer's private space. The newer copy wins, and one from an older version
   of the game (VERSION) is erased wherever it is found. */
import { VERSION } from './franchise.js';
import { forget, openStore, recallJson, remember } from './store.js';

const KEY = 'pocketbowl.franchise',
  RETIRED = ['pocketbowl.season', 'pocketbowl.history']; // season mode, which this replaced

export let franchise = null, // or none yet
  loading = true,
  savedWhere = 'checking'; // 'checking', 'account', 'device' or 'none'
let savedAt = 0,
  doc = null, // its record in the database
  waiting = null, // what to write there next
  writing = false,
  listener = () => {};

/* A record in the database may hold 256 KB and a franchise in midseason is larger, so it goes in compressed. */
const through = (data, stream) => new Response(new Blob([data]).stream().pipeThrough(stream));
async function pack(text) {
  if (!window.CompressionStream) return { json: text };
  const bytes = new Uint8Array(await through(text, new CompressionStream('gzip')).arrayBuffer());
  let raw = '';
  for (const b of bytes) raw += String.fromCharCode(b);
  return { gz: btoa(raw) };
}
async function unpack({ gz, json }) {
  if (!gz) return JSON.parse(json);
  const bytes = Uint8Array.from(atob(gz), c => c.charCodeAt(0));
  return through(bytes, new DecompressionStream('gzip')).json();
}

const local = () => remember(KEY, JSON.stringify({ savedAt, data: franchise }));

/* One write at a time; of those that come in meanwhile only the latest matters. */
async function send() {
  if (!doc || !franchise) return;
  waiting = { savedAt, text: JSON.stringify(franchise) };
  if (writing) return;
  writing = true;
  while (waiting) {
    const { text, savedAt } = waiting;
    waiting = null;
    try {
      await doc.set({ v: 1, savedAt, ...(await pack(text)) });
      savedWhere = 'account';
    } catch (_) {
      savedWhere = 'device';
    }
  }
  writing = false;
  listener();
}

export function saveFranchise(f) {
  franchise = f;
  savedAt = Date.now();
  const kept = local();
  if (!doc && savedWhere !== 'checking') savedWhere = kept ? 'device' : 'none';
  send();
}

async function connect() {
  const store = await openStore();
  if (!store) return;
  const lists = store.root + '/lists/',
    mine = store.db.doc(lists + 'franchise/current'),
    snap = await mine.get(),
    theirs = snap.exists ? snap.data() : null;
  let current = null;
  if (theirs) {
    current = await unpack(theirs);
    if (current?.v !== VERSION) {
      current = null;
      await mine.delete();
    }
  }
  if (current && theirs.savedAt > savedAt) {
    franchise = current;
    savedAt = theirs.savedAt;
    local();
  }
  doc = mine;
  savedWhere = 'account';
  if (franchise && (!current || theirs.savedAt < savedAt)) send();
  // what season mode left there
  const old = await store.db.collection(lists + 'history').get();
  for (const d of old.docs) await store.db.doc(lists + 'history/' + d.id).delete();
  await store.db.doc(lists + 'season/current').delete();
}

/* Called once at start-up. onChange is told whenever what is saved, or where, changes. */
export function loadFranchise(onChange) {
  listener = onChange;
  for (const key of RETIRED) forget(key);
  const kept = recallJson(KEY);
  if (kept?.data && kept.data.v !== VERSION) forget(KEY);
  else if (kept?.data) {
    franchise = kept.data;
    savedAt = kept.savedAt || 0;
  }
  const settle = () => {
    if (loading && savedWhere === 'checking') savedWhere = local() ? 'device' : 'none';
    loading = false;
    listener();
  };
  const late = setTimeout(settle, 8000); // the database can take a long time to say it is not there
  connect()
    .catch(() => {})
    .finally(() => {
      clearTimeout(late);
      settle();
    });
}
