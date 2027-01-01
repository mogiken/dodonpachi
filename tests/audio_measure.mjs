import puppeteer from 'puppeteer-core';
import { spawn } from 'node:child_process';
const port = 18084;
const srv = spawn('node', ['serve.mjs'], { env: { ...process.env, PORT: String(port) }, stdio: 'ignore' });
await new Promise(r => setTimeout(r, 800));
const browser = await puppeteer.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: true, args: ['--no-sandbox', '--use-gl=swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage(); await page.setViewport({ width: 480, height: 640 });
const errors = [];
page.on('pageerror', e => errors.push(e.stack || String(e)));
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
await page.goto(`http://localhost:${port}/?auto=1&god=1`, { waitUntil: 'networkidle0', timeout: 30000 });
// Wait until all SE buffers are decoded.
for (let i = 0; i < 40; i++) { const n = await page.evaluate(() => Object.keys(seBuffers).length); if (n >= 23) break; await new Promise(r => setTimeout(r, 250)); }
// Every se() name the game calls produces an audioLog entry with its name.
const names = ['shot', 'hit', 'laserHit', 'die', 'dieHeavy', 'diePlayer', 'bomb', 'bee', 'graze', 'pickup', 'focus', 'focusOff', 'warn', 'fanfare'];
const results = {};
for (const name of names) {
  await page.evaluate(n => { audioLog.length = 0; se(n); }, name);
  await new Promise(r => setTimeout(r, 180));
  results[name] = await page.evaluate(() => audioLog.some(e => e.name === arguments[0] && typeof e.t === 'number'), name).catch(() => false);
  // audioLog.some with argument passing above is unreliable; re-check directly:
  results[name] = await page.evaluate((n) => audioLog.some(e => e.name === n && typeof e.t === 'number'), name);
}
console.log('se results', JSON.stringify(results));
const g = await page.evaluate(() => window.__tb.get());
console.log('audioState', g.audioState, 'bgmRunning', g.bgmRunning, 'bgmStep', g.bgmStep, 'vol', g.vol);
const ok = names.every(n => results[n]) && errors.length === 0;
console.log(ok ? 'AUDIO MEASURE PASS' : 'AUDIO MEASURE FAIL');
await browser.close(); srv.kill();
process.exit(ok ? 0 : 1);
