# Pocket Bowl Sideways

The version played with the phone held sideways: the field runs up the middle three quarters of the screen, in the frame of a handheld
console: scoreboards, a pad and a button on either side, one side for each thumb. This is the main version. The older upright one is kept as
it was, as a separate game with its own files.

A retro 11-on-11 football game. Plain ES modules, no build step. Serve the folder with any static server
(for example `python3 -m http.server`) and open `index.html`.

## What is in the game

Five formations, handoffs, quarterback runs and scrambles, passes, play action, punts, kickoffs, field goals, extra points and two-point tries; four three-minute
quarters, three timeouts a half and overtime; fumbles, interceptions and stamina; a chip-tune crowd and music. There are twelve
teams, each with its own coach: pick yours and the computer's, then play both offense and defense, calling your own defense.

Before a pass, tap a receiver to give one man a hot route: go, slant, hitch or drag, a comeback for a man split wide, an out for the others. A tight end can also be told to block.

Franchise mode: pick a team, choose a coach, cut it down to a $200M salary cap, take turns signing free agents, set the depth chart, then play
sixteen weeks and the playoffs. Every other game is simulated with the real game engine. Everyone has an age, a potential and a
contract, and a page with his ratings, awards, game log and past years. A record book keeps the best games, seasons and
careers, and great players go into the Hall of Fame when they retire. One franchise is saved, after every move and every game.
Then the next year begins: some retire, the young grow and the old fade, contracts run out and can be renewed, and after free
agency comes a three-round draft of 40 rookies and a last round of signings.

The LAB button on the title screen, and under PAUSE during a game, holds features that can each be switched off: a defense that adapts to what you keep calling,
receivers who slip past the man on them, throws that stray when the quarterback is running, pump fakes (yours and the computer's), and weather. The weather is picked beside the teams for PLAY and the
test scenarios; in a franchise it is random.

The defensive alignment shown under your score, and the test scenarios behind the TEST button on the title screen, are for testing.

## Layout

| Module | What it owns |
|---|---|
| `js/main.js` | Frame loop, boot, reload while open |
| `js/state.js` | Shared state: `G` (score, down, mode), `world` (qb, receivers, line, defense), `ball`, live input |
| `js/constants.js` | Field size, helpers (`clamp`, `nearest`, `$`, `el`), canvas and DOM handles |
| `js/game.js` | Rules of play flow: starting a game, snap, quarters and the clock, the try after a touchdown, next play |
| `js/play-end.js` | How a play can end: touchdowns, turnovers, tackles, downs, the stats they earn and the banner |
| `js/rules.js` | Timeouts and the running clock, when to go for two, how overtime is decided |
| `js/overall.js` | A player's overall rating (OVR) by position, and a team's: the average of its starters |
| `js/roster.js` | Players, their permanent IDs and ratings (SPD STR ACC CTH BLK TKL COV BSK JUK AWR PRS STA) |
| `js/players.js` | Building a player from ratings, movement, stamina, fumble chance, the jump and dash |
| `js/playbook.js` | Offensive plays, and running them the other way round |
| `js/calls.js` | The defensive playbook: four packages of four calls, who covers whom, and where all eleven line up |
| `js/view.js` | The screen's shape, the field's window, the thumbs' sides, and turning everything when the phone is held upright |
| `js/lab.js` | The LAB switches |
| `js/adapt.js` | THEY ADAPT: what kind of play they expect and how they line up for it |
| `js/momentum.js` | MOMENTUM: nobody stops or turns in an instant |
| `js/catching.js` | How a receiver goes after the ball, the chance of a catch, and the balance and speed he makes it with |
| `js/weather.js`, `js/sky.js` | The weather, its picker and its effects; drawing it |
| `js/scout.js` | The OPP ART, TYPES and AUTO SUBS switches in the settings |
| `js/zoom.js` | The player's own zoom setting, the - and + in the settings |
| `js/speed.js` | The player's own game speed, the slider in the settings |
| `js/menu.js` | PAUSE and SETTINGS: your settings and the way to the main menu |
| `js/setup.js` | Lining both teams up for a play |
| `js/hot.js`, `js/pump.js` | Hot routes before the snap; pump fakes and who buys them |
| `js/sim.js` | Per-frame simulation of a live play |
| `js/defense.js` | Defensive AI: rush, man, zone, deep safeties, jumps and dashes |
| `js/bodies.js` | Nobody runs through anybody: men are pushed apart and turned around each other |
| `js/jump.js` | THEY JUMP ROUTES: defenders who break early for a kind of route they keep seeing |
| `js/spy.js` | The spy THEY ADAPT puts on a quarterback who keeps running |
| `js/tackle.js` | Tackling: when a defender lunges, how old his picture of the runner is, and everyone running out his stride after the whistle |
| `js/fallen.js` | Drawing a player who is lunging, falling or on the ground |
| `js/blocking.js` | Blocks (line, run plays, after a catch), how long they hold, and the pocket push |
| `js/scramble.js` | Receivers working to get open after their routes |
| `js/passing.js` | Aiming, throwing, the ball in flight, catches, drops and break-ups |
| `js/moves.js` | The ball carrier's side step, stiff arm and dive |
| `js/userdef.js` | The player's defender: move, switch, dash, jump |
| `js/late.js` | What the clock and the score ask of a coach's offense at the end of a half |
| `js/panel.js` | The game stats under a player's ratings in the side panel |
| `js/ai.js` | The computer's offense: play caller, quarterback (reads, throws, scrambles), ball carrier, field goal roll |
| `js/huddle.js` | The buttons between plays: run the coach's play, pick your own, the last one again, or on defense watch one play (SIM PLAY) or skip their drive |
| `js/moments.js` | Big moments drawn after a play: the shake, the touchdown celebration, the chains moving |
| `js/popups.js` | The small words over players (CONFUSED, JUKED!, SACK!): when each shows, which one wins, and keeping them apart. Drawing only |
| `js/popfx.js` | Each pop-up word's motion and effect, in gold or red |
| `js/report.js` | The halftime and final screens: score by quarter and the top players |
| `js/season.js` | Season rules: schedule, standings and tie-breaks, playoffs, adding up stats. No drawing or saving |
| `js/franchise.js` | Franchise rules: contracts, the cap, cuts, free agency, the draft, the turn of the year, the computer's teams, the depth chart. No drawing or saving |
| `js/coachfit.js`, `js/coach-ui.js` | How a coach suits a roster; the pages to change coaches |
| `js/badges.js` | Pixel badges of the old traits, kept for later; nothing uses them yet |
| `js/people.js` | Ages, potential, growing and fading, and made-up new players |
| `js/season-ui.js`, `js/franchise-store.js` | Moving between the franchise's screens, playing and simulating its games; saving it |
| `js/home-ui.js` | The franchise between games: its home screen, the league and MORE |
| `js/office-ui.js`, `js/squad-ui.js` | The top of every franchise page and the offseason's steps; ratings with the depth chart, and contracts |
| `js/signing-ui.js`, `js/deal-ui.js`, `js/player-ui.js` | Free agents and the draft; the pop-up that settles contracts, picks, cuts and hires; a player's page |
| `js/parts-ui.js` | What those pages are built from: boxes, table rows, tabs, money |
| `js/simdrive.js` | SIM DRIVE: playing out their drive without controlling it |
| `js/coverage.js` | Lockdown coverage: who was on each receiver, and whether he was seen as covered |
| `js/awards.js`, `js/awards-ui.js` | MVP, OPOY, DPOY and the first and second All-Pro teams (AP-1, AP-2): the scoring, and the screen |
| `js/player-table.js` | The one table for players: position, name, overall, then what the screen needs |
| `js/records.js`, `js/records-ui.js` | The record book and the Hall of Fame: what is kept and who gets in; the page |
| `js/season-stats.js` | The season's stats screens: any team's players, league leaders, a player's games and years |
| `js/camera.js` | What part of the field is in the picture: closing in after the snap, backing off to show what the player needs |
| `js/quicksim.js` | Plays a whole game between two computers without drawing it |
| `js/store.js` | Keeping things between visits: the browser's own storage, and the viewer's private saved data where there is some |
| `js/kicking.js`, `js/draw-kick.js` | The kick meter for field goals, punts and kickoffs, and its drawing |
| `js/punt.js` | Punt and kickoff returns |
| `js/input.js`, `js/keyboard.js` | Mouse and touch; the keys |
| `js/ui.js` | The scoreboards, the play-call screen, timeouts, title views |
| `js/defcall-ui.js` | The defensive play-call screen |
| `js/archetypes.js` | What type each player is, from what stands out in his ratings, and how that changes what he does on the field |
| `js/jobs.js` | Who is on the field and who runs which route: types, downs and tired men |
| `js/stamina.js` | Stamina from one snap to the next, and who needs a rest |
| `js/coaches.js` | Coaches: play calling and defensive tendencies |
| `js/teams-ui.js` | Picking your team and the opponent |
| `js/roster-ui.js` | Roster screen: each team's players and ratings, and its coach |
| `js/stats.js` | Game stats and the stats screen |
| `js/guide.js` | The ratings guide screen. Its text is written by hand: update it when a rule changes |
| `js/sound.js` | Sound effects |
| `js/ambience.js` | The crowd and the music, generated in the browser (no sound files) |
| `js/render.js`, `js/art.js` | Drawing the field and players; route and defense art; the yellow ring under your man and, on defense, the red ring under whoever you see with the ball |

State that changes during a play lives on `world` (for example `world.qb`), not in module variables, so any module can read it.

## Both sides of the ball

`G.off` is who has the ball ('home' = the player's team, 'away' = the computer's). The simulation always runs
with the offense attacking up; when the player is on defense `G.flip` mirrors the picture so the player's team still faces up.
`G.auto = true` makes both teams computer-controlled, for test games.
