import * as THREE from 'three';
window.__tbModuleLoaded=true;
// TIDEBREAK / 潮断線 - Stage 1. Fixed 60Hz timestep, timeline-driven.
const W=480,H=640;
const canvas=document.getElementById('game');
const renderer=new THREE.WebGLRenderer({canvas,antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,2)); renderer.setSize(W,H);
const scene=new THREE.Scene(); scene.background=new THREE.Color(0x102532);
const camera=new THREE.OrthographicCamera(-W/2,W/2,H/2,-H/2,0.1,100); camera.position.z=10;
scene.add(new THREE.AmbientLight(0xffffff,1.1));
const dl=new THREE.DirectionalLight(0xffffff,1.2); dl.position.set(0,0,5); scene.add(dl);
const V=(x,y)=>new THREE.Vector3(x-W/2,y-H/2,0);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const $=id=>document.getElementById(id);
// --- procedural textures (fallback if Blender assets missing) ---
function tex(draw){const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');draw(g,128);return new THREE.CanvasTexture(c);}
function spriteMat(t){return new THREE.SpriteMaterial({map:t,transparent:true,depthWrite:false});}
function makeSprite(draw,scale){const m=new THREE.Sprite(spriteMat(tex(draw)));m.scale.set(scale,scale,1);return m;}
const drawPlayer=(g,S)=>{g.translate(S/2,S/2);g.fillStyle='#e7f0ed';g.beginPath();g.moveTo(0,-34);g.lineTo(9,-8);g.lineTo(20,18);g.lineTo(8,26);g.lineTo(-8,26);g.lineTo(-20,18);g.lineTo(-9,-8);g.closePath();g.fill();g.fillStyle='#384956';g.fillRect(-4,24,8,6);g.fillStyle='#102532';g.beginPath();g.arc(0,-2,5,0,7);g.fill();};
const drawSmall=(g,S)=>{g.translate(S/2,S/2);g.fillStyle='#a34e35';g.beginPath();g.moveTo(0,34);g.lineTo(12,4);g.lineTo(26,-18);g.lineTo(8,-10);g.lineTo(-8,-10);g.lineTo(-26,-18);g.lineTo(-12,4);g.closePath();g.fill();g.fillStyle='#111';g.beginPath();g.arc(0,-4,6,0,7);g.fill();};
const drawTurret=(g,S)=>{g.translate(S/2,S/2);g.fillStyle='#384956';g.fillRect(-30,-16,60,32);g.fillStyle='#a34e35';g.fillRect(-24,-10,48,10);g.fillStyle='#222';g.fillRect(-6,-26,12,12);};
const drawInterceptor=(g,S)=>{g.translate(S/2,S/2);g.fillStyle='#a34e35';g.beginPath();g.moveTo(0,34);g.lineTo(12,4);g.lineTo(26,-18);g.lineTo(8,-10);g.lineTo(-8,-10);g.lineTo(-26,-18);g.lineTo(-12,4);g.closePath();g.fill();g.fillStyle='#111';g.beginPath();g.arc(0,0,8,0,7);g.fill();};
const drawBoss=(g,S)=>{g.translate(S/2,S/2);g.fillStyle='#384956';g.fillRect(-60,-20,120,40);g.fillStyle='#a34e35';g.fillRect(-50,-14,100,28);g.fillStyle='#e7f0ed';g.beginPath();g.arc(0,0,14,0,7);g.fill();};
const drawMid=(g,S)=>{g.translate(S/2,S/2);g.fillStyle='#384956';g.fillRect(-60,-12,120,24);g.fillStyle='#a34e35';g.fillRect(-50,-8,30,16);g.fillRect(20,-8,30,16);};
const drawOrb=(g,S)=>{g.translate(S/2,S/2);g.fillStyle='#8b2f5e';g.beginPath();g.arc(0,0,10,0,7);g.fill();g.fillStyle='#fff';g.beginPath();g.arc(0,0,4,0,7);g.fill();g.strokeStyle='#102532';g.lineWidth=3;g.beginPath();g.arc(0,0,10,0,7);g.stroke();};
const drawNeedle=(g,S)=>{g.translate(S/2,S/2);g.fillStyle='#8b2f5e';g.beginPath();g.moveTo(0,-14);g.lineTo(4,10);g.lineTo(-4,10);g.closePath();g.fill();};
const drawBullet=(g,S)=>{g.translate(S/2,S/2);g.fillStyle='#9fd8d0';g.fillRect(-2,-14,4,28);};
const drawPickup=(g,S)=>{g.translate(S/2,S/2);g.fillStyle='#ffdf00';g.beginPath();g.arc(0,0,10,0,7);g.fill();g.fillStyle='#102532';g.beginPath();g.arc(0,0,4,0,7);g.fill();};
// Blender asset loader with fallback
const cache={};
function blenderSprite(name,draw,scale){
  if(cache[name]){const m=new THREE.Sprite(cache[name]);m.scale.set(scale,scale,1);return m;}
  const m=makeSprite(draw,scale);
  new THREE.TextureLoader().load('assets/stage1/'+name+'.png',t=>{const mat=spriteMat(t);cache[name]=mat;m.material=mat;},undefined,()=>{});
  return m;
}
function preloadSprite(name){if(!cache[name])new THREE.TextureLoader().load('assets/stage1/'+name+'.png',t=>{cache[name]=spriteMat(t);},undefined,()=>{});}
['player_-24','player_-12','player_12','player_24','small_-12','small_12','supply','debris_small_l','debris_small_r','turret_aimL','turret_aimR','turret_recoil','turret_fire','turret_open','interceptor_open1','interceptor_open','boss_damaged','boss_phase2','boss_phase3','midboss_left_destroyed','midboss_right_destroyed','midboss_core_open'].forEach(preloadSprite);
let playerBank=0;
function setPlayerBank(mx){const target=mx>0?24:(mx<0?-24:0);if(target===playerBank)return;playerBank=target;const child=player.mesh&&player.mesh.children[0];if(child&&cache['player'+(target?'_'+target:'')])child.material=cache['player'+(target?'_'+target:'')];}
function setEnemyVariant(e,name){if(e.variant===name||!cache[name])return;e.variant=name;if(e.mesh)e.mesh.material=cache[name];}
// background sea: scrolling dark plane + shore strips
const seaTex=(()=>{const c=document.createElement('canvas');c.width=128;c.height=128;const g=c.getContext('2d');g.fillStyle='#102532';g.fillRect(0,0,128,128);g.fillStyle='#1a3a4a';for(let i=0;i<20;i++)g.fillRect(Math.random()*128,Math.random()*128,20,2);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(2,3);return t;})();
const sea=new THREE.Mesh(new THREE.PlaneGeometry(W,H),new THREE.MeshBasicMaterial({map:seaTex}));sea.position.z=-3;scene.add(sea);
new THREE.TextureLoader().load('assets/stage1/sea.png',t=>{t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(2,3);sea.material=new THREE.MeshBasicMaterial({map:t});sea.userData.tex=t;},undefined,()=>{});
// §7 background modules: centre strip swaps by section (pipe 15-32, bridge 32-48, pier 48-66, shutter 66-86), hidden in boss (sea only)
const bgModuleTex={};let bgModuleName='';
const bgModule=new THREE.Mesh(new THREE.PlaneGeometry(140,H),new THREE.MeshBasicMaterial({color:0x384956,transparent:true,opacity:0.85}));bgModule.position.set(0,0,-2.5);scene.add(bgModule);
function bgModuleFor(){if(state==='boss')return null;return stageT<15?'quayMid':stageT<32?'pipe':stageT<48?'bridge':stageT<66?'pier':stageT<86?'shutter':'quayMid';}
function updateBgModule(){const want=bgModuleFor();if(want===bgModuleName)return;bgModuleName=want||'';bgModule.visible=!!want;if(!want)return;if(bgModuleTex[want]){bgModule.material=new THREE.MeshBasicMaterial({map:bgModuleTex[want],transparent:true,opacity:0.85});bgModule.userData.tex=bgModuleTex[want];}else{new THREE.TextureLoader().load('assets/stage1/'+want+'.png',t=>{t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(1,3);bgModuleTex[want]=t;if(bgModuleName===want){bgModule.material=new THREE.MeshBasicMaterial({map:t,transparent:true,opacity:0.85});bgModule.userData.tex=t;}},undefined,()=>{});}}
function quayPlane(name,x){const m=new THREE.Mesh(new THREE.PlaneGeometry(70,H),new THREE.MeshBasicMaterial({color:0x384956}));m.position.set(x,0,-2);scene.add(m);new THREE.TextureLoader().load('assets/stage1/'+name+'.png',t=>{t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(1,3);m.material=new THREE.MeshBasicMaterial({map:t});m.userData.tex=t;},undefined,()=>{});return m;}
const shoreL=quayPlane('quayL',-W/2+35), shoreR=quayPlane('quayR',W/2-35);
const bgSpeed=()=>state==='boss'?32:(stageT<32?32:(stageT<66?65:95));
// --- Audio: procedural Web Audio, throttled SE, BGM scheduler ---
let AC=null,master,bgmGain,seGain,analyser=null,muted=false,vol=0.7;
try{muted=localStorage.getItem('tb_mute')==='1';vol=parseFloat(localStorage.getItem('tb_vol')||'0.7');}catch(e){}
function audio(){if(!AC){AC=new (window.AudioContext||window.webkitAudioContext)();master=AC.createGain();master.gain.value=muted?0:vol;analyser=AC.createAnalyser();analyser.fftSize=2048;analyser.connect(AC.destination);master.connect(analyser);bgmGain=AC.createGain();bgmGain.gain.value=0.5;bgmGain.connect(master);seGain=AC.createGain();seGain.gain.value=0.8;seGain.connect(master);}if(AC.state==='suspended')AC.resume();return AC;}
function audioLevel(){if(!analyser)return null;const d=new Float32Array(analyser.fftSize);analyser.getFloatTimeDomainData(d);let sum=0,peak=0;for(const v of d){sum+=v*v;peak=Math.max(peak,Math.abs(v));}return{rms:Math.sqrt(sum/d.length),peak};}
function audioSpectrum(){if(!analyser)return null;const d=new Float32Array(analyser.fftSize/2);analyser.getFloatFrequencyData(d);return Array.from(d);}
let lastHit=0,seCount=0,seWindow=0,lastShot=0;
const audioLog=[];
function tone(freq,dur,type='sine',v=0.12,slide=0,dest){audioLog.push({freq:Math.round(freq),dur,type,t:Math.round(performance.now())});if(audioLog.length>200)audioLog.shift();try{const ac=audio(),o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(freq,ac.currentTime);if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(30,freq+slide),ac.currentTime+dur);g.gain.setValueAtTime(v,ac.currentTime);g.gain.exponentialRampToValueAtTime(0.001,ac.currentTime+dur);o.connect(g);g.connect(dest||seGain);o.start();o.stop(ac.currentTime+dur);}catch(e){}}
function noiseS(dur=0.2,v=0.2){try{const ac=audio(),len=Math.floor(ac.sampleRate*dur),buf=ac.createBuffer(1,len,ac.sampleRate),d=buf.getChannelData(0);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*(1-i/len);const s=ac.createBufferSource();s.buffer=buf;const g=ac.createGain();g.gain.value=v;s.connect(g);g.connect(seGain);s.start();}catch(e){}}
let lastVariant={};
function variant(name,arr){const i=(lastVariant[name]||0)%arr.length;lastVariant[name]=i+1;return arr[i];}
let focusLoop=null;
function startFocusLoop(){if(focusLoop)return;focusLoop=setInterval(()=>tone(520,0.09,'sine',0.07,200),180);}
function stopFocusLoop(){if(focusLoop){clearInterval(focusLoop);focusLoop=null;}}
function se(name){const now=performance.now();if(now-seWindow>1000){seWindow=now;seCount=0;}if(++seCount>24)return;if(name==='hit'){if(now-lastHit<50)return;lastHit=now;tone(variant('hit',[220,247,196]),0.06,'sawtooth',0.08,-100);}else if(name==='shot'){if(now-lastShot>=125){lastShot=now;tone(variant('shot',[880,784,659]),0.05,'square',0.04,-300);}}else if(name==='die'){tone(variant('die',[160,140,180,120]),0.18,'sawtooth',0.14,-120);noiseS(0.2,0.14);}else if(name==='graze')tone(1320,0.09,'sine',0.12,400);else if(name==='bomb'){noiseS(0.6,0.3);tone(60,0.6,'sine',0.25,-30);}else if(name==='warn'){duckBGM();tone(440,0.3,'square',0.15);setTimeout(()=>tone(440,0.3,'square',0.15),350);}else if(name==='pickup')tone(660,0.12,'sine',0.12,440);else if(name==='focus'){tone(520,0.1,'sine',0.1,200);startFocusLoop();}else if(name==='focusOff'){stopFocusLoop();tone(520,0.12,'sine',0.08,-200);}}
let bgmTimer=null,bgmStep=0;
let bgmDensity='full';
function duckBGM(){if(!AC||!bgmGain)return;try{const g=bgmGain.gain;g.cancelScheduledValues(AC.currentTime);g.setValueAtTime(g.value,AC.currentTime);g.linearRampToValueAtTime(Math.max(0.05,g.value*0.63),AC.currentTime+0.05);setTimeout(()=>{if(!bgmGain)return;const target=(state==='stage'&&stageT>=96)?0.15:0.5;bgmGain.gain.cancelScheduledValues(AC.currentTime);bgmGain.gain.setValueAtTime(bgmGain.gain.value,AC.currentTime);bgmGain.gain.linearRampToValueAtTime(target,AC.currentTime+0.4);},400);}catch(e){}}
function bgmTick(){if(!AC)return;const boss=bossActive;bgmDensity=boss?'boss':(state==='stage'&&stageT>=32&&stageT<66?'thin':(state==='stage'&&stageT>=66?'thick':'full'));if(state==='stage'&&stageT>=96&&bgmGain&&bgmGain.gain.value>0.15)bgmGain.gain.linearRampToValueAtTime(0.15,AC.currentTime+1);if(boss&&bgmGain&&bgmGain.gain.value<0.5)bgmGain.gain.linearRampToValueAtTime(0.5,AC.currentTime+0.5);const step=bgmStep,bar=Math.floor(step/8)%8,beat=step%8;const roots=[110,110,87.3,98,110,130.8,98,87.3];const root=roots[bar];const leadSeq=[0,2,4,7,4,2,1,2,0,2,4,7,9,7,4,2];const f=root*Math.pow(2,leadSeq[step%16]/12);const thin=bgmDensity==='thin';tone(f,0.16,'triangle',thin?0.04:(boss||bgmDensity==='thick'?0.09:0.06),0,bgmGain);if(beat===0||beat===4)tone(root,0.22,'sine',thin?0.05:0.09,0,bgmGain);if(!thin&&(beat===2||beat===6))tone(root*1.5,0.12,'sine',0.05,0,bgmGain);if(!thin&&beat%2===1)noiseS(0.03,0.03);if((boss||bgmDensity==='thick')&&beat===0)tone(root*2,0.3,'sawtooth',0.05,0,bgmGain);bgmStep++;}
function startBGM(){if(bgmTimer)clearInterval(bgmTimer);bgmStep=0;bgmTimer=setInterval(bgmTick,220);}
function stopBGM(){if(bgmTimer){clearInterval(bgmTimer);bgmTimer=null;}}
// --- Game state ---
let state='title',paused=false,stageT=0,time=0,score=0,chain=0,chainTimer=0,maxChain=0,mult=1,graze=0,kills=0,deaths=0,lives=3,bombs=2,maxBombs=3,shotT=0,shake=0,finishT=0,warningT=0,bossPhase=0,bossPhaseT=0,bossTrans=0,bossActive=false,midActive=false,midT=0,sectionStart=0,debugInv=false,warned=false,bombCd=0,breakthrough=false;
const player={x:W/2,y:-40,alive:true,inv:0,respawn:0,focus:false,mesh:null,hitRing:null,hitCore:null};
function makePlayer(){const g=new THREE.Group();g.add(blenderSprite('player',drawPlayer,90));g.position.copy(V(player.x,player.y));scene.add(g);player.mesh=g;
  const ring=makeSprite((gg,S)=>{gg.translate(S/2,S/2);gg.strokeStyle='#fff';gg.lineWidth=4;gg.beginPath();gg.arc(0,0,18,0,7);gg.stroke();gg.fillStyle='#fff';gg.beginPath();gg.arc(0,0,4,0,7);gg.fill();},60);ring.position.z=5;scene.add(ring);player.hitRing=ring;
  const core=makeSprite((gg,S)=>{gg.translate(S/2,S/2);gg.fillStyle='#fff';gg.beginPath();gg.arc(0,0,6,0,7);gg.fill();},20);core.position.z=6;scene.add(core);player.hitCore=core;}
makePlayer();
const bullets=[],ebullets=[],enemies=[],particles=[],pickups=[];
function clearEntities(){for(const a of [bullets,ebullets,enemies,particles,pickups])for(const e of a){if(e.mesh)scene.remove(e.mesh);}bullets.length=ebullets.length=enemies.length=particles.length=pickups.length=0;}
function wingDebris(x,y){for(const s of [-1,1]){const nm=s<0?'debris_small_l':'debris_small_r';const fallback=(g,S)=>{g.translate(S/2,S/2);g.fillStyle='#a34e35';g.beginPath();g.moveTo(0,14);g.lineTo(s*22,-10);g.lineTo(s*6,-14);g.lineTo(0,0);g.closePath();g.fill();};const m=blenderSprite(nm,fallback,28);m.position.copy(V(x+s*10,y));m.position.z=3;scene.add(m);particles.push({mesh:m,x:x+s*10,y,dx:s*110,dy:40,life:0.6,max:0.6});}}
function burst(x,y,color,n=10,spd=140,life=0.4){for(let i=0;i<n;i++){const a=Math.random()*Math.PI*2,v=spd*(0.3+Math.random()*0.7);const m=makeSprite((g,S)=>{g.translate(S/2,S/2);g.fillStyle=color;g.beginPath();g.arc(0,0,6,0,7);g.fill();},14);m.position.copy(V(x,y));m.position.z=3;scene.add(m);particles.push({mesh:m,x,y,dx:Math.cos(a)*v,dy:Math.sin(a)*v,life:life*(0.5+Math.random()*0.5),max:life});}}
function spawnBullet(x,y,dx,dy,dmg){const m=makeSprite(drawBullet,18);m.position.copy(V(x,y));m.position.z=2;scene.add(m);bullets.push({mesh:m,x,y,dx,dy,dmg});}
function spawnEBullet(x,y,dx,dy,type='orb',owner=null){const m=makeSprite(type==='needle'?drawNeedle:drawOrb,type==='needle'?20:16);m.position.copy(V(x,y));m.position.z=1;scene.add(m);ebullets.push({mesh:m,x,y,dx,dy,type,hitR:type==='needle'?3:4,grazed:false,owner});}
function spawnEnemy(kind,x,y,hp,scoreVal,opts={}){let mesh,r=16;const scale=opts.scale||1;
  if(kind==='small'){if(opts.owner==='supply'){mesh=blenderSprite('supply',drawSmall,64);}else{mesh=blenderSprite('small',drawSmall,64);}r=16;}
  else if(kind==='interceptor'){mesh=blenderSprite('interceptor',drawInterceptor,90);r=26;}
  else if(kind==='turret'){mesh=blenderSprite('turret',drawTurret,90);r=32;}
  else if(kind==='midboss'){mesh=blenderSprite('midboss',drawMid,opts.part==='core'?300:120);r=opts.part==='core'?60:40;}
  else if(kind==='boss'){mesh=blenderSprite('boss',drawBoss,opts.part==='core'?336:140);r=opts.part==='core'?60:40;}
  mesh.position.copy(V(x,y));scene.add(mesh);
  const e={mesh,kind,x,y,hp,maxHp:hp,r,score:scoreVal,fireT:opts.fireT??1.2,phase:Math.random()*6,dead:false,path:opts.path||null,pathT:0,shootAt:opts.shootAt??null,owner:opts.owner||null,part:opts.part||null,fireInterval:opts.fireInterval||1.5,lastFire:0,entered:false,attackT:0};
  enemies.push(e);return e;}
function bezier(p0,p1,p2,t){const u=1-t;return{x:u*u*p0.x+2*u*t*p1.x+t*t*p2.x,y:u*u*p0.y+2*u*t*p1.y+t*t*p2.y};}
// Timeline events (deterministic). Each: {t, fn}
const timeline=[];
function ev(t,fn){timeline.push({t,fn,done:false});}
function formation(t,x0,y0,dx,dy,n,opts={}){for(let i=0;i<n;i++)ev(t+i*(opts.interval||0.2),()=>{spawnEnemy('small',x0+dx*i,y0+dy*i,10,100,{path:{p0:{x:x0+dx*i,y:y0+dy*i},p1:{x:x0+dx*i+ (opts.curve||0),y:400},p2:{x:240,y:-40},dur:opts.dur||3.2},shootAt:opts.shootAt||null});});}
// 0-15 trial: first formation converges on x=240, followers offset +-70, 0.20s apart
ev(1.2,()=>{const offs=[0,-70,70,-70,70];offs.forEach((dx,i)=>ev(1.2+i*0.2,()=>spawnEnemy('small',240+dx,680,10,100,{path:{p0:{x:240+dx,y:680},p1:{x:240+dx*0.4,y:450},p2:{x:240,y:-40},dur:2.5}})));});
ev(3.3,()=>{for(let i=0;i<5;i++)spawnEnemy('small',60+i*30,680,10,100,{path:{p0:{x:60+i*30,y:680},p1:{x:120,y:420},p2:{x:240,y:-40},dur:3.5},shootAt:i===0?4.5:null});});
ev(3.3,()=>{for(let i=0;i<5;i++)spawnEnemy('small',420-i*30,680,10,100,{path:{p0:{x:420-i*30,y:680},p1:{x:360,y:420},p2:{x:240,y:-40},dur:3.5},shootAt:i===0?4.5:null});});
ev(6,()=>spawnEnemy('turret',345,680,240,800,{fireInterval:1.6}));
ev(10,()=>spawnEnemy('turret',135,680,240,800,{fireInterval:1.6}));
formation(10.5,60,680,40,0,6,{dur:3.0,curve:60});
// 15-32 pipe shore
for(let i=0;i<4;i++){const t=15+i*4,dir=i%2?1:-1;ev(t,()=>{for(let j=0;j<6;j++)spawnEnemy('small',dir>0?60:420,680,10,100,{path:{p0:{x:dir>0?60:420,y:680},p1:{x:dir>0?200:280,y:420},p2:{x:240,y:-40},dur:3.2}});});ev(t+2,()=>spawnEnemy('turret',dir>0?345:135,680,240,800,{fireInterval:1.6}));}
ev(30,()=>spawnEnemy('small',240,680,30,100,{owner:'supply'}));
// mid-boss 32-48
ev(32,()=>{midActive=true;midT=0;banner('渡架','MID-BOSS');spawnEnemy('midboss',240,680,1800,5000,{part:'core'});spawnEnemy('midboss',120,680,650,0,{part:'left'});spawnEnemy('midboss',360,680,650,0,{part:'right'});});
// 48-66 reservoir
for(let i=0;i<3;i++){const t=48+i*6;ev(t,()=>{spawnEnemy('interceptor',60,680,140,300,{});spawnEnemy('interceptor',420,680,140,300,{});});ev(t+2,()=>formation(t+2,240,680,0,-30,7,{dur:3.0}));}
// 66-86 flood
for(let i=0;i<4;i++){const t=66+i*5,side=[135,345,345,135][i];ev(t,()=>spawnEnemy('turret',side,680,240,800,{fireInterval:1.6}));ev(t,()=>formation(t,side===135?420:60,680,0,0,8,{dur:3.2}));if(i>=2)ev(t+1,()=>spawnEnemy('interceptor',240,680,140,300,{}));}
// 86-96 final
for(let i=0;i<4;i++){const t=86+i*2,dir=i%2?1:-1;ev(t,()=>{for(let j=0;j<8;j++)spawnEnemy('small',dir>0?60:420,680,10,100,{path:{p0:{x:dir>0?60:420,y:680},p1:{x:dir>0?180:300,y:420},p2:{x:240,y:-40},dur:3.2},shootAt:j===0?t+1.2:null});});}
ev(94,()=>{enemies.forEach(e=>e.shootAt=null);});
for(const t of [15,32,48,66,86])ev(t,()=>scoreSectionReset());
ev(96,()=>{clearEntities();scoreSectionReset();banner('防潮門','GATE');});
ev(100,()=>{startBoss();});
function scoreSectionReset(){chain=0;chainTimer=0;mult=1;}
function banner(t,en=''){const b=$('banner');b.textContent=t;b.dataset.en=en;b.style.opacity=1;clearTimeout(b._t);b._t=setTimeout(()=>b.style.opacity=0,1600);}
function updateHUD(){const sp=$('stageProg');if(sp)sp.style.width=clamp(stageT/100*100,0,100)+'%';$('score').textContent=score.toLocaleString();$('chain').textContent=chain;$('powerVal').textContent=mult+'x';$('bombs').textContent=bombs+'/'+maxBombs;$('lives').textContent='●'.repeat(Math.max(0,lives))||'—';$('gpFill').style.width=(chainTimer/1.6*100)+'%';if(bossActive){$('bossBarWrap').style.display='block';const core=enemies.find(e=>e.part==='core');if(core)$('bossFill').style.width=clamp(core.hp/core.maxHp*100,0,100)+'%';}else $('bossBarWrap').style.display='none';}
function addScore(base){score+=base*mult;}
function advanceBossPhase(){const prev=bossPhase;bossPhase++;bossPhaseT=0;bossTrans=0.9;for(const b of [...ebullets])scene.remove(b.mesh);ebullets.length=0;if(prev===0)for(const p of [...enemies])if(p.part==='left'||p.part==='right')killEnemy(p);const core=enemies.find(x=>x.part==='core');if(core){core.hp=[3200,3600,4000][bossPhase];core.maxHp=core.hp;core.lastFire=0;core.lastAim=0;if(bossPhase===1)setEnemyVariant(core,'boss_phase2');else if(bossPhase>=2)setEnemyVariant(core,'boss_phase3');}banner('段階'+(bossPhase+1));}
function killEnemy(e){if(e.dead)return;
  if(e.part==='core'&&bossActive&&bossPhase<2){burst(e.x,e.y,'#ffdf00',30,180,0.5);se('die');advanceBossPhase();return;}
  if(e.part==='core'&&midActive){for(const p of [...enemies])if(p.part==='left'||p.part==='right')killEnemy(p);midActive=false;banner('中ボス撃破');
    // fast-clear bonus formations every 2s until 46s (no shooting)
    for(let bt=stageT+1;bt<46;bt+=2){const dir=(Math.round(bt)%4===0)?1:-1;ev(bt,()=>{for(let j=0;j<4;j++)spawnEnemy('small',dir>0?60:420,680,10,100,{path:{p0:{x:dir>0?60:420,y:680},p1:{x:dir>0?200:280,y:420},p2:{x:240,y:-40},dur:3.2}});});}}
  e.dead=true;kills++;chain++;maxChain=Math.max(maxChain,chain);chainTimer=1.6;if(chain%10===0&&mult<5){mult++;se('pickup');banner('倍率 ×'+mult);}addScore(e.score);if(e.kind==='small')wingDebris(e.x,e.y);burst(e.x,e.y,'#ffdf00',e.kind==='boss'||e.kind==='midboss'?30:12,180,0.5);se('die');if(e.kind==='turret')for(const b of [...ebullets])if(b.owner===e){scene.remove(b.mesh);ebullets.splice(ebullets.indexOf(b),1);}
  if(e.part==='left'||e.part==='right'){for(const b of [...ebullets])if(b.owner===e){scene.remove(b.mesh);ebullets.splice(ebullets.indexOf(b),1);}}
  if(e.owner==='supply'){if(bombs<maxBombs)bombs++;else addScore(1000);banner('補給');}
  if(e.kind==='turret'||e.kind==='interceptor'){const m=makeSprite(drawPickup,20);m.position.copy(V(e.x,e.y));m.position.z=2;scene.add(m);pickups.push({mesh:m,x:e.x,y:e.y});}
  if(e.part==='core'&&bossActive){bossActive=false;finishSequence();}
  if(e.kind==='midboss'){setEnemyVariant(e,e.part==='left'?'midboss_left_destroyed':e.part==='right'?'midboss_right_destroyed':'midboss_core_open');e.wreckT=1.2;return;}
  scene.remove(e.mesh);}
function finishSequence(){state='finish';finishT=0;clearEntities();stopBGM();se('warn');}
function startBoss(){if(bossActive||state==='boss')return;state='boss';bossActive=true;bossPhase=0;bossPhaseT=0;banner('潮壁','TIDEWALL');se('warn');if(bgmTimer)clearInterval(bgmTimer);bgmTimer=setInterval(bgmTick,220);spawnEnemy('boss',240,680,3200,20000,{part:'core'});const L=spawnEnemy('boss',120,680,900,0,{part:'left'});const R=spawnEnemy('boss',360,680,900,0,{part:'right'});L.lastFire=-2.6;R.lastFire=-1.2;}
function doBomb(){if(!player.alive||bombs<=0||bombCd>0||bossTrans>0||(state!=='stage'&&state!=='boss'))return;bombCd=0.6;bombs--;se('bomb');shake=18;chain=0;chainTimer=0;mult=1;for(const b of [...ebullets]){scene.remove(b.mesh);}ebullets.length=0;for(const e of [...enemies])if(!e.dead){if(e.kind==='small')e.hp-=600;else if(e.part==='core')e.hp-=700;if(e.hp<=0)killEnemy(e);}player.inv=Math.max(player.inv,1.5);banner('BOMB');}
function playerDie(){if(player.inv>0||!player.alive)return;player.alive=false;player.respawn=1.0;lives--;deaths++;chain=0;chainTimer=0;mult=1;for(let i=ebullets.length-1;i>=0;i--){if(Math.hypot(ebullets[i].x-player.x,ebullets[i].y-player.y)<120){scene.remove(ebullets[i].mesh);ebullets.splice(i,1);}}burst(player.x,player.y,'#33ccff',30,220,0.7);se('bomb');shake=16;if(lives<=0){state='gameover';clearEntities();saveHi();showResult(false);}else updateHUD();}
function saveHi(){try{const hi=+localStorage.getItem('tb_hi')||0;if(score>hi)localStorage.setItem('tb_hi',score);}catch(e){}}
function showResult(clear){stopBGM();$('overlay').style.display='flex';$('overlay').querySelector('h1').innerHTML=breakthrough?'BREAKTHROUGH':(clear?'STAGE CLEAR':'GAME OVER');$('overlay').querySelector('.tag').textContent=`スコア ${score.toLocaleString()} / 最大チェーン ${maxChain} / グレイズ ${graze} / 被弾 ${deaths}`;$('startBtn').textContent='もう一度プレイ';document.body.classList.remove('playing');state='result';}
function resetGame(){breakthrough=false;clearEntities();timeline.forEach(e=>e.done=false);stageT=0;time=0;score=0;chain=0;chainTimer=0;maxChain=0;mult=1;graze=0;kills=0;deaths=0;lives=3;bombs=2;shotT=0;shake=0;bossActive=false;midActive=false;warned=false;bombCd=0;bossTrans=0;bossPhase=0;bossPhaseT=0;paused=false;player.x=W/2;player.y=-40;player.alive=true;player.inv=0;player.focus=false;updateHUD();}
function startGame(){try{audio();}catch(e){}resetGame();$('overlay').style.display='none';document.body.classList.add('playing');state='intro';startBGM();banner('01 防潮区','STAGE 1');}
// input
const keys={};let touchActive=false,touchId=null,touchStartX=0,touchStartY=0,touchBaseX=0,touchBaseY=0,curX=0,curY=0,bombHeld=false;
addEventListener('keydown',e=>{const k=e.key.toLowerCase();keys[k]=true;if(['arrowup','arrowdown','arrowleft','arrowright',' '].includes(k))e.preventDefault();if(k==='p')togglePause();if(k==='m'){muted=!muted;try{localStorage.setItem('tb_mute',muted?'1':'0');}catch(e){}if(master)master.gain.value=muted?0:vol;banner(muted?'MUTE':'SOUND');}if(k==='x'||k===' '){bombHeld=true;doBomb();}if(k==='shift'&&!player.focus){player.focus=true;se('focus');}});
addEventListener('keyup',e=>{const k=e.key.toLowerCase();keys[k]=false;if(k==='x'||k===' ')bombHeld=false;if(k==='shift'&&player.focus){player.focus=false;se('focusOff');}});
const wrapEl=$('wrap');
wrapEl.addEventListener('pointerdown',e=>{if(state!=='stage'&&state!=='boss')return;if(touchActive)return;touchActive=true;touchId=e.pointerId;touchStartX=e.clientX;touchStartY=e.clientY;touchBaseX=player.x;touchBaseY=player.y;});
wrapEl.addEventListener('pointermove',e=>{if(touchActive&&e.pointerId===touchId){curX=e.clientX;curY=e.clientY;}});
wrapEl.addEventListener('pointerup',e=>{if(e.pointerId===touchId){touchActive=false;touchId=null;}});
wrapEl.addEventListener('pointercancel',e=>{if(e.pointerId===touchId){touchActive=false;touchId=null;}});
function bindBtn(id,down,up){const el=$(id);if(!el)return;el.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();down();});el.addEventListener('pointerup',()=>up&&up());el.addEventListener('pointerleave',()=>up&&up());}
bindBtn('btnBomb',()=>doBomb());
bindBtn('btnFocus',()=>{if(!player.focus){player.focus=true;se('focus');}},()=>{if(player.focus){player.focus=false;se('focusOff');}});
function togglePause(){if(state!=='stage'&&state!=='boss')return;paused=!paused;banner(paused?'PAUSE':'GO!');if(paused)stopBGM();else startBGM();}
$('startBtn').addEventListener('click',startGame);
document.addEventListener('visibilitychange',()=>{if(document.hidden&&!paused)togglePause();});
try{const hi=+localStorage.getItem('tb_hi')||0;if(hi)$('hiScore').textContent='自己ベスト '+hi.toLocaleString();}catch(e){}
if(new URLSearchParams(location.search).has('auto'))setTimeout(()=>{if(state==='title')startGame();},300);
if(new URLSearchParams(location.search).has('god'))debugInv=true;
// Debug hook for automated end-to-end verification (no effect in normal play)
window.__tb={get:()=>({state,stageT,score,lives,bossActive,midActive,audioState:AC?AC.state:'none',bgmRunning:!!bgmTimer,bgmStep,bgmDensity,bgmGain:bgmGain?bgmGain.gain.value:null,bgModule:bgModuleName,audioLevel:audioLevel(),playerBank,muted,vol,audioLog:audioLog.slice(-30),spriteCache:Object.keys(cache),enemies:enemies.map(e=>({kind:e.kind,part:e.part,variant:e.variant||null,hp:e.hp,maxHp:e.maxHp,x:Math.round(e.x),y:Math.round(e.y)})),ebullets:ebullets.length,bullets:bullets.length}),god:()=>{debugInv=true;},skipToBoss:()=>{stageT=99.5;timeline.forEach(e=>{if(e.t<100)e.done=true;});},hurtBoss:(n=1000)=>{for(const e of enemies)if(e.part==='core')e.hp-=n;},start:()=>startGame(),duck:()=>duckBGM(),spectrum:()=>audioSpectrum()};
// enemy firing helpers
function aimed(e,spd,type='orb'){const dx=player.x-e.x,dy=player.y-e.y,d=Math.hypot(dx,dy)||1;spawnEBullet(e.x,e.y-10,dx/d*spd,dy/d*spd,type,e);}
function fan(e,spd,count,spreadDeg,baseAngle=null){const base=baseAngle??Math.atan2(player.y-e.y,player.x-e.x);for(let i=0;i<count;i++){const a=base+(i-(count-1)/2)*spreadDeg*Math.PI/180;spawnEBullet(e.x,e.y-10,Math.cos(a)*spd,Math.sin(a)*spd,'orb',e);}}
function enemyUpdate(e,dt){
  const px=e.x;
  if(e.path){e.pathT+=dt/e.path.dur;const t=clamp(e.pathT,0,1);const p=bezier(e.path.p0,e.path.p1,e.path.p2,t);e.x=p.x;e.y=p.y;if(t>=1)e.dead=true;}
  else if(e.kind==='turret'){if(e.y>640)e.y-=120*dt;else if(!e.entered){e.entered=true;e.attackT=0;}else{e.attackT+=dt;if(e.attackT>1.3&&!e.warned){e.warned=true;e.warnT=e.attackT;se('warn');}else if(e.warned&&e.attackT-e.warnT>=0.55&&e.attackT-e.lastFire>=e.fireInterval){e.lastFire=e.attackT;e.warned=false;e.recoilT=0.12;fan(e,90,3,18);}}}
  else if(e.kind==='interceptor'){e.y-=60*dt;e.x+=Math.sin(time*2+e.phase)*30*dt;e.fireT-=dt;if(e.fireT<=0&&e.y<H-40&&e.y>40){e.fireT=1.5;aimed(e,105);}}
  else if(e.kind==='small'){e.y-=95*dt;e.x+=Math.sin(time*2+e.phase)*40*dt;if(e.shootAt!==null&&stageT>=e.shootAt&&e.y<H-40&&e.y>player.y&&Math.hypot(e.x-player.x,e.y-player.y)>=80){e.shootAt=null;aimed(e,105);}if(e.y<-40)e.dead=true;}
  else if(e.kind==='midboss'){if(stageT>=48){e.dead=true;return;}if(!e.entered){e.y-=120*dt;if(e.y<=520){e.y=520;e.entered=true;}e.mesh.position.copy(V(e.x,e.y));return;}if(e.part==='core'&&e.hp<600)setEnemyVariant(e,'midboss_core_open');if(stageT>=46)return;e.attackT+=dt;if(e.part==='left'||e.part==='right'){if(e.attackT>2&&e.attackT-e.lastFire>=2){e.lastFire=e.attackT;fan(e,90,5,18);}}else if(e.part==='core'){if(e.attackT>3&&e.attackT-e.lastFire>=3){e.lastFire=e.attackT;aimed(e,105);aimed(e,105);aimed(e,105);}}}
  else if(e.kind==='boss'){if(!e.entered){e.y-=120*dt;if(e.y<=495){e.y=495;e.entered=true;}e.mesh.position.copy(V(e.x,e.y));return;}if(e.part==='core')bossPhaseT+=dt;const core=enemies.find(x=>x.part==='core');
    if(bossPhase===0){e.y=495;if(e.part==='left'||e.part==='right'){const off=e.part==='left'?0:1.4;const cyc=Math.floor((bossPhaseT-off)/4);if(bossPhaseT>=off&&e['p0_'+cyc]!==true){e['p0_'+cyc]=true;fan(e,100,7,14);}}else if(e.part==='core'){const cyc=Math.floor(bossPhaseT/4);if(bossPhaseT>=3&&e['coreAim_'+cyc]!==true){e['coreAim_'+cyc]=true;aimed(e,105);}}}
    else if(bossPhase===1){if(e.part==='core'){e.y=495;const ph=bossPhaseT%1.5;if(ph>0.8&&!e.p1Warned){e.p1Warned=true;se('warn');}if(bossPhaseT-e.lastFire>=1.5){e.lastFire=bossPhaseT;e.p1Warned=false;const centers=[150,210,270,330,270,210];const c=centers[Math.floor(bossPhaseT/1.5)%centers.length];for(let x=30;x<=450;x+=30){if(Math.abs(x-c)<36)continue;spawnEBullet(x,495,0,-115,'needle',e);}}}}
    else if(bossPhase===2){if(e.part==='core'){e.y=495;e.x=240+Math.sin(bossPhaseT*Math.PI*2/6)*72;
      // 5s cycle: fans at 0/0.6/1.2s, rotation -6/0/+6 deg per cycle
      {const cyc=Math.floor(bossPhaseT/5),ct=bossPhaseT%5;for(const off of [0,0.6,1.2]){if(ct>=off&&e['fan'+cyc+'_'+off]!==true){e['fan'+cyc+'_'+off]=true;fan(e,100,9,13,-Math.PI/2+[-6,0,6][cyc%3]*Math.PI/180);}}}
      // aimed burst: warn at 2.4s, 3 shots from 3.0s at 0.18s intervals, same direction
      const acyc=Math.floor(bossPhaseT/5);
      if(bossPhaseT%5>2.4&&e.aimWarnCyc!==acyc){e.aimWarnCyc=acyc;se('warn');}
      if(bossPhaseT%5>=3&&e.aimNext===undefined&&e.aimDoneCyc!==acyc)e.aimNext=acyc*5+3;
      if(e.aimNext!==undefined&&bossPhaseT>=e.aimNext){aimed(e,105);e.aimCount=(e.aimCount||0)+1;if(e.aimCount>=3){e.aimNext=undefined;e.aimCount=0;e.aimDoneCyc=acyc;}else e.aimNext+=0.18;}}}
    // phase timeout 30s (core only)
    if(e.part==='core'&&bossPhaseT>30){if(bossPhase<2)advanceBossPhase();else{bossActive=false;breakthrough=true;finishSequence();}}
  }
  if(e.kind==='boss'&&e.part==='core'&&bossPhase===0&&bossPhaseT>0){/* entry handled by y */ }
  if(e.kind==='small'&&e.owner!=='supply'){const dx=(e.x-px)/Math.max(dt,0.001);setEnemyVariant(e,dx<-25?'small_-12':dx>25?'small_12':'small');}
  else if(e.kind==='turret'&&e.entered){if(e.recoilT>0){e.recoilT-=dt;setEnemyVariant(e,e.recoilT>0.07?'turret_fire':'turret_recoil');}else if(e.warned)setEnemyVariant(e,'turret_open');else setEnemyVariant(e,player.x<e.x?'turret_aimL':'turret_aimR');}
  else if(e.kind==='interceptor'){setEnemyVariant(e,e.fireT<0.35?'interceptor_open':(e.y<180?'interceptor_open1':'interceptor'));}
}
function fire(){if(!player.alive)return;const y=player.y+14;
  if(player.focus){const targets=enemies.filter(e=>!e.dead&&e.y>player.y).sort((a,b)=>a.y-b.y);const t=targets[0];const dx=t?t.x-player.x:0,dy=t?t.y-y:850;const d=Math.hypot(dx,dy)||1;spawnBullet(player.x,y,dx/d*850,dy/d*850,21);}
  else{spawnBullet(player.x,y,0,850,10);const a=12*Math.PI/180;spawnBullet(player.x,y,-Math.sin(a)*850,Math.cos(a)*850,10);spawnBullet(player.x,y,Math.sin(a)*850,Math.cos(a)*850,10);}
  se('shot');}
let last=performance.now();
function loop(now){requestAnimationFrame(loop);const rawDt=Math.min(0.1,(now-last)/1000);last=now;
  // fixed timestep 60Hz, max 5 catch-up steps
  let steps=Math.min(5,Math.floor(rawDt*60));if(steps<1)steps=1;const dt=1/60;
  for(let s=0;s<steps;s++){time+=dt;seaTex.offset.y+=dt*bgSpeed()/H*3;for(const s of [shoreL,shoreR])if(s.userData.tex)s.userData.tex.offset.y+=dt*bgSpeed()/H*3;if(sea.userData.tex)sea.userData.tex.offset.y+=dt*bgSpeed()/H*3;if(bgModule.userData.tex)bgModule.userData.tex.offset.y+=dt*bgSpeed()/H*3;updateBgModule();if(state==='intro'){player.y+=300*dt;if(player.y>=90){player.y=90;state='stage';}if(player.mesh)player.mesh.position.copy(V(player.x,player.y));}
    if((state==='stage'||state==='boss')&&!paused){
      stageT+=dt;
      for(const e of timeline)if(!e.done&&stageT>=e.t){e.done=true;e.fn();}
      if(state==='stage'&&stageT>=96&&stageT<100){if(!warned){warned=true;banner('警告','WARNING');se('warn');}}
      if(state==='stage'&&stageT>=100&&!bossActive){startBoss();}
      // player movement
      const spd=player.focus?135:300;let mx=0,my=0;if(keys['arrowleft']||keys['a'])mx-=1;if(keys['arrowright']||keys['d'])mx+=1;if(keys['arrowup']||keys['w'])my+=1;if(keys['arrowdown']||keys['s'])my-=1;if(mx||my){const l=Math.hypot(mx,my);player.x+=mx/l*spd*dt;player.y+=my/l*spd*dt;}
      if(touchActive){const r=canvas.getBoundingClientRect();player.x=clamp(touchBaseX+(curX-touchStartX)/r.width*W,20,W-20);player.y=clamp(touchBaseY-(curY-touchStartY)/r.height*H,20,H-20);}
      player.x=clamp(player.x,20,W-20);player.y=clamp(player.y,20,H-20);
      if(player.inv>0)player.inv-=dt;
      if(!player.alive){player.respawn-=dt;if(player.respawn<=0&&lives>=0){player.alive=true;player.x=W/2;player.y=90;player.inv=2;}}
      setPlayerBank(mx);
      if(player.mesh){player.mesh.position.copy(V(player.x,player.y));player.mesh.visible=player.alive&&(player.inv<=0||Math.floor(time*12)%2===0);}
      if(player.hitRing){player.hitRing.visible=player.alive;player.hitRing.position.copy(V(player.x,player.y));player.hitCore.visible=player.alive;player.hitCore.position.copy(V(player.x,player.y));}
      if(player.alive){shotT-=dt;if(shotT<=0){shotT=player.focus?0.05:0.10;fire();}}
      if(bombCd>0)bombCd-=dt;
      if(chainTimer>0){chainTimer-=dt;if(chainTimer<=0){chain=0;mult=1;}}
      // enemies
      if(bossTrans>0)bossTrans-=dt;
      for(let i=enemies.length-1;i>=0;i--){const e=enemies[i];if(e.wreckT>0){e.wreckT-=dt;if(e.wreckT<=0){scene.remove(e.mesh);enemies.splice(i,1);}continue;}if(e.dead){scene.remove(e.mesh);enemies.splice(i,1);continue;}if(!(bossTrans>0&&e.kind==='boss'))enemyUpdate(e,dt);if(e.dead&&!e.wreckT){scene.remove(e.mesh);enemies.splice(i,1);continue;}e.mesh.position.copy(V(e.x,e.y));}
      // Phase 1 advances only on core destruction or 30s timeout (plan §6: both sides destroyed leaves core shooting)
      // player bullets: segment vs enemy circle, no bullet cancellation
      for(let i=bullets.length-1;i>=0;i--){const b=bullets[i];if(!b)continue;const ox=b.x,oy=b.y;b.x+=b.dx*dt;b.y+=b.dy*dt;b.mesh.position.copy(V(b.x,b.y));if(b.y>H+20){scene.remove(b.mesh);bullets.splice(i,1);continue;}
        for(const e of enemies){if(e.dead)continue;const hit=(x,y)=>{const dx=x-e.x,dy=y-e.y;return dx*dx+dy*dy<(e.r+6)*(e.r+6);};if(hit(b.x,b.y)||hit(ox,oy)||hit((b.x+ox)/2,(b.y+oy)/2)){e.hp-=b.dmg;se('hit');if(player.focus&&['interceptor','turret','midboss','boss'].includes(e.kind))chainTimer=Math.max(chainTimer,0.6);if(e.hp<=0)killEnemy(e);scene.remove(b.mesh);bullets.splice(i,1);break;}}}
      // enemy bullets
      for(let i=ebullets.length-1;i>=0;i--){const b=ebullets[i];if(!b)continue;b.x+=b.dx*dt;b.y+=b.dy*dt;b.mesh.position.copy(V(b.x,b.y));if(b.type==='needle')b.mesh.rotation.z=Math.atan2(b.dy,b.dx)+Math.PI/2;if(b.y<-20||b.y>H+20||b.x<-20||b.x>W+20){scene.remove(b.mesh);ebullets.splice(i,1);continue;}
        if(player.alive&&player.inv<=0&&!debugInv){const d=Math.hypot(b.x-player.x,b.y-player.y);if(d<4+b.hitR){playerDie();scene.remove(b.mesh);ebullets.splice(i,1);continue;}if(!b.grazed&&d<4+b.hitR+14){b.grazed=true;graze++;addScore(50);se('graze');}}}
      // pickups: gold fragments, auto-collect 20pt
      for(let i=pickups.length-1;i>=0;i--){const p=pickups[i];p.y-=60*dt;p.mesh.position.copy(V(p.x,p.y));if(p.y<-20){scene.remove(p.mesh);pickups.splice(i,1);continue;}if(player.alive&&Math.hypot(p.x-player.x,p.y-player.y)<20){addScore(20);se('pickup');scene.remove(p.mesh);pickups.splice(i,1);}}
      // particles
      for(let i=particles.length-1;i>=0;i--){const p=particles[i];p.life-=dt;if(p.life<=0){scene.remove(p.mesh);particles.splice(i,1);continue;}p.x+=p.dx*dt;p.y+=p.dy*dt;p.mesh.position.copy(V(p.x,p.y));}
      updateHUD();
    }
    if(state==='finish'){finishT+=dt;if(finishT>2.8){if(!breakthrough){score+=lives*5000+bombs*1000;}saveHi();showResult(!breakthrough);}}
  }
  if(shake>0){shake=Math.max(0,shake-rawDt*30);camera.position.x=(Math.random()-0.5)*shake;camera.position.y=(Math.random()-0.5)*shake;}else{camera.position.x=0;camera.position.y=0;}
  renderer.render(scene,camera);
}
requestAnimationFrame(loop);
