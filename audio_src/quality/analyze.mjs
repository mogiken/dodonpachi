// node audio_src/quality/analyze.mjs <stage|boss>  (run build_bgm.mjs <id> --stems first)
// Stand-in for listening: section loudness, band balance, lead-to-backing ratio, stereo correlation, seam residual.
import path from 'node:path';
import { SR, readWav, filt, lufs, blocks, toDb, truePeak } from './lib/dsp.mjs';
import { CACHE } from './lib/soundfont.mjs';
import fs from 'node:fs';
import stage from './songs/stage.mjs';
import boss from './songs/boss.mjs';

const song = { stage, boss }[process.argv[2]](), file = k => path.join(CACHE, `${song.name}${k ? '.' + k : ''}.wav`), bar = song.step * 16;
const mix = readWav(file('')), names = fs.readdirSync(CACHE).filter(f => f.startsWith(song.name + '.') && f.split('.').length === 3).map(f => f.split('.')[1]), stems = Object.fromEntries(names.map(k => [k, readWav(file(k))]));
const cut = (s, a, b) => ({ L: s.L.slice(Math.round(a * SR), Math.round(b * SR)), R: s.R.slice(Math.round(a * SR), Math.round(b * SR)) });
const rms = s => { let e = 0; for (const c of [s.L, s.R]) for (const v of c) e += v * v; return toDb(Math.sqrt(e / 2 / s.L.length)); };
const band = (s, lo, hi) => { const c = { L: s.L.slice(), R: s.R.slice() }; for (const x of [c.L, c.R]) { filt(x, 'hp', lo, 0.54); filt(x, 'hp', lo, 1.31); filt(x, 'lp', hi, 0.54); filt(x, 'lp', hi, 1.31); } return c; };
const BANDS = [[30, 60], [60, 120], [120, 250], [250, 500], [500, 1000], [1000, 2000], [2000, 4000], [4000, 8000], [8000, 16000]];

console.log('integrated', lufs(mix).toFixed(2), 'LUFS  TP', toDb(truePeak(mix)).toFixed(2));
const all = song.sections.map(([n, b], i) => [n, b, song.sections[i + 1]?.[1] ?? song.bars]);
console.log('\nsection      LUFS  crest  corr  ' + BANDS.map(b => String(b[0]).padStart(6)).join(''));
const row = (name, s) => { let p = 0, lr = 0, l2 = 0, r2 = 0; for (let i = 0; i < s.L.length; i++) { p = Math.max(p, Math.abs(s.L[i]), Math.abs(s.R[i])); lr += s.L[i] * s.R[i]; l2 += s.L[i] ** 2; r2 += s.R[i] ** 2; } const r = rms(s); console.log(name.padEnd(11), lufs(s).toFixed(1).padStart(6), (toDb(p) - r).toFixed(1).padStart(6), (lr / Math.sqrt(l2 * r2)).toFixed(2).padStart(5), ' ' + BANDS.map(b => (rms(band(s, ...b)) - r).toFixed(1).padStart(6)).join('')); };
for (const [n, a, b] of all) row(n, cut(mix, a * bar, b * bar));
row('ALL', mix); console.log('\nstem'); for (const k of names) row(k, stems[k]);

console.log('\nlead minus everything else, dB, while the lead sounds (1-4 kHz):');
for (const [n, a, b] of all) {
  const L = ['lead', 'bell'].filter(k => stems[k]); let out = '';
  for (let x = a; x < b; x += 2) { const ls = L.map(k => rms(band(cut(stems[k], x * bar, (x + 2) * bar), 1000, 4000))), others = names.filter(k => !L.includes(k) && k !== 'lead2').reduce((s, k) => s + 10 ** (rms(band(cut(stems[k], x * bar, (x + 2) * bar), 1000, 4000)) / 10), 0); out += (Math.max(...ls) - 10 * Math.log10(others)).toFixed(1).padStart(6); }
  console.log(' ', n.padEnd(11), out);
}
const A = Math.round(song.loopStart * SR), B = Math.round(song.loopEnd * SR), w = Math.round(0.2 * SR); let d = 0, e = 0;
for (let i = -w; i < w; i++) for (const c of [mix.L, mix.R]) { d += (c[A + i] - c[B + i]) ** 2; e += c[A + i] ** 2; }
console.log('\nseam residual', (10 * Math.log10(d / e)).toFixed(1), 'dB relative to signal, step at jump', Math.abs(mix.L[B - 1] - mix.L[A - 1]).toExponential(2));
