import puppeteer from 'puppeteer-core';
import { spawn } from 'node:child_process';
const port = 18086;
const srv = spawn('node', ['serve.mjs'], { env: { ...process.env, PORT: String(port) }, stdio: 'ignore' });
await new Promise(r => setTimeout(r, 800));
const browser = await puppeteer.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: true, args: ['--no-sandbox', '--use-gl=swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage(); await page.setViewport({ width: 480, height: 640 });
const errors = [];
page.on('pageerror', e => errors.push(e.stack || String(e)));
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
await page.goto(`http://localhost:${port}/?auto=1&god=1`, { waitUntil: 'networkidle0', timeout: 30000 });
await new Promise(r => setTimeout(r, 2000));
// Stage BGM runs.
const stage = await page.evaluate(() => ({ density: window.__tb.get().bgmDensity, running: window.__tb.get().bgmRunning, step: window.__tb.get().bgmStep, source: !!bgmSource, timer: !!bgmTimer }));
console.log('stage BGM', stage);
// duckGain drops about 4 dB on warn() and returns.
const before = await page.evaluate(() => duckGain.gain.value);
await page.evaluate(() => window.__tb.warn());
await new Promise(r => setTimeout(r, 150));
const ducked = await page.evaluate(() => duckGain.gain.value);
await new Promise(r => setTimeout(r, 1200));
const restored = await page.evaluate(() => duckGain.gain.value);
const expectedDuck = Math.pow(10, -4 / 20);
console.log({ before, ducked, expectedDuck, restored });
const duckOk = Math.abs(ducked - expectedDuck) <= expectedDuck * 0.1 && restored > ducked * 1.2 && Math.abs(restored - 1) < 0.05;
// Pause then resume continues from the same position.
const posBefore = await page.evaluate(() => AC.currentTime - bgmStartCtx + bgmStartOffset);
await page.evaluate(() => togglePause());
await new Promise(r => setTimeout(r, 200));
const pausedPos = await page.evaluate(() => ({ pos: bgmPosition, source: !!bgmSource, timer: !!bgmTimer }));
await page.evaluate(() => togglePause());
await new Promise(r => setTimeout(r, 200));
const resumed = await page.evaluate(() => ({ offset: bgmStartOffset, source: !!bgmSource, timer: !!bgmTimer }));
console.log({ posBefore, pausedPos, resumed });
const pauseOk = Math.abs(pausedPos.pos - posBefore) < 0.5 && !pausedPos.source && !pausedPos.timer
  && Math.abs(resumed.offset - pausedPos.pos) < 0.05 && resumed.source && resumed.timer;
const ok = stage.density === 'stage' && stage.running && stage.source && stage.timer && duckOk && pauseOk && errors.length === 0;
console.log(ok ? 'BGM PASS' : 'BGM FAIL');
await browser.close(); srv.kill();
process.exit(ok ? 0 : 1);
