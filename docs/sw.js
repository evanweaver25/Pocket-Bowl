/* Keeps the whole game on the phone. build.mjs fills in the list of files, each with its fingerprint, so a copy is only
   ever complete and from one version: a file that does not match fails the download, and the old copy carries on. */
const FILES = {
  "app/app.css": "sha256-YoxluIsagY6dEJr2LiOCCTzWqZDOegNxtC52kOWk7+Q=",
  "app/app.js": "sha256-BW89LMPVw/C73syMad0NBsnV2Q+MCraJhzs0TpByXco=",
  "app/fonts/OFL.txt": "sha256-cFlgwygaV2XswLWb1O18pZ7tFldIB2vC/D6P2/65RLA=",
  "app/fonts/press-start-2p.woff2": "sha256-QhRLl70pQupgbl2IBoTq4Pe+XIBL3Vex+qxajXaZrm4=",
  "app/icons/icon-180.png": "sha256-bCQSV4f6fYFh09uVQNalookvcgAeB7ad7izYNpAXJhk=",
  "app/icons/icon-192.png": "sha256-aYgnKCjf2aDirSQqrIqQnM7VNBnaXIaXBThJSz3q6hs=",
  "app/icons/icon-512.png": "sha256-RradKyqd2A9019hDLzeM8MzdN1LmUDCLKSmHQXNl+gw=",
  "app/icons/icon-maskable-512.png": "sha256-EAx+S/7dnQ+8ykm+A5MI6Asf70e8aj5vPNTbqNZBW1Y=",
  "app/saves.js": "sha256-0txf2g0A3v5+8G04FJytlQm7b5fpDTZmsubyWegh52Y=",
  "css/style.css": "sha256-W30OZjFo4hHJYEajnPIJ6Msq8aau1NdskcPzaCkYJr8=",
  "index.html": "sha256-Yz9YZLjSaDMtNQI3e8hVnR5ptLOnEwHahffoKTM2OKg=",
  "js/ai.js": "sha256-KX4hcCu/gGo45AGYyy10hL9HdQdrkBiMP8yoi6NRkJQ=",
  "js/ambience.js": "sha256-fWgMHN3f7PqlUz+jddfAHFKHW6GRmlhaWrgkPJzFYQw=",
  "js/archetypes.js": "sha256-MSPrVDlSWcV9qhPq7vCSm9XooC6Cwm/8n9oUsCxMZM8=",
  "js/art.js": "sha256-KlPcc0ORmVS19aHWaohkYf5R6Ahl4V2EdYoKcBQxSEY=",
  "js/awards-ui.js": "sha256-nZ9GPizF4rrgcdtj7Fn7tP124ibpbZgoQj0ieZMmeJo=",
  "js/awards.js": "sha256-GYEDOC+OHgwvw0JaCRE+ocazQlQk8Fo3dlXGypEuSHY=",
  "js/blocking.js": "sha256-LJKfzjXTtVkaXOFTn9fvQAMpFUxqwZ374hli/iARNmc=",
  "js/camera.js": "sha256-KN4kAe7s57H88C5FmgVOgTbtaOlSOwxrqDr/kskMrgc=",
  "js/coaches.js": "sha256-j6sQ5UEcqAuDO/+p9PMx+0N9iyLOySlZ0mSaqD0AM3k=",
  "js/constants.js": "sha256-csdVZX3RMHjGuhijFGl48HgCkALFiYT9rJS6ooJF1aU=",
  "js/coverage.js": "sha256-kafPsYrFu1vVfvIsyI9Db5Iue5oU8xEp+eCVJ++HnRE=",
  "js/defcall-ui.js": "sha256-5C50ecHA4XRfzyFyeIOYMpnXF//BOeNOY5P0WKLyISw=",
  "js/defense.js": "sha256-A+yHIpckeaeh1C4fmE2aF3s1LHo5A+d3DRMNvh/TUk0=",
  "js/draw-kick.js": "sha256-0PKDo5hHdpzO9BOramNfDManGAkIInrnRAebci5rcUs=",
  "js/edits.js": "sha256-aoi7griRHNMhU8rByeajk8cT4OQKvsR3DKrGIlaTtJk=",
  "js/game.js": "sha256-O0IUQxEo5Blc/oZde7ZQQABap1OPQ4Y86/AZuxJmMHg=",
  "js/guide.js": "sha256-SU1oMFVUgztbIVfUvYcT/rTNN1wzBFpyKZ4AMzWO4m4=",
  "js/huddle.js": "sha256-vOJzOWHl17EvZMUXWaiSFhVqb0u6NgIeDpH0PzR2plk=",
  "js/input.js": "sha256-rt4O9+oWYLhNAq0jx3wYBLbRzCLLoBGBqJ+1J78ItMU=",
  "js/kicking.js": "sha256-LPXq0EEgsS/DpGbnEpq8kmPe+GDnY5mxawaG+fPLx1k=",
  "js/main.js": "sha256-x6PmFDtnjUjbpdo9Xf8U3Zrvx4aIXRN0KJo9AOE5r5w=",
  "js/menu.js": "sha256-BRDsBb7j6J5nU6FvAl3hYG/L36XzT+BC/IHBrixtYSk=",
  "js/moments.js": "sha256-fEwtS8ntA+0Ij3Yw0Nc2/J850r0Z+0GMWFMluT/KyNI=",
  "js/moves.js": "sha256-UJj/ArhudP3UrikfKDmd6ejhENkm/uD756VTzqevY8U=",
  "js/overall.js": "sha256-oS9sjaGoOqQsNs7vDqmA9t6Lpq4L0tml7OKmpGsf9pE=",
  "js/passing.js": "sha256-6QSuisQaOpNjwvgySKHblIUktPBAMup7FzRsBXBinKM=",
  "js/playbook.js": "sha256-rT6E4pBOMkqJBkGDO5nFk6KT1lFMg/bDf/ucwKUWhxs=",
  "js/players.js": "sha256-syjeFUBJS4FfYu2EsjslL294zAnFhtaGZCxhE0jHqNI=",
  "js/popfx.js": "sha256-d9LsUHTPpZ7NyGXbPu5IXdTm1RuvdB/UNwPKU/myXjc=",
  "js/popups.js": "sha256-MezsnieCmsnZIA7wODOL6W0nb0Z01XSUcGUPBy/1IAY=",
  "js/punt.js": "sha256-Qi4eT511fj7KVInlSou/Q/RASwNUSVSOwnTwsEkzpqI=",
  "js/quicksim.js": "sha256-5lgVZNPoq6LoBDmdPi+q/8aBX/2ulgKS/WhH+NtO30o=",
  "js/render.js": "sha256-kOv2iFCF3a6j2i2s6K6WwafDQ2snpRHyBjnKAYbn/6E=",
  "js/report.js": "sha256-ueMIRXy2zo9LqJtlrTXmomfTfdroqrLOKkWmJmiLX64=",
  "js/roster-ui.js": "sha256-5ag/+t1/ld6fDXR9X+GVEFqVo6SaHv/+5avHlYcprl4=",
  "js/roster.js": "sha256-Iinh9Ci3/SamEIfJ0FRQNlqC5IBmeY34QpVLT70j3CY=",
  "js/rules.js": "sha256-oknuFK6iWUbzGFjkD75c/RoHGXaHZZIKi5xxZP35xSc=",
  "js/scout.js": "sha256-ZWqjpDmiwdxxAGNVb/d2RH8z3CRy+nV9cp0RlgrIWvc=",
  "js/scramble.js": "sha256-GzgvGyc/S1GQKQbw3Ndia9CGJIQYy6l+KZaQmvo/dd8=",
  "js/season-stats.js": "sha256-BkjQ4Iha8zy3Mm2XfgjD4swRHZNVa5P44yGRen7JO00=",
  "js/season-store.js": "sha256-uii6rD+1W5lOo+ZDZI30HL/BxBdWUWCACITqJPdBmRg=",
  "js/season-ui.js": "sha256-/dVwCjhtq5EgLS+eeDVAo2/aiyf67LKGzzUZly/qExA=",
  "js/season.js": "sha256-VCMthdiOD74yk36xwQ7IwOayNyygC3pNXNMqG/OtdhE=",
  "js/setup.js": "sha256-g/Nm457A653teoNMPce+EuYmNd1gs8dcfConIigRJMk=",
  "js/sim.js": "sha256-TLXcw6dangO5xhgIvYSyW7ZM1VRpPT4WOjT2P0HNLis=",
  "js/simdrive.js": "sha256-A13tV8yJZ10vl7ytP/dXNtP6ADjLwR+tBFYMB4bzb9Y=",
  "js/sound.js": "sha256-FzvMTV31+iJH/Bi+Lhn4+003kTXvJqozHk3tx8bAYmk=",
  "js/speed.js": "sha256-cE7jiMo1Q4VKl82bbcJ7sKYLLIId3Vs3yHFH6cIg44g=",
  "js/state.js": "sha256-hwj2dUlhWOTiBvHlsNi11wrIMst2tgo5j3HkaTKJpG0=",
  "js/stats.js": "sha256-OgYdnualwijAPMLqAZagYu/vJIeG7nkwEaYwI5F6o10=",
  "js/store.js": "sha256-x0kMOnEbUAoBYBb0nsoi/BtfqOqJLb9v09JEaCtziu4=",
  "js/teams-ui.js": "sha256-wv7s+DBoN9YW/c/itxLwSvi8KsuMWMegQ/ujmMdmzWM=",
  "js/ui.js": "sha256-ho2Kcdpc9trRQtKpPyhKMFeII8hIqFUWyO4SzRwnups=",
  "js/userdef.js": "sha256-rWPuOjvVD6+AU/bwzh4RxLvYiuFnwpUQBj0m+KKpxbQ=",
  "js/view.js": "sha256-j9XFfiNgryoc4eAqh2IMpqTlzI9FAMb5T/yett6p5u4=",
  "js/zoom.js": "sha256-m5ZXOxjT+QJt89rtsRkm1Wu2nrW4RMm87vlUTNNubKI=",
  "manifest.webmanifest": "sha256-2hM+RYMQcrzvJTNmhgWcSN0gF5RAK+ggfouM1edT1kE="
};
const PREFIX = 'pocket-bowl-app-',
  CACHE = PREFIX + '1.7.0-5491c34bb8',
  full = path => new URL(path, self.registration.scope).href;

self.addEventListener('install', e =>
  e.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      try {
        await Promise.all(
          Object.entries(FILES).map(async ([path, integrity]) => {
            const r = await fetch(full(path) + '?v=1.7.0-5491c34bb8', { cache: 'reload', integrity });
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
