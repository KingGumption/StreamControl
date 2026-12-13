const test=require('node:test'),assert=require('node:assert/strict');
const {QuickChallenge}=require('../src/quick-challenges');
const {GameLauncher}=require('../src/game-launcher');
const {AudienceGames}=require('../src/audience-games');
const vote=(text,id='1')=>({platform:'youtube',user:{id,username:'Alex'},text});
function setup(id,random=()=>0){
 let tick;
 const game=new QuickChallenge(id,{publish(){},theme:()=> 'classic',random,schedule:f=>{tick=f},cancel(){}});
 game.start();
 return {game,next:()=>tick()};
}
test('three stops settle automatically and never spend banked loot',()=>{
 const {game:g,next}=setup('heist');
 for(const pick of ['2','1','1']){
  assert.equal(g.chat(vote('3')),false);
  g.chat(vote(pick));g.chat(vote('2'));
  assert.equal(g.getState().submitted,1);
  next();
  if(g.phase!=='completed')next();
 }
 assert.equal(g.getState().banked,500);
 assert.deepEqual(g.getState().actions,[]);
});
test('ties bank safely, failed vault pays zero, silence pays zero',()=>{
 const {game:g,next}=setup('heist',()=>.9);
 g.chat(vote('1'));g.chat(vote('2','2'));next();next();
 g.chat(vote('2'));next();next();next();
 assert.equal(g.getState().banked,100);
});
test('cup swaps lead to the revealed jewel and keep choices private',()=>{
 const {game:g,next}=setup('rival',Math.random);
 for(let round=1;round<=3;round++){
  const {shuffle}=g.getState();
  assert.equal(shuffle.swaps.length,round+1);
  let cup=shuffle.start;
  for(const [a,b] of shuffle.swaps)cup=cup===a?b:cup===b?a:cup;
  g.chat(vote(String(cup+1)));
  assert.equal(g.getState().answer,undefined);
  assert.deepEqual(g.getState().votes,[0,0,0]);
  assert.deepEqual(g.getState().voterRows,[]);
  next();
  assert.equal(g.getState().answer,cup);
  assert.equal(g.getState().voterRows[cup].length,1);
  if(round<3)next();
 }
 assert.equal(g.getState().winner,'chat');
 assert.equal(g.getState().recovered,3);
});
test('actual launcher ignores old death and pacing presets, cancels timers on stop',()=>{
 let reads=0;
 const audience=new AudienceGames({readDeaths:()=>++reads});
 const launcher=new GameLauncher({audience,load:()=>({rival:{pacing:'host',deaths:'auto'}}),audit(){}});
 for(const id of ['heist','rival']){
  launcher.action('launch',id,{role:'owner'});
  const game=audience.snapshot(true).game;
  assert.equal(game.quick,true);
  assert.deepEqual(game.actions.map(a=>a.id),['next']);
  launcher.action('stop',id,{role:'owner'});
  assert.equal(audience.games[id].phase,'idle');
 }
 assert.equal(reads,0);
});
