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
// background: starfield layers + nebula sprites
const stars=[];
for(let i=0;i<220;i++){const s=new THREE.Sprite(mat(['#ffffff','#88ccff','#ffccff','#ffeeaa'][i%4]));const sc=rand(.5,2.2);s.scale.set(sc,sc,1);s.position.set(rand(-W/2,W/2),rand(-H/2,H/2),-2-(i%3));s.userData.speed=rand(20,90)*(1+(i%3)*.4);scene.add(s);stars.push(s);}
const nebulae=[];
for(let i=0;i<8;i++){const n=new THREE.Sprite(mat(['#2233aa','#aa2266','#226688','#6644aa'][i%4]));n.scale.set(rand(180,320),rand(180,320),1);n.position.set(rand(-W/2,W/2),rand(-H/2,H/2),-4);n.material.opacity=.35;scene.add(n);nebulae.push(n);}
// ground grid (scrolling)
const gridTex=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');g.strokeStyle='#224488';g.lineWidth=2;g.strokeRect(0,0,128,128);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(4,6);return t;})();
const grid=new THREE.Mesh(new THREE.PlaneGeometry(W,H),new THREE.MeshBasicMaterial({map:gridTex,transparent:true,opacity:.35}));grid.position.z=-3;scene.add(grid);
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
  const body=new THREE.Mesh(new THREE.ConeGeometry(10,26,8),new THREE.MeshBasicMaterial({color:0x33ccff})); body.rotation.x=Math.PI/2; g.add(body);
  const glow=new THREE.Sprite(mat('#33ccff')); glow.scale.set(46,46,1); g.add(glow);
  const core=new THREE.Sprite(mat('#ffffff')); core.scale.set(14,14,1); g.add(core);
  g.position.copy(V(player.x,player.y)); scene.add(g); player.mesh=g; }
makePlayer();
const bullets=[], ebullets=[], enemies=[], particles=[], pickups=[];
function spawnBullet(x,y,dx,dy,pow=1){ const s=new THREE.Sprite(mat('#ffdd33')); s.scale.set(14*pow,22*pow,1); s.position.copy(V(x,y)); s.position.z=2; scene.add(s); bullets.push({mesh:s,x,y,dx,dy,pow,dmg:10*pow}); }
function spawnEBullet(x,y,dx,dy,type='orb'){ let mesh;
  if(type==='orb'){ mesh=new THREE.Sprite(mat('#ff3355')); mesh.scale.set(20,20,1); }
  else if(type==='ring'){ mesh=new THREE.Sprite(mat('#ff88ff')); mesh.scale.set(16,16,1); }
  else { mesh=new THREE.Sprite(mat('#ffaa00')); mesh.scale.set(26,14,1); }
  mesh.position.copy(V(x,y)); mesh.position.z=1; scene.add(mesh);
  ebullets.push({mesh,x,y,dx,dy,type,hitR:type==='orb'?9:8, grazed:false, life:12});
}
function burst(x,y,color,n=14,spd=160,life=.5){ for(let i=0;i<n;i++){ const a=rand(0,Math.PI*2),v=rand(spd*.3,spd); const s=new THREE.Sprite(mat(color)); s.scale.set(rand(8,18),rand(8,18),1); s.position.copy(V(x,y)); s.position.z=3; scene.add(s); particles.push({mesh:s,x,y,dx:Math.cos(a)*v,dy:Math.sin(a)*v,life:rand(life*.5,life),max:life}); } }
function spawnEnemy(kind,x,y,hp,score=100){
  let mesh, r=14;
  if(kind==='fighter'){ mesh=new THREE.Group(); const b=new THREE.Mesh(new THREE.ConeGeometry(12,24,6),new THREE.MeshBasicMaterial({color:0xff4466})); b.rotation.x=-Math.PI/2; mesh.add(b); const gl=new THREE.Sprite(mat('#ff4466')); gl.scale.set(36,36,1); mesh.add(gl); r=14; }
  else if(kind==='tank'){ mesh=new THREE.Group(); const b=new THREE.Mesh(new THREE.BoxGeometry(34,26,8),new THREE.MeshBasicMaterial({color:0xff8800})); mesh.add(b); const gl=new THREE.Sprite(mat('#ff8800')); gl.scale.set(52,52,1); mesh.add(gl); r=20; }
  else if(kind==='orbiter'){ mesh=new THREE.Group(); const b=new THREE.Mesh(new THREE.OctahedronGeometry(14),new THREE.MeshBasicMaterial({color:0xaa44ff})); mesh.add(b); const gl=new THREE.Sprite(mat('#aa44ff')); gl.scale.set(40,40,1); mesh.add(gl); r=13; }
  else { mesh=new THREE.Group(); const b=new THREE.Mesh(new THREE.SphereGeometry(16,12,12),new THREE.MeshBasicMaterial({color:0xff2244})); mesh.add(b); const gl=new THREE.Sprite(mat('#ff2244')); gl.scale.set(60,60,1); mesh.add(gl); r=18; }
  mesh.position.copy(V(x,y)); scene.add(mesh);
  enemies.push({mesh,kind,x,y,hp,maxHp:hp,r,score,fireT:rand(.4,1.2),phase:rand(0,6),boss:false,dead:false});
  return enemies[enemies.length-1];
}
let boss=null;
function spawnBoss(){ boss=spawnEnemy('boss',W/2,110,900,5000); boss.boss=true; boss.r=42; boss.mesh.scale.set(2.2,2.2,1); boss.phaseT=0; boss.pattern=0; banner('⚠ BOSS ⚠'); beep(80,.8,'sawtooth',.25,-40); }
// state
let state='title', score=0, chain=0, chainT=0, lives=3, power=1, bombs=3, graze=0, kills=0, shake=0, time=0, stageT=0, shotT=0, bossSpawned=false, ended=false;
const $=id=>document.getElementById(id);
function banner(t){ const b=$('banner'); b.textContent=t; b.style.opacity=1; setTimeout(()=>b.style.opacity=0,1400); }
function updateHUD(){ $('score').textContent=score.toLocaleString(); $('chain').textContent=chain; $('powerVal').textContent=power; $('lives').textContent='♥'.repeat(Math.max(0,lives))||'—'; }
// input
const keys={}; let touchActive=false, touchX=null, touchY=null, touchShot=false, touchBomb=false, touchFocus=false;
addEventListener('keydown',e=>{ keys[e.key.toLowerCase()]=true; if(['arrowup','arrowdown','arrowleft','arrowright',' '].includes(e.key.toLowerCase())) e.preventDefault(); if(e.key.toLowerCase()==='p') togglePause(); });
addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
const wrapEl=$('wrap');
wrapEl.addEventListener('pointerdown',e=>{ if(state!=='playing')return; touchActive=true; touchX=e.clientX; touchY=e.clientY; });
wrapEl.addEventListener('pointermove',e=>{ if(touchActive){ touchX=e.clientX; touchY=e.clientY; } });
wrapEl.addEventListener('pointerup',()=>touchActive=false);
function bindBtn(id,down,up){ const el=$(id); el.addEventListener('pointerdown',e=>{e.preventDefault();down();}); el.addEventListener('pointerup',()=>up&&up()); el.addEventListener('pointerleave',()=>up&&up()); }
bindBtn('btnShot',()=>touchShot=true,()=>touchShot=false);
bindBtn('btnBomb',()=>{ if(state==='playing') doBomb(); });
bindBtn('btnFocus',()=>touchFocus=true,()=>touchFocus=false);
let paused=false;
function togglePause(){ if(state!=='playing')return; paused=!paused; banner(paused?'PAUSE':'GO!'); }
$('startBtn').addEventListener('click',()=>{ audio(); $('overlay').style.display='none'; state='playing'; banner('STAGE 1 — START!'); musicTimer=setInterval(musicTick,220); });
// shooting
function fire(){ if(!player.alive) return; const sp=player.focus?1.35:1; const y=player.y+14;
  spawnBullet(player.x,y,0,520*sp,1);
  if(power>=2){ spawnBullet(player.x-14,y-4,-40,500*sp,1); spawnBullet(player.x+14,y-4,40,500*sp,1); }
  if(power>=3){ spawnBullet(player.x-24,y-10,-90,470*sp,.8); spawnBullet(player.x+24,y-10,90,470*sp,.8); }
  if(power>=4){ spawnBullet(player.x,y+6,0,620*sp,1.3); }
  sfx.shot();
}
function doBomb(){ if(!player.alive||bombs<=0||state!=='playing')return; bombs--; sfx.bomb(); shake=18;
  const ring=new THREE.Sprite(mat('#ffffff')); ring.scale.set(20,20,1); ring.position.copy(V(player.x,player.y)); ring.position.z=4; scene.add(ring);
  particles.push({mesh:ring,x:player.x,y:player.y,dx:0,dy:0,life:.7,max:.7,ring:true});
  ebullets.forEach(b=>{ b.mesh.material.opacity=.3; }); // visual only; clear below
  for(let i=ebullets.length-1;i>=0;i--){ scene.remove(ebullets[i].mesh); ebullets.splice(i,1); }
  enemies.forEach(e=>{ if(!e.dead){ e.hp-=120; burst(e.x,e.y,'#ffaa00',10,140,.4); } });
  player.inv=Math.max(player.inv,1.2);
  banner('💥 BOMB!');
}
// stage script: waves by time
function stageScript(dt){
  stageT+=dt;
  const t=stageT;
  // simple deterministic-ish waves, beginner friendly
  if(Math.floor(t*2)!==Math.floor((t-dt)*2)){
    const row=5; for(let i=0;i<row;i++) spawnEnemy('fighter', 60+i*90, H+30, 30, 100);
  }
  if(t>8 && Math.floor(t)%3===0 && Math.floor(t)!==Math.floor(t-dt)) for(let i=0;i<3;i++) spawnEnemy('orbiter', rand(60,W-60), H+30, 45, 200);
  if(t>14 && Math.floor(t/6)!==Math.floor((t-dt)/6)) spawnEnemy('tank', rand(80,W-80), H+30, 140, 400);
  if(t>28 && !bossSpawned){ bossSpawned=true; spawnBoss(); }
  if(t>28 && boss && boss.dead && !ended){ ended=true; setTimeout(()=>{ state='clear'; $('overlay').style.display='flex'; $('overlay').querySelector('h1').innerHTML='STAGE CLEAR!<br><span>🎉</span>'; $('startBtn').textContent='▶ もう一度プレイ'; resetGame(); },1200); }
}
function resetGame(){ score=0;chain=0;lives=3;power=1;bombs=3;graze=0;kills=0;stageT=0;bossSpawned=false;ended=false;boss=null; player.alive=true; player.x=W/2; player.y=90; player.inv=1; updateHUD(); }
// enemy AI
function enemyUpdate(e,dt){
  if(e.boss){
    e.phaseT=(e.phaseT||0)+dt;
    e.x=W/2+Math.sin(e.phaseT*.5)*110; e.y=110+Math.sin(e.phaseT*.9)*22;
    if(e.phaseT>4){ e.pattern=(e.pattern+1)%3; e.phaseT=0; banner(['BOSS: SPIRAL','BOSS: RING','BOSS: AIM'][e.pattern]); }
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
  if(e.fireT<=0 && e.y<H-40 && e.y>40){ e.fireT=rand(1.2,2.2);
    const dx=player.x-e.x, dy=player.y-e.y, d=Math.hypot(dx,dy)||1;
    const spd=e.kind==='tank'?95:75;
    spawnEBullet(e.x,e.y-10,dx/d*spd,dy/d*spd, e.kind==='tank'?'wide':'orb');
    if(e.kind==='tank') spawnEBullet(e.x,e.y-10,-dx/d*spd*.6,Math.abs(dy/d)*spd*.8,'orb');
  }
  if(e.y<-40) e.dead=true;
}
function killEnemy(e){ e.dead=true; kills++; chain++; chainT=2; score+=e.score*(1+Math.min(chain,20)*.05); burst(e.x,e.y, e.kind==='tank'?'#ff8800':'#ff4466', e.boss?60:16, e.boss?260:170, .6); sfx.enemyDie(); shake=Math.max(shake, e.boss?22:5);
  if(Math.random()<.18){ const p=new THREE.Sprite(mat('#ffdf00')); p.scale.set(18,18,1); p.position.copy(V(e.x,e.y)); scene.add(p); pickups.push({mesh:p,x:e.x,y:e.y}); }
  if(e.boss){ score+=10000; banner('BOSS DOWN! +10000'); }
  scene.remove(e.mesh);
}
function playerDie(){ if(player.inv>0) return; player.alive=false; player.respawn=1.6; lives--; updateHUD(); burst(player.x,player.y,'#33ccff',30,220,.7); sfx.playerDie(); shake=16; chain=0;
  if(lives<0){ state='gameover'; banner('GAME OVER'); setTimeout(()=>{ $('overlay').style.display='flex'; $('overlay').querySelector('h1').innerHTML='GAME OVER<br><span>💀</span>'; $('startBtn').textContent='▶ リトライ'; resetGame(); },1000); }
}
let last=performance.now();
function loop(now){
  requestAnimationFrame(loop);
  const dt=Math.min(.033,(now-last)/1000); last=now;
  if(state==='playing' && !paused){
    time+=dt;
    // bg scroll
    stars.forEach(s=>{ s.position.y-=s.userData.speed*dt; if(s.position.y<-H/2){ s.position.y=H/2; s.position.x=rand(-W/2,W/2);} });
    nebulae.forEach(n=>{ n.position.y-=12*dt; if(n.position.y<-H/2) n.position.y=H/2; });
    gridTex.offset.y+=dt*.6;
    // player move
    player.focus=!!keys['shift']||touchFocus;
    const spd=player.focus?170:340;
    if(keys['arrowleft']||keys['a']) player.x-=spd*dt;
    if(keys['arrowright']||keys['d']) player.x+=spd*dt;
    if(keys['arrowup']||keys['w']) player.y+=spd*dt;
    if(keys['arrowdown']||keys['s']) player.y-=spd*dt;
    if(touchActive && touchX!==null){ const r=canvas.getBoundingClientRect(); player.x=clamp((touchX-r.left)/r.width*W, 20, W-20); player.y=clamp(H-((touchY-r.top)/r.height*H), 20, H-20); }
    player.x=clamp(player.x,20,W-20); player.y=clamp(player.y,20,H-20);
    if(player.inv>0) player.inv-=dt;
    if(!player.alive){ player.respawn-=dt; if(player.respawn<=0 && lives>=0){ player.alive=true; player.x=W/2; player.y=90; player.inv=2; } }
    if(player.alive && player.mesh) player.mesh.visible=player.inv<=0 || Math.floor(time*12)%2===0;
    if(player.mesh) player.mesh.position.copy(V(player.x,player.y));
    // shooting
    shotT-=dt;
    if((keys['z']||keys[' ']||touchShot) && shotT<=0){ shotT=player.focus?.09:.13; fire(); }
    if(keys['x'] && !keys._bombHeld){ keys._bombHeld=true; doBomb(); } if(!keys['x']) keys._bombHeld=false;
    stageScript(dt);
    // enemies
    for(let i=enemies.length-1;i>=0;i--){ const e=enemies[i]; if(e.dead){ enemies.splice(i,1); continue; } enemyUpdate(e,dt); if(e.dead){ enemies.splice(i,1); continue; } e.mesh.position.copy(V(e.x,e.y)); e.mesh.rotation.z+=dt*2; }
    // player bullets
    for(let i=bullets.length-1;i>=0;i--){ const b=bullets[i]; b.x+=b.dx*dt; b.y+=b.dy*dt; b.mesh.position.copy(V(b.x,b.y)); if(b.y>H+20){ scene.remove(b.mesh); bullets.splice(i,1); continue; }
      for(const e of enemies){ if(!e.dead && Math.hypot(b.x-e.x,b.y-e.y)<e.r+8){ e.hp-=b.dmg; burst(b.x,b.y,'#ffdd33',3,80,.2); sfx.hit(); scene.remove(b.mesh); bullets.splice(i,1); if(e.hp<=0) killEnemy(e); break; } }
    }
    // enemy bullets
    for(let i=ebullets.length-1;i>=0;i--){ const b=ebullets[i]; b.x+=b.dx*dt; b.y+=b.dy*dt; b.life-=dt; b.mesh.position.copy(V(b.x,b.y)); b.mesh.material.rotation+=dt*3;
      if(b.y<-20||b.y>H+20||b.x<-20||b.x>W+20||b.life<=0){ scene.remove(b.mesh); ebullets.splice(i,1); continue; }
      if(player.alive && player.inv<=0){
        const d=Math.hypot(b.x-player.x,b.y-player.y);
        if(d<player.hitR+b.hitR){ playerDie(); scene.remove(b.mesh); ebullets.splice(i,1); continue; }
        if(!b.grazed && d<player.hitR+b.hitR+14){ b.grazed=true; graze++; score+=50; sfx.graze(); burst(player.x,player.y,'#ffffff',4,90,.25); }
      }
    }
    // pickups
    for(let i=pickups.length-1;i>=0;i--){ const p=pickups[i]; p.y-=60*dt; p.mesh.position.copy(V(p.x,p.y)); if(p.y<-20){ scene.remove(p.mesh); pickups.splice(i,1); continue; }
      if(player.alive && Math.hypot(p.x-player.x,p.y-player.y)<24){ power=Math.min(4,power+1); score+=500; sfx.power(); banner('POWER UP! Lv.'+power); scene.remove(p.mesh); pickups.splice(i,1); } }
    // particles
    for(let i=particles.length-1;i>=0;i--){ const p=particles[i]; p.life-=dt; if(p.life<=0){ scene.remove(p.mesh); particles.splice(i,1); continue; } p.x+=p.dx*dt; p.y+=p.dy*dt; if(p.ring){ const k=1-p.life/p.max; p.mesh.scale.set(20+k*420,20+k*420,1); p.mesh.material.opacity=1-k; } else { p.mesh.material.opacity=Math.max(0,p.life/p.max); } p.mesh.position.copy(V(p.x,p.y)); }
    if(chainT>0){ chainT-=dt; if(chainT<=0) chain=0; }
    if(shake>0){ shake=Math.max(0,shake-dt*30); camera.position.x=(Math.random()-.5)*shake; camera.position.y=(Math.random()-.5)*shake; } else { camera.position.x=0; camera.position.y=0; }
    updateHUD();
  }
  renderer.render(scene,camera);
}
requestAnimationFrame(loop);
