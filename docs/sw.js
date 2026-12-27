/* Keeps the whole game on the phone. build.mjs fills in the list of files, each with its fingerprint, so a copy is only
   ever complete and from one version: a file that does not match fails the download, and the old copy carries on. */
const FILES = {
  "app/app.css": "sha256-YoxluIsagY6dEJr2LiOCCTzWqZDOegNxtC52kOWk7+Q=",
  "app/app.js": "sha256-yollnAB0jHmoAclrmQjA9Arok3dXdDdu77RNCsebOOE=",
  "app/fonts/OFL.txt": "sha256-cFlgwygaV2XswLWb1O18pZ7tFldIB2vC/D6P2/65RLA=",
  "app/fonts/press-start-2p.woff2": "sha256-QhRLl70pQupgbl2IBoTq4Pe+XIBL3Vex+qxajXaZrm4=",
  "app/icons/icon-180.png": "sha256-bCQSV4f6fYFh09uVQNalookvcgAeB7ad7izYNpAXJhk=",
  "app/icons/icon-192.png": "sha256-aYgnKCjf2aDirSQqrIqQnM7VNBnaXIaXBThJSz3q6hs=",
  "app/icons/icon-512.png": "sha256-RradKyqd2A9019hDLzeM8MzdN1LmUDCLKSmHQXNl+gw=",
  "app/icons/icon-maskable-512.png": "sha256-EAx+S/7dnQ+8ykm+A5MI6Asf70e8aj5vPNTbqNZBW1Y=",
  "app/saves.js": "sha256-vxJOyHRNsNjv/Z4mvYvbiMBESgaSxRhViRcXj7E6ImE=",
  "css/style.css": "sha256-bkJ7+rTgNAgcI1dJdNQWx9Jsb4XGXT9dwvGFrOrtCjU=",
  "index.html": "sha256-mqc0WxpFwo+/niaOXv0FHltLio+b5YHWCjVue9M093A=",
  "js/adapt.js": "sha256-pb9q1SUR27O3mdOlWH1BCZ1wQC6NUvYMAtlP8NAzTpc=",
  "js/ai.js": "sha256-W8+AJX7cWfkLcp+KMb+2L0jbOuk7t6Zn+JyNHBDtsWU=",
  "js/ambience.js": "sha256-T7bu+VbfSTffbXetnSeVdXu1WjsyiLeqYxqKUVJZJ1c=",
  "js/archetypes.js": "sha256-a/Pu7dT3aW7yYrFieoycuuGdJylHus/8VbcD/ES5YxU=",
  "js/art.js": "sha256-iKM8eExeXcaL5VcE76v2iqseHQFswjIeH5X/qqw16Zw=",
  "js/awards-ui.js": "sha256-D0hTUn3JuP6OMUjE7Z8vhLo2nfoSD2pJoAM9SREnH9w=",
  "js/awards.js": "sha256-VDYAnnk/KP00Z6UPuzNbvbuh0t5QYBJEwSiDULvTObQ=",
  "js/badges.js": "sha256-6auJ1ub86xp4O3ZXZTFmg/rXfdaEmjjS1D5O7DOQhF0=",
  "js/blocking.js": "sha256-g4da/whTm1tWbwhjK/Guel/W0i9xwJb8CDYhpjlgjI8=",
  "js/bodies.js": "sha256-daz9TzmI7ONnyCGYLyPoCcZkfXvDrKTvuNAICCn9DIY=",
  "js/calls.js": "sha256-lK+/xpAoiDMw4qLMkrPUIOYpIp0qqMjJkNM9pE03qQM=",
  "js/camera.js": "sha256-Y+7r8f4kP3nuf3RoZmVWb5WkMuvBR5JMzgET+Jh/gUY=",
  "js/catching.js": "sha256-Eh51iIHLd8osTLOJZ1kF4xVa9B4nvQ2okj7h8kCVDuA=",
  "js/coach-ui.js": "sha256-BPpH82AOoDA5FGtD1HsIPpT/9uK1AZ3vvW22z5cN2go=",
  "js/coaches.js": "sha256-qPga4DkuVHC9l3uQGlxTutbGI6hBTKT6v1UVcpJhT9w=",
  "js/coachfit.js": "sha256-vuKJnAgNjPEsvugoa3nB8Z+n536Jq4NygqaTYMwdrTc=",
  "js/constants.js": "sha256-QBXA4Ow0T2Quo+xYz9Pac0CvH6sFmH0xddWfmPlW5q8=",
  "js/coverage.js": "sha256-80YDxxXwX2ayFDDPtFYm+V534DzigDvf6KtohbO0Al0=",
  "js/deal-ui.js": "sha256-xXOEYVkNIOtHwd7gKfLC0F8qWDB+28dL4oYguVFIBPs=",
  "js/defcall-ui.js": "sha256-InjXF9NqgGXXqIb1BQs+QibSuzKJdlsRl4l4ntNNolk=",
  "js/defense.js": "sha256-fTpKjwG2caF7bdjXU5Sm2NdFKp3ioOZgZ4eWcTK2d3w=",
  "js/draw-kick.js": "sha256-Ik7CC3AgBO/x6PewuQB4RX+RkAyQqDjBmjShxCAl/dI=",
  "js/fallen.js": "sha256-hf6tMC7O0iorFro+EwGmhYdY6T/AtMwedPz/fImOu80=",
  "js/franchise-store.js": "sha256-cch+O4iczv0LVjFN1tUR5Wr7RmOXAdmHjodKq86Mo0o=",
  "js/franchise.js": "sha256-y4mMorrSL/LJZTWGe1vDt1pKAsCWKtO7BXkuRV23F1Q=",
  "js/game.js": "sha256-3IrB5BjaTX07RNDAGl6CjcRDmZC367vynshRHahhRdg=",
  "js/guide.js": "sha256-FvZ5SrqL/pLfkYcf08RU6lyapBHvJv6zSJgWqld5oDg=",
  "js/home-ui.js": "sha256-HIx/Mp9QDqrj8Bplala1I7IRMg04wG9J6QClka8J13o=",
  "js/hot.js": "sha256-BLtHGbvFDnQJ0iYNBqXOGAE8dB0JJ0b+xCP42QlTzLE=",
  "js/huddle.js": "sha256-/DsWIZ9jsbyUktnYT9tBwuEWCB+rJXQQ9GxHiirrd5M=",
  "js/input.js": "sha256-l1y2wep1L/O1JxX9a8LZL9AOgCSKd05nVaFMEpoIYPw=",
  "js/jobs.js": "sha256-Ax37ThB+0W4c4uxPspcTlHQT5v52eH0m8AepaHDBjqY=",
  "js/jump.js": "sha256-VbmYpUlhNullEMuz4YEfomu7PxTe+bi689fhMYj5G6A=",
  "js/keyboard.js": "sha256-qYQR+BJdio4IJ2lvqaETB7YpU6Cs9C2/FGtXsxLvXYY=",
  "js/kicking.js": "sha256-W60Ykr/1bqnkwfK7aj3B8NR01G29rlKg+vprTOM1mjA=",
  "js/lab.js": "sha256-YTIfYze5HwPYL0QiVF7ngIKfw1FDD1efLnp6t6qPMPs=",
  "js/main.js": "sha256-QTG0rGorBm7Tbia0ofPyVdXY2kOtie49muh0vvraz9E=",
  "js/menu.js": "sha256-fyakqkX0hN1OuU2CkFZM3bI5D6BmFaWPZonFFHbXamo=",
  "js/moments.js": "sha256-kmzsNWO+h45F6BmBIJ1E3UIjpqNuU+ODWMOItxxSrfY=",
  "js/moves.js": "sha256-ls9AiW9b6hTciVkop9AufAVjdoOWd5iY9k7evn+BhsA=",
  "js/office-ui.js": "sha256-S2s2DI5OGU7nNJJqzcU53H3mTztqjCSTkmYXNUAkgBM=",
  "js/overall.js": "sha256-USf6njOjZ0gZ3IH+9ZcZLxsqLCYzEuvU6cH2VNbK7+U=",
  "js/parts-ui.js": "sha256-oM5SKXbLvqvNi5JhXrqLF1wBnH9ubIR0L7t0DfowTGI=",
  "js/passing.js": "sha256-2GcWZh7H4IxyaS1XaNWTaxIPxBdT6oGjp7oLMblPZ3I=",
  "js/people.js": "sha256-DuknjnWeBlbmRtJtpHT2f/bcl+RnECv6BkPWWxSugKc=",
  "js/pixel.js": "sha256-ym0EKrEq4k2AHIemHJw58lJEiS00yt+2Cox1FrDtCIE=",
  "js/play-end.js": "sha256-z/8wOevu0Y4IAYm4LoHsGqVfBk08RGciIH81r+klUz0=",
  "js/playbook.js": "sha256-JJc+QOOol83gGAmlnm8MktDEUFJV8xPVHyGwzfPw3h8=",
  "js/player-ui.js": "sha256-JiqZrLKlf7Dc9QABk22FgwLyqDEF6M3z3a8ss8c+IMg=",
  "js/players.js": "sha256-Occ26pApHQITcVlNeBlLAfSeM2Jcws9BT5atsu9uoDI=",
  "js/popfx.js": "sha256-cucE5AJHfYiF8ceakFD4Oi1k3ssNrCxehGPTfBeGftI=",
  "js/popups.js": "sha256-Bct1/PZ1g+NEez7Y/EYuAH3HM82u6t6mCZ+f8N00IzE=",
  "js/pump.js": "sha256-nd7ToINyX6J3NXt+DWt4wi6Bb88VeIrCy2sbmskh/vs=",
  "js/punt.js": "sha256-hXDnsH+U0okLcp8pRVri2Xgy7pjYYRxN3ja8WFORsbc=",
  "js/quicksim.js": "sha256-nwF+N/fXe5awRMcRGVE9UJzRL8Bc6NxlKk2S/UPYM28=",
  "js/records-ui.js": "sha256-fvJLz1pkMKgmyZkxMXTLjEzp/8qL4sqm7K2zmBd080U=",
  "js/records.js": "sha256-tuk4bmJZp3l54WXQ7u9dX8gn0WWs2uxBQch/MSvnhrE=",
  "js/render.js": "sha256-NXimE+Z0RpN1ghzb8ePWXK0ux3ymYZXBNtLmLtRwwYg=",
  "js/report.js": "sha256-y41RO+bQjUcbYUbcCbqA99K8zsNi9cRxhWbT+vw4SsU=",
  "js/roster-ui.js": "sha256-SD76U35leezmubxZsuKIiWZN6pXpIKA39VyVQDxfj+A=",
  "js/roster.js": "sha256-pBbEndiAA/Xmcb4LYlEQfNi+H577eYq0ttK7G9jRiDA=",
  "js/rules.js": "sha256-oknuFK6iWUbzGFjkD75c/RoHGXaHZZIKi5xxZP35xSc=",
  "js/scout.js": "sha256-0zgoDlamAmmIgrXlrxSE3eh8n8TBQmTbOrwYO7z4Gy0=",
  "js/scramble.js": "sha256-GzgvGyc/S1GQKQbw3Ndia9CGJIQYy6l+KZaQmvo/dd8=",
  "js/season-stats.js": "sha256-zdNlRZm+9qol0w8Z5G6yrZrBv/9K+jLo6A76jhy3HjM=",
  "js/season-ui.js": "sha256-ZKl6XKxZa/bfLPvvM2maKFYjdPePNnSfG551rLvhucM=",
  "js/season.js": "sha256-XbYYmlEsrnp+LgP+TDrB6i/euTzfHwsEYoOc0QobXtM=",
  "js/setup.js": "sha256-mqWGOsqD7TZFcqbOcTFj44rjHo+XnR59ieuQahYL0LY=",
  "js/signing-ui.js": "sha256-7oSRzcTxE7V8lEagPHIlGxeWGXbnO+/NKo6VDDTgm4c=",
  "js/sim.js": "sha256-sj3kzRpbA4s21YTotq7uhmwi0AVV/EOerpANQ4VVLeU=",
  "js/simdrive.js": "sha256-rwXzTihGpy1l7yToGLxlF9wy3F4OneckggnXETRQuQQ=",
  "js/sky.js": "sha256-MTsN4lgrhuiGENZcHGa+ErJ1Ew/nFVjt37KsPjH2tkM=",
  "js/sound.js": "sha256-FzvMTV31+iJH/Bi+Lhn4+003kTXvJqozHk3tx8bAYmk=",
  "js/speed.js": "sha256-zOkk27ve1sBWGLfWDxxx9Z+3da13OXkjkWEStDOLI8I=",
  "js/spy.js": "sha256-71xUl9zFAGOpaJWquP/tZptPKXJu9S88PgEmjmJxqAQ=",
  "js/squad-ui.js": "sha256-dopI6PVS6Jvd+cicSe2ALVYpyTIldI2rcb+7v06vEsc=",
  "js/stamina.js": "sha256-CNz5oKDfyhc2fYXEre/PPArjSZBO5dw0ESLxgcyzzxA=",
  "js/state.js": "sha256-fOzvIn5vSqEMtlbvOBoF6wo7FuPnn2C2wm3ceoifOsQ=",
  "js/stats.js": "sha256-yV4AqwANI3Idku5c4ZU8JrFoPuz48OOxrChLi5i5yVY=",
  "js/store.js": "sha256-22BYwcQUn4KhRlDdFw5stkt2xkE82FcIE6/Cake6C+Y=",
  "js/tackle.js": "sha256-cIDIXe44m71CxljKKh7ci9REYZdZUTCNjyd3XXMaKew=",
  "js/teams-ui.js": "sha256-AFf48h1RgZOCDmco03eB7nQEq11wl5ZwMuP+ls0cpEw=",
  "js/ui.js": "sha256-OwygcHppzK6NE2nXqFkOVm0snHbDI6EvcpFynUHgxP4=",
  "js/userdef.js": "sha256-8m6sTDnn9RtsDOY+VAQ4p94VjOvL+3S2KaECfOP+noA=",
  "js/view.js": "sha256-mAFUYzVRX71v7OiIhTYsC1snLZYaDH+vNiH8emoGdYU=",
  "js/weather.js": "sha256-YRMnBjPGpip//JeZDc+UF+7GuPdRomjixzB652Ho7IA=",
  "js/zoom.js": "sha256-5xsMrpAR64P1yw8mONW4LIG3uWrb/EGYAF8mi2pXfYA=",
  "manifest.webmanifest": "sha256-2hM+RYMQcrzvJTNmhgWcSN0gF5RAK+ggfouM1edT1kE="
};
const PREFIX = 'pocket-bowl-app-',
  CACHE = PREFIX + '1.49.0-977bf61e98',
  full = path => new URL(path, self.registration.scope).href;

self.addEventListener('install', e =>
  e.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      try {
        await Promise.all(
          Object.entries(FILES).map(async ([path, integrity]) => {
            const r = await fetch(full(path) + '?v=1.49.0-977bf61e98', { cache: 'reload', integrity });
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
