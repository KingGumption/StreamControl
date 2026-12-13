// The score follows the encounter, not individual ballots or turns.
(() => {
 const params=new URLSearchParams(location.search);
 const level=(key,fallback)=>params.has(key)&&Number.isFinite(+params.get(key))?Math.min(100,Math.max(0,+params.get(key)))/100:fallback;
 const master=level('volume',.3);
 let enabled=params.get('muted')!=='1',music=level('music',.62),current='',game='',duck=1;
 const tracks=new Map();
 let timer,gateTimer;
 function theme(g){
  if(!g||g.id!=='boss'||g.phase==='idle')return '';
  if(g.phase==='completed')return g.result?.success?'dawn':'fall';
  const v=g.campaign;
  let id=g.boss.id;
  if(v&&v.scene!=='fight'){
   if(v.scene==='map'&&g.phase==='reveal'&&g.result.action>=0){
    if(g.result.action<2)return 'rooms';
   }else return 'road';
  }
  return ['bat','mimic'].includes(id)?'rooms':id;
 }
 function fade(){
  clearInterval(timer);
  function step(){
   let busy=false;
   for(const [id,a] of tracks){
    const target=enabled&&id===current?master*music*duck:0;
    const diff=target-a.volume;
    if(Math.abs(diff)<.002)a.volume=target;
    else{a.volume+=diff*.17;busy=true}
    if(!a.volume&&!target){a.pause();tracks.delete(id)}
   }
   if(!busy)clearInterval(timer);
  }
  timer=setInterval(step,35);step();
 }
 function start(){
  if(!enabled||!music||!master||!current||document.hidden)return;
  let a=tracks.get(current);
  if(!a){
   a=new Audio('/assets/story/score/'+current+'.ogg');
   a.loop=!['fall','dawn'].includes(current);a.volume=0;
   tracks.set(current,a);
  }
  if(a.paused&&!a.ended)a.play().catch(()=>{});
 }
 function stop(){
  clearTimeout(gateTimer);
  clearInterval(timer);
  for(const a of tracks.values())a.pause();
  tracks.clear();current='';game='';
 }
 function settings(on,value){
  enabled=on;music=Math.min(1,Math.max(0,value));
  window.GameSound?.enable(on);
  if(!enabled||!music){for(const a of tracks.values())a.pause();tracks.clear()}
  else start();
  fade();
 }
 function observe(g){
  clearTimeout(gateTimer);
  const id=theme(g);
  if(!id)return stop();
  const changed=game!==g.gameId;
  if(changed)stop();
  if(changed&&g.phase==='completed')return;
  game=g.gameId;
  const gain=g.phase==='reveal'&&g.combat&&g.combat.action!=='wait' ? .68 : 1;
  if(g.campaign?.gateEntry){
   gateTimer=setTimeout(()=>{
    current=['pumpkin','frost','golem','regent'][g.campaign.stage-1];
    duck=1;start();fade();
   },Math.max(0,g.campaign.resolvedAt+3200-Date.now()));
  }
  if(id===current&&duck===gain)return;
  current=id;duck=gain;
  start();fade();
 }
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden){for(const a of tracks.values())a.pause()}
  else{start();fade()}
 });
 window.addEventListener('pagehide',stop);
 window.addEventListener('pointerdown',()=>{start();fade()});
 window.BossScore={observe,stop,settings,theme};
})();
