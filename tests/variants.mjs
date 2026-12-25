import puppeteer from 'puppeteer-core';
import { spawn } from 'node:child_process';
const port=18085;
const srv=spawn('node',['serve.mjs'],{env:{...process.env,PORT:String(port)},stdio:'ignore'});
await new Promise(r=>setTimeout(r,800));
const browser=await puppeteer.launch({executablePath:'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',headless:true,args:['--no-sandbox','--use-gl=swiftshader']});
const page=await browser.newPage(); await page.setViewport({width:480,height:640});
await page.goto(`http://localhost:${port}/?auto=1&god=1`,{waitUntil:'networkidle0',timeout:30000});
const seen=new Set();
for(let i=0;i<40;i++){ await new Promise(r=>setTimeout(r,500)); const g=await page.evaluate(()=>window.__tb.get()); for(const e of g.enemies) if(e.variant) seen.add(e.variant); }
console.log('variants seen:',[...seen].sort());
console.log('cache:',await page.evaluate(()=>window.__tb.get().spriteCache));
console.log(seen.size>=3?'VARIANTS PASS':'VARIANTS FAIL');
await browser.close(); srv.kill();
