// TIDEBREAK boot loader: loads Three.js, then src/*.js in dependency order.
// Shared state lives on window via var/function declarations in each module.
(function(){
  var order=['render.js','audio.js','score.js','stage1.js','enemies.js','boss.js','combat.js','input.js','run.js'];
  function loadNext(i){
    if(i>=order.length) return;
    var s=document.createElement('script');
    s.src='src/'+order[i]+'?v=3';
    s.onload=function(){loadNext(i+1);};
    s.onerror=function(){console.error('failed to load src/'+order[i]);};
    document.body.appendChild(s);
  }
  import('three').then(function(m){window.THREE=m;loadNext(0);}).catch(function(e){
    console.error('three.module.js load failed',e);
    var b=document.getElementById('startBtn');
    if(b){b.textContent='読み込み失敗: three.module.js を確認してください';b.style.background='#a33';b.style.color='#fff';}
  });
})();
