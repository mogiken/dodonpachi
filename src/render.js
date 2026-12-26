var THREE=window.THREE;
window.__tbModuleLoaded=true;
// TIDEBREAK / 潮断線 - Stage 1. Fixed 60Hz timestep, timeline-driven.
var W=480,H=640;
var canvas=document.getElementById('game');
var renderer=new THREE.WebGLRenderer({canvas,antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,2)); renderer.setSize(W,H);
var scene=new THREE.Scene(); scene.background=new THREE.Color(0x102532);
var camera=new THREE.OrthographicCamera(-W/2,W/2,H/2,-H/2,0.1,100); camera.position.z=10;
scene.add(new THREE.AmbientLight(0xffffff,1.1));
var dl=new THREE.DirectionalLight(0xffffff,1.2); dl.position.set(0,0,5); scene.add(dl);
var V=(x,y)=>new THREE.Vector3(x-W/2,y-H/2,0);
var clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
var $=id=>document.getElementById(id);
// --- procedural textures (fallback if Blender assets missing) ---
function srgbTex(t){t.colorSpace=THREE.SRGBColorSpace;return t;}
var texCache=new Map();function tex(draw){if(texCache.has(draw))return texCache.get(draw);const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');draw(g,128);const t=srgbTex(new THREE.CanvasTexture(c));texCache.set(draw,t);return t;}
function spriteMat(t){return new THREE.SpriteMaterial({map:t,transparent:true,depthWrite:false});}
function makeSprite(draw,scale){const m=new THREE.Sprite(spriteMat(tex(draw)));m.scale.set(scale,scale,1);return m;}
var texKeyCache=new Map();
function makeKeyedSprite(key,draw,scale){if(!texKeyCache.has(key)){const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');draw(g,128);texKeyCache.set(key,srgbTex(new THREE.CanvasTexture(c)));}const m=new THREE.Sprite(spriteMat(texKeyCache.get(key)));m.scale.set(scale,scale,1);return m;}
var drawPlayer=(g,S)=>{g.translate(S/2,S/2);g.fillStyle='#e7f0ed';g.beginPath();g.moveTo(0,-34);g.lineTo(9,-8);g.lineTo(20,18);g.lineTo(8,26);g.lineTo(-8,26);g.lineTo(-20,18);g.lineTo(-9,-8);g.closePath();g.fill();g.fillStyle='#384956';g.fillRect(-4,24,8,6);g.fillStyle='#102532';g.beginPath();g.arc(0,-2,5,0,7);g.fill();};
var drawSmall=(g,S)=>{g.translate(S/2,S/2);g.fillStyle='#a34e35';g.beginPath();g.moveTo(0,34);g.lineTo(12,4);g.lineTo(26,-18);g.lineTo(8,-10);g.lineTo(-8,-10);g.lineTo(-26,-18);g.lineTo(-12,4);g.closePath();g.fill();g.fillStyle='#111';g.beginPath();g.arc(0,-4,6,0,7);g.fill();};
var drawTurret=(g,S)=>{g.translate(S/2,S/2);g.fillStyle='#384956';g.fillRect(-30,-16,60,32);g.fillStyle='#a34e35';g.fillRect(-24,-10,48,10);g.fillStyle='#222';g.fillRect(-6,-26,12,12);};
var drawInterceptor=(g,S)=>{g.translate(S/2,S/2);g.fillStyle='#a34e35';g.beginPath();g.moveTo(0,34);g.lineTo(12,4);g.lineTo(26,-18);g.lineTo(8,-10);g.lineTo(-8,-10);g.lineTo(-26,-18);g.lineTo(-12,4);g.closePath();g.fill();g.fillStyle='#111';g.beginPath();g.arc(0,0,8,0,7);g.fill();};
var drawBoss=(g,S)=>{g.translate(S/2,S/2);g.fillStyle='#384956';g.fillRect(-60,-20,120,40);g.fillStyle='#a34e35';g.fillRect(-50,-14,100,28);g.fillStyle='#e7f0ed';g.beginPath();g.arc(0,0,14,0,7);g.fill();};
var drawMid=(g,S)=>{g.translate(S/2,S/2);g.fillStyle='#384956';g.fillRect(-60,-12,120,24);g.fillStyle='#a34e35';g.fillRect(-50,-8,30,16);g.fillRect(20,-8,30,16);};
var drawOrb=(g,S)=>{g.translate(S/2,S/2);const halo=g.createRadialGradient(0,0,8,0,0,62);halo.addColorStop(0,'rgba(255,120,180,0.9)');halo.addColorStop(0.45,'rgba(255,45,120,0.45)');halo.addColorStop(1,'rgba(255,45,120,0)');g.fillStyle=halo;g.beginPath();g.arc(0,0,62,0,7);g.fill();g.fillStyle='#ff2d78';g.beginPath();g.arc(0,0,28,0,7);g.fill();g.fillStyle='#ff9ec4';g.beginPath();g.arc(0,0,18,0,7);g.fill();g.fillStyle='#fff';g.beginPath();g.arc(0,0,9,0,7);g.fill();g.strokeStyle='#1a0510';g.lineWidth=5;g.beginPath();g.arc(0,0,28,0,7);g.stroke();};
var drawNeedle=(g,S)=>{g.translate(S/2,S/2);const halo=g.createRadialGradient(0,0,8,0,0,52);halo.addColorStop(0,'rgba(255,225,77,0.85)');halo.addColorStop(1,'rgba(255,225,77,0)');g.fillStyle=halo;g.beginPath();g.arc(0,0,52,0,7);g.fill();g.fillStyle='#ffe14d';g.beginPath();g.moveTo(0,-58);g.lineTo(14,36);g.lineTo(0,24);g.lineTo(-14,36);g.closePath();g.fill();g.strokeStyle='#1a1405';g.lineWidth=3;g.stroke();};
var drawBullet=(g,S)=>{g.translate(S/2,S/2);const halo=g.createRadialGradient(0,0,8,0,0,62);halo.addColorStop(0,'rgba(0,229,255,0.95)');halo.addColorStop(0.55,'rgba(0,229,255,0.45)');halo.addColorStop(1,'rgba(0,229,255,0)');g.fillStyle=halo;g.beginPath();g.arc(0,0,62,0,7);g.fill();g.fillStyle='rgba(0,229,255,0.9)';g.beginPath();g.ellipse(0,30,16,42,0,0,7);g.fill();g.fillStyle='#00e5ff';g.beginPath();g.ellipse(0,0,14,52,0,0,7);g.fill();g.fillStyle='#ffffff';g.beginPath();g.ellipse(0,0,9,40,0,0,7);g.fill();};
var drawPickup=(g,S)=>{g.translate(S/2,S/2);g.fillStyle='#ffdf00';g.beginPath();g.arc(0,0,10,0,7);g.fill();g.fillStyle='#102532';g.beginPath();g.arc(0,0,4,0,7);g.fill();};
// Blender asset loader with fallback
var cache={};
function blenderSprite(name,draw,scale){
  if(cache[name]){const m=new THREE.Sprite(cache[name]);m.scale.set(scale,scale,1);return m;}
  const m=makeSprite(draw,scale);
  new THREE.TextureLoader().load('assets/stage1/'+name+'.png',t=>{const mat=spriteMat(srgbTex(t));cache[name]=mat;m.material=mat;},undefined,()=>{});
  return m;
}
function preloadSprite(name){if(!cache[name])new THREE.TextureLoader().load('assets/stage1/'+name+'.png',t=>{cache[name]=spriteMat(srgbTex(t));},undefined,()=>{});}
['player_-24','player_-12','player_12','player_24','small_-12','small_12','supply','debris_small_l','debris_small_r','turret_aimL','turret_aimR','turret_recoil','turret_fire','turret_open','interceptor_open1','interceptor_open','boss_damaged','boss_phase2','boss_phase3','midboss_left_destroyed','midboss_right_destroyed','midboss_core_open'].forEach(preloadSprite);
var playerBank=0;
function setPlayerBank(mx){const target=mx>0?24:(mx<0?-24:0);if(target===playerBank)return;playerBank=target;const child=player.mesh&&player.mesh.children[0];if(child&&cache['player'+(target?'_'+target:'')])child.material=cache['player'+(target?'_'+target:'')];}
function setEnemyVariant(e,name){if(e.variant===name||!cache[name])return;e.variant=name;if(e.mesh)e.mesh.material=cache[name];}
// background sea: scrolling dark plane + shore strips
var seaTex=(()=>{const c=document.createElement('canvas');c.width=128;c.height=128;const g=c.getContext('2d');g.fillStyle='#102532';g.fillRect(0,0,128,128);g.fillStyle='#1a3a4a';for(let i=0;i<20;i++)g.fillRect(Math.random()*128,Math.random()*128,20,2);const t=srgbTex(new THREE.CanvasTexture(c));t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(2,3);return t;})();
var sea=new THREE.Mesh(new THREE.PlaneGeometry(W,H),new THREE.MeshBasicMaterial({map:seaTex}));sea.position.z=-3;scene.add(sea);
new THREE.TextureLoader().load('assets/stage1/sea.png',t=>{srgbTex(t);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(1,1);sea.material=new THREE.MeshBasicMaterial({map:t});sea.userData.tex=t;},undefined,()=>{});
// §7 background modules: centre strip swaps by section (pipe 15-32, bridge 32-48, pier 48-66, shutter 66-86), hidden in boss (sea only)
var bgModuleTex={};let bgModuleName='';
var bgModule=new THREE.Mesh(new THREE.PlaneGeometry(220,H),new THREE.MeshBasicMaterial({color:0x384956,transparent:true,opacity:1.0}));bgModule.position.set(0,0,-2.5);scene.add(bgModule);
function bgModuleFor(){if(state==='boss')return null;return stageT<15?'quayMid':stageT<32?'pipe':stageT<48?'bridge':stageT<66?'pier':stageT<86?'shutter':'quayMid';}
function updateBgModule(){const want=bgModuleFor();if(want===bgModuleName)return;bgModuleName=want||'';bgModule.visible=!!want;if(!want)return;if(bgModuleTex[want]){bgModule.material=new THREE.MeshBasicMaterial({map:bgModuleTex[want],transparent:true,opacity:1.0});bgModule.userData.tex=bgModuleTex[want];}else{new THREE.TextureLoader().load('assets/stage1/'+want+'.png',t=>{srgbTex(t);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(1,3);bgModuleTex[want]=t;if(bgModuleName===want){bgModule.material=new THREE.MeshBasicMaterial({map:t,transparent:true,opacity:1.0});bgModule.userData.tex=t;}},undefined,()=>{});}}
function quayPlane(name,x){const m=new THREE.Mesh(new THREE.PlaneGeometry(110,H),new THREE.MeshBasicMaterial({color:0x384956}));m.position.set(x,0,-2);scene.add(m);new THREE.TextureLoader().load('assets/stage1/'+name+'.png',t=>{srgbTex(t);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(1,6);m.material=new THREE.MeshBasicMaterial({map:t});m.userData.tex=t;},undefined,()=>{});return m;}
var shoreL=quayPlane('quayL',-W/2+55), shoreR=quayPlane('quayR',W/2-55);
var bgSpeed=()=>state==='boss'?32:(stageT<32?32:(stageT<66?65:95));
// scrolling light streaks (parallax spectacle layer)
var streaks=[];
function initStreaks(){for(let i=0;i<20;i++){const hue=i%3;const col=hue===0?'rgba(140,220,255,0.75)':hue===1?'rgba(255,120,200,0.65)':'rgba(255,220,120,0.65)';const m=makeKeyedSprite('streak:'+hue,(g,S)=>{g.translate(S/2,S/2);g.fillStyle=col;g.fillRect(-32,-S/2,64,S);g.fillStyle='rgba(255,255,255,0.85)';g.fillRect(-10,-S/2,20,S);},14);m.position.set(-W/2+Math.random()*W,-H/2+Math.random()*H,-1);if(i%4===3)m.material.rotation=0.22;m.scale.set(6+Math.random()*3,70+Math.random()*70,1);scene.add(m);streaks.push({mesh:m,spd:300+Math.random()*220});}}
initStreaks();
function updateStreaks(dt){for(const s of streaks){s.mesh.position.y+=s.spd*dt;if(s.mesh.position.y>H/2+50){s.mesh.position.y=-H/2-50;s.mesh.position.x=-W/2+Math.random()*W;}}}

// --- Game state ---
var state='title',paused=false,stageT=0,time=0,score=0,chain=0,chainTimer=0,maxChain=0,mult=1,graze=0,kills=0,deaths=0,lives=3,bombs=2,maxBombs=3,shotT=0,shake=0,finishT=0,warningT=0,bossPhase=0,bossPhaseT=0,bossTrans=0,bossActive=false,midActive=false,midT=0,sectionStart=0,debugInv=false,warned=false,bombCd=0,breakthrough=false;
var player={x:W/2,y:-40,alive:true,inv:0,respawn:0,focus:false,mesh:null,hitRing:null,hitCore:null};
function makePlayer(){const g=new THREE.Group();g.add(blenderSprite('player',drawPlayer,130));g.position.copy(V(player.x,player.y));scene.add(g);player.mesh=g;
  const ring=makeKeyedSprite('hitRing',(gg,S)=>{gg.translate(S/2,S/2);gg.strokeStyle='#fff';gg.lineWidth=4;gg.beginPath();gg.arc(0,0,18,0,7);gg.stroke();gg.fillStyle='#fff';gg.beginPath();gg.arc(0,0,4,0,7);gg.fill();},60);ring.position.z=5;scene.add(ring);player.hitRing=ring;
  const core=makeKeyedSprite('hitCore',(gg,S)=>{gg.translate(S/2,S/2);gg.fillStyle='#fff';gg.beginPath();gg.arc(0,0,6,0,7);gg.fill();},20);core.position.z=6;scene.add(core);player.hitCore=core;}
makePlayer();
