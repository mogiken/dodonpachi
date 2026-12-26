import fs from 'node:fs';
import vm from 'node:vm';
const root = new URL('..', import.meta.url).pathname.replace(/^\//,'').replace(/%20/g,' ');
const files = ['src/score.js','src/stage1.js','src/combat.js','src/enemies.js','src/boss.js'];
const dummyEl = () => ({ textContent:'', dataset:{}, style:{}, _t:null, querySelector:()=>({innerHTML:'',textContent:''}), classList:{remove(){}} });
const ctx = {
  console, Math, JSON, setTimeout, clearTimeout, setInterval, clearInterval,
  document: { getElementById: () => dummyEl(), body: { classList: { remove(){}, add(){} } }, createElement: () => ({ width:0, height:0, getContext: () => ({}) }) },
  localStorage: { getItem: () => null, setItem: () => {} },
  window: {}, devicePixelRatio: 1,
};
ctx.window = ctx; // window === global-ish
ctx.$ = id => dummyEl();
ctx.scene = { add(){}, remove(){} };
ctx.V = () => ({});
ctx.clamp = (v,a,b) => Math.max(a, Math.min(b, v));
ctx.makeSprite = () => ({ position: { copy(){}, set(){} }, scale: { set(){} } });
ctx.makeKeyedSprite = () => ({ position: { copy(){}, set(){} }, scale: { set(){} } });
ctx.blenderSprite = () => ({ position: { copy(){}, set(){} }, scale: { set(){} } });
ctx.se = () => {}; ctx.banner = () => {}; ctx.audio = () => {}; ctx.startBGM = () => {}; ctx.stopBGM = () => {}; ctx.bgmTick = () => {};
ctx.spritePool = []; ctx.texKeyCache = new Map();
const dummySprite = () => ({ position: { copy(){}, set(){} }, scale: { set(){} }, rotation: { z: 0 }, visible: true, material: null, renderOrder: 0, userData: { _pooled: false } });
// Faithful mirror of src/render.js acquire/release (incl. _pooled idempotency)
ctx.acquireSprite = (mat, sx, sy, z, ro) => { const m = ctx.spritePool.length ? ctx.spritePool.pop() : dummySprite(); m.material = mat; m.renderOrder = ro; m.visible = true; m.userData._pooled = false; return m; };
ctx.releaseSprite = (m) => { if (!m || m.userData._pooled) return; m.userData._pooled = true; m.visible = false; if (ctx.spritePool.length < 600) ctx.spritePool.push(m); };
ctx.spriteMat = () => ({}); ctx.spriteMatAdditive = () => ({}); ctx.tex = () => ({}); ctx.keyedTex = () => ({});
for (const n of ['drawPlayer','drawSmall','drawTurret','drawInterceptor','drawBoss','drawMid','drawOrb','drawNeedle','drawBullet','drawPickup']) ctx[n] = () => {};
// state vars mirroring src/render.js line 57
ctx.state='title'; ctx.paused=false; ctx.stageT=0; ctx.time=0; ctx.score=0; ctx.chain=0; ctx.chainTimer=0;
ctx.maxChain=0; ctx.mult=1; ctx.graze=0; ctx.kills=0; ctx.deaths=0; ctx.lives=3; ctx.bombs=2; ctx.maxBombs=3;
ctx.shotT=0; ctx.shake=0; ctx.finishT=0; ctx.warningT=0; ctx.bossPhase=0; ctx.bossPhaseT=0; ctx.bossTrans=0;
ctx.bossActive=false; ctx.midActive=false; ctx.midT=0; ctx.sectionStart=0; ctx.debugInv=false; ctx.warned=false;
ctx.bombCd=0; ctx.breakthrough=false; ctx.bgmTimer=null; ctx.hitStopT=0; ctx.midBonusActive=false; ctx.midBonusNext=0;
ctx.powerLv=1; ctx.laserHitY=640; ctx.laserActive=false; ctx.optionMeshes=[]; ctx.optionOffsets=[{dx:-34,dy:-6},{dx:34,dy:-6}]; ctx.laserOuter=null; ctx.laserInner=null; ctx.laserFlare=null; ctx.paused=false;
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

console.log(fails === 0 ? 'RESULT: ALL PASS' : `RESULT: ${fails} FAILURES`);
process.exit(fails ? 1 : 0);
