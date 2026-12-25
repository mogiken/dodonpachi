// Headless end-to-end verification with puppeteer-core + system Chrome.
// Usage: node tests/verify.mjs [port]
import { spawn } from 'node:child_process';
import puppeteer from 'puppeteer-core';
import { existsSync } from 'node:fs';

const PORT = Number(process.argv[2] || 18081);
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
  let s = await page.evaluate(() => window.__tb?.get());
  check('module loaded & auto-start', !!s && s.state !== 'title', JSON.stringify(s));
  check('intro/stage reached', ['intro', 'stage'].includes(s?.state), s?.state);
  // 0-15s trial: no input, god mode; first formation should be killable by auto-fire
  await wait(6000);
  s = await page.evaluate(() => window.__tb?.get());
  check('stage advances', s.stageT > 5, `stageT=${s.stageT}`);
  check('score from auto-fire (no input)', s.score > 0, `score=${s.score}`);
  check('no page errors so far', errors.length === 0, errors.join(' | '));
  // Skip to boss and defeat all phases via real damage (hurtBoss + wait for phase transitions)
  await page.evaluate(() => window.__tb.skipToBoss());
  await wait(2500);
  s = await page.evaluate(() => window.__tb?.get());
  check('boss active', s.bossActive === true && s.state === 'boss', JSON.stringify(s));
  // Phase 0 -> 1 -> 2 -> finish: damage core repeatedly, phases advance on HP<=0
  for (let i = 0; i < 12; i++) {
    await page.evaluate(() => window.__tb.hurtBoss(1200));
    await wait(1200);
    s = await page.evaluate(() => window.__tb?.get());
    if (s.state === 'finish' || s.state === 'result') break;
  }
  await wait(3500);
  s = await page.evaluate(() => window.__tb?.get());
  check('boss defeated -> finish/result', ['finish', 'result'].includes(s.state), `state=${s.state} score=${s.score}`);
  check('no page errors at end', errors.length === 0, errors.join(' | '));
  await browser.close();
  const failed = results.filter(r => !r[1]);
  console.log(failed.length ? `RESULT: ${failed.length} FAILURES` : 'RESULT: ALL PASS');
  server.kill();
  process.exit(failed.length ? 1 : 0);
}
main().catch(e => { console.error(e); server.kill(); process.exit(1); });
