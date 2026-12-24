/* Keeps the whole game on the phone. build.mjs fills in the list of files, each with its fingerprint, so a copy is only
   ever complete and from one version: a file that does not match fails the download, and the old copy carries on. */
const FILES = {
  "app/app.css": "sha256-YoxluIsagY6dEJr2LiOCCTzWqZDOegNxtC52kOWk7+Q=",
  "app/app.js": "sha256-1POVGLlbaEBHC/PwOC1DYGw6EywDeKnGLf5niqpSOxI=",
  "app/fonts/OFL.txt": "sha256-cFlgwygaV2XswLWb1O18pZ7tFldIB2vC/D6P2/65RLA=",
  "app/fonts/press-start-2p.woff2": "sha256-QhRLl70pQupgbl2IBoTq4Pe+XIBL3Vex+qxajXaZrm4=",
  "app/icons/icon-180.png": "sha256-bCQSV4f6fYFh09uVQNalookvcgAeB7ad7izYNpAXJhk=",
  "app/icons/icon-192.png": "sha256-aYgnKCjf2aDirSQqrIqQnM7VNBnaXIaXBThJSz3q6hs=",
  "app/icons/icon-512.png": "sha256-RradKyqd2A9019hDLzeM8MzdN1LmUDCLKSmHQXNl+gw=",
  "app/icons/icon-maskable-512.png": "sha256-EAx+S/7dnQ+8ykm+A5MI6Asf70e8aj5vPNTbqNZBW1Y=",
  "app/saves.js": "sha256-vxJOyHRNsNjv/Z4mvYvbiMBESgaSxRhViRcXj7E6ImE=",
  "css/style.css": "sha256-a2EOHI0C31Y2N9lbec4R2StgSttsk2CQB8kWVUmcjvI=",
  "index.html": "sha256-X3ZSw+/aIjIrazJd3GpgmftSQ9mu9rvmo0HHqN7peEw=",
  "js/ai.js": "sha256-sMCglAnJiKnsNJYnBwKrkk3K89oSErfm3zSK9W2izk8=",
  "js/ambience.js": "sha256-cxGihpcEPPTqHIk0uW63fK+sAsxAB0CzCLgdP3EqLxY=",
  "js/archetypes.js": "sha256-UAgmL7s07l2/dBoqigEqbIz2j8OUw/NxIL7Dg5TfT5o=",
  "js/art.js": "sha256-zhKwRuRwrdfdoyhf+rwoRK9QPQsqxoK5adp7KDo0Ais=",
  "js/awards-ui.js": "sha256-EA78klz0Ptfok/Q+zE29xE3Wf+2PoijhiouZM47Sk4Q=",
  "js/awards.js": "sha256-t+HWD2jrt7+g+GBDusQZ7IqP0ma2XYXADGQ5BMswGLo=",
  "js/blocking.js": "sha256-OG+xe63I/3Bw5jg6I4wkCPFi0PQH339WpfVhOqff4GY=",
  "js/calls.js": "sha256-Y7yYMQdq6359ZSZE0S3rSpx5OhPMOaL48XIRJPV4DeI=",
  "js/camera.js": "sha256-Y+7r8f4kP3nuf3RoZmVWb5WkMuvBR5JMzgET+Jh/gUY=",
  "js/coaches.js": "sha256-mfT65BfaUlEQ8xFVrGTFw3Sx9g5n5zpKDm91+BMnX2g=",
  "js/constants.js": "sha256-QBXA4Ow0T2Quo+xYz9Pac0CvH6sFmH0xddWfmPlW5q8=",
  "js/coverage.js": "sha256-nYVFxtQEELhJvwW5lRJuUN0Obuk/VprxpvCkXDY5GLY=",
  "js/defcall-ui.js": "sha256-pH1rukmaXrBDQmftkfgbwccovF8fOMOUx3veF0R3lmo=",
  "js/defense.js": "sha256-9puHd29KSDG/Q42xR8vETtbVPFlAdtZP5VyOx0U8raA=",
  "js/draw-kick.js": "sha256-qQV5/jDryMMpDDtlnt99N8/ohtonjtlKBR7qm0/KSUg=",
  "js/franchise-store.js": "sha256-sbXtSfn/5up7HdMrDxDngxfN4QV03Qd/HN8ZkzaCam8=",
  "js/franchise.js": "sha256-XjX/uZqKRfBarE65b+YPih07Oezw/nS/4k+rHjCjINY=",
  "js/game.js": "sha256-OEYt2iXPL1l5G1byQuhHy8vevn6TgF7flFTbB91E5zg=",
  "js/guide.js": "sha256-L1/bLSJq+DThgnzVYb23/Lt5MLTAcNte18ZXYSaf+S0=",
  "js/huddle.js": "sha256-/DsWIZ9jsbyUktnYT9tBwuEWCB+rJXQQ9GxHiirrd5M=",
  "js/input.js": "sha256-58hRbJrJCmux9R1IfDfYTcbtae4iiQFGQLOZT2yOa3g=",
  "js/kicking.js": "sha256-IZvUPg27JlibWJ20Ol+bjNFC9UDjvMzSTLzLCXXd2wM=",
  "js/main.js": "sha256-FfRrly3ogn9gtrccB3adhbcmNZxDCUmz1X9LQuAqmgo=",
  "js/menu.js": "sha256-BRDsBb7j6J5nU6FvAl3hYG/L36XzT+BC/IHBrixtYSk=",
  "js/moments.js": "sha256-kmzsNWO+h45F6BmBIJ1E3UIjpqNuU+ODWMOItxxSrfY=",
  "js/moves.js": "sha256-QV9TtyukHod1KLGVE6TXRKQtcGWFqnT7toWfCBMkSDc=",
  "js/office-ui.js": "sha256-z0EM+0EuP7ozp4kZ2S5uYApjWAmETMn5UYC548HBdiw=",
  "js/overall.js": "sha256-Ia+tXp9NoDw9HX4+q/FYdoT9XPT+coO6KacnRMjcHYo=",
  "js/passing.js": "sha256-g30Mr3ZX4S5Gmxm83SvJD9eNjht7oflEtPSl47r58hM=",
  "js/people.js": "sha256-b/a+1U/VwBnXbT7BhuuQSAD56Mw+rJeExwhUOvkpzM8=",
  "js/playbook.js": "sha256-VlHDKJV5LLgEEzdIgeE64EcQg7CMrbvjq3Ea75LUU90=",
  "js/player-ui.js": "sha256-D6Vz4q5I6z/hlcK9nozmNNpb8smV7NdCBamwJqVItfo=",
  "js/players.js": "sha256-HnNifD7fTF78BB8jg2JSGJxYlYYIIQwTUIB9x/UHMD8=",
  "js/popfx.js": "sha256-UJgYlbk6XvlfsyxkTNI8YsO6nCfcYddp+bhVlq/MCOg=",
  "js/popups.js": "sha256-MezsnieCmsnZIA7wODOL6W0nb0Z01XSUcGUPBy/1IAY=",
  "js/punt.js": "sha256-C06fSsj0XCTLSjxUuC88BLIwIbPNG2/NZqo/1f5EZyM=",
  "js/quicksim.js": "sha256-nwF+N/fXe5awRMcRGVE9UJzRL8Bc6NxlKk2S/UPYM28=",
  "js/render.js": "sha256-ZFNHerCPLW5haAcEAZd6SmsrzRM+0PA3DxPYl9BbXTk=",
  "js/report.js": "sha256-s6f49tY4GicYCk9plkWj3lqXKcKKiewYeKZZtwXo604=",
  "js/roster-ui.js": "sha256-CLFn7gFYjpT0HPwUCzPzPkqxTeNic6j+co2UURRq/2w=",
  "js/roster.js": "sha256-34PE9Q6Iijiho/aRWDqnsfqOUaJX9Daa2uSWYIIE1lg=",
  "js/rules.js": "sha256-oknuFK6iWUbzGFjkD75c/RoHGXaHZZIKi5xxZP35xSc=",
  "js/scout.js": "sha256-H9HLhzTQ6g4lQWZR2O/6v63oa6BEgouDuxZdLu13Kyg=",
  "js/scramble.js": "sha256-GzgvGyc/S1GQKQbw3Ndia9CGJIQYy6l+KZaQmvo/dd8=",
  "js/season-stats.js": "sha256-8e+bCUiPwcr9DaACI/wQginQ0XXE+L3v8Ylbr46nS2s=",
  "js/season-ui.js": "sha256-1QpN8wabpswmAREcGd/GgwVFSfWdduhkJJcuCOzQhuE=",
  "js/season.js": "sha256-3hOSx9zHGaIbHgJgiERcstT0z+IVVW8GuwJDfKFqBh0=",
  "js/setup.js": "sha256-VJunT4yMbD1o/IkekZnV54B/4aqrqTPxuRMlCLHJyTw=",
  "js/sim.js": "sha256-MtL0TYtAT+YOc60DP88qT4+A0ImDc/PP+7ZMpdTNznU=",
  "js/simdrive.js": "sha256-A13tV8yJZ10vl7ytP/dXNtP6ADjLwR+tBFYMB4bzb9Y=",
  "js/sound.js": "sha256-FzvMTV31+iJH/Bi+Lhn4+003kTXvJqozHk3tx8bAYmk=",
  "js/speed.js": "sha256-zOkk27ve1sBWGLfWDxxx9Z+3da13OXkjkWEStDOLI8I=",
  "js/state.js": "sha256-CfNrCVWiGokAufrcBy7osImxtCH/l2fyM+bTRd1gSwU=",
  "js/stats.js": "sha256-3iBpx8wHfJmyZwZsmXw7lXp4Vc8oIHbH1fz1b6ae9oA=",
  "js/store.js": "sha256-22BYwcQUn4KhRlDdFw5stkt2xkE82FcIE6/Cake6C+Y=",
  "js/teams-ui.js": "sha256-OvtbMga2+37UDZRaEsL18AvaiZ9qxM9nW6jxQYG/F0M=",
  "js/ui.js": "sha256-ZbwMjqsqBT59R6M1m+QY+ikt83bAe3n6PbPRWVLNUXw=",
  "js/userdef.js": "sha256-rWPuOjvVD6+AU/bwzh4RxLvYiuFnwpUQBj0m+KKpxbQ=",
  "js/view.js": "sha256-Ly6KJ0sjdmr5m8bV42LCUYC/FJUwzpivSo/zR0q7XOs=",
  "js/zoom.js": "sha256-5xsMrpAR64P1yw8mONW4LIG3uWrb/EGYAF8mi2pXfYA=",
  "manifest.webmanifest": "sha256-2hM+RYMQcrzvJTNmhgWcSN0gF5RAK+ggfouM1edT1kE="
};
const PREFIX = 'pocket-bowl-app-',
  CACHE = PREFIX + '1.11.0-17b99ee281',
  full = path => new URL(path, self.registration.scope).href;

self.addEventListener('install', e =>
  e.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      try {
        await Promise.all(
          Object.entries(FILES).map(async ([path, integrity]) => {
            const r = await fetch(full(path) + '?v=1.11.0-17b99ee281', { cache: 'reload', integrity });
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
