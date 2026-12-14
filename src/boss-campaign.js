'use strict';
const {createHash}=require('node:crypto');
const makeTrial=require('./room-trials');
const enemies=[
 ['pumpkin','The Pumpkin King',104,'Thorn Slam','#ffad55'],
 ['frost','The Frost Wyrm',128,'Glacial Breath','#7deaff'],
 ['golem','The Candy Golem',148,'Candyquake','#e39dff'],
 ['regent','The Hollow Regent',192,'Midnight Toll','#ff795b'],
 ['bat','Belfry Bat',42,'Wing buffet','#ff836b'],
 ['mimic','Vault Mimic',52,'Snap','#ffd261'],
 ['grave','The Ash Knight',86,'Reaping','#f4cb85'],['mirror','The Reflection',76,'Echo','#fc5141']
].map(([id,name,hp,move,tint])=>({id,name,hp,move,tint}));
const {portrait}=require('./voter-portraits');
const awards=[
 ['Executioner','finishes'],['Guardian','blocks'],['Lifesaver','heals'],['Catalyst','charge'],['Hero of Midnight','points']
];
function honours(scores){
 const featured=new Set([scores[0]]);
 return awards.map(([title,stat])=>{
  const top=scores.reduce((a,b)=>(b[stat]||0)>(a?.[stat]||0)?b:a,null);
  if(!top)return {title};
  const best=stat==='points'?top:scores.find(s=>s[stat]===top[stat]&&!featured.has(s))||top;
  featured.add(best);
  return {title,name:best.name,portrait:best.portrait,value:best[stat],ties:scores.filter(s=>s[stat]===best[stat]).length-1};
 });
}
function contribution(record,pick,decision,m,view){
 const add=(k,n=1)=>record[k]=(record[k]||0)+n;
 add('points');
 if(view.solved&&pick===decision){add('points',2);add('solves')}
 if(!m||view.scene!=='fight')return;
 if(view.chargedBy)add('charge');
 if(pick!==decision)return;
 add('points');
 if(view.won&&!view.minor&&m.damage)add('finishes');
 if(m.action==='defend'&&m.bossAction==='attack'&&m.shield)add('blocks');
 if(m.usedPotion)add('heals',m.heal);
}
const upgrades=['Ember','Iron','Bloom'];
const rules=require('./midnight-rules');
function fresh(mode='normal'){return {version:1,mode,stage:0,scene:'map',hp:100,potions:mode==='story'?2:1,ward:0,cleared:[],perks:[0,0,0],scores:{},round:0,turn:0,meter:0,edge:0,wave:0}}
function valid(s){return s?.version===1&&Number.isInteger(s.stage)&&s.stage>=0&&s.stage<4&&(['map','upgrade','fight','rally'].includes(s.scene)||s.scene==='trial'&&s.trial?.prompt!=null)}
class Campaign{
 constructor(store,{restart=false,mode='normal',random=Math.random}={}){
  this.store=store;
  const saved=store?.load();
  this.random=random;
  const resume=!restart&&valid(saved)&&!!(saved.rooms||saved.round||saved.scene!=='map'||saved.stage);
  const r=this.run=resume?{...fresh(),...structuredClone(saved)}:fresh(mode);
  if(resume&&!saved.mode){
   r.rooms=['bat','mimic'];r.wave=r.stage;if(r.enemy>=4)r.slot=r.enemy-4;
   if(r.scene==='fight')Object.assign(r,{max:enemies[r.enemy].hp,ice:0,adds:0,combo:0,repeats:0,last:-1});
  }
  rules.roll(r,random);
  if(saved?.crowned)r.crowned=true;
  if(!resume||!saved.rooms)store?.save(structuredClone(r));
 }
 duel(chapter){
  const r=this.run;
  this.single=true;r.stage=chapter;
  r.perks=[Number(chapter>0),Number(chapter>1),Number(chapter>2)];
  r.mutation=null;rules.roll(r,this.random);this.enter(chapter);
 }
 open(g){
  const r=this.run;
  const enemy={...enemies[r.scene==='fight'?r.enemy:r.stage]};
  if(r.scene==='fight')enemy.hp=r.max;
  if(r.final&&r.scene==='fight')enemy.name='Midnight';
  const minor=r.scene==='fight'&&r.enemy>=4;
  g.round=++r.round;
  g.phase='question';g.votes=new Map();g.combat=null;g.result=null;
  g.boss=enemy;g.partyHp=r.hp;g.potions=r.potions;g.bossMaxHp=enemy.hp;
  g.bossHp=r.scene==='fight'?r.enemyHp:enemy.hp;
  g.bossGuard=!!r.guard;g.bossCharged=!!r.charge;g.focus=!!r.focus;g.bossHeals=0;
  const sealed=r.cleared.slice();
  this.view={crowned:!!r.crowned,scene:r.scene,campfire:!!r.campfire,stage:r.stage+1,turn:r.turn+1,minor,ward:r.ward,perks:[...r.perks],cleared:sealed,failed:[...(r.failed||[])],
   gate:enemies[r.stage].name,items:r.potions,tip:'',next:r.stage<3?enemies[r.stage+1]?.name:null};
  const v=this.view;
  Object.assign(v,{single:!!this.single,mode:r.mode,rooms:r.rooms.map(id=>({id,name:rules.rooms[id][0],reward:rules.rooms[id][1]})),meter:r.meter,edge:r.edge,life:r.life,mirror:r.mirror,scar:r.scar,wave:r.wave,mutation:minor?'':r.mutation,final:!!r.final,combo:r.combo||0,impHp:rules.impHp(r),impMax:rules.IMP_HP,ice:r.ice||0,need:r.need});
  if(r.scene==='trial'){
   v.trial=r.trial.prompt;
   g.prompt=v.trial.question+' · '+v.trial.clue;
   g.options=v.trial.options.map(name=>({name}));
  }else if(r.scene==='rally'){
   g.prompt='Last stand · Any vote counts';
   g.options=['Rise','Rally','Roar'].map(name=>({name}));
  }else if(r.scene==='map'){
   g.prompt='Choose a room or enter the boss gate.';
   g.options=[...v.rooms.map(x=>x.name),'Boss gate'].map((name,i)=>({name:sealed.includes(i)?'Cleared':name}));
   v.locked=r.rooms.map((id,i)=>!this.allowed(i));
  }else if(r.scene==='upgrade'){
   g.prompt='Choose a lasting upgrade for the party.';
   g.options=upgrades.map(name=>({name}));
  }else{
   g.options=['Attack','Defend','Heal'].map(name=>({name,command:name.toLowerCase()}));
   const read=rules.read(r);
   v.ready=r.meter===100&&!minor&&!v.impHp;
   if(v.impHp)g.options[0].name='Hit imp';
   if(v.ready)g.options[0].name='Unleash';
   const unleash=v.ready&&read.move!=='slam'&&read.counter!==0;
   v.advice=unleash?'1  Unleash':read.advice;
   v.tip=unleash?'1 Unleash ultimate · 2 or 3 to hold':read.text;
   g.prompt=v.tip;v.phase=read.phase;v.intent=read.move;v.frost=read.frost;v.counter=read.counter;v.exposed=!!r.exposed;
  }
  const important=v.intent==='slam'||v.final||v.ready||r.hp<=25;
  const slot=r.scene==='rally'?'rallySeconds':r.scene!=='fight'?'roomSeconds':important?'criticalSeconds':'seconds';
  v.seconds=g.pacing?.[slot]??(slot==='rallySeconds'?10:g.seconds);
  const duration=v.seconds*1000+(g.round===1?4200:0);
  g.endsAt=g.now()+duration;g.acceptUntil=g.endsAt+2000;
  g.arm(duration+2000,()=>g.resolve());
  return g.publish();
 }
 allowed(i){return this.view.scene!=='map'||(!this.view.cleared.includes(i)&&!(this.run.rooms[i]==='witch'&&this.run.hp<=15))}
 choose(g,i,round){
  if(g.phase!=='question'||this.view.scene!=='map'||round!==g.round||![0,1,2].includes(i)||!this.allowed(i))throw Error('Choose an open room on the current map.');
  return this.resolve(g,i);
 }
 enter(n,slot){
  const r=this.run,max=rules.health(r,enemies[n].hp);
  Object.assign(r,{scene:'fight',enemy:n,slot,max,enemyHp:max,turn:0,focus:false,charge:false,guard:n===2||n===3,combo:0,impHp:0,ice:0,stun:false,final:false,exposed:false,repeats:0,last:-1});
 }
 visit(i){
  const r=this.run;
  if(i===2){this.enter(r.stage);return 'Entering '+enemies[r.stage].name}
  const id=r.rooms[i],[name,reward,n]=rules.rooms[id];
  if(n!==undefined){this.enter(n,i);return name+' · '+reward}
  r.trial=makeTrial(id,i,this.random);
  r.scene='trial';
  return name+' · Solve for '+reward;
 }
 solve(g,pick){
  const r=this.run,v=this.view,{slot:i,answer,prompt:{id}}=r.trial;
  delete r.trial;
  v.answer=answer;
  v.solved=pick===answer;
  if(v.solved)v.prize=id;
  if(!v.solved){
   (r.failed??=[]).push(i);
   return this.leave(i,'Missed · No reward');
  }
  let reward=rules.rooms[id][1];
  if(id==='fire'){
   const heal=Math.min(32,100-r.hp);
   v.campfire=r.campfire=true;
   r.hp+=heal;r.ward+=32-heal;
   reward='+'+heal+' HP'+(heal<32?' · +'+(32-heal)+' ward':'');
  }
  if(id==='forge')r.edge+=7;
  if(id==='witch'){r.hp-=15;r.edge+=12}
  g.partyHp=r.hp;v.edge=r.edge;v.ward=r.ward;
  return this.leave(i,'Solved · '+reward);
 }
 leave(i,text){
  const r=this.run;
  r.cleared.push(i);
  if(r.cleared.length===2){this.enter(r.stage);this.view.gateEntry=true}
  else r.scene='map';
  return text;
 }
 fail(){
  const r=this.run;
  if(r.life){r.hp=55;r.life=false;return 'Graveyard sigil · Returned with 55 HP'}
  if(!r.spent){
   r.scene='rally';r.spent=true;
   r.need=Math.max(1,Math.min(12,Math.ceil((r.peak||1)*.5)));
   return 'Last stand · Rally to revive the hero';
  }
  this.view.lost=true;
  if(this.single)return 'The boss holds the gate';
  return ['nightmare','endless'].includes(r.mode)?'The run ends here':'Party down · Resume at the chapter gate';
 }
 fight(g,i){
  const r=this.run,v=this.view;
  v.before={hp:r.hp,potions:r.potions,ward:r.ward,meter:r.meter};
  const m=g.combat=rules.battle(r,i,g.votes.size);
  v.impHp=m.impHp;
  v.chargedBy=m.chargedBy;
  r.peak=Math.max(r.peak||0,g.votes.size);
  g.bossHp=r.enemyHp;g.partyHp=r.hp;g.potions=r.potions;
  Object.assign(v,{ward:r.ward,meter:r.meter,combo:r.combo,scar:r.scar});
  if(!r.hp){const message=this.fail();g.partyHp=r.hp;v.life=r.life;return message}
  if(r.enemyHp){
   const tag=m.thaw?'Ice broken · +8 damage':m.shards?'Shell broken · +8 ward':m.rewind?'Time stolen · +12 charge':m.impDamage?(m.impHp?'Imp −'+m.impDamage+' HP':'Imp down · Boss exposed'):m.ultimate?'Crowd ultimate':m.perfect?'Perfect block · Stunned':m.caught?'Countered':m.shattered?'Armour shattered':m.critical?'Critical':m.frozen?'Frozen':m.heal?'Heal +'+m.heal:m.action==='heal'?'No heal':m.action==='defend'?'Power ready':m.action==='wait'?'Chat waited':'Attack';
   v.shift=!v.minor&&v.phase===1&&r.enemyHp<=r.max*.5;
   return tag+(m.damage?' · Dealt '+m.damage:'')+'   /   '+(m.scorch?'Imp fire +4 · ':'')+m.move+(m.hit?' −'+m.hit+' HP':'')+(m.bossHeal?' +'+m.bossHeal:'')+(m.absorbed?' · Ward −'+m.absorbed:'');
  }
  if(r.enemy===3&&!r.final){
   const max=rules.health(r,84);
   Object.assign(r,{final:true,max,enemyHp:max,turn:0,impHp:0,guard:false,charge:false,stun:false,exposed:false});
   v.falseDawn=true;
   return 'Midnight strikes · The Regent rises';
  }
  v.won=true;
  r.focus=r.guard=r.charge=false;r.turn=0;
  if(v.minor){
   if(r.enemy===4)r.potions++;
   if(r.enemy===5)r.ward+=24;
   if(r.enemy===6)r.life=true;
   if(r.enemy===7)r.mirror=true;
   g.potions=r.potions;v.ward=r.ward;
   v.prize=r.rooms[r.slot];
   return this.leave(r.slot,rules.rooms[r.rooms[r.slot]][1]+' earned');
  }
  r.wave++;
  if(this.single)return g.boss.name+' defeated';
  if(r.stage===3&&r.mode!=='endless')return 'The Hollow Regent falls · The valley is free';
  const restored=Math.min(100-r.hp,(r.mode==='story'?35:r.mode==='nightmare'?10:20)+10*r.perks[2]);
  r.hp+=restored;r.ward=0;r.edge=0;r.campfire=false;r.scene='upgrade';
  return 'Chapter clear · +'+restored+' HP · Choose an upgrade';
 }
 resolve(g,hostPick){
  if(g.phase!=='question')return g.getState();
  g.cancel(g.timer);
  const r=this.run,v=this.view;
  const counts=[0,0,0];
  for(const pick of g.votes.values())counts[pick]++;
  const max=Math.max(...counts);
  const leaders=[0,1,2].filter(i=>counts[i]===max&&this.allowed(i));
  const decision=hostPick??(max?leaders[Math.floor(g.random()*leaders.length)]:-1);
  const pick=decision;
  let text;
  if(v.scene==='fight')text=this.fight(g,pick);
  else if(v.scene==='rally'){
   if(g.votes.size>=r.need){r.hp=g.partyHp=50;r.scene='fight';text='The crowd answers · +50 HP'}
   else text=this.fail();
  }else if(pick<0)text='Waiting for chat · Vote to continue';
  else if(v.scene==='map'){
   text=this.visit(pick);
  }else if(v.scene==='trial'){
   text=this.solve(g,pick);
  }else{
   const capped=r.perks[pick]>=5;
   if(capped)r.hp=Math.min(100,r.hp+20);else r.perks[pick]++;
   r.stage=(r.stage+1)%4;r.cleared=[];r.failed=[];r.scene='map';r.rooms=null;r.mutation=null;
   rules.roll(r,this.random);
   if(!capped&&pick===2)r.hp=Math.min(100,r.hp+10);
   r.final=false;
   text=(capped?'Recovered up to 20 HP':upgrades[pick]+' unlocked')+' · Chapter '+(r.stage+1);
  }
  let tracked=Object.keys(r.scores).length;
  for(const [key,pick] of g.votes){
   const player=g.players.get(key);
   const hash=createHash('sha256').update(key).digest('hex');
   if(r.scores[hash]||tracked<2000){
    if(!r.scores[hash])tracked++;
    const record=r.scores[hash]??={name:player.username,points:0};
    if(!record.portrait?.photo)record.portrait=portrait(player);
    contribution(record,pick,decision,g.combat,v);
    player.score=record.points;
   }
  }
  // Rotate recognition among actual supporters of the winning play.
  const play=v.solved?'Puzzle solved':g.combat?.perfect?'Perfect block':
   g.combat?.shattered?'Shell breaker':g.combat?.ultimate?'Ultimate':
   g.combat?.impDamage&&!g.combat.impHp?'Imp slayer':v.won?'Final blow':
   g.combat?.usedPotion&&v.before.hp<=40?'Clutch heal':v.scene==='map'&&!v.host&&pick>=0&&
   counts[pick]===1+Math.max(...counts.filter((_,i)=>i!==pick))?'Deciding vote':'';
  if(play){
   const voters=[...g.votes].filter(([,n])=>n===pick);
   if(voters.length){
    const [key]=voters[g.round%voters.length];
    const player=g.players.get(key);
    if(player)v.spotlight={play,name:player.username,allies:voters.length-1};
   }
  }
  const done=v.lost||v.won&&!v.minor&&(this.single||v.stage===4&&r.mode!=='endless');
  const ranks=Object.values(r.scores).sort((a,b)=>b.points-a.points);
  if(done)v.honours=honours(ranks);
  v.mvp=ranks[0]?{name:ranks[0].name,points:ranks[0].points,ties:ranks.filter(m=>m.points===ranks[0].points).length}:null;
  v.contributors=ranks.length;
  v.host=hostPick!=null;
  g.result={text,counts,winner:pick,action:pick,success:!!(v.won||v.solved)};
  v.resolvedAt=g.now();
  v.gateEntry=!!v.gateEntry;
  const delay=v.falseDawn?7200:v.gateEntry?(v.scene==='map'?9300:7400):5000;
  g.phase=done?'completed':'reveal';g.endsAt=done?null:v.resolvedAt+delay;
  v.leaders=ranks.slice(0,5).map(({name,points})=>({name,points}));
  if(r.mode==='endless'){
   const board=this.store?.leaderboard?.()||[];
   v.records=board;
   if(done){
    v.records=[...board,{name:v.mvp?.name||'Chat',wave:r.wave,points:v.mvp?.points||0}].sort((a,b)=>b.wave-a.wave||b.points-a.points).slice(0,5);
    this.store?.saveBoard?.(v.records);
   }
  }
  if(v.lost){
   if(['nightmare','endless'].includes(r.mode))this.run={...fresh(r.mode),crowned:!!r.crowned};
   else Object.assign(r,{scene:'map',cleared:[],failed:[],campfire:false,ward:0,hp:100,potions:r.mode==='story'?2:1,turn:0,focus:false,guard:false,charge:false,edge:0,mirror:false,final:false});
  }
  this.store?.save(done&&!v.lost?{...fresh(r.mode),crowned:true}:structuredClone(this.run));
  g.track(done?'game_completed':'round_completed',{chapter:v.stage,scene:v.scene,votes:g.votes.size,counts,result:text,success:g.result.success});
  if(!done)g.arm(delay,()=>g.nextRound());
  return g.publish();
 }
}
module.exports={Campaign};
