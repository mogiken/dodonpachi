// node audio_src/quality/build_se.mjs
// Renders every sound effect the game calls into assets/audio/se/<name>.wav (48 kHz mono, 16 bit).
// All sounds are synthesised here from oscillators and seeded noise: no samples, fully reproducible.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SR, db, rng, svf, filt, eq, shape, softclip, reverb, stereo, writeWav, truePeak, toDb } from './lib/dsp.mjs';
import { saws, fm } from './lib/voices.mjs';

const OUT = fileURLToPath(new URL('../../assets/audio/se/', import.meta.url));
const TAU = 2 * Math.PI;
const buf = sec => new Float32Array(Math.round(sec * SR));

/** Sine/square/saw with an exponential pitch glide from f0 to f1 and a decaying envelope. */
function tone(o, { at = 0, f0, f1 = f0, ft = 0.05, dec = 0.1, g = 1, wave = 'sin', att = 0.001 }) {
  const a = Math.round(at * SR); let p = 0;
  for (let i = 0; i + a < o.length; i++) {
    const t = i / SR; p += (f1 + (f0 - f1) * Math.exp(-t / ft)) / SR;
    const x = wave === 'sin' ? Math.sin(TAU * p) : wave === 'sq' ? (p % 1 < 0.5 ? 0.7 : -0.7) : 2 * (p % 1) - 1;
    o[a + i] += x * g * Math.min(1, t / att) * Math.exp(-t / dec);
  }
  return o;
}
/** Noise through a state-variable low-pass whose cutoff falls from c0 to c1. */
function noise(o, { at = 0, seed, c0, c1 = c0, ct = 0.1, dec = 0.1, g = 1, res = 0.1, att = 0.0008, hp = 0 }) {
  const a = Math.round(at * SR), R = rng(seed), f = svf(), n = new Float32Array(Math.max(0, o.length - a));
  for (let i = 0; i < n.length; i++) { const t = i / SR; n[i] = f(R() * 2 - 1, c1 + (c0 - c1) * Math.exp(-t / Math.abs(ct)), res) * Math.min(1, t / att) * Math.exp(-t / dec); }
  if (hp) filt(n, 'hp', hp);
  for (let i = 0; i < n.length; i++) o[a + i] += n[i] * g;
  return o;
}
/** Random short grains: debris and sizzle. */
function crackle(o, { at = 0, seed, count, span, f = 3000, dec = 0.006, g = 0.5 }) {
  const R = rng(seed);
  for (let k = 0; k < count; k++) noise(o, { at: at + R() ** 1.6 * span, seed: seed + 31 * k + 1, c0: f * (0.5 + R()), dec, g: g * (1 - R() * 0.6), res: 0.5, hp: 500 });
  return o;
}
function room(o, wet, t60) {
  const s = { L: o, R: o.slice() }, w = reverb(s, { t60, damp: 4500, pre: 0.008, lowcut: 180, size: 0.7 });
  for (let i = 0; i < o.length; i++) o[i] += (w.L[i] + w.R[i]) * 0.5 * wet;
  return o;
}
const mono = s => { const o = new Float32Array(s.L.length); for (let i = 0; i < o.length; i++) o[i] = (s.L[i] + s.R[i]) / 2; return o; };
const mixIn = (o, x, g = 1) => { for (let i = 0; i < Math.min(o.length, x.length); i++) o[i] += x[i] * g; return o; };

function explosion(len, seed, { sub = 70, body = 0.18, tail = 0.4, bright = 7000, debris = 14 }) {
  const o = buf(len);
  noise(o, { seed, c0: bright, c1: 180, ct: tail * 0.35, dec: tail * 0.55, g: 1.5, res: 0.15 });
  noise(o, { seed: seed + 1, c0: 11000, dec: 0.012, g: 1.2, hp: 1500 });
  tone(o, { f0: sub * 3.2, f1: sub * 0.6, ft: 0.05, dec: body, g: 1.5 });
  noise(o, { at: 0.03, seed: seed + 2, c0: 420, c1: 90, ct: tail, dec: tail, g: 1.6, att: 0.02 });
  crackle(o, { at: 0.04, seed: seed + 3, count: debris, span: tail * 1.4, f: 2600, g: 0.55 });
  shape(o, softclip(2.4, 0.04));
  eq(o, [['hp', 32], ['pk', 90, 1, 3], ['pk', 350, 1, -3], ['pk', 2800, 0.8, 2]]);
  return room(o, 0.16, Math.min(1.6, tail * 2.2));
}

// name -> [peak dBFS, render]
const SOUNDS = {};
const add = (name, peak, render) => (SOUNDS[name] = [peak, render]);

[[2300, 260, 11], [2050, 240, 12], [2600, 300, 13]].forEach(([f0, f1, seed], i) => add(`shot${i + 1}`, -11, () => {
  const o = buf(0.085);
  tone(o, { f0, f1, ft: 0.016, dec: 0.022, g: 0.8, wave: 'sq' });
  tone(o, { f0: 210, f1: 80, ft: 0.012, dec: 0.018, g: 0.9 });
  noise(o, { seed, c0: 12000, c1: 3000, ct: 0.015, dec: 0.014, g: 0.7, hp: 1800 });
  shape(o, softclip(1.8));
  return eq(o, [['hp', 110], ['lp', 9000]]);
}));
[[1870, 21], [2230, 22], [1580, 23]].forEach(([f, seed], i) => add(`hit${i + 1}`, -8, () => {
  const o = buf(0.1);
  for (const [r, g] of [[1, 0.6], [1.47, 0.45], [2.31, 0.3]]) tone(o, { f0: f * r * 1.25, f1: f * r, ft: 0.006, dec: 0.018, g });
  tone(o, { f0: 320, f1: 110, ft: 0.014, dec: 0.025, g: 0.8 });
  noise(o, { seed, c0: 9000, dec: 0.008, g: 0.9, hp: 2000 });
  shape(o, softclip(2.2));
  return eq(o, [['hp', 140]]);
}));
[31, 32].forEach((seed, i) => add(`laserHit${i + 1}`, -9, () => {
  const o = buf(0.11);
  tone(o, { f0: 950 + i * 140, f1: 620, ft: 0.03, dec: 0.035, g: 0.5, wave: 'saw' });
  tone(o, { f0: 1437 + i * 90, f1: 1290, ft: 0.02, dec: 0.03, g: 0.35, wave: 'sq' });
  noise(o, { seed, c0: 7500, c1: 2500, ct: 0.03, dec: 0.035, g: 0.9, res: 0.6, hp: 1200 });
  shape(o, softclip(3));
  return eq(o, [['hp', 500], ['lp', 10000]]);
}));
[[85, 0.2, 41], [70, 0.24, 141], [100, 0.17, 241]].forEach(([sub, tail, seed], i) => add(`die${i + 1}`, -4, () => explosion(0.65, seed, { sub, body: 0.09, tail, debris: 8 })));
[[48, 51], [43, 151]].forEach(([sub, seed], i) => add(`dieHeavy${i + 1}`, -2, () => explosion(1.7, seed, { sub, body: 0.38, tail: 0.5, debris: 26, bright: 8000 })));
add('diePlayer', -2, () => {
  const o = explosion(1.8, 61, { sub: 55, body: 0.3, tail: 0.45, debris: 20 });
  for (const [m, g] of [[1, 0.35], [1.012, 0.35], [0.5, 0.25]]) tone(o, { at: 0.03, f0: 1320 * m, f1: 90 * m, ft: 0.28, dec: 0.4, g, wave: 'sq' });
  return eq(o, [['lp', 11000]]);
});
add('bomb', -1.8, () => {
  const o = buf(2.6), boom = explosion(2.5, 71, { sub: 40, body: 0.65, tail: 0.75, debris: 40, bright: 9000 });
  // short inhale before the blast
  for (let i = 0, R = rng(72), f = svf(); i < Math.round(0.07 * SR); i++) { const x = i / (0.07 * SR); o[i] = f(R() * 2 - 1, 600 + 8000 * x * x, 0.5) * x * x; }
  mixIn(o.subarray(Math.round(0.07 * SR)), boom);
  noise(o, { at: 0.08, seed: 73, c0: 600, c1: 7000, ct: -0.7, dec: 0.5, g: 0.35, res: 0.7, att: 0.15 });
  tone(o, { at: 0.07, f0: 130, f1: 31, ft: 0.25, dec: 0.7, g: 0.9 });
  shape(o, softclip(1.6));
  return o;
});
add('warn', -5, () => {
  const n = [], len = 1.35;
  for (let i = 0; i < 6; i++) n.push({ t: i * 0.2, d: 0.17, m: i % 2 ? 76 : 81, v: 1, k: 'w' + i }, { t: i * 0.2, d: 0.17, m: i % 2 ? 64 : 69, v: 0.8, k: 'x' + i });
  const o = mono(saws(n, Math.round(len * SR), { voices: 3, detune: 12, spread: 0.4, a: 0.004, d: 0.2, s: 0.95, r: 0.02, cut: 3800, env: 1200, res: 0.35, pulse: 0.5 }));
  shape(o, softclip(3.5));
  return room(eq(o, [['hp', 350], ['pk', 1500, 1, 4], ['lp', 7000]]), 0.12, 0.6);
});
add('fanfare', -3, () => {
  const chords = [[0, 0.14, [64, 67, 71]], [0.16, 0.14, [64, 67, 71]], [0.32, 0.3, [67, 72, 76]], [0.66, 0.24, [69, 74, 78]], [0.94, 1.3, [71, 76, 80, 83]]];
  const n = chords.flatMap(([t, d, ms], i) => ms.map(m => ({ t, d, m, v: 0.9, k: `f${i}-${m}` })));
  const low = chords.map(([t, d, ms], i) => ({ t, d, m: ms[0] - 24, v: 1, k: 'l' + i }));
  const N = Math.round(2.8 * SR), o = mono(saws(n, N, { voices: 5, detune: 12, a: 0.008, d: 0.3, s: 0.8, r: 0.25, cut: 1500, env: 4500, envD: 0.2, res: 0.1, vib: 0.15 }));
  mixIn(o, mono(saws(low, N, { voices: 2, detune: 6, spread: 0, a: 0.004, d: 0.2, s: 0.7, r: 0.15, cut: 500, env: 1500, sub: 0.6 })), 0.9);
  for (const [t] of chords) { tone(o, { at: t, f0: 190, f1: 55, ft: 0.02, dec: 0.08, g: 1.2 }); noise(o, { at: t, seed: 81, c0: 9000, dec: t > 0.9 ? 0.5 : 0.05, g: 0.35, hp: 3000 }); }
  shape(o, softclip(1.4));
  return room(eq(o, [['hp', 45], ['pk', 2500, 0.8, 2]]), 0.25, 1.4);
});
add('bee', -6, () => {
  const n = [72, 76, 79, 84, 88, 91].map((m, i) => ({ t: i * 0.055, d: 0.18, m, v: 0.9, k: 'b' + i }));
  const o = mono(fm(n, Math.round(1.1 * SR), { ratio: 2, index: 3, d: 0.18, r: 0.35, idxD: 0.08 }));
  return room(eq(o, [['hp', 300]]), 0.3, 0.9);
});
// pickup is tuned to C5; the game plays it back at higher rates to climb a scale
add('pickup', -8, () => {
  const o = mono(fm([{ t: 0, d: 0.05, m: 72, v: 1, k: 'p1' }, { t: 0.035, d: 0.08, m: 84, v: 0.8, k: 'p2' }], Math.round(0.28 * SR), { ratio: 4, index: 2, d: 0.09, r: 0.12, idxD: 0.03 }));
  noise(o, { seed: 91, c0: 10000, dec: 0.006, g: 0.3, hp: 4000 });
  return o;
});
add('graze', -10, () => {
  const o = buf(0.13);
  noise(o, { seed: 95, c0: 4000, c1: 12000, ct: -0.06, dec: 0.04, g: 0.8, res: 0.75, att: 0.01, hp: 3000 });
  tone(o, { f0: 2600, f1: 4200, ft: 0.05, dec: 0.03, g: 0.35 });
  return o;
});
add('focus', -8, () => {
  const o = buf(0.3);
  tone(o, { f0: 220, f1: 1320, ft: 0.09, dec: 0.12, g: 0.6, wave: 'sq', att: 0.01 });
  tone(o, { f0: 330, f1: 1980, ft: 0.09, dec: 0.12, g: 0.35, wave: 'saw', att: 0.01 });
  noise(o, { seed: 96, c0: 1500, c1: 9000, ct: -0.15, dec: 0.1, g: 0.5, res: 0.5, att: 0.03 });
  shape(o, softclip(2));
  return eq(o, [['hp', 200], ['lp', 8000]]);
});
add('focusOff', -11, () => {
  const o = buf(0.22);
  tone(o, { f0: 1100, f1: 180, ft: 0.07, dec: 0.07, g: 0.7, wave: 'sq' });
  noise(o, { seed: 97, c0: 6000, c1: 700, ct: 0.06, dec: 0.07, g: 0.5, res: 0.4 });
  return eq(o, [['hp', 150], ['lp', 7000]]);
});
// Seamless 1 s laser hum: every partial and modulator is a whole number of hertz, noise is crossfaded onto itself
add('focusLoop', -17, () => {
  const o = buf(1), R = rng(98), f = svf(), X = 4800, nz = new Float32Array(SR + X);
  for (let i = 0; i < nz.length; i++) nz[i] = f(R() * 2 - 1, 3200, 0.6);
  for (let i = 0; i < SR; i++) {
    const t = i / SR, trem = 0.75 + 0.25 * Math.sin(TAU * 22 * t), w = i < X ? i / X : 1;
    const n = i < X ? nz[i] * Math.sqrt(w) + nz[SR + i] * Math.sqrt(1 - w) : nz[i];
    o[i] = (Math.sin(TAU * 110 * t + 2 * Math.sin(TAU * 221 * t)) * 0.6 + Math.sin(TAU * 440 * t + 1.2 * Math.sin(TAU * 663 * t)) * 0.3 + Math.sin(TAU * 1320 * t) * 0.08) * trem + n * 0.35;
  }
  return o;
});

fs.mkdirSync(OUT, { recursive: true });
for (const [name, [peak, render]] of Object.entries(SOUNDS)) {
  const o = render();
  if (name !== 'focusLoop') { const f = Math.min(o.length, Math.round(0.012 * SR)); for (let i = 0; i < f; i++) o[o.length - 1 - i] *= i / f; }
  let p = 0, e = 0; for (const v of o) { p = Math.max(p, Math.abs(v)); e += v * v; }
  if (!(p > 0)) throw new Error(name + ' rendered silent or NaN');
  const g = db(peak) / p; for (let i = 0; i < o.length; i++) o[i] *= g;
  const s = { L: o, R: o };
  writeWav(path.join(OUT, name + '.wav'), s, { channels: 1 });
  console.log(name.padEnd(10), (o.length / SR).toFixed(2) + ' s', 'TP', toDb(truePeak(s)).toFixed(1), 'crest', (toDb(p * g) - toDb(Math.sqrt(e / o.length) * g)).toFixed(1));
}
