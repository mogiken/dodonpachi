function scoreSectionReset(){chain=0;chainTimer=0;mult=1;}
function banner(t,en=''){const b=$('banner');b.textContent=t;b.dataset.en=en;b.style.opacity=1;clearTimeout(b._t);b._t=setTimeout(()=>b.style.opacity=0,1600);}
function showWarning(){const w=$('warningBand');if(!w)return;w.style.opacity=1;clearTimeout(w._t);w._t=setTimeout(()=>{w.style.opacity=0;},3200);}
function hideWarning(){const w=$('warningBand');if(!w)return;clearTimeout(w._t);w.style.opacity=0;}
var _hudCache={};
function setText(id,v){if(_hudCache[id]!==v){_hudCache[id]=v;const el=$(id);if(el)el.textContent=v;}}
function setWidth(id,v){if(_hudCache[id]!==v){_hudCache[id]=v;const el=$(id);if(el)el.style.width=v;}}
function updateHUD(){setWidth('stageProg',clamp(stageT/100*100,0,100)+'%');setText('score',score.toLocaleString());setText('chain',String(chain));setText('powerVal','×'+mult);setText('bombs',bombs+'/'+maxBombs);setText('bombIcons','◆'.repeat(Math.max(0,bombs))+'◇'.repeat(Math.max(0,maxBombs-bombs)));setText('lives','●'.repeat(Math.max(0,lives))||'—');setWidth('gpFill',(chainTimer/1.6*100)+'%');
  try{const hi=+localStorage.getItem(typeof hiKey==='function'?hiKey():'tb_hi')||0;setText('hiScoreHud',Math.max(hi,score).toLocaleString());}catch(e){}
  const hitEl=$('hitDisplay');if(hitEl){if(hitEl.style)hitEl.style.display=chain===0?'none':'block';const hv=String(chain);if(_hudCache.hitVal!==hv){const prev=_hudCache.hitVal;_hudCache.hitVal=hv;const v=$('hitVal');if(v)v.textContent=hv;if(hitEl.classList&&hitEl.classList.toggle){hitEl.classList.toggle('gold',chain>=30&&chain<60);hitEl.classList.toggle('cyan',chain>=60);if(prev!==undefined&&chain>prev){hitEl.classList.remove('hit-bounce');void hitEl.offsetWidth;hitEl.classList.add('hit-bounce');}}}}
  setText('powerBadge','POWER Lv'+(powerLv>=4?'MAX':powerLv));
  if(bossActive){const w=$('bossBarWrap');if(w&&w.style.display!=='block')w.style.display='block';const core=enemies.find(e=>e.part==='core');if(core)setWidth('bossFill',clamp(core.hp/core.maxHp*100,0,100)+'%');setText('bossPhases',Array.from({length:3},(_,i)=>i<3-bossPhase?'◆':'◇').join(' '));}else{const w=$('bossBarWrap');if(w&&w.style.display!=='none')w.style.display='none';}}
function addScore(base){score+=base*mult;}
