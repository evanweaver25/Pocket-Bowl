/* The eight teams and their ratings. SPD speed, STR strength, ACC accuracy, CTH catching, BLK blocking, TKL tackling, COV coverage, JUK juking,
   AWR awareness, and for defenders PRS pass rush and BSK ball skills. Stats, saved ratings and saved seasons know a player by his
   ID, which never changes and is never reused: a new player takes the next number. Last names are kept different from one
   another so banners stay clear. */

import { COACHES } from './coaches.js';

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
const K = (id, no, full, str, acc) => P(id, no, full, 'K', [40, 20, 10, 10, 10, 10, 30], { str, acc });   // leg strength, accuracy

/* Each team lists: the quarterback; the five skill players (WR RB TE WR WR, left to right in the base formation);
   the bench the other formations bring on; the line; the kicker; and the defense, best first at each position, with two backup linemen for the goal line at the end. */
export const TEAMS = {
  // 1. The team to beat: elite passer, back and lines, with ordinary receivers and secondary
  dragons: { name: 'DRAGONS', coach: 'calloway', style: 'TITLE CONTENDER', about: 'Elite passer, back and lines. Ordinary receivers and secondary.',
    kit: { main: '#d63a3a', dark: '#9e1f2b', trim: '#ffe0e0' },
    qb: P('p001', 9, 'ADRIAN KNOX', 'QB', [66, 30, 20, 20, 15, 60, 85], { str: 90, acc: 90 }),
    skill: [ P('p002', 88, 'CALVIN RHODES', 'WR', [82, 76, 40, 30, 25, 75, 85]),
             P('p003', 26, 'JALEN SWIFT', 'RB', [86, 70, 60, 35, 15, 86, 75], { sta: 95, str: 76 }),
             P('p004', 84, 'BRETT LARSEN', 'TE', [66, 82, 80, 45, 20, 45, 70], { str: 78 }),
             P('p005', 13, 'ZAYNE HOLLOWAY', 'WR', [78, 74, 42, 30, 25, 72, 78]),
             P('p006', 83, 'CYRUS FLINT', 'WR', [81, 68, 38, 25, 20, 70, 72]) ],
    bench: [ P('p007', 16, 'REMY OSBORNE', 'WR', [74, 66, 36, 30, 20, 66, 66]), P('p008', 10, 'LIAM CARVER', 'WR', [72, 68, 36, 30, 20, 64, 68]),
             P('p009', 82, 'ANTON MERCER', 'TE', [60, 72, 76, 45, 20, 35, 60]), P('p010', 32, 'DEON PARKS', 'RB', [80, 62, 60, 35, 15, 78, 62]) ],
    ol: [ P('p011', 78, 'BRUCE STEELE', 'LT', [28, 20, 84, 40, 10, 15, 60], { str: 88 }), P('p012', 62, 'IVAN PETROV', 'LG', [28, 20, 80, 40, 10, 15, 60], { str: 92 }),
          P('p013', 60, 'NOAH ABEL', 'C', [26, 20, 78, 40, 10, 15, 70], { str: 84 }), P('p014', 63, 'SAMSON BRIGGS', 'RG', [28, 20, 80, 40, 10, 15, 60], { str: 90 }),
          P('p015', 74, 'OSCAR THORNE', 'RT', [30, 20, 82, 40, 10, 15, 60], { str: 86 }) ],
    k: K('p016', 4, 'FELIX AMARAL', 86, 84),
    def: [ P('p017', 91, 'XAVIER KING', 'DL', [46, 20, 88, 84, 24, 30, 70, 92, 22], { str: 84 }), P('p018', 97, 'JAMAL ODOM', 'DL', [42, 20, 86, 82, 22, 28, 62, 88, 21], { str: 88 }),
           P('p019', 96, 'RUDY FALK', 'DL', [38, 20, 84, 80, 20, 25, 55, 82, 20], { str: 93 }), P('p020', 79, 'HECTOR RUIZ', 'DL', [40, 20, 82, 78, 20, 25, 52, 80, 20], { str: 95 }),
           P('p021', 50, 'EZRA CROSS', 'LB', [66, 40, 68, 88, 87, 42, 95, 78, 65]), P('p022', 57, 'TOBIAS MANN', 'LB', [62, 36, 68, 86, 84, 40, 87, 74, 60]),
           P('p023', 48, 'KOFI MENSAH', 'LB', [62, 34, 64, 82, 82, 38, 79, 70, 57]), P('p024', 45, 'JOEL ASH', 'LB', [58, 30, 66, 78, 80, 32, 73, 66, 53]),
           P('p025', 22, 'ELIJAH SNOW', 'CB', [83, 66, 40, 62, 68, 55, 85, 66, 75]), P('p026', 28, 'NASIR BYRD', 'CB', [80, 60, 40, 60, 65, 50, 80, 64, 68]),
           P('p027', 39, 'COLIN PARR', 'CB', [79, 55, 38, 55, 60, 48, 70, 60, 60]), P('p028', 36, 'TRENT YOUNG', 'CB', [76, 50, 36, 52, 56, 44, 64, 58, 53]),
           P('p029', 27, 'AUGUST REEVE', 'S', [77, 60, 58, 80, 66, 45, 86, 66, 69]), P('p030', 42, 'LEO FONTAINE', 'S', [74, 55, 62, 78, 62, 42, 80, 62, 62]),
           P('p241', 71, 'BUCK HARGETT', 'DL', [37, 20, 77, 75, 17, 25, 48, 70, 18], { str: 96 }), P('p242', 76, 'TYRELL NOAKES', 'DL', [42, 20, 77, 70, 17, 25, 44, 75, 18], { str: 87 }) ] },

  // 2. Elite quarterback and receivers, an ordinary rest of the offense, a decent defense
  bears: { name: 'BEARS', coach: 'harlow', style: 'AIR ATTACK', about: 'Elite passer and receivers. Ordinary run game and line. Decent defense.',
    kit: { main: '#f0801e', dark: '#c8651a', trim: '#fff4dc' },
    qb: P('p031', 12, 'MARCUS HALE', 'QB', [50, 30, 20, 20, 15, 45, 88], { str: 97, acc: 97 }),
    skill: [ P('p032', 81, 'DARIUS VANCE', 'WR', [88, 93, 35, 30, 20, 78, 84]),
             P('p033', 28, 'NICO TORRES', 'RB', [68, 56, 48, 35, 15, 62, 52]),
             P('p034', 86, 'CHIDI OKAFOR', 'TE', [52, 62, 62, 45, 20, 35, 48]),
             P('p035', 11, 'ELI FINCH', 'WR', [76, 97, 40, 30, 25, 70, 92]),
             P('p036', 84, 'JAX BOONE', 'WR', [95, 86, 30, 25, 20, 68, 72], { sta: 90 }) ],
    bench: [ P('p037', 17, 'OWEN ABBOTT', 'WR', [80, 86, 34, 30, 20, 64, 70]), P('p038', 19, 'TREY PAYNE', 'WR', [86, 82, 30, 25, 20, 66, 62]),
             P('p039', 87, 'GUS HOLT', 'TE', [50, 56, 62, 45, 20, 30, 48]), P('p040', 34, 'RAFA DIAZ', 'RB', [66, 50, 52, 35, 15, 58, 45]) ],
    ol: [ P('p041', 72, 'HANK BRICK', 'LT', [24, 20, 68, 40, 10, 15, 30], { str: 74 }), P('p042', 66, 'SEAN DOYLE', 'LG', [26, 20, 62, 40, 10, 15, 30], { str: 80 }),
          P('p043', 64, 'COLBY MARSH', 'C', [22, 20, 60, 40, 10, 15, 30], { str: 72 }), P('p044', 68, 'PIOTR KOWAL', 'RG', [25, 20, 64, 40, 10, 15, 30], { str: 78 }),
          P('p045', 75, 'WADE PRUITT', 'RT', [27, 20, 66, 40, 10, 15, 30], { str: 76 }) ],
    k: K('p046', 7, 'ARLO REED', 80, 72),
    def: [ P('p047', 98, 'DEVIN MALONE', 'DL', [34, 20, 80, 74, 20, 20, 45, 78, 20], { str: 78 }), P('p048', 90, 'BRODY PIKE', 'DL', [34, 20, 76, 70, 15, 20, 40, 72, 18], { str: 82 }),
           P('p049', 94, 'BOSTON STROUD', 'DL', [34, 20, 72, 70, 18, 25, 40, 68, 19], { str: 86 }), P('p050', 92, 'OTIS GIBBS', 'DL', [38, 20, 68, 68, 25, 30, 42, 64, 22], { str: 84 }),
           P('p051', 53, 'COLT RYKER', 'LB', [56, 30, 68, 76, 74, 35, 77, 70, 48]), P('p052', 56, 'LUCA KANE', 'LB', [52, 30, 68, 74, 76, 30, 79, 66, 49]),
           P('p053', 51, 'SHANE DOWD', 'LB', [60, 30, 62, 72, 72, 40, 71, 68, 46]), P('p054', 59, 'AXEL BOLT', 'LB', [52, 28, 62, 68, 68, 28, 65, 62, 42]),
           P('p055', 25, 'DEMARI TATE', 'CB', [84, 55, 40, 54, 73, 50, 70, 64, 73]), P('p056', 23, 'ROMAN MCCAY', 'CB', [81, 50, 38, 50, 71, 45, 66, 60, 68]),
           P('p057', 20, 'ISAIAH VEGA', 'CB', [80, 48, 36, 48, 66, 44, 60, 56, 62]), P('p058', 31, 'PERRY LOWE', 'CB', [78, 46, 36, 46, 64, 42, 58, 54, 59]),
           P('p059', 30, 'MATEO ORTIZ', 'S', [78, 48, 55, 70, 74, 40, 72, 60, 69]), P('p060', 35, 'KEON SHAW', 'S', [74, 45, 60, 70, 70, 40, 64, 56, 64]),
           P('p243', 71, 'GRADY LOOMIS', 'DL', [35, 20, 63, 65, 22, 30, 38, 54, 20], { str: 85 }), P('p244', 76, 'OBI ANYANWU', 'DL', [40, 20, 63, 60, 22, 30, 34, 59, 20], { str: 76 }) ] },

  // 3. Elite back, tight ends, line and pass rush, with poor coverage
  wolves: { name: 'WOLVES', coach: 'grimes', style: 'GROUND AND POUND', about: 'Elite back, tight ends, line and pass rush. Poor coverage.',
    kit: { main: '#2f62d6', dark: '#1a3a8f', trim: '#cfe0ff' },
    qb: P('p061', 10, 'VICTOR DRAKE', 'QB', [54, 30, 20, 20, 15, 50, 55], { str: 66, acc: 66 }),
    skill: [ P('p062', 80, 'BLAKE KELLER', 'WR', [74, 64, 45, 30, 20, 50, 55]),
             P('p063', 33, 'TYREE MASON', 'RB', [90, 62, 68, 35, 15, 95, 76], { sta: 100, str: 88 }),
             P('p064', 88, 'LEWIS POPE', 'TE', [70, 88, 93, 45, 20, 55, 74], { str: 86, sta: 85 }),
             P('p065', 14, 'JONAH RIVERS', 'WR', [68, 68, 48, 30, 25, 48, 60]),
             P('p066', 19, 'KAI STONE', 'WR', [80, 58, 40, 25, 20, 48, 48]) ],
    bench: [ P('p067', 15, 'MILES QUINN', 'WR', [70, 62, 44, 30, 20, 46, 50]), P('p068', 18, 'DANTE SHARP', 'WR', [74, 60, 40, 25, 20, 48, 46]),
             P('p069', 85, 'NATE BURKE', 'TE', [66, 80, 89, 45, 20, 42, 62], { str: 84 }), P('p070', 22, 'REGGIE NOLAN', 'RB', [83, 58, 68, 35, 15, 84, 62], { str: 78 }) ],
    ol: [ P('p071', 73, 'GRADY HAYES', 'LT', [28, 20, 97, 40, 10, 15, 60], { str: 92 }), P('p072', 67, 'TOMAS WEIR', 'LG', [28, 20, 94, 40, 10, 15, 60], { str: 97 }),
          P('p073', 65, 'EMMETT COBB', 'C', [26, 20, 92, 40, 10, 15, 66], { str: 94 }), P('p074', 69, 'CARL DUNN', 'RG', [28, 20, 94, 40, 10, 15, 60], { str: 96 }),
          P('p075', 76, 'BEAU TRAVIS', 'RT', [30, 20, 96, 40, 10, 15, 60], { str: 93 }) ],
    k: K('p076', 3, 'FINN GRAY', 78, 70),
    def: [ P('p077', 99, 'ERICH KRAUSS', 'DL', [44, 20, 92, 85, 20, 20, 50, 100, 20], { str: 82 }), P('p078', 91, 'IGNACIO REYES', 'DL', [44, 20, 90, 82, 15, 20, 48, 98, 18], { str: 86 }),
           P('p079', 95, 'BRUNO VOSS', 'DL', [44, 20, 86, 80, 18, 25, 45, 94, 19], { str: 92 }), P('p080', 93, 'ANDERS LUND', 'DL', [46, 20, 82, 78, 22, 30, 42, 90, 21], { str: 88 }),
           P('p081', 54, 'MALIK GRANT', 'LB', [58, 24, 76, 88, 52, 35, 65, 90, 29]), P('p082', 55, 'HOLDEN WEBB', 'LB', [54, 22, 76, 84, 48, 30, 63, 88, 25]),
           P('p083', 52, 'JAVIER SOTO', 'LB', [62, 24, 70, 82, 50, 40, 59, 86, 27]), P('p084', 58, 'DARNELL MOSS', 'LB', [54, 20, 70, 76, 44, 28, 53, 80, 22]),
           P('p085', 24, 'TERRELL DIXON', 'CB', [76, 35, 40, 55, 40, 50, 40, 58, 33]), P('p086', 21, 'ANDRE PRICE', 'CB', [74, 32, 38, 50, 38, 45, 38, 56, 30]),
           P('p087', 27, 'CORY BELL', 'CB', [72, 30, 36, 48, 34, 44, 34, 52, 26]), P('p088', 23, 'ZANE FORD', 'CB', [70, 28, 36, 46, 32, 42, 32, 50, 24]),
           P('p089', 29, 'SILAS HART', 'S', [72, 32, 60, 78, 42, 40, 44, 68, 33]), P('p090', 37, 'MICAH COLE', 'S', [70, 30, 64, 80, 38, 40, 40, 70, 29]),
           P('p245', 71, 'CLETUS BARROW', 'DL', [43, 20, 77, 75, 19, 30, 38, 80, 19], { str: 89 }), P('p246', 77, 'RENZO VITALE', 'DL', [48, 20, 77, 70, 19, 30, 34, 85, 19], { str: 80 }) ] },

  // 4. Wins up front on both sides of the ball, with a modest passing game
  mules: { name: 'MULES', coach: 'bigsby', style: 'STRONG UP FRONT', about: 'Tough lines and a sound defense. A modest passing game.',
    kit: { main: '#8e5bd6', dark: '#5b3696', trim: '#eadcff' },
    qb: P('p091', 8, 'BUDDY SLOAN', 'QB', [50, 30, 20, 20, 15, 30, 70], { str: 72, acc: 76 }),
    skill: [ P('p092', 82, 'PERCY TUBBS', 'WR', [86, 78, 28, 25, 20, 54, 50]),
             P('p093', 38, 'LENNY GOSS', 'RB', [84, 52, 56, 30, 15, 76, 45], { sta: 75, str: 72 }),
             P('p094', 89, 'ARCHIE PLUMB', 'TE', [58, 72, 70, 40, 15, 25, 32], { str: 70 }),
             P('p095', 12, 'HOMER PITTS', 'WR', [82, 76, 26, 25, 20, 52, 52]),
             P('p096', 6, 'WENDELL OAKES', 'WR', [88, 70, 24, 20, 15, 56, 42]) ],
    bench: [ P('p097', 1, 'MILO FENN', 'WR', [80, 72, 24, 25, 15, 50, 44]), P('p098', 84, 'ROSCOE BANE', 'WR', [82, 68, 24, 20, 15, 52, 40]),
             P('p099', 80, 'CLEM HOBBS', 'TE', [58, 66, 72, 40, 15, 22, 28], { str: 80 }), P('p100', 41, 'DUSTY KIMBLE', 'RB', [86, 50, 58, 30, 15, 72, 40]) ],
    ol: [ P('p101', 70, 'NORM BASCOM', 'LT', [20, 20, 86, 30, 10, 10, 25], { str: 88 }), P('p102', 61, 'EARL STUBBS', 'LG', [20, 20, 82, 30, 10, 10, 25], { str: 92 }),
          P('p103', 55, 'WALT MEEKS', 'C', [20, 20, 84, 30, 10, 10, 30], { str: 86 }), P('p104', 65, 'HARVEY LUTZ', 'RG', [20, 20, 80, 30, 10, 10, 25], { str: 94 }),
          P('p105', 77, 'CLYDE SAPP', 'RT', [22, 20, 86, 30, 10, 10, 25], { str: 90 }) ],
    k: K('p106', 2, 'IGOR PLATT', 60, 45),
    def: [ P('p107', 92, 'MERV GALE', 'DL', [42, 20, 86, 80, 15, 15, 30, 90, 18], { str: 85 }), P('p108', 93, 'OTTO KRUGER', 'DL', [40, 20, 82, 78, 15, 15, 28, 84, 18], { str: 88 }),
           P('p109', 69, 'BARNEY CRUZ', 'DL', [40, 20, 80, 76, 15, 15, 25, 81, 18], { str: 94 }), P('p110', 71, 'LUTHER DEAN', 'DL', [38, 20, 78, 74, 12, 15, 25, 78, 16], { str: 96 }),
           P('p111', 44, 'ROY PICKETT', 'LB', [68, 22, 64, 84, 92, 25, 86, 70, 84]), P('p112', 46, 'STAN WOODS', 'LB', [62, 22, 64, 80, 84, 22, 77, 68, 50]),
           P('p113', 49, 'GIL MARLOW', 'LB', [64, 20, 60, 78, 82, 22, 73, 64, 48]), P('p114', 40, 'NED RAINES', 'LB', [60, 18, 60, 74, 80, 20, 71, 62, 45]),
           P('p115', 24, 'TOBY SKAGGS', 'CB', [86, 34, 30, 54, 80, 35, 68, 44, 65]), P('p116', 29, 'CURTIS LAMB', 'CB', [84, 30, 30, 52, 77, 32, 66, 42, 60]),
           P('p117', 37, 'VERN HOSKINS', 'CB', [82, 28, 28, 50, 74, 30, 62, 40, 56]), P('p118', 43, 'ALVIN DEWEY', 'CB', [80, 26, 28, 48, 72, 28, 60, 38, 53]),
           P('p119', 34, 'RALPH GUNTER', 'S', [83, 30, 44, 74, 78, 28, 70, 44, 60]), P('p120', 47, 'MONTY CRANE', 'S', [81, 28, 44, 72, 74, 26, 68, 42, 56]),
           P('p247', 76, 'HOMER DIGGS', 'DL', [35, 20, 73, 71, 9, 15, 21, 68, 14], { str: 97 }), P('p248', 67, 'SAUL WEXLER', 'DL', [40, 20, 73, 66, 9, 15, 17, 73, 14], { str: 88 }) ] },

  // ---- the newer clubs ----
  sharks: { name: 'SHARKS', coach: 'strand', style: 'LOCKDOWN DEFENSE', about: 'Smothering coverage and a sound front. Little offensive punch.',
    kit: { main: '#17a2a2', dark: '#0b6466', trim: '#d6fbf8' },
    qb: P('p121', 14, 'GRAHAM WHITLOCK', 'QB', [52, 30, 20, 20, 15, 45, 75], { str: 65, acc: 82 }),
    skill: [ P('p122', 80, 'MARIO DELGADO', 'WR', [75, 76, 40, 30, 25, 56, 68]),
             P('p123', 23, 'RUBEN IBARRA', 'RB', [66, 54, 50, 35, 15, 52, 55], { str: 68 }),
             P('p124', 87, 'PAUL HARMON', 'TE', [52, 62, 68, 45, 20, 34, 62]),
             P('p125', 11, 'JESSE LOCKHART', 'WR', [75, 75, 40, 30, 25, 55, 72]),
             P('p126', 18, 'CALEB AMES', 'WR', [74, 74, 38, 25, 20, 52, 60]) ],
    bench: [ P('p127', 15, 'DEREK BISHOP', 'WR', [72, 70, 38, 30, 20, 50, 58]), P('p128', 17, 'SIMON CALDER', 'WR', [74, 68, 36, 30, 20, 50, 56]),
             P('p129', 84, 'ERIK SORENSEN', 'TE', [50, 62, 68, 45, 20, 28, 56]), P('p130', 30, 'HUGO NAVARRO', 'RB', [72, 56, 54, 35, 15, 60, 54]) ],
    ol: [ P('p131', 71, 'JOSEPH MBEKI', 'LT', [25, 20, 74, 40, 10, 15, 55], { str: 78 }), P('p132', 64, 'ANDERS HALVORSEN', 'LG', [25, 20, 72, 40, 10, 15, 55], { str: 80 }),
          P('p133', 55, 'RICO DUARTE', 'C', [25, 20, 70, 40, 10, 15, 55], { str: 76 }), P('p134', 66, 'GLENN KETTERING', 'RG', [25, 20, 72, 40, 10, 15, 55], { str: 82 }),
          P('p135', 76, 'DAYO OYELARAN', 'RT', [25, 20, 72, 40, 10, 15, 55], { str: 77 }) ],
    k: K('p136', 6, 'KENJI SATO', 74, 82),
    def: [ P('p137', 94, 'SIONE TUPA', 'DL', [34, 20, 70, 66, 20, 22, 62, 72, 20], { str: 80 }), P('p138', 90, 'VINCE GRIMALDI', 'DL', [33, 20, 70, 64, 18, 22, 60, 68, 19], { str: 84 }),
           P('p139', 97, 'LASZLO VARGA', 'DL', [32, 20, 70, 62, 16, 22, 58, 64, 18], { str: 90 }), P('p140', 99, 'EMEKA OKORO', 'DL', [31, 20, 70, 60, 14, 22, 56, 60, 17], { str: 92 }),
           P('p141', 52, 'KURT STAHL', 'LB', [50, 26, 58, 66, 70, 36, 93, 58, 43]), P('p142', 56, 'DEVON WHITAKER', 'LB', [48, 26, 58, 63, 67, 36, 90, 55, 40]),
           P('p143', 48, 'IDRIS AMADI', 'LB', [47, 26, 58, 60, 64, 36, 87, 52, 38]), P('p144', 58, 'SEAMUS ROURKE', 'LB', [46, 26, 58, 57, 61, 36, 84, 49, 36]),
           P('p145', 21, 'MARCEL BAPTISTE', 'CB', [73, 34, 38, 46, 94, 50, 92, 54, 76]), P('p146', 24, 'TYRELL MONROE', 'CB', [72, 34, 38, 44, 92, 50, 90, 52, 74]),
           P('p147', 27, 'QUINCY IVERSON', 'CB', [70, 34, 38, 41, 89, 50, 87, 49, 72]), P('p148', 29, 'DORIAN CHANDLER', 'CB', [69, 34, 38, 38, 86, 50, 84, 46, 70]),
           P('p149', 31, 'RAFAEL AGUILAR', 'S', [70, 36, 52, 62, 90, 42, 92, 54, 74]), P('p150', 37, 'BRETT WINSLOW', 'S', [68, 36, 52, 59, 87, 42, 89, 51, 72]),
           P('p249', 77, 'MAGNUS ROLFE', 'DL', [28, 20, 65, 57, 11, 22, 52, 50, 15], { str: 93 }), P('p250', 70, 'ISAAC TIBBS', 'DL', [33, 20, 65, 52, 11, 22, 48, 55, 15], { str: 84 }) ] },

  comets: { name: 'COMETS', coach: 'vollmer', style: 'SPEED AND DEEP BALLS', about: 'Blazing speed and a huge arm. Weak line and poor tackling.',
    kit: { main: '#e8b923', dark: '#8f6d00', trim: '#fff6c8' },
    qb: P('p151', 5, 'TRAVIS BLAYLOCK', 'QB', [80, 30, 20, 20, 15, 58, 58], { str: 94, acc: 62 }),
    skill: [ P('p152', 1, 'DESHAWN JETT', 'WR', [96, 68, 30, 25, 20, 74, 58]),
             P('p153', 20, 'KENNY PHAM', 'RB', [91, 56, 36, 30, 15, 82, 58], { str: 62 }),
             P('p154', 85, 'COLE MOSLEY', 'TE', [78, 66, 46, 35, 20, 52, 52], { str: 66 }),
             P('p155', 13, 'ANDRES ROCHA', 'WR', [94, 68, 30, 25, 20, 72, 56]),
             P('p156', 19, 'MALCOLM STERLING', 'WR', [93, 66, 28, 25, 20, 70, 54]) ],
    bench: [ P('p157', 10, 'QUENTIN LANGSTON', 'WR', [92, 64, 28, 25, 15, 68, 50]), P('p158', 16, 'ISAAC AKERS', 'WR', [90, 64, 28, 25, 15, 66, 48]),
             P('p159', 89, 'TUCKER HATCH', 'TE', [68, 60, 44, 35, 20, 40, 46]), P('p160', 25, 'JULIO VILLAR', 'RB', [88, 50, 36, 30, 15, 74, 48]) ],
    ol: [ P('p161', 72, 'MAREK GORSKI', 'LT', [32, 20, 58, 40, 10, 15, 40], { str: 70 }), P('p162', 63, 'BO TILLMAN', 'LG', [32, 20, 56, 40, 10, 15, 40], { str: 72 }),
          P('p163', 53, 'FRITZ RUCKERT', 'C', [32, 20, 54, 40, 10, 15, 40], { str: 66 }), P('p164', 67, 'OMAR AMSEL', 'RG', [32, 20, 56, 40, 10, 15, 40], { str: 74 }),
          P('p165', 75, 'NICO PARDO', 'RT', [32, 20, 56, 40, 10, 15, 40], { str: 68 }) ],
    k: K('p166', 9, 'NILS LINDGREN', 90, 58),
    def: [ P('p167', 92, 'FEMI ODUYA', 'DL', [48, 20, 70, 62, 20, 30, 50, 76, 20], { str: 68 }), P('p168', 95, 'RORY BRANDT', 'DL', [46, 20, 70, 59, 17, 30, 47, 72, 18], { str: 70 }),
           P('p169', 96, 'CLAY SIZEMORE', 'DL', [45, 20, 70, 56, 14, 30, 44, 68, 17], { str: 76 }), P('p170', 98, 'AMOS KIRKLAND', 'DL', [44, 20, 70, 53, 11, 30, 41, 64, 16], { str: 78 }),
           P('p171', 50, 'WYATT YODER', 'LB', [72, 34, 54, 66, 78, 40, 71, 70, 53]), P('p172', 54, 'DIEGO CASTILLO', 'LB', [70, 34, 54, 63, 75, 40, 68, 67, 51]),
           P('p173', 57, 'SIPHO MBATHA', 'LB', [69, 34, 54, 60, 72, 40, 65, 64, 49]), P('p174', 59, 'LANE FERRIS', 'LB', [68, 34, 54, 57, 69, 40, 62, 61, 46]),
           P('p175', 22, 'DARIAN JOLLEY', 'CB', [94, 60, 34, 50, 74, 58, 58, 62, 77]), P('p176', 26, 'TERRY RAINEY', 'CB', [93, 60, 34, 48, 72, 58, 56, 60, 75]),
           P('p177', 28, 'MARQUIS ECHOLS', 'CB', [92, 60, 34, 45, 69, 58, 53, 57, 72]), P('p178', 33, 'PIERRE BENOIT', 'CB', [90, 60, 34, 42, 66, 58, 50, 54, 69]),
           P('p179', 32, 'CRUZ ZAMORA', 'S', [90, 56, 48, 62, 72, 48, 56, 62, 73]), P('p180', 36, 'HOYT TARVER', 'S', [88, 56, 48, 59, 69, 48, 53, 59, 70]),
           P('p251', 71, 'BUDDY CREWS', 'DL', [41, 20, 65, 50, 8, 30, 37, 54, 14], { str: 79 }), P('p252', 76, 'LEVI STARK', 'DL', [46, 20, 65, 45, 8, 30, 33, 59, 14], { str: 70 }) ] },

  vipers: { name: 'VIPERS', coach: 'demarco', style: 'RELENTLESS BLITZ', about: 'Attacking 3-4 that blitzes from everywhere. Bites on fakes.',
    kit: { main: '#3a3f4a', dark: '#111318', trim: '#a8e63c' },
    qb: P('p181', 7, 'DOMINIC CORDERO', 'QB', [60, 30, 20, 20, 15, 52, 66], { str: 76, acc: 68 }),
    skill: [ P('p182', 83, 'JARED SLADE', 'WR', [82, 72, 40, 30, 25, 62, 62]),
             P('p183', 44, 'BRONSON KINCAID', 'RB', [80, 58, 58, 40, 15, 70, 60], { str: 76 }),
             P('p184', 81, 'REMI MOREAU', 'TE', [62, 66, 70, 50, 20, 38, 52], { str: 74 }),
             P('p185', 12, 'XANDER DUPREE', 'WR', [80, 70, 40, 30, 25, 60, 58]),
             P('p186', 86, 'LUIS SALAZAR', 'WR', [78, 68, 38, 25, 20, 58, 54]) ],
    bench: [ P('p187', 15, 'CODY HENDRICKS', 'WR', [76, 66, 38, 30, 20, 52, 50]), P('p188', 3, 'NOEL OJEDA', 'WR', [78, 64, 36, 30, 20, 52, 48]),
             P('p189', 88, 'GARRETT KOLB', 'TE', [56, 60, 66, 50, 20, 30, 46]), P('p190', 34, 'TERRENCE BRIGHT', 'RB', [76, 52, 54, 40, 15, 62, 50]) ],
    ol: [ P('p191', 74, 'MITCH RADCLIFFE', 'LT', [26, 20, 70, 40, 10, 15, 45], { str: 78 }), P('p192', 65, 'CHIKE NKOSI', 'LG', [26, 20, 68, 40, 10, 15, 45], { str: 84 }),
          P('p193', 51, 'BART STAMPER', 'C', [26, 20, 66, 40, 10, 15, 45], { str: 80 }), P('p194', 68, 'DEAN GRUBBS', 'RG', [26, 20, 68, 40, 10, 15, 45], { str: 86 }),
          P('p195', 78, 'SVEN VICKERS', 'RT', [26, 20, 68, 40, 10, 15, 45], { str: 79 }) ],
    k: K('p196', 2, 'LARS MORTENSEN', 72, 66),
    def: [ P('p197', 91, 'DARIUS RUSK', 'DL', [44, 20, 82, 80, 20, 25, 48, 92, 20], { str: 76 }), P('p198', 99, 'KELVIN TEAGUE', 'DL', [42, 20, 82, 77, 17, 25, 45, 87, 18], { str: 80 }),
           P('p199', 97, 'MACE BAXLEY', 'DL', [41, 20, 82, 74, 14, 25, 42, 79, 17], { str: 87 }), P('p200', 93, 'ORLANDO TOOMER', 'DL', [40, 20, 82, 71, 11, 25, 39, 72, 16], { str: 90 }),
           P('p201', 55, 'ZEKE GAINES', 'LB', [68, 32, 68, 80, 80, 42, 63, 88, 54]), P('p202', 52, 'COLTON SUTTER', 'LB', [66, 32, 68, 77, 77, 42, 60, 85, 51]),
           P('p203', 58, 'ANTWAN MADDOX', 'LB', [65, 32, 68, 74, 74, 42, 57, 82, 49]), P('p204', 47, 'REID CORBIN', 'LB', [64, 32, 68, 71, 71, 42, 54, 79, 47]),
           P('p205', 21, 'DION LATIMER', 'CB', [84, 52, 40, 58, 78, 48, 50, 72, 76]), P('p206', 23, 'JAYLEN HOLLIS', 'CB', [83, 52, 40, 56, 76, 48, 48, 70, 74]),
           P('p207', 38, 'ELIAS PETTIFORD', 'CB', [82, 52, 40, 53, 73, 48, 45, 67, 71]), P('p208', 35, 'KORY YARBROUGH', 'CB', [80, 52, 40, 50, 70, 48, 42, 64, 68]),
           P('p209', 41, 'WADE STEADMAN', 'S', [82, 50, 58, 76, 76, 42, 48, 74, 73]), P('p210', 43, 'BENNY RUFFIN', 'S', [80, 50, 58, 73, 73, 42, 45, 71, 70]),
           P('p253', 71, 'DUKE MERCADO', 'DL', [37, 20, 77, 68, 8, 25, 35, 62, 14], { str: 91 }), P('p254', 76, 'JONAH PELL', 'DL', [42, 20, 77, 63, 8, 25, 31, 67, 14], { str: 82 }) ] },

  owls: { name: 'OWLS', coach: 'prior', style: 'PRECISION PASSING', about: 'Smart, accurate and sure-handed. Slow, with no deep threat.',
    kit: { main: '#e9edf5', dark: '#1c2a5c', trim: '#31448c' },
    qb: P('p211', 16, 'EVERETT ASHBY', 'QB', [44, 30, 20, 20, 15, 36, 95], { str: 58, acc: 96 }),
    skill: [ P('p212', 17, 'THEO WHITMAN', 'WR', [67, 94, 42, 30, 25, 56, 90]),
             P('p213', 26, 'MARTIN LARKIN', 'RB', [63, 74, 52, 35, 15, 55, 82], { str: 66 }),
             P('p214', 88, 'AUSTIN HOLLANDER', 'TE', [56, 90, 80, 45, 20, 34, 84], { str: 76 }),
             P('p215', 11, 'OLIVER SINCLAIR', 'WR', [66, 93, 40, 30, 25, 54, 88]),
             P('p216', 82, 'FELIPE ABERNATHY', 'WR', [65, 92, 40, 25, 20, 50, 80]) ],
    bench: [ P('p217', 14, 'HUGH THACKERAY', 'WR', [64, 88, 38, 30, 20, 46, 76]), P('p218', 18, 'JULIAN FAIRBANKS', 'WR', [66, 86, 36, 30, 20, 48, 72]),
             P('p219', 85, 'ROHAN BRENNAN', 'TE', [52, 85, 78, 45, 20, 30, 78], { str: 74 }), P('p220', 30, 'OSKAR KESSLER', 'RB', [64, 68, 52, 35, 15, 52, 72]) ],
    ol: [ P('p221', 79, 'NILES LINDAHL', 'LT', [22, 20, 84, 40, 10, 15, 80], { str: 74 }), P('p222', 62, 'CASPAR PEMBERTON', 'LG', [22, 20, 82, 40, 10, 15, 80], { str: 76 }),
          P('p223', 50, 'WERNER VOIGHT', 'C', [22, 20, 80, 40, 10, 15, 80], { str: 70 }), P('p224', 69, 'ASA HARGROVE', 'RG', [22, 20, 82, 40, 10, 15, 80], { str: 78 }),
          P('p225', 73, 'KWAME OSEI', 'RT', [22, 20, 82, 40, 10, 15, 80], { str: 72 }) ],
    k: K('p226', 8, 'ANTON RENNER', 66, 92),
    def: [ P('p227', 90, 'AXL BERGSTROM', 'DL', [32, 24, 72, 72, 22, 18, 82, 64, 23], { str: 74 }), P('p228', 96, 'NESTOR ALDANA', 'DL', [30, 24, 72, 69, 19, 18, 79, 60, 22], { str: 77 }),
           P('p229', 92, 'DAICHI KIMURA', 'DL', [29, 24, 72, 66, 16, 18, 76, 56, 20], { str: 82 }), P('p230', 98, 'LIONEL FITZROY', 'DL', [28, 24, 72, 63, 13, 18, 73, 52, 18], { str: 84 }),
           P('p231', 51, 'BRIAN CALLAHAN', 'LB', [62, 40, 62, 74, 92, 28, 96, 56, 84]), P('p232', 53, 'SEAN DRISCOLL', 'LB', [48, 40, 62, 71, 77, 28, 96, 53, 56]),
           P('p233', 49, 'MARCO SANDOVAL', 'LB', [47, 40, 62, 68, 74, 28, 96, 50, 54]), P('p234', 57, 'NOLAN EVERETT', 'LB', [46, 40, 62, 65, 71, 28, 96, 47, 51]),
           P('p235', 20, 'ADRIAN MERRITT', 'CB', [73, 58, 38, 52, 73, 40, 92, 52, 75]), P('p236', 24, 'DESMOND LANGLEY', 'CB', [72, 58, 38, 50, 71, 40, 90, 50, 73]),
           P('p237', 29, 'WINSTON SOAMES', 'CB', [71, 58, 38, 48, 69, 40, 88, 48, 71]), P('p238', 39, 'ELLIOT WHITCOMB', 'CB', [70, 58, 38, 46, 67, 40, 86, 46, 69]),
           P('p239', 31, 'GIDEON PRESCOTT', 'S', [70, 56, 56, 68, 72, 36, 94, 54, 73]), P('p240', 42, 'LUKAS ELLERY', 'S', [68, 56, 56, 65, 69, 36, 91, 51, 70]),
           P('p255', 71, 'OTTO BRANNOCK', 'DL', [25, 24, 67, 60, 10, 18, 69, 42, 16], { str: 85 }), P('p256', 76, 'PERCY GANTT', 'DL', [30, 24, 67, 55, 10, 18, 65, 47, 16], { str: 76 }) ] }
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
  return pos.map((p, i) => {
    if (skill[i].pos === p) return skill[i];
    const next = [...skill, ...bench].find(r => r.pos === p && !used.has(r));
    used.add(next);
    return next;
  });
}

// every player on a team's books, backups too
export const everyone = t => [t.qb, ...t.skill, ...t.bench, ...t.ol, t.k, ...t.def];

// the coach of the team playing on a side
export const coachOf = side => COACHES[ROSTER[side].coach];

// the n-th best at a defensive position
export const pickDef = (team, role, n) => ROSTER[team].def.filter(p => p.pos === role)[n];
// the strong safety, or the free one: whichever of the two covers better stays deep
export const safety = (team, strong) => {
  const two = ROSTER[team].def.filter(p => p.pos === 'S').sort((a, b) => b.cov - a.cov);
  return two[strong ? 1 : 0];
};
export const other = t => t === 'home' ? 'away' : 'home';
