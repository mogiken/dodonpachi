function spawnEnemy(kind,x,y,hp,scoreVal,opts={}){let mesh,r=16;const scale=opts.scale||1;
  if(kind==='small'){if(opts.owner==='supply'){mesh=blenderSprite('supply',drawSmall,110);}else{mesh=blenderSprite('small',drawSmall,110);}r=20;}
  else if(kind==='interceptor'){mesh=blenderSprite('interceptor',drawInterceptor,140);r=30;}
  else if(kind==='turret'){mesh=blenderSprite('turret',drawTurret,124);r=36;}
  else if(kind==='midboss'){if(opts.part==='core'){mesh=blenderSprite('midboss',drawMid,340);r=64;}else{r=44;mesh=null;}}
  else if(kind==='boss'){if(opts.part==='core'){mesh=blenderSprite('boss',drawBoss,460);r=68;}else{r=44;mesh=null;}}
  if(mesh){mesh.position.copy(V(x,y));scene.add(mesh);}
  const e={mesh,kind,x,y,hp,maxHp:hp,r,score:scoreVal,fireT:opts.fireT??1.2,phase:Math.random()*6,dead:false,path:opts.path||null,pathT:0,shootAt:opts.shootAt??null,owner:opts.owner||null,part:opts.part||null,fireInterval:opts.fireInterval||1.5,lastFire:0,entered:false,attackT:0};
  enemies.push(e);return e;}
function bezier(p0,p1,p2,t){const u=1-t;return{x:u*u*p0.x+2*u*t*p1.x+t*t*p2.x,y:u*u*p0.y+2*u*t*p1.y+t*t*p2.y};}
// enemy firing helpers
function aimed(e,spd,type='orb'){const dx=player.x-e.x,dy=player.y-e.y,d=Math.hypot(dx,dy)||1;spawnEBullet(e.x,e.y-10,dx/d*spd,dy/d*spd,type,e);}
function fan(e,spd,count,spreadDeg,baseAngle=null){const base=baseAngle??Math.atan2(player.y-e.y,player.x-e.x);for(let i=0;i<count;i++){const a=base+(i-(count-1)/2)*spreadDeg*Math.PI/180;spawnEBullet(e.x,e.y-10,Math.cos(a)*spd,Math.sin(a)*spd,'orb',e);}}
function ring(e,spd,count,offset=0,turn=0){for(let i=0;i<count;i++){const a=offset+i/count*Math.PI*2;spawnEBullet(e.x,e.y-10,Math.cos(a)*spd,Math.sin(a)*spd,'orb',e,turn);}}
function aimedFan(e,spd,count,spreadDeg){fan(e,spd,count,spreadDeg);}
function spiral(e,spd,count,offset,turn){ring(e,spd,count,offset,turn);}
function enemyUpdate(e,dt){
  const px=e.x;
  if(e.path){e.pathT+=dt/e.path.dur;const t=clamp(e.pathT,0,1);const p=bezier(e.path.p0,e.path.p1,e.path.p2,t);e.x=p.x;e.y=p.y;if(t>=1)e.dead=true;}
  if(e.kind==='small'&&e.shootAt!==null&&stageT>=e.shootAt&&e.y<H-40&&e.y>player.y&&Math.hypot(e.x-player.x,e.y-player.y)>=80){e.shootAt=null;aimedFan(e,105,27,14);}
  else if(e.kind==='turret'){if(e.y>640)e.y-=120*dt;else if(!e.entered){e.entered=true;e.attackT=0;}else{e.attackT+=dt;if(e.attackT>1.3&&!e.warned){e.warned=true;e.warnT=e.attackT;se('warn');}else if(e.warned&&e.attackT-e.warnT>=0.55&&e.attackT-e.lastFire>=e.fireInterval){e.lastFire=e.attackT;e.warned=false;e.recoilT=0.12;fan(e,95,37,14);}}}
  else if(e.kind==='interceptor'){e.y-=60*dt;e.x+=Math.sin(time*2+e.phase)*30*dt;e.fireT-=dt;if(e.fireT<=0&&e.y<H-40&&e.y>40){e.fireT=0.35;e.shot=(e.shot||0)+1;if(e.shot%2===0)spiral(e,95,35,e.shot*0.5,1.0);else fan(e,105,29,16);}}
  else if(e.kind==='small'){e.y-=95*dt;e.x+=Math.sin(time*2+e.phase)*40*dt;if(e.shootAt!==null&&stageT>=e.shootAt&&e.y<H-40&&e.y>player.y&&Math.hypot(e.x-player.x,e.y-player.y)>=80){e.shootAt=null;aimedFan(e,105,27,12);}if(e.y<-40)e.dead=true;}
  else if(e.kind==='midboss'){if(stageT>=48){if(midActive){midActive=false;banner('中ボス退去');}e.dead=true;return;}if(!e.entered){e.y-=120*dt;if(e.y<=520){e.y=520;e.entered=true;}if(e.mesh)e.mesh.position.copy(V(e.x,e.y));return;}if(e.part==='core'&&e.hp<600)setEnemyVariant(e,'midboss_core_open');if(stageT>=46)return;e.attackT+=dt;if(e.part==='left'||e.part==='right'){if(e.attackT>2&&e.attackT-e.lastFire>=0.65){e.lastFire=e.attackT;fan(e,90,35,13);}}else if(e.part==='core'){if(e.attackT>3&&e.attackT-e.lastFire>=1.0){e.lastFire=e.attackT;const cyc=Math.floor(e.attackT/1.0);if(cyc%2===0)ring(e,95,52,cyc*0.45,0.9);else{aimedFan(e,105,27,14);spiral(e,85,36,cyc*0.7,-0.7);}}}}
  else if(e.kind==='boss'){if(!e.entered){e.y-=120*dt;if(e.y<=470){e.y=470;e.entered=true;}if(e.mesh)e.mesh.position.copy(V(e.x,e.y));return;}if(e.part==='core')bossPhaseT+=dt;const core=enemies.find(x=>x.part==='core');
    if(bossPhase===0){e.y=470;if(e.part==='left'||e.part==='right'){const off=e.part==='left'?0:1.1;const cyc=Math.floor((bossPhaseT-off)/2.8);if(bossPhaseT>=off&&e['p0_'+cyc]!==true){e['p0_'+cyc]=true;fan(e,100,37,12);}}else if(e.part==='core'){const cyc=Math.floor(bossPhaseT/2.8);if(bossPhaseT>=2.0&&e['coreAim_'+cyc]!==true){e['coreAim_'+cyc]=true;aimedFan(e,105,31,14);if(cyc%2===0)ring(e,90,52,cyc*0.4,0.8);else spiral(e,90,52,cyc*0.4,-0.8);}}}
    else if(bossPhase===1){if(e.part==='core'){e.y=470;const ph=bossPhaseT%0.8;if(ph>0.4&&!e.p1Warned){e.p1Warned=true;se('warn');}if(bossPhaseT-e.lastFire>=0.3){e.lastFire=bossPhaseT;e.p1Warned=false;const centers=[150,210,270,330,270,210];const c=centers[Math.floor(bossPhaseT/0.3)%centers.length];for(let x=20;x<=460;x+=20){if(Math.abs(x-c)<30)continue;spawnEBullet(x,470,0,-115,'needle',e);}}}}
    else if(bossPhase===2){if(e.part==='core'){e.y=470;e.x=240+Math.sin(bossPhaseT*Math.PI*2/6)*72;
      // 4s cycle: fans at 0/0.5/1.0s, rotation -6/0/+6 deg per cycle
      {const cyc=Math.floor(bossPhaseT/3.6),ct=bossPhaseT%3.6;for(const off of [0,0.5,1.0]){if(ct>=off&&e['fan'+cyc+'_'+off]!==true){e['fan'+cyc+'_'+off]=true;fan(e,100,43,11,-Math.PI/2+[-6,0,6][cyc%3]*Math.PI/180);}}if(ct>=1.6&&!e['spiral'+cyc]){e['spiral'+cyc]=true;spiral(e,90,60,cyc*0.5,1.1);}}
      // aimed burst: warn at 2.0s, 3 shots from 2.6s at 0.18s intervals, same direction
      const acyc=Math.floor(bossPhaseT/3.6);
      if(bossPhaseT%3.6>1.8&&e.aimWarnCyc!==acyc){e.aimWarnCyc=acyc;se('warn');}
      if(bossPhaseT%3.6>=2.3&&e.aimNext===undefined&&e.aimDoneCyc!==acyc)e.aimNext=acyc*3.6+2.3;
      if(e.aimNext!==undefined&&bossPhaseT>=e.aimNext){aimed(e,105);e.aimCount=(e.aimCount||0)+1;if(e.aimCount>=5){e.aimNext=undefined;e.aimCount=0;e.aimDoneCyc=acyc;}else e.aimNext+=0.18;}}}
    // phase timeout 30s (core only)
    if(e.part==='core'&&bossPhaseT>30){if(bossPhase<2)advanceBossPhase();else{bossActive=false;breakthrough=true;finishSequence();}}
  }
  if(e.kind==='boss'&&e.part==='core'&&bossPhase===0&&bossPhaseT>0){/* entry handled by y */ }
  if(e.kind==='small'&&e.owner!=='supply'){const dx=(e.x-px)/Math.max(dt,0.001);setEnemyVariant(e,dx<-25?'small_-12':dx>25?'small_12':'small');}
  else if(e.kind==='turret'&&e.entered){if(e.recoilT>0){e.recoilT-=dt;setEnemyVariant(e,e.recoilT>0.07?'turret_fire':'turret_recoil');}else if(e.warned)setEnemyVariant(e,'turret_open');else setEnemyVariant(e,player.x<e.x?'turret_aimL':'turret_aimR');}
  else if(e.kind==='interceptor'){setEnemyVariant(e,e.fireT<0.35?'interceptor_open':(e.y<180?'interceptor_open1':'interceptor'));}
}
