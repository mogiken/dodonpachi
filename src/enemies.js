function spawnEnemy(kind,x,y,hp,scoreVal,opts={}){spawned++;let mesh,r=16;const scale=opts.scale||1;
  if(kind==='small'){if(opts.owner==='supply'){mesh=blenderSprite('supply',drawSmall,110);}else{mesh=blenderSprite('small',drawSmall,110);}r=20;}
  else if(kind==='interceptor'){mesh=blenderSprite('interceptor',drawInterceptor,140);r=30;}
  else if(kind==='turret'){mesh=blenderSprite('turret',drawTurret,124);r=36;}
  else if(kind==='midboss'){if(opts.part==='core'){mesh=blenderSprite('midboss',drawMid,340);r=64;}else{r=44;mesh=null;}}
  else if(kind==='boss'){if(opts.part==='core'){mesh=blenderSprite('boss',drawBoss,460);r=68;}else{r=44;mesh=null;}}
  if(mesh){mesh.position.copy(V(x,y));scene.add(mesh);}
  const e={mesh,kind,x,y,hp,maxHp:hp,r,score:scoreVal,fireT:opts.fireT??1.2,phase:Math.random()*6,dead:false,path:opts.path||null,pathT:0,shootAt:opts.shootAt??null,owner:opts.owner||null,part:opts.part||null,fireInterval:opts.fireInterval||1.5,lastFire:0,entered:false,attackT:0,flashT:0,powerDrop:!!opts.powerDrop,dmgT:0,shadow:null};
  if(mesh&&kind!=='turret'&&typeof makeWorldShadow==='function'){const disp={small:110,interceptor:140,midboss:340,boss:460}[kind]||110;e.shadow=makeWorldShadow(Math.round(disp*0.55));updateWorldShadow(e.shadow,x,y);}
  enemies.push(e);return e;}
function bezier(p0,p1,p2,t){const u=1-t;return{x:u*u*p0.x+2*u*t*p1.x+t*t*p2.x,y:u*u*p0.y+2*u*t*p1.y+t*t*p2.y};}
// Sealing: no fire from off-screen, below player, or within 80px; global noFire at 94s.
function canFire(e){return !noFire&&e.y<H-40&&e.y>player.y&&Math.hypot(e.x-player.x,e.y-player.y)>=80&&e.x>=0&&e.x<=W;}
// Simultaneous-shooter cap: max 3 non-boss/midboss shooters in last 0.4s.
function tryFire(e){if(e.kind==='boss'||e.kind==='midboss')return true;let n=0;for(const o of enemies)if(o!==e&&o.kind!=='boss'&&o.kind!=='midboss'&&time-(o.capT||0)<0.4)n++;return n<3;}
function aimed(e,spd,type='orb'){if(!canFire(e))return;if(e.kind!=='boss'&&e.kind!=='midboss')e.capT=time;const dx=player.x-e.x,dy=player.y-e.y,d=Math.hypot(dx,dy)||1;spawnEBullet(e.x,e.y-10,dx/d*spd,dy/d*spd,type,e);}
function fan(e,spd,count,spreadDeg,baseAngle=null,type='orb'){if(!canFire(e))return;if(e.kind!=='boss'&&e.kind!=='midboss')e.capT=time;const base=baseAngle??Math.atan2(player.y-e.y,player.x-e.x);for(let i=0;i<count;i++){const a=base+(i-(count-1)/2)*spreadDeg*Math.PI/180;spawnEBullet(e.x,e.y-10,Math.cos(a)*spd,Math.sin(a)*spd,type,e);}}
function ring(e,spd,count,offset=0,turn=0,type='orb'){if(!canFire(e))return;if(e.kind!=='boss'&&e.kind!=='midboss')e.capT=time;for(let i=0;i<count;i++){const a=offset+i/count*Math.PI*2;spawnEBullet(e.x,e.y-10,Math.cos(a)*spd,Math.sin(a)*spd,type,e,turn);}}
function aimedFan(e,spd,count,spreadDeg){fan(e,spd,count,spreadDeg);}
function spiral(e,spd,count,offset,turn){ring(e,spd,count,offset,turn);}
function enemyUpdate(e,dt){
  if(e.shadow&&typeof updateWorldShadow==='function')updateWorldShadow(e.shadow,e.x,e.y);
  if(typeof damageTick==='function')damageTick(e,dt);
  if(e.flashT>0)e.flashT-=dt; // hitFlash spawned once at hit time in run.js; do not respawn per frame
  const px=e.x;
  if(e.path){e.pathT+=dt/e.path.dur;const t=clamp(e.pathT,0,1);const p=bezier(e.path.p0,e.path.p1,e.path.p2,t);e.x=p.x;e.y=p.y;if(t>=1)e.dead=true;}
  if(e.kind==='small'&&e.shootAt!==null&&stageT>=e.shootAt&&canFire(e)&&tryFire(e)){e.shootAt=null;aimed(e,105);}
  else if(e.kind==='turret'){if(e.y>640)e.y-=120*dt;else if(!e.entered){e.entered=true;e.attackT=0;}else{e.attackT+=dt;if(e.attackT>1.3&&!e.warned){e.warned=true;e.warnT=e.attackT;se('warn');}else if(e.warned&&e.attackT-e.warnT>=0.55&&e.attackT-e.lastFire>=e.fireInterval&&tryFire(e)){e.lastFire=e.attackT;e.warned=false;e.recoilT=0.12;fan(e,90,3,18);}}}
  else if(e.kind==='interceptor'){e.y-=60*dt;e.x+=Math.sin(time*2+e.phase)*30*dt;e.fireT-=dt;if(e.fireT<=0&&canFire(e)&&tryFire(e)){e.fireT=1.1;e.capT=time;spawnEBullet(e.x,e.y-10,0,-110,'orb',e);}}
  else if(e.kind==='small'){e.y-=95*dt;e.x+=Math.sin(time*2+e.phase)*40*dt;if(e.shootAt!==null&&stageT>=e.shootAt&&canFire(e)&&tryFire(e)){e.shootAt=null;aimed(e,105);}if(e.y<-40)e.dead=true;}
  else if(e.kind==='midboss'){if(stageT>=48){if(midActive){midActive=false;banner('中ボス退去');}e.dead=true;return;}if(!e.entered){e.y-=120*dt;if(e.y<=520){e.y=520;e.entered=true;}if(e.mesh)e.mesh.position.copy(V(e.x,e.y));return;}if(e.part==='core'&&e.hp<600)setEnemyVariant(e,'midboss_core_open');if(stageT>=46)return;e.attackT+=dt;
    if(e.part==='left'||e.part==='right'){const side=e.part==='left'?0:1;if(Math.floor(e.attackT/2)%2===side&&e.attackT-e.lastFire>=2){e.lastFire=e.attackT;if(e.part==='left')fan(e,110,7,72,null,'orb');else fan(e,95,6,66,null,'orb_blue');}}
    else if(e.part==='core'){if(e.coreNext===undefined)e.coreNext=2.8;if(e.attackT>=e.coreNext){e.coreNext+=2.8;e.burstN=0;e.burstNext=e.attackT;}if(e.burstNext!==undefined&&e.attackT>=e.burstNext){aimed(e,145,'needle');e.burstN=(e.burstN||0)+1;if(e.burstN>=3){e.burstNext=undefined;}else e.burstNext+=0.18;}}}
  else if(e.kind==='boss'){if(!e.entered){e.y-=120*dt;if(e.y<=470){e.y=470;e.entered=true;}if(e.mesh)e.mesh.position.copy(V(e.x,e.y));return;}if(e.part==='core')bossPhaseT+=dt;const core=enemies.find(x=>x.part==='core');
    if(bossPhase===0){e.y=470;if(e.part==='left'||e.part==='right'){const off=e.part==='left'?0:1.2;const cyc=Math.floor((bossPhaseT-off)/4);if(bossPhaseT>=off&&e['p0_'+cyc]!==true){e['p0_'+cyc]=true;if(e.part==='left')fan(e,115,9,11,null,'orb');else fan(e,98,8,11,null,'orb_blue');}}else if(e.part==='core'){if(bossPhaseT>2.6&&bossPhaseT-e.lastFire>=2.6){e.lastFire=bossPhaseT;if(canFire(e)){const dx=player.x-e.x,dy=player.y-e.y,d=Math.hypot(dx,dy)||1,base=Math.atan2(dy,dx);spawnEBullet(e.x,e.y-10,Math.cos(base)*130,Math.sin(base)*130,'big',e);for(const da of [-0.12,0,0.12])spawnEBullet(e.x,e.y-10,Math.cos(base+da)*115,Math.sin(base+da)*115,'orb',e);}}}}
    else if(bossPhase===1){if(e.part==='core'){e.y=470;const row=Math.floor(bossPhaseT/1.5);const centers=[150,210,270,330,270,210];if(bossPhaseT>=row*1.5+0.8&&e.p1WarnRow!==row){e.p1WarnRow=row;p1GuideC=centers[(row+1)%centers.length];p1GuideT=0.7;se('warn');}if(bossPhaseT-e.lastFire>=1.5){e.lastFire=bossPhaseT;const fireRow=Math.round(bossPhaseT/1.5);const c=centers[fireRow%centers.length];if(!noFire&&player.y<470&&player.alive)for(let x=30;x<=450;x+=30){if(Math.abs(x-c)<38)continue;if(Math.hypot(x-player.x,470-player.y)<80)continue;spawnEBullet(x,470,0,-135,'needle',e);}}if(bossPhaseT-(e.lastRing||-9)>=1.5){e.lastRing=bossPhaseT;ring(e,78,12,bossPhaseT*0.5,1.0,'orb_blue');}}}
    else if(bossPhase===2){if(e.part==='core'){e.y=470;e.x=240+Math.sin(bossPhaseT*Math.PI*2/6)*72;const cyc=Math.floor(bossPhaseT/4.5),ct=bossPhaseT%4.5;for(const off of [0,0.9,1.8]){if(ct>=off&&e['fan'+cyc+'_'+off]!==true){e['fan'+cyc+'_'+off]=true;const rot=[-8,0,8][Math.round(off/0.9)]*Math.PI/180;fan(e,110,11,11,-Math.PI/2+rot,'orb');fan(e,95,10,11,-Math.PI/2+rot,'orb_blue');}}if(ct>=2.4&&e.aimWarnCyc!==cyc){e.aimWarnCyc=cyc;e.aimAngle=Math.atan2(player.y-e.y,player.x-e.x);se('warn');}if(ct>=3.0&&e.aimNext===undefined&&e.aimDoneCyc!==cyc)e.aimNext=bossPhaseT;if(e.aimNext!==undefined&&bossPhaseT>=e.aimNext){if(canFire(e))spawnEBullet(e.x,e.y-10,Math.cos(e.aimAngle??-Math.PI/2)*155,Math.sin(e.aimAngle??-Math.PI/2)*155,'needle',e);e.aimCount=(e.aimCount||0)+1;if(e.aimCount>=5){e.aimNext=undefined;e.aimCount=0;e.aimDoneCyc=cyc;}else e.aimNext+=0.12;}}}
    if(e.part==='core'&&bossPhaseT>30){if(bossPhase<2)advanceBossPhase();else{bossActive=false;breakthrough=true;finishSequence();}}}
  if(e.kind==='small'&&e.owner!=='supply'){const dx=(e.x-px)/Math.max(dt,0.001);setEnemyVariant(e,dx<-25?'small_-12':dx>25?'small_12':'small');}
  else if(e.kind==='turret'&&e.entered){if(e.recoilT>0){e.recoilT-=dt;setEnemyVariant(e,e.recoilT>0.07?'turret_fire':'turret_recoil');}else if(e.warned)setEnemyVariant(e,'turret_open');else setEnemyVariant(e,player.x<e.x?'turret_aimL':'turret_aimR');}
  else if(e.kind==='interceptor'){setEnemyVariant(e,e.fireT<0.35?'interceptor_open':(e.y<180?'interceptor_open1':'interceptor'));}
}
