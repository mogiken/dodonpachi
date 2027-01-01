var last=performance.now(),acc=0,pendingPlayerDie=false;
var frameMs=[];function loop(now){requestAnimationFrame(loop);const t0=performance.now();const rawDt=Math.min(0.1,(now-last)/1000);last=now;
  // fixed timestep 60Hz with accumulator, max 5 catch-up steps (no double-speed at 120Hz+ displays)
  acc+=rawDt;let steps=Math.min(5,Math.floor(acc*60));acc-=steps/60;if(steps>=5)acc=0;const dt=1/60;
  for(let s=0;s<steps;s++){if(hitStopT>0){hitStopT-=dt;continue;}let wdt=dt;if(state==='finish'&&finishSlowT>0){finishSlowT-=dt;if(finishSlowT<0)finishSlowT=0;wdt=dt*0.35;}time+=dt;updateStreaks(dt);seaTex.offset.y+=dt*bgSpeed()/H;for(const s of [shoreL,shoreR])if(s.userData.tex)s.userData.tex.offset.y+=dt*bgSpeed()/H;for(const _bm of [bgMesh('A'),bgMesh('B')]){if(bgFadeT>0||_bm===bgMesh(bgActive)){const _bgTex=_bm.userData.tex;if(_bgTex)_bgTex.offset.y+=dt*bgSpeed()/H;}}sprayTex.offset.y+=dt*bgSpeed()/H*3*1.6;fogTex.offset.y+=dt*bgSpeed()/H*3*1.6;updateBgModule();if(bgFadeT>0){bgFadeT-=dt;const p=Math.max(0,Math.min(1,1-bgFadeT/0.8));if(bgFadeOut){const m=bgMesh(bgActive);if(m.material)m.material.opacity=1-p;if(bgFadeT<=0){m.visible=false;if(m.material)m.material.opacity=0;}}else{const inM=bgMesh(bgActive),outM=bgMesh(bgActive==='A'?'B':'A');if(inM.material)inM.material.opacity=p;if(outM.material)outM.material.opacity=1-p;if(bgFadeT<=0)outM.visible=false;}}if(state==='intro'){player.y+=300*dt;if(player.y>=90){player.y=90;state='stage';}if(player.mesh)player.mesh.position.set(player.x-W/2,player.y-H/2,0);}
    if((state==='stage'||state==='boss')&&!paused){
      stageT+=dt;
      for(const e of timeline)if(!e.done&&stageT>=e.t){e.done=true;e.fn();}
      if(state==='stage'&&stageT>=96&&stageT<100){if(!warned){warned=true;banner('警告','WARNING');showWarning();se('warn');}}
      if(state==='stage'&&stageT>=100&&!bossActive){startBoss();}
      if(midBonusActive&&stageT>=midBonusNext&&stageT<46){midBonusNext+=0.9;const dir=(Math.floor(midBonusNext/0.9))%2?1:-1;for(let j=0;j<6;j++)spawnEnemy('small',dir>0?60+j*22:420-j*22,680+j*14,10,100,{gun:'none',path:{p0:{x:dir>0?60+j*22:420-j*22,y:680+j*14},p1:{x:dir>0?200:280,y:420},p2:{x:240,y:-40},dur:3.2}});}
      // player movement
      const spd=player.focus?135:300;let mx=0,my=0;if(keys['arrowleft']||keys['a'])mx-=1;if(keys['arrowright']||keys['d'])mx+=1;if(keys['arrowup']||keys['w'])my+=1;if(keys['arrowdown']||keys['s'])my-=1;if(mx||my){const l=Math.hypot(mx,my);player.x+=mx/l*spd*dt;player.y+=my/l*spd*dt;}
      if(touchActive){const r=canvas.getBoundingClientRect();const f=player.focus?0.45:1;player.x=clamp(touchBaseX+(curX-touchStartX)/r.width*W*f,20,W-20);player.y=clamp(touchBaseY-(curY-touchStartY)/r.height*H*f,20,H-20);}
      player.x=clamp(player.x,20,W-20);player.y=clamp(player.y,20,H-20);
      if(player.inv>0)player.inv-=dt;
      if(!player.alive){player.respawn-=dt;if(player.respawn<=0&&lives>=0){player.alive=true;player.x=W/2;player.y=90;player.inv=(typeof difficulty!=='undefined'&&difficulty==='easy')?3:2;if(typeof difficulty!=='undefined'&&difficulty==='easy'){bombs=maxBombs;if(typeof updateHUD==='function')updateHUD();}}}
      setPlayerBank(mx);
      if(player.alive&&Math.random()<0.25){if(player.focus)focusFlame(player.x,player.y-28);else burnerFlame(player.x,player.y-28);}if(player.mesh){player.mesh.position.set(player.x-W/2,player.y-H/2,0);player.mesh.visible=player.alive&&(player.inv<=0||Math.floor(time*12)%2===0);}
      if(player.hitRing){player.hitRing.visible=player.alive;player.hitRing.position.set(player.x-W/2,player.y-H/2,0);player.hitCore.visible=player.alive;player.hitCore.position.set(player.x-W/2,player.y-H/2,0);const _pulse=1+0.12*Math.sin(time*6);player.hitCore.scale.set(28*_pulse,28*_pulse,1);player.hitRing.scale.set(36*_pulse,36*_pulse,1);}
      if(player.alive){shotT-=dt;if(shotT<=0){shotT=player.focus?0.05:0.08;if(player.focus)laserTick();else{for(const t of beeTriggers)t.hitT=0;fire();}}}
      if(bombCd>0)bombCd-=dt;
      if(chainTimer>0){chainTimer-=dt;if(chainTimer<=0){chain=0;mult=1;}}
      // enemies
      if(bossTrans>0)bossTrans-=dt;
      for(let i=enemies.length-1;i>=0;i--){const e=enemies[i];if(e.wreckT>0){e.wreckT-=dt;if(e.wreckT<=0){if(e.shadow&&typeof removeWorldShadow==='function')removeWorldShadow(e.shadow);if(e.mesh)scene.remove(e.mesh);enemies.splice(i,1);}continue;}if(e.dead){if(e.shadow&&typeof removeWorldShadow==='function')removeWorldShadow(e.shadow);if(e.mesh&&e.mesh!==finishBossMesh)scene.remove(e.mesh);if(!e.mesh||e.mesh!==finishBossMesh)enemies.splice(i,1);continue;}if(!(bossTrans>0&&e.kind==='boss'))enemyUpdate(e,dt);if(e.dead&&!e.wreckT){if(e.shadow&&typeof removeWorldShadow==='function')removeWorldShadow(e.shadow);if(e.mesh&&e.mesh!==finishBossMesh)scene.remove(e.mesh);if(!e.mesh||e.mesh!==finishBossMesh)enemies.splice(i,1);continue;}if(e.mesh)e.mesh.position.set(e.x-W/2,e.y-H/2,0);if(e.shadow&&typeof updateWorldShadow==='function')updateWorldShadow(e.shadow,e.x,e.y);}
      // Phase 1 advances only on core destruction or 30s timeout (plan §6: both sides destroyed leaves core shooting)
      // player bullets: segment vs enemy circle, no bullet cancellation
      const segHit=(x1,y1,x2,y2,cx,cy,r)=>{const dx=x2-x1,dy=y2-y1;const len2=dx*dx+dy*dy||1;let t=((cx-x1)*dx+(cy-y1)*dy)/len2;t=Math.max(0,Math.min(1,t));const px=x1+t*dx,py=y1+t*dy;return (px-cx)*(px-cx)+(py-cy)*(py-cy)<r*r;};
      const targetsAll=enemies.filter(e=>!e.dead&&!(bossTrans>0&&e.kind==='boss'));
      for(let i=bullets.length-1;i>=0;i--){const b=bullets[i];if(!b)continue;const ox=b.x,oy=b.y;b.x+=b.dx*dt;b.y+=b.dy*dt;b.mesh.position.set(b.x-W/2,b.y-H/2,b.mesh.position.z);if(b.y>H+20){releaseSprite(b.mesh);bullets.splice(i,1);continue;}
        let targets=targetsAll;
        if(b.laser){const front=targets.filter(e=>e.y>player.y).sort((a,c)=>a.y-c.y)[0];targets=front?[front]:[];}
        for(const e of targets){if(segHit(ox,oy,b.x,b.y,e.x,e.y,e.r+6)){e.hp-=b.dmg;e.flashT=0.05;hitFlash(b.x,b.y,'#ffffff',e.r);se('hit');if(player.focus&&['interceptor','turret','gunship','midboss','boss'].includes(e.kind))chainTimer=Math.max(chainTimer,0.6);if(e.hp<=0)killEnemy(e);if(bullets[i]===b){releaseSprite(b.mesh);bullets.splice(i,1);}break;}}}
      // enemy bullets
      for(let i=ebullets.length-1;i>=0;i--){const b=ebullets[i];if(!b)continue;b.age=(b.age||0)+dt;const ox=b.x,oy=b.y;if(b.turn){const c=Math.cos(b.turn*dt),s=Math.sin(b.turn*dt);const ndx=b.dx*c-b.dy*s,ndy=b.dx*s+b.dy*c;b.dx=ndx;b.dy=ndy;}b.x+=b.dx*dt;b.y+=b.dy*dt;b.mesh.position.set(b.x-W/2,b.y-H/2,b.mesh.position.z);b.mesh.scale.set(b.size||36,b.size||36,1);if(b.y<-20||b.y>H+20||b.x<-20||b.x>W+20){releaseSprite(b.mesh);ebullets.splice(i,1);continue;}
        if(player.alive&&player.inv<=0&&!debugInv){if(segHit(ox,oy,b.x,b.y,player.x,player.y,4+b.hitR)){releaseSprite(b.mesh);ebullets.splice(i,1);pendingPlayerDie=true;continue;}const d=Math.hypot(b.x-player.x,b.y-player.y);if(!b.grazed&&d<4+b.hitR+14){b.grazed=true;graze++;addScore(50);hitFlash(b.x,b.y,'#33ccff');se('graze');}}}
      if(pendingPlayerDie){pendingPlayerDie=false;playerDie();}
      // pickups: gold fragments, auto-collect 20pt
      for(let i=pickups.length-1;i>=0;i--){const p=pickups[i];p.y-=60*dt;p.mesh.position.set(p.x-W/2,p.y-H/2,p.mesh.position.z);if(p.y<-20){releaseSprite(p.mesh);pickups.splice(i,1);continue;}if(player.alive&&Math.hypot(p.x-player.x,p.y-player.y)<20){collectPickup(p);releaseSprite(p.mesh);pickups.splice(i,1);}}
      updateHUD();
    }
    if(!paused&&(state==='stage'||state==='boss'||state==='finish')){
      updateStars(wdt);
      // particles (slow-motion dt during finish)
      for(let i=particles.length-1;i>=0;i--){const p=particles[i];p.life-=wdt;if(p.life<=0){releaseSprite(p.mesh);particles.splice(i,1);continue;}p.x+=p.dx*wdt;p.y+=p.dy*wdt;p.mesh.position.set(p.x-W/2,p.y-H/2,p.mesh.position.z);if(p.anim){p.mesh.material=p.anim[Math.min(p.anim.length-1,Math.floor((1-p.life/p.max)*p.anim.length))];}if(p.grow){const k=1+(1-p.life/p.max)*(p.grow-1);const bs=p.baseScale||30;p.mesh.scale.set(k*bs,k*bs,1);}}
    }
    if(state==='finish'&&!paused){for(let i=pickups.length-1;i>=0;i--){const p=pickups[i];p.y-=60*wdt;p.mesh.position.set(p.x-W/2,p.y-H/2,p.mesh.position.z);if(p.y<-20){releaseSprite(p.mesh);pickups.splice(i,1);}}updateHUD();}
    if(!paused)updateFx(state==='finish'&&finishSlowT>0?wdt:dt);
    updateOptions();updateLaserVisual();
    if(state==='finish')updateFinish(dt);
  }
  if(shake>0){shake=Math.max(0,shake-rawDt*30);camera.position.x=(Math.random()-0.5)*shake;camera.position.y=(Math.random()-0.5)*shake;}else{camera.position.x=0;camera.position.y=0;}
  drawFx();
  renderer.render(scene,camera);
  frameMs.push(performance.now()-t0);if(frameMs.length>3600)frameMs.splice(0,frameMs.length-3600);
}
requestAnimationFrame(loop);
