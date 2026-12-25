// Probe real GPU WebGL renderer (no SwiftShader) + densest-30s fps window.
// Usage: node tests/gpu_probe.mjs [port] [mode]  mode: gpu|swiftshader
import { spawn } from 'node:child_process';
import puppeteer from 'puppeteer-core';
import { existsSync } from 'node:fs';
const PORT = Number(process.argv[2] || 18094);
const MODE = process.argv[3] || 'gpu';
const CHROME = ['C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'].find(existsSync);
if (!CHROME) { console.error('No Chrome/Edge found'); process.exit(1); }
const server = spawn(process.execPath, ['serve.mjs', String(PORT), '--no-open'], { stdio: 'ignore' });
const wait = ms => new Promise(r => setTimeout(r, ms));
async function main() {
  await wait(1200);
  const args = ['--no-sandbox', '--enable-unsafe-swiftshader'];
  if (MODE === 'gpu') args.push('--use-gl=angle', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu-rasterization');
  else args.push('--use-gl=swiftshader');
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args });
  const page = await browser.newPage();
  await page.goto(`http://localhost:${PORT}/?auto=1&god=1`, { waitUntil: 'networkidle0', timeout: 30000 });
  await wait(1500);
  const info = await page.evaluate(() => {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    if (!gl) return { webgl: false };
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    return { webgl: true, renderer: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
             vendor: ext ? gl.getParameter(ext.UNMASKED_VENDOR_WEBGL) : gl.getParameter(gl.VENDOR),
             version: gl.getParameter(gl.VERSION) };
  });
  console.log('WEBGL', JSON.stringify(info));
  // Sample rAF for 35s, then report densest window: last 30s of samples
  await page.evaluate(() => {
    window.__fps = []; let last = performance.now();
    const loop = t => { const d = t - last; last = t; if (d > 0 && d < 1000) window.__fps.push(d); requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  });
  await wait(35000);
  const data = await page.evaluate(() => window.__fps || []);
  const win = data.slice(-Math.floor(data.length * 30 / 35)); // approx last 30s
  const sorted = [...win].sort((a, b) => a - b);
  const p95 = sorted[Math.floor(sorted.length * 0.95)], median = sorted[Math.floor(sorted.length * 0.5)];
  console.log(`DENSEST30s frames=${win.length} medianDelta=${median?.toFixed?.(2)}ms p95=${p95?.toFixed?.(2)}ms fps(median)=${(1000 / median).toFixed(1)}`);
  console.log(`ALL frames=${data.length} p95=${[...data].sort((a,b)=>a-b)[Math.floor(data.length*0.95)]?.toFixed?.(2)}ms`);
  await browser.close(); server.kill();
}
main().catch(e => { console.error(e); server.kill(); process.exit(1); });
