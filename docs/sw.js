/* Keeps the whole game on the phone. build.mjs fills in the list of files, each with its fingerprint, so a copy is only
   ever complete and from one version: a file that does not match fails the download, and the old copy carries on. */
const FILES = {
  "app/app.css": "sha256-YoxluIsagY6dEJr2LiOCCTzWqZDOegNxtC52kOWk7+Q=",
  "app/app.js": "sha256-UB56aeK45cmgybtJO12vcPGlNMejK0QGDZzdLWA+T00=",
  "app/fonts/OFL.txt": "sha256-cFlgwygaV2XswLWb1O18pZ7tFldIB2vC/D6P2/65RLA=",
  "app/fonts/press-start-2p.woff2": "sha256-QhRLl70pQupgbl2IBoTq4Pe+XIBL3Vex+qxajXaZrm4=",
  "app/icons/icon-180.png": "sha256-bCQSV4f6fYFh09uVQNalookvcgAeB7ad7izYNpAXJhk=",
  "app/icons/icon-192.png": "sha256-aYgnKCjf2aDirSQqrIqQnM7VNBnaXIaXBThJSz3q6hs=",
  "app/icons/icon-512.png": "sha256-RradKyqd2A9019hDLzeM8MzdN1LmUDCLKSmHQXNl+gw=",
  "app/icons/icon-maskable-512.png": "sha256-EAx+S/7dnQ+8ykm+A5MI6Asf70e8aj5vPNTbqNZBW1Y=",
  "app/saves.js": "sha256-vxJOyHRNsNjv/Z4mvYvbiMBESgaSxRhViRcXj7E6ImE=",
  "css/style.css": "sha256-nxVPD54FhJaRI8BwA/u8SODfMvSFnSlYqCLeyjGPCfg=",
  "index.html": "sha256-qhBIHBXjsjzsBoPki6P/KP7yaUPKovtEqDS6ETuQnAk=",
  "js/adapt.js": "sha256-pb9q1SUR27O3mdOlWH1BCZ1wQC6NUvYMAtlP8NAzTpc=",
  "js/ai.js": "sha256-QgZNcwRy36mHKn6LyAhZPsfU0RHa8B+BQl1jQ8wG92M=",
  "js/ambience.js": "sha256-oGFXVwQbWDlvtfr8E4sN5ILPZd7yUbS+HT+5cfqnWHY=",
  "js/archetypes.js": "sha256-a/Pu7dT3aW7yYrFieoycuuGdJylHus/8VbcD/ES5YxU=",
  "js/art.js": "sha256-iKM8eExeXcaL5VcE76v2iqseHQFswjIeH5X/qqw16Zw=",
  "js/awards-ui.js": "sha256-wr4c+cEd3E+9SbRQv3vUAgHXQhucB9BWtqCnJ+KSwRI=",
  "js/awards.js": "sha256-4PkuiJgJpKoww08sm266KuPr3YglcoMBLIU+ywDUAGc=",
  "js/badges.js": "sha256-6auJ1ub86xp4O3ZXZTFmg/rXfdaEmjjS1D5O7DOQhF0=",
  "js/blocking.js": "sha256-g4da/whTm1tWbwhjK/Guel/W0i9xwJb8CDYhpjlgjI8=",
  "js/bodies.js": "sha256-daz9TzmI7ONnyCGYLyPoCcZkfXvDrKTvuNAICCn9DIY=",
  "js/calls.js": "sha256-lK+/xpAoiDMw4qLMkrPUIOYpIp0qqMjJkNM9pE03qQM=",
  "js/camera.js": "sha256-Y+7r8f4kP3nuf3RoZmVWb5WkMuvBR5JMzgET+Jh/gUY=",
  "js/catching.js": "sha256-vQofpgF9SL+2MXbK8XcbBthnmAnjWWaAutf/vNX0LsQ=",
  "js/coach-ui.js": "sha256-BPpH82AOoDA5FGtD1HsIPpT/9uK1AZ3vvW22z5cN2go=",
  "js/coaches.js": "sha256-FW5N8+66lChaTh10VwQe/pTOxtGiiRDOBd/fo5fNogA=",
  "js/coachfit.js": "sha256-vuKJnAgNjPEsvugoa3nB8Z+n536Jq4NygqaTYMwdrTc=",
  "js/constants.js": "sha256-SyxbUNazCIIj8b5O1if8wHnho3yGwZy/HBagfXs1d9I=",
  "js/coverage.js": "sha256-80YDxxXwX2ayFDDPtFYm+V534DzigDvf6KtohbO0Al0=",
  "js/deal-ui.js": "sha256-neHXVucDhH18YmUT6THQqteyUfB7OX5r5SIJ9l6GTjk=",
  "js/defcall-ui.js": "sha256-9nf0MKSQl7y/hGIQxDcpgsBl4cvMtCy9otmRDRuL9M0=",
  "js/defense.js": "sha256-goPa6+/69NRC2IJcscNNidvhXpPZzTWwTJRlSD8T8ak=",
  "js/draw-kick.js": "sha256-Ik7CC3AgBO/x6PewuQB4RX+RkAyQqDjBmjShxCAl/dI=",
  "js/fallen.js": "sha256-hf6tMC7O0iorFro+EwGmhYdY6T/AtMwedPz/fImOu80=",
  "js/franchise-store.js": "sha256-or4aycCTy0islVy/K8v/IBzcoqBHsTDk7oawJ/+D4S4=",
  "js/franchise.js": "sha256-XVcBFO7rG1I+lD/z1xcg7LCMUY85y2zS9n2oNTT9Es4=",
  "js/game.js": "sha256-FzSY65xCEyerjnmdmyt2hkhkidfqQueaWtFFTNTenDI=",
  "js/guide.js": "sha256-wwvDUSDhONuhY+4jm9w/8b+he7OWr5yStBMlP/yTpCM=",
  "js/home-ui.js": "sha256-vgoJbTvh6Ejd4oZ04vLVFbgqQouiH1n0JF3DaBTZzvw=",
  "js/hot.js": "sha256-kZgErkPmbB8DeTaSTv4m7QXhB+nOC6dH9qbq/qWm41s=",
  "js/huddle.js": "sha256-S651GQbiikQJrXYe6ij1Da2RyUwo14QLVEiCY4dlGm8=",
  "js/input.js": "sha256-JV99b+njFj2PgPvC+VIj4V/TMFMvbPC/cLYuYjrK0po=",
  "js/jobs.js": "sha256-Ax37ThB+0W4c4uxPspcTlHQT5v52eH0m8AepaHDBjqY=",
  "js/jump.js": "sha256-VbmYpUlhNullEMuz4YEfomu7PxTe+bi689fhMYj5G6A=",
  "js/keyboard.js": "sha256-uSVDVmz2S7u0GQftpEfuk4HT2bxcwQim94iPixMFiYI=",
  "js/kicking.js": "sha256-W60Ykr/1bqnkwfK7aj3B8NR01G29rlKg+vprTOM1mjA=",
  "js/lab.js": "sha256-ZXw92fbd4vFW56DTRpewPI8QPaxiI1RvonAJWZ5c+0s=",
  "js/late.js": "sha256-VE8TwLoRscg4P7E0rEzgO0OKW/74p9h0xshjGHGAFjI=",
  "js/main.js": "sha256-juWjlfgWmso8U6mqUEQmCSC1/+tEiXznYlnlTiUuEl0=",
  "js/menu.js": "sha256-6WGE5k8/MuDYzgfZTyyuxf1HAnslkIsAYi/CKdNEyaI=",
  "js/moments.js": "sha256-kmzsNWO+h45F6BmBIJ1E3UIjpqNuU+ODWMOItxxSrfY=",
  "js/momentum.js": "sha256-TTD44eYiZGDPo0DJvgCsBQtl27bEiyaeN+4v37C/6+w=",
  "js/moves.js": "sha256-ls9AiW9b6hTciVkop9AufAVjdoOWd5iY9k7evn+BhsA=",
  "js/office-ui.js": "sha256-VJi8mFJHvQkKxPxdA17advIT+fCb7nUWnVsqujSAb+k=",
  "js/overall.js": "sha256-USf6njOjZ0gZ3IH+9ZcZLxsqLCYzEuvU6cH2VNbK7+U=",
  "js/panel.js": "sha256-KoQMLrFrkFk5ZgBikq75ZvK9zU3MJ2Spzu9mtneayK0=",
  "js/parts-ui.js": "sha256-d3UepHQXvtFElNil+AN8YcUai19w8V9NYu64NQtpvmE=",
  "js/passing.js": "sha256-kG7K3mBE0IQDWuP99kI2XEES7J/oJSIRuW6ZhM+mBzg=",
  "js/people.js": "sha256-EXCTi4aM6uLhAUo5gk5Tp7FA+4kQQT5z9lFOEezf8x4=",
  "js/picker.js": "sha256-KRGcklPg5mYqWjO6mGa/9Zn5czR3pSyc9EQw/UfOWJM=",
  "js/pixel.js": "sha256-ym0EKrEq4k2AHIemHJw58lJEiS00yt+2Cox1FrDtCIE=",
  "js/play-end.js": "sha256-z/8wOevu0Y4IAYm4LoHsGqVfBk08RGciIH81r+klUz0=",
  "js/playbook.js": "sha256-UKTYqVo1uPqJL5e8EgiyGtvuHcgJZUcq6/TOGhF0Gxs=",
  "js/player-table.js": "sha256-XoP4Nr24NIlyKQ937TJ5u3LuVBvG3Z4l1a9/b/EqHbY=",
  "js/player-ui.js": "sha256-PZOFTZn1Mci8Nb/2ijbNKioZgKO3s5xrzGjh+KC2KXY=",
  "js/players.js": "sha256-kvMDMO+vwHFR7r31n1NfxZvHNkCy356bX42QmBXnUAQ=",
  "js/popfx.js": "sha256-cucE5AJHfYiF8ceakFD4Oi1k3ssNrCxehGPTfBeGftI=",
  "js/popups.js": "sha256-Bct1/PZ1g+NEez7Y/EYuAH3HM82u6t6mCZ+f8N00IzE=",
  "js/pump.js": "sha256-nd7ToINyX6J3NXt+DWt4wi6Bb88VeIrCy2sbmskh/vs=",
  "js/punt.js": "sha256-CT+hjxI2urpfgrq0kkpgazIskJpC378nAI6XXgPpXa8=",
  "js/quicksim.js": "sha256-nwF+N/fXe5awRMcRGVE9UJzRL8Bc6NxlKk2S/UPYM28=",
  "js/records-ui.js": "sha256-+HKKrsPimc/KT562HG0HGjF/C36raPeQidenmDifpaw=",
  "js/records.js": "sha256-kNHACSKl7bTFr6nKlrZSiPV2bxtqKVswT4RB3ySTQTA=",
  "js/render.js": "sha256-7tTwrBEZVzLkHuvpaQsoS+DKG8GYuwmLTULj4I92nD0=",
  "js/report.js": "sha256-y41RO+bQjUcbYUbcCbqA99K8zsNi9cRxhWbT+vw4SsU=",
  "js/roster-ui.js": "sha256-Dh3pwmfkKMwcLYoq3M1X1rJ8NdmOwNUS9ZcrF3E3F0o=",
  "js/roster.js": "sha256-YltnEjq1siQPpxTSzqcuKfdIbgHPpgo7+ryZVZS0jFM=",
  "js/rules.js": "sha256-DI/waA6dA2FctCxR2nFrqa7lzaRxES3ZGy2eks6pwvE=",
  "js/scout.js": "sha256-99wK/t58NUyMbeEwjtnyKR8WpZ5Iyewyyan8I8WB2iE=",
  "js/scramble.js": "sha256-GzgvGyc/S1GQKQbw3Ndia9CGJIQYy6l+KZaQmvo/dd8=",
  "js/season-stats.js": "sha256-YnP20+OhgwAnqakdBvz39p+gA6+xEUskaQLaUqh+vnM=",
  "js/season-ui.js": "sha256-Gvs/qd1Fl8dCaWl3gOJhaQG/djLwRs4iXFAJBJs9dHY=",
  "js/season.js": "sha256-QrtRhIK0gt4QwgHWNnpZya5IUx5OOmnvBP6D13mUwjw=",
  "js/setup.js": "sha256-XYYfXmW6FaUPTs/64MQM5felV2X3PqIZ9jPqTAxya2A=",
  "js/signing-ui.js": "sha256-vJ7nrBeoK35m13Ngudke0aAT4vWrgjySxrZmAnfwVns=",
  "js/sim.js": "sha256-IhHRGI64ilqQG5IPCGIscOd67heekEognvxVDn8m5NU=",
  "js/simdrive.js": "sha256-oWNyEAnCPYheGPXJkhs5aLh5YkJbLuNx2jT7Qvg8LpY=",
  "js/sky.js": "sha256-MTsN4lgrhuiGENZcHGa+ErJ1Ew/nFVjt37KsPjH2tkM=",
  "js/sound.js": "sha256-FzvMTV31+iJH/Bi+Lhn4+003kTXvJqozHk3tx8bAYmk=",
  "js/speed.js": "sha256-zOkk27ve1sBWGLfWDxxx9Z+3da13OXkjkWEStDOLI8I=",
  "js/spy.js": "sha256-71xUl9zFAGOpaJWquP/tZptPKXJu9S88PgEmjmJxqAQ=",
  "js/squad-ui.js": "sha256-9Go9/FbPpMikjLkL9Lc68p9RVcBb1tJn3EIuttgR4/A=",
  "js/stamina.js": "sha256-CNz5oKDfyhc2fYXEre/PPArjSZBO5dw0ESLxgcyzzxA=",
  "js/state.js": "sha256-FZFisO3W7srKBnKQtsbA+6j/6LJVPioS56U+Emkpqkw=",
  "js/stats.js": "sha256-o9fbfPvGN9QQgtlGN84utcCosqTLIIV8frGbBCW5ogo=",
  "js/store.js": "sha256-22BYwcQUn4KhRlDdFw5stkt2xkE82FcIE6/Cake6C+Y=",
  "js/tackle.js": "sha256-rhh8WPB41d+fhefPeGafDDQecVeCIo5BAyFPvsHksOA=",
  "js/teams-ui.js": "sha256-QMv9xGiD4qwpxd5aLh32sYadlxw333XLqs80T+jagVk=",
  "js/ui.js": "sha256-rI2T2c0bFMpXrRfC2xgefvlNm0KuMGUkZMsVbb+vY8w=",
  "js/userdef.js": "sha256-8m6sTDnn9RtsDOY+VAQ4p94VjOvL+3S2KaECfOP+noA=",
  "js/view.js": "sha256-iC/pQ7zGqkwr9ZhSKV+Vwr/n2ckb04dFuPKgjeNXIN0=",
  "js/weather.js": "sha256-YRMnBjPGpip//JeZDc+UF+7GuPdRomjixzB652Ho7IA=",
  "js/zoom.js": "sha256-5xsMrpAR64P1yw8mONW4LIG3uWrb/EGYAF8mi2pXfYA=",
  "manifest.webmanifest": "sha256-2hM+RYMQcrzvJTNmhgWcSN0gF5RAK+ggfouM1edT1kE="
};
const PREFIX = 'pocket-bowl-app-',
  CACHE = PREFIX + '1.70.3-45d11ba9c7',
  full = path => new URL(path, self.registration.scope).href;

self.addEventListener('install', e =>
  e.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      try {
        await Promise.all(
          Object.entries(FILES).map(async ([path, integrity]) => {
            const r = await fetch(full(path) + '?v=1.70.3-45d11ba9c7', { cache: 'reload', integrity });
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
