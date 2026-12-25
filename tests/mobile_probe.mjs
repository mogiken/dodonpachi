// Mobile emulation probe: 390x844 touch viewport, load + auto-start + no errors.
import { spawn } from 'node:child_process';
import puppeteer from 'puppeteer-core';
import { existsSync } from 'node:fs';
const PORT = Number(process.argv[2] || 18096);
const CHROME = ['C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'].find(existsSync);
const server = spawn(process.execPath, ['serve.mjs', String(PORT), '--no-open'], { stdio: 'ignore' });
const wait = ms => new Promise(r => setTimeout(r, ms));
async function main() {
  await wait(1200);
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: true,
    args: ['--no-sandbox', '--use-gl=angle', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage();
  await page.emulate({ viewport: { width: 390, height: 844, isMobile: true, hasTouch: true, isLandscape: false },
    userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36' });
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(`http://localhost:${PORT}/?auto=1&god=1`, { waitUntil: 'networkidle0', timeout: 30000 });
  await wait(2000);
  const s = await page.evaluate(() => window.__tb?.get());
  console.log('MOBILE state=', s?.state, 'stageT=', s?.stageT?.toFixed?.(1), 'errors=', errors.length, errors.join(' | '));
  await page.screenshot({ path: 'tests/shot_mobile.png' });
  console.log('screenshot tests/shot_mobile.png');
  await browser.close(); server.kill();
}
main().catch(e => { console.error(e); server.kill(); process.exit(1); });
