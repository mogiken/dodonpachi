// Boss BGM, original composition. D minor, 180 BPM (one bar = 4/3 s). Drop-D riffing, choir and organ,
// half-time breakdown, minor-key chorus, neo-classical solo and a chromatic climb back into the riff.
import { Song } from '../lib/score.mjs';

const P = {
  rock: { K: 'X.x...x.X.x...x.', S: '....X.......X..o', H: 'X.x.X.x.X.x.X.x.' },
  rock2: { K: 'X..xx.x.X..x..x.', S: '....X..o....X...', H: 'X.x.X.x.X.x.X...', O: '..............x.' },
  blast: { K: 'XxxxXxxxXxxxXxxx', S: '....X.......X...', C2: '', R: 'X.x.X.x.X.x.X.x.' },
  blast2: { K: 'XxxxX.xxXxxxX.xx', S: '....X..o....X..o', R: 'X.xxX.xxX.xxX.xx' },
  punk: { K: 'X.X...X.X.X...X.', S: '..X.X...X.X.X...', H: 'X.x.X.x.X.x.X.x.' },
  dbeat: { K: 'X.....x.X.x...x.', S: '....X.......X.o.', H: 'X.x.X.x.X.x.X.x.', B: 'X...x...X...x...' },
  toms: { K: 'X...X...X...X...', T4: 'X.xx..X.X.xx....', T3: '....x.......x.x.', S: '....o...X......o' },
  half: { K: 'X..x......x.x...', S: '........X.......', CH: 'X...x...X...x...' },
  half2: { K: 'X.xx..x...xx....', S: '........X.....oo', CH: 'X...x...X...x...' },
  drive: { K: 'X...X...X...X.x.', S: '....X.......X...', O: '..x...x...x...x.', H: 'x.o.x.o.x.o.x.o.' },
  tech: { K: 'X...X...X...X...', P: '....X.......X...', O: '..X...X...X...X.', H: 'xoxo.oxoxoxo.oxo' },
};

export default function boss() {
  const s = new Song({
    name: 'bgm_boss', bpm: 180, intro: 4, loop: 72, seamBars: 2, key: ['D', 'E', 'F', 'G', 'A', 'Bb', 'C'],
    chords: `
      Dm | Dm | Eb Dm | A7
      Dm | Dm | Dm | Dm | Bb | C | Gm | A7
      Dm | C | Bb | A | Dm | F | Gm Eb | A7
      Bb | C | Am | Dm | Bb | C | D | D7 | Gm | Eb | C#dim7 | A7
      Dm | Eb | Dm | Dm | Dm | Dm | F | E | Bb | Bb | Gm | A
      Dm | Bb | F | C | Gm | Dm/F | Eb | A | Dm | Bb | F | C/E | Gm | Bb C | A7/C# | Dm
      Gm | C | F | Bb | Em7b5 | A7 | Dm | D7 | Gm | A | Bb | Bdim7 | C | C#dim7 | Dm | A7b9`,
  });
  const D = (bar, name, extra = {}) => s.drum(bar, { ...P[name], ...extra });
  const unison = (bar, t) => { s.mel('gtr', bar, t, { v: 0.94, gate: 0.9 }); s.mel('bass', bar, t.replace(/\+[A-G][#b]?\d/g, '').replace(/m/g, ''), { v: 0.92, gate: 0.85 }); };
  const G = (bar, rows) => rows.forEach((r, i) => s.guitar(bar + i, r, { lo: 38 }));
  const B = (bar, rows) => rows.forEach((r, i) => s.bassline(bar + i, r, { lo: 31 }));
  const M = (track, bar, rows, o) => rows.forEach((r, i) => s.mel(track, bar + i, r, o));
  const S = (track, bar, rows, o) => rows.forEach((r, i) => r && s.stab(track, bar + i, r, o));
  const A = (track, bar, rows, o) => rows.forEach((r, i) => r && s.arp(track, bar + i, r, o));

  // --- Intro (0-3) ---
  unison(0, 'D2+A2:4> D2:1m D2:1m D2:1m D2:1m Ab2+Eb3:3> G2+D3:3> F2+C3:2');
  unison(1, 'D2+A2:4> D2:1m D2:1m D2:1m D2:1m Ab2+Eb3:2> G2+D3:2 F2+C3:2 Eb2+Bb2:2');
  unison(2, 'Eb2+Bb2:3> Eb2:1m Eb2:1m Eb2:1m Eb2:2m D2+A2:3> D2:1m F2:1 G2:1 Ab2:2>');
  unison(3, 'A2+E3:2> A2:1m A2:1m A2+E3:2> A2:1m A2:1m C#3:1 D3:1 E3:1 G3:1 Bb3:1 A3:1 G3:1 E3:1');
  S('hit', 0, ['X---....X--X--..', 'X---....X-X-X-X-', 'X-------X-------', 'X---X---........'], { count: 1, center: 50 });
  S('choir', 0, ['X---------------', 'X---------------', 'X-------X-------', 'X---------------'], { center: 62, gate: 1 });
  S('brass', 2, ['X--.X---X--....X', 'X---X---........'], { center: 62 });
  D(0, 'toms', { C1: 'X...............', S: '........X..X..X.' }); D(1, 'toms', { C2: 'X...............', S: '........X.X.X.X.' });
  D(2, 'blast', { C1: 'X.......X.......', R: '' }); D(3, 'rock', { K: 'X.xxX.xxx.x.x.x.', S: '....X...xxxxXXXX', H: '', C1: 'X...X...........', T1: '........xx......', T2: '..........xx....', T4: '............xxxx' });

  // --- A (4-11): main riff, then the riff answers a rising lead ---
  unison(4, 'D2+A2:2> D2:1m D2:1m F2:2> D2:1m D2:1m G2:2> D2:1m Ab2:1 G2:1 F2:1 D2:2m');
  unison(5, 'D2+A2:2> D2:1m D2:1m F2:2> D2:1m D2:1m Ab2:2> G2:1 F2:1 Eb2:2 C3:2');
  unison(6, 'D2+A2:2> D2:1m D2:1m A2:2> D2:1m D2:1m Ab2:2> D2:1m G2:1 D2:1m F2:1 D2:2m');
  unison(7, 'D2+A2:2> D2:1m D2:1m F2:1 G2:1 Ab2:1 G2:1 F2+C3:2> Eb2+Bb2:2> C3+G3:2> C#3:2');
  G(8, ['C--MM.MMC--MC-MM', 'C--MM.MMC-C-C-MM', 'C--C--C-MMMMC-MM', 'C--C--C-C-C-MMMM']);
  B(8, ['0.0o0.000.0o0.5o', '0.0o0.000.0o3.5b', '0.000.0o0.00o.7b', '0--0--0-0o0o5.7a']);
  D(4, 'rock', { C1: 'X...............' }); D(5, 'rock2'); D(6, 'rock', { K: 'X.xx..x.X.xx..x.' }); D(7, 'rock2', { S: '....X.....X.X.xx', C2: '........X.X.X...' });
  D(8, 'blast', { C1: 'X...............' }); D(9, 'rock2', { K: 'X..xx.x.X.xx..xx' }); D(10, 'blast', { S: '....X..o..o.X..o' });
  D(11, 'rock', { K: 'X..X..X.X.X.xxxx', S: '...x..X.....X.XX', H: '', C2: 'X..x..x.x.x.....', T1: '............x...', T3: '.............xx.' });
  S('hit', 4, ['X---............', '', 'X---............', '........X-X-X-..'], { count: 1, center: 50 });
  M('lead', 8, ['D5:2 F5:2 Bb5:4> A5:2 Bb5:2 D6:4', 'C6:6~ G5:2 E5:3 G5:3 C6:2', 'Bb5:3> A5:3 G5:2 D5:4 G5:2 Bb5:2', 'A5:6~ E5:2 C#5:2 E5:2 G5:2 A5:2']);
  A('seq', 4, ['', '', '0103010201030104', '0103010401030105', '0213021402130215', '0213021502130214', '0213021402150213', '0123012401250126'], { lo: 50, v: 0.7, gate: 0.6 });
  for (const b of [8, 9, 10, 11]) s.stab('choir', b, 'X---------------', { center: 66, gate: 1, v: 0.6 });

  // --- A' (12-19): theme ---
  const T1 = ['D5:2 F5:2 A5:4> G5:2 F5:2 E5:2 F5:2', 'G5:6~ E5:2 C5:3 E5:3 G5:2', 'F5:2 Bb5:2 D6:4> C6:2 Bb5:2 A5:2 Bb5:2', 'A5:6~ G5:1 F5:1 E5:4 C#5:4',
    'D5:2 A5:2 D6:4> E6:2 F6:2 E6:2 D6:2', 'C6:6~ A5:2 F5:3 A5:3 C6:2', 'Bb5:4 D6:4 G5:2 Bb5:2 Eb6:4', 'E6:3> C#6:3 A5:2 G5:2 E5:2 C#5:2 A4:2'];
  M('lead', 12, T1); [4, 5, 6].forEach(i => s.mel('lead2', 12 + i, T1[i], { harm: -2, v: 0.75 }));
  G(12, ['C-MMM.MMC-MMM.MM', 'C--MM.MMC--MC-C-', 'C-MMC-MMC-MMC-MM', 'C--C--C-MM.MC-MM', 'C-MMM.MMC-MMMMMM', 'C--C--MMC--C--MM', 'C--C--C-C---C-MM', 'C--C--C-MMMMMMMM']);
  B(12, ['0.0o0.0o0.0o3.5o', '0.0o0.0o0.0o5.3b', '0.0o0.0o0.5o0.oa', '0.0o0.0o0.5.3.0b', '00.o00.o00.o03.5', '00.o00.o00.o05.b', '00.o00.0o.0.0.0a', '0--0--0-0o0o5o7o']);
  D(12, 'dbeat', { C1: 'X...............' }); D(13, 'rock2'); D(14, 'dbeat', { K: 'X..x..x.X.xx..x.' }); D(15, 'rock', { S: '....X..o..o.X.xx' });
  D(16, 'blast2', { C2: 'X...............' }); D(17, 'dbeat', { C1: '............x...' }); D(18, 'blast', { S: '....X.......X.ox' }); D(19, 'rock', { K: 'X..X..X.xxxxxxxx', S: 'X..X..X.x...x.XX', H: '', C1: 'X..x..x.........', T1: '.........xx.....', T2: '...........x....', T4: '.............x..' });
  S('brass', 12, ['....X-....X-X---', '....X---X--X--X-', '....X-....X-X---', 'X-----X-X---....', '....X-X-....X-X-', '....X---X--X--X-', 'X---X---X---X---', 'X--X--X-........'], { center: 65, v: 0.72 });
  S('strings', 12, Array(8).fill('X---------------'), { center: 69, gate: 1, v: 0.65 });

  // --- B (20-31): choir line over running organ ---
  M('lead', 20, ['D6:12~ C6:4', 'E6:12~ D6:4', 'C6:8~ E6:4 A5:4', 'D6:12~ A5:4', 'F6:8~ D6:4 Bb5:4', 'G6:8/~ E6:4 C6:4', 'F#6:12~ A5:4', 'F#6:4> E6:4 D6:4 C6:4', 'Bb5:4 D6:4 G6:8~', 'G6:4 F6:4 Eb6:8~', 'E6:4 G6:4 Bb6:8/~', 'A6:6> G6:2 E6:4 C#6:4']);
  A('organ', 20, ['0121232343234321', '0212324354324210', '0121432143212101', '0213243521324354', '0123212343234543', '0213213243243545', '0123432101234321', '0123123423453456', '0121232343454321', '0234232123432101', '0123234534563456', '0123456543214567'], { lo: 62, v: 0.8, gate: 0.85 });
  S('choir', 20, Array(12).fill('X---------------'), { center: 65, count: 3, gate: 1.01, v: 0.9 });
  S('strings', 20, ['X-------X-------', '', 'X-------X-------', '', 'X---X---X---X---', 'X-------X-------', 'X---------------', 'X---X---X---X---', 'X-------X-------', 'X-------X-------', 'X---X---X---X---', 'X-X-X-X-X-X-X-X-'], { center: 72, gate: 0.95, v: 0.7 });
  G(20, ['C-------C---C---', 'C-------C--C--C-', 'C-------C---C-MM', 'C---C---C-MMC-MM', 'C---C---C---C-C-', 'C---C---C--C--C-', 'C-MMC-MMC-MMC-MM', 'C-MMC-MMC-MMCMMM', 'C--C--C-C---C-MM', 'C--C--C-C--C--C-', 'C-MMC-MMC-MMC-MM', 'C--C--C-C-C-C-C-']);
  B(20, ['0.0.0.0.0.0.0.5b', '0.0.0.0.0.0.3.5b', '0.0.0.0.0.0.3.oa', '0.0.0.0.0.5.7.ob', '0.0o0.0o0.0o0.5b', '0.0o0.0o0.0o3.5b', '0.0o0.0o0.5o0.3o', '0.0o0.0o7.5.3.0b', '00.o00.o00.o03.5', '00.o00.o00.o05.a', '00.o00.o03.o06.0', '0--0--0-0.5.7.oa']);
  D(20, 'drive', { C1: 'X...............', C2: 'X...............' }); D(21, 'drive', { K: 'X...X...X..xX...' }); D(22, 'drive', { S: '....X..o....X..o' }); D(23, 'drive', { S: '....X.......X.xx', T3: '..............x.' });
  D(24, 'drive', { C2: 'X...............', H: 'xoxoxoxoxoxoxoxo' }); D(25, 'drive', { K: 'X.x.X...X.x.X...' }); D(26, 'blast2', { C1: 'X...............' }); D(27, 'blast', { S: '....X.......XxXx' });
  D(28, 'dbeat', { C2: 'X...............', K: 'X.x.X.x.X.x.X.x.' }); D(29, 'blast2', { S: '....X.......X..o' }); D(30, 'blast', { C1: 'X.......X.......' });
  D(31, 'punk', { K: 'X..X..X.X.X.X.X.', S: 'x..x..x.X.X.XXXX', H: '', C1: 'X..x..x.........', T1: '.........x......', T2: '...........x....', T4: '.............x.x' });

  // --- C (32-43): half-time breakdown, siren lead ---
  unison(32, 'D2+A2:3> D2:1m D2:2m Ab2+Eb3:4> D2:1m D2:1m G2+D3:4>');
  unison(33, 'Eb2+Bb2:3> Eb2:1m Eb2:2m A2+E3:4> Eb2:1m Eb2:1m Bb2+F3:4>');
  unison(34, 'D2+A2:3> D2:1m D2:2m Ab2+Eb3:4> F2+C3:2 G2+D3:2 D2:1m D2:1m');
  unison(35, 'D2:1m D2:1m D2+A2:2> D2:1m D2:1m D2+A2:2> Eb2+Bb2:2> D2:2m F2+C3:2> C#3+G3:2>');
  G(36, ['C--MM-C---MMC---', 'C--MM-C-MMMMC-MM', 'C--MM-C---MMC-C-', 'C--MM-C-C---MMMM', 'C-----C-C---C-MM', 'C--C--C-MMMMC---', 'C--C--MMC--C--MM', 'C--C--C-C-MMMMMM']);
  B(36, ['0--00-0---000---', '0--00-0-00000-5a', '0--00-0---000-5-', '0--00-0-0---00oa', '0-----0-0---0-5o', '0--0--0-00000-5b', '0--0--000--0--3b', '0--0--0-0.5.7.oa']);
  D(32, 'half', { C1: 'X...............' }); D(33, 'half2', { T4: '............x.x.' }); D(34, 'half', { C2: 'X...............', K: 'X..x..x...x.x...' }); D(35, 'half', { K: 'x.X.x.X.X...X...', S: '..x...x.X...X.XX', CH: '........X...X...' });
  D(36, 'tech', { C1: 'X...............', S: '........X.......' }); D(37, 'tech', { K: 'X...X...X..xX...' }); D(38, 'tech', { S: '........X.....oo' }); D(39, 'tech', { S: '........x...x.xx', T3: '......x.........' });
  D(40, 'tech', { C2: 'X...............', S: '....X.......X...' }); D(41, 'tech', { S: '....X.......X..o', K: 'X..xX...X..xX...' }); D(42, 'drive', { S: 'x...X...x...X...' }); D(43, 'drive', { K: 'X...X...xxxxxxxx', S: 'x.x.X.x.xxxxXXXX', O: '', T4: '..............xx' });
  S('hit', 32, ['X-----X---......', 'X-----X---..X---', 'X-----X---......', '..X...X.X...X-X-'], { count: 1, center: 50 });
  S('choir', 32, ['X---------------', 'X---------------', 'X---------------', 'X-------X-------'], { center: 60, v: 0.8, gate: 1 });
  A('seq', 36, ['0010203010402030', '0010203010503020', '0010203040302010', '0120120130120134', '0213021402150216', '0213021502140216', '0213243502132436', '0123123423453456'], { lo: 50, v: 0.85, gate: 0.6 });
  M('lead', 36, ['A5:6~ Ab5:6~ G5:4', 'F5:8~ E5:4 F5:4', 'A5:6~ G5:6~ F5:4', 'G#5:8~ B5:4 E6:4/', 'D6:6~ C6:6~ Bb5:4', 'F5:4 Bb5:4 D6:4 F6:4', 'G6:6/~ F6:2 D6:4 Bb5:4', 'C#6:4 E6:4 A6:8/~']);
  S('strings', 40, Array(4).fill('X---------------'), { center: 70, gate: 1, v: 0.75 });

  // --- D (44-59): chorus ---
  const C1 = ['A5:3> D6:3 F6:2 E6:4 D6:4', 'D6:6~ Bb5:2 F5:3 Bb5:3 D6:2', 'C6:3> F6:3 A6:2 G6:4 F6:4', 'E6:6~ C6:2 G5:3 C6:3 E6:2',
    'D6:3> G6:3 Bb6:2 A6:4 G6:4', 'F6:6~ D6:2 A5:4 D6:4', 'G6:6/~ F6:2 Eb6:4 Bb5:4', 'C#6:4 E6:4 G6:4 A6:4/',
    'F6:6> E6:2 D6:3 A5:3 D6:2', 'F6:6~ G6:2 F6:3 D6:3 Bb5:2', 'A5:2 C6:2 F6:4> G6:3 A6:3 F6:2', 'G6:8/~ E6:4 C6:4',
    'Bb6:4> A6:2 G6:2 D6:3 G6:3 Bb6:2', 'A6:4 F6:4 G6:4 E6:4', 'C#6:2 E6:2 G6:4 Bb6:4/ A6:4', 'D6:12~ R:4'];
  M('lead', 44, C1); C1.forEach((t, i) => s.mel('lead2', 44 + i, t, { harm: i === 15 ? -5 : -2, v: 0.72 }));
  G(44, ['C---C---C-C-C-MM', 'C---C---C--C--C-', 'C---C---C-MMC-MM', 'C---C---C--C--MM', 'C-MMC-MMC-MMC-MM', 'C---C---C-C-C-C-', 'C--C--C-C--C--C-', 'C-C-C-C-C-C-MMMM',
    'C-MMC-MMC-MMC-C-', 'C-MMC-MMC--C--C-', 'C---C-MMC---C-MM', 'C---C-MMC-C-C-C-', 'C-MMC-MMC-MMMMMM', 'C---C---C---C-MM', 'C--C--C-C-MMC-MM', 'C--C--C-MMMMMMMM']);
  B(44, ['0.0o0.0o0.0o0.5o', '0.0o0.0o0.0o5.ob', '0.0o0.0o0.0o3.5a', '0.0o0.0o0.5o3.0b', '00.o00.o00.o03.5', '00.o00.o00.o05.o', '00.o00.o00.o05.a', '0.0.0.0.0.5.7.oa',
    '0o0o0o0o0o0o3o5o', '0o0o0o0o0o0o5o0b', '0o0o0o0o0o5o3o0a', '0o0o0o0o0o0o3o0b', '00.o00.o00.o05.3', '00.o00.o00.o00.a', '0.0o0.0o0.3o6.0a', '0--0--0-00o00o0b']);
  D(44, 'blast', { C1: 'X...............', C2: 'X...............' }); D(45, 'blast2'); D(46, 'dbeat', { C1: 'X...............' }); D(47, 'blast', { S: '....X.......X.xx' });
  D(48, 'blast2', { C2: 'X...............' }); D(49, 'rock2', { B: '..x...x...x...x.' }); D(50, 'blast', { C1: 'X...............', S: '....X..o....X..o' }); D(51, 'punk', { S: 'X...X...X...XXXX', C1: 'X...x...x...x...', H: '', T3: '......x...x.....' });
  D(52, 'punk', { C2: 'X...............' }); D(53, 'punk', { K: 'X.Xx..X.X.Xx..X.' }); D(54, 'blast', { C1: 'X...............', H: 'X...X...X...X...' }); D(55, 'punk', { S: '..X.X...X.X.X.Xx' });
  D(56, 'blast2', { C2: 'X...............', H: 'x.x.x.x.x.x.x.x.' }); D(57, 'blast', { C1: 'X.......X.......' }); D(58, 'dbeat', { K: 'X.xxX.xxX.xxX.xx' }); D(59, 'rock', { K: 'X..X..X.xxxxxxxx', S: 'X..X..X...x.X.XX', H: '', C1: 'X..x..x.........', T1: '........xx......', T3: '...........x.x..' });
  S('brass', 44, ['X---....X--X--X-', 'X-----X-X-------', 'X---....X--X--X-', 'X-----X-X---X---', 'X---X---X--X--X-', 'X-------X---X-X-', 'X--X--X-X--X--X-', 'X---X---X---X---',
    'X-X-....X-X-X---', 'X-----X-X--X--X-', 'X---..X-X---X---', 'X---X---X-------', 'X--X--X-X--X--X-', 'X---X---X---X---', 'X---X---X-X-X-X-', 'X--X--X---------'], { center: 66, v: 0.7 });
  S('strings', 44, Array.from({ length: 16 }, (_, i) => i === 13 ? 'X-------X-------' : 'X---------------'), { center: 73, gate: 1.01, v: 0.8 });
  S('choir', 52, Array.from({ length: 8 }, (_, i) => i === 5 ? 'X-------X-------' : 'X---------------'), { center: 64, gate: 1.01, v: 0.8 });
  A('organ', 52, ['0123210123432123', '0213243521324321', '0123432345432321', '0213213243243543', '0123234345432123', '0213243502132435', '0123456543234565', '0123212343210000'], { lo: 62, v: 0.55, gate: 0.8 });

  // --- E (60-75): circle-of-fifths solo, then chromatic climb ---
  M('lead', 60, ['G5:1 Bb5:1 D6:1 G6:1 F6:1 D6:1 Bb5:1 G5:1 A5:1 Bb5:1 C6:1 D6:1 Eb6:1 D6:1 C6:1 Bb5:1', 'C6:1 E6:1 G6:1 E6:1 C6:1 G5:1 E5:1 G5:1 C6:1 D6:1 E6:1 F6:1 G6:1 F6:1 E6:1 D6:1',
    'A5:1 C6:1 F6:1 A6:1 G6:1 F6:1 C6:1 A5:1 Bb5:1 C6:1 D6:1 E6:1 F6:1 E6:1 D6:1 C6:1', 'Bb5:1 D6:1 F6:1 D6:1 Bb5:1 F5:1 D5:1 F5:1 Bb5:2 C6:1 D6:1 F6:4~',
    'E6:3> G6:3 Bb6:2 A6:1 G6:1 E6:1 D6:1 Bb5:1 G5:1 E5:1 G5:1', 'A5:1 C#6:1 E6:1 G6:1 Bb6:1 G6:1 E6:1 C#6:1 A5:2 C#6:2 E6:4~', 'D6:3> A6:3 F6:2 D6:8~', 'F#6:3> A6:3 C6:2 A6:4/ F#6:4',
    'Bb5:8~ D6:8~', 'C#6:8~ E6:8~', 'D6:8~ F6:8~', 'D6:8~ G#6:8/~', 'E6:8~ G6:8~', 'E6:8~ Bb6:8/~', 'A6:8~ F6:4 D6:4', 'C#6:3> E6:3 G6:2 A6:8/~']);
  [68, 69, 70, 71, 72, 73].forEach((b, i) => s.mel('lead2', b, ['G5:8~ Bb5:8~', 'A5:8~ C#6:8~', 'Bb5:8~ D6:8~', 'B5:8~ D6:8~', 'C6:8~ E6:8~', 'C#6:8~ G6:8~'][i], { v: 0.75 }));
  G(60, ['C---MM.MC---MM.M', 'C---MM.MC---C-MM', 'C---MM.MC--C--MM', 'C---MM.MC-C-C-C-', 'C--C--MMC--C--MM', 'C--C--C-C-MMC-MM', 'C-MMC-MMC-MMC-MM', 'C-MMC-MMC-C-C-C-',
    'MMMMC---MMMMC---', 'MMMMC---MMMMC-C-', 'MMMMC---MMMMC--M', 'MMMMC---MMMMC-C-', 'C-MMC-MMC-MMC-MM', 'C-MMC-MMC-C-C-C-', 'C--C--C-C--C--C-', 'C--C--C-....MMMM']);
  B(60, ['0.0o0.0o0.3o5.0b', '0.0o0.0o0.3o5.ob', '0.0o0.0o0.3o5.0b', '0.0o0.0o0.5o3.0b', '0.0o0.0o0.3o6.0b', '0.0o0.0o0.3o7.oa', '00.o00.o00.o03.5', '00.o00.o03.o07.5',
    '00000--000000--o', '00000--000000-o-', '00000--000000--o', '00000--00000o-o-', '0o0o0o0o0o0o0o0a', '0o0o0o0o0o0o3o6o', '0--0--0-0--0--0b', '0--0--0-....000a']);
  D(60, 'dbeat', { C1: 'X...............' }); D(61, 'rock2', { B: 'X...x...X...x...' }); D(62, 'dbeat', { K: 'X.xx..x.X.xx..x.' }); D(63, 'rock', { S: '....X..o..o.X.xx' });
  D(64, 'blast2', { C2: 'X...............' }); D(65, 'blast', { C1: '........X.......' }); D(66, 'blast2', { K: 'XxxxXxxxX.xxX.xx', C1: 'X...............' }); D(67, 'punk', { S: '..X.X...x.x.XxXX' });
  D(68, 'toms', { C2: 'X...............', K: 'X.x.X.x.X.x.X.x.' }); D(69, 'toms', { S: '....X.......X...' }); D(70, 'toms', { K: 'X.x.X.x.X.x.X.x.', S: '....X..o....X..o', C1: 'X...............' }); D(71, 'toms', { S: '....X...x...X.xx', T1: '..............x.' });
  D(72, 'blast', { C2: 'X...............' }); D(73, 'blast', { S: 'x...X...x...X.x.', C1: 'X...............' }); D(74, 'drive', { K: 'X..X..X.X..X..X.', S: '...x..X....x..Xx', O: '', C1: 'X..x..x.x..x..x.' }); D(75, 'punk', { K: 'X..X..X.....xxxx', S: 'X..X..X.xxxxXXXX', H: '', C2: 'X..x..x.........', T1: '........x.......', T2: '..........x.....', T4: '............x.x.' });
  S('choir', 60, [...Array(8).fill('X---------------'), ...Array(6).fill('X-------X-------'), 'X---------------', 'X---------------'], { center: 65, gate: 1.01, v: 0.85 });
  S('strings', 68, ['X-X-X-X-X-X-X-X-', 'X-X-X-X-X-X-X-X-', 'X-X-X-X-X-X-XXXX', 'X-X-XXXXX-X-XXXX', 'XXXXXXXXXXXXXXXX', 'XXXXXXXXXXXXXXXX', 'X-------X-------', 'X---------------'], { center: 72, gate: 0.85, v: 0.75 });
  S('brass', 60, ['X---....X---....', 'X---....X---X---', 'X---....X---....', 'X---....X-X-X-X-', 'X--X--..X--X--..', 'X--X--X-X-------', 'X---X---X---X---', 'X---X---X-X-X-X-', 'X-------X-------', 'X-------X-------', 'X-------X-------', 'X-------X-------', 'X---X---X---X---', 'X---X---X---X---', 'X--X--X-X--X--X-', 'X--X--X-........'], { center: 64, v: 0.75 });
  A('organ', 64, ['0123212343234345', '0123232123434565', '0123210123432101', '0123212343235432'], { lo: 62, v: 0.6, gate: 0.8 });
  S('hit', 74, ['X--X--X-X--X--X-', 'X--X--X-........'], { count: 1, center: 50 }); S('hit', 44, ['X---............'], { count: 1, center: 50 }); S('hit', 20, ['X---............'], { count: 1, center: 50 });

  s.fx = [{ type: 'impact', bar: 0 }, { type: 'rise', bar: 3, len: 1, lv: 0.5 }, { type: 'impact', bar: 4 }, { type: 'rise', bar: 11, len: 1, lv: 0.35 }, { type: 'impact', bar: 12 }, { type: 'rev', bar: 20 }, { type: 'impact', bar: 20 },
    { type: 'rise', bar: 30, len: 2, lv: 0.4 }, { type: 'impact', bar: 32 }, { type: 'impact', bar: 36 }, { type: 'rise', bar: 41, len: 2.75, lv: 0.8 }, { type: 'impact', bar: 44 }, { type: 'rev', bar: 52 }, { type: 'rise', bar: 70, len: 4, lv: 0.6 }, { type: 'impact', bar: 74 }];
  s.techno = b => b >= 36 && b < 42;
  s.sections = [['intro', 0], ['riff', 4], ['theme', 12], ['choir', 20], ['breakdown', 32], ['chorus', 44], ['solo', 60], ['climb', 68]];
  return s;
}
