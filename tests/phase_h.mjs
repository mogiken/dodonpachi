// Phase H automated verification. Usage: node tests/phase_h.mjs [port]
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs'; import zlib from 'node:zlib';
import puppeteer from 'puppeteer-core';
const PORT=Number(process.argv[2]||18083);
const MAGICK='C:\\Users\\mogi\\Apps\\ImageMagick\\magick.exe';
let pass=0,fail=0; const results=[];
function check(name,ok,detail=''){ results.push(`${ok?'PASS':'FAIL'} ${name}${detail?' — '+detail:''}`); ok?pass++:fail++; }
function run(cmd,args){ const r=spawnSync(cmd,args,{encoding:'utf8'}); if(r.status!==0 && !r.stdout && !r.stderr) throw new Error(cmd+' failed'); return (r.stdout||'')+(r.stderr||''); }
function ffprobeDur(p){ return parseFloat(run('ffprobe',['-show_entries','format=duration','-of','csv=p=0',p]).trim()); }
function volumedetect(p,extra=[]){ const pre=extra.includes('-af')?extra[extra.indexOf('-af')+1]:''; const af=pre?pre+',volumedetect':'volumedetect'; const out=run('ffmpeg',['-hide_banner','-i',p,'-af',af,'-f','null','-']); const m=out.match(/max_volume:\s*(-?[\d.]+)/); return m?parseFloat(m[1]):NaN; }
function loudnorm(p){ const out=run('ffmpeg',['-hide_banner','-i',p,'-af','loudnorm=print_format=json','-f','null','-']); const j=out.slice(out.indexOf('{'),out.lastIndexOf('}')+1); return JSON.parse(j); }
function decodeRaw(p,extra=[]){ const r=spawnSync('ffmpeg',['-hide_banner','-i',p,...extra,'-f','f32le','-ac','1','-ar','44100','-']); if(!r.stdout||r.stdout.length===0) throw new Error('decodeRaw empty: '+String(r.stderr).slice(-300)); return r.stdout; }
function decodeRawTail(p){ const r=spawnSync('ffmpeg',['-hide_banner','-sseof','-0.05','-i',p,'-t','0.05','-f','f32le','-ac','1','-ar','44100','-']); if(!r.stdout||r.stdout.length===0) throw new Error('decodeRawTail empty: '+String(r.stderr).slice(-300)); return r.stdout; }
// --- PNG decode (RGBA, filters 0-4) ---
function decodePNG(path){
  const b=fs.readFileSync(path); let o=8,w,h,bit,ct; const idat=[];
  while(o<b.length){ const len=b.readUInt32BE(o); const type=b.toString('ascii',o+4,o+8); const data=b.subarray(o+8,o+8+len);
    if(type==='IHDR'){w=data.readUInt32BE(0);h=data.readUInt32BE(4);bit=data[8];ct=data[9];}
    if(type==='IDAT') idat.push(data); o+=12+len; }
  const raw=zlib.inflateSync(Buffer.concat(idat)); const ch=ct===6?4:ct===2?3:1; const stride=w*ch;
  const px=new Uint8Array(w*h*ch); let prev=new Uint8Array(stride);
  for(let y=0;y<h;y++){ const f=raw[y*(stride+1)]; const row=raw.subarray(y*(stride+1)+1,(y+1)*(stride+1));
    for(let i=0;i<stride;i++){ const a=i>=ch?px[y*stride+i-ch]:0, bb=prev[i], c=i>=ch?prev[i-ch]:0; let v=row[i];
      if(f===1)v=(v+a)&255; else if(f===2)v=(v+bb)&255; else if(f===3)v=(v+((a+bb)>>1))&255; else if(f===4){const p=a+bb-c,pa=Math.abs(p-a),pb=Math.abs(p-bb),pc=Math.abs(p-c); v=(v+(pa<=pb&&pa<=pc?a:pb<=pc?bb:c))&255;}
      px[y*stride+i]=v; } prev=px.subarray(y*stride,(y+1)*stride); }
  return {w,h,ch,px};
}
function colorsOf(d){ const s=new Set(); for(let i=0;i<d.w*d.h;i++){ const a=d.ch===4?d.px[i*4+3]:255; if(a>0) s.add(d.px.slice(i*d.ch,i*d.ch+(d.ch===4?3:3)).join(',')); } return s.size; }
function hasAlpha(d){ if(d.ch!==4) return false; for(let i=3;i<d.px.length;i+=4) if(d.px[i]===0) return true; return false; }
function seamOK(d,axis){ // first row/col == last row/col
  if(axis==='v'){ for(let x=0;x<d.w;x++) for(let k=0;k<d.ch;k++) if(d.px[x*d.ch+k]!==d.px[(d.h-1)*d.w*d.ch+x*d.ch+k]) return false; }
  else { for(let y=0;y<d.h;y++) for(let k=0;k<d.ch;k++) if(d.px[y*d.w*d.ch+k]!==d.px[(y*d.w+d.w-1)*d.ch+k]) return false; }
  return true;
}
// Graphics checks
const expect={player:['player_idle.png','player_bankL_0.png','player_bankL_1.png','player_bankL_2.png','player_bankR_0.png','player_bankR_1.png','player_bankR_2.png'],enemy:['small_0.png','small_1.png','small_2.png','small_3.png'],fx:Array.from({length:12},(_,i)=>`explosion_${i}.png`),bullets:['needle.png','orb.png']};
for(const [dir,files] of Object.entries(expect)) for(const f of files){
  const p=`assets/v2/${dir}/${f}`; if(!fs.existsSync(p)){check(`${dir}/${f} exists`,false);continue;}
  const d=decodePNG(p); const c=colorsOf(d);
  check(`${dir}/${f} size`, dir==='player'?d.w===48&&d.h===64 : dir==='enemy'?d.w>=32&&d.w<=48&&d.h>=32&&d.h<=48 : dir==='fx'?d.w===64&&d.h===64 : true, `${d.w}x${d.h}`);
  check(`${dir}/${f} colors<=16`, c<=16, `colors=${c}`);
  check(`${dir}/${f} has alpha`, hasAlpha(d));
}
check('explosion.json frames=12', JSON.parse(fs.readFileSync('assets/v2/fx/explosion.json','utf8')).frames.length===12);
for(const f of ['far.png','sea_tile.png','mid_a.png','mid_b.png','fg_a.png']){
  const d=decodePNG(`assets/v2/bg/${f}`);
  check(`bg/${f} vertical seam`, seamOK(d,'v'), `${d.w}x${d.h}`);
  if(f==='sea_tile.png') check('bg/sea_tile horizontal seam', seamOK(d,'h'));
}
// Palette: stage-wide opaque colors <=32 and subset of palette.gpl
{ const pal=new Set(fs.readFileSync('art_src/phase_h/palette.gpl','utf8').split(/\r?\n/).filter(l=>l.startsWith('#')).map(l=>l.slice(0,7).toLowerCase()));
  check('palette.gpl has 32 colors', pal.size===32, `unique=${pal.size}`);
  const used=new Set();
  for(const f of ['far.png','sea_tile.png','mid_a.png','mid_b.png','fg_a.png']){ const d=decodePNG(`assets/v2/bg/${f}`); for(let i=0;i<d.w*d.h;i++){ const a=d.ch===4?d.px[i*4+3]:255; if(a>0) used.add('#'+[0,1,2].map(k=>d.px[i*d.ch+k].toString(16).padStart(2,'0')).join('')); } }
  check('stage opaque colors <=32', used.size<=32, `used=${used.size}`);
  const extra=[...used].filter(c=>!pal.has(c)); check('stage colors subset of palette', extra.length===0, extra.slice(0,5).join(' '));
  check('.aseprite files exist', ['player.aseprite','explosion.aseprite','far.aseprite'].every(f=>fs.existsSync(`art_src/phase_h/${f}`)));
  check('.mmpz exists and is zip', fs.existsSync('audio_src/phase_h/bgm_stage1.mmpz') && fs.readFileSync('audio_src/phase_h/bgm_stage1.mmpz').subarray(0,2).toString('ascii')==='PK');
  check('no reference images in assets', !fs.readdirSync('assets').some(f=>/reference/i.test(f)));
}
// Audio checks
const bgmDur=ffprobeDur('assets/audio/bgm_stage1.ogg');
{ const sr=parseInt(run('ffprobe',['-show_entries','stream=sample_rate','-of','csv=p=0','assets/audio/bgm_stage1.ogg']).trim()); check('bgm sample rate 44100/48000', sr===44100||sr===48000, `${sr} Hz`); } check('bgm duration 45-90s', bgmDur>=45&&bgmDur<=90, `${bgmDur.toFixed(2)}s`);
const ln=loudnorm('assets/audio/bgm_stage1.ogg'); check('bgm loudness -16..-12 LUFS', parseFloat(ln.input_i)>=-16&&parseFloat(ln.input_i)<=-12, `input_i=${ln.input_i}`);
check('bgm true peak <=-1 dBTP', parseFloat(ln.input_tp)<=-1, `input_tp=${ln.input_tp}`);
{ // loop boundary: first/last 50ms RMS diff <=6dB, first 20ms not silent
  const head=decodeRaw('assets/audio/bgm_stage1.ogg',['-t','0.05']); const tail=decodeRawTail('assets/audio/bgm_stage1.ogg');
  const rms=b=>{let s=0,n=b.length/4; for(let i=0;i<n;i++){const v=b.readFloatLE(i*4); s+=v*v;} return Math.sqrt(s/n);};
  const diff=Math.abs(20*Math.log10(rms(head)/rms(tail))); check('bgm loop boundary RMS diff <=6dB', diff<=6, `diff=${diff.toFixed(2)}dB`);
  const first20=decodeRaw('assets/audio/bgm_stage1.ogg',['-t','0.02']); let mx=0; for(let i=0;i<first20.length/4;i++) mx=Math.max(mx,Math.abs(first20.readFloatLE(i*4)));
  check('bgm first 20ms not silent', mx>0.001, `max=${mx.toFixed(4)}`);
}
const seSpec={se_shot:[0.05,0.12],se_hit:[0.06,0.15],se_die:[0.30,0.60]};
for(const [n,[lo,hi]] of Object.entries(seSpec)){
  const d=ffprobeDur(`assets/audio/${n}.wav`); check(`${n} duration`, d>=lo&&d<=hi, `${d.toFixed(3)}s`);
  const pk=volumedetect(`assets/audio/${n}.wav`); check(`${n} peak -12..-3 dBFS`, pk>=-12&&pk<=-3, `max=${pk} dB`);
}
{ // low-frequency energy: die louder than shot after lowpass 150Hz
  const dieLP=volumedetect('assets/audio/se_die.wav',['-af','lowpass=f=150']); const shotLP=volumedetect('assets/audio/se_shot.wav',['-af','lowpass=f=150']);
  check('die low-freq energy > shot', dieLP>shotLP, `die=${dieLP} shot=${shotLP}`);
}
check('prototype has no createOscillator', !/createOscillator/.test(fs.readFileSync('prototype/phase-h.js','utf8')+fs.readFileSync('prototype/phase-h.html','utf8')));
// Spectrogram
try{ run('ffmpeg',['-hide_banner','-i','assets/audio/bgm_stage1.ogg','-lavfi','showspectrumpic=s=1024x512','-frames:v','1','tests/phase_h_bgm_spec.png']); check('spectrogram generated', fs.existsSync('tests/phase_h_bgm_spec.png')); }catch(e){ check('spectrogram generated',false,String(e)); }
// Browser checks
const srv=spawn(process.execPath,['serve.mjs',String(PORT),'--no-open'],{stdio:'ignore'});
await new Promise(r=>setTimeout(r,1200));
const CHROME=['C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe','C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'].find(fs.existsSync);
const browser=await puppeteer.launch({executablePath:CHROME,headless:true,args:['--no-sandbox','--use-gl=swiftshader','--autoplay-policy=no-user-gesture-required']});
const page=await browser.newPage(); await page.setViewport({width:480,height:640});
const errors=[]; page.on('pageerror',e=>errors.push(String(e))); page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
await page.goto(`http://localhost:${PORT}/prototype/phase-h.html?auto=1`,{waitUntil:'networkidle0',timeout:30000});
await new Promise(r=>setTimeout(r,2500));
const state=await page.evaluate(()=>({frame:window.__phaseH.frame,scroll:window.__phaseH.scroll,enemies:window.__phaseH.enemies.length,bullets:window.__phaseH.bullets.length,bgmLoop:window.__phaseH.bgmLoop,bgmDuration:window.__phaseH.bgmDuration,jsTimes:window.__phaseH.jsTimes,rafTimes:window.__phaseH.rafTimes}));
{ const rs=[...state.rafTimes].sort((a,b)=>a-b); const rp95=rs[Math.floor(rs.length*0.95)]||0; check('headless rAF p95 <=17.0ms', rp95<=17.0, `p95=${rp95.toFixed(3)}ms n=${rs.length}`); }
await page.keyboard.down('ArrowRight'); await new Promise(r=>setTimeout(r,300)); const bankFast=await page.evaluate(()=>window.__phaseH.bankIdx); await page.keyboard.up('ArrowRight'); await new Promise(r=>setTimeout(r,300)); const bankIdle=await page.evaluate(()=>window.__phaseH.bankIdx);
check('bank selection progresses by speed (idle 0, fast 2)', bankIdle===0 && bankFast===2, `idle=${bankIdle} fast=${bankFast}`);
check('bank thresholds 0/1/2 in source', /Math\.abs\(player\.vx\)<40\?0:Math\.abs\(player\.vx\)<140\?1:2/.test(fs.readFileSync('prototype/phase-h.js','utf8')));
check('prototype page errors=0', errors.length===0, errors.join('; '));
check('prototype state progressing', state.frame>10 && state.scroll.fg>0, `frame=${state.frame} fg=${state.scroll.fg.toFixed(1)}`);
check('prototype bgm loop flag', state.bgmLoop===true && state.bgmDuration>=45&&state.bgmDuration<=90, `loop=${state.bgmLoop} dur=${state.bgmDuration}`);
const sorted=[...state.jsTimes].sort((a,b)=>a-b); const p95=sorted[Math.floor(sorted.length*0.95)]||0;
check('JS draw p95 <=2.0ms', p95<=2.0, `p95=${p95.toFixed(3)}ms`);
await page.screenshot({path:'tests/phase_h_stage.png'});
await browser.close(); srv.kill();
const shot=decodePNG('tests/phase_h_stage.png'); check('screenshot 480x640', shot.w===480&&shot.h===640, `${shot.w}x${shot.h}`);
run(MAGICK,['tests/phase_h_stage.png','-sample','960x1280!','tests/phase_h_stage_2x.png']);
const shot2=decodePNG('tests/phase_h_stage_2x.png'); check('screenshot 2x 960x1280', shot2.w===960&&shot2.h===1280, `${shot2.w}x${shot2.h}`);
{ // 2x blocks uniform (Nearest): sample 200 2x2 blocks
  let bad=0,total=0; for(let y=0;y<200;y+=2) for(let x=0;x<200;x+=2){ total++; const idx=(y*shot2.w+x)*shot2.ch; const v0=shot2.px.slice(idx,idx+shot2.ch).join(',');
    for(const [dx,dy] of [[1,0],[0,1],[1,1]]) if(shot2.px.slice(((y+dy)*shot2.w+x+dx)*shot2.ch,((y+dy)*shot2.w+x+dx)*shot2.ch+shot2.ch).join(',')!==v0) bad++; }
  check('2x blocks uniform (Nearest)', bad===0, `bad=${bad}/${total}`);
}
console.log(results.join('\n'));
console.log(`\n${pass} passed, ${fail} failed`);
if(fail) process.exit(1);
