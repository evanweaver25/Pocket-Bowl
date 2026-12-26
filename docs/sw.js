/* Keeps the whole game on the phone. build.mjs fills in the list of files, each with its fingerprint, so a copy is only
   ever complete and from one version: a file that does not match fails the download, and the old copy carries on. */
const FILES = {
  "app/app.css": "sha256-YoxluIsagY6dEJr2LiOCCTzWqZDOegNxtC52kOWk7+Q=",
  "app/app.js": "sha256-lGVcEWLTYU0qN5uD4xv2RrpLDjST/amaafErA1gggtE=",
  "app/fonts/OFL.txt": "sha256-cFlgwygaV2XswLWb1O18pZ7tFldIB2vC/D6P2/65RLA=",
  "app/fonts/press-start-2p.woff2": "sha256-QhRLl70pQupgbl2IBoTq4Pe+XIBL3Vex+qxajXaZrm4=",
  "app/icons/icon-180.png": "sha256-bCQSV4f6fYFh09uVQNalookvcgAeB7ad7izYNpAXJhk=",
  "app/icons/icon-192.png": "sha256-aYgnKCjf2aDirSQqrIqQnM7VNBnaXIaXBThJSz3q6hs=",
  "app/icons/icon-512.png": "sha256-RradKyqd2A9019hDLzeM8MzdN1LmUDCLKSmHQXNl+gw=",
  "app/icons/icon-maskable-512.png": "sha256-EAx+S/7dnQ+8ykm+A5MI6Asf70e8aj5vPNTbqNZBW1Y=",
  "app/saves.js": "sha256-vxJOyHRNsNjv/Z4mvYvbiMBESgaSxRhViRcXj7E6ImE=",
  "css/style.css": "sha256-yiFQwlo8BEDrzN3NCD2289ymmrlh7aYQ56fVejcnyAo=",
  "index.html": "sha256-G6lol+tOg0e+7TuWjFsRpOl91WeV5g9dWu2VfLigTBA=",
  "js/adapt.js": "sha256-pb9q1SUR27O3mdOlWH1BCZ1wQC6NUvYMAtlP8NAzTpc=",
  "js/ai.js": "sha256-opP5bbriIE8k6faEQQeKBgTGE7IUthqADvdPDmb7k2w=",
  "js/ambience.js": "sha256-T7bu+VbfSTffbXetnSeVdXu1WjsyiLeqYxqKUVJZJ1c=",
  "js/archetypes.js": "sha256-UAgmL7s07l2/dBoqigEqbIz2j8OUw/NxIL7Dg5TfT5o=",
  "js/art.js": "sha256-OsfqH6bzI3XTpJ3W9gzYyuB3wPmZmdv3igcfW2vBVLM=",
  "js/awards-ui.js": "sha256-D0hTUn3JuP6OMUjE7Z8vhLo2nfoSD2pJoAM9SREnH9w=",
  "js/awards.js": "sha256-VDYAnnk/KP00Z6UPuzNbvbuh0t5QYBJEwSiDULvTObQ=",
  "js/badges.js": "sha256-Z3wifbI1lcMOPYnbU5w7+OYqsTOPDvPsxRjFj5sG4o0=",
  "js/blocking.js": "sha256-J9rYzHwT+bpXb1xdLkZuEcLetQxn2ZSygS3asf+XK7s=",
  "js/bodies.js": "sha256-afxwTu+FU8R1bSSSU5wyHKUhF94RjA5HDvqleqZb6TE=",
  "js/calls.js": "sha256-k371av6ZhBeqkpT9tOftATjmTISz+/LM/NQMo1Mzr6M=",
  "js/camera.js": "sha256-Y+7r8f4kP3nuf3RoZmVWb5WkMuvBR5JMzgET+Jh/gUY=",
  "js/catching.js": "sha256-Eh51iIHLd8osTLOJZ1kF4xVa9B4nvQ2okj7h8kCVDuA=",
  "js/coach-ui.js": "sha256-BPpH82AOoDA5FGtD1HsIPpT/9uK1AZ3vvW22z5cN2go=",
  "js/coaches.js": "sha256-17GB8l9/VdpTMPatuAzGQMRfK0tospU0wZeDswcKz1g=",
  "js/coachfit.js": "sha256-vuKJnAgNjPEsvugoa3nB8Z+n536Jq4NygqaTYMwdrTc=",
  "js/constants.js": "sha256-QBXA4Ow0T2Quo+xYz9Pac0CvH6sFmH0xddWfmPlW5q8=",
  "js/coverage.js": "sha256-80YDxxXwX2ayFDDPtFYm+V534DzigDvf6KtohbO0Al0=",
  "js/deal-ui.js": "sha256-xXOEYVkNIOtHwd7gKfLC0F8qWDB+28dL4oYguVFIBPs=",
  "js/defcall-ui.js": "sha256-InjXF9NqgGXXqIb1BQs+QibSuzKJdlsRl4l4ntNNolk=",
  "js/defense.js": "sha256-7FWDctb7RTDJJV7Q+Fq21eCZ6rC+rU2/3d2gg8tNXKM=",
  "js/draw-kick.js": "sha256-Ik7CC3AgBO/x6PewuQB4RX+RkAyQqDjBmjShxCAl/dI=",
  "js/fallen.js": "sha256-hf6tMC7O0iorFro+EwGmhYdY6T/AtMwedPz/fImOu80=",
  "js/franchise-store.js": "sha256-cch+O4iczv0LVjFN1tUR5Wr7RmOXAdmHjodKq86Mo0o=",
  "js/franchise.js": "sha256-mV0hT9FkT4nU/Nu6pn8I90ck35aBDzhd9gc/yRX6UcU=",
  "js/game.js": "sha256-L5PUZ8p1QrDkMRKczg91f2lMMxAfnV2LhTZ8FDmK0Mk=",
  "js/guide.js": "sha256-mEIFxH39bgtZdH/4Zah1oq5aQJv2vKrBfzsWothhc/w=",
  "js/home-ui.js": "sha256-HIx/Mp9QDqrj8Bplala1I7IRMg04wG9J6QClka8J13o=",
  "js/hot.js": "sha256-BLtHGbvFDnQJ0iYNBqXOGAE8dB0JJ0b+xCP42QlTzLE=",
  "js/huddle.js": "sha256-/DsWIZ9jsbyUktnYT9tBwuEWCB+rJXQQ9GxHiirrd5M=",
  "js/input.js": "sha256-l1y2wep1L/O1JxX9a8LZL9AOgCSKd05nVaFMEpoIYPw=",
  "js/jump.js": "sha256-VbmYpUlhNullEMuz4YEfomu7PxTe+bi689fhMYj5G6A=",
  "js/keyboard.js": "sha256-ZJVA2A/JxHIKaToD+wVxmOQCDbBZwe/ZkqyKTKyJDDw=",
  "js/kicking.js": "sha256-nK8m1NkZMQtVHzPEqJwMszwD9x7kzCA9YGjxVoIr8do=",
  "js/lab.js": "sha256-YVkFDMUmNIXcm5bllUKXcBkMOHfiE8o5F4N4BryWDdI=",
  "js/main.js": "sha256-yrmXFmneMbtAolxXCMAptvKB/izwnPLWZDEVk/tiPpQ=",
  "js/menu.js": "sha256-BRDsBb7j6J5nU6FvAl3hYG/L36XzT+BC/IHBrixtYSk=",
  "js/moments.js": "sha256-kmzsNWO+h45F6BmBIJ1E3UIjpqNuU+ODWMOItxxSrfY=",
  "js/moves.js": "sha256-mdnF4VssoBxFOYJuVxKrVli7O9+kKZOwTTGWrZ+pLmg=",
  "js/office-ui.js": "sha256-S2s2DI5OGU7nNJJqzcU53H3mTztqjCSTkmYXNUAkgBM=",
  "js/overall.js": "sha256-USf6njOjZ0gZ3IH+9ZcZLxsqLCYzEuvU6cH2VNbK7+U=",
  "js/parts-ui.js": "sha256-ySLwVdDev1ml/EFLNEbpLVMpoe2hkJ9JKh3k14URB+Q=",
  "js/passing.js": "sha256-Tu5VpW3BrU4wt3zQcm9MpIX7GbC0pBQiCZrDpyXITcI=",
  "js/people.js": "sha256-PPg2VtDQGdtgPBjNMeSJMaizQRPSrNM8IW64+BTshm4=",
  "js/pixel.js": "sha256-ym0EKrEq4k2AHIemHJw58lJEiS00yt+2Cox1FrDtCIE=",
  "js/play-end.js": "sha256-0f1LezG0qJdFFz3mXhZ3qoYNsHq0J/HcmQ+gW9D1DKA=",
  "js/playbook.js": "sha256-JJc+QOOol83gGAmlnm8MktDEUFJV8xPVHyGwzfPw3h8=",
  "js/player-ui.js": "sha256-AIyzpyRon7mKo2ntLnxxUkPZB1bhDB9H+E94Aarsn3k=",
  "js/players.js": "sha256-zDhOQTg3DULNn08fq1DC91uB7yH12Ra5HZpYELIPJWM=",
  "js/popfx.js": "sha256-cucE5AJHfYiF8ceakFD4Oi1k3ssNrCxehGPTfBeGftI=",
  "js/popups.js": "sha256-qJAnr3J0ua1PU+yvbQMnwre0iarsJrHiM/ACJmRkmUo=",
  "js/pump.js": "sha256-DFooDRFUveEC4/lz40TxJIl+wz9k3Op/hplrZw8259E=",
  "js/punt.js": "sha256-hXDnsH+U0okLcp8pRVri2Xgy7pjYYRxN3ja8WFORsbc=",
  "js/quicksim.js": "sha256-nwF+N/fXe5awRMcRGVE9UJzRL8Bc6NxlKk2S/UPYM28=",
  "js/records-ui.js": "sha256-fvJLz1pkMKgmyZkxMXTLjEzp/8qL4sqm7K2zmBd080U=",
  "js/records.js": "sha256-tuk4bmJZp3l54WXQ7u9dX8gn0WWs2uxBQch/MSvnhrE=",
  "js/render.js": "sha256-CDGNHPjtoO0ikG4rRhvtDxTsgCn0hnCzlgpFP7B7ovA=",
  "js/report.js": "sha256-y41RO+bQjUcbYUbcCbqA99K8zsNi9cRxhWbT+vw4SsU=",
  "js/roster-ui.js": "sha256-iSbDf3tabUMicL0Y5oSrcKs1umzazu+2Z05UuNzbLyo=",
  "js/roster.js": "sha256-biKaaGyjzfY7K+EovH68Yp8gR1mcvuBD3kWKp9u1kDM=",
  "js/rules.js": "sha256-oknuFK6iWUbzGFjkD75c/RoHGXaHZZIKi5xxZP35xSc=",
  "js/scout.js": "sha256-H9HLhzTQ6g4lQWZR2O/6v63oa6BEgouDuxZdLu13Kyg=",
  "js/scramble.js": "sha256-GzgvGyc/S1GQKQbw3Ndia9CGJIQYy6l+KZaQmvo/dd8=",
  "js/season-stats.js": "sha256-ZtWY4UvdbjMW592Qosa82hN75yE935nv9VESvBZs0w4=",
  "js/season-ui.js": "sha256-ZKl6XKxZa/bfLPvvM2maKFYjdPePNnSfG551rLvhucM=",
  "js/season.js": "sha256-XbYYmlEsrnp+LgP+TDrB6i/euTzfHwsEYoOc0QobXtM=",
  "js/setup.js": "sha256-uESw+nP6RGZbzPo/QEcHgQoLAygnOtj1TGeJHwWxPmc=",
  "js/signing-ui.js": "sha256-7oSRzcTxE7V8lEagPHIlGxeWGXbnO+/NKo6VDDTgm4c=",
  "js/sim.js": "sha256-cIY7tIRbbVy2n05MwXmJP4cTHenmOi5mSUsiBUfe0qM=",
  "js/simdrive.js": "sha256-rwXzTihGpy1l7yToGLxlF9wy3F4OneckggnXETRQuQQ=",
  "js/sky.js": "sha256-MTsN4lgrhuiGENZcHGa+ErJ1Ew/nFVjt37KsPjH2tkM=",
  "js/sound.js": "sha256-FzvMTV31+iJH/Bi+Lhn4+003kTXvJqozHk3tx8bAYmk=",
  "js/speed.js": "sha256-zOkk27ve1sBWGLfWDxxx9Z+3da13OXkjkWEStDOLI8I=",
  "js/spy.js": "sha256-71xUl9zFAGOpaJWquP/tZptPKXJu9S88PgEmjmJxqAQ=",
  "js/squad-ui.js": "sha256-dopI6PVS6Jvd+cicSe2ALVYpyTIldI2rcb+7v06vEsc=",
  "js/state.js": "sha256-f5qicdnXqC+WYP3JLFUYuzK7UMMt+8Qpx0gIAEJDzyY=",
  "js/stats.js": "sha256-yV4AqwANI3Idku5c4ZU8JrFoPuz48OOxrChLi5i5yVY=",
  "js/store.js": "sha256-22BYwcQUn4KhRlDdFw5stkt2xkE82FcIE6/Cake6C+Y=",
  "js/tackle.js": "sha256-cIDIXe44m71CxljKKh7ci9REYZdZUTCNjyd3XXMaKew=",
  "js/teams-ui.js": "sha256-AFf48h1RgZOCDmco03eB7nQEq11wl5ZwMuP+ls0cpEw=",
  "js/tips.js": "sha256-z/q/amaRMAXtrYw7wzITelN3/+uM9BH4WZCIbZ+wXVA=",
  "js/traits.js": "sha256-tcZtgKCxpiZz9lPDmitYea/InnwUqU1sbq6qt2p/geY=",
  "js/ui.js": "sha256-Ah91x1dpzP3tR9nc+n2MXPTxePiOgO3+nIuu2zF3BGk=",
  "js/userdef.js": "sha256-8m6sTDnn9RtsDOY+VAQ4p94VjOvL+3S2KaECfOP+noA=",
  "js/view.js": "sha256-mAFUYzVRX71v7OiIhTYsC1snLZYaDH+vNiH8emoGdYU=",
  "js/weather.js": "sha256-YRMnBjPGpip//JeZDc+UF+7GuPdRomjixzB652Ho7IA=",
  "js/zoom.js": "sha256-5xsMrpAR64P1yw8mONW4LIG3uWrb/EGYAF8mi2pXfYA=",
  "manifest.webmanifest": "sha256-2hM+RYMQcrzvJTNmhgWcSN0gF5RAK+ggfouM1edT1kE="
};
const PREFIX = 'pocket-bowl-app-',
  CACHE = PREFIX + '1.44.0-41a5ccf085',
  full = path => new URL(path, self.registration.scope).href;

self.addEventListener('install', e =>
  e.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      try {
        await Promise.all(
          Object.entries(FILES).map(async ([path, integrity]) => {
            const r = await fetch(full(path) + '?v=1.44.0-41a5ccf085', { cache: 'reload', integrity });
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
