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
 assert.equal(g.boss.id,'pumpkin');assert.equal(g.potions,3);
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
 const g=new ArcadeGames({now:()=>500,schedule:()=>1,cancel(){}});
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
