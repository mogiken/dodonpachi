var THREE=window.THREE;
window.__tbModuleLoaded=true;
// TIDEBREAK / 潮断線 - Stage 1. Fixed 60Hz timestep, timeline-driven.
var W=480,H=640;
var canvas=document.getElementById('game');
var renderer=new THREE.WebGLRenderer({canvas,antialias:false});
renderer.setPixelRatio(Math.min(devicePixelRatio,2)); renderer.setSize(W,H);
var fxCanvas=document.getElementById('fxCanvas');
var fxCtx=fxCanvas?fxCanvas.getContext('2d'):null;
var scene=new THREE.Scene(); scene.background=new THREE.Color(0x102532);
var camera=new THREE.OrthographicCamera(-W/2,W/2,H/2,-H/2,0.1,100); camera.position.z=10;
scene.add(new THREE.AmbientLight(0xffffff,1.1));
var dl=new THREE.DirectionalLight(0xffffff,1.2); dl.position.set(0,0,5); scene.add(dl);
var V=(x,y)=>new THREE.Vector3(x-W/2,y-H/2,0);
var clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
var $=id=>document.getElementById(id);
// --- procedural textures (fallback if Blender assets missing) ---
function srgbTex(t){t.colorSpace=THREE.SRGBColorSpace;t.magFilter=t.minFilter=THREE.NearestFilter;t.generateMipmaps=false;return t;}
var texCache=new Map();function tex(draw){if(texCache.has(draw))return texCache.get(draw);const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');draw(g,128);const t=srgbTex(new THREE.CanvasTexture(c));texCache.set(draw,t);return t;}
var matCache=new Map();
function spriteMat(t){if(!matCache.has(t))matCache.set(t,new THREE.SpriteMaterial({map:t,transparent:true,depthWrite:false}));return matCache.get(t);}
var additiveMatCache=new Map();
function spriteMatAdditive(t){if(!additiveMatCache.has(t))additiveMatCache.set(t,new THREE.SpriteMaterial({map:t,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));return additiveMatCache.get(t);}
var spritePool=[];
function acquireSprite(mat,scaleX,scaleY,z,renderOrder){var m=spritePool.length?spritePool.pop():new THREE.Sprite(mat);m.material=mat;m.scale.set(scaleX,scaleY??scaleX,1);m.position.z=z;m.renderOrder=renderOrder;m.visible=true;m.rotation.z=0;m.userData._pooled=false;scene.add(m);return m;}
function releaseSprite(m){if(!m||m.userData._pooled)return;m.userData._pooled=true;m.visible=false;scene.remove(m);if(spritePool.length<900)spritePool.push(m);}
function makeSprite(draw,scale){const m=new THREE.Sprite(spriteMat(tex(draw)));m.scale.set(scale,scale,1);return m;}
var texKeyCache=new Map();
function makeKeyedSprite(key,draw,scale){if(!texKeyCache.has(key)){const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');draw(g,128);texKeyCache.set(key,srgbTex(new THREE.CanvasTexture(c)));}const m=new THREE.Sprite(spriteMat(texKeyCache.get(key)));m.scale.set(scale,scale,1);return m;}
function keyedTex(key,draw){if(!texKeyCache.has(key)){const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');draw(g,128);texKeyCache.set(key,srgbTex(new THREE.CanvasTexture(c)));}return texKeyCache.get(key);}
var drawPlayer=(g,S)=>{g.translate(S/2,S/2);g.fillStyle='#8fa8a0';g.beginPath();g.moveTo(0,-34);g.lineTo(9,-8);g.lineTo(20,18);g.lineTo(8,26);g.lineTo(-8,26);g.lineTo(-20,18);g.lineTo(-9,-8);g.closePath();g.fill();g.fillStyle='#5a6f66';g.beginPath();g.moveTo(0,-34);g.lineTo(9,-8);g.lineTo(0,10);g.lineTo(-9,-8);g.closePath();g.fill();g.fillStyle='#384956';g.fillRect(-4,24,8,6);g.fillStyle='#102532';g.beginPath();g.arc(0,-2,5,0,7);g.fill();};
var drawSmall=(g,S)=>{g.translate(S/2,S/2);g.fillStyle='#a34e35';g.beginPath();g.moveTo(0,34);g.lineTo(12,4);g.lineTo(26,-18);g.lineTo(8,-10);g.lineTo(-8,-10);g.lineTo(-26,-18);g.lineTo(-12,4);g.closePath();g.fill();g.fillStyle='#111';g.beginPath();g.arc(0,-4,6,0,7);g.fill();};
var drawTurret=(g,S)=>{g.translate(S/2,S/2);g.fillStyle='#384956';g.fillRect(-30,-16,60,32);g.fillStyle='#a34e35';g.fillRect(-24,-10,48,10);g.fillStyle='#222';g.fillRect(-6,-26,12,12);};
var drawInterceptor=(g,S)=>{g.translate(S/2,S/2);g.fillStyle='#a34e35';g.beginPath();g.moveTo(0,34);g.lineTo(12,4);g.lineTo(26,-18);g.lineTo(8,-10);g.lineTo(-8,-10);g.lineTo(-26,-18);g.lineTo(-12,4);g.closePath();g.fill();g.fillStyle='#111';g.beginPath();g.arc(0,0,8,0,7);g.fill();};
var drawBoss=(g,S)=>{g.translate(S/2,S/2);g.fillStyle='#384956';g.fillRect(-60,-20,120,40);g.fillStyle='#a34e35';g.fillRect(-50,-14,100,28);g.fillStyle='#e7f0ed';g.beginPath();g.arc(0,0,14,0,7);g.fill();};
var drawMid=(g,S)=>{g.translate(S/2,S/2);g.fillStyle='#384956';g.fillRect(-60,-12,120,24);g.fillStyle='#a34e35';g.fillRect(-50,-8,30,16);g.fillRect(20,-8,30,16);};
var drawOrb=(g,S)=>{g.translate(S/2,S/2);g.fillStyle='#1A0614';g.beginPath();g.arc(0,0,26,0,7);g.fill();g.fillStyle='#FF2D78';g.beginPath();g.arc(0,0,22,0,7);g.fill();g.fillStyle='#FF9EC4';g.beginPath();g.arc(0,0,13,0,7);g.fill();g.fillStyle='#fff';g.beginPath();g.arc(0,0,7,0,7);g.fill();};
var drawOrbBlue=(g,S)=>{g.translate(S/2,S/2);g.fillStyle='#06141A';g.beginPath();g.arc(0,0,26,0,7);g.fill();g.fillStyle='#00D5FF';g.beginPath();g.arc(0,0,22,0,7);g.fill();g.fillStyle='#9EEBFF';g.beginPath();g.arc(0,0,13,0,7);g.fill();g.fillStyle='#fff';g.beginPath();g.arc(0,0,7,0,7);g.fill();};
var drawRing=(g,S)=>{g.translate(S/2,S/2);g.fillStyle='#1A0A06';g.beginPath();g.arc(0,0,26,0,7);g.fill();g.strokeStyle='#FF5A1E';g.lineWidth=9;g.beginPath();g.arc(0,0,20,0,7);g.stroke();g.fillStyle='#FFB347';g.beginPath();g.arc(0,0,12,0,7);g.fill();g.fillStyle='#fff';g.beginPath();g.arc(0,0,6,0,7);g.fill();};
var drawBig=(g,S)=>{g.translate(S/2,S/2);g.fillStyle='#14061A';g.beginPath();g.arc(0,0,26,0,7);g.fill();g.fillStyle='#B400FF';g.beginPath();g.arc(0,0,22,0,7);g.fill();g.fillStyle='#FF2D78';g.beginPath();g.arc(0,0,14,0,7);g.fill();g.fillStyle='#fff';g.beginPath();g.arc(0,0,8,0,7);g.fill();};
var drawNeedle=(g,S)=>{g.translate(S/2,S/2);g.fillStyle='#ffe14d';g.beginPath();g.moveTo(0,-58);g.lineTo(18,36);g.lineTo(0,24);g.lineTo(-18,36);g.closePath();g.fill();g.strokeStyle='#1a1405';g.lineWidth=4;g.stroke();g.fillStyle='#fff';g.beginPath();g.moveTo(0,-52);g.lineTo(7,28);g.lineTo(0,20);g.lineTo(-7,28);g.closePath();g.fill();};
var drawBee=(g,S)=>{g.translate(S/2,S/2);g.fillStyle='#FFD700';g.beginPath();g.ellipse(0,0,22,14,0,0,7);g.fill();g.fillStyle='#1A1405';g.fillRect(-8,-14,5,28);g.fillRect(4,-14,5,28);g.fillStyle='#fff';g.beginPath();g.ellipse(-14,-14,10,6,-0.5,0,7);g.fill();g.beginPath();g.ellipse(14,-14,10,6,0.5,0,7);g.fill();g.strokeStyle='#1A1405';g.lineWidth=2;g.stroke();};
var drawBullet=(g,S)=>{g.translate(S/2,S/2);g.fillStyle='#00e5ff';g.beginPath();g.ellipse(0,0,5,42,0,0,7);g.fill();g.fillStyle='#ffffff';g.beginPath();g.ellipse(0,0,2.5,36,0,0,7);g.fill();};
var drawPickup=(g,S)=>{g.translate(S/2,S/2);g.fillStyle='#ffdf00';g.beginPath();g.arc(0,0,10,0,7);g.fill();g.fillStyle='#102532';g.beginPath();g.arc(0,0,4,0,7);g.fill();};
var drawStar=(g,S)=>{g.translate(S/2,S/2);g.shadowColor='#ffdf00';g.shadowBlur=18;g.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5;const rr=i%2?S*0.17:S*0.46;g.lineTo(Math.cos(a)*rr,Math.sin(a)*rr);}g.closePath();g.fillStyle='#ffd700';g.fill();g.shadowBlur=0;g.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5;const rr=i%2?S*0.08:S*0.26;g.lineTo(Math.cos(a)*rr,Math.sin(a)*rr);}g.closePath();g.fillStyle='#fffbe0';g.fill();};
// Blender asset loader with fallback; manifest display_w/h/anchors wired in
var cache={};var manifestData={};
fetch('assets/v3/manifest.json').then(r=>r.json()).then(m=>{manifestData=m;}).catch(()=>{});
function manifestScale(name,fallback){const e=manifestData[name];return e&&e.display_w?e.display_w:fallback;}
function blenderSprite(name,draw,scale){
  const s=manifestScale(name,scale);
  if(cache[name]){const m=new THREE.Sprite(cache[name]);m.scale.set(s,s,1);m.renderOrder=3;return m;}
  const m=makeSprite(draw,s);m.renderOrder=3;
  new THREE.TextureLoader().load('assets/v3/'+name+'.png',t=>{const mat=spriteMat(srgbTex(t));cache[name]=mat;m.material=mat;const ms=manifestScale(name,s);m.scale.set(ms,ms,1);},undefined,()=>{});
  return m;
}
function preloadSprite(name){if(!cache[name])new THREE.TextureLoader().load('assets/v3/'+name+'.png',t=>{cache[name]=spriteMat(srgbTex(t));},undefined,()=>{});}
['player_-24','player_-12','player_12','player_24','small_-12','small_12','supply','debris_small_l','debris_small_r','turret_aimL','turret_aimR','turret_recoil','turret_fire','turret_open','interceptor_open1','interceptor_open','boss_damaged','boss_phase2','boss_phase3','midboss_left_destroyed','midboss_right_destroyed','midboss_core_open'].forEach(preloadSprite);
var playerBank=0;
function setPlayerBank(mx){const target=mx>0?24:(mx<0?-24:0);if(target===playerBank)return;playerBank=target;const child=player.mesh&&player.mesh.children[0];if(child&&cache['player'+(target?'_'+target:'')])child.material=cache['player'+(target?'_'+target:'')];}
function setEnemyVariant(e,name){if(e.variant===name||!cache[name])return;e.variant=name;if(e.mesh)e.mesh.material=cache[name];}
// background sea: fully periodic heightmap (wrap-aware ripples => no seam)
function periodicSeaTex(){const c=document.createElement('canvas');c.width=128;c.height=128;const g=c.getContext('2d');g.fillStyle='#0c1e2b';g.fillRect(0,0,128,128);g.fillStyle='#183a4e';for(let i=0;i<24;i++){const x=Math.random()*128,y=Math.random()*128;for(const dx of [-128,0,128])for(const dy of [-128,0,128])g.fillRect(x+dx,y+dy,20,2);}g.fillStyle='rgba(180,220,235,0.35)';for(let i=0;i<14;i++){const x=Math.random()*128,y=Math.random()*128;for(const dx of [-128,0,128])for(const dy of [-128,0,128])g.fillRect(x+dx,y+dy,8,1);}const t=srgbTex(new THREE.CanvasTexture(c));t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(2,3);return t;}
var seaTex=periodicSeaTex();
new THREE.TextureLoader().load('assets/v3/sea.png',t=>{srgbTex(t);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(1,1);seaTex=t;sea.material.map=t;sea.material.needsUpdate=true;sea.userData.tex=t;},undefined,()=>{});
function parallaxTex(base,alpha){const c=document.createElement('canvas');c.width=128;c.height=128;const g=c.getContext('2d');g.clearRect(0,0,128,128);g.fillStyle=base;for(let i=0;i<10;i++){const x=Math.random()*128,y=Math.random()*128;for(const dx of [-128,0,128])for(const dy of [-128,0,128]){g.globalAlpha=alpha;g.beginPath();g.ellipse(x+dx,y+dy,18,6,0,0,7);g.fill();}}g.globalAlpha=1;const t=srgbTex(new THREE.CanvasTexture(c));t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(1,1);return t;}
var sprayTex=parallaxTex('rgba(140,190,210,1)',1),fogTex=parallaxTex('rgba(200,220,230,1)',1);
var spray=new THREE.Sprite(new THREE.SpriteMaterial({map:sprayTex,transparent:true,opacity:0.25,depthWrite:false}));spray.scale.set(W,H/2,1);spray.position.set(0,-H/4,-1.8);spray.renderOrder=2;scene.add(spray);
var fog=new THREE.Sprite(new THREE.SpriteMaterial({map:fogTex,transparent:true,opacity:0.14,depthWrite:false}));fog.scale.set(W,H,1);fog.position.set(0,0,-1.4);fog.renderOrder=2;scene.add(fog);
spray.visible=false;fog.visible=false;
var shadowMat=null;function dropShadow(scale){if(!shadowMat)shadowMat=new THREE.SpriteMaterial({map:keyedTex('dropShadow',(g,S)=>{g.translate(S/2,S/2);g.fillStyle='#000000';g.beginPath();g.ellipse(0,0,S*0.42,S*0.3,0,0,7);g.fill();}),transparent:true,opacity:0.38,depthWrite:false});const m=new THREE.Sprite(shadowMat);m.scale.set(scale,scale*0.7,1);m.position.set(14,-18,-1.2);m.renderOrder=2;return m;}
// Scene-level (world-coordinate) shadow for scaled enemy Sprites: child sprites inherit parent scale, so enemies use this instead.
function makeWorldShadow(scale){const m=dropShadow(scale);m.position.set(0,0,-1.2);scene.add(m);return m;}
function updateWorldShadow(sh,x,y){if(sh)sh.position.set(x-W/2+14,y-H/2-18,-1.2);}
function removeWorldShadow(sh){if(sh&&sh.parent)sh.parent.remove(sh);}
var sea=new THREE.Mesh(new THREE.PlaneGeometry(W,H),new THREE.MeshBasicMaterial({map:seaTex}));sea.position.z=-3;sea.renderOrder=0;sea.userData.tex=seaTex;scene.add(sea);
// §7 background modules: centre strip swaps by section (pipe 15-32, bridge 32-48, pier 48-66, shutter 66-86), hidden in boss (sea only)
var bgModuleTex={};let bgModuleName='';
var bgModule=new THREE.Mesh(new THREE.PlaneGeometry(220,H),new THREE.MeshBasicMaterial({color:0x384956,transparent:true,opacity:1.0}));bgModule.position.set(0,0,-2.5);bgModule.renderOrder=1;scene.add(bgModule);
var bgModuleMats={};var bgFadeT=0,bgActive='A',bgCurrent='',bgFading=false,bgFadeOut=false;
var bgModuleB=new THREE.Mesh(new THREE.PlaneGeometry(220,H),new THREE.MeshBasicMaterial({color:0x384956,transparent:true,opacity:0}));bgModuleB.position.set(0,0,-2.5);bgModuleB.renderOrder=1;bgModuleB.visible=false;scene.add(bgModuleB);
function bgMesh(which){return which==='A'?bgModule:bgModuleB;}
function bgModuleFor(){if(state==='boss'||state==='finish'||state==='result')return null;return stageT<15?'quayMid':stageT<32?'pipe':stageT<48?'bridge':stageT<66?'pier':stageT<86?'shutter':'quayMid';}
var bgPending='';
function startBgFade(want,mat){const incoming=bgActive==='A'?'B':'A';const inMesh=bgMesh(incoming);inMesh.visible=true;const cloned=mat?mat.clone():null;if(cloned)cloned.opacity=0;inMesh.material=cloned;inMesh.userData.tex=mat?mat.map:null;bgFadeOut=false;bgActive=incoming;bgFadeT=0.8;}
function updateBgModule(){const want=bgModuleFor();
  if(bgFadeT>0)return; // fade in progress: never restart startBgFade
  if(want===bgModuleName)return; // already showing / no change
  if(want&&bgPending===want)return; // texture still loading; fade starts only on load
  if(!want){if(bgFadeT>0)return;if(bgModuleName==='')return;bgModuleName='';bgPending='';bgFadeOut=true;bgFadeT=0.8;return;}
  bgModuleName=want;bgPending=want;
  if(bgModuleMats[want]){bgPending='';startBgFade(want,bgModuleMats[want]);}
  else new THREE.TextureLoader().load('assets/v3/'+want+'.png',t=>{srgbTex(t);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(1,1);const mat=new THREE.MeshBasicMaterial({map:t,transparent:true,opacity:0});bgModuleMats[want]=mat;if(bgModuleName===want&&bgPending===want){bgPending='';startBgFade(want,mat);}},undefined,()=>{bgPending='';});}
function quayPlane(name,x){const m=new THREE.Mesh(new THREE.PlaneGeometry(110,H),new THREE.MeshBasicMaterial({color:0x384956}));m.position.set(x,0,-2);m.renderOrder=1;scene.add(m);new THREE.TextureLoader().load('assets/v3/'+name+'.png',t=>{srgbTex(t);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(1,1);m.material=new THREE.MeshBasicMaterial({map:t,transparent:true});m.userData.tex=t;},undefined,()=>{});return m;}
var shoreL=quayPlane('quayL',-W/2+55), shoreR=quayPlane('quayR',W/2-55);
var bgSpeed=()=>state==='boss'?32:(stageT<32?32:(stageT<66?65:95));
function updateStreaks(){}

// --- Game state ---
var state='title',paused=false,stageT=0,time=0,score=0,chain=0,chainTimer=0,maxChain=0,mult=1,graze=0,kills=0,deaths=0,lives=3,bombs=2,maxBombs=3,shotT=0,shake=0,finishT=0,warningT=0,bossPhase=0,bossPhaseT=0,bossTrans=0,bossActive=false,midActive=false,midT=0,sectionStart=0,debugInv=false,warned=false,bombCd=0,breakthrough=false,spawned=0,hitStopT=0,powerLv=1,laserHitY=640,laserActive=false;
var difficulty='normal';try{if(localStorage.getItem('tb_diff')==='easy')difficulty='easy';}catch(e){}
function hiKey(){return typeof difficulty!=='undefined'&&difficulty==='easy'?'tb_hi_easy':'tb_hi';}
var finishSlowT=0,finishExplodeN=0,finishNextExp=0,finishFlashDone=false,p1GuideT=0,p1GuideC=0;
var optionMeshes=[],optionOffsets=[{dx:-34,dy:-6},{dx:34,dy:-6}];
var laserOuter=null,laserInner=null,laserFlare=null;
var player={x:W/2,y:-40,alive:true,inv:0,respawn:0,focus:false,mesh:null,hitRing:null,hitCore:null};
function makePlayer(){const g=new THREE.Group();g.add(blenderSprite('player',drawPlayer,130));const sh=dropShadow(70);sh.position.set(14,-18,-1.2);g.add(sh);player.shadow=sh;g.position.copy(V(player.x,player.y));scene.add(g);player.mesh=g;
  const ring=makeKeyedSprite('hitRing',(gg,S)=>{gg.translate(S/2,S/2);const dia=(r)=>{gg.beginPath();gg.moveTo(0,-r);gg.lineTo(r,0);gg.lineTo(0,r);gg.lineTo(-r,0);gg.closePath();};gg.strokeStyle='#111';gg.lineWidth=8;dia(22);gg.stroke();gg.strokeStyle='#00ffcc';gg.lineWidth=5;dia(22);gg.stroke();gg.strokeStyle='#111';gg.lineWidth=4;gg.beginPath();gg.moveTo(-14,0);gg.lineTo(14,0);gg.moveTo(0,-14);gg.lineTo(0,14);gg.stroke();gg.strokeStyle='#00ffcc';gg.lineWidth=2;gg.beginPath();gg.moveTo(-14,0);gg.lineTo(14,0);gg.moveTo(0,-14);gg.lineTo(0,14);gg.stroke();},36);ring.position.z=5;ring.renderOrder=30;ring.material=ring.material.clone();ring.material.depthTest=false;scene.add(ring);player.hitRing=ring;
  const core=makeKeyedSprite('hitCore',(gg,S)=>{gg.translate(S/2,S/2);const dia=(r)=>{gg.beginPath();gg.moveTo(0,-r);gg.lineTo(r,0);gg.lineTo(0,r);gg.lineTo(-r,0);gg.closePath();};gg.fillStyle='#111';dia(28);gg.fill();gg.fillStyle='#00ffcc';dia(22);gg.fill();gg.fillStyle='#fff';dia(12);gg.fill();},28);core.position.z=6;core.renderOrder=31;core.material=core.material.clone();core.material.depthTest=false;scene.add(core);player.hitCore=core;
  const optDraw=(gg,S)=>{gg.translate(S/2,S/2);gg.fillStyle='#8a9aa8';gg.beginPath();gg.moveTo(0,56);gg.lineTo(56,-20);gg.lineTo(20,-56);gg.lineTo(-20,-56);gg.lineTo(-56,-20);gg.closePath();gg.fill();gg.fillStyle='#00e5ff';gg.beginPath();gg.arc(0,0,28,0,7);gg.fill();gg.fillStyle='#fff';gg.beginPath();gg.arc(0,0,16,0,7);gg.fill();};
  optionMeshes=[0,1].map(()=>{const m=makeKeyedSprite('optionBit',optDraw,24);m.material=spriteMatAdditive(texKeyCache.get('optionBit'));m.position.z=4;m.renderOrder=4;m.visible=false;scene.add(m);return m;});
  const laserDraw=(gg,S)=>{gg.translate(S/2,S/2);const gr=gg.createLinearGradient(-S/2,0,S/2,0);gr.addColorStop(0,'rgba(0,229,255,0)');gr.addColorStop(0.5,'rgba(0,229,255,0.9)');gr.addColorStop(1,'rgba(0,229,255,0)');gg.fillStyle=gr;gg.fillRect(-S/2,-S/2,S,S);};
  laserOuter=makeKeyedSprite('laserOuter',laserDraw,16);laserOuter.material=spriteMatAdditive(texKeyCache.get('laserOuter'));laserOuter.position.z=2;laserOuter.renderOrder=2;laserOuter.visible=false;scene.add(laserOuter);
  laserInner=makeKeyedSprite('laserInner',(gg,S)=>{gg.translate(S/2,S/2);const gr=gg.createLinearGradient(-S/2,0,S/2,0);gr.addColorStop(0,'rgba(255,255,255,0)');gr.addColorStop(0.5,'#ffffff');gr.addColorStop(1,'rgba(255,255,255,0)');gg.fillStyle=gr;gg.fillRect(-S/2,-S/2,S,S);},6);laserInner.material=spriteMatAdditive(texKeyCache.get('laserInner'));laserInner.position.z=3;laserInner.renderOrder=3;laserInner.visible=false;scene.add(laserInner);
  laserFlare=makeKeyedSprite('laserFlare',(gg,S)=>{gg.translate(S/2,S/2);gg.globalAlpha=0.9;gg.strokeStyle='#00e5ff';gg.lineWidth=5;for(let i=0;i<8;i++){const a=i*Math.PI/4;gg.beginPath();gg.moveTo(Math.cos(a)*14,Math.sin(a)*14);gg.lineTo(Math.cos(a)*S*0.48,Math.sin(a)*S*0.48);gg.stroke();}gg.fillStyle='#00e5ff';gg.beginPath();gg.arc(0,0,S*0.22,0,7);gg.fill();gg.fillStyle='#fff';gg.beginPath();gg.arc(0,0,S*0.11,0,7);gg.fill();},52);laserFlare.material=spriteMatAdditive(texKeyCache.get('laserFlare'));laserFlare.position.z=4;laserFlare.renderOrder=4;laserFlare.visible=false;scene.add(laserFlare);}
makePlayer();
// --- 2D overlay (#fxCanvas): floating scores, Phase 2 warning guide, finish flash ---
function drawFx(){
  if(!fxCtx)return;
  fxCtx.clearRect(0,0,W,H);
  if(state==='boss'&&p1GuideT>0){
    const fade=Math.min(1,p1GuideT/0.12);
    const a=fade*(0.82+0.18*Math.sin(time*30));
    const c=p1GuideC,half=36;
    fxCtx.save();
    fxCtx.fillStyle='rgba(255,45,45,'+(0.24*a).toFixed(3)+')';
    if(c-half>0)fxCtx.fillRect(0,0,c-half,H);
    if(c+half<W)fxCtx.fillRect(c+half,0,W-(c+half),H);
    fxCtx.fillStyle='rgba(0,229,255,'+(0.07*a).toFixed(3)+')';
    fxCtx.fillRect(clamp(c-half,0,W),0,Math.min(W,half*2),H);
    fxCtx.strokeStyle='rgba(0,229,255,'+(0.8*a).toFixed(3)+')';
    fxCtx.lineWidth=2;
    for(const gx of [c-half,c,c+half]){fxCtx.beginPath();fxCtx.moveTo(gx,0);fxCtx.lineTo(gx,H);fxCtx.stroke();}
    fxCtx.restore();
  }
  if(state==='finish'&&finishT>=2.0&&finishT<2.4){
    const a=Math.max(0,0.65*(1-(finishT-2.0)/0.4));
    fxCtx.fillStyle='rgba(255,255,255,'+a.toFixed(3)+')';
    fxCtx.fillRect(0,0,W,H);
  }
  if(fxPopups&&fxPopups.length){
    fxCtx.save();
    fxCtx.textAlign='center';fxCtx.textBaseline='middle';
    fxCtx.font='bold 11px "Courier New",Consolas,monospace';
    fxCtx.lineWidth=3;
    for(const p of fxPopups){
      if(!p.active)continue;
      const k=clamp(p.life/p.max,0,1);
      const yy=H-clamp(p.y+p.age*48,18,H-8);
      const xx=clamp(p.x,34,W-34);
      fxCtx.globalAlpha=Math.min(0.55,k*1.4*0.55);
      fxCtx.strokeStyle='rgba(6,14,20,0.9)';
      fxCtx.strokeText(p.text,xx,yy);
      fxCtx.fillStyle=p.color||'#ffe066';
      fxCtx.fillText(p.text,xx,yy);
    }
    fxCtx.restore();
  }
}
