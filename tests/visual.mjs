import puppeteer from 'puppeteer-core';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
const port=18082;
const srv=spawn('node',['serve.mjs'],{env:{...process.env,PORT:String(port)},stdio:'ignore'});
await new Promise(r=>setTimeout(r,800));
const browser=await puppeteer.launch({executablePath:'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',headless:true,args:['--no-sandbox','--use-gl=swiftshader']});
const page=await browser.newPage(); await page.setViewport({width:480,height:640});
await page.goto(`http://localhost:${port}/`,{waitUntil:'networkidle0',timeout:30000});
await new Promise(r=>setTimeout(r,1500));
await page.screenshot({path:'tests/shot_title.png'});
await page.goto(`http://localhost:${port}/?auto=1&god=1`,{waitUntil:'networkidle0',timeout:30000});
await new Promise(r=>setTimeout(r,4500));
await page.screenshot({path:'tests/shot_stage.png'});
const audio=await page.evaluate(()=>{const acs=window.__tb?null:null; return {hasAudioContext:!!window.AudioContext, state:document.querySelector('#overlay')?.style.display};});
console.log('audio ctx available:',audio.hasAudioContext);
await page.evaluate(()=>window.__tb.skipToMid());
await new Promise(r=>setTimeout(r,2500));
await page.screenshot({path:'tests/shot_midboss.png'});
console.log('midboss:',await page.evaluate(()=>window.__tb.get()));
await page.evaluate(()=>window.__tb.skipToBoss());
await new Promise(r=>setTimeout(r,2500));
await page.screenshot({path:'tests/shot_boss.png'});
for(let i=0;i<20&&(await page.evaluate(()=>window.__tb.get())).bossPhase<1;i++){await page.evaluate(()=>window.__tb.hurtBoss(1200));await new Promise(r=>setTimeout(r,600));}
const p2=await page.evaluate(()=>window.__tb.get()); console.log('p2:',p2); if(p2.bossPhase!==1)throw new Error('Phase 2 not reached: '+JSON.stringify(p2));
await page.screenshot({path:'tests/shot_boss_p2.png'});
for(let i=0;i<20&&(await page.evaluate(()=>window.__tb.get())).bossPhase<2;i++){await page.evaluate(()=>window.__tb.hurtBoss(1200));await new Promise(r=>setTimeout(r,600));}
const p3=await page.evaluate(()=>window.__tb.get()); console.log('p3:',p3); if(p3.bossPhase!==2)throw new Error('Phase 3 not reached: '+JSON.stringify(p3));
await page.screenshot({path:'tests/shot_boss_p3.png'});
// Drive to finish: screenshot early finish (chain explosions + star burst/magnet)
for(let i=0;i<12;i++){await page.evaluate(()=>window.__tb.hurtBoss(1200));await new Promise(r=>setTimeout(r,900));const s=await page.evaluate(()=>window.__tb.get());if(s.state==='finish'||s.state==='result')break;}
await new Promise(r=>setTimeout(r,600));
await page.screenshot({path:'tests/shot_finish.png'});
const fin=await page.evaluate(()=>window.__tb.get()); console.log('finish:',fin); if(fin.state!=='finish'&&fin.state!=='result')throw new Error('finish not reached: '+JSON.stringify(fin));
await new Promise(r=>setTimeout(r,3500));
const res=await page.evaluate(()=>window.__tb.get()); console.log('result:',res); if(res.state!=='result')throw new Error('result not reached: '+JSON.stringify(res));
await page.screenshot({path:'tests/shot_result.png'});
await browser.close(); srv.kill();
