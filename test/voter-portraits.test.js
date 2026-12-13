const test = require('node:test');
const assert = require('node:assert/strict');
process.env.DATA_DIR = require('node:fs').mkdtempSync(require('node:path').join(require('node:os').tmpdir(),'portraits-'));
const {ArcadeGames} = require('../src/arcade-games');
const {QuizGame} = require('../src/quiz-game');
const {portrait, remember} = require('../src/voter-portraits');
const clock = {schedule:()=>1,cancel:()=>{}};
const event = (id,text) => ({platform:'youtube',text,user:{id:String(id),username:'Viewer '+id,roles:[],profileImageUrl:'https://example.test/'+id+'.png'}});

test('each voter appears on one option, counts survive overflow and rows reset',()=>{
  const g = new ArcadeGames(clock);
  g.start('higher');
  for(let i=1;i<=8;i++) g.handleChatEvent(event(i,'1'));
  g.handleChatEvent(event(8,'2'));
  g.handleChatEvent(event(9,'2'));
  const {voteTotals,voterRows} = g.getState();
  assert.deepEqual(voteTotals,[8,1]);
  assert.equal(voterRows[0].length,6);
  assert.deepEqual(voterRows[1],[{initial:'V',photo:'https://example.test/9.png'}]);
  g.next();
  g.next();
  assert.deepEqual(g.getState().voterRows,[]);
});

test('secret choices stay hidden through voting',()=>{
  for(const id of ['number','split']){
    const g = new ArcadeGames(clock);
    g.start(id);
    g.handleChatEvent(event(1,'1'));
    assert.deepEqual(g.getState().voterRows,[]);
    assert.deepEqual(g.getState().voteTotals,[]);
    g.next();
    assert.equal(g.getState().voterRows.flat()[0].photo,'https://example.test/1.png');
  }
});

test('quiz reveals voters on the selected answer only after closing',()=>{
  const g = new QuizGame(clock);
  g.open({questionCount:1,answerSeconds:5});
  g.handleChatEvent(event(1,'!join'));
  g.next();
  g.handleChatEvent(event(1,'2'));
  assert.equal(g.getState().roundResult,null);
  g.next();
  assert.equal(g.getState().roundResult.voterRows[1][0].photo,'https://example.test/1.png');
});

test('invalid URLs use initials and delayed avatar lookups cannot change another round',async()=>{
  assert.deepEqual(portrait({username:'tom',profileImageUrl:'javascript:void(0)'}),{initial:'T',photo:''});
  let updates = 0;
  const game = {portraits:new Map(),resolveAvatar:async()=> 'https://example.test/photo.png',publish:()=>updates++};
  remember(game,0,{platform:'twitch',user:{username:'alex'}});
  game.portraits = new Map();
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(updates,0);
});
