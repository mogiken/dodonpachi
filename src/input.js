// input
var keys={};let touchActive=false,touchId=null,touchStartX=0,touchStartY=0,touchBaseX=0,touchBaseY=0,curX=0,curY=0,bombHeld=false;
addEventListener('keydown',e=>{const k=e.key.toLowerCase();if((k==='enter'||k==='r')&&state==='result'){startGame();return;}keys[k]=true;if(['arrowup','arrowdown','arrowleft','arrowright',' '].includes(k))e.preventDefault();if(k==='p')togglePause();if(k==='m'){muted=!muted;try{localStorage.setItem('tb_mute',muted?'1':'0');}catch(e){}if(master)master.gain.value=muted?0:vol;banner(muted?'MUTE':'SOUND');}if((k==='x'||k===' ')&&!bombHeld){bombHeld=true;doBomb();}if(k==='shift'&&!player.focus){player.focus=true;se('focus');}});
addEventListener('keyup',e=>{const k=e.key.toLowerCase();keys[k]=false;if(k==='x'||k===' ')bombHeld=false;if(k==='shift'&&player.focus){player.focus=false;se('focusOff');}});
var wrapEl=$('wrap');
wrapEl.addEventListener('pointerdown',e=>{if(state!=='stage'&&state!=='boss')return;if(touchActive)return;touchActive=true;touchId=e.pointerId;touchStartX=e.clientX;touchStartY=e.clientY;touchBaseX=player.x;touchBaseY=player.y;});
wrapEl.addEventListener('pointermove',e=>{if(touchActive&&e.pointerId===touchId){curX=e.clientX;curY=e.clientY;}});
wrapEl.addEventListener('pointerup',e=>{if(e.pointerId===touchId){touchActive=false;touchId=null;}});
wrapEl.addEventListener('pointercancel',e=>{if(e.pointerId===touchId){touchActive=false;touchId=null;}});
function bindBtn(id,down,up){const el=$(id);if(!el)return;el.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();down();});el.addEventListener('pointerup',()=>up&&up());el.addEventListener('pointerleave',()=>up&&up());}
bindBtn('btnBomb',()=>doBomb());
bindBtn('btnFocus',()=>{if(!player.focus){player.focus=true;se('focus');}},()=>{if(player.focus){player.focus=false;se('focusOff');}});
function clearInput(){for(const k in keys)keys[k]=false;touchActive=false;touchId=null;bombHeld=false;if(player.focus){player.focus=false;}if(typeof stopAudioTimers==='function')stopAudioTimers();}
function togglePause(){if(state!=='stage'&&state!=='boss')return;paused=!paused;if(paused)clearInput();banner(paused?'PAUSE':'GO!');if(paused)stopBGM();else startBGM(true);}
addEventListener('blur',clearInput);
addEventListener('pointercancel',()=>{touchActive=false;touchId=null;});
$('startBtn').addEventListener('click',startGame);
try{var diffEasy=$('diffEasy'),diffNormal=$('diffNormal');function markDiff(){if(diffEasy)diffEasy.classList.toggle('sel',typeof difficulty!=='undefined'&&difficulty==='easy');if(diffNormal)diffNormal.classList.toggle('sel',typeof difficulty==='undefined'||difficulty!=='easy');}function setDiff(v){if(typeof difficulty!=='undefined')difficulty=v;try{localStorage.setItem('tb_diff',v);}catch(e){}markDiff();}if(diffEasy)diffEasy.addEventListener('click',()=>setDiff('easy'));if(diffNormal)diffNormal.addEventListener('click',()=>setDiff('normal'));markDiff();}catch(e){}
try{const bv=$('bgmVol'),sv=$('seVol'),mv=$('masterVol'),mc=$('muteChk');if(bv){bv.value=bgmVol;sv.value=seVol;mv.value=vol;mc.checked=muted;bv.addEventListener('input',()=>setBgmVol(parseFloat(bv.value)));sv.addEventListener('input',()=>setSeVol(parseFloat(sv.value)));mv.addEventListener('input',()=>setMasterVol(parseFloat(mv.value)));mc.addEventListener('change',()=>setMuted(mc.checked));}}catch(e){}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)return;if((state==='stage'||state==='boss')&&!paused)togglePause();else{if(typeof stopAudioTimers==='function')stopAudioTimers();if(typeof bgmTimer!=='undefined'&&bgmTimer){clearInterval(bgmTimer);bgmTimer=null;}if(typeof AC!=='undefined'&&AC&&AC.state==='running'){try{AC.suspend();}catch(e){}}}});
try{const hi=+localStorage.getItem('tb_hi')||0;if(hi)$('hiScore').textContent='自己ベスト '+hi.toLocaleString();}catch(e){}
if(new URLSearchParams(location.search).has('auto'))setTimeout(()=>{if(state==='title')startGame();},300);
if(new URLSearchParams(location.search).has('god'))debugInv=true;
// Debug hook for automated end-to-end verification (no effect in normal play)
window.__tb={get:()=>({state,stageT,score,lives,bossActive,midActive,bossPhase,audioState:AC?AC.state:'none',bgmRunning:!!bgmTimer,bgmStep,bgmDensity,bgmGain:bgmGain?bgmGain.gain.value:null,bgModule:bgModuleName,audioLevel:audioLevel(),playerBank,muted,vol,audioLog:audioLog.slice(-30),spriteCache:Object.keys(cache),enemies:enemies.map(e=>({kind:e.kind,part:e.part,variant:e.variant||null,hp:e.hp,maxHp:e.maxHp,x:Math.round(e.x),y:Math.round(e.y)})),ebullets:ebullets.length,bullets:bullets.length}),god:()=>{debugInv=true;},skipToBoss:()=>{stageT=99.5;timeline.forEach(e=>{if(e.t<100)e.done=true;});},skipToMid:()=>{stageT=31.5;timeline.forEach(e=>{if(e.t<32)e.done=true;});},hurtBoss:(n=1000)=>{for(const e of enemies)if(e.part==='core'&&!e.dead){e.hp-=n;if(e.hp<=0)killEnemy(e);}},start:()=>startGame(),duck:()=>duckBGM(),warn:()=>se('warn'),spectrum:()=>audioSpectrum()};
