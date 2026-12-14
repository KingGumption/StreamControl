(() => {
 const {c,scenes}=ArcadeDraw,root=document.getElementById('game');
 const board=document.getElementById('board'),summary=document.getElementById('description');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let game=null,palette=null,phaseKey='',since=0,lastVote=-Infinity,frame=0,lastDraw=0,dirty=false;
 function colours(){
  if(!game)return;
  const css=getComputedStyle(document.documentElement);
  palette={a:css.getPropertyValue('--accent').trim()||'#dac89d',b:css.getPropertyValue('--gold').trim()||'#efc47d'};
  dirty=true;
 }
 new MutationObserver(colours).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
 function paint(now){
  frame=0;if(!game||document.hidden)return;
  const age=now-since,voteAge=now-lastVote;
  const moving=!reduced.matches&&(age<1000||voteAge<500||['escape','boss','higher','split'].includes(game.id));
  if(dirty||now-lastDraw>=(moving?1000/23:200)){
   // Hold the last complete frame during a cold asset load.
   if(game.id==='boss'&&window.InkBattle?.ready&&!window.InkBattle.ready(game)){
    frame=requestAnimationFrame(paint);return;
   }
   dirty=false;lastDraw=now;c.save();c.clearRect(0,0,1080,640);
   let film;try{film=scenes[game.id](game,palette,reduced.matches?0:now/1000,reduced.matches?10000:age,reduced.matches?10000:voteAge);}finally{c.restore();}
   root.classList.toggle('cinematic',!!film);
   root.classList.toggle('show-honours',!!game.campaign?.honours&&game.campaign.won&&(reduced.matches||age>=9800));
   if(film){frame=requestAnimationFrame(paint);return}
   // Broadcast-safe clock rail and short result burst. No full-screen flashes.
   if(game.phase==='question'){
    const left=Math.max(0,game.endsAt-Date.now());
    c.fillStyle=game.id==='boss'?(left<=5000?'#ff3368':'#57fff0'):left<=5000?'#ff796e':palette.b;
    c.fillRect(0,634,1080*Math.min(1,left/(game.seconds*1000)),6);
   }else if(!reduced.matches && age<1000 && (game.campaign?game.campaign.won&&!game.campaign.minor:game.result?.success || game.result?.winner>=0)){
    const u=age/1000;
    c.save();c.globalAlpha=1-u*u;
    for(let i=0;i<56;i++){
     const side=i%2?1:-1;
     c.save();c.translate(540+side*(540-u*(80+i*17%440)),480-u*(900+i*43%780)+1250*u*u);
     c.rotate(i+u*8);c.fillStyle=[palette.a,palette.b,'#fff8cc','#a74838'][i%4];c.fillRect(-4,-8,8,16);c.restore();
    }
    c.restore();
   }
   window.GameSound?.tick(game,game.id);
  }
  frame=requestAnimationFrame(paint);
 }
 function schedule(){if(game&&!frame&&!document.hidden)frame=requestAnimationFrame(paint);}
 document.addEventListener('visibilitychange',schedule);
 function render(g){
  if(!scenes[g.id]||g.phase==='idle'){
   window.BossScore?.stop();game=null;root.hidden=true;window.BossStage?.stop();cancelAnimationFrame(frame);frame=0;phaseKey='';return;
  }
  const newGame=g.gameId!==game?.gameId,newScene=g.id!==game?.id;
  if(newGame||g.round!==game?.round)lastVote=-Infinity;
  else if(g.answered>game.answered)lastVote=performance.now();
  game=g;root.hidden=false;root.dataset.game=g.id;root.dataset.phase=g.phase;
  window.VoterPortraits.arcade(root,g);
  if(newGame||!g.campaign?.honours)root.querySelector('.honour-faces')?.remove();
  if(g.campaign?.honours&&g.campaign.won&&!root.querySelector('.honour-faces')){
   const layer=document.createElement('div');layer.className='honour-faces';
   g.campaign.honours.forEach((a,i)=>{
    if(!a.name)return;
    const slot=document.createElement('div');slot.style.left=116+i*212+'px';layer.append(slot);
    window.VoterPortraits.show(slot,[a.portrait||{initial:a.name[0]}],1);
   });
   root.append(layer);
  }
  if(newScene||!palette)colours();
  const key=g.gameId+':'+g.round+':'+g.phase;
  if(key!==phaseKey){
   // A newly attached OBS source shows the settled state on its first frame.
   since=performance.now()-(g.campaign?.resolvedAt&&g.phase!=='question'?Math.max(0,Date.now()-g.campaign.resolvedAt):newGame?g.id==='boss'?10000:2000:0);phaseKey=key;
   const health=g.id==='boss'?g.boss.name+'. Party health '+g.partyHp+' of 100. Boss health '+g.bossHp+' of '+g.bossMaxHp+'.':null;
   summary.textContent=[g.name,'Round '+g.round,g.phase==='question'?g.prompt:g.result?.text,health,...(g.options||[]).map((o,i)=>(i+1)+': '+o.name),g.phase==='question'?g.help:''].filter(Boolean).join('. ');
   board.setAttribute('role','img');
  }
  window.BossScore?.observe(g);
  if(g.id==='boss'&&!g.campaign)window.BossStage.observe(g);else if(newScene||g.campaign)window.BossStage.stop();
  window.GameSound?.observe(g,g.id);dirty=true;schedule();
 }
 const events=new EventSource('/chat-games/events'),connection=document.getElementById('connection');
 events.addEventListener('arcade-state',e=>{render(JSON.parse(e.data));connection.textContent='';});
 events.onerror=()=>{connection.textContent='Reconnecting…';};
})();
