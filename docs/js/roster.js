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
  // 1. Elite back, tight end and pass rush, a steady passer, and holes at left tackle and safety
  dragons: { name: 'DRAGONS', coach: 'calloway', style: 'BRUISERS', about: 'Elite back, tight end and pass rush. Steady passer, with holes at left tackle and safety.',
    kit: { main: '#d63a3a', dark: '#9e1f2b', trim: '#ffe0e0' },
    qb: P('p001', 9, 'ADRIAN KNOX', 'QB', [56, 30, 20, 20, 15, 57, 74], { str: 78, acc: 72 }),
    skill: [ P('p002', 88, 'CALVIN RHODES', 'WR', [79, 86, 40, 30, 25, 76, 84]),
             P('p003', 26, 'JALEN SWIFT', 'RB', [92, 73, 63, 35, 15, 92, 81], { sta: 95, str: 99, trait: 'workhorse' }),
             P('p004', 84, 'BRETT LARSEN', 'TE', [78, 98, 99, 45, 20, 50, 76], { str: 78 }),
             P('p005', 13, 'ZAYNE HOLLOWAY', 'WR', [78, 82, 42, 30, 25, 74, 79], { trait: 'clutch' }),
             P('p006', 83, 'CYRUS FLINT', 'WR', [77, 83, 38, 25, 20, 73, 79], { trait: 'greedy' }) ],
    bench: [ P('p007', 16, 'REMY OSBORNE', 'WR', [66, 72, 36, 30, 20, 67, 73], { trait: 'clutch' }), P('p008', 10, 'LIAM CARVER', 'WR', [62, 74, 36, 30, 20, 64, 67]),
             P('p009', 82, 'ANTON MERCER', 'TE', [57, 77, 78, 45, 20, 36, 61]), P('p010', 32, 'DEON PARKS', 'RB', [67, 61, 59, 35, 15, 72, 60], { str: 73 }) ],
    ol: [ P('p161', 72, 'MAREK GORSKI', 'LT', [32, 20, 67, 40, 10, 15, 39], { str: 55 }), P('p012', 62, 'IVAN PETROV', 'LG', [28, 20, 81, 40, 10, 15, 59], { str: 87 }),
          P('p013', 60, 'NOAH ABEL', 'C', [26, 20, 82, 40, 10, 15, 71], { str: 84, trait: 'loyal' }), P('p014', 63, 'SAMSON BRIGGS', 'RG', [28, 20, 82, 40, 10, 15, 60], { str: 88, trait: 'loyal' }),
          P('p015', 74, 'OSCAR THORNE', 'RT', [30, 20, 86, 40, 10, 15, 60], { str: 84 }) ],
    k: K('p016', 4, 'FELIX AMARAL', 84, 80),
    def: [ P('p017', 91, 'XAVIER KING', 'DL', [46, 20, 88, 93, 24, 30, 71, 90, 22], { str: 86 }), P('p018', 97, 'JAMAL ODOM', 'DL', [42, 20, 86, 85, 22, 28, 62, 86, 21], { str: 83, trait: 'greedy' }),
           P('p019', 96, 'RUDY FALK', 'DL', [38, 20, 84, 80, 20, 25, 54, 74, 20], { str: 94 }), P('p020', 79, 'HECTOR RUIZ', 'DL', [39, 20, 82, 74, 20, 25, 49, 68, 20], { str: 88 }),
           P('p022', 57, 'TOBIAS MANN', 'LB', [63, 36, 68, 94, 83, 40, 92, 83, 62], { trait: 'loyal' }), P('p023', 48, 'KOFI MENSAH', 'LB', [63, 34, 64, 89, 78, 38, 89, 75, 59]),
           P('p024', 45, 'JOEL ASH', 'LB', [59, 30, 66, 84, 72, 32, 84, 72, 55], { trait: 'greedy' }), P('p171', 50, 'WYATT YODER', 'LB', [69, 34, 54, 56, 67, 40, 62, 61, 48]),
           P('p025', 22, 'ELIJAH SNOW', 'CB', [80, 66, 40, 64, 82, 56, 87, 66, 82], { trait: 'greedy' }), P('p026', 28, 'NASIR BYRD', 'CB', [79, 60, 40, 63, 83, 52, 84, 64, 77]),
           P('p027', 39, 'COLIN PARR', 'CB', [77, 55, 38, 58, 78, 50, 74, 60, 75]), P('p028', 36, 'TRENT YOUNG', 'CB', [70, 50, 36, 54, 65, 45, 66, 58, 66], { trait: 'greedy' }),
           P('p030', 42, 'LEO FONTAINE', 'S', [86, 55, 62, 99, 85, 42, 90, 62, 88]), P('p179', 40, 'CRUZ ZAMORA', 'S', [87, 56, 48, 59, 66, 48, 54, 62, 65]),
           P('p241', 71, 'BUCK HARGETT', 'DL', [36, 20, 77, 69, 17, 25, 44, 62, 18], { str: 83 }), P('p242', 76, 'TYRELL NOAKES', 'DL', [40, 20, 77, 65, 17, 25, 40, 69, 18], { str: 64 }) ] },

  // 2. Elite quarterback and receivers, plenty of defensive backs, and little else above average
  bears: { name: 'BEARS', coach: 'harlow', style: 'AIR ATTACK', about: 'Elite passer and receivers, deep in corners. Ordinary lines, weak run game.',
    kit: { main: '#f0801e', dark: '#c8651a', trim: '#fff4dc' },
    qb: P('p031', 12, 'MARCUS HALE', 'QB', [50, 30, 20, 20, 15, 44, 87], { str: 93, acc: 91, trait: 'clutch' }),
    skill: [ P('p032', 81, 'DARIUS VANCE', 'WR', [92, 94, 35, 30, 20, 80, 91], { trait: 'clutch' }),
             P('p033', 28, 'NICO TORRES', 'RB', [62, 54, 46, 35, 15, 63, 49], { str: 59 }),
             P('p034', 86, 'CHIDI OKAFOR', 'TE', [60, 68, 67, 45, 20, 37, 50], { trait: 'greedy' }),
             P('p035', 11, 'ELI FINCH', 'WR', [84, 98, 40, 30, 25, 72, 94], { trait: 'clutch' }),
             P('p036', 84, 'JAX BOONE', 'WR', [99, 89, 30, 25, 20, 72, 85], { sta: 90 }) ],
    bench: [ P('p037', 17, 'OWEN ABBOTT', 'WR', [84, 92, 34, 30, 20, 68, 86], { trait: 'clutch' }), P('p038', 19, 'TREY PAYNE', 'WR', [88, 80, 30, 25, 20, 68, 76]),
             P('p039', 87, 'GUS HOLT', 'TE', [52, 61, 57, 45, 20, 30, 48]), P('p040', 34, 'RAFA DIAZ', 'RB', [58, 47, 49, 35, 15, 57, 41], { str: 52 }) ],
    ol: [ P('p041', 72, 'HANK BRICK', 'LT', [24, 20, 88, 40, 10, 15, 33], { str: 74 }), P('p042', 66, 'SEAN DOYLE', 'LG', [26, 20, 76, 40, 10, 15, 31], { str: 70 }),
          P('p043', 64, 'COLBY MARSH', 'C', [22, 20, 75, 40, 10, 15, 31], { str: 65 }), P('p044', 68, 'PIOTR KOWAL', 'RG', [25, 20, 70, 40, 10, 15, 29], { str: 64 }),
          P('p045', 75, 'WADE PRUITT', 'RT', [27, 20, 83, 40, 10, 15, 32], { str: 69 }) ],
    k: K('p046', 7, 'ARLO REED', 82, 74, 'clutch'),
    def: [ P('p047', 98, 'DEVIN MALONE', 'DL', [34, 20, 80, 77, 20, 20, 45, 80, 20], { str: 73 }), P('p048', 90, 'BRODY PIKE', 'DL', [34, 20, 76, 73, 15, 20, 39, 78, 18], { str: 67 }),
           P('p049', 94, 'BOSTON STROUD', 'DL', [34, 20, 72, 68, 18, 25, 39, 67, 19], { str: 82 }), P('p050', 92, 'OTIS GIBBS', 'DL', [37, 20, 68, 67, 25, 30, 40, 62, 22], { str: 74 }),
           P('p051', 53, 'COLT RYKER', 'LB', [56, 30, 68, 74, 79, 35, 76, 65, 48]), P('p052', 56, 'LUCA KANE', 'LB', [51, 30, 68, 69, 74, 30, 70, 60, 47]),
           P('p053', 51, 'SHANE DOWD', 'LB', [59, 30, 62, 68, 72, 40, 71, 60, 45], { trait: 'loyal' }), P('p054', 59, 'AXEL BOLT', 'LB', [51, 28, 62, 62, 64, 28, 64, 50, 40]),
           P('p055', 25, 'DEMARI TATE', 'CB', [84, 55, 40, 56, 84, 51, 72, 64, 79]), P('p056', 23, 'ROMAN MCCAY', 'CB', [82, 50, 38, 52, 79, 46, 69, 60, 80], { trait: 'greedy' }),
           P('p057', 20, 'ISAIAH VEGA', 'CB', [72, 48, 36, 48, 71, 44, 60, 56, 66]), P('p058', 31, 'PERRY LOWE', 'CB', [70, 46, 36, 46, 66, 42, 58, 54, 66]),
           P('p059', 30, 'MATEO ORTIZ', 'S', [81, 48, 55, 69, 83, 40, 74, 60, 78], { trait: 'greedy' }), P('p060', 35, 'KEON SHAW', 'S', [77, 45, 60, 79, 74, 40, 66, 56, 70]),
           P('p243', 71, 'GRADY LOOMIS', 'DL', [35, 20, 63, 60, 22, 30, 37, 62, 20], { str: 72 }), P('p244', 76, 'OBI ANYANWU', 'DL', [38, 20, 63, 56, 22, 30, 30, 59, 20], { str: 47 }) ] },

  // 3. Elite back, tight ends, line, pass rush and linebackers, with a modest passer and corners
  wolves: { name: 'WOLVES', coach: 'grimes', style: 'GROUND AND POUND', about: 'Elite back, two elite tight ends, a great line and linebackers. Modest passer.',
    kit: { main: '#2f62d6', dark: '#1a3a8f', trim: '#cfe0ff' },
    qb: P('p061', 10, 'VICTOR DRAKE', 'QB', [54, 30, 20, 20, 15, 53, 73], { str: 80, acc: 71 }),
    skill: [ P('p062', 80, 'BLAKE KELLER', 'WR', [85, 80, 45, 30, 20, 59, 77], { trait: 'clutch' }),
             P('p063', 33, 'TYREE MASON', 'RB', [95, 64, 70, 35, 15, 96, 79], { sta: 100, str: 98, trait: 'workhorse' }),
             P('p064', 88, 'LEWIS POPE', 'TE', [84, 93, 97, 45, 20, 57, 77], { str: 86, sta: 85 }),
             P('p065', 14, 'JONAH RIVERS', 'WR', [84, 78, 48, 30, 25, 56, 77]),
             P('p066', 19, 'KAI STONE', 'WR', [80, 74, 40, 25, 20, 56, 77]) ],
    bench: [ P('p067', 15, 'MILES QUINN', 'WR', [72, 68, 44, 30, 20, 50, 66]), P('p068', 18, 'DANTE SHARP', 'WR', [69, 65, 40, 25, 20, 51, 63], { trait: 'greedy' }),
             P('p069', 85, 'NATE BURKE', 'TE', [82, 95, 94, 45, 20, 46, 67], { str: 84, trait: 'greedy' }), P('p070', 22, 'REGGIE NOLAN', 'RB', [77, 58, 68, 35, 15, 82, 62], { str: 83 }) ],
    ol: [ P('p071', 73, 'GRADY HAYES', 'LT', [28, 20, 94, 40, 10, 15, 59], { str: 90, trait: 'greedy' }), P('p072', 67, 'TOMAS WEIR', 'LG', [28, 20, 92, 40, 10, 15, 59], { str: 96 }),
          P('p073', 65, 'EMMETT COBB', 'C', [26, 20, 91, 40, 10, 15, 65], { str: 91, trait: 'greedy' }), P('p074', 69, 'CARL DUNN', 'RG', [28, 20, 86, 40, 10, 15, 58], { str: 90, trait: 'greedy' }),
          P('p075', 76, 'BEAU TRAVIS', 'RT', [30, 20, 97, 40, 10, 15, 60], { str: 93, trait: 'greedy' }) ],
    k: K('p076', 3, 'FINN GRAY', 74, 66),
    def: [ P('p077', 99, 'ERICH KRAUSS', 'DL', [45, 20, 92, 98, 20, 20, 53, 97, 20], { str: 94 }), P('p078', 91, 'IGNACIO REYES', 'DL', [44, 20, 90, 90, 15, 20, 48, 88, 18], { str: 87 }),
           P('p079', 95, 'BRUNO VOSS', 'DL', [43, 20, 86, 81, 18, 25, 43, 79, 19], { str: 94, trait: 'loyal' }), P('p080', 93, 'ANDERS LUND', 'DL', [46, 20, 82, 80, 22, 30, 41, 78, 21], { str: 92 }),
           P('p081', 54, 'MALIK GRANT', 'LB', [65, 24, 76, 92, 88, 35, 91, 83, 40], { trait: 'clutch' }), P('p082', 55, 'HOLDEN WEBB', 'LB', [61, 22, 76, 91, 87, 30, 87, 81, 37], { trait: 'greedy' }),
           P('p083', 52, 'JAVIER SOTO', 'LB', [68, 24, 70, 86, 83, 40, 84, 78, 37]), P('p084', 58, 'DARNELL MOSS', 'LB', [60, 20, 70, 80, 77, 28, 74, 73, 32]),
           P('p085', 24, 'TERRELL DIXON', 'CB', [82, 35, 40, 64, 76, 56, 52, 58, 82]), P('p086', 21, 'ANDRE PRICE', 'CB', [73, 32, 38, 58, 74, 51, 49, 56, 77]),
           P('p087', 27, 'CORY BELL', 'CB', [67, 30, 36, 55, 65, 49, 43, 52, 70]), P('p088', 23, 'ZANE FORD', 'CB', [61, 28, 36, 52, 60, 46, 40, 50, 64]),
           P('p089', 29, 'SILAS HART', 'S', [84, 32, 60, 71, 77, 40, 53, 68, 75], { trait: 'greedy' }), P('p090', 37, 'MICAH COLE', 'S', [83, 30, 64, 80, 70, 40, 50, 70, 73]),
           P('p245', 71, 'CLETUS BARROW', 'DL', [42, 20, 77, 70, 19, 30, 34, 67, 19], { str: 80 }), P('p246', 77, 'RENZO VITALE', 'DL', [47, 20, 77, 69, 19, 30, 31, 74, 19], { str: 67, trait: 'greedy' }) ] },

  // 4. The team to beat: elite linebackers, safeties and pass rush, with an accurate short passer and sure hands
  mules: { name: 'MULES', coach: 'bigsby', style: 'TITLE CONTENDER', about: 'Elite linebackers, safeties and pass rush. Accurate short passer with a sure-handed top target.',
    kit: { main: '#8e5bd6', dark: '#5b3696', trim: '#eadcff' },
    qb: P('p091', 8, 'BUDDY SLOAN', 'QB', [50, 30, 20, 20, 15, 32, 88], { str: 72, acc: 83 }),
    skill: [ P('p092', 82, 'PERCY TUBBS', 'WR', [92, 99, 28, 25, 20, 66, 93]),
             P('p093', 38, 'LENNY GOSS', 'RB', [88, 56, 60, 30, 15, 84, 52], { sta: 75, str: 97 }),
             P('p094', 89, 'ARCHIE PLUMB', 'TE', [75, 89, 98, 40, 15, 31, 40], { str: 70 }),
             P('p095', 12, 'HOMER PITTS', 'WR', [78, 91, 26, 25, 20, 59, 81], { trait: 'clutch' }),
             P('p096', 6, 'WENDELL OAKES', 'WR', [76, 90, 24, 20, 15, 63, 76], { trait: 'loyal' }) ],
    bench: [ P('p097', 1, 'MILO FENN', 'WR', [66, 82, 24, 25, 15, 54, 67]), P('p098', 84, 'ROSCOE BANE', 'WR', [63, 75, 24, 20, 15, 54, 64]),
             P('p099', 80, 'CLEM HOBBS', 'TE', [63, 74, 84, 40, 15, 25, 32], { str: 80 }), P('p100', 41, 'DUSTY KIMBLE', 'RB', [75, 51, 59, 30, 15, 75, 41], { str: 85 }) ],
    ol: [ P('p101', 70, 'NORM BASCOM', 'LT', [20, 20, 96, 30, 10, 10, 28], { str: 96, trait: 'greedy' }), P('p102', 61, 'EARL STUBBS', 'LG', [20, 20, 75, 30, 10, 10, 23], { str: 83 }),
          P('p103', 55, 'WALT MEEKS', 'C', [20, 20, 77, 30, 10, 10, 28], { str: 81 }), P('p104', 65, 'HARVEY LUTZ', 'RG', [20, 20, 79, 30, 10, 10, 24], { str: 87 }),
          P('p105', 77, 'CLYDE SAPP', 'RT', [22, 20, 87, 30, 10, 10, 25], { str: 87, trait: 'loyal' }) ],
    k: K('p106', 2, 'IGOR PLATT', 72, 58, 'greedy'),
    def: [ P('p107', 92, 'MERV GALE', 'DL', [43, 20, 86, 91, 15, 15, 32, 97, 18], { str: 83 }), P('p108', 93, 'OTTO KRUGER', 'DL', [40, 20, 82, 81, 15, 15, 28, 89, 18], { str: 78, trait: 'greedy' }),
           P('p109', 69, 'BARNEY CRUZ', 'DL', [39, 20, 80, 73, 15, 15, 23, 77, 18], { str: 89 }), P('p110', 71, 'LUTHER DEAN', 'DL', [38, 20, 78, 73, 12, 15, 24, 79, 16], { str: 87, trait: 'loyal' }),
           P('p111', 44, 'ROY PICKETT', 'LB', [69, 22, 64, 88, 95, 25, 91, 77, 86], { trait: 'clutch' }), P('p112', 46, 'STAN WOODS', 'LB', [65, 22, 64, 84, 95, 22, 92, 75, 55], { trait: 'loyal' }),
           P('p113', 49, 'GIL MARLOW', 'LB', [67, 20, 60, 85, 92, 22, 89, 76, 54], { trait: 'greedy' }), P('p114', 40, 'NED RAINES', 'LB', [60, 18, 60, 73, 79, 20, 77, 62, 46], { trait: 'greedy' }),
           P('p115', 24, 'TOBY SKAGGS', 'CB', [81, 34, 30, 56, 83, 36, 70, 44, 84]), P('p116', 29, 'CURTIS LAMB', 'CB', [75, 30, 30, 53, 77, 33, 67, 42, 78]),
           P('p117', 37, 'VERN HOSKINS', 'CB', [72, 28, 28, 51, 71, 30, 63, 40, 75]), P('p118', 43, 'ALVIN DEWEY', 'CB', [66, 26, 28, 48, 70, 28, 60, 38, 72]),
           P('p119', 34, 'RALPH GUNTER', 'S', [92, 30, 44, 81, 94, 28, 77, 44, 90]), P('p120', 47, 'MONTY CRANE', 'S', [90, 28, 44, 86, 83, 26, 75, 42, 82]),
           P('p247', 76, 'HOMER DIGGS', 'DL', [35, 20, 73, 73, 9, 15, 21, 76, 14], { str: 86, trait: 'loyal' }), P('p248', 67, 'SAUL WEXLER', 'DL', [38, 20, 73, 64, 9, 15, 20, 70, 14], { str: 59 }) ] },

  // ---- the newer clubs ----
  sharks: { name: 'SHARKS', coach: 'strand', style: 'LOCKDOWN DEFENSE', about: 'Smothering, deep secondary. Little help in front of it, and a modest offense.',
    kit: { main: '#17a2a2', dark: '#0b6466', trim: '#d6fbf8' },
    qb: P('p121', 14, 'GRAHAM WHITLOCK', 'QB', [52, 30, 20, 20, 15, 44, 73], { str: 58, acc: 77 }),
    skill: [ P('p122', 80, 'MARIO DELGADO', 'WR', [75, 81, 40, 30, 25, 58, 73]),
             P('p123', 23, 'RUBEN IBARRA', 'RB', [61, 53, 49, 35, 15, 57, 54], { str: 61, trait: 'workhorse' }),
             P('p124', 87, 'PAUL HARMON', 'TE', [54, 64, 70, 45, 20, 35, 63]),
             P('p125', 11, 'JESSE LOCKHART', 'WR', [66, 74, 40, 30, 25, 53, 67], { trait: 'greedy' }),
             P('p126', 18, 'CALEB AMES', 'WR', [67, 74, 38, 25, 20, 52, 62]) ],
    bench: [ P('p127', 15, 'DEREK BISHOP', 'WR', [56, 62, 38, 30, 20, 45, 52]), P('p128', 17, 'SIMON CALDER', 'WR', [49, 55, 36, 30, 20, 43, 48]),
             P('p129', 84, 'ERIK SORENSEN', 'TE', [51, 58, 66, 45, 20, 27, 55]), P('p130', 30, 'HUGO NAVARRO', 'RB', [52, 52, 50, 35, 15, 49, 47], { str: 57 }) ],
    ol: [ P('p131', 71, 'JOSEPH MBEKI', 'LT', [25, 20, 72, 40, 10, 15, 53], { str: 68 }), P('p132', 64, 'ANDERS HALVORSEN', 'LG', [25, 20, 68, 40, 10, 15, 53], { str: 72 }),
          P('p133', 55, 'RICO DUARTE', 'C', [25, 20, 58, 40, 10, 15, 51], { str: 58 }), P('p134', 66, 'GLENN KETTERING', 'RG', [25, 20, 62, 40, 10, 15, 51], { str: 66 }),
          P('p135', 76, 'DAYO OYELARAN', 'RT', [25, 20, 64, 40, 10, 15, 51], { str: 60 }) ],
    k: K('p136', 6, 'KENJI SATO', 65, 73),
    def: [ P('p137', 94, 'SIONE TUPA', 'DL', [34, 20, 70, 74, 20, 22, 63, 81, 20], { str: 71 }), P('p138', 90, 'VINCE GRIMALDI', 'DL', [32, 20, 70, 63, 18, 22, 57, 70, 19], { str: 58 }),
           P('p139', 97, 'LASZLO VARGA', 'DL', [31, 20, 70, 57, 16, 22, 54, 58, 18], { str: 70 }), P('p140', 99, 'EMEKA OKORO', 'DL', [29, 20, 70, 56, 14, 22, 52, 57, 17], { str: 68 }),
           P('p141', 52, 'KURT STAHL', 'LB', [47, 26, 58, 60, 69, 36, 72, 52, 39]), P('p142', 56, 'DEVON WHITAKER', 'LB', [45, 26, 58, 58, 68, 36, 65, 50, 36], { trait: 'greedy' }),
           P('p143', 48, 'IDRIS AMADI', 'LB', [43, 26, 58, 51, 59, 36, 62, 39, 32]), P('p144', 58, 'SEAMUS ROURKE', 'LB', [42, 26, 58, 47, 54, 36, 54, 37, 29]),
           P('p145', 21, 'MARCEL BAPTISTE', 'CB', [86, 34, 38, 48, 95, 52, 95, 54, 86]), P('p146', 24, 'TYRELL MONROE', 'CB', [84, 34, 38, 46, 92, 52, 93, 52, 86], { trait: 'clutch' }),
           P('p147', 27, 'QUINCY IVERSON', 'CB', [77, 34, 38, 42, 86, 51, 88, 49, 77]), P('p148', 29, 'DORIAN CHANDLER', 'CB', [69, 34, 38, 37, 80, 50, 83, 46, 70], { trait: 'clutch' }),
           P('p149', 31, 'RAFAEL AGUILAR', 'S', [73, 36, 52, 75, 87, 42, 94, 54, 82], { trait: 'loyal' }), P('p150', 37, 'BRETT WINSLOW', 'S', [68, 36, 52, 73, 75, 42, 89, 51, 72], { trait: 'clutch' }),
           P('p249', 77, 'MAGNUS ROLFE', 'DL', [26, 20, 65, 53, 11, 22, 48, 52, 15], { str: 62 }), P('p250', 70, 'ISAAC TIBBS', 'DL', [31, 20, 65, 52, 11, 22, 43, 58, 15], { str: 44 }) ] },

  comets: { name: 'COMETS', coach: 'vollmer', style: 'STARS AND SPEED', about: 'Huge arm, fast receivers and three stars: left tackle, linebacker, safety. Thin behind them.',
    kit: { main: '#e8b923', dark: '#8f6d00', trim: '#fff6c8' },
    qb: P('p151', 5, 'TRAVIS BLAYLOCK', 'QB', [80, 30, 20, 20, 15, 59, 65], { str: 93, acc: 63, trait: 'streaky' }),
    skill: [ P('p152', 1, 'DESHAWN JETT', 'WR', [99, 88, 30, 25, 20, 82, 79], { trait: 'clutch' }),
             P('p153', 20, 'KENNY PHAM', 'RB', [74, 50, 30, 30, 15, 62, 49], { str: 41 }),
             P('p154', 85, 'COLE MOSLEY', 'TE', [69, 60, 47, 35, 20, 51, 50], { str: 66 }),
             P('p155', 13, 'ANDRES ROCHA', 'WR', [99, 83, 30, 25, 20, 79, 75]),
             P('p156', 19, 'MALCOLM STERLING', 'WR', [94, 73, 28, 25, 20, 74, 69], { trait: 'loyal' }) ],
    bench: [ P('p157', 10, 'QUENTIN LANGSTON', 'WR', [88, 69, 28, 25, 15, 71, 64]), P('p158', 16, 'ISAAC AKERS', 'WR', [83, 65, 28, 25, 15, 67, 60]),
             P('p159', 89, 'TUCKER HATCH', 'TE', [63, 50, 34, 35, 20, 38, 43]), P('p160', 25, 'JULIO VILLAR', 'RB', [74, 45, 31, 30, 15, 61, 39], { str: 41 }) ],
    ol: [ P('p011', 78, 'BRUCE STEELE', 'LT', [28, 20, 97, 40, 10, 15, 63], { str: 95 }), P('p162', 63, 'BO TILLMAN', 'LG', [32, 20, 64, 40, 10, 15, 39], { str: 60 }),
          P('p163', 53, 'FRITZ RUCKERT', 'C', [32, 20, 57, 40, 10, 15, 38], { str: 49 }), P('p164', 67, 'OMAR AMSEL', 'RG', [32, 20, 54, 40, 10, 15, 36], { str: 50 }),
          P('p165', 75, 'NICO PARDO', 'RT', [32, 20, 71, 40, 10, 15, 41], { str: 59 }) ],
    k: K('p166', 9, 'NILS LINDGREN', 95, 67),
    def: [ P('p167', 92, 'FEMI ODUYA', 'DL', [48, 20, 70, 69, 20, 30, 49, 74, 20], { str: 59 }), P('p168', 95, 'RORY BRANDT', 'DL', [46, 20, 70, 68, 17, 30, 47, 72, 18], { str: 59 }),
           P('p169', 96, 'CLAY SIZEMORE', 'DL', [44, 20, 70, 58, 14, 30, 41, 57, 17], { str: 65, trait: 'loyal' }), P('p170', 98, 'AMOS KIRKLAND', 'DL', [42, 20, 70, 52, 11, 30, 37, 53, 16], { str: 58 }),
           P('p021', 50, 'EZRA CROSS', 'LB', [68, 40, 68, 99, 89, 42, 99, 88, 68], { trait: 'greedy' }), P('p172', 54, 'DIEGO CASTILLO', 'LB', [68, 34, 54, 56, 68, 40, 63, 62, 48], { trait: 'loyal' }),
           P('p173', 57, 'SIPHO MBATHA', 'LB', [65, 34, 54, 47, 59, 40, 54, 53, 43]), P('p174', 59, 'LANE FERRIS', 'LB', [64, 34, 54, 48, 55, 40, 49, 48, 40]),
           P('p175', 22, 'DARIAN JOLLEY', 'CB', [80, 60, 34, 47, 66, 56, 54, 62, 69]), P('p176', 26, 'TERRY RAINEY', 'CB', [78, 60, 34, 44, 63, 55, 51, 60, 61], { trait: 'loyal' }),
           P('p177', 28, 'MARQUIS ECHOLS', 'CB', [76, 60, 34, 42, 62, 56, 49, 57, 64]), P('p178', 33, 'PIERRE BENOIT', 'CB', [74, 60, 34, 39, 58, 56, 46, 54, 60]),
           P('p029', 27, 'AUGUST REEVE', 'S', [88, 60, 58, 98, 90, 45, 94, 66, 91], { trait: 'clutch' }), P('p180', 36, 'HOYT TARVER', 'S', [82, 56, 48, 58, 52, 48, 48, 59, 49]),
           P('p251', 71, 'BUDDY CREWS', 'DL', [39, 20, 65, 48, 8, 30, 33, 49, 14], { str: 54 }), P('p252', 76, 'LEVI STARK', 'DL', [44, 20, 65, 47, 8, 30, 28, 52, 14], { str: 37 }) ] },

  vipers: { name: 'VIPERS', coach: 'demarco', style: 'RELENTLESS BLITZ', about: 'Attacking 3-4 with four rushing linebackers and strong corners. Inaccurate passer.',
    kit: { main: '#3a3f4a', dark: '#111318', trim: '#a8e63c' },
    qb: P('p181', 7, 'DOMINIC CORDERO', 'QB', [60, 30, 20, 20, 15, 51, 62], { str: 71, acc: 64 }),
    skill: [ P('p182', 83, 'JARED SLADE', 'WR', [81, 73, 40, 30, 25, 63, 67]),
             P('p183', 44, 'BRONSON KINCAID', 'RB', [74, 57, 57, 40, 15, 71, 59], { str: 70, trait: 'greedy' }),
             P('p184', 81, 'REMI MOREAU', 'TE', [64, 75, 76, 50, 20, 40, 54], { str: 74, trait: 'loyal' }),
             P('p185', 12, 'XANDER DUPREE', 'WR', [79, 73, 40, 30, 25, 62, 68], { trait: 'greedy' }),
             P('p186', 86, 'LUIS SALAZAR', 'WR', [77, 68, 38, 25, 20, 60, 64]) ],
    bench: [ P('p187', 15, 'CODY HENDRICKS', 'WR', [69, 61, 38, 30, 20, 52, 60]), P('p188', 3, 'NOEL OJEDA', 'WR', [66, 58, 36, 30, 20, 50, 52]),
             P('p189', 88, 'GARRETT KOLB', 'TE', [55, 64, 71, 50, 20, 31, 47]), P('p190', 34, 'TERRENCE BRIGHT', 'RB', [64, 50, 52, 40, 15, 62, 47], { str: 61 }) ],
    ol: [ P('p191', 74, 'MITCH RADCLIFFE', 'LT', [26, 20, 77, 40, 10, 15, 47], { str: 81 }), P('p192', 65, 'CHIKE NKOSI', 'LG', [26, 20, 66, 40, 10, 15, 44], { str: 78, trait: 'loyal' }),
          P('p193', 51, 'BART STAMPER', 'C', [26, 20, 61, 40, 10, 15, 43], { str: 69 }), P('p194', 68, 'DEAN GRUBBS', 'RG', [26, 20, 60, 40, 10, 15, 42], { str: 72 }),
          P('p195', 78, 'SVEN VICKERS', 'RT', [26, 20, 75, 40, 10, 15, 46], { str: 79 }) ],
    k: K('p196', 2, 'LARS MORTENSEN', 61, 53, 'loyal'),
    def: [ P('p197', 91, 'DARIUS RUSK', 'DL', [44, 20, 82, 81, 20, 25, 48, 90, 20], { str: 76 }), P('p198', 99, 'KELVIN TEAGUE', 'DL', [41, 20, 82, 75, 17, 25, 43, 84, 18], { str: 70 }),
           P('p199', 97, 'MACE BAXLEY', 'DL', [40, 20, 82, 72, 14, 25, 40, 72, 17], { str: 79, trait: 'loyal' }), P('p200', 93, 'ORLANDO TOOMER', 'DL', [38, 20, 82, 63, 11, 25, 34, 63, 16], { str: 73 }),
           P('p201', 55, 'ZEKE GAINES', 'LB', [70, 32, 68, 85, 84, 42, 76, 89, 58], { trait: 'clutch' }), P('p202', 52, 'COLTON SUTTER', 'LB', [68, 32, 68, 82, 78, 42, 72, 84, 54]),
           P('p203', 58, 'ANTWAN MADDOX', 'LB', [67, 32, 68, 75, 74, 42, 69, 80, 52]), P('p204', 47, 'REID CORBIN', 'LB', [66, 32, 68, 77, 73, 42, 67, 79, 51]),
           P('p205', 21, 'DION LATIMER', 'CB', [83, 52, 40, 59, 85, 49, 51, 72, 77], { trait: 'loyal' }), P('p206', 23, 'JAYLEN HOLLIS', 'CB', [78, 52, 40, 56, 81, 48, 48, 70, 73]),
           P('p207', 38, 'ELIAS PETTIFORD', 'CB', [76, 52, 40, 53, 76, 48, 45, 67, 71]), P('p208', 35, 'KORY YARBROUGH', 'CB', [71, 52, 40, 49, 71, 47, 40, 64, 64]),
           P('p209', 41, 'WADE STEADMAN', 'S', [80, 50, 58, 64, 73, 42, 46, 74, 72], { trait: 'loyal' }), P('p210', 43, 'BENNY RUFFIN', 'S', [79, 50, 58, 72, 69, 42, 44, 71, 66]),
           P('p253', 71, 'DUKE MERCADO', 'DL', [36, 20, 77, 63, 8, 25, 31, 63, 14], { str: 68 }), P('p254', 76, 'JONAH PELL', 'DL', [40, 20, 77, 59, 8, 25, 26, 66, 14], { str: 51 }) ] },

  owls: { name: 'OWLS', coach: 'prior', style: 'PRECISION PASSING', about: 'Smart, accurate passer, sure hands and two fine tight ends. Slow everywhere.',
    kit: { main: '#e9edf5', dark: '#1c2a5c', trim: '#31448c' },
    qb: P('p211', 16, 'EVERETT ASHBY', 'QB', [44, 30, 20, 20, 15, 36, 94], { str: 60, acc: 93, trait: 'ice' }),
    skill: [ P('p212', 17, 'THEO WHITMAN', 'WR', [66, 90, 42, 30, 25, 55, 87]),
             P('p213', 26, 'MARTIN LARKIN', 'RB', [70, 78, 56, 35, 15, 70, 88], { str: 80, trait: 'workhorse' }),
             P('p214', 88, 'AUSTIN HOLLANDER', 'TE', [74, 98, 97, 45, 20, 39, 90], { str: 76, trait: 'greedy' }),
             P('p215', 11, 'OLIVER SINCLAIR', 'WR', [67, 90, 40, 30, 25, 54, 87]),
             P('p216', 82, 'FELIPE ABERNATHY', 'WR', [62, 85, 40, 25, 20, 49, 80]) ],
    bench: [ P('p217', 14, 'HUGH THACKERAY', 'WR', [56, 77, 38, 30, 20, 43, 75]), P('p218', 18, 'JULIAN FAIRBANKS', 'WR', [52, 75, 36, 30, 20, 44, 70]),
             P('p219', 85, 'ROHAN BRENNAN', 'TE', [69, 94, 87, 45, 20, 33, 82], { str: 74 }), P('p220', 30, 'OSKAR KESSLER', 'RB', [69, 70, 54, 35, 15, 64, 76], { str: 78 }) ],
    ol: [ P('p221', 79, 'NILES LINDAHL', 'LT', [22, 20, 83, 40, 10, 15, 79], { str: 71 }), P('p222', 62, 'CASPAR PEMBERTON', 'LG', [22, 20, 73, 40, 10, 15, 78], { str: 69 }),
          P('p223', 50, 'WERNER VOIGHT', 'C', [22, 20, 72, 40, 10, 15, 78], { str: 64, trait: 'greedy' }), P('p224', 69, 'ASA HARGROVE', 'RG', [22, 20, 71, 40, 10, 15, 77], { str: 67 }),
          P('p225', 73, 'KWAME OSEI', 'RT', [22, 20, 82, 40, 10, 15, 80], { str: 70 }) ],
    k: K('p226', 8, 'ANTON RENNER', 80, 98, 'clutch'),
    def: [ P('p227', 90, 'AXL BERGSTROM', 'DL', [34, 24, 72, 85, 22, 18, 87, 86, 23], { str: 76 }), P('p228', 96, 'NESTOR ALDANA', 'DL', [31, 24, 72, 81, 19, 18, 83, 81, 22], { str: 71, trait: 'clutch' }),
           P('p229', 92, 'DAICHI KIMURA', 'DL', [29, 24, 72, 67, 16, 18, 77, 66, 20], { str: 76 }), P('p230', 98, 'LIONEL FITZROY', 'DL', [28, 24, 72, 65, 13, 18, 73, 60, 18], { str: 71 }),
           P('p231', 51, 'BRIAN CALLAHAN', 'LB', [59, 40, 62, 71, 80, 28, 81, 58, 79]), P('p232', 53, 'SEAN DRISCOLL', 'LB', [47, 40, 62, 71, 79, 28, 79, 57, 54], { trait: 'greedy' }),
           P('p233', 49, 'MARCO SANDOVAL', 'LB', [44, 40, 62, 61, 70, 28, 72, 51, 49]), P('p234', 57, 'NOLAN EVERETT', 'LB', [43, 40, 62, 61, 71, 28, 70, 49, 46], { trait: 'loyal' }),
           P('p235', 20, 'ADRIAN MERRITT', 'CB', [55, 58, 38, 49, 63, 38, 88, 52, 73], { trait: 'clutch' }), P('p236', 24, 'DESMOND LANGLEY', 'CB', [57, 58, 38, 47, 64, 38, 86, 50, 69]),
           P('p237', 29, 'WINSTON SOAMES', 'CB', [51, 58, 38, 45, 62, 38, 84, 48, 71]), P('p238', 39, 'ELLIOT WHITCOMB', 'CB', [46, 58, 38, 42, 55, 37, 80, 46, 65]),
           P('p239', 31, 'GIDEON PRESCOTT', 'S', [74, 56, 56, 70, 85, 36, 97, 54, 81]), P('p240', 42, 'LUKAS ELLERY', 'S', [70, 56, 56, 71, 72, 36, 93, 51, 72]),
           P('p255', 71, 'OTTO BRANNOCK', 'DL', [25, 24, 67, 60, 10, 18, 68, 55, 16], { str: 66 }), P('p256', 76, 'PERCY GANTT', 'DL', [29, 24, 67, 59, 10, 18, 63, 57, 16], { str: 48 }) ] }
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
