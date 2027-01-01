// Tiny notation layer: text patterns in, timed note events out. Positions are sixteenths from bar 0.
import { rng, hash } from './dsp.mjs';

const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export const pc = s => (PC[s[0]] + (s[1] === '#' ? 1 : s[1] === 'b' ? 11 : 0)) % 12;
export const midi = s => { const m = /^([A-G][#b]?)(-?\d)$/.exec(s); if (!m) throw new Error('bad note ' + s); return PC[m[1][0]] + (m[1][1] === '#' ? 1 : m[1][1] === 'b' ? -1 : 0) + 12 * (Number(m[2]) + 1); };
const QUAL = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11], m9: [0, 3, 7, 10, 2], maj9: [0, 4, 7, 11, 2], sus4: [0, 5, 7], '7sus4': [0, 5, 7, 10], dim: [0, 3, 6], dim7: [0, 3, 6, 9], m7b5: [0, 3, 6, 10], '7b9': [0, 4, 7, 10, 1], 5: [0, 7] };
/** 'D/F#' -> {root, bass, pcs, iv} */
export function chord(sym) {
  const m = /^([A-G][#b]?)([^/]*)(?:\/([A-G][#b]?))?$/.exec(sym); if (!m || !QUAL[m[2]]) throw new Error('bad chord ' + sym);
  const root = pc(m[1]); return { sym, root, bass: m[3] ? pc(m[3]) : root, iv: QUAL[m[2]], pcs: QUAL[m[2]].map(i => (root + i) % 12) };
}
/** Key scale bent to contain the chord's tones (D becomes D# under B7, and so on). */
export function scaleFor(key, ch) {
  const s = new Set(key);
  for (const t of ch.pcs) if (!s.has(t)) { const nb = [(t + 11) % 12, (t + 1) % 12].find(x => s.has(x) && !ch.pcs.includes(x)); if (nb !== undefined) s.delete(nb); s.add(t); }
  return s;
}
export function diatonic(m, steps, scale) { let n = m, k = Math.abs(steps), d = Math.sign(steps); while (k) { n += d; if (scale.has(((n % 12) + 12) % 12)) k--; } return n; }
/** Lowest MIDI note >= lo with this pitch class. */
export const near = (p, lo) => lo + ((p - lo) % 12 + 12) % 12;

export class Song {
  constructor({ name, bpm, intro, loop, seamBars, key, chords }) {
    Object.assign(this, { name, bpm, intro, loop, seamBars, key: new Set(key.map(pc)), bars: intro + loop, step: 60 / bpm / 4, tracks: {} });
    this.chords = chords.trim().split(/\s*\|\s*|\n+/).filter(Boolean).map(b => b.trim().split(/\s+/).map(chord));
    if (this.chords.length !== this.bars) throw new Error(`${name}: ${this.chords.length} chord bars, expected ${this.bars}`);
    this.loopStart = (intro + seamBars) * 16 * this.step; this.loopEnd = this.loopStart + loop * 16 * this.step;
    this.seconds = this.loopEnd + 16 * this.step;
  }
  /** Chord sounding at a sixteenth position (bars may hold several equal-length chords). */
  at(pos) { const b = this.chords[Math.floor(pos / 16) % this.bars]; return b[Math.min(b.length - 1, Math.floor((pos % 16) / 16 * b.length))]; }
  put(track, pos, len, m, v, x = {}) {
    const a = this.tracks[track] ||= [], r = rng(hash(track + a.length));
    a.push({ pos, len, m, v: Math.max(0.05, Math.min(1, v * (0.95 + 0.1 * r()))), k: track + a.length, ...x });
  }
  /** Melody text: 'E5:4 R:2 B4+E5:2m'. Flags: m mute, / slide up, ~ vibrato, > accent, ' staccato. */
  mel(track, bar, text, { v = 0.85, oct = 0, gate = 0.94, harm = 0, x = {} } = {}) {
    let p = bar * 16;
    for (const tok of text.trim().split(/[\s|]+/)) {
      const t = /^(.+?):(\d+(?:\.\d+)?)([m/~>']*)$/.exec(tok); if (!t) throw new Error(`bad token ${tok} in ${track} bar ${bar}`);
      const len = Number(t[2]), f = t[3];
      if (t[1] !== 'R') for (const n of t[1].split('+')) {
        let m = midi(n) + 12 * oct; if (harm) m = diatonic(m, harm, scaleFor(this.key, this.at(p)));
        this.put(track, p, len * (f.includes("'") ? 0.5 : gate), m, v * (f.includes('>') ? 1.15 : 1), { mute: f.includes('m'), slide: f.includes('/') ? 2 : 0, vib: f.includes('~') || len >= 5 ? 0.35 : 0, ...x });
      }
      p += len;
    }
    if (p % 16) throw new Error(`${track} bar ${bar}: melody length ${p - bar * 16} is not whole bars`);
  }
  /** Step text, one char per sixteenth; '-' holds the previous step. fn(char, pos, len). */
  steps(bar, text, fn) { const t = text.replace(/ /g, ''); for (let i = 0; i < t.length; i++) if (t[i] !== '.' && t[i] !== '-') { let l = 1; while (t[i + l] === '-') l++; fn(t[i], bar * 16 + i, l); } }
  /** Rhythm guitar. C power chord, M/m palm-muted root, O muted octave, 5 muted fifth, 3 muted third. */
  guitar(bar, text, { lo = 40, pedal = null, v = 0.9 } = {}) {
    this.steps(bar, text, (c, p, l) => {
      const ch = this.at(p), r = near(ch.bass, lo), third = ch.iv.includes(3) ? 3 : 4;
      const mid = ch.bass !== ch.root ? near(ch.root, r + 1) - r : ch.iv.includes(7) ? 7 : 6; // slash chords keep their root on top
      if (c === 'C') for (const i of [0, mid, 12]) this.put('gtr', p, l * 0.96, r + i, v);
      else this.put('gtr', p, 0.8, (pedal ?? r) + ({ O: 12, 5: 7, 3: third, 7: 10 }[c] || 0), v * (c === 'm' ? 0.72 : 0.95), { mute: true });
    });
  }
  /** Bass. 0 root, o octave, 5 fifth, 7 seventh, 3 third, a chromatic approach to the next bar's root. */
  bassline(bar, text, { lo = 28, v = 0.9 } = {}) {
    this.steps(bar, text, (c, p, l) => {
      const ch = this.at(p), r = near(ch.bass, lo), nx = near(this.at((bar + 1) * 16).bass, lo), iv = ch.iv;
      const m = c === 'a' ? nx - 1 : c === 'b' ? nx + (nx > lo + 2 ? -2 : 2) : r + ({ 0: 0, x: 0, o: 12, 5: 7, 7: 10, 3: iv.includes(3) ? 3 : 4, 2: 2 }[c] ?? 0);
      this.put('bass', p, l * 0.9, m, v * (c === 'x' ? 0.75 : 1));
    });
  }
  /** Voice-led chord in a register; returns MIDI notes. */
  voicing(ch, center, count = 3) {
    const prev = this._v ||= {}, key = center + ':' + count; let best = null;
    const t = ch.pcs, pcs = count >= t.length ? t : count === 4 ? [t[1], t[2], t[3], t[4]] : t.length > 3 ? [t[1], t[3], t[0]].slice(0, count) : t.slice(0, count);
    for (let i = 0; i < pcs.length; i++) for (const base of [center - 12, center - 6, center]) {
      const v = [near(pcs[i], base)]; for (let k = 1; k < count; k++) v.push(near(pcs[(i + k) % pcs.length], v[k - 1] + 1));
      const avg = v.reduce((a, b) => a + b) / count, cost = Math.abs(avg - center) * 1.5 + (prev[key] ? v.reduce((s, m, j) => s + Math.abs(m - prev[key][j]), 0) : 0);
      if (!best || cost < best.cost) best = { cost, v };
    }
    return prev[key] = best.v;
  }
  /** Chord rhythm on a track: 'X---..x.' ; capitals accent. */
  stab(track, bar, text, { center = 64, count = 3, v = 0.8, gate = 0.9 } = {}) {
    this.steps(bar, text, (c, p, l) => { for (const m of this.voicing(this.at(p), center, count)) this.put(track, p, l * gate, m, v * (c === 'X' ? 1.1 : 0.9)); });
  }
  /** Arpeggio from hexadecimal chord-tone indices: '0213...' climbs through octaves from `lo`. */
  arp(track, bar, text, { lo = 64, v = 0.7, gate = 0.8 } = {}) {
    this.steps(bar, text, (c, p, l) => { const ch = this.at(p), i = parseInt(c, 16), t = ch.pcs.map(x => near(x, lo)).sort((a, b) => a - b); this.put(track, p, l * gate, t[i % t.length] + 12 * Math.floor(i / t.length), v * (p % 4 === 0 ? 1.1 : 0.9)); });
  }
  /** Drum bar: {K:'X..x', S:..., ...}. X accent, x normal, o ghost. */
  drum(bar, lanes) { for (const [lane, text] of Object.entries(lanes)) this.steps(bar, text, (c, p) => this.put('drum', p, 1, 0, c === 'X' ? 1 : c === 'x' ? 0.78 : c === 'o' ? 0.34 : Number(c) / 9, { lane })); }

  /** Verify authoring: complete bars, no verbatim 4-bar repetition anywhere. Returns a summary. */
  lint() {
    const sig = Array.from({ length: this.bars }, () => []), only = Array.from({ length: this.bars }, () => []);
    for (const [t, ev] of Object.entries(this.tracks)) for (const e of ev) { const b = Math.floor(e.pos / 16); if (b >= this.bars) continue; const s = `${t}${e.lane || ''}:${(e.pos % 16).toFixed(2)}:${e.m}`; sig[b].push(s); if (t === 'drum') only[b].push(s); }
    const win = (a, n) => { const seen = new Map(), dup = []; for (let b = 0; b + n <= this.bars; b++) { const k = a.slice(b, b + n).map(x => [...x].sort().join()).join('|'); if (seen.has(k)) dup.push([seen.get(k), b]); else seen.set(k, b); } return dup; };
    const full = win(sig, 4), drums = win(only, 4), same1 = win(sig, 1);
    let inCh = 0, tot = 0; for (const e of this.tracks.lead) { tot += e.len; if (this.at(e.pos).pcs.includes(e.m % 12)) inCh += e.len; }
    if (full.length) throw new Error(`${this.name}: bars ${JSON.stringify(full)} repeat a 4-bar window`);
    return { bars: this.bars, notes: Object.values(this.tracks).reduce((a, t) => a + t.length, 0), repeated4BarWindows: full.length, repeated4BarDrumWindows: drums.length, repeatedSingleBars: same1.length, leadInChord: +(inCh / tot).toFixed(3) };
  }
  /** Seconds-based events for one track, with the loop head repeated after the loop end. */
  events(track) {
    const src = this.tracks[track] || [], out = [], L = this.loop * 16, lim = this.seconds;
    for (const e of src) for (const off of [0, L]) { if (off && e.pos < this.intro * 16) continue; const t = (e.pos + off) * this.step; if (t < lim) out.push({ ...e, pos: e.pos + off, t, d: e.len * this.step }); }
    return out.sort((a, b) => a.t - b.t);
  }
}
