import puppeteer from 'puppeteer-core';
import { spawn } from 'node:child_process';
const port = 18083;
const srv = spawn('node', ['serve.mjs'], { env: { ...process.env, PORT: String(port) }, stdio: 'ignore' });
await new Promise(r => setTimeout(r, 800));
const browser = await puppeteer.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: true, args: ['--no-sandbox', '--use-gl=swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage(); await page.setViewport({ width: 480, height: 640 });
const errors = [];
page.on('pageerror', e => errors.push(e.stack || String(e)));
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
await page.goto(`http://localhost:${port}/?auto=1&god=1`, { waitUntil: 'networkidle0', timeout: 30000 });
await new Promise(r => setTimeout(r, 3000));
// Every file in the BGM/SE tables returns 200 and decodes.
const files = await page.evaluate(async () => {
  const urls = [];
  for (const t of Object.values(BGM_TRACKS)) urls.push(t.url);
  const seen = new Set();
  for (const files of Object.values(SE_FILES)) for (const f of files) { if (!seen.has(f)) { seen.add(f); urls.push('assets/audio/se/' + f + '.wav'); } }
  const out = [];
  for (const url of urls) {
    try {
      const r = await fetch(url);
      if (!r.ok) { out.push({ url, ok: false, status: r.status }); continue; }
      const ab = await r.arrayBuffer();
      const buf = await new OfflineAudioContext(2, 1, 48000).decodeAudioData(ab);
      out.push({ url, ok: true, status: r.status, duration: buf.duration, channels: buf.numberOfChannels });
    } catch (e) { out.push({ url, ok: false, error: String(e) }); }
  }
  return out;
});
console.log('files:', JSON.stringify(files));
const allOk = files.length > 0 && files.every(f => f.ok && f.status === 200 && f.duration > 0);
let peak = 0, sawLevel = false;
for (let i = 0; i < 12; i++) { await new Promise(r => setTimeout(r, 250)); const lv = await page.evaluate(() => window.__tb.get().audioLevel); if (lv) { sawLevel = true; peak = Math.max(peak, lv.peak); } }
console.log('peak', peak, 'sawLevel', sawLevel, 'pageerrors', errors.length);
const ok = allOk && sawLevel && peak > 0 && peak < 0.98 && errors.length === 0;
console.log(ok ? 'AUDIO PASS' : 'AUDIO FAIL');
await browser.close(); srv.kill();
process.exit(ok ? 0 : 1);
