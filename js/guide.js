/* The ratings guide: every rating, and what it changes in the game. Example numbers come from mk() itself, so they cannot drift from the real formulas. */
import { MOST, catchChance, reachFor, traffic } from './catching.js';
import { BACK, COMES_BACK, GOES_OFF } from './stamina.js';
import { ARMS, SQUARE } from './tackle.js';
import { $, PPY, TEMPO, el, screenEl } from './constants.js';
import {
  CARRY_DRAIN,
  JUKE_COST,
  STIFF_COOL,
  STIFF_COST,
  STIFF_HIT,
  STIFF_MAX,
  HIT_COST,
  HIT_MUL,
  FUMBLE,
  bulletMax,
  fumbleChance,
  mk,
  fakeOdds,
  fakeHold,
  FAKE_SPREAD,
  MISS_TIME,
  breakTackleChance,
  computerKick,
  runRead
} from './players.js';
import { DRIVE, PUSH, leverage } from './blocking.js';
import { OVERALL } from './overall.js';
import { STR_POS } from './roster.js';

const base = v => ({
  name: 'X',
  no: 0,
  pos: 'X',
  awr: v,
  prs: v,
  spd: v,
  acc: v,
  cth: v,
  blk: v,
  tkl: v,
  cov: v,
  bsk: v,
  juk: v,
  sta: v,
  str: v
});
const lo = mk('home', 'WR', 0, 0, base(40)),
  hi = mk('home', 'WR', 0, 0, base(90));
const yd = px => (px / PPY).toFixed(1);
const rate = px => yd(px * TEMPO); // yards per real second
const sec = (s, places = 2) => (s / TEMPO).toFixed(places); // real seconds, at 100% speed
const pair = (f, unit = '') => '40: ' + f(lo) + unit + '   90: ' + f(hi) + unit;

/* How often the computer makes a kick, from trying it many times over. */
const kicks = (acc, D) => {
  let made = 0;
  for (let i = 0; i < 4000; i++) if (computerKick({ str: 70, acc }, D) === 'good') made++;
  return Math.round(made / 40);
};

/* Two linemen against each other: how fast the blocked man goes back on a run, and forward on a pass. */
const usual = mk('home', 'DL', 0, 0, { ...base(42), str: 85 });
const drive = (b, d) => rate(DRIVE * leverage({ str: b }, { str: d }));
const push = (b, d) => rate((usual.speed * PUSH) / leverage({ str: b }, { str: d }));

/* Catching, by the room he has (catching.js). */
const YARD_OFF = [{ x: PPY, y: 0, bsk: 75 }]; // a good defender a yard away
function hands() {
  const at = f => pair(p => f({ ...p, x: 0, y: 0 })),
    odds = near => at(p => Math.round(catchChance(p, traffic(p, near), 0) * 100) + '%');
  return [
    ['Caught, wide open', odds([])],
    ['Caught, a man a yard off', odds(YARD_OFF)],
    ['Reach, wide open', at(p => yd(reachFor(p, 0)) + ' yd')],
    ['Reach, covered', at(p => yd(reachFor(p, 1)) + ' yd')]
  ];
}

const RATINGS = [
  [
    'OVR',
    'OVERALL',
    'The average of the ratings that do the most for each position. It is best for comparing players at the same one. A team’s, shown when you pick teams, is the average of its 22 starters.',
    [
      ...['QB', 'RB', 'WR', 'TE', 'LT', 'DL', 'LB', 'CB', 'S', 'K'].map(pos => [
        pos === 'LT' ? 'Offensive line' : pos,
        OVERALL[pos].map(k => k.toUpperCase()).join(', ')
      ]),
      ['In the game', "Only a running back's counts: the higher it is, the better he sells play action."]
    ]
  ],
  [
    'SPD',
    'SPEED',
    'How fast a player runs. Every player, on every play.',
    [
      ['Top speed', pair(p => rate(p.speed), ' yd/s')],
      ['Fast players', 'Each point above 55 counts for more, so the quickest players pull away.'],
      ['Also', 'Longer routes, faster pursuit, and who can run down a ball carrier.'],
      [
        'Run past them (LAB)',
        'A receiver going straight up the field slips past a slower man on him, shoulder to shoulder, instead of getting stuck behind him.'
      ],
      [
        'AI quarterback',
        "His coach's taste for quarterback runs and scrambles is scaled by his SPD: almost none at 45, all of it at 80. Sneaks ignore it."
      ]
    ]
  ],
  [
    'STR',
    'STRENGTH',
    'Moving the man in a block, breaking tackles and fumbles, arm strength for a quarterback, leg strength for a kicker.',
    [
      [
        'Breaking a tackle',
        "When a tackle would land, the carrier's STR is set against the tackler's TKL: 15% when they are level, 0.5% more or less per point, never under 3% or over 45%. The man he runs through cannot take him down for " +
          MISS_TIME +
          " s. It works the same for your players and the computer's."
      ],
      [
        'Arm tackles',
        'Where the tackler meets you scales that chance: x' +
          SQUARE +
          ' when he hits you square, up to x' +
          ARMS +
          ' when he only gets an arm on you. A cut or a juke is what makes him reach.'
      ],
      [
        'Examples',
        'STR 88 against TKL 70: ' +
          Math.round(breakTackleChance({ might: 88 }, { tkl: 70 }) * 100) +
          '%.  STR 40 against TKL 80: ' +
          Math.round(breakTackleChance({ might: 40 }, { tkl: 80 }) * 100) +
          '%.'
      ],
      [
        'Stiff arm',
        'Flick the right stick down while carrying the ball. The next man to reach you from the side or in front is held off more often the more STR beats his TKL: 50% when level, 1% more or less per point, between 20% and ' +
          Math.round(STIFF_MAX * 100) +
          '%, and ' +
          Math.round(STIFF_HIT * 100) +
          '% of that against a big hit. It costs ' +
          STIFF_COST +
          ' stamina and shares the recharge of the side step. It does nothing against a man behind you. The gamble: for ' +
          sec(STIFF_COOL, 1) +
          ' s after putting the arm out you cannot stiff arm again or break a tackle, so it is best against one man, not a crowd.'
      ],
      [
        'Fumbles',
        'Tackle fumble chance = ' +
          FUMBLE.base * 100 +
          '% + ' +
          FUMBLE.str * 100 +
          '% x (tackler STR - carrier STR) / 100 + ' +
          FUMBLE.tired * 100 +
          '% x how tired the carrier is. A hit multiplies it by ' +
          HIT_MUL +
          '. An even matchup is ' +
          Math.round(fumbleChance({ might: 75 }, { might: 75, stam: 90, sta: 90 }) * 100) +
          '%. The defense recovers half.'
      ],
      [
        'Run blocks',
        "STR counts as much as BLK in how long one lasts. The blocker's STR against the defender's decides how fast he drives him back. Even: " +
          drive(85, 85) +
          ' yd/s.  95 against 75: ' +
          drive(95, 75) +
          '.  75 against 95: ' +
          drive(75, 95) +
          '.'
      ],
      [
        'Pass blocks',
        'A stronger rusher walks the pocket back faster, about ' +
          push(75, 95) +
          ' yd/s with 95 against 75, ' +
          push(85, 85) +
          ' when even and ' +
          push(95, 75) +
          ' with 75 against 95.'
      ],
      ['Longest throw (QB)', pair(p => yd(p.range), ' yd')],
      ['Bullet reach (QB)', pair(p => yd(bulletMax(p)), ' yd') + ' (a bullet is fast and flat but short)'],
      [
        'Kicks (K)',
        'At full power a field goal carries 30 + 0.45 x STR yards, a punt 30 + 0.4 x STR and a kickoff 30 + 0.55 x STR.'
      ],
      [
        'QBs and kickers in contact',
        'Their STR is an arm or a leg. When tackled or tackling, a QB counts as ' +
          STR_POS.QB +
          ' and a kicker as ' +
          STR_POS.K +
          '.'
      ]
    ]
  ],
  [
    'ACC',
    'ACCURACY',
    'Quarterbacks and kickers only.',
    [
      [
        'Every throw',
        "Below 100, passes stray from where they are aimed: more the lower the rating and the longer the throw. It is the same for you and the computer's QB."
      ],
      [
        'Hurried throws',
        'With a defender within about 2.7 yards of the QB a throw strays half as far again, plus about another 0.3 yards whatever his ACC. HURRIED shows under your QB while you aim. The ring where you aim shows it all: 8 of 10 throws come down inside, before any wind.'
      ],
      [
        'On the move',
        'With THROWS ON THE MOVE on in the LAB, running strays a throw the way a hurry does: half as much on LOW, the same on MED, twice as much on HIGH, less if he is only easing along. Run while hurried and they add up. Stop, and most of it is gone in a quarter of a second.'
      ],
      [
        'Your kicks',
        'A more accurate kicker has an arrow that sways more slowly, so it is easier to stop on the target.'
      ],
      [
        "Computer's field goals",
        'Worked out from STR, ACC and distance, the same way for extra points. ACC 80: ' +
          kicks(80, 32) +
          '% from 32 yd, ' +
          kicks(80, 50) +
          '% from 50. ACC 50: ' +
          kicks(50, 32) +
          '% and ' +
          kicks(50, 50) +
          '% (STR 70).'
      ],
      ["Computer's punts", 'ACC decides how close they come to the spot it is aiming for.']
    ]
  ],
  ['CTH', 'CATCHING', 'Receivers catching the ball.', hands()],
  [
    'BLK',
    'BLOCKING',
    'Offensive line, tight ends and receivers blocking.',
    [
      [
        'Hold time',
        "A pass block lasts longer the bigger BLK is compared with the rusher's PRS. On a run it is BLK and STR together against his PRS and STR. The ratio is capped between half and double. Who gets moved while it lasts is down to STR."
      ],
      [
        'Double team',
        'On a pass, a center with nobody to block helps a guard with the better inside rusher. The block lasts half as long again, the pocket is pushed back half as fast, and whenever an inside rusher beats his guard the center gets one short try at him. A blitz up the middle pulls the center away.'
      ],
      ['Pocket reach', pair(p => yd(p.pickup), ' yd') + ' (how far a blocker looks for a rusher)'],
      [
        'Run plays',
        'Receivers and the TE who are not carrying the ball block upfield. The TE holds his blocks much longer.'
      ],
      [
        'After a catch',
        'The other receivers go to block. BLK decides whether he gets his man and how long he keeps him.'
      ]
    ]
  ],
  [
    'TKL',
    'TACKLING',
    'Defenders bringing down the ball carrier.',
    [
      [
        'Eye for the runner',
        'A tackler lunges at the spot where he takes the runner to be, and what he sees is a moment old: ' +
          pair(p => sec(p.tklLag), ' s') +
          '. Down a straight line that is no matter. A cut or a juke inside that moment sends him past.'
      ],
      ['Tackle reach', pair(p => yd(p.tkR), ' yd')],
      [
        'Finishing it',
        "Getting there is not always enough: his TKL is set against the carrier's STR for a broken tackle or a stiff arm (see STR)."
      ],
      [
        'After a whiff',
        'A tackler who misses is on the ground, then slow to get going: ' +
          sec(lo.stunT) +
          ' s in all at 40, ' +
          sec(hi.stunT) +
          ' s at 90.'
      ]
    ]
  ],
  [
    'COV',
    'COVERAGE',
    'Defenders staying with their receivers.',
    [
      ['Reaction after the snap', pair(p => sec(p.react), ' s')],
      ['Man coverage cushion', pair(p => yd(p.cushion), ' yd') + ' (more COV, a tighter gap)'],
      [
        'Reading a cut',
        pair(p => sec(p.cutLag), ' s') +
          '. Until then he keeps going the way the receiver was heading, so a sharp cut leaves him behind. It works the same in man and zone.'
      ],
      [
        'Playing a zone',
        'Above 55 COV he starts to come down to a receiver crossing in front of his zone, and to stay closer to a man inside it. At 90 COV he does both fully. At 55 or less a shallow crosser runs underneath him.'
      ],
      [
        'Buying a fake handoff',
        pair(p => Math.round(fakeOdds(p) * 100), '%') +
          ' chance when AWR is the same, against an ordinary back (play action)'
      ]
    ]
  ],
  [
    'BSK',
    'BALL SKILLS',
    'Defenders playing the ball: break-ups and interceptions.',
    [
      ['Break-up reach', pair(p => yd(p.reach), ' yd')],
      [
        'Break-up chance',
        pair(p => Math.round(p.brk * 100), '%') +
          ' against a lob when in position (rises with the square of BSK). On a bullet it is 1.6 times that from in front and 0.4 times from behind'
      ],
      [
        'Interception',
        'Once he gets a hand on it he picks it off with 3.3% + 0.19% per point of BSK, plus 8% if he jumped for it. The rest are knocked down. It is much likelier on a bullet from in front, and less than half as likely from behind.'
      ],
      [
        'Lob or bullet',
        'A lob goes over a defender standing between the QB and the receiver, but it gives one behind him time to close. A bullet beats the man behind, but one in the lane reaches further into it and is far more likely to pick it off. Pass rushers bat down about 1 bullet in 20 that passes within their reach.'
      ],
      [
        'A crowd',
        'Two defenders within 2 yards of the ball as it lands spoil about 30% of the catches left, three or more about 50%. BSK moves that by 5 points at most.'
      ]
    ]
  ],
  [
    'JUK',
    'JUKING',
    'Ball carriers using the side step.',
    [
      [
        'Beating a man',
        'There is no roll: the side step has to get him out of the way before the tackler sees it (see TKL). A long one, just as the man leaves his feet, works best. The better he tackles, the later he can still turn after you.'
      ],
      ['Side step size', pair(p => yd(p.jukeD), ' yd')],
      ['Recharge', pair(p => sec(p.jukeCd), ' s')],
      [
        'Cost',
        'Each juke uses ' +
          JUKE_COST +
          ' stamina. Forward speed is halved while juking, and a man who still gets to you makes the tackle: there is no broken tackle roll.'
      ]
    ]
  ],
  [
    'AWR',
    'AWARENESS',
    'How quickly a player reads the play.',
    [
      [
        'Receivers and defenders',
        'After a throw they break toward the ball in ' +
          sec(hi.ballDelay) +
          ' s at 90, ' +
          sec(lo.ballDelay) +
          ' s at 40.'
      ],
      [
        'AI quarterback',
        'A higher rating means a quicker read, he misreads fewer open receivers, and he judges a running lane better.'
      ],
      [
        'Shielding the ball',
        'A receiver between his defender and the ball has his body in the way, and the defender seldom gets a hand on it. Lead him away from his man, or throw to the near side of a man who is waiting for it. A ball behind him gives the defender his chance back.'
      ],
      [
        'Jumping a route (LAB)',
        'Throw one kind of route two or three times and the men covering it start to break for it early, most plays but not all: mostly on the receiver who keeps getting it, a little on everybody. Runs in between do not make them forget; other passes do, and a catch on a different route does it faster. A man who jumps a route is easily beaten deep. Deep routes and throws to the flat are not jumped.'
      ],
      [
        'The spy (LAB)',
        'With THEY ADAPT on, one long quarterback scramble or two decent ones and a linebacker leaves his coverage to stay in front of him. A coach who adapts a lot sends him sooner. He sees the quarterback go at once but still has to tackle him, and the middle he leaves is open. Throw a few passes and he goes back to covering.'
      ],
      [
        'Hit him in stride (LAB)',
        'A receiver takes a moment to stop or turn round for the ball. Lead him and he runs through it at full speed. Throw quickly behind or wide of him and it finds him off balance: he may not get there, and drops more of them, the worse his CTH the more. With time to stop and get set he is fine. He starts his run at the speed he caught it at, up to ' +
          Math.round(MOST * 100) +
          '% down, and has it all back within a second.'
      ],
      [
        'Momentum (LAB)',
        'With it on, nobody stops or turns in an instant, your own man included. STOP is how long it takes from a full run; a faster man takes a little longer. DEF DELAYS is how much is left of the time defenders take to see a cut, by a receiver (COV) or a runner (TKL), since now they have to turn as well; SHARP leaves none of it and has them read a throw twice as fast. CATCH is how a receiver goes up for a ball that is not where his route takes him: EASY turns as fast as any cut, AIM takes 0.3 s to turn for it, and SET 0.2 s and then needs a moment to square up, or it finds him off balance. Routes, going up for the ball and the catch all follow from it, as if HIT HIM IN STRIDE were on too: he runs on from the speed he caught it at.'
      ],
      [
        'Placing a throw',
        'A computer quarterback misjudges where his receiver will be by about 0.05 yd for each point of AWR below 100, on top of what his ACC does. Yours goes where you aim it.'
      ],
      [
        'Pump fake (LAB)',
        "The lower a defender's AWR, the likelier he bites and the longer he is fooled. The more often you fake, the less they believe it. A computer quarterback with more AWR fakes more."
      ],
      [
        'Fooled by a fake blitz',
        'A man who creeps up and then drops out can fool the AI quarterback: the lower his AWR, the likelier. A fooled quarterback hurries, and for a second or two throws as if that man were not there.'
      ],
      [
        'Spotting a QB run',
        'Once a quarterback takes off, a defender in man coverage goes after him in ' +
          sec(runRead(hi)) +
          ' s at 90, ' +
          sec(runRead(lo)) +
          ' s at 40. In zone he sees it sooner; with his back turned, later.'
      ],
      [
        'Selling play action',
        "The higher the back's OVR, the more the defense fears the run. A 90 rather than a 60 adds " +
          Math.round((fakeOdds(lo, 90) - fakeOdds(lo, 60)) * 100) +
          " points to each defender's chance of buying the fake. It does not change how long he is fooled."
      ],
      [
        'Fooled by play action',
        'He chases the back for about ' +
          sec(fakeHold(hi) + FAKE_SPREAD / 2, 1) +
          ' s at 90, ' +
          sec(fakeHold(lo) + FAKE_SPREAD / 2, 1) +
          ' s at 40. Awareness also counts for more than coverage in whether he buys it. Your own defender rolls too: if he buys it, you see the ball with the back.'
      ]
    ]
  ],
  [
    'PRS',
    'PASS RUSH',
    'Defensive linemen and blitzers beating blocks.',
    [
      [
        'Beating a block',
        'The block ratio is BLK divided by PRS (on a run, STR counts as much on both sides). A rusher with a high PRS gets away sooner. How far he pushes the pocket back is down to STR.'
      ]
    ]
  ],
  [
    'STA',
    'STAMINA',
    'The most he can have. What he spends stays spent: he gets some back after each snap, and all of it at halftime.',
    [
      [
        'Speed',
        'What he spends during a play winds him: he would be down to half speed after spending all of it. Starting a play below half his stamina slows him too, by up to 15%. A defender also moves slower while jumping.'
      ],
      [
        'Carrying the ball',
        'A ball carrier loses ' +
          (CARRY_DRAIN * TEMPO).toFixed(1) +
          ' stamina every second, so a long run slows him and the defense catches up. A QB still in the pocket does not lose any.'
      ],
      [
        'Getting it back',
        BACK.ball +
          ' after a snap on which he had the ball, ' +
          BACK.on +
          ' if he did not, ' +
          BACK.off +
          ' if he was off the field.'
      ],
      [
        'Coming off',
        'A back, receiver, tight end or defensive lineman below ' +
          GOES_OFF * 100 +
          '% sits down for the next man until he is back to ' +
          COMES_BACK * 100 +
          '%. Linemen tire from fighting their blocker, so a long drive wears them down. For your team, AUTO SUBS in the menu turns this off.'
      ],
      [
        'Spending it',
        'A juke costs ' +
          JUKE_COST +
          ', a stiff arm ' +
          STIFF_COST +
          ', a hit costs ' +
          HIT_COST +
          '. With less than the cost, the move is refused.'
      ]
    ]
  ],
  [
    'TYPE',
    'ARCHETYPES',
    'What he does best for his own level: his ratings are set against his position, how good he is overall is taken out, and what still stands out names him. BALANCED means nothing does. In a franchise it is settled when he enters the league. A type can lean his coach toward some calls, give him a job on some downs, and guide what he does when nobody steers him. The TYPES button in the menu shows it over each head.',
    [
      ['Gunslinger (QB, GS)', 'More deep calls. Prefers the deep man and throws into tighter windows.'],
      ['Field General (QB, FG)', 'More medium passes. Waits longer for the long routes, seldom runs.'],
      ['Scrambler (QB, SC)', 'More quarterback runs. Takes off more.'],
      ['Power (RB, PWR)', 'More dives. Comes in with a yard or two to go. Stiff arms first and saves his jukes.'],
      ['Elusive (RB, ELU)', 'More sweeps, draws and counters. Jukes sooner and cuts back quicker, so he tires sooner.'],
      ['Receiving (RB, REC)', 'More screens. Comes in on third and long. The quarterback looks to him sooner.'],
      ['Deep Threat (WR, DP)', 'Usually gets the deepest route, and is looked for there.'],
      ['Possession (WR, POS)', 'Usually gets the shortest route, and is looked for there.'],
      ['Playmaker (WR, PLY)', 'Usually lines up inside. Jukes right after the catch.'],
      ['Receiving (TE, REC)', 'Fewer sets without a tight end. First one in on third and long.'],
      ['Blocker (TE, BLK)', 'More sets with two tight ends. First one in with a yard or two to go. Thrown to less.'],
      ['Mauler (OL)', 'Sweeps and counters go to his side. With nobody to block on a run he goes on to the next man.'],
      ['Protector (OL)', 'With nobody to block on a pass he helps the man beside him.'],
      [
        'Rusher (DL, RSH)',
        'Comes in on third and long. Gets off pass blocks sooner and run blocks later; slow to see a runner.'
      ],
      ['Run Stuffer (DL, STF)', 'Comes in with a yard or two to go. Gets off run blocks sooner and pass blocks later.'],
      ['Blitzer (LB, BLZ)', 'More blitzes, and he is the one sent. Goes for the sack.'],
      ['Coverage (LB, COV)', 'Plays with five or six defensive backs. Jumps for more passes.'],
      ['Run Stopper (LB, RS)', 'Plays in the base defense. Sees a handoff sooner and hits hard, but buys more fakes.'],
      ['Lockdown (CB, LCK)', 'More man coverage, and he takes their best receiver. Few gambles.'],
      [
        'Ball Hawk (CB and S, BH)',
        'A corner brings more zone and plays outside. Jumps for more passes, buys more pump fakes.'
      ],
      ['Enforcer (S, EN)', 'Always the strong safety. More safety blitzes and big hits.'],
      [
        'Center Field (S, CF)',
        'Always the deep safety. More calls with one man deep. Stays back and breaks sooner on long balls.'
      ],
      [
        'The coach',
        'He still makes the calls. How far he bends them to his players is ADAPTS on his card, and it never moves a call by more than 10 points. Your own calls are yours; the jobs count for both teams. A man loses his job to a better player by 10 OVR or more.'
      ]
    ]
  ]
];

function buildGuide() {
  const host = $('gbody');
  host.textContent = ''; // afresh each time: the switches in the lab change what some of it says
  for (const [key, name, intro, rows] of RATINGS) {
    const c = el('div', 'gcard'),
      h = el('div', 'gh');
    h.append(el('b', '', key), ' ' + name);
    c.append(h, el('div', 'gi', intro));
    for (const [k, v] of rows) {
      const r = el('div', 'gr');
      r.append(el('span', '', k), el('span', '', v));
      c.append(r);
    }
    host.append(c);
  }
}

export function toggleGuide(on) {
  screenEl.classList.toggle('guide', on);
  if (on) {
    buildGuide();
    $('gbody').scrollTop = 0;
  }
}
