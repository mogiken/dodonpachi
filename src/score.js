function scoreSectionReset(){chain=0;chainTimer=0;mult=1;}
function banner(t,en=''){const b=$('banner');b.textContent=t;b.dataset.en=en;b.style.opacity=1;clearTimeout(b._t);b._t=setTimeout(()=>b.style.opacity=0,1600);}
var _hudCache={};
function setText(id,v){if(_hudCache[id]!==v){_hudCache[id]=v;const el=$(id);if(el)el.textContent=v;}}
function setWidth(id,v){if(_hudCache[id]!==v){_hudCache[id]=v;const el=$(id);if(el)el.style.width=v;}}
function updateHUD(){const sp=$('stageProg');if(sp)sp.style.width=clamp(stageT/100*100,0,100)+'%';setText('score',score.toLocaleString());setText('chain',String(chain));setText('powerVal',mult+'x');setText('bombs',bombs+'/'+maxBombs);setText('lives','●'.repeat(Math.max(0,lives))||'—');setWidth('gpFill',(chainTimer/1.6*100)+'%');if(bossActive){const w=$('bossBarWrap');if(w&&w.style.display!=='block')w.style.display='block';const core=enemies.find(e=>e.part==='core');if(core)setWidth('bossFill',clamp(core.hp/core.maxHp*100,0,100)+'%');}else{const w=$('bossBarWrap');if(w&&w.style.display!=='none')w.style.display='none';}}
function addScore(base){score+=base*mult;}
