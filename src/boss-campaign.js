'use strict';
const {createHash}=require('node:crypto');
const enemies=[
 ['pumpkin','The Pumpkin King',104,'Thorn Slam','#ffad55'],
 ['frost','The Frost Wyrm',128,'Glacial Breath','#7deaff'],
 ['golem','The Candy Golem',148,'Candyquake','#e39dff'],
 ['regent','The Hollow Regent',192,'Midnight Toll','#ff795b'],
 ['bat','Belfry Bat',42,'Wing buffet','#ff836b'],
 ['mimic','Vault Mimic',52,'Snap','#ffd261']
].map(([id,name,hp,move,tint])=>({id,name,hp,move,tint}));
const upgrades=['Ember','Iron','Bloom'];
const rooms=['Belfry','Vault','Boss gate'];
function fresh(){return {version:1,stage:0,scene:'map',hp:100,potions:2,ward:0,cleared:[],perks:[0,0,0],scores:{},round:0,turn:0}}
function valid(s){return s?.version===1&&Number.isInteger(s.stage)&&s.stage>=0&&s.stage<4&&['map','upgrade','fight'].includes(s.scene)}
class Campaign{
 constructor(store,{restart=false}={}){
  this.store=store;
  const saved=store?.load();
  this.run=!restart&&valid(saved)?structuredClone(saved):fresh();
  if(restart){
   if(saved?.crowned)this.run.crowned=true;
   store?.save(structuredClone(this.run));
  }
 }
 open(g){
  const r=this.run;
  const enemy=enemies[r.scene==='fight'?r.enemy:r.stage];
  const minor=r.scene==='fight'&&r.enemy>=4;
  g.round=++r.round;
  g.phase='question';g.votes=new Map();g.combat=null;g.result=null;
  g.boss=enemy;g.partyHp=r.hp;g.potions=r.potions;g.bossMaxHp=enemy.hp;
  g.bossHp=r.scene==='fight'?r.enemyHp:enemy.hp;
  g.bossGuard=!!r.guard;g.bossCharged=!!r.charge;g.focus=!!r.focus;g.bossHeals=0;
  const sealed=r.cleared.slice();
  this.view={crowned:!!r.crowned,scene:r.scene,stage:r.stage+1,turn:r.turn+1,minor,ward:r.ward,perks:[...r.perks],cleared:sealed,
   gate:enemies[r.stage].name,items:r.potions,tip:'',next:r.stage<3?enemies[r.stage+1]?.name:null};
  if(r.scene==='map'){
   g.prompt='Choose a room or enter the boss gate.';
   g.options=rooms.map((name,i)=>({name:sealed.includes(i)?'Cleared':name}));
  }else if(r.scene==='upgrade'){
   g.prompt='Choose a lasting upgrade for the party.';
   g.options=upgrades.map(name=>({name}));
  }else{
   g.prompt='Choose one action for the party.';
   g.options=['Attack','Defend','Heal'].map(name=>({name,command:name.toLowerCase()}));
   this.view.tip=r.charge?'Charged hit incoming · Defend':r.focus?'Power hit ready · Attack':r.guard?'Armoured · Defend to charge a power hit':
    minor?(r.enemy===4?'Win an extra potion':'Win a 24 HP shield'):['Defend to double your next attack','Watch for a charged breath','Power hits break armour','Watch for armour and charged hits'][r.stage];
  }
  const duration=g.seconds*1000+(g.round===1?4200:0);
  g.endsAt=g.now()+duration;g.acceptUntil=g.endsAt+2000;
  g.arm(duration+2000,()=>g.resolve());
  return g.publish();
 }
 allowed(i){return this.view.scene!=='map'||!this.view.cleared.includes(i)}
 choose(g,i,round){
  if(g.phase!=='question'||this.view.scene!=='map'||round!==g.round||![0,1,2].includes(i)||!this.allowed(i))throw Error('Choose an open room on the current map.');
  return this.resolve(g,i);
 }
 enter(n){
  const r=this.run;
  Object.assign(r,{scene:'fight',enemy:n,enemyHp:enemies[n].hp,turn:0,focus:false,charge:false,guard:n===2||n===3});
 }
 fight(g,i){
  const r=this.run,v=this.view;
  const action=['attack','defend','heal'][i]||'wait';
  const [ember,iron,bloom]=r.perks;
  const focused=r.focus&&i===0;
  const damage=i===0?Math.min(r.enemyHp,Math.ceil((28+6*ember)*(focused?2:r.guard?.5:1))):0;
  if(i===0)r.focus=false;
  if(i===1)r.focus=true;
  const heal=i===2&&r.potions?Math.min(100-r.hp,40+10*bloom):0;
  if(heal)r.potions--;
  r.hp+=heal;r.enemyHp-=damage;
  const charged=r.charge;
  const cycle=r.turn%4;
  const charging=(r.enemy===1||r.enemy===3)&&cycle===0;
  const guarding=(r.enemy===2||r.enemy===3)&&cycle===2;
  const bossAction=!r.enemyHp?null:charged?'attack':charging?'charge':guarding?'defend':'attack';
  const power=bossAction==='attack'?[14,19,22,26,6,9][r.enemy]*(charged?2:1):0;
  const afterBlock=Math.max(0,Math.ceil(power*(i===1?.25:1))-iron*3);
  const absorbed=v.minor?0:Math.min(r.ward,afterBlock);
  r.ward-=absorbed;
  const hit=Math.min(r.hp,afterBlock-absorbed);
  r.hp-=hit;
  r.guard=guarding&&bossAction==='defend';r.charge=bossAction==='charge';r.turn++;
  const move=!bossAction?'':r.guard?'Armour':r.charge?'Charging':g.boss.move;
  g.combat={action,damage,shield:power-hit,heal,hit,bossAction,bossHeal:0,move,usedPotion:heal>0,focused,chargedStrike:charged,absorbed};
  g.bossHp=r.enemyHp;g.partyHp=r.hp;g.potions=r.potions;
  v.ward=r.ward;
  if(!r.hp){v.lost=true;return 'Party down · Resume at this chapter with full health'}
  if(r.enemyHp){
   const party=i===0?'Dealt '+damage:i===1?'Power hit ready':i===2?heal?'Restored '+heal:r.potions?'Full health · Potion saved':'Out of potions':'Chat waited';
   return party+'   ·   '+move+(hit?' −'+hit+' HP':'')+(absorbed?'  ·  Shield absorbed '+absorbed:'');
  }
  v.won=true;
  r.focus=r.guard=r.charge=false;r.turn=0;
  if(v.minor){
   const room=r.enemy-4;
   r.cleared.push(room);
   if(room===0)r.potions++;else r.ward=24;
   g.potions=r.potions;v.ward=r.ward;
   if(r.cleared.length===2)this.enter(r.stage);else r.scene='map';
   return (room===0?'Potion found · +1 heal':'Iron ward found · Blocks 24 boss damage')+' · '+(r.scene==='map'?'Back to map':'Boss gate opens');
  }
  if(r.stage===3)return 'The Hollow Regent falls · The valley is free';
  const restored=Math.min(100-r.hp,35+10*bloom);
  r.hp+=restored;r.ward=0;r.scene='upgrade';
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
  let tracked=Object.keys(r.scores).length;
  for(const [key,pick] of g.votes){
   const player=g.players.get(key);
   const hash=createHash('sha256').update(key).digest('hex');
   if(r.scores[hash]||tracked<2000){
    if(!r.scores[hash])tracked++;
    const record=r.scores[hash]??={name:player.username,points:0};
    // Participation always counts. Backing the winning combat action earns one more.
    record.points+=1+Number(v.scene==='fight'&&pick===decision);
    player.score=record.points;
   }
  }
  const pick=decision;
  let text;
  if(v.scene==='fight')text=this.fight(g,pick);
  else if(pick<0)text='Waiting for chat · Vote to continue';
  else if(v.scene==='map'){
   this.enter(pick===2?r.stage:4+pick);
   text=(hostPick!=null?'Host chose ':'Entering ')+rooms[pick]+' · '+enemies[r.enemy].name;
  }else{
   r.perks[pick]++;r.stage++;r.cleared=[];r.scene='map';
   if(pick===2)r.hp=Math.min(100,r.hp+10);
   text=upgrades[pick]+' unlocked · Chapter '+(r.stage+1);
  }
  const done=v.lost||v.won&&!v.minor&&v.stage===4;
  const ranks=Object.values(r.scores).sort((a,b)=>b.points-a.points);
  v.mvp=ranks[0]?{...ranks[0],ties:ranks.filter(m=>m.points===ranks[0].points).length}:null;
  v.contributors=ranks.length;
  v.host=hostPick!=null;
  g.result={text,counts,winner:pick,action:pick,success:!!v.won};
  v.resolvedAt=g.now();
  v.gateEntry=!!(v.won&&v.minor&&r.scene==='fight');
  const delay=v.gateEntry?7400:5000;
  g.phase=done?'completed':'reveal';g.endsAt=done?null:v.resolvedAt+delay;
  if(v.lost)Object.assign(r,{scene:'map',cleared:[],ward:0,hp:100,potions:2,turn:0,focus:false,guard:false,charge:false});
  this.store?.save(done&&!v.lost?{...fresh(),crowned:true}:structuredClone(r));
  g.track(done?'game_completed':'round_completed',{chapter:v.stage,scene:v.scene,votes:g.votes.size,counts,result:text,success:!!v.won});
  if(!done)g.arm(delay,()=>g.nextRound());
  return g.publish();
 }
}
module.exports={Campaign};
