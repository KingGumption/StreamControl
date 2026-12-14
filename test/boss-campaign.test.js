const test=require('node:test'),assert=require('node:assert/strict');
const {ArcadeGames}=require('../src/arcade-games');
function fixture(){
 let saved;
 const launch=()=>{
  const game=new ArcadeGames({random:()=>0,schedule:()=>1,cancel(){},campaignStore:{load:()=>saved,save:s=>saved=s}});
  game.start('boss',{opponent:'campaign'});return game;
 };
 return launch;
}
function vote(g,n,id='guest'){
 return g.handleChatEvent({platform:'youtube',user:{id,username:'Sam'},text:String(n)});
}
function turn(g,n){
 if(n)assert.ok(vote(g,n));
 g.next();if(g.phase==='reveal')g.next();
}
test('host route, locked rooms, checkpoint and shield carry through the gate',()=>{
 const launch=fixture();let g=launch();
 assert.throws(()=>g.campaign.choose(g,1,0));
 g.campaign.choose(g,1,1);g.next();assert.equal(g.boss.id,'mimic');
 turn(g,1);g.stop();g=launch();assert.equal(g.bossHp,24);
 turn(g,1);assert.equal(g.campaign.view.ward,24);
 assert.equal(vote(g,2),false);assert.throws(()=>g.campaign.choose(g,1,g.round));
 turn(g,1);turn(g,1);turn(g,1);
 assert.equal(g.boss.id,'pumpkin');assert.equal(g.potions,2);
 const hp=g.partyHp;turn(g,1);assert.equal(g.partyHp,hp);assert.equal(g.campaign.view.ward,10);
});
test('maps wait for participation, standalone leaves progress intact and defeat restarts the chapter',()=>{
 const launch=fixture(),g=launch();
 turn(g);assert.equal(g.campaign.view.scene,'map');turn(g,3);
 while(g.campaign.view.scene==='fight')turn(g,1);
 turn(g,2);turn(g,3);assert.equal(g.boss.id,'frost');
 for(let i=0;i<14&&g.phase!=='completed';i++)turn(g);
 assert.equal(g.phase,'completed');assert.equal(g.result.success,false);
 g.stop();g.start('boss',{opponent:'golem'});assert.equal(g.campaign,null);
 const retry=launch();assert.equal(retry.campaign.view.stage,2);assert.equal(retry.partyHp,100);
 assert.deepEqual(retry.campaign.view.perks,[0,1,0]);
});
test('all four gates, both rooms per chapter, upgrades, MVP and permanent crown',()=>{
 const launch=fixture(),g=launch(),seen=new Set();
 for(let i=0;i<90&&g.phase!=='completed';i++){
  const v=g.campaign.view;
  if(v.scene==='fight')seen.add(g.boss.id);
  const pick=v.scene==='map'?v.cleared.length+1:v.scene==='upgrade'?v.stage:
   (g.bossCharged||g.bossGuard)&&!g.focus?2:g.partyHp<40&&g.potions?3:1;
  vote(g,pick);vote(g,3);assert.equal(g.votes.size,1);turn(g);
 }
 assert.equal(g.phase,'completed');assert.ok(g.result.success);
 assert.deepEqual([...seen],['bat','mimic','pumpkin','frost','golem','regent']);
 assert.ok(g.campaign.view.mvp.points>g.round);
 assert.equal(g.campaign.view.mvp.name,'Sam');
 const next=launch();assert.equal(next.campaign.view.crowned,true);assert.equal(next.campaign.view.stage,1);
});
test('direct gates work without side rooms and only the Belfry awards extra potions',()=>{
 const g=fixture()();
 const gates=[];
 for(let i=0;i<70&&g.phase!=='completed';i++){
  const v=g.campaign.view;
  if(v.scene==='map'){gates.push(v.stage);turn(g,3)}
  else if(v.scene==='upgrade')turn(g,1);
  else turn(g,(g.bossCharged||g.bossGuard)&&!g.focus?2:g.partyHp<45&&g.potions?3:1);
  assert.ok(g.potions<=2);
 }
 assert.deepEqual(gates,[1,2,3,4]);assert.equal(g.phase,'completed');assert.ok(g.result.success);
});

test('opening and automatic gate cutscenes leave the full vote duration',()=>{
 const g=new ArcadeGames({random:()=>0,now:()=>500,schedule:()=>1,cancel(){}});
 g.start('boss',{opponent:'campaign',seconds:12});
 assert.equal(g.endsAt,500+4200+12000);
 turn(g,1);
 assert.equal(g.endsAt,12500);
 turn(g,1);turn(g,1);turn(g,2);turn(g,1);
 vote(g,1);g.next();
 assert.equal(g.getState().campaign.gateEntry,true);
 assert.equal(g.endsAt,500+7400);
 g.next();assert.equal(g.boss.id,'pumpkin');assert.equal(g.endsAt,12500);
});
test('boss score respects mute, repeated votes, transitions and stop',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
 const tracks=[];
 class Audio{
  constructor(url){this.url=url;this.paused=true;tracks.push(this)}
  play(){this.paused=false;return Promise.resolve()}
  pause(){this.paused=true}
 }
 const window={addEventListener(){}},document={addEventListener(){}};
 vm.runInNewContext(fs.readFileSync(path.resolve(__dirname,'../public/boss-score.js'),'utf8'),
  {location:{search:'?muted=1'},URLSearchParams,window,document,Audio,setInterval:()=>1,clearInterval(){},clearTimeout(){}});
 const music=window.BossScore;
 const g={id:'boss',phase:'question',gameId:1,boss:{id:'pumpkin'},campaign:{scene:'map'}};
 music.observe(g);assert.equal(tracks.length,0);
 music.settings(true,.65);music.observe(g);music.observe(g);
 assert.equal(tracks.length,1);assert.match(tracks[0].url,/road\.ogg$/);
 g.campaign.scene='fight';
 for(const id of ['bat','mimic','pumpkin','frost','golem','regent']){
  g.boss.id=id;music.observe(g);assert.equal(music.theme(g),['bat','mimic'].includes(id)?'rooms':id);
 }
 g.phase='completed';g.result={success:true};music.observe(g);
 assert.equal(tracks.at(-1).loop,false);assert.equal(music.theme(g),'dawn');
 g.result.success=false;assert.equal(music.theme(g),'fall');
 music.stop();assert.ok(tracks.every(t=>t.paused));
});

test('boss calls follow the visible attacker, impact and intro frames',()=>{
 const fs=require('node:fs'),vm=require('node:vm');
 function events(combat,campaign={},id='pumpkin'){
  const queue=[],played=[],window={addEventListener(){}};
  let now=10000;
  class Audio{
   constructor(url){this.id=url.split('/').pop()}
   play(){played.push([now-10000,this.id]);return Promise.resolve()}
   pause(){}
  }
  vm.runInNewContext(fs.readFileSync(require.resolve('../public/boss-score.js'),'utf8'),{
   location:{search:'?music=0'},document:{addEventListener(){}},window,Audio,URLSearchParams,
   Date:{now:()=>now},setInterval:()=>1,clearInterval(){},clearTimeout(){},
   setTimeout(fn,ms){queue.push([now+ms,fn]);return fn}
  });
  window.BossScore.observe({id:'boss',gameId:1,phase:'reveal',round:3,boss:{id},
   campaign:{scene:'fight',stage:1,resolvedAt:now,...campaign},combat,result:{action:0}});
  while(queue.length){
   queue.sort((a,b)=>a[0]-b[0]);
   const [time,fn]=queue.shift();now=time;fn();
  }
  return Object.fromEntries(played.map(([ms,id])=>[id,ms]));
 }
 const attack={action:'attack',bossAction:'attack',hit:5};
 for(const actor of ['frost','regent','grave']){
  assert.equal(events({bossAction:'charge'},{},actor)['act-'+actor+'.ogg'],1445);
 }
 const boss=events(attack);
 assert.equal(boss['act-pumpkin.ogg'],1445);
 assert.equal(boss['beast-grunt.ogg'],1670);
 const summon=events({action:'attack',bossAction:'summon',summoned:true,impHp:24},{shift:true});
 assert.equal(summon['act-imp.ogg'],1560);
 assert.equal(summon['beast-pumpkin.ogg'],undefined);
 const guard=events({action:'defend',bossAction:'attack',perfect:true,impBefore:24,impDamage:10,impHp:14});
 assert.equal(guard['act-imp.ogg'],1725);
 assert.equal(guard['act-pumpkin.ogg'],undefined);
 assert.equal(guard['beast-grunt.ogg'],undefined);
 assert.equal(events(null,{scene:'trial',gateEntry:true})['beast-pumpkin.ogg'],4300);
});
