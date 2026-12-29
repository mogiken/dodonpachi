// Phase H Step 1: pixel sprites drawn dot-by-dot (no Canvas runtime, no Blender).
// Source of truth for assets/v2/{player,enemy,fx,bullets}. Regenerate: node art_src/phase_h/gen_sprites.mjs
import { Pix, savePNG } from './png.mjs';
import fs from 'node:fs';
const OUT = 'assets/v2';
const C = {
  outline: '#10182e', navy: '#1d2a4a', steel: '#2e4470', steelL: '#4a6a9e', steelXL: '#7fa3d0',
  white: '#ffffff', ice: '#cfe3f5', gray: '#8a94a6', grayD: '#3a4256', grayL: '#9aa8bd',
  orange: '#ff9a3c', yellow: '#ffd23c', cream: '#fff3c4', red: '#ff5a3c', pink: '#ff2e6e',
  pinkL: '#ff7ab8', pinkXL: '#ff9ecb', cyan: '#3ce8ff', cyanL: '#7ff3ff', cyanXL: '#e8ffff',
  green: '#3cb87a', greenL: '#8ae8b0', purple: '#6e3cb8', purpleL: '#9e6eff', lavender: '#e8d8ff',
  dark: '#1a2a3a', dark2: '#24384e', teal: '#2e8a6e',
};
// --- Player 48x64, drawn symmetric around x=24 ---
function drawPlayer(p, shear, flameDir) {
  const X = (x, y) => Math.round(x + shear * (y - 32) / 16);
  const S = (x, y, c) => p.set(X(x, y), y, c);
  const R = (x, y, w, h, c) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) S(x + i, y + j, c); };
  const L = (x0, y0, x1, y1, c) => { const dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let err = dx - dy, x = x0, y = y0; while (true) { S(x, y, c); if (x === x1 && y === y1) break; const e2 = 2 * err; if (e2 > -dy) { err -= dy; x += sx; } if (e2 < dx) { err += dx; y += sy; } } };
  // fuselage: nose -> widening body
  const halfW = y => y < 6 ? 1 + y : y < 14 ? 3 + (y - 6) * 0.6 : y < 30 ? 6 + (y - 14) * 0.35 : y < 48 ? 8 : 8 - (y - 48) * 0.5;
  for (let y = 0; y < 56; y++) { const hw = Math.max(1, Math.round(halfW(y))); for (let dx = -hw; dx <= hw; dx++) S(24 + dx, y, y < 10 ? C.steelL : y < 34 ? C.steel : C.navy); }
  // outline
  for (let y = 0; y < 56; y++) { const hw = Math.max(1, Math.round(halfW(y))); S(24 - hw, y, C.outline); S(24 + hw, y, C.outline); }
  S(24, 0, C.outline);
  // cockpit (light cyan, 3 tones, larger for readability)
  p.ellipse(X(24, 13), 13, 4, 7, C.cyan); p.ellipse(X(24, 12), 12, 3, 5, C.cyanL); S(X(24, 9), 9, C.cyanXL); S(X(24, 10), 10, C.cyanXL); S(X(24, 11), 11, C.cyanXL);
  // fuselage highlight (left edge) for depth + white rim light
  for (let y = 4; y < 48; y++) { const hw = Math.max(1, Math.round(halfW(y))); S(24 - hw + 1, y, C.steelXL); S(24 - hw + 2, y, C.white); }
  // nose stripe + panel lines
  for (let y = 2; y < 10; y++) S(24, y, C.white);
  L(18, 20, 30, 20, C.outline); L(18, 34, 30, 34, C.outline);
  // wings: swept, light top / dark underside, orange tips
  for (const s of [-1, 1]) {
    const tipX = 24 + s * 22, baseX = 24 + s * 7;
    for (let y = 30; y < 52; y++) { const t = (y - 30) / 22; const x0 = Math.round(baseX + (tipX - baseX) * t * 0.55), x1 = Math.round(baseX + (tipX - baseX) * t); for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) S(x, y, y < 40 ? C.steelL : C.navy); S(Math.min(x0, x1), y, C.outline); S(Math.max(x0, x1), y, C.outline); }
    for (let y = 48; y < 52; y++) { const t = (y - 30) / 22; const x1 = Math.round(baseX + (tipX - baseX) * t); S(x1, y, C.orange); }
    // wing light edge
    for (let y = 31; y < 44; y++) { const t = (y - 30) / 22; S(Math.round(baseX + (tipX - baseX) * t * 0.55), y, C.steelXL); }
  }
  // engines (bottom)
  R(20, 54, 3, 4, C.grayD); R(25, 54, 3, 4, C.grayD); R(21, 54, 1, 4, C.grayL); R(26, 54, 1, 4, C.grayL);
  // engine flames (direction by bank)
  const fx = flameDir === 0 ? 0 : flameDir;
  for (let i = 0; i < 6; i++) { const len = 6 - i; S(21 + fx * i, 58 + i, i < 2 ? C.yellow : C.orange); S(26 + fx * i, 58 + i, i < 2 ? C.yellow : C.orange); if (i < 3) { S(21 + fx * i, 58 + i, C.cream); S(26 + fx * i, 58 + i, C.cream); } }
  // tail fins
  for (const s of [-1, 1]) { L(24 + s * 6, 44, 24 + s * 10, 52, C.outline); L(24 + s * 6, 44, 24 + s * 9, 51, C.steelL); }
  // accent stripes
  for (let y = 16; y < 30; y++) { S(24 - 5, y, C.orange); S(24 + 5, y, C.orange); }
}
function playerFrame(name, shear, flameDir) { const p = new Pix(48, 64); drawPlayer(p, shear, flameDir); savePNG(`${OUT}/player/${name}.png`, p); }
playerFrame('player_idle', 0, 0);
for (let i = 0; i < 3; i++) { playerFrame(`player_bankL_${i}`, -(i + 1) * 0.9, -1); playerFrame(`player_bankR_${i}`, (i + 1) * 0.9, 1); }
// --- Enemy small 40x40 x4 (insectoid drone, wing flap + bank) ---
function drawEnemy(p, wingUp, bank) {
  const X = (x, y) => Math.round(x + bank * (y - 20) / 10);
  const S = (x, y, c) => p.set(X(x, y), y, c);
  const wy = wingUp ? 8 : 14;
  // body
  p.ellipse(X(20, 22), 22, 6, 10, C.purple); p.ellipse(X(20, 21), 21, 4, 7, C.purpleL);
  // head / eye
  p.ellipse(X(20, 12), 12, 4, 4, C.dark2); p.ellipse(X(20, 12), 12, 2, 2, C.red); S(20, 12, C.white);
  // wings (flap)
  for (const s of [-1, 1]) { const x0 = 20 + s * 5, x1 = 20 + s * 18; for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) { S(x, wy, C.teal); S(x, wy + 1, C.green); } S(x1, wy, C.outline); S(x1, wy + 1, C.outline); S(x0, wy, C.outline); }
  // legs / antennae
  for (const s of [-1, 1]) { p.line(X(20 + s * 4, 30), 30, X(20 + s * 8, 36), 36, C.outline); p.line(X(20, 8), 8, X(20 + s * 3, 3), 3, C.outline); S(X(20 + s * 3, 3), 3, C.yellow); }
  // belly light + outline
  p.ellipse(X(20, 26), 26, 3, 4, C.lavender);
  for (let y = 12; y <= 32; y++) { S(X(20 - 6, y), y, C.outline); S(X(20 + 6, y), y, C.outline); }
}
for (let i = 0; i < 4; i++) { console.log('enemy', i); const p = new Pix(40, 40); drawEnemy(p, i % 2 === 0, i === 2 ? -1 : i === 3 ? 1 : 0); savePNG(`${OUT}/enemy/small_${i}.png`, p); }
console.log('enemy done');
// --- Explosion 64x64 x12 ---
function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
for (let f = 0; f < 12; f++) {
  console.log('explosion', f);
  const p = new Pix(64, 64); const r = rng(1234 + f * 77); const t = f / 11;
  const R = 4 + t * 28;
  // progression: early fireball core, mid debris, late smoke + fading embers
  if (f >= 4) { p.ring(32, 32, R + 6, C.dark); p.ring(32, 32, R + 3, C.grayD); }
  if (f >= 8) { for (let k = 0; k < 14; k++) { const a = r() * Math.PI * 2, d = R + 8 + r() * 10; p.set(Math.round(32 + Math.cos(a) * d), Math.round(32 + Math.sin(a) * d), C.grayD); } }
  const coreR = f < 4 ? R : Math.max(2, R - f * 1.2);
  p.ring(32, 32, R, C.red); p.ring(32, 32, Math.max(2, R - 3), C.orange); p.ring(32, 32, Math.max(1, R - 6), C.yellow);
  p.ellipse(32, 32, Math.max(2, coreR - 4), Math.max(2, coreR - 4), C.cream);
  for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2 + r() * 0.4; const len = R + 4 + r() * 8; const x1 = Math.round(32 + Math.cos(a) * len), y1 = Math.round(32 + Math.sin(a) * len); p.line(32, 32, x1, y1, k % 2 ? C.orange : C.yellow); }
  const sparkN = f >= 10 ? 4 : 12;
  for (let k = 0; k < sparkN; k++) { const a = r() * Math.PI * 2, d = R + 6 + r() * 12; p.set(Math.round(32 + Math.cos(a) * d), Math.round(32 + Math.sin(a) * d), f >= 10 ? C.orange : C.white); }
  savePNG(`${OUT}/fx/explosion_${f}.png`, p);
}
fs.writeFileSync(`${OUT}/fx/explosion.json`, JSON.stringify({ frames: Array.from({ length: 12 }, (_, i) => `explosion_${i}.png`), size: 64, fps: 24 }, null, 2));
// --- Bullets ---
{ const p = new Pix(16, 16); p.ellipse(8, 8, 7, 7, C.pink); p.ellipse(8, 8, 5, 5, C.pinkL); p.ellipse(8, 8, 3, 3, C.pinkXL); p.set(8, 8, C.white); p.set(7, 7, C.white); savePNG(`${OUT}/bullets/orb.png`, p); }
{ const p = new Pix(12, 24); for (let y = 0; y < 24; y++) { const hw = y < 8 ? 1 + Math.floor(y / 3) : y < 16 ? 3 : 2 - Math.floor((y - 16) / 4); for (let dx = -hw; dx <= hw; dx++) p.set(6 + dx, y, y < 8 ? C.cyan : y < 16 ? C.cyanL : C.cyanXL); } p.set(6, 0, C.white); savePNG(`${OUT}/bullets/needle.png`, p); }
console.log('sprites done');
