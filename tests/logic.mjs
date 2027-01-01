import fs from 'node:fs';
import vm from 'node:vm';
import zlib from 'node:zlib';
const root = new URL('..', import.meta.url).pathname.replace(/^\//,'').replace(/%20/g,' ');
const files = ['src/score.js','src/stage1.js','src/combat.js','src/enemies.js','src/boss.js'];
const _elCache = new Map();
const dummyEl = (id='') => { if (_elCache.has(id)) return _elCache.get(id); const classes = new Set(); const el = { textContent:'', dataset:{}, style:{}, _t:null, offsetWidth:0, querySelector:()=>({innerHTML:'',textContent:''}), classList:{ toggle:(n,f)=>{ f?classes.add(n):classes.delete(n); }, add:n=>classes.add(n), remove:n=>classes.delete(n), contains:n=>classes.has(n) } }; _elCache.set(id, el); return el; };
const ctx = {
  console, Math, JSON, setTimeout, clearTimeout, setInterval, clearInterval,
  document: { getElementById: (id) => dummyEl(id), body: { classList: { remove(){}, add(){} } }, createElement: () => ({ width:0, height:0, getContext: () => ({}) }) },
  localStorage: { getItem: () => null, setItem: () => {} },
  window: {}, devicePixelRatio: 1,
};
ctx.window = ctx; // window === global-ish
ctx.$ = id => dummyEl(id);
ctx.scene = { add(){}, remove(){} };
ctx.V = () => ({});
ctx.clamp = (v,a,b) => Math.max(a, Math.min(b, v));
ctx.makeSprite = () => ({ position: { copy(){}, set(){} }, scale: { x:1, y:1, z:1, set(a,b,c){this.x=a;this.y=b;this.z=c;} } });
ctx.makeKeyedSprite = () => ({ position: { copy(){}, set(){} }, scale: { x:1, y:1, z:1, set(a,b,c){this.x=a;this.y=b;this.z=c;} } });
ctx.blenderSprite = () => ({ position: { x:0, y:0, z:0, copy(){}, set(a,b,c){this.x=a;this.y=b;this.z=c;} }, scale: { x:460, y:460, z:1, set(a,b,c){this.x=a;this.y=b;this.z=c;} }, material: { color: { setScalar(){} }, clone(){ return { color: { setScalar(){} } }; } } });
ctx.se = () => {}; ctx.banner = () => {}; ctx.audio = () => {}; ctx.startBGM = () => {}; ctx.stopBGM = () => {}; ctx.bgmTick = () => {};
ctx.spritePool = []; ctx.texKeyCache = new Map();
const dummySprite = () => ({ position: { x:0, y:0, z:0, copy(){}, set(a,b,c){this.x=a;this.y=b;this.z=c;} }, scale: { x:1, y:1, z:1, set(a,b,c){this.x=a;this.y=b;this.z=c;} }, rotation: { z: 0 }, visible: true, material: null, renderOrder: 0, userData: { _pooled: false } });
// Faithful mirror of src/render.js acquire/release (incl. _pooled idempotency)
ctx.acquireSprite = (mat, sx, sy, z, ro) => { const m = ctx.spritePool.length ? ctx.spritePool.pop() : dummySprite(); m.material = mat; m.renderOrder = ro; m.visible = true; m.userData._pooled = false; return m; };
ctx.releaseSprite = (m) => { if (!m || m.userData._pooled) return; m.userData._pooled = true; m.visible = false; if (ctx.spritePool.length < 600) ctx.spritePool.push(m); };
ctx.spriteMat = () => ({}); ctx.spriteMatAdditive = () => ({}); ctx.tex = () => ({}); ctx.keyedTex = () => ({});
for (const n of ['drawPlayer','drawSmall','drawTurret','drawInterceptor','drawBoss','drawMid','drawOrb','drawNeedle','drawBullet','drawPickup','drawOrbBlue','drawRing','drawBig','drawBee']) ctx[n] = () => {};
// state vars mirroring src/render.js line 57
ctx.state='title'; ctx.paused=false; ctx.stageT=0; ctx.time=0; ctx.score=0; ctx.chain=0; ctx.chainTimer=0;
ctx.maxChain=0; ctx.mult=1; ctx.graze=0; ctx.kills=0; ctx.deaths=0; ctx.lives=3; ctx.bombs=2; ctx.maxBombs=3;
ctx.shotT=0; ctx.shake=0; ctx.finishT=0; ctx.warningT=0; ctx.bossPhase=0; ctx.bossPhaseT=0; ctx.bossTrans=0;
ctx.bossActive=false; ctx.midActive=false; ctx.midT=0; ctx.sectionStart=0; ctx.debugInv=false; ctx.warned=false;
ctx.bombCd=0; ctx.breakthrough=false; ctx.bgmTimer=null; ctx.hitStopT=0; ctx.midBonusActive=false; ctx.midBonusNext=0;
ctx.powerLv=1; ctx.laserHitY=640; ctx.laserActive=false; ctx.optionMeshes=[]; ctx.optionOffsets=[{dx:-34,dy:-6},{dx:34,dy:-6}]; ctx.laserOuter=null; ctx.laserInner=null; ctx.laserFlare=null; ctx.paused=false;
ctx.finishSlowT=0; ctx.finishExplodeN=0; ctx.finishNextExp=0; ctx.finishFlashDone=false; ctx.p1GuideT=0; ctx.p1GuideC=0;
ctx.drawStar=()=>{}; ctx.setEnemyVariant=()=>{};
ctx.player = { x:240, y:-40, alive:true, inv:0, respawn:0, focus:false, mesh:null, hitRing:null, hitCore:null };
ctx.W = 480; ctx.H = 640;
vm.createContext(ctx);
for (const f of files) vm.runInContext(fs.readFileSync(root + f, 'utf8'), ctx, { filename: f });

let fails = 0;
const check = (name, cond) => { console.log((cond ? 'PASS' : 'FAIL') + ' ' + name); if (!cond) fails++; };

// 1. score boundaries: mult applies, section reset clears chain/mult
ctx.score = 0; ctx.mult = 3; ctx.chain = 7; ctx.chainTimer = 1.0;
ctx.addScore(100);
check('addScore applies mult (100*3=300)', ctx.score === 300);
ctx.scoreSectionReset();
check('scoreSectionReset clears chain/mult', ctx.chain === 0 && ctx.chainTimer === 0 && ctx.mult === 1);

// 2. timeline: section resets registered exactly once at 15/32/48/66/86, plus 96 gate
const resetTimes = ctx.timeline.filter(e => [15,32,48,66,86].includes(e.t) && e.fn.toString().includes('scoreSectionReset')).length;
check('timeline has 5 section-reset events', resetTimes === 5);
check('timeline has gate event at 96', ctx.timeline.some(e => e.t === 96));
check('timeline has boss event at 100', ctx.timeline.some(e => e.t === 100));
check('timeline non-empty and sorted-ish (min t >= 1.2)', ctx.timeline.length > 20 && Math.min(...ctx.timeline.map(e => e.t)) >= 1.2);
// firing events up to 15.1 triggers exactly one section reset (t=15)
let resetCalls = 0; const origReset = ctx.scoreSectionReset;
ctx.scoreSectionReset = () => { resetCalls++; origReset(); };
ctx.timeline.forEach(e => { if (!e.done && e.t <= 15.1) { e.done = true; try { e.fn(); } catch(err) {} } });
check('firing timeline to 15.1 triggers exactly 1 section reset', resetCalls === 1);
ctx.scoreSectionReset = origReset;

// 3. bomb hold = 1 activation (second immediate call blocked by bombCd)
ctx.resetGame(); ctx.state = 'stage'; ctx.bombs = 2; ctx.bombCd = 0; ctx.player.alive = true; ctx.player.inv = 0;
ctx.doBomb();
check('doBomb consumes 1 bomb', ctx.bombs === 1);
ctx.doBomb();
check('doBomb hold (immediate 2nd) blocked by cooldown', ctx.bombs === 1);

// 4. lives 3 -> 2 -> 1 -> gameover
ctx.resetGame(); ctx.state = 'stage'; ctx.player.inv = 0; ctx.player.alive = true;
ctx.playerDie();
check('playerDie lives 3->2', ctx.lives === 2 && ctx.state === 'stage');
ctx.player.inv = 0; ctx.player.alive = true; ctx.playerDie();
check('playerDie lives 2->1', ctx.lives === 1);
ctx.player.inv = 0; ctx.player.alive = true; ctx.playerDie();
check('playerDie lives 1->0 => result screen', ctx.lives === 0 && ctx.state === 'result');

// 4b. easy auto bomb
const _diff=ctx.difficulty; ctx.resetGame(); ctx.state='stage'; ctx.difficulty='easy'; ctx.lives=3; ctx.bombs=1; ctx.bombCd=0; ctx.player.inv=0; ctx.player.alive=true;
ctx.playerDie();
check('easy auto bomb keeps lives and uses one bomb', ctx.lives===3 && ctx.bombs===0 && ctx.player.alive===true);
ctx.player.inv=0; ctx.player.alive=true; ctx.playerDie();
check('easy with bombs=0 loses a life', ctx.lives===2);
ctx.difficulty=_diff; ctx.resetGame();

// 5. simultaneous kills: two smalls killed, kills/chain increment
ctx.resetGame(); ctx.state = 'stage';
const e1 = ctx.spawnEnemy('small', 100, 300, 10, 100, {});
const e2 = ctx.spawnEnemy('small', 200, 300, 10, 100, {});
ctx.killEnemy(e1); ctx.killEnemy(e2);
check('simultaneous kills counted (kills=2, chain=2)', ctx.kills === 2 && ctx.chain === 2);
check('killed enemies marked dead', e1.dead && e2.dead);

// 6. reset clears entities/timers and restores defaults
ctx.resetGame();
check('resetGame clears entities', ctx.bullets.length === 0 && ctx.ebullets.length === 0 && ctx.enemies.length === 0 && ctx.pickups.length === 0);
check('resetGame restores lives=3 bombs=2 stageT=0 score=0', ctx.lives === 3 && ctx.bombs === 2 && ctx.stageT === 0 && ctx.score === 0);
check('resetGame re-arms timeline', ctx.timeline.every(e => e.done === false));

// 7. Phase A: timeline idempotent after firing all events; resetGame x10 stable
ctx.resetGame();
const len0 = ctx.timeline.length;
let firedErrors = 0;
ctx.timeline.forEach(e => { if (!e.done) { e.done = true; try { e.fn(); } catch(err) { firedErrors++; } } });
check('timeline length stable after firing all events', ctx.timeline.length === len0);
check('timeline sorted ascending', ctx.timeline.every((e, i) => i === 0 || ctx.timeline[i - 1].t <= e.t));
check('all timeline events fire without error', firedErrors === 0);
let stable = true;
for (let i = 0; i < 10; i++) { ctx.resetGame(); if (ctx.timeline.length !== len0) stable = false; }
check('resetGame x10 gives identical timeline.length', stable);
check('resetGame clears hitStopT', ctx.hitStopT === 0);
const eFlash = ctx.spawnEnemy('small', 100, 300, 10, 100, {});
check('spawned enemy has flashT 0', eFlash.flashT === 0);
ctx.hitStopT = 0.05; ctx.resetGame();
check('resetGame resets hitStopT to 0', ctx.hitStopT === 0);

// 8. sprite pool idempotency (mirrors src/render.js _pooled guard)
const renderSrc = fs.readFileSync(root + 'src/render.js', 'utf8');
check('render.js releaseSprite has _pooled guard', renderSrc.includes('m.userData._pooled') && renderSrc.includes('if(!m||m.userData._pooled)return'));
const runSrc = fs.readFileSync(root + 'src/run.js', 'utf8');
const enemiesSrc = fs.readFileSync(root + 'src/enemies.js', 'utf8');
const combatSrc = fs.readFileSync(root + 'src/combat.js', 'utf8');
const bossSrc = fs.readFileSync(root + 'src/boss.js', 'utf8');
check('run.js dead-enemy splice handles mesh===null (both branches)', (runSrc.match(/!e\.mesh\|\|e\.mesh!==finishBossMesh/g)||[]).length===2);
ctx.spritePool.length = 0;
const pm = ctx.acquireSprite({}, 10, 10, 1, 1);
ctx.releaseSprite(pm); ctx.releaseSprite(pm);
check('double release does not duplicate pool push', ctx.spritePool.length === 1 && ctx.spritePool[0] === pm);
const pm2 = ctx.acquireSprite({}, 10, 10, 1, 1);
check('re-acquire clears _pooled and pops pool', pm2 === pm && pm2.userData._pooled === false && ctx.spritePool.length === 0);

// 9. Phase B: powerLv fire patterns, power pickup, laser frontmost hit, downgrade
ctx.resetGame(); ctx.player.alive=true; ctx.player.focus=false; ctx.player.x=240; ctx.player.y=100;
ctx.powerLv=1; ctx.bullets.length=0; ctx.fire();
check('Lv1 fires 3 bullets dmg 10', ctx.bullets.length===3 && ctx.bullets.every(b=>b.dmg===10));
ctx.powerLv=2; ctx.bullets.length=0; ctx.fire();
check('Lv2 fires 5 bullets dmg 9', ctx.bullets.length===5 && ctx.bullets.every(b=>b.dmg===9));
ctx.powerLv=3; ctx.bullets.length=0; ctx.fire();
check('Lv3 fires 5 + 2 bit vulcan = 7', ctx.bullets.length===7);
ctx.powerLv=4; ctx.bullets.length=0; ctx.fire();
check('Lv4 fires 7 + 4 bit vulcan = 11', ctx.bullets.length===11);
ctx.powerLv=4; ctx.score=0; ctx.mult=1; ctx.spawnPowerPickup(240,100);
check('power pickup spawned with kind power', ctx.pickups.some(p=>p.kind==='power'));
ctx.powerLv=3; ctx.pickups.length=0; ctx.spawnPowerPickup(240,100);
const pp=ctx.pickups[0]; ctx.player.x=pp.x; ctx.player.y=pp.y;
ctx.collectPickup(pp);
check('power pickup raises Lv3->4', ctx.powerLv===4);
ctx.powerLv=4; ctx.score=0; ctx.mult=1; ctx.spawnPowerPickup(240,100);
const pp2=ctx.pickups[ctx.pickups.length-1];
ctx.collectPickup(pp2);
check('power pickup at Lv4 gives 2000 score', ctx.score===2000 && ctx.powerLv===4);
ctx.resetGame(); ctx.pickups.length=0;
const dropE=ctx.spawnEnemy('turret',240,300,10,100,{powerDrop:true});
ctx.killEnemy(dropE);
check('killing powerDrop enemy spawns power pickup', ctx.pickups.some(p=>p.kind==='power'));
ctx.resetGame(); ctx.powerLv=3; ctx.player.inv=0; ctx.player.alive=true; ctx.playerDie();
check('playerDie downgrades powerLv 3->2', ctx.powerLv===2);
ctx.resetGame();
check('resetGame resets powerLv to 1', ctx.powerLv===1);
// laser: frontmost only, width r+9, damage 22+powerLv*3
ctx.resetGame(); ctx.player.alive=true; ctx.player.focus=true; ctx.player.x=240; ctx.player.y=100; ctx.powerLv=2;
const far=ctx.spawnEnemy('small',240,400,1000,100,{}); const near=ctx.spawnEnemy('small',240,200,1000,100,{});
const out=ctx.spawnEnemy('small',400,200,1000,100,{});
const nearHp=near.hp; ctx.laserTick();
check('laser hits frontmost only', near.hp===nearHp-(22+2*3) && far.hp===1000 && out.hp===1000);
check('laserHitY = near.y - r*0.5', ctx.laserHitY===near.y-near.r*0.5);
ctx.player.focus=false; ctx.laserTick();
check('laser inactive when not focus', ctx.laserHitY===640 && ctx.laserActive===false);
ctx.powerLv=4; ctx.bullets.length=0; ctx.fire();
check('Lv4 bit vulcan straight (dx=0, dy=920)', ctx.bullets.slice(7).every(b=>b.dx===0 && b.dy===920));
check('Lv4 main speed 920', ctx.bullets.slice(0,7).every(b=>Math.abs(Math.hypot(b.dx,b.dy)-920)<1));
check('timeline powerDrop at 10/26/54/76', [10,26,54,76].every(t=>ctx.timeline.some(e=>e.t===t && e.fn.toString().includes('powerDrop'))));
ctx.hideLaserAndOptions(); check('hideLaserAndOptions resets laserActive and laserHitY', ctx.laserActive===false && ctx.laserHitY===640);
// visibility order: updateOptions then updateLaserVisual (run.js order) must keep options visible when non-focus
ctx.state='stage'; ctx.paused=false; ctx.player.alive=true; ctx.player.focus=false;
ctx.optionMeshes=[dummySprite(), dummySprite()];
ctx.laserOuter=dummySprite(); ctx.laserInner=dummySprite(); ctx.laserFlare=dummySprite();
ctx.updateOptions(); ctx.updateLaserVisual();
check('non-focus: options stay visible after updateLaserVisual', ctx.optionMeshes.every(m=>m.visible===true));
check('non-focus: laser hidden, laserHitY reset', ctx.laserOuter.visible===false && ctx.laserHitY===640);
ctx.player.focus=true; ctx.laserActive=true; ctx.laserHitY=300;
ctx.updateOptions(); ctx.updateLaserVisual();
check('focus: laser visible and options visible', ctx.laserOuter.visible===true && ctx.optionMeshes.every(m=>m.visible===true));
ctx.hideLaserAndOptions(); check('hideLaserAndOptions hides options too', ctx.optionMeshes.every(m=>m.visible===false));

// 10. Phase C: star items, gravity/magnet, bullet-clear conversion, popups, Phase 2 guide, finish sequence
ctx.resetGame(); ctx.state='stage'; ctx.player.alive=true; ctx.player.inv=0; ctx.player.x=240; ctx.player.y=100; ctx.mult=1; ctx.stars.length=0;
ctx.spawnStars(240,300,3);
check('spawnStars creates 3 small stars scattered ±42 with radial velocity', ctx.stars.length===3 && ctx.stars.every(s=>!s.big && Math.abs(s.x-240)<=42 && Math.abs(s.y-300)<=42 && s.dx>=-160 && s.dx<=160 && s.dy>=40 && s.dy<=180));
ctx.player.alive=false; const gs=ctx.stars[0]; gs.x=240; gs.y=400; gs.dx=0; gs.dy=60;
ctx.updateStars(1);
check('star gravity clamps terminal velocity at -110', Math.abs(gs.dy-(-110))<1e-6);
gs.dy=60; gs.y=400; ctx.updateStars(0.1);
check('star gravity dy -= 260*dt before terminal clamp', Math.abs(gs.dy-34)<1e-6);
// magnet conditions
ctx.resetGame(); ctx.state='stage'; ctx.player.alive=true; ctx.player.inv=0; ctx.player.x=240; ctx.player.y=100; ctx.stars.length=0;
ctx.spawnStars(340,100,1); const ms=ctx.stars[0]; ms.x=340; ms.y=100; ms.dx=0; ms.dy=0; ctx.updateStars(0.1);
check('magnet within 180px homes at 520px/s', Math.abs(ms.x-(340-52))<1e-6 && Math.abs(ms.y-100)<1e-6);
ctx.resetGame(); ctx.state='stage'; ctx.player.alive=true; ctx.player.inv=0; ctx.player.x=240; ctx.player.y=100; ctx.stars.length=0;
ctx.spawnStars(460,100,1); const ns=ctx.stars[0]; ns.x=460; ns.y=100; ns.dx=0; ns.dy=60; ctx.updateStars(0.1);
check('no magnet beyond 180px: falls under gravity', Math.abs(ns.x-460)<1e-6 && Math.abs(ns.dy-34)<1e-6);
ctx.resetGame(); ctx.state='stage'; ctx.player.alive=true; ctx.player.inv=0; ctx.player.x=240; ctx.player.y=470; ctx.stars.length=0;
ctx.spawnStars(460,470,1); const ys=ctx.stars[0]; ys.x=460; ys.y=470; ys.dx=0; ys.dy=0; ctx.updateStars(0.1);
check('magnet when player.y > 460', Math.abs(ys.x-(460-52))<1e-6);
ctx.resetGame(); ctx.state='finish'; ctx.player.alive=true; ctx.player.inv=0; ctx.player.x=240; ctx.player.y=100; ctx.stars.length=0;
ctx.spawnStars(460,100,1); const fsStar=ctx.stars[0]; fsStar.x=460; fsStar.y=100; fsStar.dx=0; fsStar.dy=0; ctx.updateStars(0.1);
check('magnet in finish state', Math.abs(fsStar.x-(460-52))<1e-6);
ctx.resetGame(); ctx.state='stage'; ctx.player.alive=true; ctx.player.inv=1.5; ctx.player.x=240; ctx.player.y=100; ctx.stars.length=0;
ctx.spawnStars(460,100,1); const is=ctx.stars[0]; is.x=460; is.y=100; is.dx=0; is.dy=0; ctx.updateStars(0.1);
check('magnet during bomb invincibility (inv>0)', Math.abs(is.x-(460-52))<1e-6);
// collect + score + popups
ctx.resetGame(); ctx.state='stage'; ctx.player.alive=true; ctx.player.x=240; ctx.player.y=100; ctx.player.inv=0; ctx.score=0; ctx.mult=2; ctx.stars.length=0;
for(const p of ctx.fxPopups)p.active=false;
ctx.spawnStars(250,100,1); const cs=ctx.stars[0]; cs.x=250; cs.y=100; ctx.updateStars(1/60);
check('small star collect within 24px gives 50*mult', ctx.score===100 && ctx.stars.length===0);
ctx.score=0; ctx.mult=2; ctx.spawnStars(250,100,1,true); const cb=ctx.stars[0]; cb.x=250; cb.y=100; ctx.updateStars(1/60);
check('big star collect gives 200*mult and popup', ctx.score===400 && ctx.fxPopups.some(p=>p.active && p.text==='+400'));
check('fx popup pool capped at 30', ctx.fxPopups.length===30);
for(let i=0;i<40;i++)ctx.popScore(100,100,'+'+i);
check('popScore recycles pool (never exceeds 30)', ctx.fxPopups.length===30 && ctx.fxPopups.filter(p=>p.active).length===30);
ctx.updateFx(1.0);
check('fx popups expire after life', ctx.fxPopups.every(p=>!p.active));
// drops per enemy kind
ctx.resetGame(); ctx.state='stage'; ctx.stars.length=0;
const sm=ctx.spawnEnemy('small',50,300,10,100,{}); ctx.killEnemy(sm);
check('small kill drops 2 stars', ctx.stars.length===2);
ctx.resetGame(); ctx.state='stage'; ctx.stars.length=0;
const it=ctx.spawnEnemy('interceptor',50,300,10,300,{}); ctx.killEnemy(it);
check('interceptor kill drops 6 stars', ctx.stars.length===6);
ctx.resetGame(); ctx.state='stage'; ctx.mult=1; ctx.stars.length=0;
const mc=ctx.spawnEnemy('midboss',240,470,10,5000,{part:'core'}); ctx.killEnemy(mc);
check('midboss core kill drops 24 stars + 1 big star', ctx.stars.length===25 && ctx.stars.some(s=>s.big) && mc.wreckT===1.2);
// bullet-clear -> stars
ctx.resetGame(); ctx.state='stage'; ctx.player.alive=true; ctx.player.x=240; ctx.player.y=100; ctx.bombs=2; ctx.bombCd=0; ctx.bossTrans=0; ctx.stars.length=0;
ctx.spawnEBullet(300,300,0,-100); ctx.spawnEBullet(320,320,0,-100); ctx.spawnEBullet(130,200,0,-100);
ctx.doBomb();
check('bomb clears enemy bullets into stars 1:1 (scattered ±42)', ctx.ebullets.length===0 && ctx.stars.length===3 && ctx.stars.some(s=>Math.abs(s.x-300)<=42&&Math.abs(s.y-300)<=42) && ctx.stars.some(s=>Math.abs(s.x-130)<=42&&Math.abs(s.y-200)<=42));
ctx.resetGame(); ctx.state='stage'; ctx.stars.length=0; ctx.ebullets.length=0;
const tur=ctx.spawnEnemy('turret',200,300,10,800,{});
ctx.spawnEBullet(200,290,0,-100,'orb',tur); ctx.spawnEBullet(210,290,0,-100,'orb',tur); ctx.spawnEBullet(220,290,0,-100,'orb',null);
ctx.killEnemy(tur);
check('turret kill converts owned bullets to stars (+8 drop)', ctx.ebullets.length===1 && ctx.stars.length===10);
ctx.resetGame(); ctx.state='stage'; ctx.stars.length=0; ctx.ebullets.length=0;
const mp=ctx.spawnEnemy('midboss',120,470,650,0,{part:'left'});
ctx.spawnEBullet(120,460,0,-100,'orb',mp);
ctx.killEnemy(mp);
check('part destruction converts owned bullets to stars', ctx.ebullets.length===0 && ctx.stars.length===1);
ctx.resetGame(); ctx.state='stage'; ctx.stars.length=0; ctx.ebullets.length=0; ctx.bossActive=true; ctx.bossPhase=0;
const pc=ctx.spawnEnemy('boss',240,470,3200,20000,{part:'core'});
ctx.spawnEBullet(100,400,0,-100,'orb',null); ctx.spawnEBullet(120,400,0,-100,'orb',null);
ctx.advanceBossPhase();
check('advanceBossPhase converts bullets and drops 32 stars', ctx.ebullets.length===0 && ctx.stars.length===34 && ctx.bossPhase===1 && ctx.p1GuideT===0);
// Phase 2 warning guide via p1WarnRow
ctx.resetGame(); ctx.state='boss'; ctx.bossActive=true; ctx.bossPhase=1; ctx.bossPhaseT=0.79; ctx.p1GuideT=0; ctx.p1GuideC=0;
const gc=ctx.spawnEnemy('boss',240,470,3600,0,{part:'core'}); gc.entered=true; gc.y=470; gc.lastFire=0;
ctx.enemyUpdate(gc,0.02);
check('Phase2 p1WarnRow sets 0.7s guide at next safe center c=210', ctx.p1GuideT>0.69 && ctx.p1GuideT<=0.7 && ctx.p1GuideC===210);
ctx.updateFx(0.7);
check('Phase2 guide expires after 0.7s', ctx.p1GuideT===0);
// finish sequence
ctx.resetGame(); ctx.state='boss'; ctx.bossActive=true; ctx.bossPhase=2; ctx.player.alive=true; ctx.score=0; ctx.lives=3; ctx.bombs=2; ctx.breakthrough=false; ctx.stars.length=0; ctx.ebullets.length=0; ctx.bullets.length=0; ctx.particles.length=0;
const bc=ctx.spawnEnemy('boss',240,470,10,20000,{part:'core'});
for(let i=0;i<5;i++)ctx.spawnEBullet(100+i*20,400,0,-100,'orb',bc);
ctx.spawnBullet(240,200,0,900,10,false); ctx.spawnBullet(230,200,0,900,10,false);
let dieHeavy=0; const origSe=ctx.se; ctx.se=(n)=>{if(n==='dieHeavy')dieHeavy++;};
ctx.killEnemy(bc);
check('final boss kill enters finish and converts bullets/ebullets to stars', ctx.state==='finish' && ctx.bullets.length===0 && ctx.ebullets.length===0 && ctx.stars.length===38);
check('final boss kill drops a big star', ctx.stars.some(s=>s.big));
check('finishSlowT=0.8 set on finish entry', ctx.finishSlowT===0.8);
check('boss core mesh retained for sink animation', !!ctx.finishBossMesh);
const baseScale=ctx.finishBossMesh.scale.x;
for(let i=0;i<Math.round(1.7*60);i++)ctx.updateFinish(1/60);
check('12 chain explosions with dieHeavy and shake=4 by 1.7s', ctx.finishExplodeN===12 && dieHeavy===13 && ctx.shake>=4); // +1: final core kill now also plays dieHeavy (M1)
for(let i=0;i<Math.round((2.1-1.7)*60)+2;i++)ctx.updateFinish(1/60);
check('2.0s flash triggers big shockwave once', ctx.finishFlashDone===true && ctx.particles.some(p=>p.baseScale===90));
for(let i=0;i<Math.round((2.85-2.1)*60)+6;i++)ctx.updateFinish(1/60);
check('finishT>2.8 transitions to result', ctx.state==='result' && ctx.finishT>2.8);
check('boss mesh shrunk and sunk during finish', ctx.finishBossMesh.scale.x<baseScale && ctx.finishBossMesh.position.y < (470-640/2) - 100);
ctx.se=origSe;
ctx.finishSlowT=0.5; ctx.finishExplodeN=5; ctx.finishFlashDone=true; ctx.p1GuideT=0.7; ctx.p1GuideC=210; ctx.finishBossMesh={}; ctx.stars.push({mesh:null,x:1,y:1,dx:0,dy:0}); ctx.fxPopups[0].active=true;
ctx.resetGame();
check('resetGame clears Phase C state (finish/guide/stars/popups/boss mesh)', ctx.finishSlowT===0 && ctx.finishT===0 && ctx.finishExplodeN===0 && ctx.finishFlashDone===false && ctx.p1GuideT===0 && ctx.finishBossMesh===null && ctx.stars.length===0 && ctx.fxPopups.every(p=>!p.active));

// Phase D: bullet types / hidden bee
ctx.resetGame(); ctx.state='stage'; ctx.ebullets.length=0; ctx.pickups.length=0;
ctx.spawnEBullet(100,400,0,-100,'orb',null); ctx.spawnEBullet(100,400,0,-100,'orb_blue',null); ctx.spawnEBullet(100,400,0,-100,'needle',null); ctx.spawnEBullet(100,400,0,-100,'ring',null); ctx.spawnEBullet(100,400,0,-100,'big',null);
check('PhaseD 5 bullet types spawn with distinct hit radii', ctx.ebullets.length===5 && ctx.ebullets[0].hitR===4 && ctx.ebullets[1].hitR===4 && ctx.ebullets[2].hitR===3 && ctx.ebullets[3].hitR===4.5 && ctx.ebullets[4].hitR===6);
const s0=ctx.score, c0=ctx.chain; ctx.collectPickup({kind:'bee',x:240,y:200});
check('PhaseD bee collect gives +10000*mult and chain+15', ctx.score===s0+10000*ctx.mult && ctx.chain===c0+15);
ctx.resetGame(); ctx.state='stage'; ctx.player.alive=true; ctx.player.focus=true; ctx.player.x=135; ctx.player.y=200; ctx.beeTriggers.push({x:135,hitT:0,done:false}); ctx.pickups.length=0;
for(let i=0;i<5;i++)ctx.laserTick();
check('PhaseD laser held 0.25s at trigger x spawns bee pickup', ctx.beeTriggers[0].done===true && ctx.pickups.some(p=>p.kind==='bee'));
ctx.ebullets.length=0; ctx.spawnEBullet(100,400,0,-100,'orb',null); ctx.spawnEBullet(100,400,0,-100,'needle',null); ctx.spawnEBullet(100,400,0,-100,'ring',null); ctx.spawnEBullet(100,400,0,-100,'big',null);
check('PhaseD visual sizes match spec (orb 18, orb_blue 18, needle 26, ring 18, big 30)', ctx.EBULLET_SIZE.orb===18 && ctx.EBULLET_SIZE.orb_blue===18 && ctx.EBULLET_SIZE.needle===26 && ctx.EBULLET_SIZE.ring===18 && ctx.EBULLET_SIZE.big===30 && ctx.ebullets[0].size===18 && ctx.ebullets[1].size===26 && ctx.ebullets[2].size===18 && ctx.ebullets[3].size===30);
ctx.player.x=240; ctx.player.y=200;
check('PhaseD seal rule: canFire false within 80px / below player', ctx.canFire({x:240,y:250})===false && ctx.canFire({x:240,y:100})===false && ctx.canFire({x:240,y:400})===true);
ctx.ebullets.length=0; ctx.ring({x:240,y:400},78,12,0,1.0,'ring');
check('PhaseD ring() spawns ring bullets with turn', ctx.ebullets.length===12 && ctx.ebullets.every(b=>b.type==='ring' && b.turn===1.0));
ctx.ebullets.length=0; ctx.easyShotN=0; ctx.difficulty='easy';
for(let i=0;i<10;i++)ctx.spawnEBullet(100+i*20,400,10,-100,'orb',null,2);
check('easy mode: 10 spawns give 7 bullets at 0.7x speed/turn and half hitR', ctx.ebullets.length===7 && ctx.ebullets.every(b=>b.dx===7 && b.dy===-70 && b.turn===1.4 && b.hitR===2 && b.size===18));
ctx.difficulty='normal'; ctx.ebullets.length=0;
ctx.mult=2; const s1=ctx.score; ctx.collectPickup({kind:'bee',x:240,y:200});
check('PhaseD bee collect with mult=2 gives +20000', ctx.score===s1+20000);
ctx.resetGame();
check('PhaseD resetGame clears beeTriggers', ctx.beeTriggers.length===0);
ctx.time=10; ctx.enemies.length=0; ctx.enemies.push({kind:'small',capT:10},{kind:'small',capT:10},{kind:'small',capT:10});
check('PhaseD tryFire cap: 3 shooters in 0.4s blocks 4th', ctx.tryFire({kind:'small'})===false);
ctx.enemies[2].capT=9; check('PhaseD tryFire cap: expires after 0.4s', ctx.tryFire({kind:'small'})===true);
ctx.noFire=true; ctx.player.y=200; ctx.ebullets.length=0; ctx.spawnEnemy('boss',240,470,3600,0,{part:'core'}); const gc2=ctx.enemies[ctx.enemies.length-1]; gc2.entered=true; gc2.y=470; gc2.lastFire=0; ctx.bossPhase=1; ctx.bossPhaseT=1.6; ctx.enemyUpdate(gc2,1/60);
check('PhaseD needle columns blocked by noFire', ctx.ebullets.length===0);
ctx.noFire=false; ctx.resetGame();
ctx.noFire=true; ctx.bossActive=false; ctx.state='stage'; ctx.startBoss();
check('PhaseD startBoss clears noFire', ctx.noFire===false && ctx.state==='boss');
ctx.resetGame(); ctx.state='stage'; ctx.player.alive=true; ctx.player.x=240; ctx.player.y=200; ctx.time=20; ctx.ebullets.length=0;
const se1=ctx.spawnEnemy('small',240,400,100,100); se1.entered=true; se1.capT=0; ctx.aimed(se1,100,'orb');
check('PhaseD aimed() records capT for non-boss shooters', se1.capT===20 && ctx.ebullets.length===1);
ctx.resetGame();

// Phase E: 4-layer explosion, burner flame, damage smoke, periodic sea / parallax / drop shadow
ctx.resetGame(); ctx.particles.length=0;
ctx.burst(240,300,'#ffcc00',10,140,0.4);
check('PhaseE burst creates 4 layers (flash+fireball+sparks+smoke)', ctx.particles.length>=10 && ctx.particles.some(p=>p.life===0.08) && ctx.particles.some(p=>p.life===0.25) && ctx.particles.some(p=>p.life===0.45));
const sparkCount=ctx.particles.filter(p=>p.life!==0.08&&p.life!==0.25&&p.life!==0.45).length;
check('PhaseE burst sparks 6-12', sparkCount>=6 && sparkCount<=12);
ctx.particles.length=0; ctx.burnerFlame(240,100);
check('PhaseE burnerFlame life 0.18', ctx.particles.length===1 && ctx.particles[0].life===0.18);
ctx.particles.length=0; ctx.damageSmoke(240,300);
check('PhaseE damageSmoke life 0.6 grow 1.8', ctx.particles.length===1 && ctx.particles[0].life===0.6 && ctx.particles[0].grow===1.8);
check('PhaseE periodicSeaTex deep navy + wrap-aware ripples', renderSrc.includes('periodicSeaTex') && renderSrc.includes('#0c1e2b') && renderSrc.includes('#183a4e') && renderSrc.includes('for(const dx of [-128,0,128])'));
check('PhaseE parallax spray z=-1.8 fog z=-1.4 fog opacity 0.14', renderSrc.includes('spray.position.set(0,-H/4,-1.8)') && renderSrc.includes('fog.position.set(0,0,-1.4)') && renderSrc.includes('opacity:0.14'));
check('PhaseE dropShadow offset +14,-18 z=-1.2 opacity 0.38', renderSrc.includes('m.position.set(14,-18,-1.2)') && renderSrc.includes('opacity:0.38'));
check('PhaseE run.js scrolls spray/fog at 1.6x and bgFade crossfade', runSrc.includes('sprayTex.offset.y+=dt*bgSpeed()/H*3*1.6') && runSrc.includes('fogTex.offset.y+=dt*bgSpeed()/H*3*1.6') && runSrc.includes('bgFade'));
check('PhaseE run.js burnerFlame on alive player; damage via damageTick (not hit-only)', runSrc.includes('burnerFlame(player.x,player.y-28)') && !runSrc.includes('damageSmoke(e.x,e.y)') && enemiesSrc.includes('damageTick(e,dt)') && combatSrc.includes('function damageTick'));

// Phase E behavioral: damageTick emits smoke/sparks when HP<50%, bg fade-out on boss, shadow removal, runtime sea texture
ctx.resetGame(); ctx.state='boss'; ctx.bossActive=true; ctx.bossPhase=0;
const dmgBoss=ctx.spawnEnemy('boss',240,500,100,100,{part:'core'}); dmgBoss.hp=40; dmgBoss.maxHp=100; dmgBoss.entered=true; dmgBoss.dmgT=0;
ctx.particles.length=0; ctx.enemyUpdate(dmgBoss,1/60);
check('PhaseE damageTick emits damageSmoke+sparks at HP<50%', ctx.particles.length>=2 && ctx.particles.some(p=>p.life===0.6));
// continuous: second call after interval emits again without any hit
const before2=ctx.particles.length; ctx.enemyUpdate(dmgBoss,0.2);
check('PhaseE damageTick continuous (2nd call, no hit)', ctx.particles.length>before2 && ctx.particles.some(p=>p.life===0.6));
ctx.resetGame();
check('PhaseE bg fade-out: !want sets bgFadeOut and fades active mesh to 0', renderSrc.includes('bgFadeOut=true') && runSrc.includes('if(bgFadeOut)') && runSrc.includes('m.material.opacity=1-p'));
check('PhaseE bg crossfade clones material per A/B mesh', renderSrc.includes('const cloned=mat?mat.clone():null') && renderSrc.includes('inMesh.material=cloned'));
check('PhaseE updateBgModule guards fade restart + early-return', renderSrc.includes('if(bgFadeT>0)return') && renderSrc.includes('if(want===bgModuleName)return') && renderSrc.includes('if(want&&bgPending===want)return'));
check('PhaseE shadows removed on all run.js removal paths', (runSrc.match(/removeWorldShadow\(e\.shadow\)/g)||[]).length>=3);
check('PhaseE no duplicate seaTex scroll (sea.userData.tex removed)', !runSrc.includes('if(sea.userData.tex)sea.userData.tex.offset'));
check('PhaseE bg scroll both A/B meshes via userData.tex', runSrc.includes("for(const _bm of [bgMesh('A'),bgMesh('B')])") && runSrc.includes('const _bgTex=_bm.userData.tex') && runSrc.includes('if(_bgTex)_bgTex.offset.y+=dt*bgSpeed()/H'));
check('PhaseE shadow scale proportional to display size', enemiesSrc.includes('disp*0.55') && enemiesSrc.includes('midboss:340'));
check('PhaseE finishSequence removes shadows for dead enemies too', bossSrc.includes('for(const e of enemies){if(e===core)continue;e.dead=true;') && bossSrc.includes('removeWorldShadow(e.shadow);e.shadow=null'));
check('PhaseE spray/fog renderOrder 2', renderSrc.includes('spray.renderOrder=2') && renderSrc.includes('fog.renderOrder=2'));
check('PhaseE bg scroll during fade covers both meshes', runSrc.includes('if(bgFadeT>0||_bm===bgMesh(bgActive))'));
check('PhaseE part destruction sets partBroken for continuous damageTick', bossSrc.includes('core.partBroken=true') && combatSrc.includes('!e.partBroken'));
check('PhaseE explosion sparks are streak ellipses rotated to velocity', combatSrc.includes("keyedTex('burstSpark'") && combatSrc.includes('g.ellipse(0,0,14,3,0,0,7)') && combatSrc.includes('m.rotation.z=a'));
check('PhaseE resetGame resets bg fade/mesh state', bossSrc.includes('bgFadeT=0;bgFadeOut=false;bgModuleName') && bossSrc.includes('bgModuleB.visible=false'));
check('PhaseE finishSequence nulls core.shadow', bossSrc.includes('removeWorldShadow(core.shadow);core.shadow=null'));
// shadow world position independent of parent scale: evaluate updateWorldShadow formula
const mShadow={position:{set(x,y,z){this.x=x;this.y=y;this.z=z;}}};
const W=480,H=640; const updBody=renderSrc.match(/function updateWorldShadow\(sh,x,y\)\{([^}]+)\}/)[1];
new Function('sh','x','y','W','H', updBody)(mShadow,240,320,W,H);
check('PhaseE updateWorldShadow world coords (240,320)->(14,-18,-1.2)', mShadow.position.x===14 && mShadow.position.y===-18 && mShadow.position.z===-1.2);
check('PhaseE crossfade completion hides outgoing at bgFadeT<=0', runSrc.includes('if(bgFadeT<=0)outM.visible=false') && runSrc.includes('if(bgFadeT<=0){m.visible=false'));
check('PhaseE runtime sea uses periodicSeaTex (not sea.png)', renderSrc.includes('var seaTex=periodicSeaTex()') && renderSrc.includes('for(const dx of [-128,0,128])for(const dy of [-128,0,128])'));

// Phase E sea seam: decode assets/stage1/sea.png, edge luminance diff <4
try {
  const buf = fs.readFileSync(root + 'assets/stage1/sea.png');
  let pos = 8, w = 0, h = 0, bitDepth = 0, colorType = 0; const idat = [];
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos); const type = buf.toString('ascii', pos + 4, pos + 8);
    if (type === 'IHDR') { w = buf.readUInt32BE(pos + 8); h = buf.readUInt32BE(pos + 12); bitDepth = buf[pos + 16]; colorType = buf[pos + 17]; }
    if (type === 'IDAT') idat.push(buf.subarray(pos + 8, pos + 8 + len));
    pos += 12 + len;
  }
  const bpp = colorType === 6 ? 4 : colorType === 2 ? 3 : 1;
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const stride = w * bpp; const px = new Uint8Array(w * h * bpp);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)]; const row = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    const prev = y ? px.subarray((y - 1) * stride, y * stride) : null;
    const out = px.subarray(y * stride, (y + 1) * stride);
    for (let i = 0; i < stride; i++) {
      const a = i >= bpp ? out[i - bpp] : 0, b = prev ? prev[i] : 0, c = (i >= bpp && prev) ? prev[i - bpp] : 0;
      let p = row[i];
      if (f === 1) p = (p + a) & 255; else if (f === 2) p = (p + b) & 255; else if (f === 3) p = (p + ((a + b) >> 1)) & 255;
      else if (f === 4) { const pa = Math.abs(b - c), pb = Math.abs(a - c), pc = Math.abs(a + b - 2 * c); p = (p + (pa <= pb && pa <= pc ? a : pb < pc ? b : c)) & 255; }
      out[i] = p;
    }
  }
  const lum = (x, y) => { const i = (y * w + x) * bpp; return 0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2]; };
  let maxLR = 0, maxTB = 0;
  for (let y = 0; y < h; y++) maxLR = Math.max(maxLR, Math.abs(lum(0, y) - lum(w - 1, y)));
  for (let x = 0; x < w; x++) maxTB = Math.max(maxTB, Math.abs(lum(x, 0) - lum(x, h - 1)));
  check(`PhaseE sea seam edge luminance diff <4 (LR=${maxLR.toFixed(2)} TB=${maxTB.toFixed(2)})`, maxLR < 4 && maxTB < 4);
} catch (e) { check('PhaseE sea seam decode', false); console.log('sea seam error:', e.message); }

// Phase G: HUD thresholds, MULT/bomb icons, boss phases, WARNING single-source
ctx.resetGame(); ctx._hudCache={};
const hitEl = ctx.$('hitDisplay');
ctx.chain=29; ctx.updateHUD(); check('PhaseG HIT! 29: no gold/cyan', !hitEl.classList.contains('gold') && !hitEl.classList.contains('cyan'));
ctx.chain=30; ctx.updateHUD(); check('PhaseG HIT! 30: gold only', hitEl.classList.contains('gold') && !hitEl.classList.contains('cyan'));
ctx.chain=59; ctx.updateHUD(); check('PhaseG HIT! 59: gold only', hitEl.classList.contains('gold') && !hitEl.classList.contains('cyan'));
ctx.chain=60; ctx.updateHUD(); check('PhaseG HIT! 60: cyan only', !hitEl.classList.contains('gold') && hitEl.classList.contains('cyan'));
ctx.chain=61; ctx.updateHUD(); check('PhaseG HIT! increase adds hit-bounce', hitEl.classList.contains('hit-bounce'));
ctx.mult=3; ctx._hudCache={}; ctx.updateHUD(); check('PhaseG MULT format ×3', ctx.$('powerVal').textContent==='×3');
ctx.bombs=2; ctx.maxBombs=3; ctx._hudCache={}; ctx.updateHUD(); check('PhaseG bomb icons ◆◆◇ + count 2/3', ctx.$('bombIcons').textContent==='◆◆◇' && ctx.$('bombs').textContent==='2/3');
ctx.powerLv=4; ctx._hudCache={}; ctx.updateHUD(); check('PhaseG POWER LvMAX at 4', ctx.$('powerBadge').textContent==='POWER LvMAX');
ctx.bossActive=true; ctx.enemies.length=0; ctx.enemies.push({part:'core',hp:100,maxHp:100});
for (const [ph,exp] of [[0,'◆ ◆ ◆'],[1,'◆ ◆ ◇'],[2,'◆ ◇ ◇']]) { ctx.bossPhase=ph; ctx._hudCache={}; ctx.updateHUD(); check(`PhaseG boss phase ${ph} string ${exp}`, ctx.$('bossPhases').textContent===exp); }
ctx.bossActive=false; ctx._hudCache={}; ctx.updateHUD();
check('PhaseG showWarning uses 3200ms', fs.readFileSync(root+'src/score.js','utf8').includes('},3200)'));
check('PhaseG startBoss does not call showWarning', !/function startBoss\(\)\{[^}]*showWarning\(\)/.test(bossSrc));
check('PhaseG run.js 96s gate calls showWarning once via warned flag', runSrc.includes("stageT>=96&&stageT<100") && runSrc.includes('if(!warned)') && runSrc.includes('showWarning()'));
ctx.resetGame(); check('PhaseG resetGame hides warning (opacity 0)', ctx.$('warningBand').style.opacity===0);

console.log(fails === 0 ? 'RESULT: ALL PASS' : `RESULT: ${fails} FAILURES`);
process.exit(fails ? 1 : 0);
