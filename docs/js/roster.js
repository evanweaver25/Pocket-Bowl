/* The eight teams and their ratings. SPD speed, STR strength, ACC accuracy, CTH catching, BLK blocking, TKL tackling, COV coverage, JUK juking,
   AWR awareness, and for defenders PRS pass rush and BSK ball skills. Stats, saved ratings and saved seasons know a player by his
   ID, which never changes and is never reused: a new player takes the next number. Last names are kept different from one
   another so banners stay clear. */

import { COACHES } from './coaches.js';
import { fit } from './overall.js';

// STA stamina cap, STR strength and ACC accuracy go by position unless a player lists his own. Every quarterback and
// kicker lists his own STR (arm or leg) and ACC, and every lineman his own STR; in contact they count as the STR_POS value here (players.js).
const STA_POS = { QB: 70, WR: 80, RB: 90, TE: 70, LT: 70, LG: 70, C: 70, RG: 70, RT: 70, DL: 70, LB: 80, CB: 90, S: 85, K: 60 };
const ACC_POS = { QB: 60, WR: 30, RB: 30, TE: 30, LT: 20, LG: 20, C: 20, RG: 20, RT: 20, DL: 20, LB: 25, CB: 25, S: 30, K: 60 };
export const STR_POS = { QB: 40, WR: 40, RB: 70, TE: 72, LT: 85, LG: 85, C: 85, RG: 85, RT: 85, DL: 86, LB: 76, CB: 48, S: 58, K: 30 };

/* A player: permanent ID, number, "FIRST LAST", position, then SPD CTH BLK TKL COV JUK AWR (and PRS BSK for a defender). */
const P = (id, no, full, pos, [spd, cth, blk, tkl, cov, juk, awr, prs, bsk], more) => {
  const [first, name] = full.split(' ');
  return { id, no, first, name, pos, spd, cth, blk, tkl, cov, juk, awr, prs, bsk, sta: STA_POS[pos], str: STR_POS[pos], acc: ACC_POS[pos], ...more };
};
const K = (id, no, full, str, acc, trait) => P(id, no, full, 'K', [40, 20, 10, 10, 10, 10, 30], { str, acc, trait });   // leg strength, accuracy

/* Each team lists: the quarterback; the five skill players (WR RB TE WR WR, left to right in the base formation);
   the bench the other formations bring on; the line; the kicker; and the defense, best first at each position, with two backup linemen for the goal line at the end. */
export const TEAMS = {
  // A spread offense for the fastest back, a receiving tight end and the best pass rusher; average at receiver and corner
  dragons: { name: 'DRAGONS', coach: 'okafor', style: 'SPEED KILLS', about: 'Fastest back in the league and a fierce pass rush. Thin at left tackle.',
    kit: { main: '#d63a3a', dark: '#9e1f2b', trim: '#ffe0e0' },
    qb: P('p001', 9, 'ADRIAN KNOX', 'QB', [56, 30, 20, 20, 15, 52, 82], { str: 80, acc: 81 }),
    skill: [ P('p002', 88, 'CALVIN RHODES', 'WR', [70, 95, 38, 29, 23, 52, 87]),
             P('p003', 26, 'JALEN SWIFT', 'RB', [96, 66, 58, 35, 15, 96, 69], { sta: 78, str: 66, trait: 'clutch' }),
             P('p004', 84, 'BRETT LARSEN', 'TE', [83, 99, 82, 44, 20, 48, 67], { str: 78 }),
             P('p005', 13, 'ZAYNE HOLLOWAY', 'WR', [92, 70, 39, 29, 23, 64, 75], { trait: 'clutch' }),
             P('p006', 83, 'CYRUS FLINT', 'WR', [82, 85, 37, 26, 20, 84, 76], { trait: 'greedy' }) ],
    bench: [ P('p007', 16, 'REMY OSBORNE', 'WR', [73, 75, 36, 29, 20, 83, 68], { trait: 'clutch' }), P('p008', 10, 'LIAM CARVER', 'WR', [50, 78, 36, 29, 20, 46, 76]),
             P('p009', 82, 'ANTON MERCER', 'TE', [61, 63, 86, 44, 20, 34, 60]), P('p010', 32, 'DEON PARKS', 'RB', [64, 41, 56, 35, 15, 63, 59], { sta: 95, str: 83 }) ],
    ol: [ P('p161', 72, 'MAREK GORSKI', 'LT', [29, 20, 77, 39, 10, 15, 44], { str: 69 }), P('p012', 62, 'IVAN PETROV', 'LG', [27, 20, 78, 39, 10, 15, 54], { str: 86 }),
          P('p013', 60, 'NOAH ABEL', 'C', [26, 20, 73, 39, 10, 15, 60], { str: 83, trait: 'loyal' }), P('p014', 63, 'SAMSON BRIGGS', 'RG', [27, 20, 77, 39, 10, 15, 55], { str: 91, trait: 'loyal' }),
          P('p015', 74, 'OSCAR THORNE', 'RT', [28, 20, 88, 39, 10, 15, 55], { str: 72 }) ],
    k: K('p016', 4, 'FELIX AMARAL', 84, 80),
    def: [ P('p017', 91, 'XAVIER KING', 'DL', [41, 20, 82, 92, 20, 27, 71, 94, 20], { str: 93 }), P('p018', 97, 'JAMAL ODOM', 'DL', [44, 20, 81, 81, 19, 26, 63, 88, 20], { str: 74, trait: 'greedy' }),
           P('p019', 96, 'RUDY FALK', 'DL', [37, 20, 80, 81, 18, 24, 58, 65, 19], { str: 88 }), P('p020', 79, 'HECTOR RUIZ', 'DL', [38, 20, 79, 69, 18, 24, 57, 72, 19], { str: 75 }),
           P('p022', 57, 'TOBIAS MANN', 'LB', [58, 33, 66, 91, 74, 37, 84, 64, 43], { trait: 'loyal' }), P('p023', 48, 'KOFI MENSAH', 'LB', [61, 32, 64, 68, 79, 36, 75, 52, 63]),
           P('p024', 45, 'JOEL ASH', 'LB', [55, 30, 65, 81, 60, 33, 72, 63, 42], { trait: 'greedy' }), P('p171', 50, 'WYATT YODER', 'LB', [50, 32, 59, 67, 55, 37, 64, 61, 39]),
           P('p025', 22, 'ELIJAH SNOW', 'CB', [74, 56, 38, 54, 76, 51, 74, 61, 90], { trait: 'greedy' }), P('p026', 28, 'NASIR BYRD', 'CB', [79, 53, 38, 49, 71, 49, 67, 60, 69]),
           P('p027', 39, 'COLIN PARR', 'CB', [66, 51, 37, 47, 73, 48, 65, 58, 62]), P('p028', 36, 'TRENT YOUNG', 'CB', [67, 48, 36, 42, 61, 46, 61, 57, 58], { trait: 'greedy' }),
           P('p030', 42, 'LEO FONTAINE', 'S', [82, 50, 58, 98, 74, 41, 79, 60, 77]), P('p179', 40, 'CRUZ ZAMORA', 'S', [87, 51, 51, 53, 71, 44, 57, 60, 74]),
           P('p241', 71, 'BUCK HARGETT', 'DL', [31, 20, 76, 67, 16, 24, 50, 54, 18], { str: 77 }), P('p242', 76, 'TYRELL NOAKES', 'DL', [34, 20, 76, 59, 16, 24, 49, 70, 18], { str: 60 }) ] },

  // Elite quarterback, a deep threat and a shutdown corner; no run game and ordinary lines
  bears: { name: 'BEARS', coach: 'harlow', style: 'AIR ATTACK', about: 'Elite passer and a shutdown corner. Weak run game, soft up front.',
    kit: { main: '#f0801e', dark: '#c8651a', trim: '#fff4dc' },
    qb: P('p031', 12, 'MARCUS HALE', 'QB', [50, 30, 20, 20, 15, 46, 89], { str: 92, acc: 92, trait: 'clutch' }),
    skill: [ P('p032', 81, 'DARIUS VANCE', 'WR', [63, 91, 35, 29, 20, 54, 89], { trait: 'clutch' }),
             P('p033', 28, 'NICO TORRES', 'RB', [77, 82, 50, 35, 15, 78, 53], { sta: 87, str: 67 }),
             P('p034', 86, 'CHIDI OKAFOR', 'TE', [61, 69, 89, 44, 20, 33, 54], { trait: 'greedy' }),
             P('p035', 11, 'ELI FINCH', 'WR', [76, 77, 38, 29, 23, 66, 78], { trait: 'clutch' }),
             P('p036', 84, 'JAX BOONE', 'WR', [90, 80, 33, 26, 20, 70, 82], { sta: 90 }) ],
    bench: [ P('p037', 17, 'OWEN ABBOTT', 'WR', [71, 72, 35, 29, 20, 60, 73], { trait: 'clutch' }), P('p038', 19, 'TREY PAYNE', 'WR', [72, 69, 33, 26, 20, 82, 63]),
             P('p039', 87, 'GUS HOLT', 'TE', [58, 78, 53, 44, 20, 47, 53]), P('p040', 34, 'RAFA DIAZ', 'RB', [64, 49, 51, 35, 15, 61, 49], { sta: 86, str: 64 }) ],
    ol: [ P('p041', 72, 'HANK BRICK', 'LT', [25, 20, 83, 39, 10, 15, 41], { str: 75 }), P('p042', 66, 'SEAN DOYLE', 'LG', [26, 20, 70, 39, 10, 15, 40], { str: 74 }),
          P('p043', 64, 'COLBY MARSH', 'C', [24, 20, 78, 39, 10, 15, 40], { str: 70 }), P('p044', 68, 'PIOTR KOWAL', 'RG', [25, 20, 76, 39, 10, 15, 39], { str: 62 }),
          P('p045', 75, 'WADE PRUITT', 'RT', [26, 20, 81, 39, 10, 15, 41], { str: 71 }) ],
    k: K('p046', 7, 'ARLO REED', 82, 74, 'clutch'),
    def: [ P('p047', 98, 'DEVIN MALONE', 'DL', [41, 20, 78, 77, 18, 22, 56, 87, 19], { str: 73 }), P('p048', 90, 'BRODY PIKE', 'DL', [45, 20, 76, 68, 15, 22, 54, 82, 18], { str: 66 }),
           P('p049', 94, 'BOSTON STROUD', 'DL', [29, 20, 74, 72, 17, 24, 47, 57, 19], { str: 78 }), P('p050', 92, 'OTIS GIBBS', 'DL', [40, 20, 72, 62, 20, 27, 53, 76, 20], { str: 60 }),
           P('p051', 53, 'COLT RYKER', 'LB', [66, 30, 66, 79, 80, 35, 75, 67, 55]), P('p052', 56, 'LUCA KANE', 'LB', [61, 30, 66, 65, 78, 32, 70, 54, 70]),
           P('p053', 51, 'SHANE DOWD', 'LB', [58, 30, 63, 75, 55, 37, 71, 59, 40], { trait: 'loyal' }), P('p054', 59, 'AXEL BOLT', 'LB', [58, 29, 63, 54, 66, 31, 63, 47, 61]),
           P('p055', 25, 'DEMARI TATE', 'CB', [88, 51, 38, 55, 99, 49, 81, 60, 83]), P('p056', 23, 'ROMAN MCCAY', 'CB', [72, 48, 37, 48, 74, 46, 70, 58, 91], { trait: 'greedy' }),
           P('p057', 20, 'ISAIAH VEGA', 'CB', [78, 47, 36, 48, 68, 45, 65, 56, 67]), P('p058', 31, 'PERRY LOWE', 'CB', [65, 46, 36, 49, 65, 44, 58, 55, 65]),
           P('p059', 30, 'MATEO ORTIZ', 'S', [83, 47, 55, 68, 85, 40, 73, 60, 84], { trait: 'greedy' }), P('p060', 35, 'KEON SHAW', 'S', [76, 45, 57, 78, 66, 40, 67, 58, 63]),
           P('p243', 71, 'GRADY LOOMIS', 'DL', [25, 20, 69, 63, 19, 27, 42, 47, 19], { str: 73 }), P('p244', 76, 'OBI ANYANWU', 'DL', [36, 20, 69, 57, 19, 27, 45, 68, 19], { str: 49 }) ] },

  // The power back, the best line and a run-stopping front; a modest passer, receivers and corners
  wolves: { name: 'WOLVES', coach: 'grimes', style: 'GROUND AND POUND', about: 'A power back who never tires, behind the best line. Modest corners.',
    kit: { main: '#2f62d6', dark: '#1a3a8f', trim: '#cfe0ff' },
    qb: P('p061', 10, 'VICTOR DRAKE', 'QB', [54, 30, 20, 20, 15, 50, 78], { str: 77, acc: 79 }),
    skill: [ P('p062', 80, 'BLAKE KELLER', 'WR', [86, 84, 40, 29, 20, 79, 76], { trait: 'clutch' }),
             P('p063', 33, 'TYREE MASON', 'RB', [87, 50, 62, 35, 15, 84, 68], { sta: 100, str: 99, trait: 'workhorse' }),
             P('p064', 88, 'LEWIS POPE', 'TE', [80, 82, 99, 44, 20, 34, 68], { sta: 85, str: 86 }),
             P('p065', 14, 'JONAH RIVERS', 'WR', [92, 73, 42, 29, 23, 63, 75]),
             P('p066', 19, 'KAI STONE', 'WR', [60, 82, 38, 26, 20, 49, 80]) ],
    bench: [ P('p067', 15, 'MILES QUINN', 'WR', [80, 59, 40, 29, 20, 63, 68]), P('p068', 18, 'DANTE SHARP', 'WR', [51, 72, 38, 26, 20, 43, 72], { trait: 'greedy' }),
             P('p069', 85, 'NATE BURKE', 'TE', [68, 67, 84, 44, 20, 31, 63], { str: 84, trait: 'greedy' }), P('p070', 22, 'REGGIE NOLAN', 'RB', [75, 60, 61, 35, 15, 75, 60], { sta: 90, str: 72 }) ],
    ol: [ P('p071', 73, 'GRADY HAYES', 'LT', [27, 20, 79, 39, 10, 15, 54], { str: 89, trait: 'greedy' }), P('p072', 67, 'TOMAS WEIR', 'LG', [27, 20, 85, 39, 10, 15, 54], { str: 91 }),
          P('p073', 65, 'EMMETT COBB', 'C', [26, 20, 84, 39, 10, 15, 57], { str: 80, trait: 'greedy' }), P('p074', 69, 'CARL DUNN', 'RG', [27, 20, 73, 39, 10, 15, 54], { str: 83, trait: 'greedy' }),
          P('p075', 76, 'BEAU TRAVIS', 'RT', [28, 20, 94, 39, 10, 15, 55], { str: 92, trait: 'greedy' }) ],
    k: K('p076', 3, 'FINN GRAY', 74, 66),
    def: [ P('p077', 99, 'ERICH KRAUSS', 'DL', [34, 20, 84, 95, 18, 22, 70, 79, 19], { str: 99 }), P('p078', 91, 'IGNACIO REYES', 'DL', [42, 20, 83, 74, 15, 22, 59, 89, 18], { str: 74 }),
           P('p079', 95, 'BRUNO VOSS', 'DL', [31, 20, 81, 81, 17, 24, 61, 57, 19], { str: 84, trait: 'loyal' }), P('p080', 93, 'ANDERS LUND', 'DL', [37, 20, 79, 68, 19, 27, 52, 79, 20], { str: 63 }),
           P('p081', 54, 'MALIK GRANT', 'LB', [62, 27, 70, 95, 79, 35, 87, 71, 41], { trait: 'clutch' }), P('p082', 55, 'HOLDEN WEBB', 'LB', [64, 26, 70, 83, 68, 32, 83, 85, 46], { trait: 'greedy' }),
           P('p083', 52, 'JAVIER SOTO', 'LB', [64, 27, 67, 74, 71, 37, 71, 63, 46]), P('p084', 58, 'DARNELL MOSS', 'LB', [56, 25, 67, 66, 64, 31, 65, 66, 43]),
           P('p085', 24, 'TERRELL DIXON', 'CB', [70, 41, 38, 53, 70, 51, 57, 57, 82]), P('p086', 21, 'ANDRE PRICE', 'CB', [66, 39, 37, 51, 70, 49, 57, 56, 71]),
           P('p087', 27, 'CORY BELL', 'CB', [65, 38, 36, 57, 62, 48, 57, 54, 65]), P('p088', 23, 'ZANE FORD', 'CB', [54, 37, 36, 46, 67, 46, 47, 53, 56]),
           P('p089', 29, 'SILAS HART', 'S', [76, 39, 57, 87, 64, 40, 61, 64, 68], { trait: 'greedy' }), P('p090', 37, 'MICAH COLE', 'S', [81, 38, 59, 57, 75, 40, 61, 64, 78]),
           P('p245', 71, 'CLETUS BARROW', 'DL', [27, 20, 76, 68, 17, 27, 52, 48, 19], { str: 76 }), P('p246', 77, 'RENZO VITALE', 'DL', [35, 20, 76, 57, 17, 27, 45, 70, 19], { str: 56, trait: 'greedy' }) ] },

  // Sound nearly everywhere: an elite possession receiver, left tackle and coverage linebacker; average corners
  mules: { name: 'MULES', coach: 'bigsby', style: 'WELL ROUNDED', about: 'Sure-handed star receiver and a do-it-all linebacker. Few weak spots.',
    kit: { main: '#8e5bd6', dark: '#5b3696', trim: '#eadcff' },
    qb: P('p091', 8, 'BUDDY SLOAN', 'QB', [50, 30, 20, 20, 15, 40, 91], { str: 69, acc: 92 }),
    skill: [ P('p092', 82, 'PERCY TUBBS', 'WR', [85, 99, 32, 26, 20, 61, 95]),
             P('p093', 38, 'LENNY GOSS', 'RB', [83, 63, 57, 32, 15, 84, 55], { sta: 86, str: 85 }),
             P('p094', 89, 'ARCHIE PLUMB', 'TE', [72, 74, 94, 42, 17, 37, 49], { str: 70 }),
             P('p095', 12, 'HOMER PITTS', 'WR', [79, 81, 31, 26, 20, 80, 74], { trait: 'clutch' }),
             P('p096', 6, 'WENDELL OAKES', 'WR', [63, 86, 30, 24, 18, 54, 79], { trait: 'loyal' }) ],
    bench: [ P('p097', 1, 'MILO FENN', 'WR', [81, 60, 30, 26, 18, 66, 69]), P('p098', 84, 'ROSCOE BANE', 'WR', [51, 76, 30, 24, 18, 50, 71]),
             P('p099', 80, 'CLEM HOBBS', 'TE', [59, 61, 84, 42, 17, 26, 45], { str: 80 }), P('p100', 41, 'DUSTY KIMBLE', 'RB', [63, 44, 56, 32, 15, 57, 49], { sta: 91, str: 84 }) ],
    ol: [ P('p101', 70, 'NORM BASCOM', 'LT', [23, 20, 91, 34, 10, 12, 39], { str: 91, trait: 'greedy' }), P('p102', 61, 'EARL STUBBS', 'LG', [23, 20, 69, 34, 10, 12, 36], { str: 81 }),
          P('p103', 55, 'WALT MEEKS', 'C', [23, 20, 86, 34, 10, 12, 39], { str: 72 }), P('p104', 65, 'HARVEY LUTZ', 'RG', [23, 20, 71, 34, 10, 12, 37], { str: 83 }),
          P('p105', 77, 'CLYDE SAPP', 'RT', [24, 20, 80, 34, 10, 12, 37], { str: 84, trait: 'loyal' }) ],
    k: K('p106', 2, 'IGOR PLATT', 72, 58, 'greedy'),
    def: [ P('p107', 92, 'MERV GALE', 'DL', [42, 20, 81, 83, 15, 19, 63, 98, 18], { str: 83 }), P('p108', 93, 'OTTO KRUGER', 'DL', [46, 20, 79, 71, 15, 19, 56, 88, 18], { str: 72, trait: 'greedy' }),
           P('p109', 69, 'BARNEY CRUZ', 'DL', [27, 20, 78, 75, 15, 19, 53, 61, 18], { str: 83 }), P('p110', 71, 'LUTHER DEAN', 'DL', [35, 20, 77, 69, 14, 19, 48, 68, 17], { str: 70, trait: 'loyal' }),
           P('p111', 44, 'ROY PICKETT', 'LB', [72, 26, 64, 84, 99, 30, 93, 60, 73], { trait: 'clutch' }), P('p112', 46, 'STAN WOODS', 'LB', [58, 26, 64, 86, 70, 28, 84, 64, 41], { trait: 'loyal' }),
           P('p113', 49, 'GIL MARLOW', 'LB', [63, 25, 62, 76, 74, 28, 72, 67, 54], { trait: 'greedy' }), P('p114', 40, 'NED RAINES', 'LB', [55, 24, 62, 68, 64, 27, 66, 64, 52], { trait: 'greedy' }),
           P('p115', 24, 'TOBY SKAGGS', 'CB', [75, 40, 33, 52, 71, 41, 69, 50, 88]), P('p116', 29, 'CURTIS LAMB', 'CB', [70, 38, 33, 44, 80, 40, 63, 49, 63]),
           P('p117', 37, 'VERN HOSKINS', 'CB', [64, 37, 32, 44, 75, 38, 59, 48, 59]), P('p118', 43, 'ALVIN DEWEY', 'CB', [61, 36, 32, 54, 62, 37, 54, 47, 60]),
           P('p119', 34, 'RALPH GUNTER', 'S', [88, 38, 49, 78, 91, 34, 71, 52, 95]), P('p120', 47, 'MONTY CRANE', 'S', [81, 37, 49, 87, 67, 33, 72, 50, 68]),
           P('p247', 76, 'HOMER DIGGS', 'DL', [26, 20, 74, 66, 12, 19, 43, 53, 16], { str: 76, trait: 'loyal' }), P('p248', 67, 'SAUL WEXLER', 'DL', [39, 20, 74, 59, 12, 19, 48, 65, 16], { str: 53 }) ] },

  // The best corners and an elite safety; modest at quarterback, linebacker and line
  sharks: { name: 'SHARKS', coach: 'strand', style: 'LOCKDOWN DEFENSE', about: 'The best secondary in the league. Modest passer, thin up front.',
    kit: { main: '#17a2a2', dark: '#0b6466', trim: '#d6fbf8' },
    qb: P('p121', 14, 'GRAHAM WHITLOCK', 'QB', [52, 30, 20, 20, 15, 46, 83], { str: 63, acc: 79 }),
    skill: [ P('p122', 80, 'MARIO DELGADO', 'WR', [88, 88, 38, 29, 23, 80, 79]),
             P('p123', 23, 'RUBEN IBARRA', 'RB', [81, 82, 51, 35, 15, 83, 56], { sta: 92, str: 67, trait: 'workhorse' }),
             P('p124', 87, 'PAUL HARMON', 'TE', [70, 93, 71, 44, 20, 48, 61]),
             P('p125', 11, 'JESSE LOCKHART', 'WR', [62, 85, 38, 29, 23, 54, 87], { trait: 'greedy' }),
             P('p126', 18, 'CALEB AMES', 'WR', [84, 70, 37, 26, 20, 61, 71]) ],
    bench: [ P('p127', 15, 'DEREK BISHOP', 'WR', [80, 60, 37, 29, 20, 62, 64]), P('p128', 17, 'SIMON CALDER', 'WR', [45, 72, 36, 29, 20, 46, 72]),
             P('p129', 84, 'ERIK SORENSEN', 'TE', [61, 79, 58, 44, 20, 44, 57]), P('p130', 30, 'HUGO NAVARRO', 'RB', [74, 59, 52, 35, 15, 78, 52], { sta: 81, str: 46 }) ],
    ol: [ P('p131', 71, 'JOSEPH MBEKI', 'LT', [25, 20, 82, 39, 10, 15, 51], { str: 82 }), P('p132', 64, 'ANDERS HALVORSEN', 'LG', [25, 20, 73, 39, 10, 15, 51], { str: 81 }),
          P('p133', 55, 'RICO DUARTE', 'C', [25, 20, 72, 39, 10, 15, 50], { str: 70 }), P('p134', 66, 'GLENN KETTERING', 'RG', [25, 20, 78, 39, 10, 15, 50], { str: 70 }),
          P('p135', 76, 'DAYO OYELARAN', 'RT', [25, 20, 83, 39, 10, 15, 50], { str: 69 }) ],
    k: K('p136', 6, 'KENJI SATO', 65, 73),
    def: [ P('p137', 94, 'SIONE TUPA', 'DL', [42, 20, 73, 78, 18, 23, 68, 89, 19], { str: 73 }), P('p138', 90, 'VINCE GRIMALDI', 'DL', [39, 20, 73, 67, 17, 23, 61, 84, 19], { str: 62 }),
           P('p139', 97, 'LASZLO VARGA', 'DL', [27, 20, 73, 72, 16, 23, 49, 54, 18], { str: 75 }), P('p140', 99, 'EMEKA OKORO', 'DL', [25, 20, 73, 70, 15, 23, 49, 51, 18], { str: 74 }),
           P('p141', 52, 'KURT STAHL', 'LB', [64, 28, 61, 66, 78, 35, 72, 50, 66]), P('p142', 56, 'DEVON WHITAKER', 'LB', [52, 28, 61, 75, 61, 35, 68, 60, 36], { trait: 'greedy' }),
           P('p143', 48, 'IDRIS AMADI', 'LB', [56, 28, 61, 53, 74, 35, 65, 51, 65]), P('p144', 58, 'SEAMUS ROURKE', 'LB', [56, 28, 61, 67, 50, 35, 63, 61, 40]),
           P('p145', 21, 'MARCEL BAPTISTE', 'CB', [95, 40, 37, 55, 99, 49, 83, 55, 88]), P('p146', 24, 'TYRELL MONROE', 'CB', [76, 40, 37, 53, 75, 49, 69, 54, 92], { trait: 'clutch' }),
           P('p147', 27, 'QUINCY IVERSON', 'CB', [73, 40, 37, 50, 83, 49, 69, 52, 66]), P('p148', 29, 'DORIAN CHANDLER', 'CB', [66, 40, 37, 48, 78, 48, 63, 51, 60], { trait: 'clutch' }),
           P('p149', 31, 'RAFAEL AGUILAR', 'S', [89, 41, 53, 79, 97, 41, 80, 56, 97], { trait: 'loyal' }), P('p150', 37, 'BRETT WINSLOW', 'S', [86, 41, 53, 77, 77, 41, 73, 55, 77], { trait: 'clutch' }),
           P('p249', 77, 'MAGNUS ROLFE', 'DL', [26, 20, 70, 65, 13, 23, 47, 48, 17], { str: 73 }), P('p250', 70, 'ISAAC TIBBS', 'DL', [33, 20, 70, 54, 13, 23, 46, 69, 17], { str: 48 }) ] },

  // Four elite players and the fastest receivers; little depth, a weak line beside its left tackle
  comets: { name: 'COMETS', coach: 'vollmer', style: 'STARS AND SPEED', about: 'Big arm, fast receivers and four stars. Thin behind them.',
    kit: { main: '#e8b923', dark: '#8f6d00', trim: '#fff6c8' },
    qb: P('p151', 5, 'TRAVIS BLAYLOCK', 'QB', [80, 30, 20, 20, 15, 53, 74], { str: 90, acc: 75, trait: 'streaky' }),
    skill: [ P('p152', 1, 'DESHAWN JETT', 'WR', [99, 85, 33, 26, 20, 72, 89], { trait: 'clutch' }),
             P('p153', 20, 'KENNY PHAM', 'RB', [83, 59, 42, 32, 15, 82, 53], { sta: 83, str: 57 }),
             P('p154', 85, 'COLE MOSLEY', 'TE', [69, 90, 63, 39, 20, 51, 54], { str: 66 }),
             P('p155', 13, 'ANDRES ROCHA', 'WR', [86, 84, 33, 26, 20, 83, 76]),
             P('p156', 19, 'MALCOLM STERLING', 'WR', [91, 67, 32, 26, 20, 66, 73], { trait: 'loyal' }) ],
    bench: [ P('p157', 10, 'QUENTIN LANGSTON', 'WR', [83, 65, 32, 26, 18, 64, 71]), P('p158', 16, 'ISAAC AKERS', 'WR', [73, 73, 32, 26, 18, 78, 61]),
             P('p159', 89, 'TUCKER HATCH', 'TE', [58, 78, 56, 39, 20, 39, 51]), P('p160', 25, 'JULIO VILLAR', 'RB', [72, 53, 42, 32, 15, 75, 48], { sta: 76, str: 48 }) ],
    ol: [ P('p011', 78, 'BRUCE STEELE', 'LT', [27, 20, 91, 39, 10, 15, 56], { str: 93 }), P('p162', 63, 'BO TILLMAN', 'LG', [29, 20, 76, 39, 10, 15, 44], { str: 72 }),
          P('p163', 53, 'FRITZ RUCKERT', 'C', [29, 20, 78, 39, 10, 15, 44], { str: 66 }), P('p164', 67, 'OMAR AMSEL', 'RG', [29, 20, 71, 39, 10, 15, 43], { str: 69 }),
          P('p165', 75, 'NICO PARDO', 'RT', [29, 20, 78, 39, 10, 15, 45], { str: 76 }) ],
    k: K('p166', 9, 'NILS LINDGREN', 95, 67),
    def: [ P('p167', 92, 'FEMI ODUYA', 'DL', [43, 20, 73, 73, 18, 27, 63, 86, 19], { str: 72 }), P('p168', 95, 'RORY BRANDT', 'DL', [39, 20, 73, 65, 16, 27, 58, 83, 18], { str: 65 }),
           P('p169', 96, 'CLAY SIZEMORE', 'DL', [28, 20, 73, 71, 15, 27, 57, 55, 18], { str: 78, trait: 'loyal' }), P('p170', 98, 'AMOS KIRKLAND', 'DL', [33, 20, 73, 64, 13, 27, 48, 64, 17], { str: 64 }),
           P('p021', 50, 'EZRA CROSS', 'LB', [65, 35, 66, 99, 83, 38, 97, 73, 43], { trait: 'greedy' }), P('p172', 54, 'DIEGO CASTILLO', 'LB', [59, 32, 59, 65, 76, 37, 72, 52, 68], { trait: 'loyal' }),
           P('p173', 57, 'SIPHO MBATHA', 'LB', [65, 32, 59, 75, 57, 37, 69, 80, 39]), P('p174', 59, 'LANE FERRIS', 'LB', [51, 32, 59, 70, 53, 37, 60, 56, 40]),
           P('p175', 22, 'DARIAN JOLLEY', 'CB', [82, 53, 35, 44, 71, 51, 65, 59, 66]), P('p176', 26, 'TERRY RAINEY', 'CB', [82, 53, 35, 47, 64, 51, 55, 58, 64], { trait: 'loyal' }),
           P('p177', 28, 'MARQUIS ECHOLS', 'CB', [75, 53, 35, 45, 59, 51, 51, 56, 61]), P('p178', 33, 'PIERRE BENOIT', 'CB', [60, 53, 35, 43, 70, 51, 50, 55, 53]),
           P('p029', 27, 'AUGUST REEVE', 'S', [83, 53, 56, 99, 88, 42, 79, 62, 89], { trait: 'clutch' }), P('p180', 36, 'HOYT TARVER', 'S', [79, 51, 51, 53, 74, 44, 61, 59, 74]),
           P('p251', 71, 'BUDDY CREWS', 'DL', [27, 20, 70, 62, 12, 27, 49, 49, 16], { str: 69 }), P('p252', 76, 'LEVI STARK', 'DL', [37, 20, 70, 51, 12, 27, 40, 65, 16], { str: 49 }) ] },

  // The best pass rushers and blitzers, a power back and a quarterback who can run
  vipers: { name: 'VIPERS', coach: 'demarco', style: 'RELENTLESS BLITZ', about: 'Blitzes from everywhere. A strong back and a quarterback who can run.',
    kit: { main: '#3a3f4a', dark: '#111318', trim: '#a8e63c' },
    qb: P('p181', 7, 'DOMINIC CORDERO', 'QB', [84, 30, 20, 20, 15, 49, 78], { str: 79, acc: 80 }),
    skill: [ P('p182', 83, 'JARED SLADE', 'WR', [85, 84, 38, 29, 23, 87, 83]),
             P('p183', 44, 'BRONSON KINCAID', 'RB', [80, 52, 55, 37, 15, 73, 58], { sta: 96, str: 96, trait: 'greedy' }),
             P('p184', 81, 'REMI MOREAU', 'TE', [77, 99, 76, 47, 20, 46, 56], { str: 74, trait: 'loyal' }),
             P('p185', 12, 'XANDER DUPREE', 'WR', [89, 74, 38, 29, 23, 65, 77], { trait: 'greedy' }),
             P('p186', 86, 'LUIS SALAZAR', 'WR', [78, 78, 37, 26, 20, 79, 75]) ],
    bench: [ P('p187', 15, 'CODY HENDRICKS', 'WR', [78, 63, 37, 29, 20, 62, 66]), P('p188', 3, 'NOEL OJEDA', 'WR', [74, 56, 36, 29, 20, 61, 62]),
             P('p189', 88, 'GARRETT KOLB', 'TE', [60, 61, 83, 47, 20, 28, 53]), P('p190', 34, 'TERRENCE BRIGHT', 'RB', [78, 58, 53, 37, 15, 77, 52], { sta: 78, str: 46 }) ],
    ol: [ P('p191', 74, 'MITCH RADCLIFFE', 'LT', [26, 20, 82, 39, 10, 15, 48], { str: 90 }), P('p192', 65, 'CHIKE NKOSI', 'LG', [26, 20, 74, 39, 10, 15, 47], { str: 86, trait: 'loyal' }),
          P('p193', 51, 'BART STAMPER', 'C', [26, 20, 78, 39, 10, 15, 46], { str: 74 }), P('p194', 68, 'DEAN GRUBBS', 'RG', [26, 20, 67, 39, 10, 15, 46], { str: 81 }),
          P('p195', 78, 'SVEN VICKERS', 'RT', [26, 20, 83, 39, 10, 15, 48], { str: 79 }) ],
    k: K('p196', 2, 'LARS MORTENSEN', 61, 53, 'loyal'),
    def: [ P('p197', 91, 'DARIUS RUSK', 'DL', [44, 20, 79, 87, 18, 24, 70, 99, 19], { str: 87 }), P('p198', 99, 'KELVIN TEAGUE', 'DL', [48, 20, 79, 77, 16, 24, 62, 90, 18], { str: 73 }),
           P('p199', 97, 'MACE BAXLEY', 'DL', [32, 20, 79, 77, 15, 24, 56, 60, 18], { str: 82, trait: 'loyal' }), P('p200', 93, 'ORLANDO TOOMER', 'DL', [40, 20, 79, 65, 13, 24, 51, 81, 17], { str: 58 }),
           P('p201', 55, 'ZEKE GAINES', 'LB', [66, 31, 66, 93, 83, 38, 94, 88, 44], { trait: 'clutch' }), P('p202', 52, 'COLTON SUTTER', 'LB', [63, 31, 66, 88, 71, 38, 84, 86, 44]),
           P('p203', 58, 'ANTWAN MADDOX', 'LB', [61, 31, 66, 83, 61, 38, 75, 66, 42]), P('p204', 47, 'REID CORBIN', 'LB', [64, 31, 66, 73, 59, 38, 75, 76, 35]),
           P('p205', 21, 'DION LATIMER', 'CB', [82, 49, 38, 60, 85, 48, 68, 64, 82], { trait: 'loyal' }), P('p206', 23, 'JAYLEN HOLLIS', 'CB', [85, 49, 38, 46, 72, 47, 60, 63, 74]),
           P('p207', 38, 'ELIAS PETTIFORD', 'CB', [68, 49, 38, 52, 67, 47, 59, 61, 72]), P('p208', 35, 'KORY YARBROUGH', 'CB', [65, 49, 38, 49, 61, 47, 52, 60, 63]),
           P('p209', 41, 'WADE STEADMAN', 'S', [82, 48, 56, 91, 68, 41, 68, 66, 72], { trait: 'loyal' }), P('p210', 43, 'BENNY RUFFIN', 'S', [77, 48, 56, 71, 75, 41, 55, 65, 67]),
           P('p253', 71, 'DUKE MERCADO', 'DL', [24, 20, 76, 68, 12, 24, 45, 54, 16], { str: 70 }), P('p254', 76, 'JONAH PELL', 'DL', [35, 20, 76, 59, 12, 24, 42, 70, 16], { str: 51 }) ] },

  // An accurate passer, the best tight end and a technical line; slow receivers and a thin defensive front
  owls: { name: 'OWLS', coach: 'prior', style: 'PRECISION PASSING', about: 'The smartest passer, sure hands and the best tight end. Little speed.',
    kit: { main: '#e9edf5', dark: '#1c2a5c', trim: '#31448c' },
    qb: P('p211', 16, 'EVERETT ASHBY', 'QB', [44, 30, 20, 20, 15, 42, 97], { str: 76, acc: 97, trait: 'ice' }),
    skill: [ P('p212', 17, 'THEO WHITMAN', 'WR', [61, 86, 39, 29, 23, 52, 87]),
             P('p213', 26, 'MARTIN LARKIN', 'RB', [81, 85, 55, 35, 15, 83, 73], { sta: 91, str: 76, trait: 'workhorse' }),
             P('p214', 88, 'AUSTIN HOLLANDER', 'TE', [80, 99, 97, 44, 20, 55, 74], { str: 76, trait: 'greedy' }),
             P('p215', 11, 'OLIVER SINCLAIR', 'WR', [66, 92, 38, 29, 23, 49, 88]),
             P('p216', 82, 'FELIPE ABERNATHY', 'WR', [70, 94, 38, 26, 20, 59, 94]) ],
    bench: [ P('p217', 14, 'HUGH THACKERAY', 'WR', [56, 82, 37, 29, 20, 49, 75]), P('p218', 18, 'JULIAN FAIRBANKS', 'WR', [70, 68, 36, 29, 20, 76, 60]),
             P('p219', 85, 'ROHAN BRENNAN', 'TE', [68, 70, 87, 44, 20, 34, 70], { str: 74 }), P('p220', 30, 'OSKAR KESSLER', 'RB', [71, 80, 54, 35, 15, 74, 67], { sta: 91, str: 62 }) ],
    ol: [ P('p221', 79, 'NILES LINDAHL', 'LT', [24, 20, 90, 39, 10, 15, 64], { str: 76 }), P('p222', 62, 'CASPAR PEMBERTON', 'LG', [24, 20, 85, 39, 10, 15, 64], { str: 73 }),
          P('p223', 50, 'WERNER VOIGHT', 'C', [24, 20, 93, 39, 10, 15, 64], { str: 77, trait: 'greedy' }), P('p224', 69, 'ASA HARGROVE', 'RG', [24, 20, 80, 39, 10, 15, 63], { str: 72 }),
          P('p225', 73, 'KWAME OSEI', 'RT', [24, 20, 82, 39, 10, 15, 65], { str: 78 }) ],
    k: K('p226', 8, 'ANTON RENNER', 80, 98, 'clutch'),
    def: [ P('p227', 90, 'AXL BERGSTROM', 'DL', [35, 22, 74, 84, 19, 21, 67, 82, 21], { str: 80 }), P('p228', 96, 'NESTOR ALDANA', 'DL', [43, 22, 74, 71, 17, 21, 60, 81, 20], { str: 70, trait: 'clutch' }),
           P('p229', 92, 'DAICHI KIMURA', 'DL', [28, 22, 74, 75, 16, 21, 62, 60, 19], { str: 78 }), P('p230', 98, 'LIONEL FITZROY', 'DL', [29, 22, 74, 70, 14, 21, 63, 56, 18], { str: 75 }),
           P('p231', 51, 'BRIAN CALLAHAN', 'LB', [64, 35, 63, 68, 89, 31, 80, 57, 70]), P('p232', 53, 'SEAN DRISCOLL', 'LB', [62, 35, 63, 65, 83, 31, 71, 58, 69], { trait: 'greedy' }),
           P('p233', 49, 'MARCO SANDOVAL', 'LB', [60, 35, 63, 70, 69, 31, 65, 66, 44]), P('p234', 57, 'NOLAN EVERETT', 'LB', [61, 35, 63, 65, 61, 31, 66, 65, 43], { trait: 'loyal' }),
           P('p235', 20, 'ADRIAN MERRITT', 'CB', [71, 52, 37, 50, 72, 42, 75, 54, 88], { trait: 'clutch' }), P('p236', 24, 'DESMOND LANGLEY', 'CB', [72, 52, 37, 51, 79, 42, 68, 53, 65]),
           P('p237', 29, 'WINSTON SOAMES', 'CB', [65, 52, 37, 55, 70, 42, 66, 52, 66]), P('p238', 39, 'ELLIOT WHITCOMB', 'CB', [71, 52, 37, 41, 60, 42, 58, 51, 55]),
           P('p239', 31, 'GIDEON PRESCOTT', 'S', [91, 51, 55, 76, 93, 38, 76, 56, 92]), P('p240', 42, 'LUKAS ELLERY', 'S', [77, 51, 55, 74, 73, 38, 76, 55, 72]),
           P('p255', 71, 'OTTO BRANNOCK', 'DL', [30, 22, 71, 67, 13, 21, 52, 52, 17], { str: 70 }), P('p256', 76, 'PERCY GANTT', 'DL', [39, 22, 71, 52, 13, 21, 46, 66, 17], { str: 50 }) ] }
};
for (const id in TEAMS) TEAMS[id].id = id;

/* The two teams in the current game. 'home' is the one the player runs and 'away' the computer's, whichever clubs they are. */
export const ROSTER = { home: TEAMS.bears, away: TEAMS.wolves };
export let CLUBS = TEAMS; // the league they come from: today's teams, or a franchise's (franchise.js)
export function setTeams(mine, theirs, clubs = TEAMS) {
  CLUBS = clubs;
  ROSTER.home = clubs[mine];
  ROSTER.away = clubs[theirs];
}

/* The five skill players for a formation (pos lists the position at each spot). A starter keeps his own spot when it still calls for his position; any other spot takes the next man at that position. */
export function personnel(team, pos) {
  const { skill, bench } = ROSTER[team], used = new Set(skill.filter((r, i) => r.pos === pos[i]));
  // short of receivers, the back or the tight end who would be best at it
  const left = () => [...skill, ...bench].filter(r => !pos.includes(r.pos) && !used.has(r)).reduce((a, b) => fit(b, 'WR') > fit(a, 'WR') ? b : a);
  return pos.map((p, i) => {
    if (skill[i].pos === p) return skill[i];
    const next = [...skill, ...bench].find(r => r.pos === p && !used.has(r)) || left();
    used.add(next);
    return next;
  });
}

// every player on a team's books, backups too
export const everyone = t => [t.qb, ...t.skill, ...t.bench, ...t.ol, t.k, ...t.def];
// those a list shows, without the empty places of a franchise in the offseason (franchise.js)
export const listed = t => everyone(t).filter(p => !p.standIn);

// the coach of the team playing on a side
export const coachOf = side => COACHES[ROSTER[side].coach];

// the men for a defensive layout (calls.js), the n-th best at each position. Where a team has too few, the one of the others
// who would be best there comes on.
export function eleven(team, layout) {
  const { def } = ROSTER[team], men = layout.map(L => L.role === 'S' ? safety(team, L.ss) : def.filter(p => p.pos === L.role)[L.n]);
  layout.forEach((L, i) => men[i] ||= def.filter(p => !men.includes(p)).reduce((a, b) => fit(b, L.role) > fit(a, L.role) ? b : a));
  return men;
}
// the strong safety, or the free one: whichever of the two covers better stays deep
export const safety = (team, strong) => {
  const two = ROSTER[team].def.filter(p => p.pos === 'S').sort((a, b) => b.cov - a.cov);
  return two[strong ? 1 : 0];
};
export const other = t => t === 'home' ? 'away' : 'home';
