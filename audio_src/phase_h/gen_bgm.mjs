// Phase H Step 3: BGM MIDI (original, no Dodonpachi material).
// 3 sections: A intro (0-20s) B main (20-45s) A' outro (45-60s), 140 BPM, 4/4.
// Render: fluidsynth -ni -g 1.0 -r 44100 -F bgm_stage1.wav GeneralUser-GS.sf2 bgm_stage1.mid
// then ffmpeg -i bgm_stage1.wav -c:a libvorbis -q:a 4 assets/audio/bgm_stage1.ogg
import fs from 'node:fs';
const BPM = 140, TPQ = 480;
const tick = beats => Math.round(beats * TPQ);
function vlq(n) { const b = []; do { b.unshift(n & 0x7f); n >>= 7; } while (n); for (let i = 0; i < b.length - 1; i++) b[i] |= 0x80; return b; }
function track(events, name) {
  const data = [];
  const push = (...bytes) => data.push(...bytes);
  push(...vlq(0), 0xff, 0x03, name.length, ...Buffer.from(name));
  push(...vlq(0), 0xff, 0x51, 3, (60000000 / BPM >> 16) & 255, (60000000 / BPM >> 8) & 255, (60000000 / BPM) & 255);
  push(...vlq(0), 0xff, 0x58, 4, 4, 2, 24, 8);
  let last = 0;
  for (const [t, type, ch, note, vel] of events.sort((a, b) => a[0] - b[0] || (a[1] === 'off' ? -1 : 1))) {
    if (type === 'prog') { push(...vlq(t - last), 0xC0 + ch, note); }
    else push(...vlq(t - last), type === 'on' ? 0x90 + ch : 0x80 + ch, note, vel);
    last = t;
  }
  push(...vlq(0), 0xff, 0x2f, 0);
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  return Buffer.concat([Buffer.from('MTrk'), len, Buffer.from(data)]);
}
const N = { C3: 48, D3: 50, E3: 52, F3: 53, G3: 55, A3: 57, B3: 59, C4: 60, D4: 62, E4: 64, F4: 65, G4: 67, A4: 69, B4: 71, C5: 72, D5: 74, E5: 76, F5: 77, G5: 79, A5: 81, B5: 83, C6: 84, G2: 43, A2: 45, F2: 41, E2: 40, D2: 38, C2: 36 };
// chord progressions per section (root, quality)
const progA = [['C', 'maj'], ['G', 'maj'], ['Am', 'min'], ['F', 'maj']];
const progB = [['Dm', 'min'], ['G', 'maj'], ['C', 'maj'], ['F', 'maj'], ['Dm', 'min'], ['G', 'maj'], ['C', 'maj'], ['F', 'maj']];
const roots = { C: 48, G: 43, Am: 45, F: 41, Dm: 38 };
const chordTones = { maj: [0, 4, 7], min: [0, 3, 7] };
function buildSection(startBeat, chords, bars, leadPattern, bassPattern, padVel) {
  const ev = [];
  chords.forEach((ch, i) => {
    const bar = startBeat + i * 4;
    const root = roots[ch[0]];
    // pad: chord tones sustained whole bar
    for (const iv of chordTones[ch[1]]) { ev.push([tick(bar), 'on', 1, root + 12 + iv, padVel]); ev.push([tick(bar + 4), 'off', 1, root + 12 + iv, 0]); }
    // bass: root eighth pattern
    for (let e = 0; e < 8; e++) { const n = bassPattern[e] === '5' ? root + 7 : root; ev.push([tick(bar + e * 0.5), 'on', 2, n, 90]); ev.push([tick(bar + e * 0.5 + 0.45), 'off', 2, n, 0]); }
    // lead: pattern of scale degrees (semitone offsets from root+24)
    for (let e = 0; e < 8; e++) { const off = leadPattern[e]; if (off === null) continue; const n = root + 24 + off; ev.push([tick(bar + e * 0.5), 'on', 0, n, 100]); ev.push([tick(bar + e * 0.5 + 0.42), 'off', 0, n, 0]); }
  });
  return ev;
}
const leadA = [0, 4, 7, 12, 7, 4, 0, null];
const leadB = [0, 4, 7, 12, 15, 12, 7, 4];
const bassA = ['r', 'r', '5', 'r', 'r', '5', 'r', 'r'];
const bassB = ['r', '5', 'r', '5', 'r', '5', 'r', '5'];
const ev0 = [];
// program changes at 0
ev0.push([0, 'on', 0, 0, 0]); // placeholder removed below
const tracks = [];
// Build all events per channel track
const all = [];
all.push(...buildSection(0, [...progA, ...progA], 8, leadA, bassA, 55));
all.push(...buildSection(32, [...progB, ...progB], 16, leadB, bassB, 60));
all.push(...buildSection(96, [...progA, ...progA], 8, leadA, bassA, 50));
// drums: channel 9 (GM drum kit). Kick on beats, snare on 2/4, hats on eighths.
const drums = [];
for (let bar = 0; bar < 32; bar++) {
  const b = bar * 4;
  for (const beat of [0, 1, 2, 3]) drums.push([tick(b + beat), 'on', 9, 36, 110], [tick(b + beat + 0.2), 'off', 9, 36, 0]);
  for (const beat of [1, 3]) drums.push([tick(b + beat), 'on', 9, 38, 100], [tick(b + beat + 0.2), 'off', 9, 38, 0]);
  for (let e = 0; e < 8; e++) drums.push([tick(b + e * 0.5), 'on', 9, 42, e % 2 ? 70 : 90], [tick(b + e * 0.5 + 0.15), 'off', 9, 42, 0]);
}
// final sustained lead+bass on last eighth so loop tail RMS matches head
all.push([tick(127.5), 'on', 0, 41 + 24, 100], [tick(128), 'off', 0, 41 + 24, 0]);
all.push([tick(127.5), 'on', 2, 41, 90], [tick(128), 'off', 2, 41, 0]);
for (const iv of [0, 4, 7]) all.push([tick(127.5), 'on', 1, 41 + 12 + iv, 80], [tick(128), 'off', 1, 41 + 12 + iv, 0]);
// split by channel
const byCh = { 0: [], 1: [], 2: [], 9: [] };
for (const e of all) byCh[e[2]].push(e);
byCh[0].push([0, 'prog', 0, 81, 0]); // lead synth
byCh[1].push([0, 'prog', 1, 48, 0]); // string ensemble pad
byCh[2].push([0, 'prog', 2, 38, 0]); // synth bass
const header = Buffer.alloc(14); header.write('MThd', 0); header.writeUInt32BE(6, 4); header.writeUInt16BE(1, 8); header.writeUInt16BE(4, 10); header.writeUInt16BE(TPQ, 12);
const trks = [
  track(byCh[0].map(e => [e[0], e[1], 0, e[3], e[4]]), 'lead'),
  track(byCh[1].map(e => [e[0], e[1], 1, e[3], e[4]]), 'pad'),
  track(byCh[2].map(e => [e[0], e[1], 2, e[3], e[4]]), 'bass'),
  track(drums, 'drums'),
];
// program changes: prepend to each track via events? Use note 0 hack avoided: insert raw program change by rebuilding first event delta handling is complex; instead set programs via separate tracks is not possible. Accept default GS programs (Acoustic Grand / etc.) - document in README.
fs.writeFileSync('audio_src/phase_h/bgm_stage1.mid', Buffer.concat([header, ...trks]));
console.log('MIDI written, bars=32, duration~', (32 * 4 * 60 / BPM).toFixed(1), 's');
