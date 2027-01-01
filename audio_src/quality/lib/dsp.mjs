// Signal-processing primitives shared by the BGM and SE renderers. Pure functions on Float32Array.
import fs from 'node:fs';

export const SR = 48000;
export const db = x => 10 ** (x / 20);
export const toDb = x => 20 * Math.log10(Math.max(x, 1e-12));
export const mtof = m => 440 * 2 ** ((m - 69) / 12);
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** Seeded PRNG (mulberry32): every render is reproducible. */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return h >>> 0;
}

export const stereo = n => ({ L: new Float32Array(n), R: new Float32Array(n) });
export const fromMono = (m, pan = 0) => {
  const a = Math.cos((pan + 1) * Math.PI / 4), b = Math.sin((pan + 1) * Math.PI / 4), s = stereo(m.length);
  for (let i = 0; i < m.length; i++) { s.L[i] = m[i] * a; s.R[i] = m[i] * b; }
  return s;
};
/** Mix src into dst at sample offset `at`, with gain. */
export function addMono(dst, src, at = 0, g = 1) {
  const n = Math.min(src.length, dst.length - at);
  for (let i = Math.max(0, -at); i < n; i++) dst[at + i] += src[i] * g;
}
export function add(dst, src, at = 0, g = 1) { addMono(dst.L, src.L, at, g); addMono(dst.R, src.R, at, g); return dst; }
export function addPan(dst, mono, at, g, pan = 0) {
  addMono(dst.L, mono, at, g * Math.cos((pan + 1) * Math.PI / 4) * Math.SQRT2);
  addMono(dst.R, mono, at, g * Math.sin((pan + 1) * Math.PI / 4) * Math.SQRT2);
}
export function gain(s, g) { for (const c of [s.L, s.R]) for (let i = 0; i < c.length; i++) c[i] *= g; return s; }
export const each = (s, f) => { f(s.L); f(s.R); return s; };

// --- filters -----------------------------------------------------------------------------------
/** RBJ biquad coefficients, normalised [b0,b1,b2,a1,a2]. */
export function biquad(type, f, q = 0.7071, gdb = 0) {
  const w = 2 * Math.PI * Math.min(f, SR * 0.49) / SR, c = Math.cos(w), s = Math.sin(w), al = s / (2 * q), A = 10 ** (gdb / 40);
  let b0, b1, b2, a0, a1, a2;
  if (type === 'lp') { b0 = (1 - c) / 2; b1 = 1 - c; b2 = b0; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; }
  else if (type === 'hp') { b0 = (1 + c) / 2; b1 = -(1 + c); b2 = b0; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; }
  else if (type === 'bp') { b0 = al; b1 = 0; b2 = -al; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; }
  else if (type === 'pk') { b0 = 1 + al * A; b1 = -2 * c; b2 = 1 - al * A; a0 = 1 + al / A; a1 = -2 * c; a2 = 1 - al / A; }
  else if (type === 'ls' || type === 'hs') {
    const r = 2 * Math.sqrt(A) * al, k = type === 'ls' ? 1 : -1;
    b0 = A * (A + 1 - k * (A - 1) * c + r); b1 = k * 2 * A * (A - 1 - k * (A + 1) * c); b2 = A * (A + 1 - k * (A - 1) * c - r);
    a0 = A + 1 + k * (A - 1) * c + r; a1 = -k * 2 * (A - 1 + k * (A + 1) * c); a2 = A + 1 + k * (A - 1) * c - r;
  } else throw new Error('unknown filter ' + type);
  return [b0 / a0, b1 / a0, b2 / a0, a1 / a0, a2 / a0];
}
export function filt(buf, type, f, q, gdb) {
  const [b0, b1, b2, a1, a2] = biquad(type, f, q, gdb);
  let z1 = 0, z2 = 0;
  for (let i = 0; i < buf.length; i++) { const x = buf[i], y = b0 * x + z1; z1 = b1 * x - a1 * y + z2; z2 = b2 * x - a2 * y; buf[i] = y; }
  return buf;
}
/** Apply a list of [type,f,q,gdb] to a mono buffer or stereo stem. */
export function eq(s, bands) {
  for (const b of bands) { if (s.L) { filt(s.L, ...b); filt(s.R, ...b); } else filt(s, ...b); }
  return s;
}
/** State-variable low-pass with a per-sample cutoff; returns a stepper. */
export function svf() {
  let ic1 = 0, ic2 = 0;
  return (x, fc, res) => {
    const g = Math.tan(Math.PI * Math.min(fc, SR * 0.45) / SR), k = 2 - 2 * res, a1 = 1 / (1 + g * (g + k)), a2 = g * a1, a3 = g * a2;
    const v3 = x - ic2, v1 = a1 * ic1 + a2 * v3, v2 = ic2 + a2 * ic1 + a3 * v3;
    ic1 = 2 * v1 - ic1; ic2 = 2 * v2 - ic2;
    return v2;
  };
}

// --- oversampled waveshaping -------------------------------------------------------------------
const OS = 4, TAPS = 64;
const FIR = (() => {
  const h = new Float64Array(TAPS), fc = 0.46 / OS; let sum = 0;
  for (let i = 0; i < TAPS; i++) {
    const x = i - (TAPS - 1) / 2, w = 0.42 - 0.5 * Math.cos(2 * Math.PI * i / (TAPS - 1)) + 0.08 * Math.cos(4 * Math.PI * i / (TAPS - 1));
    h[i] = (x === 0 ? 2 * fc : Math.sin(2 * Math.PI * fc * x) / (Math.PI * x)) * w; sum += h[i];
  }
  return h.map(v => v / sum);
})();
/** Run `fn` at 4x sample rate so distortion does not alias. Latency is compensated. */
export function shape(buf, fn) {
  const n = buf.length, per = TAPS / OS, up = new Float32Array(n * OS + TAPS), out = new Float32Array(n);
  for (let i = 0; i < n + per; i++) for (let p = 0; p < OS; p++) {
    let acc = 0;
    for (let k = 0; k < per; k++) { const j = i - k; if (j >= 0 && j < n) acc += buf[j] * FIR[k * OS + p]; }
    const at = i * OS + p; if (at < up.length) up[at] = fn(acc * OS);
  }
  const delay = TAPS - 1;
  for (let i = 0; i < n; i++) { let acc = 0; const c = i * OS + delay; for (let k = 0; k < TAPS; k++) { const j = c - k; if (j >= 0 && j < up.length) acc += up[j] * FIR[k]; } out[i] = acc; }
  buf.set(out);
  return buf;
}
export const softclip = (drive, bias = 0) => { const off = Math.tanh(bias * drive); return x => Math.tanh((x + bias) * drive) - off; };

// --- dynamics ----------------------------------------------------------------------------------
/** Feed-forward soft-knee compressor. `key` supplies an external side-chain. Returns max gain reduction in dB. */
export function compress(s, { thr = -18, ratio = 4, att = 0.005, rel = 0.1, knee = 6, makeup = 0, key = null, hp = 0, mix = 1 }) {
  const n = s.L.length, k = key || s, det = new Float32Array(n);
  for (let i = 0; i < n; i++) det[i] = (k.L[i] + k.R[i]) * 0.5;
  if (hp) filt(det, 'hp', hp);
  const a = Math.exp(-1 / (att * SR)), r = Math.exp(-1 / (rel * SR)), m = db(makeup);
  let env = 0, max = 0;
  for (let i = 0; i < n; i++) {
    const lv = toDb(Math.abs(det[i])) - thr;
    const red = lv <= -knee / 2 ? 0 : lv >= knee / 2 ? lv * (1 - 1 / ratio) : (1 - 1 / ratio) * (lv + knee / 2) ** 2 / (2 * knee);
    env = red > env ? a * env + (1 - a) * red : r * env + (1 - r) * red;
    if (env > max) max = env;
    const g = (1 - mix) + mix * db(-env) * m;
    s.L[i] *= g; s.R[i] *= g;
  }
  return max;
}
/** Inter-sample peak per sample (4x interpolation). */
function truePeakEnv(s) {
  const n = s.L.length, per = TAPS / OS, out = new Float32Array(n), d = per / 2;
  for (const c of [s.L, s.R]) for (let i = 0; i < n; i++) {
    let m = Math.abs(c[i]);
    for (let p = 0; p < OS; p++) { let acc = 0; for (let k = 0; k < per; k++) { const j = i + d - k; if (j >= 0 && j < n) acc += c[j] * FIR[k * OS + p]; } m = Math.max(m, Math.abs(acc * OS)); }
    if (m > out[i]) out[i] = m;
  }
  return out;
}
export const truePeak = s => { let m = 0; for (const v of truePeakEnv(s)) if (v > m) m = v; return m; };
/** Look-ahead true-peak limiter. */
export function limit(s, { ceil = -2, look = 0.004, rel = 0.08 }) {
  const n = s.L.length, W = Math.round(look * SR), c = db(ceil), pk = truePeakEnv(s), g = new Float32Array(n), r = Math.exp(-1 / (rel * SR));
  const dq = new Int32Array(n); let h = 0, t = 0;
  for (let i = 0; i < n + W; i++) { // sliding maximum over [i-W, i], written at i-W so gain falls ahead of the peak
    if (i < n) { while (t > h && pk[dq[t - 1]] <= pk[i]) t--; dq[t++] = i; }
    while (h < t && dq[h] < i - W) h++;
    if (i >= W) g[i - W] = Math.min(1, c / Math.max(h < t ? pk[dq[h]] : 0, 1e-9));
  }
  let e = 1, acc = 0, maxRed = 0;
  for (let i = 0; i < n; i++) { e = g[i] < e ? g[i] : r * e + (1 - r) * g[i]; g[i] = e; }
  const sm = new Float32Array(n);
  for (let i = 0; i < n; i++) { acc += g[i]; if (i >= W) acc -= g[i - W]; sm[i] = i < W ? acc / (i + 1) : acc / W; }
  for (let i = 0; i < n; i++) { const k = Math.min(sm[i], c / Math.max(pk[i], 1e-9)); maxRed = Math.max(maxRed, -toDb(k)); s.L[i] *= k; s.R[i] *= k; }
  return maxRed;
}

// --- space -------------------------------------------------------------------------------------
/** 8-line feedback delay network reverb. Returns the wet signal only. */
export function reverb(s, { t60 = 1.6, damp = 5000, pre = 0.018, lowcut = 250, hicut = 9000, size = 1, width = 1 }) {
  const n = s.L.length, out = stereo(n), lens = [1453, 1699, 1907, 2129, 2381, 2617, 2861, 3121].map(x => Math.round(x * size));
  const lines = lens.map(l => new Float32Array(l)), idx = lens.map(() => 0), lp = lens.map(() => 0);
  const fb = lens.map(l => 10 ** (-3 * l / SR / t60)), a = Math.exp(-2 * Math.PI * damp / SR);
  const preN = Math.round(pre * SR), ap = [[223, 0.7], [367, 0.7], [101, 0.65], [467, 0.6]].map(([l, g]) => ({ b: new Float32Array(Math.round(l * size)), i: 0, g }));
  const o = new Float64Array(8);
  for (let i = 0; i < n; i++) {
    const j = i - preN; let xl = j >= 0 ? s.L[j] : 0, xr = j >= 0 ? s.R[j] : 0;
    for (let q = 0; q < 4; q++) { const d = ap[q], isL = q < 2; const x = isL ? xl : xr, z = d.b[d.i], y = z - d.g * x; d.b[d.i] = x + d.g * y; d.i = (d.i + 1) % d.b.length; if (isL) xl = y; else xr = y; }
    let sum = 0;
    for (let k = 0; k < 8; k++) { const v = lines[k][idx[k]]; lp[k] = v * (1 - a) + lp[k] * a; o[k] = lp[k] * fb[k]; sum += o[k]; }
    sum *= 0.25;
    for (let k = 0; k < 8; k++) { lines[k][idx[k]] = o[k] - sum + (k & 1 ? xr : xl) * 0.35; idx[k] = (idx[k] + 1) % lens[k]; }
    const l = o[0] + o[2] - o[4] + o[6], r = o[1] - o[3] + o[5] + o[7];
    out.L[i] = l * (0.5 + width / 2) + r * (0.5 - width / 2); out.R[i] = r * (0.5 + width / 2) + l * (0.5 - width / 2);
  }
  return eq(out, [['hp', lowcut], ['lp', hicut]]);
}
/** Ping-pong delay, wet only. */
export function pingpong(s, { time, fb = 0.35, lp = 4500, hp = 350 }) {
  const n = s.L.length, d = Math.round(time * SR), out = stereo(n), a = Math.exp(-2 * Math.PI * lp / SR); let zl = 0, zr = 0;
  for (let i = d; i < n; i++) {
    const inp = (s.L[i - d] + s.R[i - d]) * 0.5;
    zl = (1 - a) * (inp + fb * out.R[i - d]) + a * zl; zr = (1 - a) * out.L[i - d] + a * zr;
    out.L[i] = zl; out.R[i] = zr;
  }
  return eq(out, [['hp', hp]]);
}
export function width(s, w) { for (let i = 0; i < s.L.length; i++) { const m = (s.L[i] + s.R[i]) / 2, d = (s.L[i] - s.R[i]) / 2 * w; s.L[i] = m + d; s.R[i] = m - d; } return s; }
/** Collapse everything below f to mono so the low end stays solid on any speaker. */
export function monoBass(s, f = 130) {
  const d = new Float32Array(s.L.length); for (let i = 0; i < d.length; i++) d[i] = (s.L[i] - s.R[i]) / 2;
  const lo = d.slice(); filt(lo, 'lp', f, 0.5);
  for (let i = 0; i < d.length; i++) { s.L[i] -= lo[i]; s.R[i] += lo[i]; }
  return s;
}

// --- loudness (ITU-R BS.1770-4, 48 kHz) --------------------------------------------------------
export function kWeight(c) {
  const out = Float64Array.from(c);
  for (const [b0, b1, b2, a1, a2] of [[1.53512485958697, -2.69169618940638, 1.19839281085285, -1.69065929318241, 0.73248077421585], [1, -2, 1, -1.99004745483398, 0.99007225036621]]) {
    let z1 = 0, z2 = 0;
    for (let i = 0; i < out.length; i++) { const x = out[i], y = b0 * x + z1; z1 = b1 * x - a1 * y + z2; z2 = b2 * x - a2 * y; out[i] = y; }
  }
  return out;
}
/** Block powers of the K-weighted signal (400 ms blocks, 100 ms hop). */
export function blocks(s, len = 0.4, hop = 0.1) {
  const l = kWeight(s.L), r = kWeight(s.R), N = Math.round(len * SR), H = Math.round(hop * SR), out = [];
  const cum = new Float64Array(l.length + 1); for (let i = 0; i < l.length; i++) cum[i + 1] = cum[i] + l[i] * l[i] + r[i] * r[i];
  for (let i = 0; i + N <= l.length; i += H) out.push((cum[i + N] - cum[i]) / N);
  return out;
}
const lk = p => -0.691 + 10 * Math.log10(Math.max(p, 1e-12));
export function lufs(s) {
  const mean = a => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);
  let b = blocks(s).filter(p => lk(p) > -70); if (!b.length) return -Infinity;
  const gate = lk(mean(b)) - 10; b = b.filter(p => lk(p) > gate);
  return lk(mean(b));
}

// --- files -------------------------------------------------------------------------------------
export function writeWav(path, s, { bits = 16, channels = 2, seed = 1 } = {}) {
  const n = s.L.length, bytes = bits / 8, buf = Buffer.alloc(44 + n * channels * bytes), r = rng(seed);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * channels * bytes, 4); buf.write('WAVEfmt ', 8); buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(bits === 32 ? 3 : 1, 20); buf.writeUInt16LE(channels, 22); buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * channels * bytes, 28);
  buf.writeUInt16LE(channels * bytes, 32); buf.writeUInt16LE(bits, 34); buf.write('data', 36); buf.writeUInt32LE(n * channels * bytes, 40);
  let o = 44;
  for (let i = 0; i < n; i++) for (let c = 0; c < channels; c++) {
    const v = channels === 1 ? (s.L[i] + s.R[i]) / 2 : c ? s.R[i] : s.L[i];
    if (bits === 32) buf.writeFloatLE(v, o); else buf.writeInt16LE(clamp(Math.round(v * 32767 + (v ? r() - r() : 0) * 0.5), -32768, 32767), o);
    o += bytes;
  }
  fs.writeFileSync(path, buf);
}
export function readWav(path) {
  const b = fs.readFileSync(path); let p = 12, fmt = null;
  while (p < b.length) {
    const id = b.toString('latin1', p, p + 4), len = b.readUInt32LE(p + 4), d = p + 8;
    if (id === 'fmt ') { fmt = { tag: b.readUInt16LE(d), ch: b.readUInt16LE(d + 2), sr: b.readUInt32LE(d + 4), bits: b.readUInt16LE(d + 14) }; if (fmt.tag === 0xFFFE) fmt.tag = b.readUInt16LE(d + 24); }
    if (id === 'data') {
      const by = fmt.bits / 8, n = Math.floor(Math.min(len, b.length - d) / by / fmt.ch), s = stereo(n);
      const rd = fmt.tag === 3 ? o => b.readFloatLE(o) : fmt.bits === 24 ? o => b.readIntLE(o, 3) / 8388608 : o => b.readInt16LE(o) / 32768;
      for (let i = 0; i < n; i++) { s.L[i] = rd(d + i * fmt.ch * by); s.R[i] = fmt.ch > 1 ? rd(d + (i * fmt.ch + 1) * by) : s.L[i]; }
      if (fmt.sr !== SR) throw new Error(`${path}: expected ${SR} Hz, got ${fmt.sr}`);
      return s;
    }
    p = d + len + (len & 1);
  }
  throw new Error('no data chunk in ' + path);
}
