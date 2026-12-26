var last=performance.now(),acc=0;
function loop(now){requestAnimationFrame(loop);const rawDt=Math.min(0.1,(now-last)/1000);last=now;
  // fixed timestep 60Hz with accumulator, max 5 catch-up steps (no double-speed at 120Hz+ displays)
  acc+=rawDt;let steps=Math.min(5,Math.floor(acc*60));acc-=steps/60;if(steps>=5)acc=0;const dt=1/60;
  for(let s=0;s<steps;s++){time+=dt;updateStreaks(dt);seaTex.offset.y+=dt*bgSpeed()/H*3;for(const s of [shoreL,shoreR])if(s.userData.tex)s.userData.tex.offset.y+=dt*bgSpeed()/H*3;if(sea.userData.tex)sea.userData.tex.offset.y+=dt*bgSpeed()/H*3;if(bgModule.userData.tex)bgModule.userData.tex.offset.y+=dt*bgSpeed()/H*3;updateBgModule();if(state==='intro'){player.y+=300*dt;if(player.y>=90){player.y=90;state='stage';}if(player.mesh)player.mesh.position.copy(V(player.x,player.y));}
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
      for(let i=bullets.length-1;i>=0;i--){const b=bullets[i];if(!b)continue;const ox=b.x,oy=b.y;b.x+=b.dx*dt;b.y+=b.dy*dt;b.trailT=(b.trailT||0)+dt;if(b.trailT>=0.22){b.trailT=0;const tm=makeSprite(drawBullet,20);tm.position.copy(V(ox,oy));tm.position.z=0;scene.add(tm);particles.push({mesh:tm,x:ox,y:oy,dx:0,dy:0,life:0.14,max:0.14});}b.mesh.position.copy(V(b.x,b.y));if(b.y>H+20){scene.remove(b.mesh);bullets.splice(i,1);continue;}
        for(const e of enemies){if(e.dead)continue;const hit=(x,y)=>{const dx=x-e.x,dy=y-e.y;return dx*dx+dy*dy<(e.r+6)*(e.r+6);};if(hit(b.x,b.y)||hit(ox,oy)||hit((b.x+ox)/2,(b.y+oy)/2)){e.hp-=b.dmg;hitFlash(b.x,b.y);se('hit');if(player.focus&&['interceptor','turret','midboss','boss'].includes(e.kind))chainTimer=Math.max(chainTimer,0.6);if(e.hp<=0)killEnemy(e);scene.remove(b.mesh);bullets.splice(i,1);break;}}}
      // enemy bullets
      for(let i=ebullets.length-1;i>=0;i--){const b=ebullets[i];if(!b)continue;b.age=(b.age||0)+dt;if(b.turn){const c=Math.cos(b.turn*dt),s=Math.sin(b.turn*dt);const ndx=b.dx*c-b.dy*s,ndy=b.dx*s+b.dy*c;b.dx=ndx;b.dy=ndy;}const px=b.x,py=b.y;b.x+=b.dx*dt;b.y+=b.dy*dt;b.trailT=(b.trailT||0)+dt;if(b.trailT>=0.22){b.trailT=0;const tm=makeSprite(b.type==='needle'?drawNeedle:drawOrb,22);tm.position.copy(V(px,py));tm.position.z=0;scene.add(tm);particles.push({mesh:tm,x:px,y:py,dx:0,dy:0,life:0.16,max:0.16});}b.mesh.position.copy(V(b.x,b.y));const pulse=1+0.12*Math.sin(b.age*10);b.mesh.scale.set((b.size||36)*pulse,(b.size||36)*pulse,1);if(b.type==='needle')b.mesh.rotation.z=Math.atan2(b.dy,b.dx)+Math.PI/2;if(b.y<-20||b.y>H+20||b.x<-20||b.x>W+20){scene.remove(b.mesh);ebullets.splice(i,1);continue;}
        if(player.alive&&player.inv<=0&&!debugInv){const d=Math.hypot(b.x-player.x,b.y-player.y);if(d<4+b.hitR){playerDie();scene.remove(b.mesh);ebullets.splice(i,1);continue;}if(!b.grazed&&d<4+b.hitR+14){b.grazed=true;graze++;addScore(50);hitFlash(b.x,b.y,'#33ccff');se('graze');}}}
      // pickups: gold fragments, auto-collect 20pt
      for(let i=pickups.length-1;i>=0;i--){const p=pickups[i];p.y-=60*dt;p.mesh.position.copy(V(p.x,p.y));if(p.y<-20){scene.remove(p.mesh);pickups.splice(i,1);continue;}if(player.alive&&Math.hypot(p.x-player.x,p.y-player.y)<20){addScore(20);se('pickup');scene.remove(p.mesh);pickups.splice(i,1);}}
      // particles
      for(let i=particles.length-1;i>=0;i--){const p=particles[i];p.life-=dt;if(p.life<=0){scene.remove(p.mesh);particles.splice(i,1);continue;}p.x+=p.dx*dt;p.y+=p.dy*dt;p.mesh.position.copy(V(p.x,p.y));if(p.grow){const k=1+(1-p.life/p.max)*(p.grow-1);p.mesh.scale.set(k*30,k*30,1);}}
      updateHUD();
    }
    if(state==='finish'){finishT+=dt;if(finishT>2.8){if(!breakthrough){score+=lives*5000+bombs*1000;}saveHi();showResult(!breakthrough);}}
  }
  if(shake>0){shake=Math.max(0,shake-rawDt*30);camera.position.x=(Math.random()-0.5)*shake;camera.position.y=(Math.random()-0.5)*shake;}else{camera.position.x=0;camera.position.y=0;}
  renderer.render(scene,camera);
}
requestAnimationFrame(loop);
