// Stage 1 BGM, original composition. E minor, 160 BPM (one bar = 1.5 s).
// Sections follow the stage timeline in src/stage1.js: bar 20 = 30 s (mid-boss), bar 32 = 48 s (reservoir),
// bar 44 = 66 s (flood), bar 64 = 96 s (WARNING).
import { Song } from '../lib/score.mjs';

const P = { // drum grooves, 16 steps
  r1: { K: 'X.....x.X.x...x.', S: '....X.......X..o', H: 'X.x.X.x.X.x.X.x.' },
  r2: { K: 'X..x..x.X.....x.', S: '....X..o.o..X...', H: 'X.x.X.x.X.x.X...', O: '..............x.' },
  r3: { K: 'X.x...x.X.xx..x.', S: '....X.......X.o.', H: 'XxoxXxoxXxoxXxox' },
  r4: { K: 'X..x..x..xx...x.', S: '....X..o....X..o', H: 'X.x.X.x.X.x.X.x.' },
  ride: { K: 'X.....x.X.x...x.', S: '....X.......X..o', R: 'X.x.X.x.X.x.X.x.' },
  ride2: { K: 'X.x...x.X..x..x.', S: '....X..o..o.X...', R: 'X.xxX.x.X.xxX.x.' },
  half: { K: 'X.....x...x..x..', S: '........X......o', H: 'x.x.x.x.x.x.x.x.' },
  half2: { K: 'X..x..x...xx....', S: '........X...o.o.', H: 'X.x.X.x.X.x.X...', O: '..............x.' },
  gal: { K: 'X.xxX.xxX.xxX.xx', S: '....X.......X...', R: 'X...X...X...X...' },
  house: { K: 'X...X...X...X...', P: '....X.......X...', O: '..X...X...X...X.', H: 'x.ox..oxx.ox..ox' },
  house2: { K: 'X...X...X...X..x', P: '....X.......X..o', O: '..X...X...X...X.', H: 'xoxo.oxoxoxo.oxo' },
  drive: { K: 'X...X...X...X.x.', S: '....X.......X...', O: '..x...x...x...x.', R: 'X...X...X...X...' },
  drive2: { K: 'X.x.X...X.x.X..x', S: '....X..o....X..o', O: '..x...x...x...x.', R: 'X...X...X...X...' },
  db: { K: 'XxxxXxxxXxxxXxxx', S: '....X.......X...', C2: '', R: 'X.x.X.x.X.x.X.x.' },
};

export default function stage() {
  const s = new Song({
    name: 'bgm_stage', bpm: 160, intro: 4, loop: 60, seamBars: 2, key: ['E', 'F#', 'G', 'A', 'B', 'C', 'D'],
    chords: `
      Em | Em | C D | B7
      Em | Em | C | D | Em | G | Am | B7
      Em | D/F# | G | A | C | D | B/D# | Em B7
      Em | Em | F | F | Em | Em | G | F#7 | Am | Bb | C | B7
      Cmaj9 | Cmaj9 | D | D | Em | Em7 | Bm7 | Bm7 | Am7 | Am7 | C | B7sus4 B7
      C | D | B/D# | Em | C | D | G | B7 | C | D | Em | D/F# | Am | G/B | C D | Em
      C | D | B7 | B7`,
  });
  const D = (bar, name, extra = {}) => s.drum(bar, { ...P[name], ...extra });
  const unison = (bar, t) => { s.mel('gtr', bar, t, { v: 0.92, gate: 0.92 }); s.mel('bass', bar, t.replace(/\+[A-G][#b]?\d/g, '').replace(/m/g, ''), { v: 0.92, oct: -1, gate: 0.85 }); };
  const G = (bar, rows, o) => rows.forEach((r, i) => s.guitar(bar + i, r, o));
  const B = (bar, rows) => rows.forEach((r, i) => s.bassline(bar + i, r));
  const M = (track, bar, rows, o) => rows.forEach((r, i) => s.mel(track, bar + i, r, o));

  // --- Intro: unison riff, hits, run into the theme ---
  unison(0, 'E2+B2:2> E2:1m E2:1m G2+D3:2> E2:1m E2:1m A2+E3:2> Bb2:1 A2:1 G2+D3:2> D3+A3:2');
  unison(1, 'E2+B2:2> E2:1m E2:1m B2+F#3:2> E2:1m E2:1m A2:1 Bb2:1 B2+F#3:2> D3+A3:2 E3+B3:2');
  G(2, ['C-----C-C---C-MM']); B(2, ['0--0--0-0.0.5.7a']);
  unison(3, 'B2+F#3:3> B2+F#3:3> B2+F#3:2> D#3:1 F#3:1 A3:1 B3:1 C4:1 B3:1 A3:1 F#3:1');
  s.stab('hit', 0, 'X---....x...X---', { count: 1, center: 60 }); s.stab('hit', 2, 'X-----X-X---X---', { count: 1, center: 60 }); s.stab('hit', 3, 'X--X--X-........', { count: 1, center: 60 });
  s.stab('brass', 2, 'X-----X-X---X---', { center: 67 }); s.stab('brass', 3, 'X--X--X-........', { center: 66 });
  s.stab('strings', 2, 'X-------X-------', { center: 67, gate: 1 }); s.stab('strings', 3, 'X---------------', { center: 67, gate: 1 });
  s.arp('arp', 1, '0102031402030415', { lo: 64 }); s.arp('arp', 2, '0213243502132435', { lo: 64 });
  D(0, 'r1', { C1: 'X...............', CH: '............x...' }); D(1, 'r4', { S: '....X..o....X.xx' });
  D(2, 'r1', { K: 'X.....X.X...X...', S: '......X.....X.xX', C1: 'X.......X.......', H: '..x.x.....x.....' });
  D(3, 'r1', { K: 'X..X..X.x.x.x.x.', S: 'X..X..X.xoxoX.XX', H: '', C1: 'X..x..x.........', T1: '........x.......', T2: '..........x.....', T3: '............xx..', T4: '..............xx' });
  s.mel('lead', 3, 'R:12 F#4:2 A4:2');

  // --- A1 (bars 4-11): main theme over a palm-muted gallop ---
  M('lead', 4, ['B4:2 E5:4> F#5:2 G5:3 A5:3 F#5:2', 'B5:6~ A5:2 G5:3 F#5:3 D5:2', 'E5:6~ G5:2 C6:4> B5:2 G5:2', 'A5:6~ F#5:2 D5:3 E5:3 F#5:2',
    'G5:4> E5:2 B4:2 G5:3 A5:3 B5:2', 'D6:6/ B5:2 A5:3 G5:3 A5:2', "C6:4> B5:2 A5:2 E5:4 A5:2 C6:2", 'B5:8~ R:2 D#5:2 F#5:2 A5:2']);
  G(4, ['C--MM.MMC--MM.MM', 'C--MM.MMC-C-MMMM', 'C--C--C-MM.MC-MM', 'C--C--C-M.MMC-C-', 'C-MMM.MMC-MMM.MO', 'C--C--MMC--C--MM', 'C--MM.C-M.MMC--M', 'C-----C-----MMMM']);
  B(4, ['0.0o0.0o0.0o0.5o', '0.0o0.070.0o0.7b', '0.0o0.0o0.5.0.oa', '0.0o0.0o0.3.5.0b', '00.0o.0.00.0o.7o', '0.0o0.0o0.5o0.3a', '0.0o0.0o0.7.5.3b', '0--0--0-0.5.7.oa']);
  D(4, 'r1', { C1: 'X...............' }); D(5, 'r2'); D(6, 'r1', { K: 'X..x..x.X.x...x.' }); D(7, 'r3', { S: '....X.......X.xx' });
  D(8, 'r1', { C2: 'X...............' }); D(9, 'r4'); D(10, 'r2', { K: 'X..x..x.X..x..x.' });
  D(11, 'r1', { S: '....X...x.xxX.xX', H: 'X.x.X.x.........', T2: '........x.......', T3: '..........x.....', T4: '............x.x.' });
  s.stab('brass', 7, '........X--X--X-', { center: 66 }); s.stab('brass', 11, 'X-----X-....X-X-', { center: 66 });
  for (const b of [8, 9, 10, 11]) s.stab('strings', b, 'X---------------', { center: 66, gate: 1, v: 0.6 });
  for (const [b, t] of [[8, '0213021302130214'], [9, '0213021502130213'], [10, '0312031203140312'], [11, '0123210123453210']]) s.arp('arp', b, t, { lo: 64, v: 0.55 });

  // --- A2 (12-19): theme developed an octave up, harmony enters, brighter harmony ---
  const A2 = ['B5:3> G5:3 E5:2 B5:3 C6:3 B5:2', 'A5:6~ D5:2 F#5:3 A5:3 D6:2', 'D6:4> B5:2 G5:2 D6:3 E6:3 D6:2', 'C#6:6~ A5:2 E5:3 A5:3 C#6:2',
    'E6:8/ D6:2 C6:2 B5:2 G5:2', 'F#5:3 A5:3 D6:2 E6:3 F#6:3 D6:2', 'D#6:6~ B5:2 F#5:3 B5:3 D#6:2', 'E6:6~ B5:2 A5:2 F#5:2 D#5:2 B4:2'];
  M('lead', 12, A2); A2.slice(4, 7).forEach((t, i) => s.mel('lead2', 16 + i, t, { harm: -2, v: 0.75 }));
  G(12, ['C--C--C-M.MMC-MM', 'C--C--MMC--MMMMM', 'C--C--C-MM.MC-C-', 'C--C--MMC-C-MMMM', 'C---C--MM.MMC-MM', 'C---C--MC--C--C-', 'C--MMMC-MMMMC-MM', 'C-----C-C---MMMM']);
  B(12, ['0.o.00o.0.o.0o7o', '0.o.00o.0.o.5o7a', '0.o.00o.0.3.5.o.', '0.o.00o.0.5.7.ob', '0.0o0.0o0.0o5.oa', '0.0o0.0o0.3o5.0b', '0.0o0.0o0o0o5o3a', '0--0--0-0.5.0.oa']);
  D(12, 'ride', { C1: 'X...............' }); D(13, 'ride2'); D(14, 'ride', { K: 'X..x..x.X.x..xx.' }); D(15, 'ride2', { S: '....X..o....X.Xx', B: '..x...x...x.....' });
  D(16, 'ride', { C2: 'X...............', S: '....X.......X..x' }); D(17, 'ride2', { C1: '............x...' }); D(18, 'gal', { S: '....X..o....X.ox' });
  D(19, 'r1', { K: 'X.....X.X...x.x.', S: '......X.....X...', C1: 'X.....x.X.......', H: '..x.x...........', T1: '..........xx....', T2: '............xx..', T4: '..............xX' });
  ['X---....X--X....', '..X---..X--X--X-', 'X---....X--X....', '..X---X-X-----X-', 'X-----X-....X---', 'X-----X-X--X--X-', 'X-----X-....X-X-', 'X-----X-X-------'].forEach((t, i) => s.stab('brass', 12 + i, t, { center: 67, v: 0.75 }));
  for (let b = 12; b < 20; b++) s.stab('strings', b, b === 19 ? 'X-------X-------' : 'X---------------', { center: 69, gate: 1, v: 0.7 });
  ['0213243502132435', '0123432101234543', '0213243502134253', '0123432104321234', '0314253403142536', '0123456543212345', '0314253463524130', '0213243554321000'].forEach((t, i) => s.arp('arp', 12 + i, t, { lo: 64, v: 0.55 }));

  // --- C (20-31): mid-boss. Half-time riff with the flat second, then a brass call over a gallop ---
  unison(20, 'E2+B2:4> E2:1m E2:1m F2+C3:2> E2:2m Bb2+F3:4> A2+E3:2>');
  unison(21, 'E2+B2:4> E2:1m E2:1m G2+D3:2> E2:2m F2+C3:2> E2:2m D3+A3:2');
  unison(22, 'F2+C3:4> F2:1m F2:1m F2:1m F2:1m Ab2+Eb3:4> G2+D3:4>');
  unison(23, 'F2+C3:3> F2+C3:3> F2+C3:2> A2+E3:2 C3+G3:2 B2+F#3:4>');
  G(24, ['C--MM.MMC--MC-MM', 'C--MC-MMC-C-MMMM', 'C--C--C-M.MMC--M', 'C--C--C-C--MMMMM', 'C--MM.MMC--MM.C-', 'C--MM.MMC--C--C-', 'C--C--MMC--C--MM', 'C--C--C-C-C-MMMM'], { lo: 40 });
  B(24, ['0.0o0.0o0.0o0.3o', '0.0o0.0o0.5.7.oa', '0.0o0.0o0.5.3.ob', '0.0o0.0o0.7.5.3b', '0.0o0.0o0.3.5.oa', '0.0o0.0o0.5.3.0b', '0.0o0.0o0.5.3.0b', '0--0--0-0o0o5o7a']);
  D(20, 'half', { C1: 'X...............', T4: '............x.x.' }); D(21, 'half2', { T3: '............xx..' }); D(22, 'half', { CH: 'X.......x.......', K: 'X...xx..x...x...' });
  D(23, 'half', { K: 'X..X..X.x...X...', S: 'x..x..X...x.X.xX', H: '', C2: 'X..x..x.........', T2: '........x.......', T3: '..........x.....' });
  D(24, 'r1', { C1: 'X...............', T4: '......x.......x.' }); D(25, 'r4', { T3: '.......x.......x' }); D(26, 'gal'); D(27, 'r3', { S: '....X..o..o.X.xx' });
  D(28, 'r1', { C2: 'X...............', K: 'X.x...x.X.x..xx.' }); D(29, 'gal', { S: '....X..o....X..o' }); D(30, 'r2', { K: 'X..x..x.X..x.xx.', CH: '........x.......' });
  D(31, 'r1', { K: 'X..X..X.X.x.x.x.', S: '...x..X.x.xxXxXX', H: '', C1: 'X..x..x.........', T1: '........xx......', T2: '..........xx....', T4: '............xxx.' });
  s.stab('hit', 20, 'X---......X-----', { count: 1, center: 52 }); s.stab('hit', 22, 'X---....X---X---', { count: 1, center: 52 }); s.stab('hit', 23, 'X--X--X-....X---', { count: 1, center: 52 }); s.stab('hit', 31, 'X--X--X-........', { count: 1, center: 59 });
  ['0103010401030105', '0103010501040103', '0213021402130215', '0312031403120315', '0103010401050104', '0105010401030102', '0213021402150214', '0123012401250124', '0213021502140213', '0314031503140312', '0213024502130254', '0123456345612345'].forEach((t, i) => s.arp('seq', 20 + i, t, { lo: 52, v: 0.75, gate: 0.6 }));
  M('lead', 24, ["E5:3> D5:3 B4:2 R:2 B4:2 D5:2 E5:2", "F5:4> E5:4~ R:2 E5:2 G5:2 Bb5:2", 'A5:3> G5:3 D5:2 G5:4 B5:4', 'A#5:6~ F#5:2 C#5:4 E5:4',
    'E5:2 A5:2 C6:4> B5:2 A5:2 G5:2 E5:2', 'F5:2 Bb5:2 D6:4> C6:2 Bb5:2 A5:2 F5:2', 'G5:4 E5:2 G5:2 C6:4 E6:4/', 'D#6:3> C6:3 B5:2 A5:2 F#5:2 D#5:2 B4:2']);
  ['....X---....X-X-', '....X---X---....', '....X---....X-X-', 'X-----X-X-------', 'X---....X---..X-', 'X---....X---..X-', 'X-----X-X-----X-', 'X--X--X-X-------'].forEach((t, i) => s.stab('brass', 24 + i, t, { center: 62, v: 0.72 }));
  for (const b of [28, 29, 30, 31]) s.stab('strings', b, 'X---------------', { center: 67, gate: 1, v: 0.75 });

  // --- D (32-43): techno breakdown, filter opens, builds back up ---
  ['X...............', '', '', '', 'X...............', '', '', ''].forEach((c, i) => D(32 + i, i % 2 ? 'house2' : 'house', { C1: c, ...(i < 2 ? { P: '' } : {}), ...(i === 3 ? { K: 'X...X...X...X.xx', S: '.............xoX' } : {}), ...(i === 5 ? { K: 'X...X..xX...X...' } : {}), ...(i === 6 ? { H: 'xxoxx.oxxxoxx.ox' } : {}), ...(i === 7 ? { S: '............x.xx', T3: '........x.x.....' } : {}) }));
  D(40, 'drive', { R: '', S: 'x...X...x...X...', C2: 'X...............' }); D(41, 'drive2', { R: '', S: 'x.x.X.x.x.x.X.x.' });
  D(42, 'drive', { R: '', S: 'xoxoXoxoxoxoXoxo', O: '' }); D(43, 'drive', { K: 'X...X...x.x.....', R: '', O: '', S: 'xxxxXxxxXXXXX...', T4: '............x.XX' });
  B(32, ['..0o..0o..0o..5o', '..0o..0o..0o.07o', '..0o..0o..0o..3o', '..0o..0o..5o.00b', '..0o..0o..0o..7o', '..0o.00o..0o..5a', '..0o..0o..0o..3o', '..0o.00o..7o.05b', '0.0o0.0o0.0o0.7o', '0.0o0.0o0.0o0.3o', '0.0o0.0o0.0o0o0a', '0.0.0.0.0000....']);
  ['0123452301234523', '0132453201324532', '0123412301234153', '0213243502153425', '0123452354321034', '0213453201453210', '0123452301235423', '0321453203214532', '0123456701234567', '0213465702134657', '0213243546576879', '0123456789ab....'].forEach((t, i) => s.arp('arp', 32 + i, t, { lo: 59, v: 0.8, gate: 0.7 }));
  for (let b = 32; b < 44; b++) s.stab('pad', b, b === 43 ? 'X-------X---....' : 'X---------------', { center: 64, count: 4, gate: 1.02, v: 0.8 });
  M('bell', 32, ['G5:12~ E5:4', 'B5:10~ G5:2 A5:4', 'A5:12~ F#5:4', 'D6:8~ C6:4 A5:4', 'B5:12~ G5:4', 'E5:4 F#5:4 G5:4 A5:4', 'F#5:10~ A5:2 D5:4', 'B4:4 D5:4 F#5:4 B5:4']);
  M('lead', 40, ['C6:8~ B5:4 A5:4', 'E6:8~ D6:4 C6:4', 'G5:4 C6:4 E6:4 G6:4/', 'F#6:8~ D#6:4> R:4']);
  G(40, ['M.M.M.M.M.M.M.M.', 'M.M.M.M.MMM.M.M.', 'M.MMM.MMM.MMM.MM', 'MMMMMMMMC---....']);
  s.stab('brass', 42, '........X---X---', { center: 67 }); s.stab('brass', 43, 'X-------X---....', { center: 69 });

  // --- E (44-59): chorus. Long heroic line, harmony, full kit ---
  const E1 = ['E5:3> G5:3 C6:2 B5:4 G5:4', 'A5:6~ B5:2 C6:3 D6:3 A5:2', 'B5:4> F#5:4 B5:3 D#6:3 F#6:2', 'E6:12~ R:2 D6:2',
    'E6:3> D6:3 C6:2 G5:4 C6:4', 'D6:3> E6:3 F#6:2 A5:4 D6:4', 'G6:6/~ F#6:2 D6:4 B5:4', 'A5:4 B5:4 D#6:4 F#6:4',
    'G6:4/ E6:2 C6:2 G5:2 C6:2 E6:2 G6:2', 'F#6:6~ E6:2 D6:3 A5:3 D6:2', 'E6:3> F#6:3 G6:2 B5:4 E6:4', 'D6:6~ A5:2 F#5:2 A5:2 D6:2 F#6:2',
    'E6:6~ C6:2 A5:3 C6:3 E6:2', 'D6:6~ B5:2 G5:3 B5:3 D6:2', 'E6:4> G6:4 F#6:4 A6:4/', 'G6:3> F#6:3 E6:10~'];
  M('lead', 44, E1); [0, 1, 4, 5, 6, 8, 9, 10, 11, 12, 13, 14, 15].forEach(i => s.mel('lead2', 44 + i, E1[i], { harm: -2, v: 0.72 }));
  s.mel('lead2', 46, 'R:8 F#5:3 B5:3 D#6:2', { v: 0.7 }); s.mel('lead2', 47, 'B5:12~ R:4', { v: 0.7 }); s.mel('lead2', 51, 'F#5:4 A5:4 B5:4 D#6:4', { v: 0.7 });
  G(44, ['C---C---C-C-C---', 'C---C---C--C--C-', 'C---C---C-C-C-MM', 'C---C---C-MMC-MM', 'C---C---C-C-C---', 'C--C--C-C--C--C-', 'C---C---C---C-MM', 'C--C--C-C-C-MMMM',
    'C---C--MC---C-MM', 'C---C--MC--C--C-', 'C-MMC-MMC-MMC-MM', 'C-MMC-MMC--C--C-', 'C---C---C-MMC-MM', 'C---C---C-C-C-C-', 'C---C-MMC---C-MM', 'C--C--C-MMMMMMMM']);
  B(44, ['0.0o0.0o0.0o0.5o', '0.0o0.0o0.3o5.ob', '0.0o0.0o0.3o0.5a', '0.0o0.0o0.7o5.3b', '0.0000o00.0000oa', '0.0000o00.3.5.ob', '0.0000o00.5.3.0b', '0--0--0-0.5.7.oa',
    '0o0o0o0o0o0o5o3o', '0o0o0o0o0o0o3o0b', '0o0o0o0o0o7o5o3a', '0o0o0o0o0o0o3o5b', '0.0o00.o0.0o3.5b', '0.0o00.o0.0o3.5a', '0.0o0.oa0.0o0.ob', '0--0--0-00000o5b']);
  D(44, 'drive', { C1: 'X...............', C2: 'X...............' }); D(45, 'drive2'); D(46, 'drive', { K: 'X...X..xX...X.x.' }); D(47, 'drive', { S: '....X.......X.xx', T3: '..............x.' });
  D(48, 'drive', { C2: 'X...............', K: 'X..xX...X..xX...' }); D(49, 'drive2', { S: '....X.......X...', C1: '............x...' }); D(50, 'drive', { C1: 'X...............', B: '..x...x...x...x.' });
  D(51, 'drive', { K: 'X..X..X.x.x.x.x.', S: '...x..X.x.xxXxxX', O: '', C1: 'X..x..x.........', T1: '........x.......', T2: '..........xx....', T3: '............xx..' });
  D(52, 'db', { C1: 'X...............', C2: '........x.......' }); D(53, 'db', { S: '....X..o....X..o' }); D(54, 'db', { K: 'X.xxX.xxX.xxXxxx', C1: 'X...............' }); D(55, 'db', { S: '....X.......X.Xx', K: 'XxxxXxxxX.x.X.x.', T2: '.............x..' });
  D(56, 'drive2', { C2: 'X...............', H: 'X.xxX.xxX.xxX.xx' }); D(57, 'drive', { S: '....X..o..o.X...', H: 'X.xxX.xxX.xxX.xx' }); D(58, 'db', { C1: 'X.......X.......', S: '....X.......X..x' });
  D(59, 'drive', { K: 'X..X..X.xxxxxxxx', S: 'X..X..X.....X.XX', O: '', R: '', C1: 'X..x..x.........', C2: 'X...............', T3: '........x.x.....', T4: '..........x.x.x.' });
  ['X---....X--X--X-', 'X-----X-X---....', 'X---....X--X--X-', 'X-------....X-X-', 'X-----X-X-----X-', 'X--X--X-X---....', 'X-------X---X---', 'X--X--X-X-X-....',
    'X---..X-X---X---', 'X-----X-X--X--X-', 'X---X---..X-X---', 'X-----X-X--X--X-', 'X-------X--X--X-', 'X-------X-X-X-X-', 'X---X---X---X---', 'X--X--X---------'].forEach((t, i) => s.stab('brass', 44 + i, t, { center: 67, v: 0.72 }));
  for (let b = 44; b < 60; b++) s.stab('strings', b, b === 58 ? 'X-------X-------' : 'X---------------', { center: b < 52 ? 71 : 74, gate: 1.01, v: 0.8 });
  ['0213243502132435', '0123432101234543', '0213243554321234', '0123456543210123', '0314253403142536', '0213465702134657', '0123456543212345', '0213243546576879',
    '0321432105432154', '0213243513243546', '0123210123432123', '0213243554321012', '0314253414253645', '0123452301234567', '0123456701234567', '0213243546576543'].forEach((t, i) => s.arp('arp', 44 + i, t, { lo: 64, v: 0.6 }));

  // --- F (60-63): run, dominant pedal, unison break back to the theme ---
  M('lead', 60, ['E6:1 D6:1 C6:1 B5:1 C6:1 B5:1 A5:1 G5:1 A5:1 G5:1 F#5:1 E5:1 F#5:1 G5:1 A5:1 B5:1', 'F#6:1 E6:1 D6:1 C6:1 D6:1 C6:1 A5:1 F#5:1 G5:1 A5:1 B5:1 C6:1 D6:1 E6:1 F#6:1 A6:1',
    'B6:4/~ F#6:2 D#6:2 B5:2 C6:2 D#6:2 F#6:2', 'B5:6~ A5:2 F#5:2 D#5:2 F#4:2 A4:2']);
  G(60, ['C--C--C-C--C--C-', 'C--C--C-C--C--MM', 'C-MMC-MMC-MMC-MM']); unison(63, 'B2+F#3:3> B2+F#3:3> B2+F#3:2> A2:1 B2:1 C3:1 B2:1 D#3:1 C3:1 B2:1 A2:1');
  B(60, ['0--0--0-0--0--0a', '0--0--0-0--0--ob', '0.0o0.0o0.0o0o0o']);
  D(60, 'drive', { K: 'X..X..X.X..X..X.', C1: 'X...............', R: 'X.xxX.xxX.xxX.xx' }); D(61, 'drive', { K: 'X..X..X.X..X..xx', R: 'X.xxX.xxX.xxX.xx', S: '....X.......X..x', C2: 'X...............' });
  D(62, 'db', { S: 'x.x.X.x.x.x.X.xx', C1: 'X...............', R: '' }); D(63, 'r1', { K: 'X..X..X.x.x.x.x.', S: 'X..X..X.xxxxXXXX', H: '', C2: 'X..x..x.........', T1: '........xx......', T3: '..........xx....', T4: '............xxxx' });
  s.stab('brass', 60, 'X--X--X-X--X--X-', { center: 67 }); s.stab('brass', 61, 'X--X--X-X--X--X-', { center: 69 }); s.stab('brass', 62, 'X---X---X---X---', { center: 71 }); s.stab('brass', 63, 'X--X--X-........', { center: 66 });
  for (const b of [60, 61, 62, 63]) s.stab('strings', b, 'X---------------', { center: 72, gate: 1, v: 0.8 });
  s.stab('hit', 63, 'X--X--X-........', { count: 1, center: 59 }); s.stab('hit', 44, 'X---............', { count: 1, center: 60 }); s.stab('hit', 52, 'X---............', { count: 1, center: 60 });
  s.arp('arp', 62, '0123456701234567', { lo: 59, v: 0.7 });

  s.fx = [{ type: 'rise', bar: 1, len: 1, lv: 0.5 }, { type: 'impact', bar: 4 }, { type: 'rise', bar: 11, len: 1, lv: 0.35 }, { type: 'rise', bar: 19, len: 1, lv: 0.4 }, { type: 'impact', bar: 20 }, { type: 'rev', bar: 32 }, { type: 'impact', bar: 32 },
    { type: 'rise', bar: 40, len: 3.75, lv: 0.9 }, { type: 'impact', bar: 44 }, { type: 'rev', bar: 52 }, { type: 'impact', bar: 52 }, { type: 'rise', bar: 62, len: 1.5, lv: 0.4 }];
  s.techno = b => (b % 64) >= 32 && (b % 64) < 43;
  s.sections = [['intro', 0], ['theme', 4], ['theme-high', 12], ['mid-boss', 20], ['techno', 32], ['chorus', 44], ['turnaround', 60]];
  s.cutAt = t => { const b = t / s.step / 16; return b < 32 || b >= 44 ? 1 : 0.3 + 0.95 * ((b - 32) / 12) ** 1.4; }; // breakdown filter sweep
  return s;
}
