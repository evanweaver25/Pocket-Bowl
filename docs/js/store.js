/* Where things are kept between visits. The browser's own storage, on this device: both answer quietly where there is none. */
export function recall(key) {
  try {
    return localStorage.getItem(key);
  } catch (_) {
    return null;
  }
}
export function remember(key, text) {
  try {
    localStorage.setItem(key, text);
    return true;
  } catch (_) {
    return false;
  }
}
export function forget(key) {
  try {
    localStorage.removeItem(key);
  } catch (_) {}
}
/* The same for what was kept as JSON; null if it cannot be read. */
export function recallJson(key) {
  try {
    return JSON.parse(recall(key));
  } catch (_) {
    return null;
  }
}

/* The viewer's private space in the page's database, where there is one (on claude.ai). The franchise
   lives under it. Elsewhere this answers null, and the browser's own storage is all there is. */
let opened;
export function openStore() {
  return (
    opened ||
    (opened = (async () => {
      const claude = window.claude;
      if (!claude || !claude.use) return null;
      const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]);
      return db && user ? { db, root: 'data/users/' + (await user.id()) } : null;
    })())
  );
}
