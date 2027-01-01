function spawnEnemy(kind,x,y,hp,scoreVal,opts={}){spawned++;let mesh,r=16;const scale=opts.scale||1;
  if(kind==='small'){if(opts.owner==='supply'){mesh=blenderSprite('supply',drawSmall,110);}else{mesh=blenderSprite('small',drawSmall,110);}r=20;}
  else if(kind==='interceptor'){mesh=blenderSprite('interceptor',drawInterceptor,140);r=30;}
  else if(kind==='turret'){mesh=blenderSprite('turret',drawTurret,124);r=36;}
  else if(kind==='gunship'){mesh=blenderSprite('midboss',drawMid,340);if(mesh&&mesh.scale&&mesh.scale.set)mesh.scale.set(GUNSHIP_SIZE,GUNSHIP_SIZE,1);r=52;}
  else if(kind==='midboss'){if(opts.part==='core'){mesh=blenderSprite('midboss',drawMid,340);r=64;}else{r=44;mesh=null;}}
  else if(kind==='boss'){if(opts.part==='core'){mesh=blenderSprite('boss',drawBoss,460);r=68;}else{r=44;mesh=null;}}
  if(mesh){mesh.position.copy(V(x,y));scene.add(mesh);}
  const e={mesh,kind,x,y,hp,maxHp:hp,r,score:scoreVal,fireT:opts.fireT??1.2,phase:Math.random()*6,dead:false,path:opts.path||null,pathT:0,shootAt:opts.shootAt??null,owner:opts.owner||null,part:opts.part||null,fireInterval:opts.fireInterval||1.5,lastFire:0,entered:false,attackT:0,flashT:0,powerDrop:!!opts.powerDrop,dmgT:0,shadow:null,gun:opts.gun||'aim',shots:opts.shots||1,stopY:opts.stopY??(kind==='turret'?520:490)};
  if(mesh&&kind!=='turret'&&typeof makeWorldShadow==='function'){const disp={small:110,interceptor:140,gunship:GUNSHIP_SIZE,midboss:340,boss:460}[kind]||110;e.shadow=makeWorldShadow(Math.round(disp*0.55));updateWorldShadow(e.shadow,x,y);}
  enemies.push(e);return e;}
function bezier(p0,p1,p2,t){const u=1-t;return{x:u*u*p0.x+2*u*t*p1.x+t*t*p2.x,y:u*u*p0.y+2*u*t*p1.y+t*t*p2.y};}
// Sealing: no fire from off-screen, below player, or within 80px; global noFire at 94s.
function canFire(e){return !noFire&&e.y<H-40&&e.y>player.y&&Math.hypot(e.x-player.x,e.y-player.y)>=80&&e.x>=0&&e.x<=W;}
// Big ships run their own cadence; the shooter cap only staggers the rank and file.
var GUNSHIP_SIZE=220;
function isHeavy(e){return e.kind==='boss'||e.kind==='midboss'||e.kind==='gunship';}
// Simultaneous-shooter cap: max 3 light shooters in last 0.4s.
function tryFire(e){if(isHeavy(e))return true;let n=0;for(const o of enemies)if(o!==e&&!isHeavy(o)&&time-(o.capT||0)<0.4)n++;return n<3;}
function aimed(e,spd,type='orb'){if(!canFire(e))return;if(!isHeavy(e))e.capT=time;const dx=player.x-e.x,dy=player.y-e.y,d=Math.hypot(dx,dy)||1;spawnEBullet(e.x,e.y-10,dx/d*spd,dy/d*spd,type,e);}
function fan(e,spd,count,spreadDeg,baseAngle=null,type='orb'){if(!canFire(e))return;if(!isHeavy(e))e.capT=time;const base=baseAngle??Math.atan2(player.y-e.y,player.x-e.x);for(let i=0;i<count;i++){const a=base+(i-(count-1)/2)*spreadDeg*Math.PI/180;spawnEBullet(e.x,e.y-10,Math.cos(a)*spd,Math.sin(a)*spd,type,e);}}
function ring(e,spd,count,offset=0,turn=0,type='orb'){if(!canFire(e))return;if(!isHeavy(e))e.capT=time;for(let i=0;i<count;i++){const a=offset+i/count*Math.PI*2;spawnEBullet(e.x,e.y-10,Math.cos(a)*spd,Math.sin(a)*spd,type,e,turn);}}
// Fan from a gun mounted at (ox,oy) off the hull; the hull stays the owner so killing it cancels the shots.
function mountFan(e,ox,oy,spd,count,spreadDeg,type='orb'){if(!canFire(e))return;const x=e.x+ox,y=e.y+oy,base=Math.atan2(player.y-y,player.x-x);for(let i=0;i<count;i++){const a=base+(i-(count-1)/2)*spreadDeg*Math.PI/180;spawnEBullet(x,y,Math.cos(a)*spd,Math.sin(a)*spd,type,e);}}
// Run `fn(n)` each time `clock` passes another multiple of `period` (shifted by `phase`).
function every(e,key,clock,period,phase,fn){const n=Math.floor((clock-phase)/period);if(n<0||e[key]===n)return;e[key]=n;fn(n);}
function smallFire(e){if(e.shootAt===null||stageT<e.shootAt||!canFire(e)||!tryFire(e))return;e.shots--;e.shootAt=e.shots>0?stageT+1.1:null;if(e.gun==='tri')fan(e,100,3,16);else aimed(e,112);}
function turretUpdate(e,dt){
  if(!e.entered){e.y-=160*dt;if(e.y<=e.stopY){e.entered=true;e.attackT=0;}return;}
  e.attackT+=dt;e.y-=26*dt;if(e.y<-40){e.dead=true;return;}
  if(e.attackT>0.6&&!e.warned&&e.attackT-e.lastFire>=e.fireInterval-0.55){e.warned=true;e.warnT=e.attackT;se('warn');}
  else if(e.warned&&e.attackT-e.warnT>=0.55&&tryFire(e)){e.lastFire=e.attackT;e.warned=false;e.recoilT=0.12;e.volley=(e.volley||0)+1;if(e.volley%2)fan(e,95,5,16);else ring(e,80,14,e.volley*0.2,0,'orb_blue');}
}
function gunshipUpdate(e,dt){
  if(!e.entered){e.y-=170*dt;if(e.y<=e.stopY){e.y=e.stopY;e.entered=true;e.attackT=0;se('warn');}return;}
  e.attackT+=dt;
  if(e.attackT>12){e.y+=90*dt;if(e.y>H+110)e.dead=true;return;}
  e.x=clamp(e.x+Math.sin(e.attackT*1.3)*26*dt,60,W-60);
  const t=e.attackT;
  every(e,'wingL',t,1.6,0.35,()=>mountFan(e,-46,-18,118,5,11));
  every(e,'wingR',t,1.6,1.15,()=>mountFan(e,46,-18,118,5,11));
  every(e,'bloom',t,2.1,1.0,n=>ring(e,82,22,n*0.14,n%2?0.22:-0.22,'orb_blue'));
  every(e,'lance',t,3.2,2.4,()=>{mountFan(e,0,-34,150,3,7,'needle');mountFan(e,0,-34,126,3,7,'needle');});
}
function midbossUpdate(e,dt){
  const t=e.attackT;
  if(e.part==='left')every(e,'gun',t,1.5,0.4,n=>{if(canFire(e))fan(e,n%2?96:114,7,13,null,'orb');});
  else if(e.part==='right')every(e,'gun',t,1.5,1.15,n=>{if(canFire(e))fan(e,n%2?114:96,6,13,null,'orb_blue');});
  else{
    const open=!enemies.some(p=>!p.dead&&p.kind==='midboss'&&p.part!=='core'&&!p.wreckT);
    every(e,'bloom',t,1.5,1.0,n=>ring(e,76,open?24:18,n*0.17,n%2?0.28:-0.28,'ring'));
    every(e,'lance',t,2.8,2.4,()=>{e.lanceN=0;e.lanceNext=t;});
    if(e.lanceNext!==undefined&&t>=e.lanceNext){fan(e,150,3,9,null,'needle');e.lanceNext=++e.lanceN>=4?undefined:e.lanceNext+0.16;}
    if(open)every(e,'spin',t,0.2,0,n=>ring(e,98,3,n*0.31,0,'orb'));
  }
}
function aimedFan(e,spd,count,spreadDeg){fan(e,spd,count,spreadDeg);}
function spiral(e,spd,count,offset,turn){ring(e,spd,count,offset,turn);}
function enemyUpdate(e,dt){
  if(e.shadow&&typeof updateWorldShadow==='function')updateWorldShadow(e.shadow,e.x,e.y);
  if(typeof damageTick==='function')damageTick(e,dt);
  if(e.flashT>0)e.flashT-=dt; // hitFlash spawned once at hit time in run.js; do not respawn per frame
  const px=e.x;
  if(e.path){e.pathT+=dt/e.path.dur;const t=clamp(e.pathT,0,1);const p=bezier(e.path.p0,e.path.p1,e.path.p2,t);e.x=p.x;e.y=p.y;if(t>=1)e.dead=true;}
  if(e.kind==='small'){if(!e.path){e.y-=95*dt;e.x+=Math.sin(time*2+e.phase)*40*dt;if(e.y<-40)e.dead=true;}smallFire(e);}
  else if(e.kind==='turret')turretUpdate(e,dt);
  else if(e.kind==='gunship')gunshipUpdate(e,dt);
  else if(e.kind==='interceptor'){e.y-=60*dt;e.x+=Math.sin(time*2+e.phase)*30*dt;if(e.y<-50){e.dead=true;return;}e.fireT-=dt;if(e.fireT<=0&&canFire(e)&&tryFire(e)){e.fireT=1.2;e.volley=(e.volley||0)+1;fan(e,108,e.volley%2?3:4,14,null,'orb');}}
  else if(e.kind==='midboss'){if(stageT>=48){if(midActive){midActive=false;banner('中ボス退去');}e.dead=true;return;}if(!e.entered){e.y-=120*dt;if(e.y<=520){e.y=520;e.entered=true;}if(e.mesh)e.mesh.position.copy(V(e.x,e.y));return;}if(e.part==='core'&&e.hp<e.maxHp/3)setEnemyVariant(e,'midboss_core_open');if(stageT>=46)return;e.attackT+=dt;midbossUpdate(e,dt);}
  else if(e.kind==='boss'){if(!e.entered){e.y-=120*dt;if(e.y<=470){e.y=470;e.entered=true;}if(e.mesh)e.mesh.position.copy(V(e.x,e.y));return;}if(e.part==='core')bossPhaseT+=dt;const core=enemies.find(x=>x.part==='core');
    if(bossPhase===0){e.y=470;
      if(e.part==='left')every(e,'gun',bossPhaseT,1.6,0.4,n=>fan(e,n%2?100:118,9,11,null,'orb'));
      else if(e.part==='right')every(e,'gun',bossPhaseT,1.6,1.2,n=>fan(e,n%2?118:100,8,11,null,'orb_blue'));
      else if(e.part==='core'){
        const open=!enemies.some(p=>!p.dead&&p.kind==='boss'&&p.part!=='core');
        every(e,'cannon',bossPhaseT,2.4,2.4,()=>{if(!canFire(e))return;const base=Math.atan2(player.y-e.y,player.x-e.x);spawnEBullet(e.x,e.y-10,Math.cos(base)*130,Math.sin(base)*130,'big',e);for(const da of [-0.36,-0.24,-0.12,0.12,0.24,0.36])spawnEBullet(e.x,e.y-10,Math.cos(base+da)*115,Math.sin(base+da)*115,'orb',e);});
        every(e,'bloom',bossPhaseT,2.4,3.6,n=>ring(e,74,24,n*0.13,n%2?0.2:-0.2,'ring'));
        if(open)every(e,'spin',bossPhaseT,0.18,0,n=>ring(e,96,3,n*0.29,0,'orb'));
      }}
    else if(bossPhase===1){if(e.part==='core'){e.y=470;const row=Math.floor(bossPhaseT/1.5);const centers=[150,210,270,330,270,210];if(bossPhaseT>=row*1.5+0.8&&e.p1WarnRow!==row){e.p1WarnRow=row;p1GuideC=centers[(row+1)%centers.length];p1GuideT=0.7;se('warn');}if(bossPhaseT-e.lastFire>=1.5){e.lastFire=bossPhaseT;const fireRow=Math.round(bossPhaseT/1.5);const c=centers[fireRow%centers.length];if(!noFire&&player.y<470&&player.alive)for(let x=30;x<=450;x+=30){if(Math.abs(x-c)<38)continue;if(Math.hypot(x-player.x,470-player.y)<80)continue;spawnEBullet(x,470,0,-135,'needle',e);}}if(bossPhaseT-(e.lastRing||-9)>=1.5){e.lastRing=bossPhaseT;ring(e,78,20,bossPhaseT*0.5,row%2?0.24:-0.24,'orb_blue');}every(e,'arms',bossPhaseT,0.34,1.2,n=>ring(e,66,2,n*0.47,0,'orb'));}}
    else if(bossPhase===2){if(e.part==='core'){e.y=470;e.x=240+Math.sin(bossPhaseT*Math.PI*2/6)*72;const cyc=Math.floor(bossPhaseT/4.5),ct=bossPhaseT%4.5;for(const off of [0,0.9,1.8]){if(ct>=off&&e['fan'+cyc+'_'+off]!==true){e['fan'+cyc+'_'+off]=true;const rot=[-8,0,8][Math.round(off/0.9)]*Math.PI/180;fan(e,110,13,11,-Math.PI/2+rot,'orb');fan(e,92,12,11,-Math.PI/2+rot,'orb_blue');}}every(e,'arms',bossPhaseT,0.3,0.5,n=>ring(e,84,4,n*0.23*(cyc%2?-1:1),0,'ring'));if(ct>=2.4&&e.aimWarnCyc!==cyc){e.aimWarnCyc=cyc;e.aimAngle=Math.atan2(player.y-e.y,player.x-e.x);se('warn');}if(ct>=3.0&&e.aimNext===undefined&&e.aimDoneCyc!==cyc)e.aimNext=bossPhaseT;if(e.aimNext!==undefined&&bossPhaseT>=e.aimNext){if(canFire(e))for(const da of [-0.16,0,0.16])spawnEBullet(e.x,e.y-10,Math.cos((e.aimAngle??-Math.PI/2)+da)*155,Math.sin((e.aimAngle??-Math.PI/2)+da)*155,'needle',e);e.aimCount=(e.aimCount||0)+1;if(e.aimCount>=5){e.aimNext=undefined;e.aimCount=0;e.aimDoneCyc=cyc;}else e.aimNext+=0.12;}}}
    if(e.part==='core'&&bossPhaseT>30){if(bossPhase<2)advanceBossPhase();else{bossActive=false;breakthrough=true;finishSequence();}}}
  if(e.kind==='small'&&e.owner!=='supply'){const dx=(e.x-px)/Math.max(dt,0.001);setEnemyVariant(e,dx<-25?'small_-12':dx>25?'small_12':'small');}
  else if(e.kind==='turret'&&e.entered){if(e.recoilT>0){e.recoilT-=dt;setEnemyVariant(e,e.recoilT>0.07?'turret_fire':'turret_recoil');}else if(e.warned)setEnemyVariant(e,'turret_open');else setEnemyVariant(e,player.x<e.x?'turret_aimL':'turret_aimR');}
  else if(e.kind==='interceptor'){setEnemyVariant(e,e.fireT<0.35?'interceptor_open':(e.y<180?'interceptor_open1':'interceptor'));}
}
