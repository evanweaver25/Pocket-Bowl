/* Shared mutable game state: the score and down (G), the players on the field (world), the ball, and live input. */
import { PPY, START_Y } from './constants.js';

export const G = {
  mode: 'title', // title, huddle, call, dcall, pre, live, kick, dead, pat (the try), half and final (the reports)
  started: false,
  home: 0,
  away: 0,
  q: 1, // quarter (5 in overtime), the seconds left in it, and whether this mode keeps time
  clock: 120,
  clockOn: false,
  down: 1,
  losY: START_Y,
  fdY: START_Y - 10 * PPY,
  t: 0, // seconds since the snap, and since the play ended
  deadT: 0,
  cam: 0, // the camera (camera.js)
  camX: 0,
  zoom: 1,
  view: 1, // the player's own zoom setting
  speed: 1, // and his own game speed (speed.js)
  fx: null,
  toast: null,
  /* Possession. `off` is the team with the ball ('home' = the player's team, 'away' = the computer's). The simulation always runs with the
     offense attacking up the field; when the player is on defense the picture is mirrored (flip) so his team still faces up. */
  only: 'both', // 'both', or one of the practice modes: off, def, punt, fg, kickoff
  drill: '', // defense only: the one kind of play the computer calls (RUN, PASS, P-ACT or QB); empty is any
  off: 'home',
  flip: false,
  auto: false, // the computer plays both sides
  sim: false, // a season game is being simulated: nothing is drawn, said or heard (quicksim.js)
  change: null, // a change of possession waiting for the next play
  fixture: null, // { season, game } when this is your season game
  // the offense's call
  playIdx: 1,
  play: null,
  mirror: false, // this play is run the other way round, left for right (playbook.js)
  advice: null, // your coach's suggestion for this play (huddle.js)
  tab: 1,
  form: '3wr', // your formation: the one on the field, and the one showing in the play menu
  formPick: '3wr',
  aiForm: '3wr', // the computer's formation this play
  committed: false, // the quarterback has taken off (defense.js)
  // what the defense is playing this snap
  pkg: 'base', // the package and the call (calls.js),
  call: 'c1',
  coverage: 'man', // and whether that is man or zone
  blitzWho: [], // the positions sending a man,
  fakeWho: [], // and those only showing one
  scout: false, // whether you see the other team's play art as well as your own (scout.js)
  subs: true, // your own tired men and specialists come off and on by themselves (jobs.js)
  types: true, // and whether each player's archetype shows over him
  dice: [0.5, 0.5, 0.5, 0.5], // this play's defensive dice (setup.js)
  defPick: null, // your defensive call for this play; null is the coach's
  lastCall: null,
  roam: null, // your scorer running on after a touchdown: { p, left } (sim.js)
  simPlay: false, // this play on defense is played for you while you watch (huddle.js)
  simDrive: null, // while their drive is being simulated (simdrive.js)
  testLast: null, // offense test: the last snap, both sides of it, for SAME AGAIN
  look: null, // the man tapped before the snap: the side panel shows him, and a grey ring marks him
  seenHint: {} // which of the pre-snap how-to texts have been seen (offense, defense, kicking)
};

export const world = { qb: null, recv: [], defs: [], offAll: [], oline: [], ctrl: null }; // the players on the field for the current play

export const ball = { x: 0, y: 0, carrier: null, flying: false, rcv: null, prog: 0 };

export const keys = {};

export const ptr = { move: null, aim: null }; // active pointers: left stick moves, right stick aims

/* Yards to a first down or the goal line, never less than one. */
export const yardsToGo = () => Math.max(1, Math.round((G.losY - G.fdY) / PPY));

export const userOff = () => !G.auto && G.off === 'home';
export const userDef = () => !G.auto && G.off !== 'home';
