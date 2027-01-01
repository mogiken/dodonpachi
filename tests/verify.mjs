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
  await page.setViewport({ width: 480, height: 640 });
  const errors = [];
  page.on('pageerror', e => errors.push(e.stack || String(e)));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  // ?auto=1 starts gameplay while the page loads and stage waves lazily fetch their
  // textures on first spawn, so networkidle0 is not an app-readiness signal. Wait for
  // document load, then for the game's own auto-start state (still bounded at 30s).
  await page.goto(`http://localhost:${PORT}/?auto=1&god=1`, { waitUntil: 'load', timeout: 30000 });
  await page.waitForFunction(() => window.__tb && ['intro', 'stage'].includes(window.__tb.get().state), { timeout: 30000 });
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
  const hud = await page.evaluate(() => {
    const r = s => document.querySelector(s)?.getBoundingClientRect();
    const els = ['.hud-left', '#hitDisplay', '#gpWrap', '#stageProgWrap'].map(s => document.querySelector(s));
    let overlap = false;
    for (let i = 0; i < els.length; i++) for (let j = i + 1; j < els.length; j++) {
      const a = els[i], b = els[j]; if (!a || !b) continue;
      if (a.contains(b) || b.contains(a)) continue; // parent/child containment is not overlap
      const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
      if (ra.left < rb.right && rb.left < ra.right && ra.top < rb.bottom && rb.top < ra.bottom) overlap = true;
    }
    const rects = els.map(e => e ? { top: Math.round(e.getBoundingClientRect().top), bottom: Math.round(e.getBoundingClientRect().bottom), left: Math.round(e.getBoundingClientRect().left), right: Math.round(e.getBoundingClientRect().right) } : null);
    return { overlap, rects, mult: document.getElementById('powerVal')?.textContent, bombIcons: document.getElementById('bombIcons')?.textContent, hi: document.getElementById('hiScoreHud')?.textContent };
  });
  check('PhaseG HUD no overlap at 480x640', !hud.overlap, JSON.stringify(hud));
  // banner vs bossBarWrap: force both visible (banner normally opacity:0, bossBarWrap display:none)
  const bannerBoss = await page.evaluate(() => {
    const b = document.getElementById('banner'), w = document.getElementById('bossBarWrap');
    if (b) b.style.opacity = '1'; if (w) w.style.display = 'block';
    const rect = el => { const r = el.getBoundingClientRect(); return { top: Math.round(r.top), bottom: Math.round(r.bottom), left: Math.round(r.left), right: Math.round(r.right) }; };
    const rb = b ? rect(b) : null, rw = w ? rect(w) : null;
    const overlap = !!(rb && rw && rb.left < rw.right && rw.left < rb.right && rb.top < rw.bottom && rw.top < rb.bottom);
    return { overlap, banner: rb, bossBarWrap: rw };
  });
  check('PhaseG #banner vs #bossBarWrap no overlap at 480x640 (forced visible)', !bannerBoss.overlap, JSON.stringify(bannerBoss));
  check('PhaseG MULT format ×N', /^×[1-5]$/.test(hud.mult || ''), hud.mult);
  check('PhaseG bomb icons present', /◆|◇/.test(hud.bombIcons || ''), hud.bombIcons);
  check('PhaseG HI-SCORE displayed', /^\d/.test(hud.hi || ''), hud.hi);
  // Skip to boss: 96s gate fires showWarning once, then startBoss at stageT>=100.
  // Instrument showWarning call count directly: startBoss must not re-call it
  // (a re-call would reset the 3.2s timer and extend the band).
  await page.evaluate(() => {
    window.__warnCalls = 0; window.__warnTimes = [];
    const orig = window.showWarning;
    window.showWarning = function () { window.__warnCalls++; window.__warnTimes.push(Date.now()); return orig.apply(this, arguments); };
  });
  await page.evaluate(() => window.__tb.skipToBoss());
  await wait(400);
  const warn1 = await page.evaluate(() => document.getElementById('warningBand')?.style.opacity);
  // 3.35s after skipToBoss: >3.2s after the 96s gate fired, but <3.2s after
  // startBoss (~0.5s later) if it re-showed. Hidden here proves no extension.
  await wait(2950);
  const warn2 = await page.evaluate(() => document.getElementById('warningBand')?.style.opacity);
  const warnInfo = await page.evaluate(() => ({ calls: window.__warnCalls, times: window.__warnTimes, bossActive: window.__tb?.get()?.bossActive }));
  check('PhaseG WARNING shows then hides after 3.2s (single 96s gate)', warn1 === '1' && warn2 === '0', `warn ${warn1}->${warn2} calls=${warnInfo.calls} bossActive=${warnInfo.bossActive}`);
  check('PhaseG showWarning called exactly once despite startBoss', warnInfo.calls === 1 && warnInfo.bossActive === true, JSON.stringify(warnInfo));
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
