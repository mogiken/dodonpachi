// Static timeline (idempotent). Built once by buildTimeline(); resetGame rebuilds it.
var timeline=[];
var noFire=false, midBonusActive=false, midBonusNext=0;
function buildTimeline(){
  timeline=[]; noFire=false; midBonusActive=false;
  const ev=(t,fn)=>timeline.push({t,fn,done:false});
  const formation=(t,x0,y0,dx,dy,n,opts={})=>{for(let i=0;i<n;i++)ev(t+i*(opts.interval||0.2),()=>{spawnEnemy('small',x0+dx*i,y0+dy*i,10,100,{path:{p0:{x:x0+dx*i,y:y0+dy*i},p1:{x:x0+dx*i+(opts.curve||0),y:400},p2:{x:240,y:-40},dur:opts.dur||3.2},shootAt:opts.shootAt||t+1.2});});};
  // 0-15 trial
  ev(1.2,()=>{const offs=[0,-70,70,-70,70,-70,70,0];offs.forEach((dx,i)=>spawnEnemy('small',240+dx,680,10,100,{path:{p0:{x:240+dx,y:680},p1:{x:240+dx*0.4,y:450},p2:{x:240,y:-40},dur:2.5},shootAt:2.0}));});
  ev(3.3,()=>{for(let i=0;i<5;i++)spawnEnemy('small',60+i*24,680,10,100,{path:{p0:{x:60+i*24,y:680},p1:{x:120,y:420},p2:{x:240,y:-40},dur:3.5},shootAt:3.8});});
  ev(3.3,()=>{for(let i=0;i<5;i++)spawnEnemy('small',420-i*24,680,10,100,{path:{p0:{x:420-i*24,y:680},p1:{x:360,y:420},p2:{x:240,y:-40},dur:3.5},shootAt:3.8});});
  formation(5.5,120,680,36,0,6,{dur:3.0,curve:80,shootAt:6.7});
  ev(6,()=>spawnEnemy('turret',345,680,240,800,{fireInterval:1.2}));
  ev(10,()=>spawnEnemy('turret',135,680,240,800,{fireInterval:1.2,powerDrop:true}));
  ev(26,()=>spawnEnemy('small',240,680,30,100,{owner:'supply',powerDrop:true}));
  formation(10.5,60,680,40,0,6,{dur:3.0,curve:60});
  // 15-32 pipe shore
  for(let i=0;i<4;i++){const t=15+i*4,dir=i%2?1:-1;ev(t,()=>{for(let j=0;j<6;j++)spawnEnemy('small',dir>0?60:420,680,10,100,{path:{p0:{x:dir>0?60:420,y:680},p1:{x:dir>0?200:280,y:420},p2:{x:240,y:-40},dur:3.2},shootAt:t+1.2});});ev(t+2,()=>spawnEnemy('turret',dir>0?345:135,680,240,800,{fireInterval:1.2}));}
  ev(30,()=>spawnEnemy('small',240,680,30,100,{owner:'supply'}));
  // mid-boss 32-48
  ev(32,()=>{midActive=true;midT=0;banner('渡架','MID-BOSS');spawnEnemy('midboss',240,680,1800,5000,{part:'core'});spawnEnemy('midboss',120,680,650,0,{part:'left'});spawnEnemy('midboss',360,680,650,0,{part:'right'});});
  ev(48,()=>{midBonusActive=false;});
  // 48-66 reservoir
  for(let i=0;i<3;i++){const t=48+i*6;ev(t,()=>{spawnEnemy('interceptor',60,680,140,300,{});spawnEnemy('interceptor',420,680,140,300,{});});formation(t+2,240,680,0,-30,7,{dur:3.0});}
  ev(54,()=>spawnEnemy('turret',240,680,240,800,{fireInterval:1.2,powerDrop:true}));
  // 66-86 flood
  for(let i=0;i<4;i++){const t=66+i*5,side=[135,345,345,135][i];ev(t,()=>spawnEnemy('turret',side,680,240,800,{fireInterval:1.2,powerDrop:i===2}));formation(t,side===135?60:420,680,36,0,8,{dur:3.2,curve:60});if(i>=2)ev(t+1,()=>spawnEnemy('interceptor',240,680,140,300,{}));}
  // 86-96 final
  for(let i=0;i<4;i++){const t=86+i*2,dir=i%2?1:-1;ev(t,()=>{for(let j=0;j<8;j++)spawnEnemy('small',dir>0?60:420,680,10,100,{path:{p0:{x:dir>0?60:420,y:680},p1:{x:dir>0?180:300,y:420},p2:{x:240,y:-40},dur:3.2},shootAt:t+1.2});});}
  ev(94,()=>{noFire=true;enemies.forEach(e=>e.shootAt=null);});
  for(const t of [15,32,48,66,86])ev(t,()=>scoreSectionReset());
  ev(18,()=>beeTriggers.push({x:135,hitT:0,done:false}));
  ev(55,()=>beeTriggers.push({x:345,hitT:0,done:false}));
  ev(80,()=>beeTriggers.push({x:240,hitT:0,done:false}));
  ev(96,()=>{clearEntities();scoreSectionReset();banner('防潮門','GATE');});
  ev(100,()=>{startBoss();});
  timeline.sort((a,b)=>a.t-b.t);
}
buildTimeline();
