import puppeteer from 'puppeteer-core';
import { spawn } from 'node:child_process';
const port = 18087;
const srv = spawn('node', ['serve.mjs'], { env: { ...process.env, PORT: String(port) }, stdio: 'ignore' });
await new Promise(r => setTimeout(r, 800));
const browser = await puppeteer.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: true, args: ['--no-sandbox', '--use-gl=swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage(); await page.setViewport({ width: 480, height: 640 });
const errors = [];
page.on('pageerror', e => errors.push(e.stack || String(e)));
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
await page.goto(`http://localhost:${port}/?auto=1&god=1`, { waitUntil: 'networkidle0', timeout: 30000 });
await new Promise(r => setTimeout(r, 2000));
// Stage -> boss switch after skipToBoss().
await page.evaluate(() => window.__tb.skipToBoss());
let bossSeen = false;
for (let i = 0; i < 20; i++) { await new Promise(r => setTimeout(r, 500)); const g = await page.evaluate(() => window.__tb.get()); if (g.bgmDensity === 'boss' && g.bossActive) { bossSeen = true; console.log('boss BGM', g); break; } }
console.log('bossSeen', bossSeen);
// Retry starts from 0 with exactly one BGM source.
await page.evaluate(() => window.__tb.start());
await new Promise(r => setTimeout(r, 300));
const retry = await page.evaluate(() => ({ offset: bgmStartOffset, source: !!bgmSource, timer: !!bgmTimer, track: bgmTrack }));
console.log('retry', retry);
// Decoded mp3 seam: 200 ms around loopStart vs loopEnd differ by <= -30 dB relative to the signal.
const seams = await page.evaluate(async () => {
  const out = {};
  for (const [key, t] of Object.entries(BGM_TRACKS)) {
    const r = await fetch(t.url); const ab = await r.arrayBuffer();
    const buf = await new OfflineAudioContext(2, 1, 48000).decodeAudioData(ab);
    const d = buf.getChannelData(0);
    const win = Math.floor(0.2 * buf.sampleRate);
    const s0 = Math.floor(t.loopStart * buf.sampleRate), s1 = Math.floor(t.loopEnd * buf.sampleRate);
    let diffSq = 0, sigSq = 0;
    for (let i = 0; i < win; i++) { const dv = d[s0 + i] - d[s1 + i]; diffSq += dv * dv; sigSq += d[s0 + i] * d[s0 + i] + d[s1 + i] * d[s1 + i]; }
    out[key] = { duration: buf.duration, seamDb: 10 * Math.log10(diffSq / sigSq) };
  }
  return out;
});
console.log('seams', JSON.stringify(seams));
const seamOk = Object.values(seams).every(s => s.seamDb <= -30);
const ok = bossSeen && retry.offset === 0 && retry.source && retry.timer && seamOk && errors.length === 0;
console.log(ok ? 'BGM2 PASS' : 'BGM2 FAIL');
await browser.close(); srv.kill();
process.exit(ok ? 0 : 1);
