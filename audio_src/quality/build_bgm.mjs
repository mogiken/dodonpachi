// node audio_src/quality/build_bgm.mjs [stage|boss] [--stems]
// Renders the songs, masters them, encodes assets/audio/<name>.mp3 and reports the measurements.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { SR, writeWav, readWav } from './lib/dsp.mjs';
import { CACHE } from './lib/soundfont.mjs';
import { mixSong, master } from './lib/mix.mjs';
import stage from './songs/stage.mjs';
import boss from './songs/boss.mjs';

const OUT = fileURLToPath(new URL('../../assets/audio/', import.meta.url));
const args = process.argv.slice(2), only = args.find(a => !a.startsWith('-'));
const MASTER_EQ = [['pk', 180, 0.8, 1], ['pk', 1500, 0.7, -1.2], ['hs', 5500, 0.7, 2.2]];
const CONFIG = {
  stage: {
    song: stage,
    mix: {
      drums: { kit: 16, kick: { f0: 200, f1: 52 }, snare: { f: 200 }, lv: { kick: -21, snare: -20.5, cym: -27, tom: -24 } },
      bass: { cut: 420, drive: 2.2 }, t60: 1.5,
      leadSynth: { voices: 5, detune: 13, spread: 0.8, a: 0.006, d: 0.3, s: 0.8, r: 0.1, cut: 3200, env: 3600, envD: 0.2, res: 0.12, vib: 0.22, glide: 0.018, pulse: 0.35 },
      lv: { bass: -20, guitar: -20, lead: -17.5, lead2: -22.5, brass: -23.5, strings: -25, pad: -23, bell: -19, arp: -27, seq: -24, hit: -23, fx: -26 },
    },
    master: { bands: MASTER_EQ },
  },
  boss: {
    song: boss,
    mix: {
      drums: { kit: 16, kick: { f0: 210, f1: 50, dec: 0.12 }, snare: { f: 188, body: 0.9 }, lv: { kick: -21, snare: -20, cym: -27, tom: -23 }, plate: 0.9 },
      bass: { cut: 380, drive: 2.8, env: 2200 }, t60: 1.7, synthBias: -1,
      leadSynth: { voices: 5, detune: 15, spread: 0.8, a: 0.005, d: 0.25, s: 0.8, r: 0.09, cut: 3000, env: 4200, envD: 0.18, res: 0.18, vib: 0.28, glide: 0.022 },
      lv: { bass: -20, guitar: -19.5, lead: -17.5, lead2: -22.5, brass: -24, strings: -25, choir: -23, organ: -24, seq: -23.5, hit: -23, fx: -26 },
    },
    master: { bands: MASTER_EQ },
  },
};
fs.mkdirSync(OUT, { recursive: true });
for (const [id, c] of Object.entries(CONFIG)) {
  if (only && only !== id) continue;
  const song = c.song(); console.log(id, JSON.stringify(song.lint()));
  const { mix, stems } = mixSong(song, c.mix, console.log), m = master(mix, c.master);
  console.log(`  master ${m.lufs.toFixed(2)} LUFS, true peak ${m.tp.toFixed(2)} dBTP, glue ${m.glue.toFixed(1)} dB, limiter ${m.red.toFixed(1)} dB`);
  const n = m.out.L.length, f = Math.round(0.3 * SR); for (const ch of [m.out.L, m.out.R]) for (let i = 0; i < f; i++) ch[n - 1 - i] *= i / f; // after loopEnd, never heard
  const wav = path.join(CACHE, song.name + '.wav'), mp3 = path.join(OUT, song.name + '.mp3');
  writeWav(wav, m.out, { bits: 32 });
  if (args.includes('--stems')) for (const [k, s] of Object.entries(stems)) writeWav(path.join(CACHE, `${song.name}.${k}.wav`), s, { bits: 32 });
  execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', wav, '-c:a', 'libmp3lame', '-b:a', '192k', '-compression_level', '0', '-map_metadata', '-1', '-metadata', `title=${song.name}`, '-metadata', 'comment=Original composition for TIDEBREAK', mp3]);
  console.log(`  ${mp3} ${(fs.statSync(mp3).size / 1e6).toFixed(2)} MB, loopStart ${song.loopStart}, loopEnd ${song.loopEnd}`);
}
