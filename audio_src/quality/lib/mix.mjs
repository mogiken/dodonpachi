// Turns a Song into a mastered stereo mix: instruments, per-stem processing, buses, sends, master.
import { SR, stereo, add, addMono, addPan, fromMono, gain, db, eq, filt, compress, reverb, pingpong, width, monoBass, lufs, limit, shape, softclip, truePeak, rng, hash } from './dsp.mjs';
import { sfStem, sfShots } from './soundfont.mjs';
import { saws, fm, strings, amp, bass, sweep, impact, kickShot, snareShot, clapShot } from './voices.mjs';

const copy = s => ({ L: s.L.slice(), R: s.R.slice() });
/** Scale a stem so its gated loudness hits `target` LUFS; faders are set by measurement, not by ear. */
const level = (s, target) => { const l = lufs(s); return l === -Infinity ? s : gain(s, db(target - l)); };
const at = e => Math.round(e.t * SR);

function drums(song, n, o) {
  const pk = o.kit, kit = sfShots(song.name + '-kit', [
    ['kick', pk, 36, 1], ['snare', pk, 38, 1], ['snare2', pk, 40, 1], ['room', 8, 38, 1], ['dance', 26, 36, 1], ['h1', pk, 42, 0.95], ['h2', pk, 42, 0.7], ['h3', pk, 42, 0.45], ['open', pk, 46, 0.9], ['C1', pk, 49, 1], ['C2', pk, 57, 1],
    ['R', pk, 51, 0.95], ['R2', pk, 51, 0.65], ['B', pk, 53, 0.9], ['CH', pk, 52, 1], ['SP', pk, 55, 0.9], ['T1', pk, 50, 1], ['T2', pk, 47, 1], ['T3', pk, 45, 1], ['T4', pk, 41, 1],
  ].map(([id, prog, m, v]) => ({ id, prog, m, v })), true);
  const kick = kickShot(kit.kick, o.kick), tkick = kickShot(kit.dance, { ...o.kick, f0: 230, f1: 47, dec: 0.2, click: 0.5, smp: 0.45, drive: 2.4 });
  const snares = [snareShot(kit.snare, { ...o.snare, seed: 7 }), snareShot(kit.snare2, { ...o.snare, seed: 8, f: 204 }), snareShot(kit.snare, { ...o.snare, seed: 11, f: 192 })];
  const ghost = filt(snares[1].slice(), 'lp', 3800), clap = clapShot();
  const K = new Float32Array(n), Sn = new Float32Array(n), cym = stereo(n), tom = stereo(n); let i = 0, lastOpen = -1;
  const ev = song.events('drum'), opens = new Set(ev.filter(e => e.lane === 'O').map(e => e.pos));
  for (const e of ev) {
    const a = at(e), L = e.lane, r = rng(hash(e.k))(), v = e.v; i++;
    if (L === 'K') addMono(K, song.techno?.(e.pos / 16) ? tkick : kick, a, 0.62 + 0.38 * v);
    else if (L === 'S') addMono(Sn, v < 0.45 ? ghost : snares[Math.floor(r * 3)], a, v < 0.45 ? 0.42 : 0.35 + 0.65 * v);
    else if (L === 'P') { addMono(Sn, clap, a, 0.55 * v); addMono(Sn, snares[0], a, 0.35 * v); }
    else if (L === 'H') { if (!opens.has(e.pos)) add(cym, kit[v > 0.85 ? 'h1' : v > 0.5 ? 'h2' : 'h3'], a, 0.9 * v); }
    else if (L === 'O') { const len = Math.round(song.step * 1.7 * SR), h = copy(kit.open); for (let k = 0; k < h.L.length; k++) { const g = k < len ? 1 : Math.exp(-(k - len) / (0.012 * SR)); h.L[k] *= g; h.R[k] *= g; } add(cym, h, a, 0.75 * v); }
    else if (L === 'R') add(cym, kit[v > 0.85 ? 'R' : 'R2'], a, 0.55 * v);
    else if (/^T/.test(L)) add(tom, kit[L], a, 1.1 * v);
    else add(cym, kit[L], a, { B: 0.5, C1: 0.95, C2: 0.9, CH: 0.8, SP: 0.6 }[L] * v);
  }
  eq(cym, [['hp', 380], ['pk', 3200, 1, -2], ['hs', 9000, 0.7, 2.5]]); eq(tom, [['hp', 60], ['pk', 110, 1, 3], ['pk', 450, 1, -4], ['pk', 3500, 1, 3]]);
  const k = fromMono(K), sn = fromMono(Sn);
  level(k, o.lv.kick); level(sn, o.lv.snare); level(cym, o.lv.cym); level(tom, o.lv.tom);
  const send = stereo(n); add(send, sn, 0, 0.9); add(send, tom, 0, 0.7); add(send, cym, 0, 0.12);
  const room = reverb(send, { t60: 0.42, damp: 6500, pre: 0.004, lowcut: 220, size: 0.45 }), plate = reverb(send, { t60: o.plate ?? 1.1, damp: 5200, pre: 0.022, lowcut: 350 });
  const bus = stereo(n); for (const x of [k, sn, cym, tom]) add(bus, x); add(bus, room, 0, 0.55); add(bus, plate, 0, 0.22);
  const crush = copy(bus); compress(crush, { thr: -30, ratio: 8, att: 0.004, rel: 0.09, makeup: 12 }); add(bus, crush, 0, 0.16);
  for (const c of [bus.L, bus.R]) shape(c, x => x / (1 + Math.abs(x) ** 3) ** (1 / 3)); // catch stray peaks, keep transients
  return { bus, kick: k, snare: sn };
}

export function mixSong(song, o, log = () => {}) {
  const n = Math.round(song.seconds * SR), T = song.seconds, stems = {}, ev = t => song.events(t), has = t => song.tracks[t]?.length;
  const sf = (track, patch, opt = {}) => sfStem(`${song.name}-${track}-${patch[0]}-${patch[1]}`, ev(track).map(e => ({ ...e, d: Math.max(0.06, e.d), ...(opt.oct ? { m: e.m + 12 * opt.oct } : {}) })), { bank: patch[0], prog: patch[1], seconds: T });
  const t0 = Date.now(), tick = s => log(`  ${s} ${((Date.now() - t0) / 1000).toFixed(1)}s`);

  const dr = drums(song, n, o.drums); stems.drums = dr.bus; tick('drums');

  // Bass, ducked slightly by the kick so the two do not stack
  const bs = bass(ev('bass'), n, o.bass || {}); compress(bs, { thr: -22, ratio: 4, att: 0.008, rel: 0.09 });
  eq(bs, [['pk', 240, 1, -2], ['pk', 850, 0.9, 2.5], ['lp', 6500]]); compress(bs, { thr: -28, ratio: 1.8, att: 0.002, rel: 0.07, key: dr.kick }); stems.bass = level(bs, o.lv.bass); tick('bass');

  // Rhythm guitar: four independent takes, two per side
  const gt = stereo(n);
  for (const [seed, pan, a] of [['L1', -1, { drive: 46, scoop: -3 }], ['R1', 1, { drive: 46, scoop: -2.5, presence: 1.5, top: 5000 }], ['L2', -0.75, { drive: 28, mid: 4, presence: 0, scoop: -1, top: 4300 }], ['R2', 0.75, { drive: 28, mid: 4, presence: 0.5, scoop: -0.5, top: 4500 }]])
    addPan(gt, amp(strings(ev('gtr'), n, { seed, bright: 0.8, cents: 4, jitter: 0.006, muteT60: 0.3 }), a), 0, seed[1] === '1' ? 1 : 0.55, pan);
  eq(gt, [['hp', 90, 0.8]]); compress(gt, { thr: -20, ratio: 2.5, att: 0.012, rel: 0.12 }); stems.guitar = level(gt, o.lv.guitar); tick('guitars');

  // Lead: amped string model plus saw stack, doubled by harmony on lead2
  const lead = stereo(n), gl = amp(strings(ev('lead'), n, { seed: 'ld', t60: 9, bright: 0.95, cents: 1, jitter: 0.001, rel: 0.03, pick: 0.2, damp: 0.05 }), { drive: 26, tight: 200, mid: 5, scoop: 1, presence: 4, top: 5400, body: 0 });
  const gls = fromMono(gl); level(gls, -20); const syn = level(saws(ev('lead'), n, o.leadSynth), -20 + (o.synthBias ?? 0)); add(lead, gls); add(lead, syn);
  eq(lead, [['hp', 260], ['pk', 480, 1, -2], ['pk', 2600, 0.8, 2.5]]); compress(lead, { thr: -24, ratio: 3, att: 0.006, rel: 0.12 });
  const l2 = stereo(n);
  if (has('lead2')) { const g2 = amp(strings(ev('lead2'), n, { seed: 'l2', t60: 9, bright: 0.95, cents: 2, jitter: 0.003, rel: 0.03, damp: 0.05 }), { drive: 22, tight: 220, mid: 5, scoop: 0, presence: 2, body: 0 }); addPan(l2, g2, 0, 0.6, 0.45); level(l2, -22); add(l2, level(saws(ev('lead2'), n, { ...o.leadSynth, detune: 20, spread: 1 }), -23)); eq(l2, [['hp', 300]]); }
  stems.lead = level(lead, o.lv.lead); if (has('lead2')) stems.lead2 = level(l2, o.lv.lead2); tick('lead');

  // Keys, orchestra, sequences
  const layer = (name, parts, bands, target) => { if (!has(name)) return; const s = stereo(n); for (const [x, l] of parts) add(s, level(x, l)); eq(s, bands); stems[name] = level(s, target); };
  layer('brass', has('brass') ? [[saws(ev('brass'), n, { voices: 4, detune: 9, spread: 0.7, a: 0.008, d: 0.25, s: 0.75, r: 0.08, cut: 900, env: 4200, envD: 0.16, res: 0.1 }), -20], [sf('brass', [0, 61]), -21], [sf('brass', [0, 62]), -24]] : [], [['hp', 220], ['pk', 1400, 0.8, 2]], o.lv.brass);
  layer('strings', has('strings') ? [[sf('strings', [0, 48]), -20], [sf('strings', [0, 50]), -22], [saws(ev('strings'), n, { voices: 6, detune: 16, spread: 1, a: 0.06, d: 0.5, s: 0.85, r: 0.25, cut: 2600, env: 800, res: 0.05 }), -24]] : [], [['hp', 300], ['pk', 2500, 0.8, 1.5]], o.lv.strings);
  layer('choir', has('choir') ? [[sf('choir', [0, 52]), -20], [sf('choir', [0, 52], { oct: -1 }), -25], [sf('choir', [0, 54]), -25]] : [], [['hp', 200], ['pk', 900, 0.8, 1.5]], o.lv.choir);
  layer('organ', has('organ') ? [[sf('organ', [0, 18]), -20], [sf('organ', [0, 19]), -23], [saws(ev('organ'), n, { voices: 2, detune: 5, spread: 0.6, a: 0.002, d: 0.08, s: 0.3, r: 0.05, cut: 1800, env: 3500, envD: 0.05 }), -24]] : [], [['hp', 320], ['pk', 2200, 0.8, 2]], o.lv.organ);
  layer('pad', has('pad') ? [[saws(ev('pad'), n, { voices: 7, detune: 18, spread: 1, a: 0.12, d: 1, s: 0.9, r: 0.35, cut: 1900, env: 300, res: 0.1, cutAt: song.cutAt }), -20], [sf('pad', [0, 95]), -25]] : [], [['hp', 260]], o.lv.pad);
  layer('bell', has('bell') ? [[fm(ev('bell'), n, { ratio: 3, index: 2.6, d: 1.1, s: 0.35, r: 0.5, idxD: 0.35, vib: 0.12 }), -20], [sf('bell', [0, 88]), -24], [saws(ev('bell'), n, { voices: 3, detune: 8, a: 0.03, d: 0.5, s: 0.7, r: 0.3, cut: 1500, env: 1500, vib: 0.2 }), -23]] : [], [['hp', 300]], o.lv.bell);
  layer('arp', has('arp') ? [[saws(ev('arp'), n, { voices: 3, detune: 10, spread: 0.8, a: 0.002, d: 0.09, s: 0.18, r: 0.07, cut: 1400, env: 5200, envD: 0.06, res: 0.35, pulse: 0.3, cutAt: song.cutAt }), -20]] : [], [['hp', 400]], o.lv.arp);
  if (has('seq')) { const q = saws(ev('seq'), n, { voices: 2, detune: 6, spread: 0.3, a: 0.001, d: 0.1, s: 0.25, r: 0.03, cut: 500, env: 3800, envD: 0.07, res: 0.72, glide: 0.012 }); for (const c of [q.L, q.R]) { let p = 0; for (const v of c) p = Math.max(p, Math.abs(v)); for (let i = 0; i < n; i++) c[i] *= 0.9 / p; shape(c, softclip(2.4)); } eq(q, [['hp', 180], ['pk', 1700, 0.8, 2]]); stems.seq = level(q, o.lv.seq); }
  layer('hit', has('hit') ? [[sf('hit', [0, 55]), -20], [sf('hit', [0, 55], { oct: 1 }), -25], [sf('hit', [0, 47], { oct: -1 }), -24]] : [], [['hp', 70], ['pk', 2600, 0.9, 2]], o.lv.hit);
  tick('keys');

  const fx = stereo(n), crash = sfShots(song.name + '-rev', [{ id: 'c', prog: 16, m: 49, v: 1 }], true).c; let fs = 0;
  for (const f of song.fx) for (const off of [0, song.loop]) {
    if (off && f.bar < song.intro) continue; const bar = song.step * 16, t = Math.round((f.bar + off) * bar * SR), seed = 40 + song.fx.indexOf(f); if (t > n + SR * 2) continue;
    if (f.type === 'impact') add(fx, impact(2, seed), t, 0.5); else if (f.type === 'rise') add(fx, sweep(f.len * bar, { seed, from: 350, to: 9500, tone: 0.5 }), t, f.lv * 0.6);
    else { const r = copy(crash), m = Math.round(bar * SR); for (const c of [r.L, r.R]) { const x = c.slice(0, m).reverse(); add(fx, c === r.L ? { L: x, R: new Float32Array(m) } : { L: new Float32Array(m), R: x }, t - m, 0.8); } }
    fs++;
  }
  stems.fx = level(fx, o.lv.fx);

  // Side-chain: sustained parts breathe with the kick; backing leaves room for the lead
  for (const k of ['pad', 'strings', 'choir', 'arp', 'seq']) if (stems[k]) { compress(stems[k], { thr: -28, ratio: k === 'pad' ? 2.5 : 1.4, att: 0.003, rel: 0.13, key: dr.kick }); level(stems[k], o.lv[k]); }
  for (const k of ['guitar', 'brass', 'strings', 'arp', 'organ', 'choir', 'pad']) if (stems[k]) { eq(stems[k], [['pk', 2000, 0.6, -2]]); compress(stems[k], { thr: -30, ratio: 1.35, att: 0.02, rel: 0.2, key: stems.lead }); }

  for (const k of ['guitar', 'brass', 'organ']) if (stems[k]) level(stems[k], o.lv[k]);

  // Sends
  const q = song.step * 4, verb = stereo(n), echo = stereo(n);
  const send = { lead: [0.22, 0.3], lead2: [0.25, 0.2], brass: [0.28, 0.05], strings: [0.35, 0], choir: [0.45, 0], organ: [0.18, 0.1], pad: [0.3, 0], bell: [0.4, 0.45], arp: [0.15, 0.45], seq: [0.06, 0.15], hit: [0.35, 0], fx: [0.3, 0.1], guitar: [0.05, 0] };
  for (const [k, [v, e]] of Object.entries(send)) if (stems[k]) { add(verb, stems[k], 0, v); add(echo, stems[k], 0, e); }
  stems.echo = pingpong(echo, { time: q * 0.75, fb: 0.34 }); add(verb, stems.echo, 0, 0.2); stems.verb = reverb(verb, { t60: o.t60 ?? 1.5, damp: 4800, pre: 0.02, lowcut: 300, width: 1.1 });
  compress(stems.verb, { thr: -26, ratio: 1.8, att: 0.005, rel: 0.15, key: dr.bus });
  tick('sends');

  const mix = stereo(n); for (const s of Object.values(stems)) add(mix, s);
  return { mix, stems };
}

/** Mastering: clean-up EQ, glue, soft clip, true-peak limit; gain is solved so the result lands on `target` LUFS. */
export function master(src, { target = -14, dense = 3, ceil = -1, bands = [] }) {
  const m = copy(src); gain(m, db(-17 - lufs(m))); eq(m, [['hp', 28, 0.7], ...bands]); monoBass(m, 120);
  const glue = compress(m, { thr: -19, ratio: 2, att: 0.03, rel: 0.16, knee: 8, hp: 90, makeup: 1 }); width(m, 1.08);
  let g = db(target + dense - lufs(m)), out, red;
  for (let i = 0; i < 4; i++) {
    out = copy(m); gain(out, g);
    for (const c of [out.L, out.R]) shape(c, x => { const a = Math.abs(x), t = 0.55; return a < t ? x : Math.sign(x) * (t + (1 - t) * Math.tanh((a - t) / (1 - t))); });
    red = limit(out, { ceil }); const e = target + dense - lufs(out); if (Math.abs(e) < 0.03) break; g *= db(e);
  }
  gain(out, db(-dense)); // density comes from working the limiter; delivery level stays at `target`
  return { out, lufs: lufs(out), tp: 20 * Math.log10(truePeak(out)), glue, red };
}
