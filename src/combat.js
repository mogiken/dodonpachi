var bullets=[],ebullets=[],enemies=[],particles=[],pickups=[],stars=[];
var fxPopups=[];for(let i=0;i<30;i++)fxPopups.push({active:false,x:0,y:0,text:'',life:0,max:1,age:0,color:'#ffffff'});var fxPopupCursor=0;
function clearEntities(){for(const a of [bullets,ebullets,particles,pickups,stars])for(const e of a){if(e.mesh)releaseSprite(e.mesh);}for(const e of enemies){if(e.shadow&&typeof removeWorldShadow==='function')removeWorldShadow(e.shadow);if(e.mesh)scene.remove(e.mesh);}bullets.length=ebullets.length=enemies.length=particles.length=pickups.length=stars.length=0;}
function wingDebris(x,y){for(const s of [-1,1]){const m=acquireSprite(spriteMat(keyedTex('debris:'+s,(g,S)=>{g.translate(S/2,S/2);g.fillStyle='#a34e35';g.beginPath();g.moveTo(0,14);g.lineTo(s*22,-10);g.lineTo(s*6,-14);g.lineTo(0,0);g.closePath();g.fill();})),28,28,3,4);m.position.set(x+s*10-W/2,y-H/2,3);particles.push({mesh:m,x:x+s*10,y,dx:s*110,dy:40,life:0.6,max:0.6,baseScale:28});}}
function burst(x,y,color,n=10,spd=140,life=0.4){ // 4-layer: white flash 0.08s -> fireball 0.25s Additive -> sparks -> smoke ring 0.45s
  const big=n>=30;const animName=big?(Math.random()<0.5?'explosion_a':'explosion_b'):'explosion_small';const frames=(typeof fxAnims!=='undefined'&&fxAnims[animName])?fxAnims[animName]:null;
  if(frames){const size=big?96:48,d=big?0.5:0.4;const m=acquireSprite(frames[0],size,size,4,4);m.position.set(x-W/2,y-H/2,4);particles.push({mesh:m,x,y,dx:0,dy:0,life:d,max:d,baseScale:size,anim:frames});if(particles.length>=FX_BUDGET)return;const sparks=Math.max(6,Math.min(12,n));for(let i=0;i<sparks;i++){const a=Math.random()*Math.PI*2,v=spd*(0.3+Math.random()*0.7);const sm=acquireSprite(spriteMat(keyedTex('burstSpark',(g,S)=>{g.translate(S/2,S/2);g.fillStyle=color;g.beginPath();g.ellipse(0,0,14,3,0,0,7);g.fill();})),28,6,3,4);sm.rotation.z=a;sm.position.set(x-W/2,y-H/2,3);particles.push({mesh:sm,x,y,dx:Math.cos(a)*v,dy:Math.sin(a)*v,life:life*(0.5+Math.random()*0.5),max:life,baseScale:28});}return;}
  const flash=acquireSprite(spriteMatAdditive(keyedTex('burstFlash',(g,S)=>{g.translate(S/2,S/2);g.fillStyle='#ffffff';g.beginPath();g.arc(0,0,S*0.42,0,7);g.fill();})),34,34,4,4);flash.position.set(x-W/2,y-H/2,4);particles.push({mesh:flash,x,y,dx:0,dy:0,life:0.08,max:0.08,grow:1.6,baseScale:34});
  const fb=acquireSprite(spriteMatAdditive(keyedTex('burstFire',(g,S)=>{g.translate(S/2,S/2);const gr=g.createRadialGradient(0,0,2,0,0,S*0.48);gr.addColorStop(0,'#ffffff');gr.addColorStop(0.4,'#ffd966');gr.addColorStop(0.75,'#ff8a1e');gr.addColorStop(1,'rgba(255,90,0,0)');g.fillStyle=gr;g.beginPath();g.arc(0,0,S*0.48,0,7);g.fill();})),44,44,4,4);fb.position.set(x-W/2,y-H/2,4);particles.push({mesh:fb,x,y,dx:0,dy:12,life:0.25,max:0.25,grow:2.2,baseScale:44});
  if(particles.length>=FX_BUDGET)return;
  const sparks=Math.max(6,Math.min(12,n));for(let i=0;i<sparks;i++){const a=Math.random()*Math.PI*2,v=spd*(0.3+Math.random()*0.7);const m=acquireSprite(spriteMat(keyedTex('burstSpark',(g,S)=>{g.translate(S/2,S/2);g.fillStyle=color;g.beginPath();g.ellipse(0,0,14,3,0,0,7);g.fill();})),28,6,3,4);m.rotation.z=a;m.position.set(x-W/2,y-H/2,3);particles.push({mesh:m,x,y,dx:Math.cos(a)*v,dy:Math.sin(a)*v,life:life*(0.5+Math.random()*0.5),max:life,baseScale:28});}
  const ring=acquireSprite(spriteMat(keyedTex('burstSmoke',(g,S)=>{g.translate(S/2,S/2);g.strokeStyle='rgba(30,28,34,0.55)';g.lineWidth=5;g.beginPath();g.arc(0,0,S*0.4,0,7);g.stroke();})),40,40,3,4);ring.position.set(x-W/2,y-H/2,3);particles.push({mesh:ring,x,y,dx:0,dy:18,life:0.45,max:0.45,grow:3,baseScale:40});}
function burnerFlame(x,y){const frames=(typeof fxAnims!=='undefined'&&fxAnims['fx_burner'])?fxAnims['fx_burner']:null;if(frames){const m=acquireSprite(frames[0],24,24,3,4);m.position.set(x-W/2,y-H/2,3);particles.push({mesh:m,x,y,dx:(Math.random()-0.5)*20,dy:-60-Math.random()*30,life:0.15,max:0.15,baseScale:24,anim:frames});return;}const m=acquireSprite(spriteMatAdditive(keyedTex('burner',(g,S)=>{g.translate(S/2,S/2);const gr=g.createLinearGradient(0,-S/2,0,S/2);gr.addColorStop(0,'rgba(255,220,120,0.95)');gr.addColorStop(0.5,'rgba(255,140,30,0.8)');gr.addColorStop(1,'rgba(255,80,0,0)');g.fillStyle=gr;g.beginPath();g.ellipse(0,0,6,20,0,0,7);g.fill();})),18,34,3,4);m.position.set(x-W/2,y-H/2,3);particles.push({mesh:m,x,y,dx:(Math.random()-0.5)*20,dy:-60-Math.random()*30,life:0.18,max:0.18,baseScale:18});}
function focusFlame(x,y){const frames=(typeof fxAnims!=='undefined'&&fxAnims['fx_focus'])?fxAnims['fx_focus']:null;if(frames){const m=acquireSprite(frames[0],24,24,3,4);m.position.set(x-W/2,y-H/2,3);particles.push({mesh:m,x,y,dx:(Math.random()-0.5)*10,dy:-70-Math.random()*30,life:0.15,max:0.15,baseScale:24,anim:frames});return;}const m=acquireSprite(spriteMatAdditive(keyedTex('focusFlame',(g,S)=>{g.translate(S/2,S/2);const gr=g.createLinearGradient(0,-S/2,0,S/2);gr.addColorStop(0,'rgba(255,255,255,0.95)');gr.addColorStop(0.5,'rgba(120,220,255,0.85)');gr.addColorStop(1,'rgba(0,180,255,0)');g.fillStyle=gr;g.beginPath();g.ellipse(0,0,4,22,0,0,7);g.fill();})),12,40,3,4);m.position.set(x-W/2,y-H/2,3);particles.push({mesh:m,x,y,dx:(Math.random()-0.5)*10,dy:-70-Math.random()*30,life:0.16,max:0.16,baseScale:12});}
function damageSmoke(x,y){const frames=(typeof fxAnims!=='undefined'&&fxAnims['fx_smoke'])?fxAnims['fx_smoke']:null;if(frames){const m=acquireSprite(frames[0],32,32,3,4);m.position.set(x-W/2,y-H/2,3);particles.push({mesh:m,x,y,dx:(Math.random()-0.5)*30,dy:30+Math.random()*20,life:0.5,max:0.5,baseScale:32,anim:frames});return;}const m=acquireSprite(spriteMat(keyedTex('damageSmoke',(g,S)=>{g.translate(S/2,S/2);const gr=g.createRadialGradient(0,0,2,0,0,S*0.48);gr.addColorStop(0,'rgba(20,18,22,0.8)');gr.addColorStop(1,'rgba(20,18,22,0)');g.fillStyle=gr;g.beginPath();g.arc(0,0,S*0.48,0,7);g.fill();})),30,30,3,4);m.position.set(x-W/2,y-H/2,3);particles.push({mesh:m,x,y,dx:(Math.random()-0.5)*30,dy:30+Math.random()*20,life:0.6,max:0.6,grow:1.8,baseScale:30});}
function damageSparks(x,y){for(let i=0;i<6;i++){const a=Math.random()*Math.PI*2,v=90+Math.random()*90;const m=acquireSprite(spriteMatAdditive(keyedTex('dmgSpark',(g,S)=>{g.translate(S/2,S/2);g.fillStyle='#ff9a1e';g.beginPath();g.ellipse(0,0,10,3,0,0,7);g.fill();})),18,6,3,4);m.rotation.z=a;m.position.set(x-W/2,y-H/2,3);particles.push({mesh:m,x,y,dx:Math.cos(a)*v,dy:Math.sin(a)*v,life:0.3,max:0.3,baseScale:18});}}
function damageTick(e,dt){if(!e||e.dead||(e.kind!=='midboss'&&e.kind!=='boss'&&e.kind!=='gunship')||(e.hp>=e.maxHp*0.5&&!e.partBroken))return;e.dmgT=(e.dmgT||0)-dt;if(e.dmgT>0)return;e.dmgT=0.12;damageSmoke(e.x,e.y);damageSparks(e.x,e.y);}
function hitFlash(x,y,color='#ffffff',r=15){if(particles.length>=FX_BUDGET)return;const frames=(color!=='#33ccff'&&typeof fxAnims!=='undefined'&&fxAnims['fx_hit'])?fxAnims['fx_hit']:null;if(frames){const m=acquireSprite(frames[0],24,24,4,4);m.position.set(x-W/2,y-H/2,4);particles.push({mesh:m,x,y,dx:0,dy:0,life:0.13,max:0.13,baseScale:24,anim:frames});return;}const sz=Math.min(90,Math.max(20,r*1.2));const m=acquireSprite(spriteMatAdditive(keyedTex('hitFlash:'+color,(g,S)=>{g.translate(S/2,S/2);g.globalAlpha=0.55;g.strokeStyle=color;g.lineWidth=3;g.beginPath();g.arc(0,0,S*0.42,0,7);g.stroke();g.globalAlpha=0.25;g.fillStyle=color;g.beginPath();g.arc(0,0,S*0.3,0,7);g.fill();})),sz,sz,4,4);m.position.set(x-W/2,y-H/2,4);particles.push({mesh:m,x,y,dx:0,dy:0,life:0.08,max:0.08,grow:1.5,baseScale:sz});}
function shockwave(x,y,color='#ffdf00'){const frames=(typeof fxAnims!=='undefined'&&fxAnims['fx_shockwave'])?fxAnims['fx_shockwave']:null;if(frames){const m=acquireSprite(frames[0],96,96,4,4);m.position.set(x-W/2,y-H/2,4);particles.push({mesh:m,x,y,dx:0,dy:0,life:0.45,max:0.45,baseScale:96,anim:frames});return;}const m=acquireSprite(spriteMatAdditive(keyedTex('shockwave:'+color,(g,S)=>{g.translate(S/2,S/2);g.strokeStyle=color;g.lineWidth=4;g.beginPath();g.arc(0,0,14,0,7);g.stroke();})),40,40,4,4);m.position.set(x-W/2,y-H/2,4);particles.push({mesh:m,x,y,dx:0,dy:0,life:0.45,max:0.45,grow:4,baseScale:40});}
function spawnBullet(x,y,dx,dy,dmg,laser=false){const pngMat=(typeof shotMats!=='undefined'&&laser&&shotMats['player_shot_option'])?shotMats['player_shot_option']:(typeof shotMats!=='undefined'&&shotMats['player_shot'])?shotMats['player_shot']:null;const m=acquireSprite(pngMat||spriteMatAdditive(keyedTex(laser?'laser':'bullet',(g,S)=>{g.translate(S/2,S/2);g.fillStyle='#00e5ff';g.beginPath();g.ellipse(0,0,laser?3:5,42,0,0,7);g.fill();g.fillStyle='#fff';g.beginPath();g.ellipse(0,0,laser?1.5:2.5,36,0,0,7);g.fill();})),pngMat?(laser?20:24):48,pngMat?(laser?20:24):48,2,2);m.position.set(x-W/2,y-H/2,2);bullets.push({mesh:m,x,y,dx,dy,dmg,laser});const f=acquireSprite(spriteMatAdditive(keyedTex('muzzle',(g,S)=>{g.translate(S/2,S/2);g.fillStyle='rgba(0,229,255,0.9)';g.beginPath();g.arc(0,0,6,0,7);g.fill();})),16,16,3,4);f.position.set(x-W/2,y-H/2,3);particles.push({mesh:f,x,y,dx:0,dy:0,life:0.08,max:0.08,baseScale:16});}
var EBULLET_DRAW={orb:drawOrb,orb_blue:drawOrbBlue,needle:drawNeedle,ring:drawRing,big:drawBig};
var EBULLET_SIZE={orb:18,orb_blue:18,needle:26,ring:18,big:30};
var EBULLET_HITR={orb:4,orb_blue:4,needle:3,ring:4.5,big:6};
var needleMatCache=new Map();
var ebulletMats={};
var shotMats={};if(typeof THREE!=='undefined'&&THREE.TextureLoader){['player_shot','player_shot_option','option_bit','laser_flare'].forEach(n=>new THREE.TextureLoader().load('assets/v3/'+n+'.png',t=>{shotMats[n]=spriteMat(srgbTex(t));},undefined,()=>{}));}
var itemMats={};if(typeof THREE!=='undefined'&&THREE.TextureLoader){['item_gold','item_power','item_bee','item_star'].forEach(n=>new THREE.TextureLoader().load('assets/v3/'+n+'.png',t=>{if(n==='item_gold'||n==='item_star'){t.repeat.set(1/4,1);t.offset.set(0,0);}itemMats[n]=spriteMat(srgbTex(t));},undefined,()=>{}));}
var fxAnims={};if(typeof THREE!=='undefined'&&THREE.TextureLoader){const fxFrameCounts={explosion_small:12,explosion_a:12,explosion_b:12,fx_hit:4,fx_shockwave:6,fx_smoke:6,fx_burner:3,fx_focus:3};Object.keys(fxFrameCounts).forEach(n=>new THREE.TextureLoader().load('assets/v3/'+n+'.png',t=>{srgbTex(t);const frames=fxFrameCounts[n];fxAnims[n]=Array.from({length:frames},(_,i)=>{const c=t.clone();c.colorSpace=t.colorSpace;c.magFilter=t.magFilter;c.minFilter=t.minFilter;c.generateMipmaps=t.generateMipmaps;c.repeat.set(1/frames,1);c.offset.set(i/frames,0);c.needsUpdate=true;return new THREE.SpriteMaterial({map:c,transparent:true,depthWrite:false});});},undefined,()=>{}));}
if(typeof THREE!=='undefined'&&THREE.TextureLoader){['orb','orb_blue','needle','ring','big'].forEach(n=>new THREE.TextureLoader().load('assets/v3/'+n+'.png',t=>{ebulletMats[n]=spriteMat(srgbTex(t));if(n==='needle')needleMatCache.clear();},undefined,()=>{}));}
// Ceilings keep the worst overlap readable and the frame cheap.
var EBULLET_CAP=420,FX_BUDGET=220;
var easyShotN=0;
function spawnEBullet(x,y,dx,dy,type='orb',owner=null,turn=0){const easy=typeof difficulty!=='undefined'&&difficulty==='easy';if(easy){easyShotN++;if(easyShotN%10===3||easyShotN%10===6||easyShotN%10===9)return;dx*=0.7;dy*=0.7;turn*=0.7;}if(ebullets.length>=EBULLET_CAP)return;type=EBULLET_DRAW[type]?type:'orb';const size=EBULLET_SIZE[type];let mat=ebulletMats[type]||spriteMat(tex(EBULLET_DRAW[type]));if(type==='needle'){const ang=Math.atan2(dy,dx)-Math.PI/2,key=Math.round(ang*20);if(!needleMatCache.has(key)){if(typeof mat.clone==='function'){const c=mat.clone();c.rotation=key/20;needleMatCache.set(key,c);}else needleMatCache.set(key,mat);}mat=needleMatCache.get(key);}const m=acquireSprite(mat,size,size,1,11);m.position.set(x-W/2,y-H/2,1);ebullets.push({mesh:m,x,y,dx,dy,type,size,hitR:easy?EBULLET_HITR[type]*0.5:EBULLET_HITR[type],grazed:false,owner,turn,age:0});}
var beeTriggers=[];
function spawnBeePickup(x,y){const pngMat=(typeof itemMats!=='undefined'&&itemMats['item_bee'])?itemMats['item_bee']:null;const m=acquireSprite(pngMat||spriteMat(tex(drawBee)),pngMat?32:64,pngMat?32:64,2,5);m.position.set(x-W/2,y-H/2,2);pickups.push({mesh:m,x,y,kind:'bee'});}
function fire(){if(!player.alive||player.focus)return;const y=player.y+14;
  const spd=920;const degs=powerLv>=4?[0,-5,5,-11,11,-18,18]:powerLv===3||powerLv===2?[0,-7,7,-15,15]:[0,-10,10];
  const dmg=powerLv>=4?8:powerLv===3?8:powerLv===2?9:10;
  for(const d of degs){const a=d*Math.PI/180;spawnBullet(player.x,y,-Math.sin(a)*spd,Math.cos(a)*spd,dmg);}
  if(powerLv>=3){for(let i=0;i<2;i++){const bx=player.x+optionOffsets[i].dx,by=player.y+optionOffsets[i].dy+10;spawnBullet(bx,by,0,spd,8);if(powerLv>=4)spawnBullet(bx,by,0,spd,8);}}
  se('shot');}
function spawnPowerPickup(x,y){const pngMat=(typeof itemMats!=='undefined'&&itemMats['item_power'])?itemMats['item_power']:null;const m=acquireSprite(pngMat||spriteMat(keyedTex('power',(g,S)=>{g.translate(S/2,S/2);g.fillStyle='#ffcc00';g.beginPath();g.arc(0,0,60,0,7);g.fill();g.fillStyle='#c00';g.beginPath();g.arc(0,0,44,0,7);g.fill();g.fillStyle='#fff';g.font='bold 56px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('P',0,2);})),pngMat?28:36,pngMat?28:36,2,5);m.position.set(x-W/2,y-H/2,2);pickups.push({mesh:m,x,y,kind:'power'});}
function collectPickup(p){if(p.kind==='bee'){addScore(10000);chain+=15;chainTimer=Math.max(chainTimer,1.6);popScore(p.x,p.y,'+'+Math.round(10000*mult),'#ffd700');banner('BEE BONUS!');se('bee');}else if(p.kind==='power'){if(powerLv<4){powerLv++;popScore(p.x,p.y,'POWER UP','#ffcc00');}else{addScore(2000);popScore(p.x,p.y,'+'+Math.round(2000*mult),'#ffcc00');}banner('POWER UP');se('pickup');}else{addScore(20);se('pickup');}}
// --- Phase C: star items, magnet, floating score popups, finish-explosion helpers ---
function popScore(x,y,text,color='#ffe066'){
  let p=null;for(const q of fxPopups)if(!q.active){p=q;break;}
  if(!p){p=fxPopups[fxPopupCursor%fxPopups.length];fxPopupCursor++;}
  p.active=true;p.x=x;p.y=y;p.text=String(text);p.life=0.8;p.max=0.8;p.age=0;p.color=color;return p;
}
function spawnStars(x,y,count,big=false){
  const pngMat=(typeof itemMats!=='undefined'&&itemMats['item_star'])?itemMats['item_star']:null;
  const sc=pngMat?(big?22:12):(big?30:16);
  for(let i=0;i<count;i++){
    const sx=x+(Math.random()*2-1)*42,sy=y+(Math.random()*2-1)*42;
    const m=acquireSprite(pngMat||spriteMatAdditive(keyedTex('star',drawStar)),sc,sc,2.5,5);
    if(pngMat){m.material=pngMat.clone();m.material.opacity=0.75;}
    m.position.set(sx-W/2,sy-H/2,2.5);
    m.rotation.z=Math.random()*Math.PI*2;
    stars.push({mesh:m,x:sx,y:sy,dx:(Math.random()*2-1)*90,dy:60+Math.random()*80,big:!!big,spin:(Math.random()-0.5)*8});
  }
}
function updateStars(dt){
  for(let i=stars.length-1;i>=0;i--){const s=stars[i];const dxp=player.x-s.x,dyp=player.y-s.y;const d=Math.hypot(dxp,dyp)||1;
    const attract=player.alive&&(d<180||player.y>460||state==='finish'||player.inv>0);
    if(attract){
      if(d<=24){addScore(s.big?200:50);if(s.big)popScore(s.x,s.y,'+'+Math.round((s.big?200:50)*mult),'#ffd700');releaseSprite(s.mesh);stars.splice(i,1);continue;}
      const step=520*dt;if(step>=d){s.x=player.x;s.y=player.y;}else{s.x+=dxp/d*step;s.y+=dyp/d*step;}
    }else{
      s.dy-=260*dt;if(s.dy<-110)s.dy=-110;s.x+=s.dx*dt;s.y+=s.dy*dt;
    }
    if(s.mesh){s.mesh.position.set(s.x-W/2,s.y-H/2,s.mesh.position.z);s.mesh.rotation.z=(s.mesh.rotation.z||0)+dt*((s.spin||0)+3);}
    if(s.y<-30||s.x<-30||s.x>W+30){releaseSprite(s.mesh);stars.splice(i,1);}
  }
}
function updateFx(dt){
  for(const p of fxPopups){if(p.active){p.life-=dt;p.age+=dt;if(p.life<=0)p.active=false;}}
  if(p1GuideT>0){p1GuideT-=dt;if(p1GuideT<0)p1GuideT=0;}
}
function chainExplosion(x,y,big=false){
  const size=big?120:76;
  const bigFrames=big&&typeof fxAnims!=='undefined'&&(fxAnims['explosion_a']||fxAnims['explosion_b'])?(Math.random()<0.5&&fxAnims['explosion_a']?fxAnims['explosion_a']:fxAnims['explosion_b']):null;
  if(bigFrames){const fire=acquireSprite(bigFrames[0],192,192,4,4);fire.position.set(x-W/2,y-H/2,4);particles.push({mesh:fire,x,y,dx:(Math.random()-0.5)*24,dy:16+Math.random()*20,life:0.5,max:0.5,baseScale:192,anim:bigFrames});}
  else{const fire=acquireSprite(spriteMatAdditive(keyedTex('fireball',(g,S)=>{g.translate(S/2,S/2);const gr=g.createRadialGradient(0,0,2,0,0,S*0.48);gr.addColorStop(0,'#ffffff');gr.addColorStop(0.35,'#ffd966');gr.addColorStop(0.7,'#ff8a1e');gr.addColorStop(1,'rgba(255,90,0,0)');g.fillStyle=gr;g.beginPath();g.arc(0,0,S*0.48,0,7);g.fill();})),size,size,4,4);
  fire.position.set(x-W/2,y-H/2,4);
  particles.push({mesh:fire,x,y,dx:(Math.random()-0.5)*24,dy:16+Math.random()*20,life:big?0.5:0.38,max:big?0.5:0.38,grow:2.1,baseScale:size});}
  const smoke=acquireSprite(spriteMat(keyedTex('smoke',(g,S)=>{g.translate(S/2,S/2);const gr=g.createRadialGradient(0,0,2,0,0,S*0.48);gr.addColorStop(0,'rgba(24,22,26,0.72)');gr.addColorStop(0.6,'rgba(30,28,34,0.45)');gr.addColorStop(1,'rgba(30,28,34,0)');g.fillStyle=gr;g.beginPath();g.arc(0,0,S*0.48,0,7);g.fill();})),size*0.95,size*0.95,3,4);
  smoke.position.set(x-W/2+(Math.random()-0.5)*24,y-H/2+12,4);
  particles.push({mesh:smoke,x:x+(Math.random()-0.5)*24,y:y+12,dx:(Math.random()-0.5)*20,dy:26+Math.random()*26,life:0.72,max:0.72,grow:2.5,baseScale:size*0.95});
  shockwave(x,y,'#ffb347');
  burst(x,y,'#ffe066',big?10:6,big?190:130,0.4);
}
function bigShockwave(x,y){
  const frames=(typeof fxAnims!=='undefined'&&fxAnims['fx_shockwave'])?fxAnims['fx_shockwave']:null;
  if(frames){const m=acquireSprite(frames[0],288,288,4,4);m.position.set(x-W/2,y-H/2,4);particles.push({mesh:m,x,y,dx:0,dy:0,life:0.7,max:0.7,baseScale:288,anim:frames});shockwave(x,y,'#ffffff');return;}
  const m=acquireSprite(spriteMatAdditive(keyedTex('bigShockwave',(g,S)=>{g.translate(S/2,S/2);g.strokeStyle='#ffffff';g.lineWidth=5;g.globalAlpha=0.9;g.beginPath();g.arc(0,0,S*0.42,0,7);g.stroke();g.strokeStyle='#ffb347';g.lineWidth=2;g.beginPath();g.arc(0,0,S*0.36,0,7);g.stroke();})),90,90,4,4);
  m.position.set(x-W/2,y-H/2,4);
  particles.push({mesh:m,x,y,dx:0,dy:0,life:0.7,max:0.7,grow:6,baseScale:90});
  shockwave(x,y,'#ffffff');
}
function sideSparks(x,y){for(const s of [-1,1])for(let i=0;i<2;i++){const col=i?'#ffffff':'#33ccff';const m=acquireSprite(spriteMatAdditive(keyedTex('spark:'+col,(g,S)=>{g.translate(S/2,S/2);g.fillStyle=col;g.beginPath();g.arc(0,0,6,0,7);g.fill();})),12,12,3,4);m.position.set(x-W/2,y-H/2,3);particles.push({mesh:m,x,y,dx:s*(90+Math.random()*80),dy:(Math.random()-0.5)*70,life:0.25,max:0.25,baseScale:12});}}
function laserTick(){if(!player.focus||!player.alive){laserActive=false;laserHitY=H;for(const t of beeTriggers)t.hitT=0;return null;}for(const t of beeTriggers){if(t.done)continue;if(Math.abs(player.x-t.x)<=30){t.hitT=(t.hitT||0)+0.05;if(t.hitT>=0.25){t.done=true;spawnBeePickup(t.x,player.y+40);}}else t.hitT=0;}const cands=enemies.filter(e=>!e.dead&&e.y>player.y&&Math.abs(e.x-player.x)<=e.r+9).sort((a,b)=>a.y-b.y);const e=cands[0];laserActive=!!e;if(!e){laserHitY=H;return null;}laserHitY=e.y-e.r*0.5;e.hp-=22+powerLv*3;se('laserHit');if(Math.random()<0.5)sideSparks(player.x,laserHitY);if(e.hp<=0)killEnemy(e);return e;}
function hideLaser(){if(laserOuter)laserOuter.visible=false;if(laserInner)laserInner.visible=false;if(laserFlare)laserFlare.visible=false;laserActive=false;laserHitY=H;}
function hideLaserAndOptions(){hideLaser();for(const m of optionMeshes)if(m)m.visible=false;}
function updateLaserVisual(){const show=player.focus&&player.alive&&!paused&&(state==='stage'||state==='boss');if(!show){hideLaser();return;}const y0=player.y+18,len=Math.max(0,laserHitY-y0);const pulse=Math.sin(time*20)*2;const ow=16+powerLv*2+pulse;if(laserOuter){laserOuter.visible=true;laserOuter.scale.set(ow,len,1);laserOuter.position.set(player.x-W/2,(y0+laserHitY)/2-H/2,2);}if(laserInner){laserInner.visible=true;laserInner.scale.set(6,len,1);laserInner.position.set(player.x-W/2,(y0+laserHitY)/2-H/2,3);}if(laserFlare){laserFlare.visible=laserActive;if(typeof shotMats!=='undefined'&&shotMats['laser_flare']){laserFlare.material=shotMats['laser_flare'];laserFlare.scale.set(48,48,1);}else{if(laserFlare.material)laserFlare.material.rotation=time*3;const fs=52*(1+0.15*Math.sin(time*20));laserFlare.scale.set(fs,fs,1);}laserFlare.position.set(player.x-W/2,laserHitY-H/2,4);}}
function updateOptions(){const tgt=player.focus?[{dx:-14,dy:14},{dx:14,dy:14}]:[{dx:-34,dy:-6},{dx:34,dy:-6}];for(let i=0;i<2;i++){optionOffsets[i].dx+=(tgt[i].dx-optionOffsets[i].dx)*0.25;optionOffsets[i].dy+=(tgt[i].dy-optionOffsets[i].dy)*0.25;const m=optionMeshes[i];if(m){if(typeof shotMats!=='undefined'&&shotMats['option_bit']&&m.material!==shotMats['option_bit']){m.material=shotMats['option_bit'];m.scale.set(26,26,1);}m.visible=player.alive&&(state==='stage'||state==='boss')&&!paused;m.position.set(player.x+optionOffsets[i].dx-W/2,player.y+optionOffsets[i].dy-H/2,4);}}}
