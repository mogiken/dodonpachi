// Phase H Step 2: 4-layer night harbor background, dot-drawn, tileable vertically.
// far.png 480x640 (sky gradient + moon + distant skyline), sea_tile.png 480x256 (tileable both axes),
// mid_a.png / mid_b.png 480x1280 (transparent, 2 screens of waterfront structures, top==bottom seam),
// fg_a.png 480x640 (transparent piers + fog, tileable vertically).
import { Pix, savePNG } from './png.mjs';
import fs from 'node:fs';
const OUT = 'assets/v2/bg';
function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
const SKY = ['#0a1226', '#0d1830', '#12203c', '#162a48', '#1a3452', '#1e3c5c', '#244a66', '#2a5670'];
// far: vertical gradient + stars + moon + distant skyline silhouette
{ const p = new Pix(480, 640); const r = rng(42);
  for (let y = 0; y < 640; y++) { const c = SKY[Math.min(7, Math.floor(y / 90))]; for (let x = 0; x < 480; x++) p.set(x, y, c); }
  for (let i = 0; i < 220; i++) { const x = Math.floor(r() * 480), y = Math.floor(r() * 380); p.set(x, y, r() > 0.7 ? '#ffffff' : '#cfe3f5'); }
  // moon: pale disc + halo at top-right
  p.ellipse(400, 70, 18, 18, '#e8ffff'); p.ellipse(400, 70, 14, 14, '#ffffff'); p.ellipse(396, 66, 3, 3, '#cfe3f5');
  for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; p.set(Math.round(400 + Math.cos(a) * 24), Math.round(70 + Math.sin(a) * 24), '#7fa3d0'); }
  // distant skyline: dark blocks along bottom with lit windows
  let x = 0; while (x < 480) { const w = 28 + Math.floor(r() * 40), h = 28 + Math.floor(r() * 38); p.rect(x, 640 - h, w, h, '#10182e'); for (let wy = 640 - h + 5; wy < 634; wy += 6) for (let wx = x + 4; wx < x + w - 4; wx += 6) if (r() > 0.35) p.set(wx, wy, r() > 0.5 ? '#ffd23c' : '#ff9a3c'); x += w + 10 + Math.floor(r() * 18); }
  for (let x = 0; x < 480; x++) { const s = x * 4, d = (639 * 480 + x) * 4; for (let k = 0; k < 4; k++) p.data[d + k] = p.data[s + k]; }
  savePNG(`${OUT}/far.png`, p); }
// sea tile 480x256, tileable both axes: horizontal wave streaks on a vertical gradient
{ const p = new Pix(480, 256); const r = rng(7);
  for (let y = 0; y < 256; y++) { const c = y < 85 ? '#12203c' : y < 170 ? '#162a48' : '#1e3c5c'; for (let x = 0; x < 480; x++) p.set(x, y, c); }
  // wave crests: long horizontal runs, one row every ~9px, gaps so water reads between them
  for (let row = 0; row < 28; row++) { const y = Math.floor((row * 256) / 28); let x = Math.floor(r() * 30); while (x < 480) { const len = 24 + Math.floor(r() * 55); for (let k = 0; k < len && x + k < 480; k++) p.set(x + k, y, row % 3 === 0 ? '#4a6a9e' : '#2a5670'); x += len + 14 + Math.floor(r() * 22); } }
  // moonlight path: brighter column near x=400
  for (let y = 0; y < 256; y++) for (let dx = -6; dx <= 6; dx++) if (r() > 0.4) p.set(400 + dx, y, '#7fa3d0');
  for (let i = 0; i < 120; i++) { const x = Math.floor(r() * 480), y = Math.floor(r() * 256); for (const dx of [-480, 0, 480]) for (const dy of [-256, 0, 256]) p.set(x + dx, y + dy, '#7fa3d0'); }
  for (let i = 0; i < 30; i++) { const x = Math.floor(r() * 480), y = Math.floor(r() * 256); for (const dx of [-480, 0, 480]) for (const dy of [-256, 0, 256]) p.set(x + dx, y + dy, '#ffd23c'); }
  for (let x = 0; x < 480; x++) { const s = x * 4, d = (255 * 480 + x) * 4; for (let k = 0; k < 4; k++) p.data[d + k] = p.data[s + k]; }
  for (let y = 0; y < 256; y++) { const s = (y * 480) * 4, d = (y * 480 + 479) * 4; for (let k = 0; k < 4; k++) p.data[d + k] = p.data[s + k]; }
  savePNG(`${OUT}/sea_tile.png`, p); }
// mid structures: transparent base, buildings sit on a pier line at each screen bottom,
// with gaps so the sea shows between them. Varied facade tones + lit windows + roofs.
const FACADES = ['#1d2a4a', '#24384e', '#2e4470', '#162a48', '#3a4256'];
function building(p, x, y, w, h, r) {
  const base = FACADES[Math.floor(r() * FACADES.length)];
  p.rect(x, y, w, h, base);
  // facade shading: left light edge, right dark edge, roof cap
  p.rect(x, y, 2, h, '#4a6a9e'); p.rect(x + w - 2, y, 2, h, '#10182e');
  p.rect(x, y, w, 3, '#10182e'); p.rect(x, y + h - 2, w, 2, '#10182e');
  // windows: bright 2px lit cells, dense enough to read as a lit facade
  for (let wy = y + 6; wy < y + h - 4; wy += 6) for (let wx = x + 5; wx < x + w - 4; wx += 6) if (r() > 0.35) { const c = r() > 0.55 ? '#ffd23c' : '#ff9a3c'; p.set(wx, wy, c); p.set(wx + 1, wy, c); }
  // roof detail: antenna or beacon
  if (r() > 0.5) { p.rect(x + Math.floor(w / 2) - 1, y - 7, 2, 7, '#10182e'); p.set(x + Math.floor(w / 2), y - 8, '#ff2e6e'); }
  else { p.rect(x + 4, y - 3, w - 8, 3, '#3a4256'); }
}
function container(p, x, y, w, r) {
  const cols = ['#ff9a3c', '#3cb87a', '#6e3cb8', '#ff5a3c', '#2e8a6e'];
  p.rect(x, y, w, 14, cols[Math.floor(r() * cols.length)]);
  p.rect(x, y, w, 2, '#10182e'); p.rect(x, y + 12, w, 2, '#10182e');
  for (let dx = 4; dx < w - 2; dx += 6) p.rect(x + dx, y + 2, 1, 10, '#10182e');
}
function midLayer(name, seed) {
  const p = new Pix(480, 1280); const r = rng(seed);
  for (let i = 3; i < p.data.length; i += 4) p.data[i] = 0; // transparent base
  for (const y1 of [640, 1280]) {
    // dashed pier deck: segments with gaps, not a full-width black band
    let px = 0; while (px < 480) { const seg = 30 + Math.floor(r() * 40); p.rect(px, y1 - 8, seg, 8, '#10182e'); p.rect(px, y1 - 8, seg, 2, '#3a4256'); px += seg + 22 + Math.floor(r() * 30); }
    // low buildings with wide gaps (sea visible between)
    let x = 8 + Math.floor(r() * 20);
    while (x < 440) { const w = 36 + Math.floor(r() * 34), h = 50 + Math.floor(r() * 60); building(p, x, y1 - 8 - h, w, h, r); x += w + 30 + Math.floor(r() * 40); }
    // containers on the pier, sparse
    let cx = 10; while (cx < 430) { if (r() > 0.6) container(p, cx, y1 - 22, 30 + Math.floor(r() * 22), r); cx += 60 + Math.floor(r() * 40); }
    // crane (shorter)
    const crx = 60 + Math.floor(r() * 300); p.rect(crx, y1 - 150, 4, 142, '#3a4256'); p.rect(crx - 60, y1 - 150, 120, 4, '#3a4256'); p.rect(crx - 60, y1 - 150, 4, 30, '#3a4256'); p.set(crx - 60, y1 - 120, '#ff2e6e'); p.rect(crx + 26, y1 - 150, 3, 22, '#10182e');
    // smokestack + smoke (shorter)
    const sx = 120 + Math.floor(r() * 240); p.rect(sx, y1 - 120, 12, 112, '#24384e'); p.rect(sx, y1 - 120, 12, 4, '#10182e');
    for (let i = 0; i < 8; i++) p.set(sx + 6 + Math.floor(r() * 8) - 4, y1 - 126 - i * 7, '#4a6a9e');
    // tank (smaller)
    const tx = 200 + Math.floor(r() * 180); p.ellipse(tx, y1 - 32, 20, 24, '#2e4470'); p.ellipse(tx, y1 - 32, 14, 18, '#4a6a9e'); p.rect(tx - 14, y1 - 56, 28, 3, '#10182e');
  }
  // seam guarantee: last row == first row (both transparent)
  for (let x = 0; x < 480; x++) { const s = x * 4, d = (1279 * 480 + x) * 4; for (let k = 0; k < 4; k++) p.data[d + k] = p.data[s + k]; }
  savePNG(`${OUT}/${name}.png`, p);
}
midLayer('mid_a', 11);
midLayer('mid_b', 23);
// fg: dark silhouette piers + fog streaks, transparent base, tileable vertically
{ const p = new Pix(480, 640); const r = rng(99);
  for (let i = 3; i < p.data.length; i += 4) p.data[i] = 0;
  // sparse low piers only: thin silhouettes with wide gaps, so fg never dominates
  let x = 0; while (x < 480) { const w = 24 + Math.floor(r() * 24), h = 10 + Math.floor(r() * 14); p.rect(x, 640 - h, w, h, '#10182e'); p.rect(x, 640 - h, w, 2, '#1d2a4a'); if (r() > 0.5) p.set(x + Math.floor(w / 2), 640 - h - 1, '#ff2e6e'); x += w + 60 + Math.floor(r() * 80); }
  // fog streaks: few, thin, wrapped vertically
  for (let i = 0; i < 6; i++) { const y = Math.floor(r() * 640), x0 = Math.floor(r() * 300), len = 40 + Math.floor(r() * 60); for (let k = 0; k < len; k++) for (const dy of [-640, 0, 640]) p.set(x0 + k, y + dy, '#1d2a4a'); }
  for (let x = 0; x < 480; x++) { const s = x * 4, d = (639 * 480 + x) * 4; for (let k = 0; k < 4; k++) p.data[d + k] = p.data[s + k]; }
  savePNG(`${OUT}/fg_a.png`, p); }
console.log('bg done');
