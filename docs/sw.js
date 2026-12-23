/* Keeps the whole game on the phone. build.mjs fills in the list of files, each with its fingerprint, so a copy is only
   ever complete and from one version: a file that does not match fails the download, and the old copy carries on. */
const FILES = {
  "app/app.css": "sha256-YoxluIsagY6dEJr2LiOCCTzWqZDOegNxtC52kOWk7+Q=",
  "app/app.js": "sha256-HSbBZpLRxH+OK8RVOHYuV2gCAhMOPj2mpwJTyAFts9I=",
  "app/fonts/OFL.txt": "sha256-cFlgwygaV2XswLWb1O18pZ7tFldIB2vC/D6P2/65RLA=",
  "app/fonts/press-start-2p.woff2": "sha256-QhRLl70pQupgbl2IBoTq4Pe+XIBL3Vex+qxajXaZrm4=",
  "app/icons/icon-180.png": "sha256-bCQSV4f6fYFh09uVQNalookvcgAeB7ad7izYNpAXJhk=",
  "app/icons/icon-192.png": "sha256-aYgnKCjf2aDirSQqrIqQnM7VNBnaXIaXBThJSz3q6hs=",
  "app/icons/icon-512.png": "sha256-RradKyqd2A9019hDLzeM8MzdN1LmUDCLKSmHQXNl+gw=",
  "app/icons/icon-maskable-512.png": "sha256-EAx+S/7dnQ+8ykm+A5MI6Asf70e8aj5vPNTbqNZBW1Y=",
  "app/saves.js": "sha256-hyMFeLKoDqTP4vH0shFPM7IztmQwrsyYibqbxti8mAE=",
  "css/style.css": "sha256-/KrFkD2juPArCkUNk4PnNmxQjy5NYejMkX4T/XtGTWM=",
  "index.html": "sha256-+FO/H9rgybUQNkFVTSIwJUV7vwWkT6A2iY9mu+P4XVU=",
  "js/ai.js": "sha256-0PcvE7JyiLjfy6JNqk25fTyG6WP2lgls9ez0Imh0HTk=",
  "js/ambience.js": "sha256-cxGihpcEPPTqHIk0uW63fK+sAsxAB0CzCLgdP3EqLxY=",
  "js/archetypes.js": "sha256-MSPrVDlSWcV9qhPq7vCSm9XooC6Cwm/8n9oUsCxMZM8=",
  "js/art.js": "sha256-OaaowC3hTOYfMkrvkoJczVZdvfT88xQHW8FCZtnuvK8=",
  "js/awards-ui.js": "sha256-nZ9GPizF4rrgcdtj7Fn7tP124ibpbZgoQj0ieZMmeJo=",
  "js/awards.js": "sha256-t+HWD2jrt7+g+GBDusQZ7IqP0ma2XYXADGQ5BMswGLo=",
  "js/blocking.js": "sha256-NS9G0ppqHat5JW+2LlvhMYslurvefk3v+k0Mkzz7Fns=",
  "js/calls.js": "sha256-Y7yYMQdq6359ZSZE0S3rSpx5OhPMOaL48XIRJPV4DeI=",
  "js/camera.js": "sha256-Y+7r8f4kP3nuf3RoZmVWb5WkMuvBR5JMzgET+Jh/gUY=",
  "js/coaches.js": "sha256-mfT65BfaUlEQ8xFVrGTFw3Sx9g5n5zpKDm91+BMnX2g=",
  "js/constants.js": "sha256-QBXA4Ow0T2Quo+xYz9Pac0CvH6sFmH0xddWfmPlW5q8=",
  "js/coverage.js": "sha256-jgUyXcICOz00LdhR5XX+tD5xO803VbOFb7ah4K+Elrs=",
  "js/defcall-ui.js": "sha256-pH1rukmaXrBDQmftkfgbwccovF8fOMOUx3veF0R3lmo=",
  "js/defense.js": "sha256-oTSZ6PLNmnMH4zw0olBtBhyFc8gJxbqCrO+V/5GIUrM=",
  "js/draw-kick.js": "sha256-qQV5/jDryMMpDDtlnt99N8/ohtonjtlKBR7qm0/KSUg=",
  "js/edits.js": "sha256-CIvwr5j+AaVGsYP74WuyE28blU67vlB44E7GnaIBpZY=",
  "js/game.js": "sha256-DTCNjD9WzPcud0ooX+7g1USCnFk9Rrjjta7083fsKwY=",
  "js/guide.js": "sha256-PN2zaTsRg6r0G/PIOvhwDd3V1ziSipY3pVkQzr6vhWE=",
  "js/huddle.js": "sha256-/DsWIZ9jsbyUktnYT9tBwuEWCB+rJXQQ9GxHiirrd5M=",
  "js/input.js": "sha256-Xlb3wQUzYwzn2thZwZXN7MnYUWVJN/hLFPe6tEgCS8k=",
  "js/kicking.js": "sha256-IZvUPg27JlibWJ20Ol+bjNFC9UDjvMzSTLzLCXXd2wM=",
  "js/main.js": "sha256-ZCfDF5b25NjMHkr/nvNVRiH8qMT1GfwvdS4csBqjxe4=",
  "js/menu.js": "sha256-BRDsBb7j6J5nU6FvAl3hYG/L36XzT+BC/IHBrixtYSk=",
  "js/moments.js": "sha256-kmzsNWO+h45F6BmBIJ1E3UIjpqNuU+ODWMOItxxSrfY=",
  "js/moves.js": "sha256-QV9TtyukHod1KLGVE6TXRKQtcGWFqnT7toWfCBMkSDc=",
  "js/overall.js": "sha256-oS9sjaGoOqQsNs7vDqmA9t6Lpq4L0tml7OKmpGsf9pE=",
  "js/passing.js": "sha256-WTGuNVigUIRioxdfgmi8KiHHv8uBTqDKDWSvq+3CpuA=",
  "js/playbook.js": "sha256-VlHDKJV5LLgEEzdIgeE64EcQg7CMrbvjq3Ea75LUU90=",
  "js/players.js": "sha256-HnNifD7fTF78BB8jg2JSGJxYlYYIIQwTUIB9x/UHMD8=",
  "js/popfx.js": "sha256-UJgYlbk6XvlfsyxkTNI8YsO6nCfcYddp+bhVlq/MCOg=",
  "js/popups.js": "sha256-MezsnieCmsnZIA7wODOL6W0nb0Z01XSUcGUPBy/1IAY=",
  "js/punt.js": "sha256-C06fSsj0XCTLSjxUuC88BLIwIbPNG2/NZqo/1f5EZyM=",
  "js/quicksim.js": "sha256-5lgVZNPoq6LoBDmdPi+q/8aBX/2ulgKS/WhH+NtO30o=",
  "js/render.js": "sha256-2vhRy1i0AO55o3Hbl9Nj871Jox/BwsIxz+05aeWUJMw=",
  "js/report.js": "sha256-V5VfHWSFSL9xXtiTJk/pmsMdZjto9H3zjk2bZT+QaDI=",
  "js/roster-ui.js": "sha256-CC3KG/BP5s1gH7ewfZZe/1CrnLyrQeg+pSv2aJz4bcg=",
  "js/roster.js": "sha256-oU6jBxuy+Q2KgRGc70cARjzLyyWn0qyRYlE9J5D7470=",
  "js/rules.js": "sha256-oknuFK6iWUbzGFjkD75c/RoHGXaHZZIKi5xxZP35xSc=",
  "js/scout.js": "sha256-H9HLhzTQ6g4lQWZR2O/6v63oa6BEgouDuxZdLu13Kyg=",
  "js/scramble.js": "sha256-GzgvGyc/S1GQKQbw3Ndia9CGJIQYy6l+KZaQmvo/dd8=",
  "js/season-stats.js": "sha256-fkwHTCofcrGFht2LSWag0+hhlEfPotI7tEy+akp7+Uc=",
  "js/season-store.js": "sha256-bXMwBY8YTnD3P8Q1GJFFs14NqPMLUwCO0qRz/lwqx8g=",
  "js/season-ui.js": "sha256-BXQccWy89Eu+XGwJ1nZgfBTR77Dt0EjqCsP1JDHk/rQ=",
  "js/season.js": "sha256-ImFvtWRhzsaogME+1+EUVgIBpSFO1iy6WchZSGm1RJ0=",
  "js/setup.js": "sha256-7sgW97g8cK4vqP2jekzEOlySmZ8Qw3WYMAZrTPlQryo=",
  "js/sim.js": "sha256-Zf9Mk9fU+8uXjspOekX2xU+OWRezzXwFE3U90a6G4vg=",
  "js/simdrive.js": "sha256-A13tV8yJZ10vl7ytP/dXNtP6ADjLwR+tBFYMB4bzb9Y=",
  "js/sound.js": "sha256-FzvMTV31+iJH/Bi+Lhn4+003kTXvJqozHk3tx8bAYmk=",
  "js/speed.js": "sha256-zOkk27ve1sBWGLfWDxxx9Z+3da13OXkjkWEStDOLI8I=",
  "js/state.js": "sha256-hHBCzHMtTB/PugKRUo2pGCLQBZX1gTlVPWiO1bgcBks=",
  "js/stats.js": "sha256-3iBpx8wHfJmyZwZsmXw7lXp4Vc8oIHbH1fz1b6ae9oA=",
  "js/store.js": "sha256-zjA/YejMEjqGbK/apCpJfAalvKdK4f45yCsQeTRuxhM=",
  "js/teams-ui.js": "sha256-vlMonQfiSJO0z3VkwsaWLuk1uIWH4NAED1lRZ9+vd1g=",
  "js/ui.js": "sha256-ZbwMjqsqBT59R6M1m+QY+ikt83bAe3n6PbPRWVLNUXw=",
  "js/userdef.js": "sha256-rWPuOjvVD6+AU/bwzh4RxLvYiuFnwpUQBj0m+KKpxbQ=",
  "js/view.js": "sha256-18/VlePlnD+JmoX5G464i5XZMZhawSdZxK/UO5fJEeA=",
  "js/zoom.js": "sha256-5xsMrpAR64P1yw8mONW4LIG3uWrb/EGYAF8mi2pXfYA=",
  "manifest.webmanifest": "sha256-2hM+RYMQcrzvJTNmhgWcSN0gF5RAK+ggfouM1edT1kE="
};
const PREFIX = 'pocket-bowl-app-',
  CACHE = PREFIX + '1.10.3-6a2a94c2e0',
  full = path => new URL(path, self.registration.scope).href;

self.addEventListener('install', e =>
  e.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      try {
        await Promise.all(
          Object.entries(FILES).map(async ([path, integrity]) => {
            const r = await fetch(full(path) + '?v=1.10.3-6a2a94c2e0', { cache: 'reload', integrity });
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
