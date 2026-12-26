/* Keeps the whole game on the phone. build.mjs fills in the list of files, each with its fingerprint, so a copy is only
   ever complete and from one version: a file that does not match fails the download, and the old copy carries on. */
const FILES = {
  "app/app.css": "sha256-YoxluIsagY6dEJr2LiOCCTzWqZDOegNxtC52kOWk7+Q=",
  "app/app.js": "sha256-X1B45lFDPEHnOvuU4fYdXjYclMQ9T8sLjaJgRo/keUo=",
  "app/fonts/OFL.txt": "sha256-cFlgwygaV2XswLWb1O18pZ7tFldIB2vC/D6P2/65RLA=",
  "app/fonts/press-start-2p.woff2": "sha256-QhRLl70pQupgbl2IBoTq4Pe+XIBL3Vex+qxajXaZrm4=",
  "app/icons/icon-180.png": "sha256-bCQSV4f6fYFh09uVQNalookvcgAeB7ad7izYNpAXJhk=",
  "app/icons/icon-192.png": "sha256-aYgnKCjf2aDirSQqrIqQnM7VNBnaXIaXBThJSz3q6hs=",
  "app/icons/icon-512.png": "sha256-RradKyqd2A9019hDLzeM8MzdN1LmUDCLKSmHQXNl+gw=",
  "app/icons/icon-maskable-512.png": "sha256-EAx+S/7dnQ+8ykm+A5MI6Asf70e8aj5vPNTbqNZBW1Y=",
  "app/saves.js": "sha256-vxJOyHRNsNjv/Z4mvYvbiMBESgaSxRhViRcXj7E6ImE=",
  "css/style.css": "sha256-z0RrGIuANxFh6iy0/6IHYZkh2lLP1tCh78XgC512rY4=",
  "index.html": "sha256-s+cUbmkDqy20nNY9nKADLm4/ECelMIcXMDmhDecFUTo=",
  "js/ai.js": "sha256-opP5bbriIE8k6faEQQeKBgTGE7IUthqADvdPDmb7k2w=",
  "js/ambience.js": "sha256-T7bu+VbfSTffbXetnSeVdXu1WjsyiLeqYxqKUVJZJ1c=",
  "js/archetypes.js": "sha256-UAgmL7s07l2/dBoqigEqbIz2j8OUw/NxIL7Dg5TfT5o=",
  "js/art.js": "sha256-IlAZ9fBVisl0RgsDcByeIERFrQL0yqdOaX9riNNhxJc=",
  "js/awards-ui.js": "sha256-D0hTUn3JuP6OMUjE7Z8vhLo2nfoSD2pJoAM9SREnH9w=",
  "js/awards.js": "sha256-VDYAnnk/KP00Z6UPuzNbvbuh0t5QYBJEwSiDULvTObQ=",
  "js/badges.js": "sha256-Z3wifbI1lcMOPYnbU5w7+OYqsTOPDvPsxRjFj5sG4o0=",
  "js/blocking.js": "sha256-KT4mipVrF/zgI0dupHQFwsIkVrOkJNo08uWLP/5SB/M=",
  "js/bodies.js": "sha256-Uvstiw0v0HmMGj0V6+MbXkdFN5X52r+ZKV3bm9u/LH0=",
  "js/calls.js": "sha256-k371av6ZhBeqkpT9tOftATjmTISz+/LM/NQMo1Mzr6M=",
  "js/camera.js": "sha256-Y+7r8f4kP3nuf3RoZmVWb5WkMuvBR5JMzgET+Jh/gUY=",
  "js/coach-ui.js": "sha256-BPpH82AOoDA5FGtD1HsIPpT/9uK1AZ3vvW22z5cN2go=",
  "js/coaches.js": "sha256-DD/aAZwB6+7f1lq/j/kDjiwvBBKVZWn0amSgfkjP5O0=",
  "js/coachfit.js": "sha256-vuKJnAgNjPEsvugoa3nB8Z+n536Jq4NygqaTYMwdrTc=",
  "js/constants.js": "sha256-QBXA4Ow0T2Quo+xYz9Pac0CvH6sFmH0xddWfmPlW5q8=",
  "js/coverage.js": "sha256-80YDxxXwX2ayFDDPtFYm+V534DzigDvf6KtohbO0Al0=",
  "js/deal-ui.js": "sha256-5D2TxldVS4vQJJhXBmZ7zl8px3w8qG+xdBAdYFM4vYk=",
  "js/defcall-ui.js": "sha256-InjXF9NqgGXXqIb1BQs+QibSuzKJdlsRl4l4ntNNolk=",
  "js/defense.js": "sha256-IkAp35Oq16VKEagzw5wRDLNpatcNG6CW7P6x0J4F030=",
  "js/draw-kick.js": "sha256-qQV5/jDryMMpDDtlnt99N8/ohtonjtlKBR7qm0/KSUg=",
  "js/fallen.js": "sha256-hf6tMC7O0iorFro+EwGmhYdY6T/AtMwedPz/fImOu80=",
  "js/franchise-store.js": "sha256-PBlImR+ZamOeF3LaWAgV2kRUTXCpm8uIb8Xx4AAruas=",
  "js/franchise.js": "sha256-sHdB12JUZbKLQi1ZFXs0s35erzOqBlzr6j0A4wtM8j4=",
  "js/game.js": "sha256-lf7C8aTOkv8FNF/2eIaj2pqU0MwdtYyMh5Vit6Xscm4=",
  "js/guide.js": "sha256-5MoJsJwzKRBeuGe+LFbmTiTZrUX/4JeydkV12H/iTuY=",
  "js/home-ui.js": "sha256-HIx/Mp9QDqrj8Bplala1I7IRMg04wG9J6QClka8J13o=",
  "js/hot.js": "sha256-xH3i5ATyWV/LwfS/IkuXrMba4HH72ifnZRxaZdyUx2U=",
  "js/huddle.js": "sha256-/DsWIZ9jsbyUktnYT9tBwuEWCB+rJXQQ9GxHiirrd5M=",
  "js/input.js": "sha256-jTJAXV1ufDs8Nd/kYiubb6sE2GOL4uve/Q8URV5781U=",
  "js/jump.js": "sha256-0V4KYOcyGVnewQGlSCwWlOiHQ3Iny3GxfYRIlw1a+H0=",
  "js/kicking.js": "sha256-TgdUQRFU7IVXH70Jh+BTnmUdkCALO8GPIQ1iqF0iaxw=",
  "js/lab.js": "sha256-UNeCkUfm1DT1/Juts9LKctRd2jq/rC+EHVYAz/OUEXI=",
  "js/main.js": "sha256-dNbk8YbqiGUnRdzL+A0jd/ZsUHqwSdTjtESbrjmvivY=",
  "js/menu.js": "sha256-BRDsBb7j6J5nU6FvAl3hYG/L36XzT+BC/IHBrixtYSk=",
  "js/moments.js": "sha256-kmzsNWO+h45F6BmBIJ1E3UIjpqNuU+ODWMOItxxSrfY=",
  "js/moves.js": "sha256-mdnF4VssoBxFOYJuVxKrVli7O9+kKZOwTTGWrZ+pLmg=",
  "js/office-ui.js": "sha256-nf9/Yi7+V0d0Y/kIdtQnD4lxops8D8/aj7My84WDk2c=",
  "js/overall.js": "sha256-Ia+tXp9NoDw9HX4+q/FYdoT9XPT+coO6KacnRMjcHYo=",
  "js/parts-ui.js": "sha256-ySLwVdDev1ml/EFLNEbpLVMpoe2hkJ9JKh3k14URB+Q=",
  "js/passing.js": "sha256-uz7hqHkB84LIlLZwZxQ/VsHxHxKSrrS/pZJKWFwFgyg=",
  "js/people.js": "sha256-PPg2VtDQGdtgPBjNMeSJMaizQRPSrNM8IW64+BTshm4=",
  "js/play-end.js": "sha256-0f1LezG0qJdFFz3mXhZ3qoYNsHq0J/HcmQ+gW9D1DKA=",
  "js/playbook.js": "sha256-O9EWS2AqLxm1mwtb0N3fPqkrqnv9nysUfpdhUP7C+qk=",
  "js/player-ui.js": "sha256-WVrG4WUqCHppmPqlr2nOkg+X4L6w+q5OsWNkYNVxi+A=",
  "js/players.js": "sha256-qvQwv7SZrcbJBNiisNumj7Gbk/WFRaf46o5XthOGJRQ=",
  "js/popfx.js": "sha256-LS+cDwdR/w4gu9Lp8kxGupgmW4cY3hY5/wneeseq6a4=",
  "js/popups.js": "sha256-qJAnr3J0ua1PU+yvbQMnwre0iarsJrHiM/ACJmRkmUo=",
  "js/pump.js": "sha256-AeKyQC7o8wtEaR5Su9YgNZFwdTOyae+T89KkGr02oW4=",
  "js/punt.js": "sha256-J9SI61Pq9yLYSWMvy//hvHAPRSG3eKB1kc/DCsXTPI0=",
  "js/quicksim.js": "sha256-nwF+N/fXe5awRMcRGVE9UJzRL8Bc6NxlKk2S/UPYM28=",
  "js/records-ui.js": "sha256-fvJLz1pkMKgmyZkxMXTLjEzp/8qL4sqm7K2zmBd080U=",
  "js/records.js": "sha256-tuk4bmJZp3l54WXQ7u9dX8gn0WWs2uxBQch/MSvnhrE=",
  "js/render.js": "sha256-+hMH5Y+66M2t+628iLc9ar9EvNGmqboiV5hw3s3GyK4=",
  "js/report.js": "sha256-y41RO+bQjUcbYUbcCbqA99K8zsNi9cRxhWbT+vw4SsU=",
  "js/roster-ui.js": "sha256-iSbDf3tabUMicL0Y5oSrcKs1umzazu+2Z05UuNzbLyo=",
  "js/roster.js": "sha256-3IiVA7FZhy8PnPkPPHlirRAGADSRjnCAKOcpcf2hOSk=",
  "js/rules.js": "sha256-oknuFK6iWUbzGFjkD75c/RoHGXaHZZIKi5xxZP35xSc=",
  "js/scout.js": "sha256-H9HLhzTQ6g4lQWZR2O/6v63oa6BEgouDuxZdLu13Kyg=",
  "js/scramble.js": "sha256-GzgvGyc/S1GQKQbw3Ndia9CGJIQYy6l+KZaQmvo/dd8=",
  "js/season-stats.js": "sha256-ZtWY4UvdbjMW592Qosa82hN75yE935nv9VESvBZs0w4=",
  "js/season-ui.js": "sha256-ZKl6XKxZa/bfLPvvM2maKFYjdPePNnSfG551rLvhucM=",
  "js/season.js": "sha256-XbYYmlEsrnp+LgP+TDrB6i/euTzfHwsEYoOc0QobXtM=",
  "js/setup.js": "sha256-9atPaQY80FsJ0vTmU926iVwNr7Sxq+kTKerbO/vjJ/c=",
  "js/signing-ui.js": "sha256-/lw+oOJsoQWtSTjysFrLSpAMjGAtgi1ORk8/vcHSUtk=",
  "js/sim.js": "sha256-U7xj24mKZwtAKZMFfuWVoY7POEXO1rfxa5MwY/VGdLQ=",
  "js/simdrive.js": "sha256-rwXzTihGpy1l7yToGLxlF9wy3F4OneckggnXETRQuQQ=",
  "js/sky.js": "sha256-MTsN4lgrhuiGENZcHGa+ErJ1Ew/nFVjt37KsPjH2tkM=",
  "js/sound.js": "sha256-FzvMTV31+iJH/Bi+Lhn4+003kTXvJqozHk3tx8bAYmk=",
  "js/speed.js": "sha256-zOkk27ve1sBWGLfWDxxx9Z+3da13OXkjkWEStDOLI8I=",
  "js/spy.js": "sha256-71xUl9zFAGOpaJWquP/tZptPKXJu9S88PgEmjmJxqAQ=",
  "js/squad-ui.js": "sha256-gDLPES6vqlTqzHmCVDRUPPMGRkg8JdPuGiIBEu4GiaY=",
  "js/state.js": "sha256-f5qicdnXqC+WYP3JLFUYuzK7UMMt+8Qpx0gIAEJDzyY=",
  "js/stats.js": "sha256-yV4AqwANI3Idku5c4ZU8JrFoPuz48OOxrChLi5i5yVY=",
  "js/store.js": "sha256-22BYwcQUn4KhRlDdFw5stkt2xkE82FcIE6/Cake6C+Y=",
  "js/tackle.js": "sha256-nSxM070YkDunbP1D219ZcSMEvEkXhXUnnEJ3ssEEU6s=",
  "js/teams-ui.js": "sha256-ZqEnpgjvOIagyurnFKDhrRx5X/gCDJFZj+PALN6QuQs=",
  "js/tips.js": "sha256-z/q/amaRMAXtrYw7wzITelN3/+uM9BH4WZCIbZ+wXVA=",
  "js/traits.js": "sha256-tcZtgKCxpiZz9lPDmitYea/InnwUqU1sbq6qt2p/geY=",
  "js/ui.js": "sha256-QXwA1/NPwtVd1nJRVskFCcBns+7Pwd/0JEIQImuk0tw=",
  "js/userdef.js": "sha256-8m6sTDnn9RtsDOY+VAQ4p94VjOvL+3S2KaECfOP+noA=",
  "js/view.js": "sha256-/qS3wlAJvA2YmIUwVy2vC53zarN2uQcV7cAun8NOXvg=",
  "js/zoom.js": "sha256-5xsMrpAR64P1yw8mONW4LIG3uWrb/EGYAF8mi2pXfYA=",
  "manifest.webmanifest": "sha256-2hM+RYMQcrzvJTNmhgWcSN0gF5RAK+ggfouM1edT1kE="
};
const PREFIX = 'pocket-bowl-app-',
  CACHE = PREFIX + '1.39.0-11d3d05784',
  full = path => new URL(path, self.registration.scope).href;

self.addEventListener('install', e =>
  e.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      try {
        await Promise.all(
          Object.entries(FILES).map(async ([path, integrity]) => {
            const r = await fetch(full(path) + '?v=1.39.0-11d3d05784', { cache: 'reload', integrity });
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
