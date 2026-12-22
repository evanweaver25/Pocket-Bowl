/* The viewer's private space in the page's database, where there is one (on claude.ai). Saved ratings and saved seasons
   both live under it. Elsewhere this answers null, and the browser's own storage is all there is. */
let opened;
export function openStore() {
  return (
    opened ||
    (opened = (async () => {
      const claude = window.claude;
      if (!claude || !claude.use) return null;
      const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
      return db && user ? { db, root: 'data/users/' + (await user.id()) } : null;
    })())
  );
}
