/* Keeps the whole game on the phone. build.mjs fills in the list of files, each with its fingerprint, so a copy is only
   ever complete and from one version: a file that does not match fails the download, and the old copy carries on. */
const FILES = {
  "app/app.css": "sha256-YoxluIsagY6dEJr2LiOCCTzWqZDOegNxtC52kOWk7+Q=",
  "app/app.js": "sha256-MntoY+BN5wI703tbPq5dCNYMgpAMTsSZ492iNev2QFY=",
  "app/fonts/OFL.txt": "sha256-cFlgwygaV2XswLWb1O18pZ7tFldIB2vC/D6P2/65RLA=",
  "app/fonts/press-start-2p.woff2": "sha256-QhRLl70pQupgbl2IBoTq4Pe+XIBL3Vex+qxajXaZrm4=",
  "app/icons/icon-180.png": "sha256-bCQSV4f6fYFh09uVQNalookvcgAeB7ad7izYNpAXJhk=",
  "app/icons/icon-192.png": "sha256-aYgnKCjf2aDirSQqrIqQnM7VNBnaXIaXBThJSz3q6hs=",
  "app/icons/icon-512.png": "sha256-RradKyqd2A9019hDLzeM8MzdN1LmUDCLKSmHQXNl+gw=",
  "app/icons/icon-maskable-512.png": "sha256-EAx+S/7dnQ+8ykm+A5MI6Asf70e8aj5vPNTbqNZBW1Y=",
  "app/saves.js": "sha256-vxJOyHRNsNjv/Z4mvYvbiMBESgaSxRhViRcXj7E6ImE=",
  "css/style.css": "sha256-CwmCsLrlPR3O5UzjbQkpE4e2D4RrhQzK1QXm5fcL+Sw=",
  "index.html": "sha256-X3ZSw+/aIjIrazJd3GpgmftSQ9mu9rvmo0HHqN7peEw=",
  "js/ai.js": "sha256-x4WcbOlTZfhVWr4oZYR76ljGdzB612QafH6svaHna0g=",
  "js/ambience.js": "sha256-cxGihpcEPPTqHIk0uW63fK+sAsxAB0CzCLgdP3EqLxY=",
  "js/archetypes.js": "sha256-UAgmL7s07l2/dBoqigEqbIz2j8OUw/NxIL7Dg5TfT5o=",
  "js/art.js": "sha256-zCR9eEmg/TC6gVJMjFvwFez4LLCJNfDDSsEAD7ZE8qY=",
  "js/awards-ui.js": "sha256-TDLQ7VrcCef+FJf/crEtvfTGVFwWhOHXo4g/jmGOqfY=",
  "js/awards.js": "sha256-0wVgq1Z25AqXDSeRulBIOshhQGuOJ/y5LEaoEs5JdEE=",
  "js/badges.js": "sha256-ONR2UfsjKwX9qgQOBUw/yqWaLReCSi41ni3ArUr5DnE=",
  "js/blocking.js": "sha256-OG+xe63I/3Bw5jg6I4wkCPFi0PQH339WpfVhOqff4GY=",
  "js/calls.js": "sha256-Y7yYMQdq6359ZSZE0S3rSpx5OhPMOaL48XIRJPV4DeI=",
  "js/camera.js": "sha256-Y+7r8f4kP3nuf3RoZmVWb5WkMuvBR5JMzgET+Jh/gUY=",
  "js/coach-ui.js": "sha256-fBsLqO/QnwzZy/2N+EtnOzqonBwn09d/xIXTKn5mgDU=",
  "js/coaches.js": "sha256-DD/aAZwB6+7f1lq/j/kDjiwvBBKVZWn0amSgfkjP5O0=",
  "js/coachfit.js": "sha256-vuKJnAgNjPEsvugoa3nB8Z+n536Jq4NygqaTYMwdrTc=",
  "js/constants.js": "sha256-QBXA4Ow0T2Quo+xYz9Pac0CvH6sFmH0xddWfmPlW5q8=",
  "js/coverage.js": "sha256-nYVFxtQEELhJvwW5lRJuUN0Obuk/VprxpvCkXDY5GLY=",
  "js/defcall-ui.js": "sha256-pH1rukmaXrBDQmftkfgbwccovF8fOMOUx3veF0R3lmo=",
  "js/defense.js": "sha256-9puHd29KSDG/Q42xR8vETtbVPFlAdtZP5VyOx0U8raA=",
  "js/draw-kick.js": "sha256-qQV5/jDryMMpDDtlnt99N8/ohtonjtlKBR7qm0/KSUg=",
  "js/franchise-store.js": "sha256-PBlImR+ZamOeF3LaWAgV2kRUTXCpm8uIb8Xx4AAruas=",
  "js/franchise.js": "sha256-WXHCC/kYG1p52nzn+zyR7duQVyv+m/+/dmXqbHEp11o=",
  "js/game.js": "sha256-DHasTV4eVOy3P6eplnwOxLWOgqc9kFFm/RCOXfW5Ixs=",
  "js/guide.js": "sha256-+o+B6tECKokrF6yYn832HK1woxYu54xGk5U0vetsuJs=",
  "js/huddle.js": "sha256-/DsWIZ9jsbyUktnYT9tBwuEWCB+rJXQQ9GxHiirrd5M=",
  "js/input.js": "sha256-58hRbJrJCmux9R1IfDfYTcbtae4iiQFGQLOZT2yOa3g=",
  "js/kicking.js": "sha256-eKrk9XJPpWfbyf73rsUPXfkBRqcAD3w3NJZ2rJnrROA=",
  "js/main.js": "sha256-FfRrly3ogn9gtrccB3adhbcmNZxDCUmz1X9LQuAqmgo=",
  "js/menu.js": "sha256-BRDsBb7j6J5nU6FvAl3hYG/L36XzT+BC/IHBrixtYSk=",
  "js/moments.js": "sha256-kmzsNWO+h45F6BmBIJ1E3UIjpqNuU+ODWMOItxxSrfY=",
  "js/moves.js": "sha256-KQ7YnXXhGPZZdYx41u+ZOaO01L+GrBMvNOTeyQucMVM=",
  "js/office-ui.js": "sha256-M55NRuO677ctDA3Ac3PRZljrkJrH/vgk6v1b0ik5MnI=",
  "js/overall.js": "sha256-Ia+tXp9NoDw9HX4+q/FYdoT9XPT+coO6KacnRMjcHYo=",
  "js/passing.js": "sha256-HCL4sYZq8gA+UJfa9e93xnZ/78UvA8Wr3HtuELCQahk=",
  "js/people.js": "sha256-C8jFpkGLIUQBTayhmhShxD7lmPxIiYJWOV4VW/mrndU=",
  "js/playbook.js": "sha256-VlHDKJV5LLgEEzdIgeE64EcQg7CMrbvjq3Ea75LUU90=",
  "js/player-ui.js": "sha256-+n3fLuQEVVmGWSAiF2N95Jhpf2phegQFhkjeryS03ro=",
  "js/players.js": "sha256-d8DD7o4W08I/RD9su3VWTJ7YeEEZJslAMMsbRCQ38j0=",
  "js/popfx.js": "sha256-UJgYlbk6XvlfsyxkTNI8YsO6nCfcYddp+bhVlq/MCOg=",
  "js/popups.js": "sha256-3AT2phEYzn6F4J7/gi6hWMvFQAecb896wM9PAVz3pw4=",
  "js/punt.js": "sha256-C06fSsj0XCTLSjxUuC88BLIwIbPNG2/NZqo/1f5EZyM=",
  "js/quicksim.js": "sha256-nwF+N/fXe5awRMcRGVE9UJzRL8Bc6NxlKk2S/UPYM28=",
  "js/render.js": "sha256-XuziD/wdm+SJqO79IO/DzA0Nv+aqWEvrwSsRwwNQIbU=",
  "js/report.js": "sha256-s6f49tY4GicYCk9plkWj3lqXKcKKiewYeKZZtwXo604=",
  "js/roster-ui.js": "sha256-K5s2gGRhiXjfSRkCBZKTd/4KcqLoGu11uVak4PDwkSE=",
  "js/roster.js": "sha256-qydEBv9hIg+DwrQBOjvPuaKyzYxxBf2kJ28+OISPg1Y=",
  "js/rules.js": "sha256-oknuFK6iWUbzGFjkD75c/RoHGXaHZZIKi5xxZP35xSc=",
  "js/scout.js": "sha256-H9HLhzTQ6g4lQWZR2O/6v63oa6BEgouDuxZdLu13Kyg=",
  "js/scramble.js": "sha256-GzgvGyc/S1GQKQbw3Ndia9CGJIQYy6l+KZaQmvo/dd8=",
  "js/season-stats.js": "sha256-BDo+Um5PEHbvdlLEkU43lJ8qIngvWOCyUA6rKNel8BU=",
  "js/season-ui.js": "sha256-1Xa83PZnsKHav+TX8VjIqR1mrOwBafkSi5Oalt+i3Wg=",
  "js/season.js": "sha256-3hOSx9zHGaIbHgJgiERcstT0z+IVVW8GuwJDfKFqBh0=",
  "js/setup.js": "sha256-WySZhaIgIj1AWTsR2CA34+e+R/Z5dT466E0iVE+4L+8=",
  "js/sim.js": "sha256-wMZa3R6CmdJwIVbPkvhqBhtC1P9YOqZfF5PrzW5XsBk=",
  "js/simdrive.js": "sha256-A13tV8yJZ10vl7ytP/dXNtP6ADjLwR+tBFYMB4bzb9Y=",
  "js/sound.js": "sha256-FzvMTV31+iJH/Bi+Lhn4+003kTXvJqozHk3tx8bAYmk=",
  "js/speed.js": "sha256-zOkk27ve1sBWGLfWDxxx9Z+3da13OXkjkWEStDOLI8I=",
  "js/state.js": "sha256-f5qicdnXqC+WYP3JLFUYuzK7UMMt+8Qpx0gIAEJDzyY=",
  "js/stats.js": "sha256-3iBpx8wHfJmyZwZsmXw7lXp4Vc8oIHbH1fz1b6ae9oA=",
  "js/store.js": "sha256-22BYwcQUn4KhRlDdFw5stkt2xkE82FcIE6/Cake6C+Y=",
  "js/teams-ui.js": "sha256-OvtbMga2+37UDZRaEsL18AvaiZ9qxM9nW6jxQYG/F0M=",
  "js/traits.js": "sha256-sMUjPylco68IhPrGdQRR17d1MwzN91F6B4CQbcgnyEk=",
  "js/ui.js": "sha256-At7lQbtVuF68W82ldQLLGC76dXKtBentGZe7RGPZWR8=",
  "js/userdef.js": "sha256-rWPuOjvVD6+AU/bwzh4RxLvYiuFnwpUQBj0m+KKpxbQ=",
  "js/view.js": "sha256-Ly6KJ0sjdmr5m8bV42LCUYC/FJUwzpivSo/zR0q7XOs=",
  "js/zoom.js": "sha256-5xsMrpAR64P1yw8mONW4LIG3uWrb/EGYAF8mi2pXfYA=",
  "manifest.webmanifest": "sha256-2hM+RYMQcrzvJTNmhgWcSN0gF5RAK+ggfouM1edT1kE="
};
const PREFIX = 'pocket-bowl-app-',
  CACHE = PREFIX + '1.19.1-5416a0c143',
  full = path => new URL(path, self.registration.scope).href;

self.addEventListener('install', e =>
  e.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      try {
        await Promise.all(
          Object.entries(FILES).map(async ([path, integrity]) => {
            const r = await fetch(full(path) + '?v=1.19.1-5416a0c143', { cache: 'reload', integrity });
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
