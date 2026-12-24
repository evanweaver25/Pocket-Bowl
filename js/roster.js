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
  // 1. The team to beat: strong everywhere, best at running, blocking and tackling, with a steady passer
  dragons: { name: 'DRAGONS', coach: 'calloway', style: 'TITLE CONTENDER', about: 'Physical and strong everywhere. Runs, blocks and tackles best.',
    kit: { main: '#d63a3a', dark: '#9e1f2b', trim: '#ffe0e0' },
    qb: P('p001', 9, 'ADRIAN KNOX', 'QB', [56, 30, 20, 20, 15, 58, 75], { str: 79, acc: 73 }),
    skill: [ P('p002', 88, 'CALVIN RHODES', 'WR', [78, 85, 40, 30, 25, 76, 83]),
             P('p003', 26, 'JALEN SWIFT', 'RB', [91, 73, 63, 35, 15, 91, 80], { sta: 95, str: 98 }),
             P('p004', 84, 'BRETT LARSEN', 'TE', [76, 97, 99, 45, 20, 50, 76], { str: 78 }),
             P('p005', 13, 'ZAYNE HOLLOWAY', 'WR', [78, 82, 42, 30, 25, 74, 79]),
             P('p006', 83, 'CYRUS FLINT', 'WR', [75, 81, 38, 25, 20, 72, 77]) ],
    bench: [ P('p007', 16, 'REMY OSBORNE', 'WR', [69, 75, 36, 30, 20, 68, 76]), P('p008', 10, 'LIAM CARVER', 'WR', [62, 74, 36, 30, 20, 64, 67]),
             P('p009', 82, 'ANTON MERCER', 'TE', [56, 76, 77, 45, 20, 35, 60]), P('p010', 32, 'DEON PARKS', 'RB', [68, 61, 59, 35, 15, 73, 60], { str: 74 }) ],
    ol: [ P('p011', 78, 'BRUCE STEELE', 'LT', [28, 20, 94, 40, 10, 15, 62], { str: 92 }), P('p012', 62, 'IVAN PETROV', 'LG', [28, 20, 86, 40, 10, 15, 61], { str: 92 }),
          P('p013', 60, 'NOAH ABEL', 'C', [26, 20, 84, 40, 10, 15, 71], { str: 86 }), P('p014', 63, 'SAMSON BRIGGS', 'RG', [28, 20, 84, 40, 10, 15, 61], { str: 90 }),
          P('p015', 74, 'OSCAR THORNE', 'RT', [30, 20, 93, 40, 10, 15, 62], { str: 91 }) ],
    k: K('p016', 4, 'FELIX AMARAL', 80, 76),
    def: [ P('p017', 91, 'XAVIER KING', 'DL', [45, 20, 88, 86, 24, 30, 68, 83, 22], { str: 79 }), P('p018', 97, 'JAMAL ODOM', 'DL', [41, 20, 86, 81, 22, 28, 60, 82, 21], { str: 79 }),
           P('p019', 96, 'RUDY FALK', 'DL', [37, 20, 84, 77, 20, 25, 53, 71, 20], { str: 91 }), P('p020', 79, 'HECTOR RUIZ', 'DL', [39, 20, 82, 74, 20, 25, 49, 68, 20], { str: 88 }),
           P('p021', 50, 'EZRA CROSS', 'LB', [67, 40, 68, 99, 85, 42, 94, 85, 67]), P('p022', 57, 'TOBIAS MANN', 'LB', [64, 36, 68, 95, 84, 40, 93, 84, 63]),
           P('p023', 48, 'KOFI MENSAH', 'LB', [64, 34, 64, 92, 81, 38, 92, 78, 61]), P('p024', 45, 'JOEL ASH', 'LB', [57, 30, 66, 78, 66, 32, 78, 66, 52]),
           P('p025', 22, 'ELIJAH SNOW', 'CB', [79, 66, 40, 64, 81, 56, 87, 66, 81]), P('p026', 28, 'NASIR BYRD', 'CB', [77, 60, 40, 62, 81, 51, 83, 64, 75]),
           P('p027', 39, 'COLIN PARR', 'CB', [72, 55, 38, 57, 73, 49, 72, 60, 70]), P('p028', 36, 'TRENT YOUNG', 'CB', [70, 50, 36, 54, 65, 45, 66, 58, 66]),
           P('p029', 27, 'AUGUST REEVE', 'S', [85, 60, 58, 93, 85, 45, 92, 66, 86]), P('p030', 42, 'LEO FONTAINE', 'S', [84, 55, 62, 98, 78, 42, 88, 62, 81]),
           P('p241', 71, 'BUCK HARGETT', 'DL', [36, 20, 77, 69, 17, 25, 44, 62, 18], { str: 83 }), P('p242', 76, 'TYRELL NOAKES', 'DL', [41, 20, 77, 66, 17, 25, 40, 70, 18], { str: 65 }) ] },

  // 2. Elite quarterback and receivers, plenty of defensive backs, and little else above average
  bears: { name: 'BEARS', coach: 'harlow', style: 'AIR ATTACK', about: 'Elite passer and receivers, deep in corners. Ordinary lines, weak run game.',
    kit: { main: '#f0801e', dark: '#c8651a', trim: '#fff4dc' },
    qb: P('p031', 12, 'MARCUS HALE', 'QB', [50, 30, 20, 20, 15, 44, 87], { str: 93, acc: 91 }),
    skill: [ P('p032', 81, 'DARIUS VANCE', 'WR', [92, 94, 35, 30, 20, 80, 91]),
             P('p033', 28, 'NICO TORRES', 'RB', [67, 56, 48, 35, 15, 68, 52], { str: 64 }),
             P('p034', 86, 'CHIDI OKAFOR', 'TE', [59, 67, 66, 45, 20, 37, 50]),
             P('p035', 11, 'ELI FINCH', 'WR', [81, 95, 40, 30, 25, 71, 91]),
             P('p036', 84, 'JAX BOONE', 'WR', [96, 83, 30, 25, 20, 69, 80], { sta: 90 }) ],
    bench: [ P('p037', 17, 'OWEN ABBOTT', 'WR', [79, 87, 34, 30, 20, 66, 81]), P('p038', 19, 'TREY PAYNE', 'WR', [84, 76, 30, 25, 20, 66, 72]),
             P('p039', 87, 'GUS HOLT', 'TE', [51, 60, 56, 45, 20, 30, 48]), P('p040', 34, 'RAFA DIAZ', 'RB', [62, 49, 51, 35, 15, 61, 43], { str: 56 }) ],
    ol: [ P('p041', 72, 'HANK BRICK', 'LT', [24, 20, 87, 40, 10, 15, 33], { str: 73 }), P('p042', 66, 'SEAN DOYLE', 'LG', [26, 20, 75, 40, 10, 15, 30], { str: 69 }),
          P('p043', 64, 'COLBY MARSH', 'C', [22, 20, 69, 40, 10, 15, 29], { str: 59 }), P('p044', 68, 'PIOTR KOWAL', 'RG', [25, 20, 70, 40, 10, 15, 29], { str: 64 }),
          P('p045', 75, 'WADE PRUITT', 'RT', [27, 20, 82, 40, 10, 15, 31], { str: 68 }) ],
    k: K('p046', 7, 'ARLO REED', 78, 70),
    def: [ P('p047', 98, 'DEVIN MALONE', 'DL', [34, 20, 80, 78, 20, 20, 45, 81, 20], { str: 74 }), P('p048', 90, 'BRODY PIKE', 'DL', [34, 20, 76, 73, 15, 20, 39, 78, 18], { str: 67 }),
           P('p049', 94, 'BOSTON STROUD', 'DL', [33, 20, 72, 64, 18, 25, 37, 63, 19], { str: 78 }), P('p050', 92, 'OTIS GIBBS', 'DL', [37, 20, 68, 64, 25, 30, 39, 59, 22], { str: 71 }),
           P('p051', 53, 'COLT RYKER', 'LB', [55, 30, 68, 72, 77, 35, 74, 63, 47]), P('p052', 56, 'LUCA KANE', 'LB', [51, 30, 68, 70, 75, 30, 71, 61, 47]),
           P('p053', 51, 'SHANE DOWD', 'LB', [59, 30, 62, 67, 71, 40, 70, 59, 45]), P('p054', 59, 'AXEL BOLT', 'LB', [51, 28, 62, 61, 63, 28, 63, 49, 40]),
           P('p055', 25, 'DEMARI TATE', 'CB', [83, 55, 40, 55, 83, 51, 72, 64, 78]), P('p056', 23, 'ROMAN MCCAY', 'CB', [80, 50, 38, 52, 77, 46, 68, 60, 78]),
           P('p057', 20, 'ISAIAH VEGA', 'CB', [77, 48, 36, 50, 76, 45, 62, 56, 71]), P('p058', 31, 'PERRY LOWE', 'CB', [74, 46, 36, 47, 70, 43, 60, 54, 70]),
           P('p059', 30, 'MATEO ORTIZ', 'S', [78, 48, 55, 63, 77, 40, 72, 60, 72]), P('p060', 35, 'KEON SHAW', 'S', [74, 45, 60, 73, 68, 40, 64, 56, 64]),
           P('p243', 71, 'GRADY LOOMIS', 'DL', [34, 20, 63, 56, 22, 30, 35, 58, 20], { str: 68 }), P('p244', 76, 'OBI ANYANWU', 'DL', [39, 20, 63, 59, 22, 30, 31, 62, 20], { str: 50 }) ] },

  // 3. Elite back, tight ends, line, pass rush and linebackers, with a modest passer and corners
  wolves: { name: 'WOLVES', coach: 'grimes', style: 'GROUND AND POUND', about: 'Elite back, tight ends, lines and linebackers. Modest passer and corners.',
    kit: { main: '#2f62d6', dark: '#1a3a8f', trim: '#cfe0ff' },
    qb: P('p061', 10, 'VICTOR DRAKE', 'QB', [54, 30, 20, 20, 15, 53, 74], { str: 81, acc: 72 }),
    skill: [ P('p062', 80, 'BLAKE KELLER', 'WR', [84, 79, 45, 30, 20, 58, 76]),
             P('p063', 33, 'TYREE MASON', 'RB', [94, 63, 69, 35, 15, 95, 78], { sta: 100, str: 97 }),
             P('p064', 88, 'LEWIS POPE', 'TE', [86, 95, 99, 45, 20, 58, 78], { str: 86, sta: 85 }),
             P('p065', 14, 'JONAH RIVERS', 'WR', [83, 77, 48, 30, 25, 55, 76]),
             P('p066', 19, 'KAI STONE', 'WR', [80, 74, 40, 25, 20, 56, 77]) ],
    bench: [ P('p067', 15, 'MILES QUINN', 'WR', [69, 65, 44, 30, 20, 49, 63]), P('p068', 18, 'DANTE SHARP', 'WR', [65, 61, 40, 25, 20, 49, 59]),
             P('p069', 85, 'NATE BURKE', 'TE', [76, 89, 88, 45, 20, 44, 64], { str: 84 }), P('p070', 22, 'REGGIE NOLAN', 'RB', [79, 58, 68, 35, 15, 84, 63], { str: 85 }) ],
    ol: [ P('p071', 73, 'GRADY HAYES', 'LT', [28, 20, 97, 40, 10, 15, 60], { str: 93 }), P('p072', 67, 'TOMAS WEIR', 'LG', [28, 20, 89, 40, 10, 15, 59], { str: 93 }),
          P('p073', 65, 'EMMETT COBB', 'C', [26, 20, 86, 40, 10, 15, 64], { str: 86 }), P('p074', 69, 'CARL DUNN', 'RG', [28, 20, 86, 40, 10, 15, 58], { str: 90 }),
          P('p075', 76, 'BEAU TRAVIS', 'RT', [30, 20, 96, 40, 10, 15, 60], { str: 92 }) ],
    k: K('p076', 3, 'FINN GRAY', 76, 68),
    def: [ P('p077', 99, 'ERICH KRAUSS', 'DL', [45, 20, 92, 96, 20, 20, 52, 95, 20], { str: 92 }), P('p078', 91, 'IGNACIO REYES', 'DL', [44, 20, 90, 91, 15, 20, 48, 89, 18], { str: 88 }),
           P('p079', 95, 'BRUNO VOSS', 'DL', [43, 20, 86, 80, 18, 25, 43, 78, 19], { str: 93 }), P('p080', 93, 'ANDERS LUND', 'DL', [45, 20, 82, 77, 22, 30, 40, 75, 21], { str: 89 }),
           P('p081', 54, 'MALIK GRANT', 'LB', [65, 24, 76, 94, 90, 35, 93, 85, 41]), P('p082', 55, 'HOLDEN WEBB', 'LB', [61, 22, 76, 92, 88, 30, 88, 82, 37]),
           P('p083', 52, 'JAVIER SOTO', 'LB', [68, 24, 70, 87, 84, 40, 85, 79, 38]), P('p084', 58, 'DARNELL MOSS', 'LB', [59, 20, 70, 78, 75, 28, 72, 71, 31]),
           P('p085', 24, 'TERRELL DIXON', 'CB', [78, 35, 40, 63, 72, 55, 50, 58, 78]), P('p086', 21, 'ANDRE PRICE', 'CB', [72, 32, 38, 58, 73, 50, 49, 56, 76]),
           P('p087', 27, 'CORY BELL', 'CB', [66, 30, 36, 55, 64, 48, 43, 52, 69]), P('p088', 23, 'ZANE FORD', 'CB', [59, 28, 36, 51, 58, 46, 39, 50, 62]),
           P('p089', 29, 'SILAS HART', 'S', [86, 32, 60, 76, 82, 40, 55, 68, 80]), P('p090', 37, 'MICAH COLE', 'S', [83, 30, 64, 81, 71, 40, 50, 70, 74]),
           P('p245', 71, 'CLETUS BARROW', 'DL', [42, 20, 77, 73, 19, 30, 36, 70, 19], { str: 83 }), P('p246', 77, 'RENZO VITALE', 'DL', [47, 20, 77, 69, 19, 30, 31, 74, 19], { str: 67 }) ] },

  // 4. Elite lines, linebackers and safeties, with an accurate short passer and sure hands
  mules: { name: 'MULES', coach: 'bigsby', style: 'STRONG UP FRONT', about: 'Elite lines, linebackers and safeties. Sure hands and an accurate short passer.',
    kit: { main: '#8e5bd6', dark: '#5b3696', trim: '#eadcff' },
    qb: P('p091', 8, 'BUDDY SLOAN', 'QB', [50, 30, 20, 20, 15, 31, 85], { str: 69, acc: 80 }),
    skill: [ P('p092', 82, 'PERCY TUBBS', 'WR', [80, 97, 28, 25, 20, 62, 82]),
             P('p093', 38, 'LENNY GOSS', 'RB', [87, 56, 60, 30, 15, 83, 51], { sta: 75, str: 96 }),
             P('p094', 89, 'ARCHIE PLUMB', 'TE', [74, 88, 97, 40, 15, 31, 40], { str: 70 }),
             P('p095', 12, 'HOMER PITTS', 'WR', [78, 91, 26, 25, 20, 59, 81]),
             P('p096', 6, 'WENDELL OAKES', 'WR', [76, 90, 24, 20, 15, 63, 76]) ],
    bench: [ P('p097', 1, 'MILO FENN', 'WR', [64, 80, 24, 25, 15, 53, 65]), P('p098', 84, 'ROSCOE BANE', 'WR', [61, 73, 24, 20, 15, 53, 62]),
             P('p099', 80, 'CLEM HOBBS', 'TE', [63, 74, 84, 40, 15, 25, 32], { str: 80 }), P('p100', 41, 'DUSTY KIMBLE', 'RB', [75, 51, 59, 30, 15, 75, 41], { str: 85 }) ],
    ol: [ P('p101', 70, 'NORM BASCOM', 'LT', [20, 20, 92, 30, 10, 10, 27], { str: 92 }), P('p102', 61, 'EARL STUBBS', 'LG', [20, 20, 83, 30, 10, 10, 25], { str: 91 }),
          P('p103', 55, 'WALT MEEKS', 'C', [20, 20, 80, 30, 10, 10, 29], { str: 84 }), P('p104', 65, 'HARVEY LUTZ', 'RG', [20, 20, 80, 30, 10, 10, 24], { str: 88 }),
          P('p105', 77, 'CLYDE SAPP', 'RT', [22, 20, 90, 30, 10, 10, 26], { str: 90 }) ],
    k: K('p106', 2, 'IGOR PLATT', 73, 59),
    def: [ P('p107', 92, 'MERV GALE', 'DL', [43, 20, 86, 93, 15, 15, 33, 98, 18], { str: 86 }), P('p108', 93, 'OTTO KRUGER', 'DL', [41, 20, 82, 85, 15, 15, 30, 93, 18], { str: 82 }),
           P('p109', 69, 'BARNEY CRUZ', 'DL', [40, 20, 80, 76, 15, 15, 25, 80, 18], { str: 92 }), P('p110', 71, 'LUTHER DEAN', 'DL', [37, 20, 78, 72, 12, 15, 23, 78, 16], { str: 86 }),
           P('p111', 44, 'ROY PICKETT', 'LB', [70, 22, 64, 89, 96, 25, 92, 78, 87]), P('p112', 46, 'STAN WOODS', 'LB', [64, 22, 64, 82, 93, 22, 90, 73, 54]),
           P('p113', 49, 'GIL MARLOW', 'LB', [66, 20, 60, 80, 87, 22, 84, 71, 51]), P('p114', 40, 'NED RAINES', 'LB', [59, 18, 60, 70, 76, 20, 74, 59, 44]),
           P('p115', 24, 'TOBY SKAGGS', 'CB', [80, 34, 30, 56, 82, 36, 70, 44, 83]), P('p116', 29, 'CURTIS LAMB', 'CB', [76, 30, 30, 53, 78, 33, 68, 42, 79]),
           P('p117', 37, 'VERN HOSKINS', 'CB', [69, 28, 28, 50, 68, 30, 62, 40, 72]), P('p118', 43, 'ALVIN DEWEY', 'CB', [61, 26, 28, 47, 65, 27, 58, 38, 67]),
           P('p119', 34, 'RALPH GUNTER', 'S', [91, 30, 44, 80, 93, 28, 76, 44, 89]), P('p120', 47, 'MONTY CRANE', 'S', [89, 28, 44, 85, 82, 26, 74, 42, 81]),
           P('p247', 76, 'HOMER DIGGS', 'DL', [34, 20, 73, 69, 9, 15, 20, 72, 14], { str: 82 }), P('p248', 67, 'SAUL WEXLER', 'DL', [39, 20, 73, 68, 9, 15, 20, 74, 14], { str: 63 }) ] },

  // ---- the newer clubs ----
  sharks: { name: 'SHARKS', coach: 'strand', style: 'LOCKDOWN DEFENSE', about: 'Smothering, deep secondary. Little help in front of it, and a modest offense.',
    kit: { main: '#17a2a2', dark: '#0b6466', trim: '#d6fbf8' },
    qb: P('p121', 14, 'GRAHAM WHITLOCK', 'QB', [52, 30, 20, 20, 15, 44, 74], { str: 59, acc: 78 }),
    skill: [ P('p122', 80, 'MARIO DELGADO', 'WR', [70, 76, 40, 30, 25, 55, 68]),
             P('p123', 23, 'RUBEN IBARRA', 'RB', [68, 56, 52, 35, 15, 64, 58], { str: 68 }),
             P('p124', 87, 'PAUL HARMON', 'TE', [55, 65, 71, 45, 20, 35, 63]),
             P('p125', 11, 'JESSE LOCKHART', 'WR', [66, 74, 40, 30, 25, 53, 67]),
             P('p126', 18, 'CALEB AMES', 'WR', [65, 72, 38, 25, 20, 51, 60]) ],
    bench: [ P('p127', 15, 'DEREK BISHOP', 'WR', [57, 63, 38, 30, 20, 46, 53]), P('p128', 17, 'SIMON CALDER', 'WR', [51, 57, 36, 30, 20, 44, 50]),
             P('p129', 84, 'ERIK SORENSEN', 'TE', [48, 55, 63, 45, 20, 27, 54]), P('p130', 30, 'HUGO NAVARRO', 'RB', [57, 53, 51, 35, 15, 54, 50], { str: 62 }) ],
    ol: [ P('p131', 71, 'JOSEPH MBEKI', 'LT', [25, 20, 75, 40, 10, 15, 54], { str: 71 }), P('p132', 64, 'ANDERS HALVORSEN', 'LG', [25, 20, 66, 40, 10, 15, 53], { str: 70 }),
          P('p133', 55, 'RICO DUARTE', 'C', [25, 20, 61, 40, 10, 15, 51], { str: 61 }), P('p134', 66, 'GLENN KETTERING', 'RG', [25, 20, 62, 40, 10, 15, 51], { str: 66 }),
          P('p135', 76, 'DAYO OYELARAN', 'RT', [25, 20, 72, 40, 10, 15, 54], { str: 68 }) ],
    k: K('p136', 6, 'KENJI SATO', 66, 74),
    def: [ P('p137', 94, 'SIONE TUPA', 'DL', [34, 20, 70, 71, 20, 22, 62, 78, 20], { str: 68 }), P('p138', 90, 'VINCE GRIMALDI', 'DL', [32, 20, 70, 67, 18, 22, 58, 74, 19], { str: 62 }),
           P('p139', 97, 'LASZLO VARGA', 'DL', [31, 20, 70, 58, 16, 22, 54, 59, 18], { str: 71 }), P('p140', 99, 'EMEKA OKORO', 'DL', [29, 20, 70, 55, 14, 22, 51, 56, 17], { str: 67 }),
           P('p141', 52, 'KURT STAHL', 'LB', [47, 26, 58, 59, 68, 36, 71, 51, 38]), P('p142', 56, 'DEVON WHITAKER', 'LB', [45, 26, 58, 58, 68, 36, 65, 50, 36]),
           P('p143', 48, 'IDRIS AMADI', 'LB', [44, 26, 58, 54, 62, 36, 65, 42, 33]), P('p144', 58, 'SEAMUS ROURKE', 'LB', [42, 26, 58, 50, 57, 36, 57, 40, 30]),
           P('p145', 21, 'MARCEL BAPTISTE', 'CB', [84, 34, 38, 48, 93, 51, 94, 54, 84]), P('p146', 24, 'TYRELL MONROE', 'CB', [81, 34, 38, 46, 89, 51, 92, 52, 83]),
           P('p147', 27, 'QUINCY IVERSON', 'CB', [78, 34, 38, 42, 87, 51, 89, 49, 78]), P('p148', 29, 'DORIAN CHANDLER', 'CB', [72, 34, 38, 38, 83, 50, 84, 46, 73]),
           P('p149', 31, 'RAFAEL AGUILAR', 'S', [73, 36, 52, 74, 86, 42, 94, 54, 81]), P('p150', 37, 'BRETT WINSLOW', 'S', [70, 36, 52, 76, 78, 42, 90, 51, 75]),
           P('p249', 77, 'MAGNUS ROLFE', 'DL', [26, 20, 65, 51, 11, 22, 47, 50, 15], { str: 60 }), P('p250', 70, 'ISAAC TIBBS', 'DL', [31, 20, 65, 51, 11, 22, 42, 57, 15], { str: 43 }) ] },

  comets: { name: 'COMETS', coach: 'vollmer', style: 'SPEED AND DEEP BALLS', about: 'Fast receivers and a huge arm. Weak lines and a soft defense.',
    kit: { main: '#e8b923', dark: '#8f6d00', trim: '#fff6c8' },
    qb: P('p151', 5, 'TRAVIS BLAYLOCK', 'QB', [80, 30, 20, 20, 15, 59, 65], { str: 93, acc: 63 }),
    skill: [ P('p152', 1, 'DESHAWN JETT', 'WR', [96, 82, 30, 25, 20, 79, 73]),
             P('p153', 20, 'KENNY PHAM', 'RB', [77, 51, 31, 30, 15, 65, 50], { str: 44 }),
             P('p154', 85, 'COLE MOSLEY', 'TE', [68, 59, 46, 35, 20, 51, 50], { str: 66 }),
             P('p155', 13, 'ANDRES ROCHA', 'WR', [97, 77, 30, 25, 20, 76, 70]),
             P('p156', 19, 'MALCOLM STERLING', 'WR', [93, 72, 28, 25, 20, 74, 68]) ],
    bench: [ P('p157', 10, 'QUENTIN LANGSTON', 'WR', [88, 69, 28, 25, 15, 71, 64]), P('p158', 16, 'ISAAC AKERS', 'WR', [84, 66, 28, 25, 15, 68, 61]),
             P('p159', 89, 'TUCKER HATCH', 'TE', [64, 51, 35, 35, 20, 38, 43]), P('p160', 25, 'JULIO VILLAR', 'RB', [71, 44, 30, 30, 15, 58, 38], { str: 38 }) ],
    ol: [ P('p161', 72, 'MAREK GORSKI', 'LT', [32, 20, 72, 40, 10, 15, 41], { str: 60 }), P('p162', 63, 'BO TILLMAN', 'LG', [32, 20, 63, 40, 10, 15, 39], { str: 59 }),
          P('p163', 53, 'FRITZ RUCKERT', 'C', [32, 20, 58, 40, 10, 15, 38], { str: 50 }), P('p164', 67, 'OMAR AMSEL', 'RG', [32, 20, 59, 40, 10, 15, 38], { str: 55 }),
          P('p165', 75, 'NICO PARDO', 'RT', [32, 20, 69, 40, 10, 15, 40], { str: 57 }) ],
    k: K('p166', 9, 'NILS LINDGREN', 98, 70),
    def: [ P('p167', 92, 'FEMI ODUYA', 'DL', [48, 20, 70, 70, 20, 30, 50, 75, 20], { str: 60 }), P('p168', 95, 'RORY BRANDT', 'DL', [46, 20, 70, 66, 17, 30, 46, 70, 18], { str: 57 }),
           P('p169', 96, 'CLAY SIZEMORE', 'DL', [44, 20, 70, 58, 14, 30, 41, 57, 17], { str: 65 }), P('p170', 98, 'AMOS KIRKLAND', 'DL', [43, 20, 70, 53, 11, 30, 37, 54, 16], { str: 59 }),
           P('p171', 50, 'WYATT YODER', 'LB', [69, 34, 54, 56, 67, 40, 62, 61, 48]), P('p172', 54, 'DIEGO CASTILLO', 'LB', [67, 34, 54, 54, 66, 40, 61, 60, 47]),
           P('p173', 57, 'SIPHO MBATHA', 'LB', [66, 34, 54, 51, 63, 40, 58, 57, 45]), P('p174', 59, 'LANE FERRIS', 'LB', [65, 34, 54, 49, 56, 40, 50, 49, 41]),
           P('p175', 22, 'DARIAN JOLLEY', 'CB', [78, 60, 34, 46, 64, 56, 53, 62, 67]), P('p176', 26, 'TERRY RAINEY', 'CB', [78, 60, 34, 44, 63, 55, 51, 60, 61]),
           P('p177', 28, 'MARQUIS ECHOLS', 'CB', [72, 60, 34, 41, 58, 55, 47, 57, 60]), P('p178', 33, 'PIERRE BENOIT', 'CB', [70, 60, 34, 38, 54, 55, 44, 54, 56]),
           P('p179', 32, 'CRUZ ZAMORA', 'S', [86, 56, 48, 56, 63, 48, 52, 62, 62]), P('p180', 36, 'HOYT TARVER', 'S', [84, 56, 48, 62, 56, 48, 49, 59, 53]),
           P('p251', 71, 'BUDDY CREWS', 'DL', [39, 20, 65, 48, 8, 30, 33, 49, 14], { str: 54 }), P('p252', 76, 'LEVI STARK', 'DL', [44, 20, 65, 49, 8, 30, 29, 54, 14], { str: 39 }) ] },

  vipers: { name: 'VIPERS', coach: 'demarco', style: 'RELENTLESS BLITZ', about: 'Attacking 3-4 with four rushing linebackers and strong corners. Inaccurate passer.',
    kit: { main: '#3a3f4a', dark: '#111318', trim: '#a8e63c' },
    qb: P('p181', 7, 'DOMINIC CORDERO', 'QB', [60, 30, 20, 20, 15, 51, 62], { str: 71, acc: 64 }),
    skill: [ P('p182', 83, 'JARED SLADE', 'WR', [82, 74, 40, 30, 25, 64, 68]),
             P('p183', 44, 'BRONSON KINCAID', 'RB', [78, 58, 58, 40, 15, 75, 61], { str: 74 }),
             P('p184', 81, 'REMI MOREAU', 'TE', [62, 73, 74, 50, 20, 39, 54], { str: 74 }),
             P('p185', 12, 'XANDER DUPREE', 'WR', [78, 72, 40, 30, 25, 62, 67]),
             P('p186', 86, 'LUIS SALAZAR', 'WR', [76, 67, 38, 25, 20, 59, 63]) ],
    bench: [ P('p187', 15, 'CODY HENDRICKS', 'WR', [70, 62, 38, 30, 20, 52, 61]), P('p188', 3, 'NOEL OJEDA', 'WR', [67, 59, 36, 30, 20, 51, 53]),
             P('p189', 88, 'GARRETT KOLB', 'TE', [54, 63, 70, 50, 20, 30, 46]), P('p190', 34, 'TERRENCE BRIGHT', 'RB', [68, 51, 53, 40, 15, 66, 49], { str: 65 }) ],
    ol: [ P('p191', 74, 'MITCH RADCLIFFE', 'LT', [26, 20, 76, 40, 10, 15, 46], { str: 80 }), P('p192', 65, 'CHIKE NKOSI', 'LG', [26, 20, 68, 40, 10, 15, 44], { str: 80 }),
          P('p193', 51, 'BART STAMPER', 'C', [26, 20, 62, 40, 10, 15, 43], { str: 70 }), P('p194', 68, 'DEAN GRUBBS', 'RG', [26, 20, 63, 40, 10, 15, 43], { str: 75 }),
          P('p195', 78, 'SVEN VICKERS', 'RT', [26, 20, 72, 40, 10, 15, 45], { str: 76 }) ],
    k: K('p196', 2, 'LARS MORTENSEN', 64, 56),
    def: [ P('p197', 91, 'DARIUS RUSK', 'DL', [44, 20, 82, 82, 20, 25, 48, 91, 20], { str: 77 }), P('p198', 99, 'KELVIN TEAGUE', 'DL', [42, 20, 82, 78, 17, 25, 44, 87, 18], { str: 73 }),
           P('p199', 97, 'MACE BAXLEY', 'DL', [40, 20, 82, 71, 14, 25, 39, 71, 17], { str: 78 }), P('p200', 93, 'ORLANDO TOOMER', 'DL', [39, 20, 82, 65, 11, 25, 35, 65, 16], { str: 75 }),
           P('p201', 55, 'ZEKE GAINES', 'LB', [71, 32, 68, 87, 86, 42, 78, 91, 59]), P('p202', 52, 'COLTON SUTTER', 'LB', [69, 32, 68, 86, 82, 42, 76, 88, 56]),
           P('p203', 58, 'ANTWAN MADDOX', 'LB', [68, 32, 68, 80, 79, 42, 74, 85, 54]), P('p204', 47, 'REID CORBIN', 'LB', [67, 32, 68, 81, 77, 42, 71, 83, 53]),
           P('p205', 21, 'DION LATIMER', 'CB', [86, 52, 40, 60, 88, 49, 52, 72, 80]), P('p206', 23, 'JAYLEN HOLLIS', 'CB', [83, 52, 40, 57, 86, 49, 50, 70, 78]),
           P('p207', 38, 'ELIAS PETTIFORD', 'CB', [80, 52, 40, 54, 80, 49, 46, 67, 75]), P('p208', 35, 'KORY YARBROUGH', 'CB', [75, 52, 40, 50, 75, 48, 42, 64, 68]),
           P('p209', 41, 'WADE STEADMAN', 'S', [82, 50, 58, 69, 78, 42, 48, 74, 77]), P('p210', 43, 'BENNY RUFFIN', 'S', [80, 50, 58, 74, 71, 42, 45, 71, 68]),
           P('p253', 71, 'DUKE MERCADO', 'DL', [36, 20, 77, 62, 8, 25, 31, 62, 14], { str: 67 }), P('p254', 76, 'JONAH PELL', 'DL', [40, 20, 77, 60, 8, 25, 27, 67, 14], { str: 52 }) ] },

  owls: { name: 'OWLS', coach: 'prior', style: 'PRECISION PASSING', about: 'Smart, accurate passer, sure hands and two fine tight ends. Slow everywhere.',
    kit: { main: '#e9edf5', dark: '#1c2a5c', trim: '#31448c' },
    qb: P('p211', 16, 'EVERETT ASHBY', 'QB', [44, 30, 20, 20, 15, 36, 93], { str: 59, acc: 92 }),
    skill: [ P('p212', 17, 'THEO WHITMAN', 'WR', [67, 91, 42, 30, 25, 55, 88]),
             P('p213', 26, 'MARTIN LARKIN', 'RB', [65, 76, 54, 35, 15, 65, 86], { str: 75 }),
             P('p214', 88, 'AUSTIN HOLLANDER', 'TE', [74, 98, 97, 45, 20, 39, 90], { str: 76 }),
             P('p215', 11, 'OLIVER SINCLAIR', 'WR', [66, 89, 40, 30, 25, 53, 86]),
             P('p216', 82, 'FELIPE ABERNATHY', 'WR', [62, 85, 40, 25, 20, 49, 80]) ],
    bench: [ P('p217', 14, 'HUGH THACKERAY', 'WR', [57, 78, 38, 30, 20, 43, 76]), P('p218', 18, 'JULIAN FAIRBANKS', 'WR', [52, 75, 36, 30, 20, 44, 70]),
             P('p219', 85, 'ROHAN BRENNAN', 'TE', [68, 93, 86, 45, 20, 33, 82], { str: 74 }), P('p220', 30, 'OSKAR KESSLER', 'RB', [63, 69, 53, 35, 15, 58, 73], { str: 72 }) ],
    ol: [ P('p221', 79, 'NILES LINDAHL', 'LT', [22, 20, 85, 40, 10, 15, 80], { str: 73 }), P('p222', 62, 'CASPAR PEMBERTON', 'LG', [22, 20, 77, 40, 10, 15, 79], { str: 73 }),
          P('p223', 50, 'WERNER VOIGHT', 'C', [22, 20, 73, 40, 10, 15, 78], { str: 65 }), P('p224', 69, 'ASA HARGROVE', 'RG', [22, 20, 73, 40, 10, 15, 77], { str: 69 }),
          P('p225', 73, 'KWAME OSEI', 'RT', [22, 20, 82, 40, 10, 15, 80], { str: 70 }) ],
    k: K('p226', 8, 'ANTON RENNER', 81, 99),
    def: [ P('p227', 90, 'AXL BERGSTROM', 'DL', [33, 24, 72, 81, 22, 18, 85, 82, 23], { str: 72 }), P('p228', 96, 'NESTOR ALDANA', 'DL', [31, 24, 72, 77, 19, 18, 81, 77, 22], { str: 67 }),
           P('p229', 92, 'DAICHI KIMURA', 'DL', [29, 24, 72, 65, 16, 18, 76, 64, 20], { str: 74 }), P('p230', 98, 'LIONEL FITZROY', 'DL', [28, 24, 72, 65, 13, 18, 73, 60, 18], { str: 71 }),
           P('p231', 51, 'BRIAN CALLAHAN', 'LB', [61, 40, 62, 76, 85, 28, 86, 63, 82]), P('p232', 53, 'SEAN DRISCOLL', 'LB', [47, 40, 62, 73, 81, 28, 81, 59, 55]),
           P('p233', 49, 'MARCO SANDOVAL', 'LB', [46, 40, 62, 68, 77, 28, 79, 58, 52]), P('p234', 57, 'NOLAN EVERETT', 'LB', [43, 40, 62, 62, 72, 28, 71, 50, 47]),
           P('p235', 20, 'ADRIAN MERRITT', 'CB', [60, 58, 38, 51, 68, 39, 90, 52, 78]), P('p236', 24, 'DESMOND LANGLEY', 'CB', [60, 58, 38, 48, 67, 39, 88, 50, 72]),
           P('p237', 29, 'WINSTON SOAMES', 'CB', [52, 58, 38, 46, 63, 38, 85, 48, 72]), P('p238', 39, 'ELLIOT WHITCOMB', 'CB', [49, 58, 38, 43, 58, 38, 82, 46, 68]),
           P('p239', 31, 'GIDEON PRESCOTT', 'S', [72, 56, 56, 66, 81, 36, 96, 54, 77]), P('p240', 42, 'LUKAS ELLERY', 'S', [70, 56, 56, 71, 72, 36, 93, 51, 72]),
           P('p255', 71, 'OTTO BRANNOCK', 'DL', [25, 24, 67, 62, 10, 18, 69, 57, 16], { str: 68 }), P('p256', 76, 'PERCY GANTT', 'DL', [30, 24, 67, 62, 10, 18, 65, 60, 16], { str: 51 }) ] }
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
