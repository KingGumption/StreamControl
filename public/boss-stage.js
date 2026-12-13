(() => {
 let timers=[],key='',lastGame='';
 function clear(){timers.forEach(clearTimeout);timers=[];}
 function later(fn,delay){timers.push(setTimeout(fn,delay));}
 window.BossStage={
  stop(){clear();key='';lastGame='';},
  observe(g){
   const stage=document.getElementById('bossStage');if(!stage)return;
   const next=`${g.gameId}:${g.round}:${g.phase}`;if(next===key)return;
   const partyPose=name=>{stage.dataset.partyPose=name;};
   const first=lastGame!==g.gameId;lastGame=g.gameId;key=next;clear();
   const callout=stage.querySelector('.combat-callout');
   const id=['pumpkin','frost','golem'].includes(g.boss?.id)?g.boss.id:'pumpkin';stage.dataset.boss=id;stage.dataset.hit=String(Boolean(g.combat?.hit));stage.dataset.move=String(g.combat?.style??0);
   const pose=(name,message='')=>{
    stage.dataset.pose=name;
    callout.textContent=message;const effect=name==='attack'?['slam','breath','sweep'][Number(stage.dataset.move)]:name==='blocked'||name==='guard'?'block':name==='healing'||name==='boss-heal'?'heal':name==='charge'?'charge':null;if(effect&&!first&&g.phase!=='question')window.GameSound?.effect(effect,`${next}:${name}`);};
   if(g.phase==='question'){partyPose('idle');pose(g.battle?.bossCharged?'charge':g.battle?.bossGuard?'guard':'idle','');stage.dataset.enraged=String(Boolean(g.battle?.enraged));return;}
   if(first){partyPose(g.phase==='completed'?(g.result?.success?'victory':'defeat'):'idle');pose(g.phase==='completed'?(g.result?.success?'defeat':'victory'):'idle',g.phase==='completed'?(g.result?.success?'BOSS DEFEATED':'THE BOSS WINS'):'');return;}
   // The sequence visualises the authoritative totals; it does not change damage.
   const combat=g.combat||{};partyPose(combat.action==='attack'?'attack':combat.action==='defend'?'defend':combat.heal?'heal':'idle');
   pose(combat.damage?'hit':combat.heal?'healing':combat.action==='defend'?'blocked':'idle',combat.damage?`−${combat.damage} BOSS HP`:combat.heal?`+${combat.heal} TEAM HP`:combat.action==='defend'?'PARTY DEFENDS':'PARTY WAITS');
   if(g.phase==='completed'&&g.result?.success){later(()=>{pose('defeat','BOSS DEFEATED');partyPose('victory');},950);return;}
   if(combat.bossAction&&combat.bossAction!=='attack'){
    later(()=>{partyPose('idle');pose(combat.bossAction==='heal'?'boss-heal':combat.bossAction==='defend'?'guard':'charge',combat.bossAction==='heal'?`+${combat.bossHeal} BOSS HP`:combat.bossAction==='defend'?'BOSS RAISES ITS GUARD':'BOSS STORES POWER');},1300);
    later(()=>{partyPose(g.phase==='completed'?'defeat':'idle');if(g.phase==='completed')pose('victory','THE BOSS WINS');},4000);return;
   }
   later(()=>{partyPose(combat.action==='defend'?'defend':'idle');pose('windup',combat.move||g.bossMove);},1000);
   later(()=>{partyPose(combat.hit?'hit':'defend');pose('attack',combat.hit?`−${combat.hit} TEAM HP`:'ATTACK BLOCKED');},1700);
   if(combat.shield)later(()=>pose('blocked',`${combat.shield} DAMAGE BLOCKED`),2450);
   later(()=>{partyPose(g.phase==='completed'?'defeat':'idle');pose(g.phase==='completed'?'victory':'idle',g.phase==='completed'?'THE BOSS WINS':'READY FOR THE NEXT TURN');},4000);
  }
 };
})();
