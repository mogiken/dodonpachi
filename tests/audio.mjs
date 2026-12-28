import puppeteer from 'puppeteer-core';
import { spawn } from 'node:child_process';
const port=18083;
const srv=spawn('node',['serve.mjs'],{env:{...process.env,PORT:String(port)},stdio:'ignore'});
await new Promise(r=>setTimeout(r,800));
const browser=await puppeteer.launch({executablePath:'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',headless:true,args:['--no-sandbox','--use-gl=swiftshader','--autoplay-policy=no-user-gesture-required']});
const page=await browser.newPage(); await page.setViewport({width:480,height:640});
await page.goto(`http://localhost:${port}/?auto=1&god=1`,{waitUntil:'networkidle0',timeout:30000});
await new Promise(r=>setTimeout(r,3000));
const res=await page.evaluate(()=>{return {state:window.__tb.get().state, hasAC:!!window.AudioContext};});
console.log('state',res);
// Probe AudioContext by creating one and checking state (game AC is internal)
const probe=await page.evaluate(async()=>{const ac=new AudioContext(); await ac.resume(); return ac.state;});
console.log('probe AudioContext state:',probe);
let peak=0,sawNull=false,sawLevel=false; for(let i=0;i<12;i++){ await new Promise(r=>setTimeout(r,250)); const lv=await page.evaluate(()=>window.__tb.get().audioLevel); if(!lv)sawNull=true; else{sawLevel=true;peak=Math.max(peak,lv.peak);} }
console.log('peak',peak,'sawNull',sawNull,'sawLevel',sawLevel);
const ok=!sawNull&&sawLevel&&peak>0&&peak<0.98;
console.log(ok?'AUDIO PASS':'AUDIO FAIL');
await page.screenshot({path:'tests/shot_stage2.png'});
await browser.close(); srv.kill();
process.exit(ok?0:1);
