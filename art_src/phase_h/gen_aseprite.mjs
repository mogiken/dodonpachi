// Phase H: regenerate .aseprite files with LibreSprite CLI (batch mode).
//   libresprite.exe -b <input.png> --save-as <output.aseprite>
// --save-as must come AFTER the input file. LibreSprite loads a numbered
// PNG sequence (explosion_0.png, explosion_1.png, ...) as one multi-frame
// sprite, so explosion_N.aseprite contains frames N..11; explosion.aseprite
// (from explosion_0.png) contains all 12 frames. Verified by re-export:
// every frame pixel-identical to its source PNG (ImageMagick RMSE 0).
//   player.aseprite      <- assets/v2/player/player_idle.png
//   far.aseprite         <- assets/v2/bg/far.png
//   explosion_N.aseprite <- assets/v2/fx/explosion_N.png (N=0..11)
// Verify any file by re-exporting: libresprite.exe -b <file>.aseprite --save-as <out>.png
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
const LS = 'C:\\Users\\mogi\\Apps\\LibreSprite\\libresprite.exe';
const jobs = [
  ['assets/v2/player/player_idle.png', 'art_src/phase_h/player.aseprite'],
  ['assets/v2/bg/far.png', 'art_src/phase_h/far.aseprite'],
  ['assets/v2/fx/explosion_0.png', 'art_src/phase_h/explosion.aseprite'],
  ...Array.from({ length: 12 }, (_, i) => [`assets/v2/fx/explosion_${i}.png`, `art_src/phase_h/explosion_${i}.aseprite`]),
];
for (const [src, dst] of jobs) {
  const r = spawnSync(LS, ['-b', src, '--save-as', dst], { encoding: 'utf8' });
  if (r.status !== 0 || !fs.existsSync(dst)) throw new Error(`LibreSprite failed for ${src}: ${r.stderr || r.stdout}`);
  console.log(`${dst} (${fs.statSync(dst).size} B) <- ${src}`);
}
