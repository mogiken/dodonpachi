// Full playthrough (no skipToBoss) + fps measurement on densest section.
// Usage: node tests/fullplay.mjs [port] [maxSeconds]
import { spawn } from 'node:child_process';
import puppeteer from 'puppeteer-core';
import { existsSync } from 'node:fs';

const PORT = Number(process.argv[2] || 18092);
const MAX_S = Number(process.argv[3] || 240);
const CHROME = ['C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'].find(existsSync);
if (!CHROME) { console.error('No Chrome/Edge found'); process.exit(1); }
const server = spawn(process.execPath, ['serve.mjs', String(PORT), '--no-open'], { stdio: 'ignore' });
const wait = ms => new Promise(r => setTimeout(r, ms));
const results = [];
const check = (name, ok, extra = '') => { results.push([name, ok, extra]); console.log(`${ok ? 'PASS' : 'FAIL'} ${name} ${extra}`); };

async function main() {
  await wait(1200);
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: true,
    args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.stack || String(e)));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(`http://localhost:${PORT}/?auto=1&god=1`, { waitUntil: 'networkidle0', timeout: 30000 });
  await wait(1500);
  // Install rAF frame-time sampler (records deltas + entity counts at sample time)
  await page.evaluate(() => {
    window.__fps = [];
    let last = performance.now();
    const loop = (t) => {
      const d = t - last; last = t;
      if (d > 0 && d < 1000) window.__fps.push(d);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  });
  let s = await page.evaluate(() => window.__tb?.get());
  check('auto-start', !!s && s.state !== 'title', JSON.stringify(s));
  let sawBoss = false, sawMid = false, maxEnemies = 0, maxEbullets = 0, maxBullets = 0;
  const t0 = Date.now();
  let final = null;
  while ((Date.now() - t0) / 1000 < MAX_S) {
    await wait(5000);
    s = await page.evaluate(() => window.__tb?.get());
    if (!s) break;
    maxEnemies = Math.max(maxEnemies, s.enemies?.length || 0);
    maxEbullets = Math.max(maxEbullets, s.ebullets || 0);
    maxBullets = Math.max(maxBullets, s.bullets || 0);
    if (s.bossActive) sawBoss = true;
    if (s.midActive) sawMid = true;
    console.log(`t=${((Date.now() - t0) / 1000).toFixed(0)}s state=${s.state} stageT=${s.stageT?.toFixed?.(1)} score=${s.score} enemies=${s.enemies?.length} ebullets=${s.ebullets} boss=${s.bossActive} mid=${s.midActive}`);
    if (['finish', 'result'].includes(s.state)) { final = s; break; }
    if (s.state === 'boss' && s.bossActive) {
      // Real damage only via hurtBoss is a shortcut; instead let auto-fire fight.
      // If boss stalls >60s, fall back to hurtBoss to bound runtime.
      if ((Date.now() - t0) / 1000 > 180) { await page.evaluate(() => window.__tb.hurtBoss(1200)); }
    }
  }
  const fpsData = await page.evaluate(() => window.__fps || []);
  // p95 frame time over all samples; also report fps from median delta
  const sorted = [...fpsData].sort((a, b) => a - b);
  const p95 = sorted.length ? sorted[Math.floor(sorted.length * 0.95)] : null;
  const median = sorted.length ? sorted[Math.floor(sorted.length * 0.5)] : null;
  const fpsMedian = median ? (1000 / median).toFixed(1) : 'n/a';
  console.log(`frames=${fpsData.length} medianDelta=${median?.toFixed?.(2)}ms p95=${p95?.toFixed?.(2)}ms fps(median)=${fpsMedian} maxEnemies=${maxEnemies} maxEbullets=${maxEbullets} maxBullets=${maxBullets}`);
  check('reached boss naturally (no skipToBoss)', sawBoss, `sawBoss=${sawBoss}`);
  check('midboss appeared', sawMid, `sawMid=${sawMid}`);
  check('finished (finish/result)', !!final, `final=${final ? final.state : 'timeout'} score=${final?.score}`);
  check('no page errors', errors.length === 0, errors.join(' | '));
  check('p95 frame <= 16.9ms (60fps target, headless swiftshader)', p95 !== null && p95 <= 16.9, `p95=${p95?.toFixed?.(2)}ms`);
  await browser.close();
  const failed = results.filter(r => !r[1]);
  console.log(failed.length ? `RESULT: ${failed.length} FAILURES` : 'RESULT: ALL PASS');
  server.kill();
  process.exit(failed.length ? 1 : 0);
}
main().catch(e => { console.error(e); server.kill(); process.exit(1); });
