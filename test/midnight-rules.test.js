const {test}=require('node:test');
const assert=require('node:assert/strict');
const {ArcadeGames}=require('../src/arcade-games');
const {battle}=require('../src/midnight-rules');
function play(mode='normal'){
 let save,board=[];
 const store={load:()=>save,save:v=>save=v,leaderboard:()=>board,saveBoard:v=>board=v};
 const game=new ArcadeGames({campaignStore:store,random:()=>0,schedule:()=>1,cancel(){}});
 function resume(){
  game.stop();
  game.start('boss',{opponent:'campaign',difficulty:mode});
  return game.campaign.run;
 }
 const run=resume();
 function pick(n,count=1){
  for(let j=0;j<count;j++)game.handleChatEvent({text:String(n),platform:'twitch',user:{id:'p'+j,username:'P'+j}});
  game.next();if(game.phase==='reveal')game.next();
 }
 return {game,run,resume,pick,save:()=>save,board:()=>board};
}
test('each mode sets starting resources, stores the map and resumes the same run',()=>{
 for(const mode of ['story','normal','nightmare','endless']){
  const {run,resume}=play(mode);
  assert.equal(run.potions,mode==='story'?2:1);
  assert.deepEqual(resume(),run);
 }
});
test('forge, curse, fire, mirror and graveyard earn real rewards',()=>{
 for(const id of ['forge','witch','fire','mirror','grave']){
  const {game,run,pick}=play();
  run.rooms=[id,'bat'];run.hp=60;pick(1);
  if(run.trial)pick(run.trial.answer+1);
  while(game.campaign.view.scene==='fight')pick(game.bossCharged?2:1);
  assert.deepEqual(run.cleared,[0]);
  if(id==='fire')assert.equal(run.hp,92);
  if(id==='forge')assert.equal(run.edge,7);
  if(id==='witch'){assert.equal(run.hp,45);assert.equal(run.edge,12)}
  if(id==='mirror'){assert.ok(run.mirror);pick(3);pick(1);assert.equal(run.enemyHp,48)}
  if(id==='grave'){assert.ok(run.life);pick(3);run.hp=1;pick(1);assert.equal(run.hp,55);assert.equal(run.life,false)}
 }
});
test('perfect block reflects, stuns and builds a critical hit',()=>{
 const {game,run}=play();game.campaign.enter(1);
 battle(run,0,1);const block=battle(run,1,1);
 assert.ok(block.perfect&&block.damage===16&&run.stun);
 const hit=battle(run,0,1);assert.equal(hit.hit,0);assert.equal(hit.bossAction,'stun');
});
test('golem armour breaks for an exposed turn and imps clear on attack',()=>{
 const {game,run}=play();game.campaign.enter(2);
 battle(run,1,1);assert.ok(battle(run,0,1).shattered);
 assert.ok(battle(run,0,1).damage>28);
 game.campaign.enter(0);battle(run,1,1);battle(run,1,1);assert.equal(run.impHp,24);
 const hp=run.enemyHp;run.meter=100;
 const hit=battle(run,0,1);assert.equal(run.impHp,0);
 assert.equal(hit.impDamage,24);assert.equal(run.enemyHp,hp);
 assert.equal(run.meter,100);assert.equal(battle(run,0,1).ultimate,true);
});
test('one ballot per person charges ultimate, last stand needs unique voters and only fires once',()=>{
 const {game,run,pick}=play();pick(3);run.meter=100;run.hp=1;pick(1,6);
 assert.equal(run.scene,'rally');assert.equal(run.meter,0);assert.equal(run.need,3);
 pick(3,3);assert.equal(run.hp,50);assert.equal(run.scene,'fight');
 run.hp=1;run.turn=2;pick(2);assert.equal(game.phase,'completed');
});
test('midnight is a second encounter and endless deaths post a high score',()=>{
 const {game,run,pick,board,save}=play('endless');run.stage=3;run.wave=3;pick(3);
 run.enemyHp=1;pick(1);assert.equal(run.final,true);assert.equal(run.wave,3);
 run.enemyHp=1;pick(1);assert.equal(run.scene,'upgrade');assert.equal(run.wave,4);
 pick(2);assert.equal(run.stage,0);pick(3);run.hp=1;run.spent=true;pick(1);
 assert.equal(game.phase,'completed');assert.equal(board()[0].wave,4);assert.equal(save().stage,0);
});
test('single fights cannot replace an existing campaign save',()=>{
 const {game,pick,save}=play();pick(3);const old=structuredClone(save());
 game.stop();game.start('boss',{opponent:'regent'},{single:true});
 assert.equal(game.boss.id,'regent');pick(1);assert.deepEqual(save(),old);
});

test('a newly full meter waits for a later attack and can be held',()=>{
 const {game,run}=play();game.campaign.enter(1);run.meter=99;
 assert.equal(battle(run,0,1).ultimate,false);assert.equal(run.meter,100);
 assert.equal(battle(run,1,1).ultimate,false);assert.equal(run.meter,100);
 assert.equal(battle(run,0,1).ultimate,true);assert.equal(run.meter,0);
});
test('room, fight, danger and rally ballots honour individual durations',()=>{
 const {game,pick}=play();game.stop();
 game.start('boss',{opponent:'campaign',roomSeconds:15,seconds:18,criticalSeconds:25,rallySeconds:9},{restart:true});
 const run=game.campaign.run;
 assert.equal(game.campaign.view.seconds,15);
 pick(3);assert.equal(game.campaign.view.seconds,18);
 run.meter=100;pick(2);assert.equal(game.campaign.view.seconds,25);
 run.hp=1;run.stun=false;run.meter=0;run.turn=0;pick(1);assert.equal(game.campaign.view.seconds,9);
});
test('the last victory credits five award categories and preserves the winning voter',()=>{
 const {game,run,pick}=play();run.stage=3;pick(3);
 run.enemyHp=1;pick(1);run.enemyHp=1;pick(1);
 assert.equal(game.phase,'completed');
 const list=game.campaign.view.honours;
 assert.equal(list.length,5);assert.equal(list[0].name,'P0');assert.equal(list[4].name,'P0');
});
test('substitute takes reflected damage and remains through healing and reload',()=>{
 const {game,run,pick,resume}=play();pick(3);
 run.charge=true;run.impHp=24;run.meter=100;run.hp=70;
 const hp=run.enemyHp;pick(2);
 assert.equal(run.impHp,14);assert.equal(run.enemyHp,hp);
 pick(3);assert.equal(run.impHp,14);
 const restored=resume();assert.equal(restored.impHp,14);
 assert.equal(game.options[0].name,'Hit imp');assert.equal(game.campaign.view.ready,false);
 pick(1);assert.equal(restored.impHp,0);assert.equal(restored.enemyHp,hp);
 assert.equal(game.options[0].name,'Unleash');
});
test('a lethal strike cancels the summon and a new encounter clears the substitute',()=>{
 const {game,run}=play();game.campaign.enter(0);run.turn=1;run.enemyHp=1;
 assert.equal(battle(run,0,1).summoned,false);
 run.impHp=24;game.campaign.enter(1);assert.equal(run.impHp,0);
});

test('room trials keep the answer private, survive timeout and resume, and consume a failed attempt',()=>{
 for(const id of ['forge','fire','witch']){
  const {game,run,pick,resume}=play();
  run.rooms=[id,'bat'];run.hp=60;
  pick(1);
  const trial=structuredClone(run.trial);
  assert.equal(game.campaign.view.scene,'trial');
  assert.equal('answer' in game.campaign.view,false);
  assert.deepEqual(game.campaign.view.trial,trial.prompt);
  assert.equal(new Set(game.options.map(o=>o.name)).size,3);
  pick(1,0);
  assert.deepEqual(run.trial,trial);
  const saved=resume();
  assert.deepEqual(saved.trial,trial);
  pick((trial.answer+1)%3+1);
  assert.equal(saved.scene,'map');
  assert.deepEqual(saved.failed,[0]);
  assert.equal(game.campaign.allowed(0),false);
  assert.equal(saved.hp,60);assert.equal(saved.edge,0);
  assert.equal(saved.ward,0);assert.equal(saved.trial,undefined);
 }
});
test('two puzzle wins open the gate and spill excess healing into ward',()=>{
 const {run,pick,game}=play();
 run.rooms=['forge','fire'];
 pick(1);pick(run.trial.answer+1);
 pick(2);pick(run.trial.answer+1);
 assert.equal(run.scene,'fight');assert.equal(game.boss.id,'pumpkin');
 assert.equal(run.edge,7);assert.equal(run.ward,32);
});
test('generated puzzles each have one answer that satisfies the visible clue',()=>{
 const make=require('../src/room-trials');
 let seed=7;
 const rand=()=>((seed=seed*16807%2147483647)/2147483647);
 for(const id of ['forge','witch','fire'])for(let i=0;i<200;i++){
  const {answer,prompt:{options,clue}}=make(id,0,rand);
  const valid=options.filter(o=>{
   if(id==='forge'){
    const [a,b]=clue.match(/\d+/g).map(Number);
    return o.split(' + ').map(Number).reduce((x,y)=>x+y,a)===b;
   }
   if(id==='witch'){
    const [,a,,,b]=clue.split(/\s+/);
    return o.includes(a)&&!o.includes(b);
   }
   const row=clue.split(/\s+/);
   return row[row.indexOf('?')-4]===o;
  });
  assert.deepEqual(valid,[options[answer]]);
 }
});

test('guardian signatures reward the right response and spare the player after an imp breaks',()=>{
 const {game,run}=play();
 function enter(n){
  Object.assign(run,{hp:100,meter:0,ward:0,mutation:''});
  game.campaign.enter(n);
 }
 enter(0);run.impHp=24;
 const burn=battle(run,2,1);
 assert.ok(burn.scorch);assert.equal(burn.hit,18);
 const clear=battle(run,0,1);
 assert.equal(clear.scorch,false);assert.equal(clear.damage,0);assert.equal(clear.impHp,0);
 enter(1);run.ice=2;
 const ice=battle(run,0,1);
 assert.ok(ice.thaw);assert.equal(ice.damage,36);assert.equal(run.ice,0);
 enter(2);run.focus=true;
 const shell=battle(run,0,1);
 assert.equal(shell.shards,8);assert.equal(shell.absorbed,8);assert.equal(shell.hit,12);
 enter(3);Object.assign(run,{last:0,repeats:2});
 const changed=battle(run,1,1);
 assert.ok(changed.rewind);assert.equal(changed.chargedBy,22);
 enter(3);Object.assign(run,{last:0,repeats:2});
 const repeated=battle(run,0,1);
 assert.ok(repeated.caught);assert.equal(repeated.rewind,false);assert.equal(repeated.chargedBy,10);
});
test('spotlights credit a real winning ballot and only correct solvers earn extra points',()=>{
 const {run,game,pick}=play();
 run.rooms=['fire','bat'];pick(1);
 const correct=run.trial.answer;
 for(let j=0;j<3;j++){
  game.handleChatEvent({text:String((correct+(j===2?1:0))%3+1),platform:'twitch',user:{id:'n'+j,username:'Solver'+j}});
 }
 game.next();
 const v=game.getState().campaign;
 assert.equal(v.spotlight.play,'Puzzle solved');assert.equal(v.spotlight.allies,1);
 assert.match(v.spotlight.name,/^Solver[01]$/);
 assert.equal(v.prize,'fire');
 for(const record of Object.values(run.scores))if(record.name.startsWith('Solver')){
  assert.equal(record.points,record.name==='Solver2'?1:3);
 }
 game.next();assert.equal(game.campaign.view.spotlight,undefined);
 assert.equal(game.campaign.view.campfire,true);
});
