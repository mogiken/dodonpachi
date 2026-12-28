// Viewport / subpath probe: 360x800, 390x844, 1366x768.
// All asset URLs are relative (style.css, game.js, src/*, three.module.js,
// assets/stage1/*), so the game must load from any mount path. This test
// loads via /index.html (not /) and asserts __tb boots, canvas keeps 3:4,
// and no page/console errors occur at each viewport.
import { spawn } from 'node:child_process';
import puppeteer from 'puppeteer-core';
import { existsSync } from 'node:fs';
const PORT = Number(process.argv[2] || 18098);
const CHROME = ['C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'].find(existsSync);
const server = spawn(process.execPath, ['serve.mjs', String(PORT), '--no-open'], { stdio: 'ignore' });
const wait = ms => new Promise(r => setTimeout(r, ms));
const VIEWPORTS = [
  { w: 480, h: 640, mobile: false },
  { w: 360, h: 800, mobile: true },
  { w: 390, h: 844, mobile: true },
  { w: 1366, h: 768, mobile: false },
];
async function main() {
  await wait(1200);
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: true,
    args: ['--no-sandbox', '--use-gl=angle', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
  let failed = 0;
  for (const vp of VIEWPORTS) {
    const page = await browser.newPage();
    await page.setViewport({ width: vp.w, height: vp.h, isMobile: vp.mobile, hasTouch: vp.mobile });
    const errors = [];
    page.on('pageerror', e => errors.push(String(e)));
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    await page.goto(`http://localhost:${PORT}/index.html?auto=1&god=1`, { waitUntil: 'networkidle0', timeout: 30000 });
    await wait(2000);
    const info = await page.evaluate(() => {
      const c = document.getElementById('game');
      const r = c ? c.getBoundingClientRect() : null;
      return { state: window.__tb?.get()?.state, stageT: window.__tb?.get()?.stageT,
        canvasW: r?.width, canvasH: r?.height, ratio: r ? r.width / r.height : null };
    });
    // Overlap check at every viewport, forcing #banner and #bossBarWrap visible
    // (banner is opacity:0 and bossBarWrap display:none by default).
    const overlapInfo = await page.evaluate(() => {
      const b = document.getElementById('banner'), w = document.getElementById('bossBarWrap');
      if (b) b.style.opacity = '1'; if (w) w.style.display = 'block';
      const els = ['.hud-left', '#hitDisplay', '#gpWrap', '#stageProgWrap', '#banner', '#bossBarWrap'].map(s => document.querySelector(s));
      const rects = els.map(e => e ? { top: Math.round(e.getBoundingClientRect().top), bottom: Math.round(e.getBoundingClientRect().bottom), left: Math.round(e.getBoundingClientRect().left), right: Math.round(e.getBoundingClientRect().right) } : null);
      for (let i = 0; i < els.length; i++) for (let j = i + 1; j < els.length; j++) {
        const a = els[i], bb = els[j]; if (!a || !bb) continue;
        if (a.contains(bb) || bb.contains(a)) continue;
        const ra = a.getBoundingClientRect(), rb = bb.getBoundingClientRect();
        if (ra.left < rb.right && rb.left < ra.right && ra.top < rb.bottom && rb.top < ra.bottom) return { overlap: true, rects };
      }
      return { overlap: false, rects };
    });
    const overlap = overlapInfo.overlap;
    const ok = info.state === 'stage' && info.ratio && Math.abs(info.ratio - 0.75) < 0.02 && errors.length === 0 && !overlap;
    console.log(`${vp.w}x${vp.h} state=${info.state} stageT=${info.stageT?.toFixed?.(1)} canvas=${info.canvasW?.toFixed?.(0)}x${info.canvasH?.toFixed?.(0)} ratio=${info.ratio?.toFixed?.(3)} errors=${errors.length} overlap=${overlap} rects=${JSON.stringify(overlapInfo.rects)} ${ok ? 'PASS' : 'FAIL'} ${errors.join(' | ')}`);
    if (!ok) failed++;
    await page.close();
  }
  await browser.close(); server.kill();
  console.log(failed ? 'RESULT: FAIL' : 'RESULT: ALL PASS');
  process.exit(failed ? 1 : 0);
}
main().catch(e => { console.error(e); server.kill(); process.exit(1); });
