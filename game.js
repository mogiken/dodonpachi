import * as THREE from 'three';
// ===== DODONPACHI-STYLE STORM : 1 stage, boss, graze, chain, bombs, WebAudio SFX =====
const W=480,H=640, PLAY_W=440, PLAY_H=600;
const canvas=document.getElementById('game');
const renderer=new THREE.WebGLRenderer({canvas,antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
renderer.setSize(W,H);
const scene=new THREE.Scene(); scene.background=new THREE.Color(0x03030f);
const camera=new THREE.OrthographicCamera(-W/2,W/2,H/2,-H/2,0.1,100); camera.position.z=10;
scene.add(new THREE.AmbientLight(0xffffff,1.2));
const dir=new THREE.DirectionalLight(0xffffff,1.2); dir.position.set(0,0,5); scene.add(dir);
// helpers
const V=(x,y)=>new THREE.Vector3(x-W/2,y-H/2,0);
const rand=(a,b)=>a+Math.random()*(b-a);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function glowSprite(color,size=1){
  const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');
  const gr=g.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'#fff');gr.addColorStop(.35,color);gr.addColorStop(1,'rgba(0,0,0,0)');
  g.fillStyle=gr;g.fillRect(0,0,64,64);
  const t=new THREE.CanvasTexture(c);return new THREE.SpriteMaterial({map:t,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending});
}
const mats={};
function mat(color){ if(!mats[color]) mats[color]=glowSprite(color); return mats[color]; }
// Detailed character sprites drawn on canvas (player / enemies / boss)
function charTex(draw){ const c=document.createElement('canvas'); c.width=c.height=128; const g=c.getContext('2d'); draw(g,128); const t=new THREE.CanvasTexture(c); return new THREE.SpriteMaterial({map:t,transparent:true,depthWrite:false}); }
function charSprite(draw,scale){ const m=new THREE.Sprite(charTex(draw)); m.scale.set(scale,scale,1); return m; }
const blenderCache={};
function blenderSprite(name,fallbackDraw,scale){ if(blenderCache[name]){ const m=new THREE.Sprite(blenderCache[name]); m.scale.set(scale,scale,1); return m; }
  const m=new THREE.Sprite(charTex(fallbackDraw)); m.scale.set(scale,scale,1);
  new THREE.TextureLoader().load('assets/'+name+'.png', t=>{ const mat=new THREE.SpriteMaterial({map:t,transparent:true,depthWrite:false}); blenderCache[name]=mat; m.material=mat; }, undefined, ()=>{});
  return m; }
const drawPlayer=(g,S)=>{ g.translate(S/2,S/2); // wings
  g.fillStyle='rgba(120,220,255,.85)'; g.beginPath(); g.ellipse(-22,-6,20,10,-.5,0,7); g.ellipse(22,-6,20,10,.5,0,7); g.fill();
  // body: sleek arrow ship, cyan/white
  g.fillStyle='#eafcff'; g.beginPath(); g.moveTo(0,-34); g.lineTo(9,-8); g.lineTo(20,18); g.lineTo(8,26); g.lineTo(-8,26); g.lineTo(-20,18); g.lineTo(-9,-8); g.closePath(); g.fill();
  g.fillStyle='#19b6ff'; g.beginPath(); g.moveTo(0,-34); g.lineTo(6,-6); g.lineTo(0,22); g.lineTo(-6,-6); g.closePath(); g.fill();
  g.fillStyle='#ffdf00'; g.beginPath(); g.arc(0,-2,5,0,7); g.fill(); // cockpit
  g.fillStyle='#ff8800'; g.fillRect(-4,24,8,6); }; // engine
const drawFighter=(g,S)=>{ g.translate(S/2,S/2); g.fillStyle='rgba(255,80,140,.95)'; g.beginPath(); g.ellipse(-24,-2,22,11,.4,0,7); g.ellipse(24,-2,22,11,-.4,0,7); g.fill();
  g.fillStyle='#ff2244'; g.beginPath(); g.moveTo(0,34); g.lineTo(12,4); g.lineTo(26,-18); g.lineTo(8,-10); g.lineTo(-8,-10); g.lineTo(-26,-18); g.lineTo(-12,4); g.closePath(); g.fill();
  g.fillStyle='#ffdf00'; g.beginPath(); g.arc(0,-4,8,0,7); g.fill(); g.fillStyle='#111'; g.beginPath(); g.arc(0,-4,4,0,7); g.fill(); };
const drawTank=(g,S)=>{ g.translate(S/2,S/2); g.fillStyle='#ff8800'; g.fillRect(-30,-16,60,32); g.fillStyle='#cc5500'; g.fillRect(-30,8,60,8);
  g.fillStyle='#ffe9aa'; g.fillRect(-24,-10,48,10); g.fillStyle='#333'; g.fillRect(-6,-26,12,12); g.fillStyle='#ffdf00'; g.beginPath(); g.arc(0,-2,7,0,7); g.fill();
  g.fillStyle='#222'; for(let x=-24;x<=24;x+=12) g.fillRect(x,14,6,6); };
const drawOrbiter=(g,S)=>{ g.translate(S/2,S/2); g.fillStyle='#aa44ff'; g.beginPath(); for(let i=0;i<6;i++){ const a=i*Math.PI/3; g.lineTo(Math.cos(a)*26,Math.sin(a)*26);} g.closePath(); g.fill();
  g.fillStyle='#fff'; g.beginPath(); g.arc(0,0,10,0,7); g.fill(); g.fillStyle='#aa44ff'; g.beginPath(); g.arc(0,0,5,0,7); g.fill(); };
const drawBoss=(g,S)=>{ g.translate(S/2,S/2); // Hibachi: giant bee
  g.fillStyle='rgba(255,220,120,.9)'; g.beginPath(); g.ellipse(-38,-14,30,14,-.4,0,7); g.ellipse(38,-14,30,14,.4,0,7); g.fill();
  g.fillStyle='#ff2244'; g.beginPath(); g.ellipse(0,0,34,26,0,0,7); g.fill();
  g.fillStyle='#111'; for(let x=-22;x<=22;x+=14) g.fillRect(x,-24,7,48);
  g.fillStyle='#ffdf00'; g.beginPath(); g.arc(0,-14,11,0,7); g.fill(); g.fillStyle='#111'; g.beginPath(); g.arc(-4,-16,3,0,7); g.arc(4,-16,3,0,7); g.fill();
  g.strokeStyle='#ffdf00'; g.lineWidth=4; g.beginPath(); g.moveTo(-14,22); g.lineTo(-22,38); g.moveTo(14,22); g.lineTo(22,38); g.stroke(); };
// background: starfield layers + nebula sprites
const stars=[];
for(let i=0;i<220;i++){const s=new THREE.Sprite(mat(['#ffffff','#88ccff','#ffccff','#ffeeaa'][i%4]));const sc=rand(.5,2.2);s.scale.set(sc,sc,1);s.position.set(rand(-W/2,W/2),rand(-H/2,H/2),-2-(i%3));s.userData.speed=rand(20,90)*(1+(i%3)*.4);s.userData.base=sc;scene.add(s);stars.push(s);}
const nebulae=[];
for(let i=0;i<8;i++){const n=new THREE.Sprite(glowSprite(['#3355ff','#ff3388','#33aaff','#aa55ff'][i%4]));n.scale.set(rand(150,240),rand(150,240),1);n.position.set(rand(-W/2,W/2),rand(-H/2,H/2),-4);n.material.opacity=.32;n.material.depthWrite=false;scene.add(n);nebulae.push(n);}
// speed streaks: elongated star trails for warp feel
const streaks=[];
for(let i=0;i<28;i++){const s=new THREE.Sprite(mat(['#ffffff','#88ccff','#ffccff'][i%3]));const sy=rand(14,30);s.scale.set(2,sy,1);s.position.set(rand(-W/2,W/2),rand(-H/2,H/2),-1);s.userData.speed=rand(260,520);s.userData.baseY=sy;scene.add(s);streaks.push(s);}
// ground grid (scrolling)
const gridTex=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');g.strokeStyle='#224488';g.lineWidth=2;g.strokeRect(0,0,128,128);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(4,6);return t;})();
const grid=new THREE.Mesh(new THREE.PlaneGeometry(W,H),new THREE.MeshBasicMaterial({map:gridTex,transparent:true,opacity:.16}));grid.position.z=-3;scene.add(grid);
// ===== Audio (synthesized, no assets) =====
let AC=null, master, musicTimer=null;
function audio(){ if(!AC){AC=new (window.AudioContext||window.webkitAudioContext)(); master=AC.createGain(); master.gain.value=.5; master.connect(AC.destination);} if(AC.state==='suspended') AC.resume(); return AC; }
function beep(freq,dur,type='square',vol=.15,slide=0){ try{const ac=audio(),o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(freq,ac.currentTime); if(slide) o.frequency.exponentialRampToValueAtTime(Math.max(30,freq+slide),ac.currentTime+dur); g.gain.setValueAtTime(vol,ac.currentTime); g.gain.exponentialRampToValueAtTime(.001,ac.currentTime+dur); o.connect(g);g.connect(master);o.start();o.stop(ac.currentTime+dur);}catch(e){} }
function noise(dur=.2,vol=.2){ try{const ac=audio(),len=ac.sampleRate*dur,buf=ac.createBuffer(1,len,ac.sampleRate),d=buf.getChannelData(0);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*(1-i/len);const s=ac.createBufferSource();s.buffer=buf;const g=ac.createGain();g.gain.value=vol;s.connect(g);g.connect(master);s.start();}catch(e){} }
const sfx={shot:()=>beep(880,.06,'square',.05,-300), hit:()=>{beep(220,.08,'sawtooth',.12,-120);noise(.08,.08)}, enemyDie:()=>{beep(160,.18,'sawtooth',.18,-120);noise(.2,.18)}, graze:()=>beep(1320,.09,'sine',.14,400), bomb:()=>{noise(.6,.35);beep(60,.6,'sine',.3,-30)}, playerDie:()=>{noise(.5,.3);beep(300,.5,'sawtooth',.2,-250)}, bossHit:()=>beep(180,.05,'square',.08,-60), power:()=>beep(660,.15,'sine',.15,440)};
let musicStep=0;
function musicTick(){ if(!AC) return; const scale=[110,130.8,164.8,196,220,261.6,329.6,392]; const f=scale[musicStep%8]*(musicStep%16>=8?2:1); beep(f,.12,'triangle',.07); if(musicStep%4===0) beep(f/2,.2,'sine',.08); musicStep++; }
// ===== Entities =====
const player={mesh:null,x:W/2,y:90,alive:true,inv:0,respawn:0,hitR:5, speed:340, focus:false};
function makePlayer(){ const g=new THREE.Group();
  const glow=new THREE.Sprite(mat('#33ccff')); glow.scale.set(72,72,1); g.add(glow);
  g.add(blenderSprite('player',drawPlayer,64));
  g.position.copy(V(player.x,player.y)); scene.add(g); player.mesh=g;
  // visible hitbox: pulsing white ring + core dot (hitR=5, shown larger for readability)
  const ring=charSprite((gg,S)=>{ gg.translate(S/2,S/2); gg.strokeStyle='#ffffff'; gg.lineWidth=4; gg.beginPath(); gg.arc(0,0,18,0,7); gg.stroke(); gg.fillStyle='#ffffff'; gg.beginPath(); gg.arc(0,0,4,0,7); gg.fill(); },100);
  ring.position.copy(V(player.x,player.y)); ring.position.z=5; scene.add(ring); player.hitRing=ring;
  const core=new THREE.Sprite(mat('#ffffff')); core.scale.set(10,10,1); core.position.copy(V(player.x,player.y)); core.position.z=6; scene.add(core); player.hitCore=core; }
makePlayer();
const bullets=[], ebullets=[], enemies=[], particles=[], pickups=[];
function spawnBullet(x,y,dx,dy,pow=1){ const s=new THREE.Sprite(mat('#ffdd33')); s.scale.set(14*pow,22*pow,1); s.position.copy(V(x,y)); s.position.z=2; scene.add(s); bullets.push({mesh:s,x,y,dx,dy,pow,dmg:10*pow}); }
function spawnEBullet(x,y,dx,dy,type='orb'){ burst(x,y,'#ff3355',2,60,.18); let mesh;
  if(type==='orb'){ mesh=new THREE.Sprite(mat('#ff3355')); mesh.scale.set(20,20,1); }
  else if(type==='ring'){ mesh=new THREE.Sprite(mat('#ff88ff')); mesh.scale.set(16,16,1); }
  else { mesh=new THREE.Sprite(mat('#ffaa00')); mesh.scale.set(26,14,1); }
  mesh.position.copy(V(x,y)); mesh.position.z=1; scene.add(mesh);
  ebullets.push({mesh,x,y,dx,dy,type,hitR:type==='orb'?9:8, grazed:false, life:12});
}
function burst(x,y,color,n=14,spd=160,life=.5){ for(let i=0;i<n;i++){ const a=rand(0,Math.PI*2),v=rand(spd*.3,spd); const s=new THREE.Sprite(mat(color)); s.scale.set(rand(8,18),rand(8,18),1); s.position.copy(V(x,y)); s.position.z=3; scene.add(s); particles.push({mesh:s,x,y,dx:Math.cos(a)*v,dy:Math.sin(a)*v,life:rand(life*.5,life),max:life}); } }
function spawnEnemy(kind,x,y,hp,score=100){
  let mesh, r=14;
  const glowCol=kind==='tank'?'#ff8800':kind==='orbiter'?'#aa44ff':kind==='boss'?'#ff2244':'#ff4466';
  const glow=new THREE.Sprite(mat(glowCol)); const gs=kind==='tank'?110:kind==='boss'?180:84; glow.scale.set(gs,gs,1);
  if(kind==='fighter'){ mesh=new THREE.Group(); mesh.add(glow); mesh.add(blenderSprite('fighter',drawFighter,72)); r=16; }
  else if(kind==='tank'){ mesh=new THREE.Group(); mesh.add(glow); mesh.add(blenderSprite('tank',drawTank,96)); r=24; }
  else if(kind==='orbiter'){ mesh=new THREE.Group(); mesh.add(glow); mesh.add(charSprite(drawOrbiter,72)); r=15; }
  else { mesh=new THREE.Group(); mesh.add(glow); mesh.add(blenderSprite('boss',drawBoss,130)); r=42; }
  mesh.position.copy(V(x,y)); scene.add(mesh);
  if(y>H-60) burst(x,y, glowCol, 6, 90, .3);
  enemies.push({mesh,kind,x,y,hp,maxHp:hp,r,score,fireT:rand(.4,1.2),phase:rand(0,6),boss:false,dead:false});
  return enemies[enemies.length-1];
}
let boss=null;
function spawnBoss(){ boss=spawnEnemy('boss',W/2,110,900,5000); boss.boss=true; boss.r=42; boss.mesh.scale.set(2.2,2.2,1); boss.phaseT=0; boss.pattern=0; banner('緋蜂','HIBACHI'); $('bossBarWrap').style.display='block'; shake=20; burst(W/2,110,'#ff2244',40,260,.8); burst(W/2,110,'#ffffff',20,140,.4); const br=new THREE.Sprite(mat('#ff2244')); br.scale.set(10,10,1); br.position.copy(V(W/2,110)); br.position.z=4; scene.add(br); particles.push({mesh:br,x:W/2,y:110,dx:0,dy:0,life:.6,max:.6,ring:true,ringScale:380}); beep(80,.8,'sawtooth',.25,-40); }
// state
let state='title', score=0, chain=0, chainT=0, lives=3, power=1, bombs=3, maxBombs=3, graze=0, kills=0, shake=0, time=0, stageT=0, shotT=0, bossSpawned=false, ended=false;
let gp=0, chainVals=[], deaths=0, bossHits=0, bossHitT=0, beeCount=0, beeBase=100, beeSpots=[];
function awardChain(){ if(!chainVals.length) return; let total=0; for(let i=0;i<chainVals.length;i++) total+=(chainVals.length-i)*chainVals[i]; score+=total; if(chain>=10) banner(`CHAIN ${chain} HIT! +${total.toLocaleString()}`); chainVals=[]; chain=0; gp=0; }
function addHit(base){ chain++; chainVals.push(base); gp=Math.min(1,gp+.45); chainT=2; }
const $=id=>document.getElementById(id);
function banner(t,en=''){ const b=$('banner'); b.textContent=t; b.dataset.en=en; b.style.opacity=1; setTimeout(()=>b.style.opacity=0,1600); }
function updateHUD(){ const sp=$('stageProg'); if(sp) sp.style.width=Math.min(100,stageT/28*100)+'%'; $('score').textContent=score.toLocaleString(); $('chain').textContent=chain; $('chain').style.filter=chain>=20?'brightness(1.8) saturate(1.6)':'none'; $('powerVal').textContent=power; $('bombs').textContent=bombs+'/'+maxBombs; $('lives').textContent='♥'.repeat(Math.max(0,lives))||'—'; $('gpFill').style.width=(gp*100)+'%'; $('gpFill').style.filter=gp>.8?'brightness(1.8) saturate(1.5)':'none'; $('bossHits').textContent=boss&&!boss.dead?`BOSS HIT ${bossHits}`:''; if(boss&&!boss.dead){ $('bossFill').style.width=Math.max(0,boss.hp/boss.maxHp*100)+'%'; $('bossFill').style.filter=boss.hp/boss.maxHp<.3?'brightness(2.2) saturate(2)':'none'; } }
// input
const keys={}; let touchActive=false, touchX=null, touchY=null, touchStartX=0, touchStartY=0, touchBaseX=0, touchBaseY=0;
addEventListener('keydown',e=>{ keys[e.key.toLowerCase()]=true; if(['arrowup','arrowdown','arrowleft','arrowright',' '].includes(e.key.toLowerCase())) e.preventDefault(); if(e.key.toLowerCase()==='p') togglePause(); });
addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
const wrapEl=$('wrap');
wrapEl.addEventListener('pointerdown',e=>{ if(state!=='playing')return; touchActive=true; touchStartX=e.clientX; touchStartY=e.clientY; touchBaseX=player.x; touchBaseY=player.y; });
wrapEl.addEventListener('pointermove',e=>{ if(touchActive){ touchX=e.clientX; touchY=e.clientY; } });
wrapEl.addEventListener('pointerup',()=>touchActive=false);
function bindBtn(id,down,up){ const el=$(id); el.addEventListener('pointerdown',e=>{e.preventDefault();down();}); el.addEventListener('pointerup',()=>up&&up()); el.addEventListener('pointerleave',()=>up&&up()); }
bindBtn('btnBomb',()=>{ if(state==='playing') doBomb(); });
let paused=false;
function togglePause(){ if(state!=='playing')return; paused=!paused; banner(paused?'PAUSE':'GO!'); }
function startGame(){ try{audio();}catch(e){} $('overlay').style.display='none'; document.body.classList.add('playing'); state='playing'; stageT=0; window._warned=false; window._wave10=false; window._wave20=false; window._wave10=false; banner('侵攻','INVASION'); if(!musicTimer) musicTimer=setInterval(musicTick,220); for(let i=0;i<5;i++) spawnEnemy('fighter',60+i*90,600-i*40,30,100); }
$('startBtn').addEventListener('click',startGame);
if(new URLSearchParams(location.search).has('auto')){ const tryStart=()=>{ if(state!=='playing') startGame(); }; setTimeout(tryStart,300); setTimeout(tryStart,1500); }
// shooting
function fire(){ if(!player.alive) return; burst(player.x,player.y+16,'#ffdd33',2,50,.15); const y=player.y+14;
  spawnBullet(player.x,y,0,560,1);
  if(power>=2){ spawnBullet(player.x-14,y-4,-50,540,1); spawnBullet(player.x+14,y-4,50,540,1); }
  if(power>=3){ spawnBullet(player.x-24,y-10,-100,520,.8); spawnBullet(player.x+24,y-10,100,520,.8); }
  if(power>=4){ spawnBullet(player.x,y+6,0,640,1.3); }
  sfx.shot();
}
function doBomb(){ if(!player.alive||bombs<=0||state!=='playing')return; bombs--; sfx.bomb(); shake=18; awardChain();
  const ring=new THREE.Sprite(mat('#ffffff')); ring.scale.set(20,20,1); ring.position.copy(V(player.x,player.y)); ring.position.z=4; scene.add(ring);
  particles.push({mesh:ring,x:player.x,y:player.y,dx:0,dy:0,life:.7,max:.7,ring:true});
  const ring2=new THREE.Sprite(mat('#ffaa00')); ring2.scale.set(10,10,1); ring2.position.copy(V(player.x,player.y)); ring2.position.z=4; scene.add(ring2);
  particles.push({mesh:ring2,x:player.x,y:player.y,dx:0,dy:0,life:.9,max:.9,ring:true,ringScale:520});
  for(let i=ebullets.length-1;i>=0;i--){ scene.remove(ebullets[i].mesh); ebullets.splice(i,1); }
  enemies.forEach(e=>{ if(!e.dead){ e.hp-=120; burst(e.x,e.y,'#ffaa00',10,140,.4); if(e.hp<=0) killEnemy(e); } });
  player.inv=Math.max(player.inv,1.2);
  banner('💥 BOMB!','SPREAD');
}
// stage script: waves by time
function stageScript(dt){
  stageT+=dt;
  const t=stageT;
  // simple deterministic-ish waves, beginner friendly
  if(Math.floor(t*2)!==Math.floor((t-dt)*2)){
    const row=5; for(let i=0;i<row;i++) spawnEnemy('fighter', 60+i*90, H+30, 30, 100);
  }
  if(t>=10 && !window._wave10){ window._wave10=true; banner('第2波','WAVE 2'); burst(W/2,H-40,'#ffdf00',20,180,.5); }
  if(t>=20 && !window._wave20){ window._wave20=true; banner('第3波','WAVE 3'); burst(W/2,H-40,'#ff44ff',20,180,.5); }
  if(t>8 && Math.floor(t)%3===0 && Math.floor(t)!==Math.floor(t-dt)) for(let i=0;i<3;i++) spawnEnemy('orbiter', rand(60,W-60), H+30, 45, 200);
  if(t>14 && Math.floor(t/6)!==Math.floor((t-dt)/6)) spawnEnemy('tank', rand(80,W-80), H+30, 140, 400);
  if(t>=10 && !window._wave10){ window._wave10=true; banner('第2波','WAVE 2'); }
  if(t>20 && !window._midboss){ window._midboss=true; const m=spawnEnemy('tank',W/2,H+30,320,2000); m.boss=false; m.r=30; m.mesh.scale.set(1.6,1.6,1); banner('雷光','RAIKOU'); }
  if(t>24 && Math.floor(t)%4===0 && Math.floor(t)!==Math.floor(t-dt)) for(let i=0;i<4;i++) spawnEnemy('fighter', 50+i*120, H+30, 30, 100);
  if(t>25 && !window._warned){ window._warned=true; banner('⚠ 警告','WARNING'); shake=Math.max(shake,12); burst(W/2,H-40,'#ff2244',30,220,.6); burst(W/2,H-40,'#ffffff',12,120,.25); }
  if(t>28 && !bossSpawned){ bossSpawned=true; spawnBoss(); }
  if(t>28 && boss && boss.dead && !ended){ ended=true; saveHi(); burst(W/2,H/2,'#ffdf00',40,300,.9); burst(W/2,H/2,'#ff44ff',30,240,.8); burst(W/2,H/2,'#33ccff',30,240,.8); setTimeout(()=>{ state='clear'; $('overlay').style.display='flex'; $('overlay').querySelector('h1').innerHTML='STAGE CLEAR!<br><span>🎉</span>'; $('startBtn').textContent='▶ もう一度プレイ'; resetGame(); },1200); }
}
function resetGame(){ score=0;chain=0;chainVals=[];gp=0;lives=3;power=1;bombs=3;maxBombs=3;graze=0;kills=0;deaths=0;bossHits=0;beeCount=0;beeBase=100;stageT=0;bossSpawned=false;ended=false;window._midboss=false;window._wave10=false;window._wave20=false;window._warned=false;boss=null; player.alive=true; player.x=W/2; player.y=90; player.inv=1; updateHUD(); }
function saveHi(){ try{ const hi=+localStorage.getItem('ddp_hi')||0; if(score>hi){ localStorage.setItem('ddp_hi',score); banner(`🏆 NEW RECORD! ${score.toLocaleString()}`); } }catch(e){} }
try{ const hi=+localStorage.getItem('ddp_hi')||0; if(hi>0) $('hiScore').textContent=`🏆 ハイスコア ${hi.toLocaleString()}`; }catch(e){}
// enemy AI
function enemyUpdate(e,dt){
  if(e.boss){
    e.phaseT=(e.phaseT||0)+dt;
    e.x=W/2+Math.sin(e.phaseT*.5)*110; e.y=110+Math.sin(e.phaseT*.9)*22;
    if(e.phaseT>4){ e.pattern=(e.pattern+1)%3; e.phaseT=0; shake=Math.max(shake,10); burst(e.x,e.y,'#ff2244',24,200,.5); banner(['螺旋','リング','狙撃'][e.pattern],['SPIRAL','RING','AIM'][e.pattern]); }
    const interval=e.pattern===0?.16:e.pattern===1?.9:.35;
    e.fireT-=dt;
    if(e.fireT<=0){ e.fireT=interval;
      if(e.pattern===0){ const a=e.phaseT*2.2; spawnEBullet(e.x,e.y,Math.cos(a)*95,Math.sin(a)*95+40,'orb'); spawnEBullet(e.x,e.y,Math.cos(a+Math.PI)*95,Math.sin(a+Math.PI)*95+40,'orb'); }
      else if(e.pattern===1){ for(let i=0;i<12;i++){ const a=i/12*Math.PI*2+e.phaseT; spawnEBullet(e.x,e.y,Math.cos(a)*85,Math.sin(a)*85,'ring'); } }
      else { const dx=player.x-e.x, dy=player.y-e.y, d=Math.hypot(dx,dy)||1; spawnEBullet(e.x,e.y,dx/d*130,dy/d*130,'orb'); spawnEBullet(e.x+20,e.y,dx/d*110,dy/d*110,'orb'); spawnEBullet(e.x-20,e.y,dx/d*110,dy/d*110,'orb'); }
    }
    return;
  }
  e.y-= (e.kind==='tank'?55:95)*dt;
  if(e.kind==='fighter') e.x+=Math.sin(time*2+e.phase)*40*dt;
  if(e.kind==='orbiter'){ e.x+=Math.cos(time*3+e.phase)*70*dt; e.y+=Math.sin(time*2+e.phase)*20*dt; }
  e.fireT-=dt;
  if(e.fireT<=0 && e.y<H-40 && e.y>40){ e.fireT=rand(1.2,2.2)*(stageT>20?.75:1);
    const dx=player.x-e.x, dy=player.y-e.y, d=Math.hypot(dx,dy)||1;
    const spd=(e.kind==='tank'?95:75)*(stageT>20?1.15:1);
    spawnEBullet(e.x,e.y-10,dx/d*spd,dy/d*spd, e.kind==='tank'?'wide':'orb');
    if(e.kind==='tank') spawnEBullet(e.x,e.y-10,-dx/d*spd*.6,Math.abs(dy/d)*spd*.8,'orb');
  }
  if(e.y<-40) e.dead=true;
}
function scorePopup(x,y,txt){ const c=document.createElement('canvas'); c.width=160; c.height=40; const g=c.getContext('2d'); g.font='bold 28px sans-serif'; g.textAlign='center'; g.fillStyle='#fff'; g.strokeStyle='#ff8800'; g.lineWidth=4; g.strokeText(txt,80,30); g.fillText(txt,80,30); const tex=new THREE.CanvasTexture(c); const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,depthWrite:false})); sp.scale.set(70,18,1); sp.position.copy(V(x,y)); sp.position.z=5; scene.add(sp); particles.push({mesh:sp,x,y,dx:0,dy:55,life:.8,max:.8}); }
function killEnemy(e){ e.dead=true; kills++; addHit(e.score); scorePopup(e.x,e.y,'+'+e.score.toLocaleString()); scorePopup(e.x,e.y,'+'+e.score.toLocaleString()); burst(e.x,e.y, e.kind==='tank'?'#ff8800':'#ff4466', e.boss?60:16, e.boss?260:170, .6); burst(e.x,e.y,'#ffffff', e.boss?20:6, 90, .22); const ring=new THREE.Sprite(mat('#ffffff')); ring.scale.set(10,10,1); ring.position.copy(V(e.x,e.y)); ring.position.z=4; scene.add(ring); particles.push({mesh:ring,x:e.x,y:e.y,dx:0,dy:0,life:.45,max:.45,ring:true,ringScale:e.boss?320:130}); sfx.enemyDie(); shake=Math.max(shake, e.boss?22:5);
  const r=Math.random();
  if(r<.12){ const p=new THREE.Sprite(mat('#ffdf00')); p.scale.set(18,18,1); p.position.copy(V(e.x,e.y)); scene.add(p); pickups.push({mesh:p,x:e.x,y:e.y,type:'power'}); }
  else if(r<.18){ const p=new THREE.Sprite(mat('#ff8800')); p.scale.set(18,18,1); p.position.copy(V(e.x,e.y)); scene.add(p); pickups.push({mesh:p,x:e.x,y:e.y,type:'bomb'}); }
  else if(r<.30){ const p=new THREE.Sprite(mat('#ffffff')); p.scale.set(14,14,1); p.position.copy(V(e.x,e.y)); scene.add(p); pickups.push({mesh:p,x:e.x,y:e.y,type:'star'}); }
  if(e.boss){ $('bossBarWrap').style.display='none'; const bonus=200000+bossHits*3000; score+=bonus; banner(`BOSS DOWN! +${bonus.toLocaleString()} (HIT ${bossHits})`); if(deaths===0){ score+=200000; banner('NO MISS BONUS +200,000!'); } }
  scene.remove(e.mesh);
}
function playerDie(){ if(player.inv>0) return; player.alive=false; player.respawn=1.6; lives--; deaths++; power=Math.max(1,power-1); maxBombs=Math.min(6,maxBombs+1); bombs=maxBombs; awardChain(); updateHUD(); burst(player.x,player.y,'#33ccff',30,220,.7); const pr=new THREE.Sprite(mat('#33ccff')); pr.scale.set(10,10,1); pr.position.copy(V(player.x,player.y)); pr.position.z=4; scene.add(pr); particles.push({mesh:pr,x:player.x,y:player.y,dx:0,dy:0,life:.5,max:.5,ring:true,ringScale:220}); sfx.playerDie(); shake=16;
  if(lives<0){ state='gameover'; saveHi(); banner('GAME OVER'); setTimeout(()=>{ $('overlay').style.display='flex'; $('overlay').querySelector('h1').innerHTML='GAME OVER<br><span>💀</span>'; $('startBtn').textContent='▶ リトライ'; resetGame(); },1000); }
}
let last=performance.now();
function loop(now){
  requestAnimationFrame(loop);
  const dt=Math.min(.033,(now-last)/1000); last=now;
  time+=dt;
  // bg scroll (always, so title screen is alive)
  stars.forEach((s,i)=>{ s.position.y-=s.userData.speed*dt; const tw=s.userData.base*(1+.3*Math.sin(time*3+i)); s.scale.set(tw,tw,1); if(s.position.y<-H/2){ s.position.y=H/2; s.position.x=rand(-W/2,W/2);} });
  streaks.forEach((s,i)=>{ s.position.y-=s.userData.speed*dt; s.scale.set(2,s.userData.baseY*(1+.25*Math.sin(time*4+i)),1); if(s.position.y<-H/2){ s.position.y=H/2; s.position.x=rand(-W/2,W/2);} });
  nebulae.forEach((n,i)=>{ n.position.y-=12*dt; n.material.opacity=.38+.14*Math.sin(time*2+i); n.material.rotation+=dt*.15; if(n.position.y<-H/2) n.position.y=H/2; });
  gridTex.offset.y+=dt*.6; grid.material.opacity=.13+.05*Math.sin(time*1.5);
  const dispY=state==='playing'?player.y:90+Math.sin(time*2)*8;
  if(player.mesh && state!=='playing') player.mesh.position.copy(V(player.x,dispY));
  if(player.hitRing){ const pulse=1+.18*Math.sin(time*8); player.hitRing.visible=player.alive; player.hitRing.position.copy(V(player.x,dispY)); player.hitRing.position.z=5; player.hitRing.scale.set(100*pulse,100*pulse,1); player.hitRing.material.opacity=player.inv>0?.55:1;
    if(player.hitCore){ player.hitCore.visible=player.alive; player.hitCore.position.copy(V(player.x,dispY)); player.hitCore.position.z=6; const cp=1+.25*Math.sin(time*8+1); player.hitCore.scale.set(10*cp,10*cp,1); } }
  if(state!=='playing' && player.mesh){ player.mesh.position.copy(V(player.x, player.y+Math.sin(time*2)*6)); }
  if(state==='playing' && !paused){
    // player move
    const spd=340;
    gp=Math.max(0,gp-.35*dt); if(gp<=0&&chainVals.length) awardChain();
    if(bossHitT>0){ bossHitT-=dt; if(bossHitT<=0) bossHits=Math.max(0,bossHits-2); }
    if(Math.floor(stageT*2)!==Math.floor((stageT-dt)*2) && stageT<28 && Math.random()<.5){ const s=new THREE.Sprite(mat('#ffcc00')); s.scale.set(22,22,1); const bx=rand(60,W-60); s.position.copy(V(bx,H+20)); scene.add(s); pickups.push({mesh:s,x:bx,y:H+20,type:'bee'}); }
    if(keys['arrowleft']||keys['a']) player.x-=spd*dt;
    if(keys['arrowright']||keys['d']) player.x+=spd*dt;
    if(keys['arrowup']||keys['w']) player.y+=spd*dt;
    if(keys['arrowdown']||keys['s']) player.y-=spd*dt;
    if(touchActive){ const r=canvas.getBoundingClientRect(); player.x=clamp(touchBaseX+(touchX-touchStartX)/r.width*W, 20, W-20); player.y=clamp(touchBaseY-(touchY-touchStartY)/r.height*H, 20, H-20); }
    player.x=clamp(player.x,20,W-20); player.y=clamp(player.y,20,H-20);
    if(player.inv>0) player.inv-=dt;
    if(!player.alive){ player.respawn-=dt; if(player.respawn<=0 && lives>=0){ player.alive=true; player.x=W/2; player.y=90; player.inv=2; burst(player.x,player.y,'#33ccff',16,140,.4); } }
    if(player.alive && player.mesh) player.mesh.visible=player.inv<=0 || Math.floor(time*12)%2===0;
    if(player.mesh) player.mesh.position.copy(V(player.x,player.y));
    if(player.alive && Math.random()<.6) burst(player.x,player.y-12, Math.sin(time*10)>0?'#33ccff':'#ff8800',1,30,.3); // engine trail pulse
    // auto-fire: move only, no shot button needed
    shotT-=dt;
    if(player.alive && shotT<=0){ shotT=.13; fire(); }
    if((keys['x']||keys[' ']) && !keys._bombHeld){ keys._bombHeld=true; doBomb(); } if(!keys['x']) keys._bombHeld=false;
    stageScript(dt);
    // enemies
    for(let i=enemies.length-1;i>=0;i--){ const e=enemies[i]; if(e.dead){ enemies.splice(i,1); continue; } enemyUpdate(e,dt); if(e.dead){ enemies.splice(i,1); continue; } e.mesh.position.copy(V(e.x,e.y)); e.mesh.rotation.z+=dt*2; if(e.mesh.children[0]){ const gs=e.kind==='boss'?180:e.kind==='tank'?110:84; const gp2=1+.12*Math.sin(time*4+e.phase); e.mesh.children[0].scale.set(gs*gp2,gs*gp2,1); } }
    // player bullets (also cancel enemy bullets = 弾消し, +HIT)
    for(let i=bullets.length-1;i>=0;i--){ const b=bullets[i]; if(Math.random()<.9) burst(b.x,b.y-8,'#ffdd33',1,10,.18); b.x+=b.dx*dt; b.y+=b.dy*dt; const bp=1+.15*Math.sin(time*12+i); b.mesh.scale.set(14*b.pow*bp,22*b.pow*bp,1); b.mesh.position.copy(V(b.x,b.y)); if(b.y>H+20){ scene.remove(b.mesh); bullets.splice(i,1); continue; }
      let consumed=false;
      for(let j=ebullets.length-1;j>=0;j--){ if(Math.hypot(b.x-ebullets[j].x,b.y-ebullets[j].y)<14){ burst(b.x,b.y,'#ffffff',4,80,.22); const cr=new THREE.Sprite(mat('#ffffff')); cr.scale.set(8,8,1); cr.position.copy(V(b.x,b.y)); cr.position.z=4; scene.add(cr); particles.push({mesh:cr,x:b.x,y:b.y,dx:0,dy:0,life:.25,max:.25,ring:true,ringScale:60}); scene.remove(ebullets[j].mesh); ebullets.splice(j,1); scene.remove(b.mesh); bullets.splice(i,1); addHit(100); consumed=true; break; } }
      if(consumed) continue;
      for(const e of enemies){ if(!e.dead && Math.hypot(b.x-e.x,b.y-e.y)<e.r+8){ e.hp-=b.dmg; burst(b.x,b.y,'#ffdd33',3,80,.2); const hr=new THREE.Sprite(mat('#ffffff')); hr.scale.set(8,8,1); hr.position.copy(V(b.x,b.y)); hr.position.z=4; scene.add(hr); particles.push({mesh:hr,x:b.x,y:b.y,dx:0,dy:0,life:.2,max:.2,ring:true,ringScale:40}); sfx.hit(); scene.remove(b.mesh); bullets.splice(i,1); if(e.hp<=0) killEnemy(e); break; } }
    }
    for(let i=beeSpots.length-1;i>=0;i--){ beeSpots[i].y-=70*dt; beeSpots[i].mesh.position.copy(V(beeSpots[i].x,beeSpots[i].y)); if(beeSpots[i].y<-20){ scene.remove(beeSpots[i].mesh); beeSpots.splice(i,1); } }
    // enemy bullets
    for(let i=ebullets.length-1;i>=0;i--){ const b=ebullets[i]; if(Math.random()<.7) burst(b.x,b.y,'#ff3355',1,8,.15); b.x+=b.dx*dt; b.y+=b.dy*dt; b.life-=dt; const ep=1+.2*Math.sin(time*10+i); b.mesh.scale.set(16*ep,16*ep,1); b.mesh.position.copy(V(b.x,b.y)); b.mesh.material.rotation+=dt*3;
      if(b.y<-20||b.y>H+20||b.x<-20||b.x>W+20||b.life<=0){ scene.remove(b.mesh); ebullets.splice(i,1); continue; }
      if(player.alive && player.inv<=0){
        const d=Math.hypot(b.x-player.x,b.y-player.y);
        if(d<player.hitR+b.hitR){ playerDie(); scene.remove(b.mesh); ebullets.splice(i,1); continue; }
        if(!b.grazed && d<player.hitR+b.hitR+14){ b.grazed=true; graze++; score+=50; scorePopup(player.x,player.y,'GRAZE +50'); sfx.graze(); burst(player.x,player.y,'#ffffff',6,110,.3); const gr=new THREE.Sprite(mat('#ffffff')); gr.scale.set(10,10,1); gr.position.copy(V(player.x,player.y)); gr.position.z=4; scene.add(gr); particles.push({mesh:gr,x:player.x,y:player.y,dx:0,dy:0,life:.35,max:.35,ring:true,ringScale:90}); }
      }
    }
    // pickups
    for(let i=pickups.length-1;i>=0;i--){ const p=pickups[i]; p.y-=60*dt; const ps=1+.25*Math.sin(time*6+i); p.mesh.scale.set(18*ps,18*ps,1); p.mesh.position.copy(V(p.x,p.y)); if(p.y<-20){ scene.remove(p.mesh); pickups.splice(i,1); continue; }
      if(player.alive && Math.hypot(p.x-player.x,p.y-player.y)<24){
        if(p.type==='bee'){ beeCount++; const val=beeBase*Math.pow(2,Math.min(beeCount-1,12)); score+=val; gp=1; addHit(100); scorePopup(p.x,p.y,'+'+val.toLocaleString()); banner(`🐝 BEE ${beeCount} +${val.toLocaleString()}`); }
        else if(p.type==='bomb'){ if(bombs>=maxBombs){ score+=220*2; banner('MAXIMUM! +440/frame'); } else bombs++; }
        else if(p.type==='star'){ score+=100; scorePopup(p.x,p.y,'+100'); }
        else { power=Math.min(4,power+1); score+=500; banner('POWER UP! Lv.'+power); }
        burst(p.x,p.y, p.type==='bee'?'#ffcc00':p.type==='bomb'?'#ff8800':p.type==='star'?'#ffffff':'#ffdf00', 10,130,.35); sfx.power(); scene.remove(p.mesh); pickups.splice(i,1); } }
    // particles
    for(let i=particles.length-1;i>=0;i--){ const p=particles[i]; p.life-=dt; if(p.life<=0){ scene.remove(p.mesh); particles.splice(i,1); continue; } p.x+=p.dx*dt; p.y+=p.dy*dt; if(p.ring){ const k=1-p.life/p.max; const ms=p.ringScale||420; p.mesh.scale.set(20+k*ms,20+k*ms,1); p.mesh.material.opacity=1-k; } else { p.mesh.material.opacity=Math.max(0,p.life/p.max); } p.mesh.position.copy(V(p.x,p.y)); }
    if(chainT>0){ chainT-=dt; if(chainT<=0) chain=0; }
    if(shake>0){ shake=Math.max(0,shake-dt*30); camera.position.x=(Math.random()-.5)*shake; camera.position.y=(Math.random()-.5)*shake; } else { camera.position.x=0; camera.position.y=0; }
    updateHUD();
  }
  renderer.render(scene,camera);
}
requestAnimationFrame(loop);
