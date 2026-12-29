// Phase H: build bgm_stage1.mmpz (zip containing bgm_stage1.mmp) from bgm_stage1.mid.
// LMMS CLI --import opens a GUI and does not exit headlessly (verified 2026-12-29,
// 30s timeout, no file produced), so this script transcribes the MIDI notes into
// LMMS project XML instead. Format follows the documented LMMS 1.2.2 .mmp
// structure: <lmms-project><head bpm><song><trackcontainer><track>
// <instrumenttrack><instrument name="tripleoscillator"> + <pattern><note>.
// LMMS tick scale: 48 ticks per quarter note (192 per bar), MIDI TPQ=480,
// so lmms_pos = midi_tick / 10. Notes are real data from the MIDI file;
// instrument choice is a placeholder (tripleoscillator) -- the reproducible
// audio render remains MIDI + FluidSynth (see README.md).
import fs from 'node:fs';
import zlib from 'node:zlib';

const buf = fs.readFileSync('audio_src/phase_h/bgm_stage1.mid');
if (buf.toString('ascii', 0, 4) !== 'MThd') throw new Error('not a MIDI file');
const tpq = buf.readUInt16BE(12);
const nTracks = buf.readUInt16BE(10);
let off = 14;
const tracks = [];
for (let t = 0; t < nTracks; t++) {
  if (buf.toString('ascii', off, off + 4) !== 'MTrk') throw new Error('bad MTrk at ' + off);
  const len = buf.readUInt32BE(off + 4); off += 8;
  const end = off + len;
  let tick = 0, status = 0, name = 'track' + t;
  const notes = []; const open = new Map();
  const vlq = () => { let v = 0; while (true) { const b = buf[off++]; v = (v << 7) | (b & 0x7f); if (!(b & 0x80)) break; } return v; };
  while (off < end) {
    tick += vlq();
    let b = buf[off];
    if (b & 0x80) { status = b; off++; } else b = status;
    if (b === 0xff) {
      const type = buf[off++]; const l = vlq();
      if (type === 0x03) name = buf.toString('ascii', off, off + l);
      off += l;
    } else if (b === 0xfe) { off++; }
    else if (b >= 0x80 && b <= 0xef) {
      const ch = b & 0x0f, cmd = b & 0xf0;
      if (cmd === 0x90 || cmd === 0x80) {
        const note = buf[off++], vel = buf[off++];
        if (cmd === 0x90 && vel > 0) open.set(note, { tick, vel });
        else if (open.has(note)) { const s = open.get(note); notes.push({ key: note, pos: s.tick, len: tick - s.tick, vol: s.vel }); open.delete(note); }
      } else if (cmd === 0xc0 || cmd === 0xd0) off += 1;
      else off += 2;
    } else throw new Error('unexpected status ' + b);
  }
  tracks.push({ name, notes });
}
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const xml = ['<?xml version="1.0"?>', '<!DOCTYPE lmms-project>',
  '<lmms-project version="1.0" type="song" creator="LMMS" creatorversion="1.2.2">',
  '  <head bpm="140" mastervol="100" timesig_numerator="4" timesig_denominator="4" masterpitch="0"/>',
  '  <song>', '    <trackcontainer width="600" x="5" y="5" maximized="0" height="300" visible="1" type="song" minimized="0">'];
for (const tr of tracks) {
  const maxPos = tr.notes.reduce((m, n) => Math.max(m, n.pos + n.len), 0);
  xml.push(`      <track muted="0" type="0" name="${esc(tr.name)}" solo="0">`);
  xml.push('        <instrumenttrack pan="0" fxch="0" pitchrange="1" pitch="0" basenote="57" vol="100">');
  xml.push('          <instrument name="tripleoscillator">');
  xml.push('            <tripleoscillator vol0="100" vol1="0" vol2="0" wavetype0="0" wavetype1="0" wavetype2="0"/>');
  xml.push('          </instrument>');
  xml.push('          <fxchain numofeffects="0" enabled="0"/>');
  xml.push('        </instrumenttrack>');
  xml.push(`        <pattern steps="16" muted="0" type="0" name="${esc(tr.name)}" pos="0" len="${Math.round(maxPos / (tpq / 48))}">`);
  for (const n of tr.notes) {
    xml.push(`          <note pan="0" key="${n.key}" vol="${Math.round(n.vol * 100 / 127)}" pos="${Math.round(n.pos / (tpq / 48))}" len="${Math.max(1, Math.round(n.len / (tpq / 48)))}"/>`);
  }
  xml.push('        </pattern>', '      </track>');
}
xml.push('    </trackcontainer>', '  </song>', '</lmms-project>', '');
const data = Buffer.from(xml.join('\n'), 'utf8');
// Minimal stored ZIP (no compression) -- valid PK zip, single entry.
const crcTable = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; crcTable[n] = c >>> 0; }
const crc32 = b => { let c = 0xffffffff; for (const x of b) c = crcTable[(c ^ x) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const nameBuf = Buffer.from('bgm_stage1.mmp', 'ascii');
const local = Buffer.alloc(30); local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(20, 4);
local.writeUInt32LE(crc32(data), 14); local.writeUInt32LE(data.length, 18); local.writeUInt32LE(data.length, 22);
local.writeUInt16LE(nameBuf.length, 26);
const central = Buffer.alloc(46); central.writeUInt32LE(0x02014b50, 0); central.writeUInt16LE(20, 4); central.writeUInt16LE(20, 6);
central.writeUInt32LE(crc32(data), 16); central.writeUInt32LE(data.length, 20); central.writeUInt32LE(data.length, 24);
central.writeUInt16LE(nameBuf.length, 28);
const end = Buffer.alloc(22); end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(1, 8); end.writeUInt16LE(1, 10);
end.writeUInt32LE(central.length, 12); end.writeUInt32LE(local.length + nameBuf.length + data.length, 16);
fs.writeFileSync('audio_src/phase_h/bgm_stage1.mmpz', Buffer.concat([local, nameBuf, data, central, nameBuf, end]));
console.log(`mmpz written: ${tracks.map(t => `${t.name}=${t.notes.length} notes`).join(', ')}`);
