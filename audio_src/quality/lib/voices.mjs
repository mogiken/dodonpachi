// Synthesised instruments. Every note is {t, d, m, v, k}: seconds, seconds, MIDI, 0..1, seed key.
// The seed key makes a note sound the same each time it is rendered, which keeps the loop seam continuous.
import { SR, rng, hash, mtof, stereo, svf, shape, eq, filt, softclip, compress, clamp } from './dsp.mjs';

const S = s => Math.round(s * SR);
const blep = (p, dp) => { if (p < dp) { const x = p / dp; return x + x - x * x - 1; } if (p > 1 - dp) { const x = (p - 1) / dp; return x * x + x + x + 1; } return 0; };
/** Linear attack, exponential decay to sustain, exponential release. */
const adsr = (a, d, s, r, len) => t => {
  const lv = x => x < a ? x / a : s + (1 - s) * Math.exp(-(x - a) / d);
  return t < len ? lv(t) : lv(len) * Math.exp(-(t - len) / (r / 3));
};

/** Detuned saw stack through a resonant low-pass: leads, pads, stabs, plucks and basses. */
export function saws(notes, n, o) {
  const { voices = 5, detune = 14, spread = 0.9, a = 0.004, d = 0.3, s = 0.7, r = 0.12, cut = 3500, env = 3000, envD = 0.25, res = 0.15, track = 0.4, vib = 0, vibDelay = 0.18, sub = 0, pulse = 0, glide = 0, cutAt = null } = o;
  const out = stereo(n);
  let prev = null;
  for (const q of notes) {
    const R = rng(hash('saw' + q.k)), f0 = mtof(q.m), len = q.d, N = Math.min(S(len + r), n - S(q.t)), at = S(q.t), E = adsr(a, d, s, r, len);
    const ph = [], inc = [], pl = [];
    for (let v = 0; v < voices; v++) { const x = voices === 1 ? 0 : v / (voices - 1) * 2 - 1; ph.push(R()); inc.push(2 ** ((x * detune + (R() - 0.5) * 2) / 1200)); pl.push(clamp(x * spread * (v % 2 ? -1 : 1), -1, 1)); }
    const fl = svf(), fr = svf(), g = q.v / Math.sqrt(voices), sl = glide && prev && q.t - prev.t - prev.d < 0.1 ? prev.m - q.m : 0; let sp = 0;
    const cb = (cutAt ? cutAt(q.t) : 1) * (cut + track * (f0 - 220)), ce = env * q.v * q.v; prev = q;
    for (let i = 0; i < N; i++) {
      const t = i / SR, e = E(t); if (t > len && e < 1e-4) break;
      const vb = vib && t > vibDelay ? vib * Math.min(1, (t - vibDelay) / 0.15) * Math.sin(2 * Math.PI * 5.8 * (t - vibDelay)) : 0;
      const f = f0 * 2 ** ((vb + (sl ? sl * Math.exp(-t / glide) : 0)) / 12);
      let l = 0, rr = 0;
      for (let v = 0; v < voices; v++) {
        const dp = f * inc[v] / SR; ph[v] += dp; if (ph[v] >= 1) ph[v] -= 1;
        let x = 2 * ph[v] - 1 - blep(ph[v], dp);
        if (pulse) { let p2 = ph[v] + pulse; if (p2 >= 1) p2 -= 1; x -= 2 * p2 - 1 - blep(p2, dp); }
        l += x * (1 - pl[v]) * 0.5; rr += x * (1 + pl[v]) * 0.5;
      }
      if (sub) { sp += f / 2 / SR; const u = Math.sin(2 * Math.PI * sp) * sub * Math.sqrt(voices); l += u; rr += u; }
      const fc = clamp(cb + ce * Math.exp(-t / envD), 60, 18000);
      out.L[at + i] += fl(l, fc, res) * e * g; out.R[at + i] += fr(rr, fc, res) * e * g;
    }
  }
  return out;
}

/** Two-operator-pair FM: bells, electric stabs, metallic plucks. */
export function fm(notes, n, { ratio = 3.5, index = 4, a = 0.002, d = 0.5, s = 0, r = 0.3, idxD = 0.2, ratio2 = 1, detune = 5, pan = 0.3, vib = 0 }) {
  const out = stereo(n);
  for (const q of notes) {
    const f0 = mtof(q.m), E = adsr(a, d, s, r, q.d), at = S(q.t), N = Math.min(S(q.d + r), n - at), R = rng(hash('fm' + q.k)); let p1 = R(), p2 = R(), m1 = R(), m2 = R();
    for (let i = 0; i < N; i++) {
      const t = i / SR, e = E(t) * q.v, ix = index * q.v * (0.25 + 0.75 * Math.exp(-t / idxD)), vb = vib ? 2 ** (vib * Math.min(1, t / 0.3) * Math.sin(36 * t) / 12) : 1;
      p1 += f0 * vb * ratio2 / SR; m1 += f0 * vb * ratio / SR; p2 += f0 * vb * 2 ** (detune / 1200) / SR; m2 += f0 * vb * ratio * 1.003 / SR;
      const x = Math.sin(2 * Math.PI * p1 + ix * Math.sin(2 * Math.PI * m1)) * e, y = Math.sin(2 * Math.PI * p2 + ix * Math.sin(2 * Math.PI * m2)) * e;
      out.L[at + i] += (x * (0.5 + pan / 2) + y * (0.5 - pan / 2)); out.R[at + i] += (y * (0.5 + pan / 2) + x * (0.5 - pan / 2));
    }
  }
  return out;
}

/**
 * Plucked-string DI signal (Karplus-Strong with interpolated, vibrato-capable delay).
 * note.mute = palm mute, note.slide = semitones to slide up from, note.vib = vibrato depth.
 */
export function strings(notes, n, { seed = '', t60 = 5, muteT60 = 0.28, bright = 0.72, pick = 0.13, jitter = 0.004, cents = 3, rel = 0.02, damp = 0.14 }) {
  const out = new Float32Array(n);
  for (const q of notes) {
    const R = rng(hash('ks' + seed + q.k)), at = Math.max(0, S(q.t + (R() - 0.5) * 2 * jitter)), N = Math.min(S(q.d + rel * 4), n - at);
    const f0 = mtof(q.m + (R() - 0.5) * 2 * cents / 100), P = SR / f0, M = Math.ceil(P * 1.3) + 8, buf = new Float32Array(M);
    const ex = new Float32Array(Math.ceil(P)); let z = 0; const b = (q.mute ? bright * 0.55 : bright) * (0.6 + 0.4 * q.v);
    for (let i = 0; i < ex.length; i++) { z += b * ((R() * 2 - 1) - z); ex[i] = z; }
    const pk = Math.max(1, Math.round(P * pick)); let mean = 0; const e2 = ex.map((v, i) => v - 0.9 * ex[(i + ex.length - pk) % ex.length]); for (const v of e2) mean += v / e2.length;
    const T = q.mute ? muteT60 : t60, rho = 10 ** (-3 / (f0 * T)), lpA = q.mute ? 0.42 : damp; let w = 0, lp = 0;
    for (let i = 0; i < N; i++) {
      const t = i / SR, sl = q.slide ? -q.slide * Math.max(0, 1 - t / 0.07) : 0, vb = q.vib && t > 0.16 ? q.vib * Math.min(1, (t - 0.16) / 0.2) * Math.sin(2 * Math.PI * 5.6 * (t - 0.16)) : 0;
      const del = P * 2 ** (-(sl + vb) / 12) - lpA / (1 - lpA); let rp = w - del; while (rp < 0) rp += M;
      const i0 = Math.floor(rp), fr = rp - i0, xm = buf[(i0 + M - 1) % M], x0 = buf[i0 % M], x1 = buf[(i0 + 1) % M], x2 = buf[(i0 + 2) % M];
      const c1 = 0.5 * (x1 - xm), c2 = xm - 2.5 * x0 + 2 * x1 - 0.5 * x2, c3 = 0.5 * (x2 - xm) + 1.5 * (x0 - x1);
      let y = i < P ? (e2[i] || 0) - mean : ((c3 * fr + c2) * fr + c1) * fr + x0;
      lp = lp * lpA + y * (1 - lpA); buf[w] = lp * rho; w = (w + 1) % M;
      if (i < P) buf[(w + M - 1) % M] = y;
      const g = t < q.d ? 1 : Math.exp(-(t - q.d) / rel);
      out[at + i] += y * q.v * g;
    }
  }
  return out;
}

/** High-gain guitar chain: tighten, two gain stages, tone stack, 4x12-style cabinet curve. */
export function amp(di, { drive = 40, tight = 95, mid = 2, scoop = -2, presence = 1, top = 4800, body = 5 }) {
  let pk = 0; for (const v of di) pk = Math.max(pk, Math.abs(v)); for (let i = 0; i < di.length; i++) di[i] *= 0.5 / (pk || 1);
  eq(di, [['hp', tight, 0.7], ['pk', 750, 0.7, mid], ['lp', 7000, 0.6]]);
  shape(di, softclip(drive, 0.02)); eq(di, [['hp', 60, 0.7], ['lp', 6000, 0.7]]);
  shape(di, softclip(2.6));
  return eq(di, [['hp', 70, 0.8], ['ls', 260, 0.7, body], ['pk', 125, 1, 2], ['pk', 430, 1, scoop], ['pk', 2700, 1.1, presence], ['hs', 1800, 0.6, -3], ['lp', top, 0.9], ['lp', top * 1.15, 0.6], ['pk', 4100, 3, -3]]);
}

/** Bass: saw + square + sub sine with a pluck filter, plus a driven picked string for attack. */
export function bass(notes, n, { cut = 380, env = 2600, drive = 2.2, string = 0.55, res = 0.3, hold = 0.9 }) {
  const syn = saws(notes, n, { voices: 2, detune: 7, spread: 0, a: 0.002, d: 0.22, s: hold, r: 0.03, cut, env, envD: 0.07, res, track: 0.6, pulse: 0.5 });
  const sub = new Float32Array(n), x = syn.L;
  for (const q of notes) { const f = mtof(q.m), at = S(q.t), N = Math.min(S(q.d + 0.03), n - at); for (let i = 0; i < N; i++) { const t = i / SR; sub[at + i] += Math.sin(2 * Math.PI * f * t) * q.v * Math.min(1, t / 0.004) * (t < q.d ? 1 : Math.exp(-(t - q.d) / 0.008)); } }
  const ks = strings(notes, n, { seed: 'bass', t60: 2.5, bright: 0.9, jitter: 0, cents: 0, rel: 0.012, pick: 0.09 }); eq(ks, [['hp', 180], ['pk', 1100, 0.8, 4], ['lp', 4500]]);
  for (let i = 0; i < n; i++) x[i] = x[i] * 0.55 + ks[i] * string;
  shape(x, softclip(drive, 0.05)); filt(x, 'hp', 70, 0.7); filt(sub, 'lp', 160, 0.7);
  for (let i = 0; i < n; i++) x[i] = x[i] * 0.6 + sub[i] * 0.5;
  syn.R.set(x); return syn;
}

/** Filtered-noise sweep with optional tone: risers and falls. */
export function sweep(len, { from = 300, to = 9000, seed = 1, curve = 2, res = 0.55, tone = 0 }) {
  const n = S(len), out = stereo(n), R = rng(seed), fl = svf(), fr = svf(); let p = 0;
  for (let i = 0; i < n; i++) {
    const x = i / n, e = x ** curve, f = from * (to / from) ** x; p += f * 0.25 / SR;
    const tn = tone ? tone * (2 * (p % 1) - 1) : 0;
    out.L[i] = (fl(R() * 2 - 1 + tn, f, res) - 0) * e; out.R[i] = fr(R() * 2 - 1 + tn, f, res) * e;
  }
  return eq(out, [['hp', 200]]);
}
/** Sub drop + noise tail for section changes. */
export function impact(len = 2.2, seed = 5) {
  const n = S(len), o = stereo(n), R = rng(seed), fl = svf(), fr = svf(); let p = 0;
  for (let i = 0; i < n; i++) { const t = i / SR; p += (34 + 90 * Math.exp(-t / 0.09)) / SR; const b = Math.sin(2 * Math.PI * p) * Math.exp(-t / 0.5), c = 400 + 7000 * Math.exp(-t / 0.18), g = Math.exp(-t / 0.4) * 0.5; o.L[i] = b + fl(R() * 2 - 1, c, 0) * g; o.R[i] = b + fr(R() * 2 - 1, c, 0) * g; }
  return o;
}

// --- drum one-shots: synthesised transient/body layered over a SoundFont sample -----------------
export function kickShot(sample, { f0 = 190, f1 = 50, sweepT = 0.028, dec = 0.16, click = 0.7, drive = 2, smp = 0.6, seed = 3 }) {
  const n = S(0.42), o = new Float32Array(n), R = rng(seed); let p = 0, z = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR; p += (f1 + (f0 - f1) * Math.exp(-t / sweepT)) / SR; const w = R() * 2 - 1; z += 0.5 * (w - z);
    o[i] = Math.sin(2 * Math.PI * p) * Math.exp(-t / dec) + (w - z) * click * Math.exp(-t / 0.0025) + (sample ? (sample.L[i] + sample.R[i]) * smp : 0);
  }
  shape(o, softclip(drive)); eq(o, [['hp', 32], ['pk', 60, 1, 2.5], ['pk', 330, 1, -5], ['pk', 3600, 0.9, 4]]);
  for (let i = 0; i < n; i++) o[i] *= Math.min(1, (n - i) / 1200);
  return o;
}
export function snareShot(sample, { f = 196, body = 0.8, noise = 0.55, nd = 0.11, drive = 1.8, smp = 1, seed = 7 }) {
  const n = S(0.4), o = new Float32Array(n), nz = new Float32Array(n), R = rng(seed); let p = 0, p2 = 0;
  for (let i = 0; i < n; i++) { const t = i / SR, b = 1 + 0.7 * Math.exp(-t / 0.012); p += f * b / SR; p2 += f * 1.62 * b / SR; o[i] = (Math.sin(2 * Math.PI * p) * Math.exp(-t / 0.07) + 0.5 * Math.sin(2 * Math.PI * p2) * Math.exp(-t / 0.045)) * body; nz[i] = (R() * 2 - 1) * (Math.exp(-t / nd) + 0.9 * Math.exp(-t / 0.006)); }
  eq(nz, [['hp', 1400], ['pk', 5200, 0.8, 3]]);
  for (let i = 0; i < n; i++) o[i] += nz[i] * noise + (sample ? (sample.L[i] + sample.R[i]) * smp : 0);
  shape(o, softclip(drive)); eq(o, [['hp', 120], ['pk', 210, 1.2, 2], ['pk', 480, 1, -3], ['pk', 4200, 0.8, 2.5]]);
  for (let i = 0; i < n; i++) o[i] *= Math.min(1, (n - i) / 2400);
  return o;
}
export function clapShot(seed = 9) {
  const n = S(0.35), o = new Float32Array(n), R = rng(seed);
  for (let i = 0; i < n; i++) { const t = i / SR; let e = 0; for (const d of [0, 0.011, 0.021]) if (t >= d) e += Math.exp(-(t - d) / 0.004); if (t > 0.03) e += 0.8 * Math.exp(-(t - 0.03) / 0.07); o[i] = (R() * 2 - 1) * e; }
  return eq(o, [['hp', 700], ['pk', 1500, 1, 6], ['lp', 9000]]);
}
export { compress };
