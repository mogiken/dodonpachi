import puppeteer from 'puppeteer-core';
import { spawn } from 'node:child_process';
import { fft } from 'fft-js';
const port = 18088;
const srv = spawn('node', ['serve.mjs'], { env: { ...process.env, PORT: String(port) }, stdio: 'ignore' });
await new Promise(r => setTimeout(r, 800));
const browser = await puppeteer.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: true, args: ['--no-sandbox', '--use-gl=swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage(); await page.setViewport({ width: 480, height: 640 });
const errors = [];
page.on('pageerror', e => errors.push(e.stack || String(e)));
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
await page.goto(`http://localhost:${port}/?auto=1&god=1`, { waitUntil: 'networkidle0', timeout: 30000 });
const samples = [];
for (let i = 0; i < 12; i++) { await new Promise(r => setTimeout(r, 250)); samples.push(await page.evaluate(() => window.__tb.get().audioLevel)); }
let specMax = -Infinity, specLen = 0;
for (let i = 0; i < 12; i++) { const s = await page.evaluate(() => window.__tb.spectrum()); if (s) { specLen = s.length; specMax = Math.max(specMax, ...s); } await new Promise(r => setTimeout(r, 250)); }
console.log('samples', JSON.stringify(samples));
console.log('spectrum bins', specLen, 'max dB', specMax);
const rmsMax = Math.max(...samples.map(s => s?.rms || 0)), peakMax = Math.max(...samples.map(s => s?.peak || 0));
const active = samples.filter(s => s && s.rms > 0.001).length;
console.log('rmsMax', rmsMax, 'peakMax', peakMax, 'activeSamples', active, '/', samples.length);
const sig = new Float32Array(1024); for (let i = 0; i < 1024; i++) sig[i] = Math.sin(2 * Math.PI * 100 * i / 1024);
const mag = fft(sig).map(v => Math.hypot(v[0], v[1])); const fftPeak = mag.indexOf(Math.max(...mag));
console.log('fft-js sine peak bin', fftPeak, '(expect 100)');
const ok = rmsMax > 0.001 && peakMax > 0.01 && active >= 4 && fftPeak === 100 && specMax > -60 && errors.length === 0;
console.log(ok ? 'AUDIO CAPTURE PASS' : 'AUDIO CAPTURE FAIL');
await browser.close(); srv.kill();
process.exit(ok ? 0 : 1);
