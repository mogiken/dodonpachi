// Phase H prototype: 480x640, Nearest (imageSmoothingEnabled=false), pre-rendered audio only.
// BGM/SE are decoded files; no runtime synthesis.
const W=480,H=640,canvas=document.getElementById('c'),ctx=canvas.getContext('2d');
ctx.imageSmoothingEnabled=false;
const load=(src)=>new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=rej;i.src=src;});
const imgs={};
async function loadAll(){
  const names=['far','sea_tile','mid_a','mid_b','fg_a'];
  for(const n of names) imgs[n]=await load(`../assets/v2/bg/${n}.png`);
  imgs.player={idle:await load('../assets/v2/player/player_idle.png')};
  for(const d of ['L','R']) for(let k=0;k<3;k++) imgs.player[`bank${d}${k}`]=await load(`../assets/v2/player/player_bank${d}_${k}.png`);
  imgs.enemy=[]; for(let k=0;k<4;k++) imgs.enemy.push(await load(`../assets/v2/enemy/small_${k}.png`));
  imgs.explosion=[]; for(let k=0;k<12;k++) imgs.explosion.push(await load(`../assets/v2/fx/explosion_${k}.png`));
  imgs.needle=await load('../assets/v2/bullets/needle.png');
  imgs.orb=await load('../assets/v2/bullets/orb.png');
}
let audioCtx=null,bgmBuf=null,seBufs={},bgmSource=null,bgmGain=null,lastSe={},activeSe=0;
async function startAudio(){
  if(audioCtx) { await audioCtx.resume(); return; }
  audioCtx=new (window.AudioContext||window.webkitAudioContext)();
  bgmGain=audioCtx.createGain(); bgmGain.gain.value=0.8; bgmGain.connect(audioCtx.destination);
  const fetchBuf=async(url)=>{const r=await fetch(url); const ab=await r.arrayBuffer(); return audioCtx.decodeAudioData(ab);};
  bgmBuf=await fetchBuf('../assets/audio/bgm_stage1.ogg');
  for(const n of ['shot','hit','die']) seBufs[n]=await fetchBuf(`../assets/audio/se_${n}.wav`);
  await audioCtx.resume();
  bgmSource=audioCtx.createBufferSource(); bgmSource.buffer=bgmBuf; bgmSource.loop=true; bgmSource.connect(bgmGain); bgmSource.start();
  window.__phaseH.audioStarted=true; window.__phaseH.bgmLoop=true; window.__phaseH.bgmDuration=bgmBuf.duration;
}
function playSe(name){
  if(!audioCtx||!seBufs[name]) return;
  const now=audioCtx.currentTime; if(lastSe[name] && now-lastSe[name]<0.08) return; // 80ms rate limit
  if(activeSe>=12) return; lastSe[name]=now; activeSe++;
  const s=audioCtx.createBufferSource(); s.buffer=seBufs[name]; s.connect(audioCtx.destination);
  s.onended=()=>activeSe--; s.start();
}
const keys={}; addEventListener('keydown',e=>{keys[e.key]=true; if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(e.key)) e.preventDefault(); if(e.key==='Enter') startAudio();});
addEventListener('keyup',e=>keys[e.key]=false);
document.getElementById('start').addEventListener('click',startAudio);
let loadPromise=null; function loadOnce(){ if(!loadPromise) loadPromise=loadAll().then(()=>requestAnimationFrame(frame)); return loadPromise; }
if(new URLSearchParams(location.search).get('auto')==='1') loadOnce().then(()=>startAudio().catch(()=>{})).catch(()=>{});
const player={x:240,y:520,vx:0,vy:0};
let enemies=[],bullets=[],explosions=[],spawnT=0,fireT=0,scroll={far:0,sea:0,mid_a:0,mid_b:0,fg:0};
window.__phaseH={frame:0,scroll,player,enemies,bullets,explosions,jsTimes:[],rafTimes:[],audioStarted:false,bgmLoop:false,bgmDuration:0,startAudio,playSe,imgs};
function drawTiled(img,off){ const h=img.height; let y=-(off%h); while(y<H){ ctx.drawImage(img,0,y); y+=h; } }
function drawSeaClipped(off){ const h=imgs.sea_tile.height, y0=280; ctx.save(); ctx.beginPath(); ctx.rect(0,y0,W,H-y0); ctx.clip(); let y=y0-(off%h); while(y<H){ ctx.drawImage(imgs.sea_tile,0,y); y+=h; } ctx.restore(); }
let last=performance.now();
function frame(now){
  const t0=performance.now(); const dt=Math.min(0.05,(now-last)/1000); last=now;
  window.__phaseH.frame++;
  const speeds={far:10,sea:40,mid_a:60,mid_b:80,fg:100};
  for(const k in speeds) scroll[k]=(scroll[k]+speeds[k]*dt)%100000;
  player.vx=((keys.ArrowRight||keys.d)?220:0)-((keys.ArrowLeft||keys.a)?220:0);
  player.vy=((keys.ArrowDown||keys.s)?220:0)-((keys.ArrowUp||keys.w)?220:0);
  player.x=Math.max(24,Math.min(W-24,player.x+player.vx*dt)); player.y=Math.max(24,Math.min(H-24,player.y+player.vy*dt));
  spawnT+=dt; if(spawnT>0.7){spawnT=0; enemies.push({x:40+Math.random()*400,y:-20,phase:Math.random()*6.28,frame:0});}
  fireT+=dt; if(fireT>0.12){fireT=0; bullets.push({x:player.x,y:player.y-32}); playSe('shot');}
  for(const b of bullets) b.y-=420*dt;
  bullets=bullets.filter(b=>b.y>-30);
  for(const e of enemies){ e.y+=90*dt; e.x+=Math.sin(e.phase+e.y*0.02)*40*dt; e.frame=((Math.floor(e.y/40)%4)+4)%4; }
  for(const b of bullets) for(const e of enemies) if(Math.abs(b.x-e.x)<20&&Math.abs(b.y-e.y)<20){ b.y=-999; explosions.push({x:e.x,y:e.y,frame:0,t:0}); e.y=-9999; playSe('hit'); }
  enemies=enemies.filter(e=>e.y<H+40&&e.y>-100);
  for(const x of explosions){ x.t+=dt; x.frame=Math.min(11,Math.floor(x.t*24)); }
  explosions=explosions.filter(x=>x.frame<11);
  ctx.imageSmoothingEnabled=false;
  drawTiled(imgs.far,scroll.far); drawSeaClipped(scroll.sea);
  drawTiled(imgs.mid_a,scroll.mid_a); drawTiled(imgs.mid_b,scroll.mid_b);
  for(const b of bullets) ctx.drawImage(imgs.needle,Math.round(b.x-6),Math.round(b.y));
  for(const e of enemies) ctx.drawImage(imgs.enemy[e.frame],Math.round(e.x-20),Math.round(e.y-20));
  for(const x of explosions) ctx.drawImage(imgs.explosion[x.frame],Math.round(x.x-32),Math.round(x.y-32));
  const bank=player.vx<-10?'L':player.vx>10?'R':null;
  const bankIdx=Math.abs(player.vx)<40?0:Math.abs(player.vx)<140?1:2;
  window.__phaseH.bankIdx=bankIdx; window.__phaseH.bank=bank;
  const pimg=bank?imgs.player[`bank${bank}${bankIdx}`]:imgs.player.idle;
  ctx.drawImage(pimg,Math.round(player.x-24),Math.round(player.y-32));
  drawTiled(imgs.fg_a,scroll.fg);
  window.__phaseH.jsTimes.push(performance.now()-t0); if(window.__phaseH.jsTimes.length>300) window.__phaseH.jsTimes.shift();
  window.__phaseH.rafTimes.push(now-(window.__phaseH._lastRaf||now)); window.__phaseH._lastRaf=now; if(window.__phaseH.rafTimes.length>300) window.__phaseH.rafTimes.shift();
  requestAnimationFrame(frame);
}
loadOnce().catch(e=>console.error(e));
