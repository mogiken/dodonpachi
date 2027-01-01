// Static timeline (idempotent). Built once by buildTimeline(); resetGame rebuilds it.
var timeline=[];
var noFire=false, midBonusActive=false, midBonusNext=0;
// Popcorn flight shapes. Each returns the Bezier path of wave member i; x is the wave's lane.
const SHAPES={
  dive:(x,i)=>[{x,y:680},{x:240+(x-240)*0.4,y:430},{x:240,y:-40}],
  fall:(x,i,n)=>[{x:x+(i-(n-1)/2)*44,y:680},{x:x+(i-(n-1)/2)*48,y:360},{x:x+(i-(n-1)/2)*60,y:-40}],
  arcL:()=>[{x:30,y:680},{x:110,y:250},{x:520,y:170}],
  arcR:()=>[{x:450,y:680},{x:370,y:250},{x:-40,y:170}],
  sideL:(x,i)=>[{x:-30,y:590},{x:330,y:540},{x:390,y:-40}],
  sideR:(x,i)=>[{x:510,y:590},{x:150,y:540},{x:90,y:-40}],
  hook:(x)=>[{x,y:680},{x,y:160},{x:x<240?-40:520,y:440}],
};
// gun: 'none' | 'aim' | 'tri' (3-way). Only every `every`-th member is armed.
function wave(t,shape,x,n,o={}){
  const interval=o.interval??0.13,every=o.every??3;
  for(let i=0;i<n;i++)timeline.push({t:t+i*interval,done:false,fn:()=>{const [p0,p1,p2]=SHAPES[shape](x,i,n);const armed=o.gun!=='none'&&i%every===0;spawnEnemy('small',p0.x,p0.y,o.hp??10,100,{path:{p0,p1,p2,dur:o.dur??3.6},gun:o.gun??'aim',shootAt:armed?stageT+(o.delay??0.9):null,shots:o.shots??1});}});
}
function buildTimeline(){
  timeline=[]; noFire=false; midBonusActive=false;
  const ev=(t,fn)=>timeline.push({t,fn,done:false});
  const turret=(t,x,o={})=>ev(t,()=>spawnEnemy('turret',x,680,360,800,{fireInterval:o.every??1.4,powerDrop:o.power,stopY:o.stopY}));
  const guard=(t,...xs)=>ev(t,()=>{for(const x of xs)spawnEnemy('interceptor',x,690,160,300,{});});
  const gunship=(t,x,o={})=>ev(t,()=>spawnEnemy('gunship',x,720,o.hp??1500,3000,{stopY:o.stopY??490,powerDrop:o.power}));
  const supply=(t,power)=>ev(t,()=>spawnEnemy('small',240,680,60,100,{owner:'supply',powerDrop:power,gun:'none'}));
  // 0-15 trial: dense but mostly unarmed popcorn, then the first turrets and gunship
  wave(1.2,'dive',240,8,{gun:'none'});
  wave(2.2,'arcL',0,7,{every:4});wave(2.8,'arcR',0,7,{every:4});
  wave(4.2,'fall',240,8,{interval:0,gun:'none',dur:3.4});
  wave(5.0,'sideL',0,9);turret(6,345);wave(6.6,'sideR',0,9);
  wave(8.0,'dive',90,8);wave(8.4,'dive',390,8);turret(10,135,{power:true});
  wave(9.8,'hook',330,7,{every:2});guard(11,70,410);
  wave(11.6,'fall',150,5,{interval:0});wave(12.4,'fall',330,5,{interval:0});
  gunship(12.6,240,{hp:1100});wave(13.6,'arcL',0,7,{every:4});
  // 15-32 pipe shore: crossing streams over turret banks, two gunships
  for(let i=0;i<9;i++){const t=15+i*1.8,left=i%2===0;wave(t,left?'sideL':'sideR',0,9,{gun:i%3===2?'tri':'aim'});wave(t+0.9,i%3===0?'fall':'dive',left?360:120,6,{interval:i%3===0?0:0.13});}
  for(let i=0;i<4;i++){const t=16+i*4;turret(t,i%2?135:345);}
  guard(18,90,390);guard(24,150,330);
  gunship(20,140);gunship(26.5,340);
  supply(26,true);supply(30,false);
  // 32-48 mid-boss: escorts stay light so the curtain reads; bonus waves follow the kill (run.js)
  ev(32,()=>{midActive=true;midT=0;banner('渡架','MID-BOSS');spawnEnemy('midboss',240,680,3600,5000,{part:'core'});spawnEnemy('midboss',120,680,1000,0,{part:'left'});spawnEnemy('midboss',360,680,1000,0,{part:'right'});});
  for(let i=0;i<4;i++){wave(34+i*3.2,'hook',i%2?420:60,6,{gun:'none'});wave(35.6+i*3.2,i%2?'arcL':'arcR',0,6,{gun:'none'});}
  ev(48,()=>{midBonusActive=false;});
  // 48-66 reservoir: guards in pairs, V sweeps, gunships overlapping the waves
  for(let i=0;i<10;i++){const t=48.2+i*1.7,k=i%4;wave(t,['arcL','arcR','fall','sideL'][k],240,k===2?7:9,{interval:k===2?0:0.13,gun:i%3===0?'tri':'aim',shots:i%2+1});wave(t+0.8,k<2?'dive':'hook',i%2?100:380,6);}
  for(let i=0;i<4;i++)guard(49+i*4,60,420);
  turret(54,240,{power:true});turret(58,100);turret(62,380);
  gunship(51,130);gunship(57,350);gunship(62.5,240,{hp:1800});
  // 66-86 flood: turret ladder plus double gunships
  for(let i=0;i<12;i++){const t=66+i*1.6,left=i%2===0;wave(t,left?'sideL':'sideR',0,10,{gun:i%4===3?'tri':'aim',shots:1+(i%3===0?1:0)});wave(t+0.7,['dive','fall','hook'][i%3],left?380:100,7,{interval:i%3===1?0:0.12});}
  for(let i=0;i<4;i++){const t=66+i*5,side=[135,345,345,135][i];turret(t,side,{power:i===2});}
  guard(69,240);guard(74,60,420);guard(81,150,330);
  gunship(68,340);gunship(73,120);gunship(79,130,{stopY:500});gunship(80,350,{stopY:470});
  // 86-96 final rush
  for(let i=0;i<8;i++){const t=86+i*0.8,left=i%2===0;wave(t,left?'arcL':'arcR',0,9,{gun:i%2?'tri':'aim'});wave(t+0.4,left?'sideR':'sideL',0,7);}
  gunship(86.5,120,{hp:1200});gunship(87,360,{hp:1200});turret(88,240);guard(90,60,420);
  wave(92.6,'fall',240,9,{interval:0,gun:'none',dur:3.2});wave(93.2,'dive',120,8,{gun:'none',dur:2.8});wave(93.2,'dive',360,8,{gun:'none',dur:2.8});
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
