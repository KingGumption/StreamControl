// The score follows the encounter, not individual ballots or turns.
(() => {
 const params=new URLSearchParams(location.search);
 const level=(key,fallback)=>params.has(key)&&Number.isFinite(+params.get(key))?Math.min(100,Math.max(0,+params.get(key)))/100:fallback;
 const master=level('volume',.3);
 let enabled=params.get('muted')!=='1',music=level('music',.62),current='',game='',duck=1;
 const tracks=new Map();
 let ambience='';
 function landscape(id){
  if(!ambience)return '';
  if(['regent','midnight'].includes(id))return 'clockwork';
  return ['pumpkin','golem','rooms'].includes(id)?'cinders':'valley';
 }
 let timer,lastCue='';
 const jobs=new Set(),effects=new Set();
 function silence(){
  for(const job of jobs)clearTimeout(job);
  jobs.clear();for(const a of effects)a.pause();effects.clear();
 }
 function cue(a,gain,remaining){
  if(!enabled||!master||document.hidden||remaining<=0)return;
  a.volume=Math.min(1,master*gain);
  effects.add(a);a.onended=a.onerror=()=>effects.delete(a);
  a.play().catch(()=>effects.delete(a));
  if(Number.isFinite(remaining)){
   const volume=a.volume;
   for(let i=1;i<=6;i++){
    const job=setTimeout(()=>{
     jobs.delete(job);
     a.volume=volume*(1-i/6);
     if(i===6){a.pause();effects.delete(a)}
    },Math.max(0,remaining-(6-i)*20));
    jobs.add(job);
   }
  }
 }
 function change(id,level=1){
  current=id;ambience=landscape(id);duck=level;start();fade();
 }
 function score(g,id){
  const v=g.campaign,m=g.combat,ask=g.phase==='question';
  const key=[game,g.round,g.phase].join('-');
  if(key===lastCue)return;
  lastCue=key;silence();
  ambience=v?.mode&&g.phase!=='completed'?'valley':'';
  const origin=ask&&v?.single&&g.round===1?g.endsAt-g.seconds*1000-4200:!ask&&v?.resolvedAt||Date.now();
  const age=Math.max(0,Date.now()-origin);
  function at(ms,fn){
   if(ms<age-160)return;
   const job=setTimeout(()=>{jobs.delete(job);fn()},Math.max(0,ms-age));
   jobs.add(job)
  }
  // Load during anticipation, then fade by the last frame of the pose.
  function sound(ms,name,gain=1,duration=Infinity){
   if(!enabled||!master||document.hidden||ms<age-160)return;
   const audio=new Audio('/assets/story/score/night/'+name+'.ogg');
   audio.preload='auto';
   at(ms,()=>cue(audio,gain,ms+duration-(Date.now()-origin)));
  }
  const roar=(ms,boss)=>{if(['bat','mimic','imp','forge','witch'].includes(boss))sound(ms,'act-'+boss);else if(['pumpkin','frost','golem','regent','grave','mirror','midnight'].includes(boss))sound(ms,'beast-'+boss,1.1)};
  if(v?.falseDawn){
   change('',0);sound(650,'crash');sound(2400,'toll',1.55);
   if(age>=2700)change('midnight');else at(2700,()=>change('midnight'));
   roar(3690,'midnight');return;
  }
  const track=v&&!v.minor&&(v.phase>=2||v.final)&&v.scene==='fight'&&g.phase!=='completed'?id+'-rise':id;
  const victory=m&&v?.won&&!v.minor&&g.phase==='completed';
  if(victory){
   if(age>=1900)change('dawn');
   else{change('',0);at(1900,()=>change('dawn'))}
  }else change(track,m&&!ask ? .54 : 1);
  if(!v)return;
  if(ask){
   if(v.ready)sound(100,'ready',.65);
   if(v.single&&g.round===1&&g.endsAt-Date.now()>g.seconds*1000)roar(1100,g.boss.id);
   if(v.intent==='slam')sound(240,'toll',.74);
   return;
  }
  if(v.scene==='map'&&!v.gateEntry&&g.result.action>=0)roar(1930,v.rooms[g.result.action]?.id||g.boss.id);
  if(v.gateEntry){
   const gate=['pumpkin','frost','golem','regent'][v.stage-1],ms=v.scene==='map'?5100:3200;
   if(age>=ms)change(gate);else at(ms,()=>change(gate));
   roar(ms+1100,gate);
  }
  if(v.scene==='trial'&&v.answer!=null){
   if(v.trial.id==='forge'){sound(475,'anvil',.93);sound(925,'anvil',1.13)}
   else if(v.trial.id==='witch')sound(210,'act-witch',.82);
   else sound(150,'smoke',.76);
   if(!v.solved)sound(995,'crash',.79);
  }
  if(v.prize)sound(1675,'relic',1.05);
  if(v.scene==='upgrade'&&g.result.action>=0)sound(1380,'relic',1.03);
  if(!m)return;
  const actor=v.final?'midnight':g.boss.id;
  if(m.action==='attack')sound(335,'act-pig',.69);
  if(m.impDamage)sound(m.perfect?1725:725,'act-imp',.95);
  if(m.summoned){sound(1200,'smoke',1.2);sound(1560,'act-imp')}
  if(m.impBefore&&!m.impHp)sound(m.perfect?1400:390,'smoke',.91);
  if(m.chargedStrike&&!m.ultimate&&!victory){
   at(965,()=>{duck=0;for(const a of tracks.values())a.volume=0;fade()});
   at(1730,()=>{duck=.65;start();fade()});
  }
  const hidden=m.impHp||m.perfect&&m.impBefore;
  if(m.bossAction==='charge'&&!hidden)sound(1445,'act-'+actor,.78,v.shift?425:1000);
  if(m.bossAction==='attack'&&hidden){
   if(!m.perfect)sound(1445,'act-imp',.85,820);
  }else if(m.bossAction==='attack'&&['pumpkin','golem','frost','regent','midnight','bat','mimic','grave','mirror'].includes(actor))sound(1445,'act-'+actor,.91,v.shift?425:775);
  if(m.ultimate){
   duck=0;for(const a of tracks.values())a.volume=0;fade();sound(630,'ultimate',1.22);sound(750,'crash',.88);
   at(1190,()=>{duck=.66;start();fade()});
  }else if(m.action==='attack'){sound(315,'rush',.81);sound(670,'crash',1.3)}
  if(m.perfect||m.action==='defend'&&m.bossAction==='attack')sound(1720,'guard',1.3);
  if(m.hit&&!m.perfect){sound(1710,'crash',.54);if(m.action!=='defend'&&m.bossAction==='attack')sound(1670,'beast-grunt',.82,510)}
  if(m.heal)sound(535,'ready',.8);
  if(v.won||m.shattered)sound(1150,'shatter',1.2);
  if(v.shift&&!v.won){if(!hidden)roar(1890,actor);at(2480,()=>change(id+'-rise'))}
 }
 function theme(g){
  if(!g||g.id!=='boss'||g.phase==='idle')return '';
  if(g.phase==='completed')return g.result?.success?'dawn':'fall';
  const v=g.campaign;
  let id=g.boss.id;
  if(v?.scene==='trial')return 'rooms';
  if(v?.scene==='rally')return 'midnight';
  if(v?.falseDawn||v?.final&&v.scene==='fight')return 'midnight';
  if(v&&v.scene!=='fight'){
   if(v.scene==='map'&&g.phase==='reveal'&&g.result.action>=0){
    if(g.result.action<2)return 'rooms';
   }else return 'road';
  }
  return ['bat','mimic','grave','mirror'].includes(id)?'rooms':id;
 }
 function fade(){
  clearInterval(timer);
  function step(){
   let busy=false;
   for(const [id,a] of tracks){
    const target=enabled?master*music*duck*(id===current?1:id===ambience ? .21 : 0):0;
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
  for(const layer of [current,ambience]){
   if(!layer)continue;
   let a=tracks.get(layer);
   if(!a){
    a=new Audio('/assets/story/score/night/'+layer+'.ogg');
    a.loop=!['fall','dawn'].includes(layer);a.volume=0;
    tracks.set(layer,a);
   }
   if(a.paused&&!a.ended)a.play().catch(()=>{});
  }
 }
 function stop(){
  clearInterval(timer);silence();lastCue='';
  for(const a of tracks.values())a.pause();
  tracks.clear();current='';game='';ambience='';
 }
 function settings(on,value){
  enabled=on;music=Math.min(1,Math.max(0,value));
  window.GameSound?.enable(on);
  if(!on)silence();
  if(!enabled||!music){for(const a of tracks.values())a.pause();tracks.clear()}
  else start();
  fade();
 }
 function observe(g){
  const id=theme(g);
  if(!id)return stop();
  const changed=game!==g.gameId;
  if(changed)stop();
  if(changed&&g.phase==='completed')return;
  game=g.gameId;score(g,id);
 }
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden){silence();for(const a of tracks.values())a.pause()}
  else{start();fade()}
 });
 window.addEventListener('pagehide',stop);
 window.addEventListener('pointerdown',()=>{start();fade()});
 window.BossScore={observe,stop,settings,theme};
})();
