import puppeteer from 'puppeteer-core';
import { spawn } from 'node:child_process';
const port=18087;
const srv=spawn('node',['serve.mjs'],{env:{...process.env,PORT:String(port)},stdio:'ignore'});
await new Promise(r=>setTimeout(r,800));
const browser=await puppeteer.launch({executablePath:'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',headless:true,args:['--no-sandbox','--use-gl=swiftshader']});
const page=await browser.newPage(); await page.setViewport({width:480,height:640});
await page.goto(`http://localhost:${port}/?auto=1&god=1`,{waitUntil:'networkidle0',timeout:30000});
await new Promise(r=>setTimeout(r,2000));
await page.evaluate(()=>window.__tb.skipToBoss());
const seen=new Map();
for(let i=0;i<40;i++){ await new Promise(r=>setTimeout(r,500)); const g=await page.evaluate(()=>window.__tb.get()); if(!seen.has(g.bgmDensity)) seen.set(g.bgmDensity,{stageT:g.stageT,bossActive:g.bossActive,bgmStep:g.bgmStep}); }
console.log('densities after skipToBoss:',[...seen.entries()]);
const ok=seen.has('thick')||seen.has('boss');
console.log(ok?'BGM2 PASS':'BGM2 FAIL');
await browser.close(); srv.kill();
