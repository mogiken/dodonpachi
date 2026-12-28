// Phase H Step 2: 4-layer night harbor background, dot-drawn, tileable vertically.
// far.png 480x640 (sky gradient + distant lights), sea_tile.png 480x256 (tileable both axes),
// mid_a.png / mid_b.png 480x1280 (2 screens, top==bottom seam), fg_a.png 480x640 (tileable vertically).
import { Pix, savePNG } from './png.mjs';
import fs from 'node:fs';
const OUT = 'assets/v2/bg';
function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
const SKY = ['#0a1226', '#0d1830', '#12203c', '#162a48', '#1a3452', '#1e3c5c', '#244a66', '#2a5670'];
// far: vertical gradient + stars + distant glow + cloud bands (not ellipse repeats)
{ const p = new Pix(480, 640); const r = rng(42);
  for (let y = 0; y < 640; y++) { const c = SKY[Math.min(7, Math.floor(y / 90))]; for (let x = 0; x < 480; x++) p.set(x, y, c); }
  for (let i = 0; i < 220; i++) { const x = Math.floor(r() * 480), y = Math.floor(r() * 380); p.set(x, y, r() > 0.7 ? '#ffffff' : '#cfe3f5'); }
  // distant city glow band + window lights (deterministic, varied)
  for (let x = 0; x < 480; x++) { p.set(x, 470, '#244a66'); p.set(x, 471, '#2a5670'); }
  for (let i = 0; i < 90; i++) { const x = Math.floor(r() * 480), y = 440 + Math.floor(r() * 30); p.set(x, y, r() > 0.5 ? '#ffd23c' : '#ff9a3c'); }
  // cloud streaks: horizontal broken bands
  for (let b = 0; b < 6; b++) { const y = 60 + b * 55 + Math.floor(r() * 20); let x = Math.floor(r() * 120); while (x < 480) { const len = 30 + Math.floor(r() * 70); for (let i = 0; i < len && x + i < 480; i++) p.set(x + i, y, '#162a48'); x += len + 20 + Math.floor(r() * 40); } }
  for (let x = 0; x < 480; x++) { const s = x * 4, d = (639 * 480 + x) * 4; for (let k = 0; k < 4; k++) p.data[d + k] = p.data[s + k]; }
  savePNG(`${OUT}/far.png`, p); }
// sea tile 480x256, tileable both axes: waves drawn with wrap-aware sine + foam dots
{ const p = new Pix(480, 256); const r = rng(7);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 480; x++) {
    const w = Math.sin(2 * Math.PI * (2 * x / 480 + 3 * y / 256)) + Math.sin(2 * Math.PI * (3 * x / 480 - 2 * y / 256));
    p.set(x, y, w > 0.9 ? '#2a5670' : w > 0.3 ? '#1e3c5c' : w > -0.5 ? '#162a48' : '#12203c');
  }
  // foam / reflections (wrap both axes)
  for (let i = 0; i < 160; i++) { const x = Math.floor(r() * 480), y = Math.floor(r() * 256); for (const dx of [-480, 0, 480]) for (const dy of [-256, 0, 256]) p.set(x + dx, y + dy, '#7fa3d0'); }
  for (let i = 0; i < 40; i++) { const x = Math.floor(r() * 480), y = Math.floor(r() * 256); for (const dx of [-480, 0, 480]) for (const dy of [-256, 0, 256]) p.set(x + dx, y + dy, '#ffd23c'); }
  // seam: last row == first row, last col == first col
  for (let x = 0; x < 480; x++) { const s = x * 4, d = (255 * 480 + x) * 4; for (let k = 0; k < 4; k++) p.data[d + k] = p.data[s + k]; }
  for (let y = 0; y < 256; y++) { const s = (y * 480) * 4, d = (y * 480 + 479) * 4; for (let k = 0; k < 4; k++) p.data[d + k] = p.data[s + k]; }
  savePNG(`${OUT}/sea_tile.png`, p); }
// mid structures: helper to draw a building block with windows, crane, stack, tank
function building(p, x, y, w, h, r, base) {
  p.rect(x, y, w, h, base); p.rect(x, y, w, 2, '#10182e'); p.rect(x, y + h - 2, w, 2, '#10182e');
  p.rect(x, y, 2, h, '#10182e'); p.rect(x + w - 2, y, 2, h, '#10182e');
  for (let wy = y + 4; wy < y + h - 4; wy += 6) for (let wx = x + 4; wx < x + w - 4; wx += 6) if (r() > 0.45) p.set(wx, wy, r() > 0.6 ? '#ffd23c' : '#ff9a3c');
  p.rect(x + Math.floor(w / 2) - 1, y - 6, 2, 6, '#10182e'); // antenna
  p.set(x + Math.floor(w / 2), y - 7, '#ff2e6e');
}
function midLayer(name, seed, base) {
  const p = new Pix(480, 1280); const r = rng(seed);
  // base ground band (bottom 120px) + structures rising from it; top rows = sky (same as far top) for seam
  for (let y = 0; y < 1280; y++) for (let x = 0; x < 480; x++) p.set(x, y, y < 60 ? '#0d1830' : '#12203c');
  // two screens of structures: screen A y 200..640, screen B y 840..1280 (top of B mirrors A start for seam)
  const screens = [[200, 640], [840, 1280]];
  for (const [y0, y1] of screens) {
    let x = 0;
    while (x < 460) { const w = 50 + Math.floor(r() * 70), h = 90 + Math.floor(r() * 130); building(p, x, y1 - h, w, h, r, base); x += w + 8 + Math.floor(r() * 20); }
    // crane
    const cx = 60 + Math.floor(r() * 300); p.rect(cx, y1 - 210, 4, 210, '#3a4256'); p.rect(cx - 60, y1 - 210, 120, 4, '#3a4256'); p.rect(cx - 60, y1 - 210, 4, 30, '#3a4256'); p.set(cx - 60, y1 - 180, '#ff2e6e');
    // smokestack with smoke dots
    const sx = 120 + Math.floor(r() * 240); p.rect(sx, y1 - 170, 14, 170, '#24384e'); p.rect(sx, y1 - 170, 14, 4, '#10182e');
    for (let i = 0; i < 12; i++) p.set(sx + 7 + Math.floor(r() * 8) - 4, y1 - 175 - i * 6, '#2e4470');
    // tank
    const tx = 200 + Math.floor(r() * 180); p.ellipse(tx, y1 - 30, 26, 30, '#2e4470'); p.ellipse(tx, y1 - 30, 20, 24, '#4a6a9e');
  }
  // seam guarantee: last row == first row
  for (let x = 0; x < 480; x++) { const s = x * 4, d = (1279 * 480 + x) * 4; for (let k = 0; k < 4; k++) p.data[d + k] = p.data[s + k]; }
  savePNG(`${OUT}/${name}.png`, p);
}
midLayer('mid_a', 11, '#1d2a4a');
midLayer('mid_b', 23, '#24384e');
// fg: dark silhouette piers + fog streaks, tileable vertically (top==bottom)
// transparent base so it overlays (not covers) the layers below
{ const p = new Pix(480, 640); const r = rng(99);
  for (let i = 3; i < p.data.length; i += 4) p.data[i] = 0; // transparent
  // pier silhouettes from bottom, varied heights
  let x = 0; while (x < 480) { const w = 40 + Math.floor(r() * 60), h = 60 + Math.floor(r() * 120); p.rect(x, 640 - h, w, h, '#10182e'); p.rect(x, 640 - h, w, 2, '#1d2a4a'); x += w + 10 + Math.floor(r() * 30); }
  // fog streaks (wrap vertically: draw at y and y-640/y+640)
  for (let i = 0; i < 14; i++) { const y = Math.floor(r() * 640), len = 80 + Math.floor(r() * 120); for (let k = 0; k < len; k++) for (const dy of [-640, 0, 640]) p.set(Math.floor(r() * 480) % 480, y + dy, '#1d2a4a'); }
  // seam: last row == first row
  for (let x = 0; x < 480; x++) { const s = x * 4, d = (639 * 480 + x) * 4; for (let k = 0; k < 4; k++) p.data[d + k] = p.data[s + k]; }
  savePNG(`${OUT}/fg_a.png`, p); }
console.log('bg done');
