/* Keeps the whole game on the phone. build.mjs fills in the list of files, each with its fingerprint, so a copy is only
   ever complete and from one version: a file that does not match fails the download, and the old copy carries on. */
const FILES = {
  "app/app.css": "sha256-YoxluIsagY6dEJr2LiOCCTzWqZDOegNxtC52kOWk7+Q=",
  "app/app.js": "sha256-A3fjLNyjFQTiG+xSTa0c59Oc8h+BGW2G+XjM3X6LINQ=",
  "app/fonts/OFL.txt": "sha256-cFlgwygaV2XswLWb1O18pZ7tFldIB2vC/D6P2/65RLA=",
  "app/fonts/press-start-2p.woff2": "sha256-QhRLl70pQupgbl2IBoTq4Pe+XIBL3Vex+qxajXaZrm4=",
  "app/icons/icon-180.png": "sha256-bCQSV4f6fYFh09uVQNalookvcgAeB7ad7izYNpAXJhk=",
  "app/icons/icon-192.png": "sha256-aYgnKCjf2aDirSQqrIqQnM7VNBnaXIaXBThJSz3q6hs=",
  "app/icons/icon-512.png": "sha256-RradKyqd2A9019hDLzeM8MzdN1LmUDCLKSmHQXNl+gw=",
  "app/icons/icon-maskable-512.png": "sha256-EAx+S/7dnQ+8ykm+A5MI6Asf70e8aj5vPNTbqNZBW1Y=",
  "app/saves.js": "sha256-vxJOyHRNsNjv/Z4mvYvbiMBESgaSxRhViRcXj7E6ImE=",
  "css/style.css": "sha256-Y/H5xhGem1zkyMLuUIiZ/SqgrRVn+Xr2s5q2Eb3k1VU=",
  "index.html": "sha256-w7qmwEl6GtpLj9vQcsYFNTxnefmsa2/SHbQBHenVHVI=",
  "js/ai.js": "sha256-x4WcbOlTZfhVWr4oZYR76ljGdzB612QafH6svaHna0g=",
  "js/ambience.js": "sha256-T7bu+VbfSTffbXetnSeVdXu1WjsyiLeqYxqKUVJZJ1c=",
  "js/archetypes.js": "sha256-UAgmL7s07l2/dBoqigEqbIz2j8OUw/NxIL7Dg5TfT5o=",
  "js/art.js": "sha256-zCR9eEmg/TC6gVJMjFvwFez4LLCJNfDDSsEAD7ZE8qY=",
  "js/awards-ui.js": "sha256-D0hTUn3JuP6OMUjE7Z8vhLo2nfoSD2pJoAM9SREnH9w=",
  "js/awards.js": "sha256-VDYAnnk/KP00Z6UPuzNbvbuh0t5QYBJEwSiDULvTObQ=",
  "js/badges.js": "sha256-Jnq5xX8O5z5IPY3sLGqjzQv+GkCo+Hj8uOrVsma1ZZE=",
  "js/blocking.js": "sha256-cxA4NeSfO7g04rfa07D2uCGS2P0bK1i1/sl8ZvBzaeg=",
  "js/calls.js": "sha256-k371av6ZhBeqkpT9tOftATjmTISz+/LM/NQMo1Mzr6M=",
  "js/camera.js": "sha256-Y+7r8f4kP3nuf3RoZmVWb5WkMuvBR5JMzgET+Jh/gUY=",
  "js/coach-ui.js": "sha256-cGR8STYbN05ic3vKRl1b0qQgzEMk7J4sTfMDXQOTCBs=",
  "js/coaches.js": "sha256-DD/aAZwB6+7f1lq/j/kDjiwvBBKVZWn0amSgfkjP5O0=",
  "js/coachfit.js": "sha256-vuKJnAgNjPEsvugoa3nB8Z+n536Jq4NygqaTYMwdrTc=",
  "js/constants.js": "sha256-QBXA4Ow0T2Quo+xYz9Pac0CvH6sFmH0xddWfmPlW5q8=",
  "js/coverage.js": "sha256-nYVFxtQEELhJvwW5lRJuUN0Obuk/VprxpvCkXDY5GLY=",
  "js/defcall-ui.js": "sha256-aTIK7syxui/AwpCebrLfFd6ZQxhrHSZgO79j6ogoAg8=",
  "js/defense.js": "sha256-ZUgWlMGpSdL3wvUtsjIwdq12bBz/NVZx844eUVHD2lg=",
  "js/draw-kick.js": "sha256-qQV5/jDryMMpDDtlnt99N8/ohtonjtlKBR7qm0/KSUg=",
  "js/franchise-store.js": "sha256-PBlImR+ZamOeF3LaWAgV2kRUTXCpm8uIb8Xx4AAruas=",
  "js/franchise.js": "sha256-fiMeLe3Go/+1HhFTwNLx8tiqk9/mDlnNnkyCgQM8MUI=",
  "js/game.js": "sha256-j25MD4LNyJis1JbBPcK66VDMzQCbbcDrVsadLIpoTHY=",
  "js/guide.js": "sha256-ocLuxsZMPaLieUhXYKIn0Qn0ADlML7iOBpspw6SDTQw=",
  "js/home-ui.js": "sha256-0wdg9aO2Qstaz3qsebxTkj4B2Da5h/bZYZvBWIRgYOo=",
  "js/huddle.js": "sha256-/DsWIZ9jsbyUktnYT9tBwuEWCB+rJXQQ9GxHiirrd5M=",
  "js/input.js": "sha256-IFyIsbaB43vBpElOvxdmx/2PRQt5nAAbZFUPY25Fa4c=",
  "js/kicking.js": "sha256-/0DbTcJAWTEWcpUNH19Ezieoen9zfTZWTmdJPNocIYI=",
  "js/lab.js": "sha256-iKaL1bM1buMMr+SvF4zB0d+r7PFJ/WlH8dlgxs7lyw4=",
  "js/main.js": "sha256-mR9c59kMAFnHZ1NyT8SIyMTU7Taxu/TrDfhEE7AP5sk=",
  "js/menu.js": "sha256-BRDsBb7j6J5nU6FvAl3hYG/L36XzT+BC/IHBrixtYSk=",
  "js/moments.js": "sha256-kmzsNWO+h45F6BmBIJ1E3UIjpqNuU+ODWMOItxxSrfY=",
  "js/moves.js": "sha256-KQ7YnXXhGPZZdYx41u+ZOaO01L+GrBMvNOTeyQucMVM=",
  "js/office-ui.js": "sha256-MMAGQ0FwTABQMItdYt6UfRnSKUOuy9f2C6O8YC4viNk=",
  "js/overall.js": "sha256-Ia+tXp9NoDw9HX4+q/FYdoT9XPT+coO6KacnRMjcHYo=",
  "js/parts-ui.js": "sha256-lYMi+Qbthgy4p3rVhYjb6BrHXX5bL5cO/UbrCwyqSoQ=",
  "js/passing.js": "sha256-DmooaOEfruvCPwXdGmSX745bZIf/XrN+pU7WBtSpNGM=",
  "js/people.js": "sha256-C8jFpkGLIUQBTayhmhShxD7lmPxIiYJWOV4VW/mrndU=",
  "js/playbook.js": "sha256-VlHDKJV5LLgEEzdIgeE64EcQg7CMrbvjq3Ea75LUU90=",
  "js/player-ui.js": "sha256-SVdXX7w7oxUru6I82HsGfjwdrDzGdi0MsV0rWU7x00A=",
  "js/players.js": "sha256-wUAYFK9PRIm1zYWEdueTliOAaZE0gt95Nng8xqvesJw=",
  "js/popfx.js": "sha256-aTvgDXKentKk+gWrFsSFehs4TT3gN/z1ZgYVkpWG7Vo=",
  "js/popups.js": "sha256-XmoFZc7dLuW/hx+h6DBO90WSQLW6cdSXg7itS4eV/Co=",
  "js/punt.js": "sha256-C06fSsj0XCTLSjxUuC88BLIwIbPNG2/NZqo/1f5EZyM=",
  "js/quicksim.js": "sha256-nwF+N/fXe5awRMcRGVE9UJzRL8Bc6NxlKk2S/UPYM28=",
  "js/render.js": "sha256-ztzl7RUC4OCUvW3+Yd6lDXgI8RV0KuTPWB9syCIZt9Q=",
  "js/report.js": "sha256-s6f49tY4GicYCk9plkWj3lqXKcKKiewYeKZZtwXo604=",
  "js/roster-ui.js": "sha256-iSbDf3tabUMicL0Y5oSrcKs1umzazu+2Z05UuNzbLyo=",
  "js/roster.js": "sha256-3IiVA7FZhy8PnPkPPHlirRAGADSRjnCAKOcpcf2hOSk=",
  "js/rules.js": "sha256-oknuFK6iWUbzGFjkD75c/RoHGXaHZZIKi5xxZP35xSc=",
  "js/scout.js": "sha256-H9HLhzTQ6g4lQWZR2O/6v63oa6BEgouDuxZdLu13Kyg=",
  "js/scramble.js": "sha256-GzgvGyc/S1GQKQbw3Ndia9CGJIQYy6l+KZaQmvo/dd8=",
  "js/season-stats.js": "sha256-BjyAVC2hKFu4HGmVIAbEIB9Mg2Nn5mKzJ2wYyVU65oQ=",
  "js/season-ui.js": "sha256-/HipepEUeAJnsMq3oSUk0tthz+M2Xnogns9sDazXSaQ=",
  "js/season.js": "sha256-dPlvYAF37BCbsLwgiT2SMHlnbISe2Mn7dOuAu8cWOcM=",
  "js/setup.js": "sha256-75Sx9/A/1sp7CmiQT6RhwdDz+TvKrqpGvLPyNNCx4pU=",
  "js/sim.js": "sha256-2kNla2cMyxTKYZzpnbgip+ccqxF5J+xVOTdLKRmwiQs=",
  "js/simdrive.js": "sha256-A13tV8yJZ10vl7ytP/dXNtP6ADjLwR+tBFYMB4bzb9Y=",
  "js/sky.js": "sha256-MTsN4lgrhuiGENZcHGa+ErJ1Ew/nFVjt37KsPjH2tkM=",
  "js/sound.js": "sha256-FzvMTV31+iJH/Bi+Lhn4+003kTXvJqozHk3tx8bAYmk=",
  "js/speed.js": "sha256-zOkk27ve1sBWGLfWDxxx9Z+3da13OXkjkWEStDOLI8I=",
  "js/state.js": "sha256-f5qicdnXqC+WYP3JLFUYuzK7UMMt+8Qpx0gIAEJDzyY=",
  "js/stats.js": "sha256-yV4AqwANI3Idku5c4ZU8JrFoPuz48OOxrChLi5i5yVY=",
  "js/store.js": "sha256-22BYwcQUn4KhRlDdFw5stkt2xkE82FcIE6/Cake6C+Y=",
  "js/teams-ui.js": "sha256-ZqEnpgjvOIagyurnFKDhrRx5X/gCDJFZj+PALN6QuQs=",
  "js/tips.js": "sha256-z/q/amaRMAXtrYw7wzITelN3/+uM9BH4WZCIbZ+wXVA=",
  "js/traits.js": "sha256-tcZtgKCxpiZz9lPDmitYea/InnwUqU1sbq6qt2p/geY=",
  "js/ui.js": "sha256-mMlRSMpZdbTY/TRECJQ7OLbROUSFgJQY60pQTfqC4Mo=",
  "js/userdef.js": "sha256-rWPuOjvVD6+AU/bwzh4RxLvYiuFnwpUQBj0m+KKpxbQ=",
  "js/view.js": "sha256-Ly6KJ0sjdmr5m8bV42LCUYC/FJUwzpivSo/zR0q7XOs=",
  "js/zoom.js": "sha256-5xsMrpAR64P1yw8mONW4LIG3uWrb/EGYAF8mi2pXfYA=",
  "manifest.webmanifest": "sha256-2hM+RYMQcrzvJTNmhgWcSN0gF5RAK+ggfouM1edT1kE="
};
const PREFIX = 'pocket-bowl-app-',
  CACHE = PREFIX + '1.26.2-0e8babfa8d',
  full = path => new URL(path, self.registration.scope).href;

self.addEventListener('install', e =>
  e.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      try {
        await Promise.all(
          Object.entries(FILES).map(async ([path, integrity]) => {
            const r = await fetch(full(path) + '?v=1.26.2-0e8babfa8d', { cache: 'reload', integrity });
            if (!r.ok) throw new Error(path);
            await cache.put(full(path), r);
          })
        );
      } catch (err) {
        await caches.delete(CACHE);
        throw err;
      }
    })()
  )
);

self.addEventListener('activate', e =>
  e.waitUntil(
    (async () => {
      for (const name of await caches.keys()) if (name.startsWith(PREFIX) && name !== CACHE) await caches.delete(name);
      await self.clients.claim();
    })()
  )
);

self.addEventListener('message', e => e.data === 'take over' && self.skipWaiting());

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url),
    root = self.registration.scope;
  if (e.request.method !== 'GET' || !url.href.startsWith(root)) return;
  const home = e.request.mode === 'navigate' && [root, root + 'index.html'].includes(url.origin + url.pathname);
  e.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      return (await cache.match(home ? full('index.html') : url.origin + url.pathname)) || fetch(e.request);
    })()
  );
});
