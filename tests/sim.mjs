// Headless, deterministic playthrough of the real game code (src/*.js, including the run.js loop).
// Measures density and proves a survivable path: the "dodge" pilot plays through the normal input
// state with hit detection on, never bombs, and cannot see a bullet until it is REACT frames old.
// Usage: node tests/sim.mjs [--pilot dodge|idle] [--seeds N] [--react FRAMES] [--root DIR] [--check]
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const HERE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FILES = ['score', 'stage1', 'enemies', 'boss', 'combat', 'run'];
const W = 480, H = 640, FRAME = 1 / 60;
export const SECTIONS = [['sea', 0, 15], ['pipe', 15, 32], ['midboss', 32, 48], ['reservoir', 48, 66], ['flood', 66, 86], ['final', 86, 96]];

function mulberry32(seed) {
  return () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export function loadGame(root = HERE, seed = 1) {
  const vec = () => ({ x: 0, y: 0, z: 0, set(x, y, z) { this.x = x; this.y = y; this.z = z; }, copy() {} });
  const sprite = () => ({ position: vec(), scale: vec(), rotation: { z: 0 }, material: { opacity: 1, color: { setScalar() {} }, clone() { return this; } }, userData: {}, visible: true });
  const texture = () => ({ offset: { x: 0, y: 0 } });
  const els = new Map();
  const el = id => { if (!els.has(id)) els.set(id, { textContent: '', dataset: {}, style: {}, classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, querySelector: () => ({ innerHTML: '', textContent: '' }) }); return els.get(id); };
  const clock = { now: 0, frame: null };
  const bg = { A: sprite(), B: sprite() };
  const noop = () => {};
  const g = {
    console, setTimeout: () => 0, clearTimeout: noop,
    performance: { now: () => clock.now }, requestAnimationFrame: fn => { clock.frame = fn; },
    document: { body: { classList: { add: noop, remove: noop } } }, localStorage: { getItem: () => null, setItem: noop },
    W, H, $: el, V: vec, clamp: (v, a, b) => Math.max(a, Math.min(b, v)), scene: { add: noop, remove: noop },
    blenderSprite: sprite, acquireSprite: sprite, releaseSprite: noop,
    spriteMat: () => ({}), spriteMatAdditive: () => ({}), tex: () => ({}), keyedTex: () => ({}),
    setEnemyVariant: noop, setPlayerBank: noop, updateStreaks: noop, updateBgModule: noop, drawFx: noop,
    makeWorldShadow: sprite, updateWorldShadow: noop, removeWorldShadow: noop,
    seaTex: texture(), sprayTex: texture(), fogTex: texture(), shoreL: sprite(), shoreR: sprite(),
    bgMesh: k => bg[k], bgSpeed: () => 32, camera: { position: vec() }, renderer: { render: noop },
    audio: noop, startBGM: noop, stopBGM: noop, se: noop, canvas: { getBoundingClientRect: () => ({ width: W, height: H }) },
    keys: {}, touchActive: false, touchBaseX: 0, touchBaseY: 0, touchStartX: 0, touchStartY: 0, curX: 0, curY: 0, bombHeld: false,
    state: 'title', paused: false, stageT: 0, time: 0, score: 0, chain: 0, chainTimer: 0, maxChain: 0, mult: 1, graze: 0, kills: 0, deaths: 0, lives: 3, bombs: 2, maxBombs: 3,
    shotT: 0, shake: 0, finishT: 0, bossPhase: 0, bossPhaseT: 0, bossTrans: 0, bossActive: false, midActive: false, midT: 0, debugInv: false, warned: false, bombCd: 0, breakthrough: false,
    spawned: 0, hitStopT: 0, powerLv: 1, laserHitY: H, laserActive: false, finishSlowT: 0, finishExplodeN: 0, finishNextExp: 0, finishFlashDone: false, p1GuideT: 0, p1GuideC: 0,
    bgFadeT: 0, bgFadeOut: false, bgModuleName: '', bgPending: '', bgActive: 'A', optionMeshes: [], optionOffsets: [{ dx: -34, dy: -6 }, { dx: 34, dy: -6 }], laserOuter: null, laserInner: null, laserFlare: null,
    player: { x: W / 2, y: -40, alive: true, inv: 0, respawn: 0, focus: false, mesh: null, hitRing: null, hitCore: null },
  };
  for (const n of ['Small', 'Turret', 'Interceptor', 'Boss', 'Mid', 'Orb', 'OrbBlue', 'Ring', 'Big', 'Needle', 'Bee', 'Pickup', 'Star']) g['draw' + n] = noop;
  g.window = g;
  vm.createContext(g);
  vm.runInContext('Math', g).random = mulberry32(seed);
  for (const f of FILES) vm.runInContext(fs.readFileSync(path.join(root, 'src', f + '.js'), 'utf8'), g, { filename: f });
  g.advance = () => { clock.now += 1000 * FRAME + 1e-6; const fn = clock.frame; fn(clock.now); };
  return g;
}

// --- pilot: space-time search over the bullets it can see ---
const CELL = 4, GW = W / CELL, GH = H / CELL, MACRO = 6, SUB = 2, LAYERS = 9;
const DIRS = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [.7071, .7071], [-.7071, .7071], [.7071, -.7071], [-.7071, -.7071]];
const KEY = { '1,0': ['arrowright'], '-1,0': ['arrowleft'], '0,1': ['arrowup'], '0,-1': ['arrowdown'] };
function danger(g, react, pad) {
  const fields = [];
  const seen = g.ebullets.filter(b => b.age >= react * FRAME).map(b => ({ x: b.x, y: b.y, dx: b.dx, dy: b.dy, turn: b.turn || 0, r: 4 + b.hitR + pad }));
  const dt = SUB * FRAME;
  for (let s = 0; s < LAYERS * MACRO / SUB; s++) {
    const f = new Uint8Array(GW * GH);
    for (const b of seen) {
      if (b.turn) { const c = Math.cos(b.turn * dt), n = Math.sin(b.turn * dt), x = b.dx * c - b.dy * n; b.dy = b.dx * n + b.dy * c; b.dx = x; }
      b.x += b.dx * dt; b.y += b.dy * dt;
      const soft = b.r + 9, x0 = Math.max(0, Math.ceil((b.x - soft) / CELL)), x1 = Math.min(GW - 1, Math.floor((b.x + soft) / CELL)), y0 = Math.max(0, Math.ceil((b.y - soft) / CELL)), y1 = Math.min(GH - 1, Math.floor((b.y + soft) / CELL));
      for (let gy = y0; gy <= y1; gy++) for (let gx = x0; gx <= x1; gx++) {
        const d = Math.hypot(gx * CELL - b.x, gy * CELL - b.y), v = d < b.r ? 200 : d < soft ? 1 : 0;
        if (v > f[gy * GW + gx]) f[gy * GW + gx] = v;
      }
    }
    fields.push(f);
  }
  return fields;
}
function pickTarget(g) {
  const p = g.player; let best = null, bestV = -1e9;
  for (const e of g.enemies) {
    if (e.dead || e.wreckT > 0 || e.y < p.y + 60 || e.y > H + 10 || e.x < 0 || e.x > W) continue;
    const big = e.maxHp >= 100, v = (big ? 120 : 0) - Math.abs(e.x - p.x) * 0.7 - (e.y - p.y) * 0.1 + (e.part === 'left' || e.part === 'right' ? 90 : 0);
    if (v > bestV) { bestV = v; best = e; }
  }
  return best;
}
function dodge(g, react) {
  const p = g.player, target = pickTarget(g), goalX = target ? Math.max(40, Math.min(W - 40, target.x)) : W / 2, goalY = 110;
  const wantLaser = !!target && target.maxHp >= 100 && Math.abs(target.x - p.x) < target.r;
  const drops = g.pickups.filter(k => k.kind === 'power' && k.y > 40 && k.y < 260);
  const gx = drops.length ? drops[0].x : goalX, gy = drops.length ? Math.max(50, Math.min(220, drops[0].y)) : goalY;
  for (const pad of [3, 1, 0]) {
    const fields = danger(g, react, pad);
    let layer = new Map([[-1, { x: p.x, y: p.y, c: 0, first: null }]]);
    for (let l = 0; l < LAYERS; l++) {
      const next = new Map();
      for (const s of layer.values()) for (const d of DIRS) for (const slow of l === 0 || d !== DIRS[0] ? [false, true] : [wantLaser]) {
        const spd = slow ? 135 : 300; let x = s.x, y = s.y, c = s.c, hit = false;
        for (let k = 0; k < MACRO / SUB; k++) {
          x = Math.max(20, Math.min(W - 20, x + d[0] * spd * SUB * FRAME)); y = Math.max(20, Math.min(H - 20, y + d[1] * spd * SUB * FRAME));
          const v = fields[l * MACRO / SUB + k][Math.round(y / CELL) * GW + Math.round(x / CELL)];
          if (v === 200) { hit = true; break; } c += v * 3;
        }
        if (hit) continue;
        c += Math.abs(x - gx) * 0.012 + Math.abs(y - gy) * 0.016 + (slow === wantLaser ? 0 : 0.25) + (d === DIRS[0] ? 0 : 0.05);
        const key = Math.round(x / 6) * 1000 + Math.round(y / 6), old = next.get(key);
        if (!old || c < old.c) next.set(key, { x, y, c, first: s.first || { d, slow } });
      }
      if (!next.size) { layer = null; break; }
      layer = next.size > 420 ? new Map([...next].sort((a, b) => a[1].c - b[1].c).slice(0, 420)) : next;
    }
    if (layer) { let best = null; for (const s of layer.values()) if (!best || s.c < best.c) best = s; return best.first; }
  }
  return { d: DIRS[0], slow: true };
}
function press(g, act) {
  for (const k in g.keys) g.keys[k] = false;
  const sx = Math.sign(act.d[0]), sy = Math.sign(act.d[1]);
  for (const k of [...(KEY[`${sx},0`] || []), ...(KEY[`0,${sy}`] || [])]) g.keys[k] = true;
  g.player.focus = act.slow;
}

const onScreen = o => o.x >= 0 && o.x <= W && o.y >= 0 && o.y <= H;
export function play({ root = HERE, seed = 1, pilot = 'dodge', react = 12, maxSeconds = 220 } = {}) {
  const g = loadGame(root, seed);
  g.startGame(); g.debugInv = pilot === 'idle';
  const sec = Object.fromEntries([...SECTIONS.map(s => s[0]), 'boss1', 'boss2', 'boss3'].map(n => [n, { enemies: 0, bullets: 0, sumE: 0, sumB: 0, frames: 0, deaths: 0, maxChain: 0 }]));
  const r = { seed, pilot, sec, peakEnemies: 0, peakBullets: 0, peakEnemiesT: 0, peakBulletsT: 0, peakSprites: 0, deadAir: 0, deathLog: [], curve: [] };
  let gap = 0, deaths = 0, n = 0, act = { d: DIRS[0], slow: false };
  for (; n < maxSeconds * 60; n++) {
    if (pilot === 'dodge' && (g.state === 'stage' || g.state === 'boss') && n % MACRO === 0) { act = g.player.alive ? dodge(g, react) : act; press(g, act); }
    g.advance();
    if (g.state === 'finish' || g.state === 'result') break;
    if (g.state !== 'stage' && g.state !== 'boss') continue;
    const e = g.enemies.filter(x => !x.dead && onScreen(x)).length, b = g.ebullets.filter(onScreen).length;
    const sprites = g.enemies.length * 2 + g.ebullets.length + g.bullets.length + g.particles.length + g.stars.length + g.pickups.length;
    const t = g.stageT, name = g.state === 'boss' ? 'boss' + (g.bossPhase + 1) : (SECTIONS.find(s => t >= s[1] && t < s[2]) || [null])[0];
    if (e > r.peakEnemies) { r.peakEnemies = e; r.peakEnemiesT = t; } if (b > r.peakBullets) { r.peakBullets = b; r.peakBulletsT = t; }
    r.peakSprites = Math.max(r.peakSprites, sprites);
    if (g.state === 'stage' && t > 3 && t < 94) { gap = e ? 0 : gap + FRAME; r.deadAir = Math.max(r.deadAir, gap); }
    if (name) { const s = sec[name]; s.enemies = Math.max(s.enemies, e); s.bullets = Math.max(s.bullets, b); s.sumE += e; s.sumB += b; s.frames++; s.maxChain = Math.max(s.maxChain, g.chain); if (g.deaths > deaths) s.deaths++; }
    if (g.deaths > deaths) { deaths = g.deaths; r.deathLog.push(`${name || 'gate'}@${t.toFixed(1)}`); if (g.lives < 2) g.lives = 2; }
  }
  return Object.assign(r, { end: g.state, cleared: g.state === 'finish' && !g.breakthrough, time: +g.stageT.toFixed(1), deaths, bombs: g.bombs, score: g.score, kills: g.kills, spawned: g.spawned, maxChain: g.maxChain, graze: g.graze });
}

function main() {
  const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : process.argv[i + 1]; };
  const pilot = arg('pilot', 'dodge'), seeds = +arg('seeds', pilot === 'idle' ? 1 : 3), react = +arg('react', 12), root = path.resolve(arg('root', HERE));
  const runs = [];
  for (let s = 1; s <= seeds; s++) {
    const r = play({ root, seed: s, pilot, react }); runs.push(r);
    console.log(`seed=${s} pilot=${pilot} end=${r.end} cleared=${r.cleared} t=${r.time}s deaths=${r.deaths}${r.deathLog.length ? ' (' + r.deathLog.join(' ') + ')' : ''} peakEnemies=${r.peakEnemies}@${r.peakEnemiesT.toFixed(1)} peakBullets=${r.peakBullets}@${r.peakBulletsT.toFixed(1)} peakSprites=${r.peakSprites} deadAir=${r.deadAir.toFixed(2)}s kills=${r.kills}/${r.spawned} maxChain=${r.maxChain} graze=${r.graze} score=${r.score}`);
    for (const [n, x] of Object.entries(r.sec)) if (x.frames) console.log(`   ${n.padEnd(9)} enemies peak ${String(x.enemies).padStart(2)} avg ${(x.sumE / x.frames).toFixed(1).padStart(4)}   bullets peak ${String(x.bullets).padStart(3)} avg ${(x.sumB / x.frames).toFixed(1).padStart(5)}   chain ${x.maxChain}   ${(x.frames / 60).toFixed(1)}s${x.deaths ? '   deaths ' + x.deaths : ''}`);
  }
  if (process.argv.includes('--check')) {
    const clean = runs.filter(r => r.cleared && r.deaths === 0).length, ok = clean > 0 && runs.every(r => r.end === 'finish');
    console.log(`${ok ? 'PASS' : 'FAIL'} survivable path: ${clean}/${runs.length} no-miss no-bomb clears, reaction ${(react / 60 * 1000).toFixed(0)} ms`);
    process.exit(ok ? 0 : 1);
  }
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
