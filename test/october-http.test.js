const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
process.env.APP_MODE='cloud';process.env.DATA_DIR=fs.mkdtempSync(path.join(os.tmpdir(),'october-access-'));process.env.PUBLIC_BASE_URL='https://stream.example.test';process.env.ADMIN_PASSWORD='test-owner-password-only';process.env.SESSION_SECRET='test-secret-'.repeat(8);process.env.BRIDGE_TOKEN='test-bridge-'.repeat(8);
const {app}=require('../src/admin'),access=require('../src/moderator-access');const {arcadeGames}=require('../src/arcade-games');const {db,getConfigValue}=require('../src/db');
test('persistent moderator switch, owner-only tests/device keys, device revocation and safe public overlays',async t=>{
 const server=app.listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));t.after(()=>{arcadeGames.stop();server.closeAllConnections();server.close();db.close();});const base=`http://127.0.0.1:${server.address().port}`;
 async function call(url,body,cookie,token){return fetch(base+url,{method:body===undefined?'GET':'POST',redirect:'manual',headers:{accept:'application/json',...(cookie?{cookie}:{}),...(token?{Authorization:'Bearer '+token}:{}),...(body===undefined?{}:{'Content-Type':'application/json',Origin:'https://stream.example.test'})},...(body===undefined?{}:{body:JSON.stringify(body)})});}
 const owner=(await call('/admin/login',{username:'owner',password:process.env.ADMIN_PASSWORD})).headers.get('set-cookie').split(';')[0];await access.create('helper','test-moderator-password');const mod=(await call('/admin/login',{username:'helper',password:'test-moderator-password'})).headers.get('set-cookie').split(';')[0];
 assert.equal((await call('/admin/games/quick')).status,401);assert.equal((await call('/admin/games/quick',undefined,mod)).status,200);
 for(const route of ['/admin/games/device-token','/admin/games/device-token/revoke','/admin/moderators/handoff','/admin/polaroid/redeem'])assert.equal((await call(route,{},mod)).status,403,route);
 assert.equal((await call('/admin/games/action',{action:'launch',game:'snacks'},mod)).status,403);
 await call('/admin/moderators/handoff',{enabled:true},owner);assert.equal(access.handoff(Date.now()+365*86400000).enabled,true);assert.equal(getConfigValue('games_control_persistent').expiresAt,null);
 assert.equal((await call('/admin/games/action',{action:'launch',game:'snacks'},mod)).status,200);assert.equal((await call('/admin/games/action',{action:'launch',game:'quiz'},owner)).status,409);
 assert.deepEqual(await(await call('/games/state')).json(),{active:'snacks'});
 assert.equal((await call('/admin/quiz/open',{},owner)).status,400);
 assert.equal((await call('/admin/king-of-the-hill/start',{},owner)).status,409);
 while(arcadeGames.phase!=='completed')arcadeGames.next();
 assert.equal((await call('/admin/games/action',{action:'launch',game:'hill'},owner)).status,409);
 assert.equal((await call('/admin/quiz/open',{},owner)).status,400);
 assert.equal((await call('/admin/king-of-the-hill/start',{},owner)).status,409);
 assert.deepEqual(await(await call('/games/state')).json(),{active:'snacks'});
 await call('/admin/moderators/handoff',{enabled:false},owner);assert.equal((await call('/admin/games/action',{action:'stop',game:'snacks'},mod)).status,403);assert.equal(arcadeGames.phase,'completed');await call('/admin/games/action',{action:'stop',game:'snacks'},owner);
 assert.deepEqual(await(await call('/games/state')).json(),{active:null});
 assert.equal((await call('/admin/games/preset',{game:'boss',values:{opponent:'frost'}},owner)).status,200);
 assert.equal((await (await call('/admin/games/state',undefined,owner)).json()).presets.boss.opponent,'frost');
 await call('/admin/games/action',{action:'launch',game:'boss'},owner);
 assert.equal(arcadeGames.boss.id,'frost');
 await call('/admin/games/action',{action:'stop',game:'boss'},owner);
 const oldRun={version:1,stage:2,scene:'map',hp:41,potions:0,ward:24,cleared:[1],perks:[1,1,0],scores:{guest:5},round:15,turn:0,crowned:true};
 require('../src/db').setConfigValue('boss_campaign_v1',oldRun);
 const restart={game:'boss',action:'launch',values:{opponent:'new-campaign',confirmReset:true}};
 const launchBoss=(values,user=owner)=>call('/admin/games/action',{...restart,values},user);
 assert.equal((await launchBoss({opponent:'new-campaign'})).status,409);
 assert.equal((await launchBoss({...restart.values,seconds:1})).status,409);
 assert.equal((await call('/admin/games/preset',restart,owner)).ok,false);
 await call('/admin/moderators/handoff',{enabled:true},owner);
 assert.equal((await launchBoss(restart.values,mod)).ok,false);
 await call('/admin/moderators/handoff',{enabled:false},owner);
 assert.equal((await launchBoss({opponent:'campaign'})).status,200);
 assert.equal(arcadeGames.campaign.view.stage,3);
 assert.equal((await launchBoss(restart.values)).status,409);
 await call('/admin/games/action',{action:'stop',game:'boss'},owner);
 const migrated=getConfigValue('boss_campaign_v1');
 for(const key of Object.keys(oldRun))assert.deepEqual(migrated[key],oldRun[key]);
 assert.deepEqual(migrated.rooms,['bat','mimic']);
 assert.equal((await launchBoss(restart.values)).status,200);
 assert.equal(arcadeGames.campaign.view.stage,1);
 assert.equal(arcadeGames.partyHp,100);
 await call('/admin/games/action',{action:'stop',game:'boss'},owner);
 const resetRun=getConfigValue('boss_campaign_v1');
 assert.equal(new Set(resetRun.rooms).size,2);
 assert.deepEqual(resetRun,{version:1,stage:0,scene:'map',hp:100,potions:1,ward:0,cleared:[],perks:[0,0,0],scores:{},round:0,turn:0,crowned:true,mode:'normal',rooms:resetRun.rooms,edge:0,wave:0,meter:0,mutation:''});
 assert.equal(getConfigValue('game_presets').boss.opponent,'frost');
 for(const game of ['heist','rival']){
  let state=await (await call('/admin/games/action',{action:'launch',game},owner)).json();
  for(let i=0;i<5;i++){
   assert.equal(state.audience.quick,true);
   assert.equal(state.audience.actions[0].id,'next');
   state=await (await call('/admin/games/action',{action:'next',game,values:{turn:state.audience.turn}},owner)).json();
  }
  assert.equal(state.audience.phase,'completed');
  await call('/admin/games/action',{action:'stop',game},owner);
 }
 const {token}=await(await call('/admin/games/device-token',{},owner)).json();assert.equal((await call('/api/games/action',{action:'launch',game:'snacks'})).status,401);assert.equal((await call('/api/games/action',{action:'launch',game:'snacks'},null,token)).status,200);await call('/api/games/action',{action:'stop',game:'snacks'},null,token);await call('/admin/games/device-token/revoke',{},owner);assert.equal((await call('/api/games/action',{action:'launch',game:'snacks'},null,token)).status,401);
 for(const url of ['/games','/games/full','/games/corner','/assets/games-overlay.js','/chat-games','/quiz?theme=halloween','/king-of-the-hill?theme=ghost','/assets/seasonal-theme.css'])assert.equal((await call(url)).status,200,url);assert.equal((await call('/assets/games-quick.html')).status,404);
});
