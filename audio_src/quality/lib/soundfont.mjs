// FluidSynth wrapper: renders a note list (or a set of one-shots) from GeneralUser GS to 48 kHz stems.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { SR, readWav, stereo } from './dsp.mjs';

const HOME = process.env.USERPROFILE || process.env.HOME;
const FLUIDSYNTH = process.env.FLUIDSYNTH || path.join(HOME, 'Apps/FluidSynth/fluidsynth-v2.6.4-win10-x64-cpp11/bin/fluidsynth.exe');
const SF2 = process.env.SF2 || path.join(HOME, 'Apps/SoundFonts/GeneralUser-GS.sf2');
export const CACHE = fileURLToPath(new URL('../cache/', import.meta.url));
fs.mkdirSync(CACHE, { recursive: true });

const TPQ = 480;
const vlq = n => { const b = [n & 127]; while (n >>= 7) b.unshift((n & 127) | 128); return b; };
/** events: [tick, ...bytes] */
function smf(events, usPerQn) {
  const d = [0, 0xff, 0x51, 3, (usPerQn >> 16) & 255, (usPerQn >> 8) & 255, usPerQn & 255]; let last = 0;
  for (const [t, ...b] of events.map((e, i) => [e, i]).sort((a, b) => a[0][0] - b[0][0] || a[1] - b[1]).map(x => x[0])) { for (const v of vlq(t - last)) d.push(v); for (const v of b) d.push(v); last = t; }
  d.push(0, 0xff, 0x2f, 0);
  const h = Buffer.from('MThd\0\0\0\x06\0\0\0\x01\0\0', 'latin1'); h.writeUInt16BE(TPQ, 12);
  const t = Buffer.from('MTrk\0\0\0\0', 'latin1'); t.writeUInt32BE(d.length, 4);
  return Buffer.concat([h, t, Buffer.from(d)]);
}
function renderSmf(name, mid, seconds) {
  const m = path.join(CACHE, name + '.mid'), w = path.join(CACHE, name + '.wav');
  fs.writeFileSync(m, mid);
  execFileSync(FLUIDSYNTH, ['-ni', '-q', '-R', '0', '-C', '0', '-g', '0.5', '-r', String(SR), '-O', 'float', '-T', 'wav', '-F', w, SF2, m], { stdio: ['ignore', 'ignore', 'pipe'] });
  const r = readWav(w), n = Math.round(seconds * SR), out = stereo(n);
  out.L.set(r.L.subarray(0, n)); out.R.set(r.R.subarray(0, n));
  fs.unlinkSync(w);
  return out;
}

/** Melodic stem. notes: {t, d, m, v} in seconds / MIDI / 0..1. */
export function sfStem(name, notes, { bank = 0, prog, seconds, cc = {} }) {
  const tk = s => Math.round(s * TPQ * 2); // 120 BPM: 1 s = 2 quarters
  const ev = [[0, 0xB0, 0, bank], [0, 0xC0, prog], [0, 0xB0, 7, 110], ...Object.entries(cc).map(([c, v]) => [0, 0xB0, Number(c), v])];
  for (const n of [...notes].sort((a, b) => a.t - b.t)) {
    ev.push([tk(n.t + n.d) - 1, 0x80, n.m, 0]);
    ev.push([tk(n.t), 0x90, n.m, Math.max(1, Math.min(127, Math.round(n.v * 127)))]);
  }
  return renderSmf(name, smf(ev, 500000), seconds);
}
/** One-shots: [{id, bank?, prog, m, v, len}] rendered 4 s apart and sliced. drums=true uses the percussion channel. */
export function sfShots(name, list, drums = false) {
  const gap = 4, ev = [], ch = drums ? 9 : 0;
  list.forEach((s, i) => {
    const t = Math.round((i * gap + 0.05) * TPQ * 2);
    if (!drums) ev.push([t - 20, 0xB0 | ch, 0, s.bank || 0]);
    ev.push([t - 19, 0xC0 | ch, s.prog], [t, 0x90 | ch, s.m, Math.round(s.v * 127)], [t + Math.round((s.len || 3) * TPQ * 2), 0x80 | ch, s.m, 0]);
  });
  const all = renderSmf(name, smf(ev, 500000), list.length * gap + 1), out = {};
  list.forEach((s, i) => {
    let a = Math.round(i * gap * SR), b = a + gap * SR;
    while (a < b && Math.abs(all.L[a]) + Math.abs(all.R[a]) < 1e-4) a++; // trim to the transient
    out[s.id] = { L: all.L.slice(a, b), R: all.R.slice(a, b) };
  });
  return out;
}
