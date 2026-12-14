const {Campaign}=require('./boss-campaign');
const portraits = require('./voter-portraits');
const {EventEmitter}=require('node:events');
const crypto=require('node:crypto');
const snacks=require('./snack-bank.json');
const {PROFILES,chooseBossTactic}=require('./boss-tactics');
const CATALOG=[['escape','Haunted House Escape','Vote 1 or 2. Pick the safe route to earn a key. Collect the keys to escape.'],['higher','Higher or Lower','Vote 1 for higher, 2 for lower. Ace is low, King is high. Equal ranks are redrawn.'],['split','Split the Crowd','Vote 1 or 2. The smaller group scores; a tie or empty side scores nothing.'],['boss','Crowd Boss Battle','Vote 1/attack, 2/defend or 3/heal. Most votes choose ONE action. Defeat the boss before team HP reaches 0. No turn limit.'],['number','Secret Number Hunt','Guess once per round. After a miss, chat gets a smaller range.'],['snacks','Snack Wars','Vote 1 for Britain or 2 for the world. Every snack shows its origin.']].map(([id,name,help])=>({id,name,help}));
const BOSSES=[
 {id:'pumpkin',name:'The Pumpkin King',title:'LORD OF THE LANTERNS',moves:['Thorn Slam','Phantom Flame','Royal Shockwave'],tint:'#ffad55'},
 {id:'frost',name:'The Frost Wyrm',title:'GUARDIAN OF THE FROZEN CROWN',moves:['Ice Claw','Glacial Breath','Blizzard Wing'],tint:'#7deaff'},
 {id:'golem',name:'The Candy Golem',title:'SOVEREIGN OF THE SUGAR VAULT',moves:['Chocolate Crush','Sugar Shards','Candyquake'],tint:'#e39dff'}
];
const ROOMS=[
 ['The front hall: a cold draught comes from beneath the door.',['Follow the draught','Ring the rusty bell','Read the visitor book'],[2,-1,1]],
 ['The library: one shelf has no dust.',['Pull a dusty book','Push the clean shelf','Call for the librarian'],[0,2,-1]],
 ['The kitchen: footsteps approach from the corridor.',['Hide beneath the table','Light every candle','Follow the footsteps'],[2,1,-1]],
 ['The cellar: fresh air whistles through a crack.',['Open the iron chest','Follow the whispering','Widen the crack'],[1,-1,2]],
 ['The garden: a gate glints beyond the maze.',['Follow the mossy wall','Enter the glowing pond','Climb the stone steps'],[2,-1,1]],
 ['The tower: a rope hangs beside an open window.',['Use the rope','Wake the sleeping portrait','Search the desk'],[2,-1,1]],
 ['The crypt: candle flames bend towards a passage.',['Follow the flames','Read the cursed inscription','Wait for silence'],[2,-1,0]],
 ['The attic: moonlight reveals footprints in the dust.',['Open the rattling box','Follow the footprints','Search an old coat'],[-1,2,1]],
 ['The conservatory: vines cover a broken latch.',['Pull the thorny vine','Clear the latch','Knock on the glass'],[-1,2,0]],
 ['The ballroom: a mirror reflects an open doorway.',['Step towards the doorway','Dance with a shadow','Inspect the chandelier'],[2,-1,1]],
];
const SPLITS=[['Tea','Coffee'],['Sweet','Savoury'],['Ghosts','Zombies'],['Cats','Dogs'],['Night owl','Early bird'],['Teleport','Fly'],['Pizza','Curry'],['Beach','Mountains'],['Biscuits','Cake'],['Co-op','Competitive'],['Invisible','Read minds'],['Past','Future'],['Film night','Games night'],['Dragons','Dinosaurs'],['Vampires','Werewolves'],['Haunted castle','Ghost ship'],['Chocolate','Crisps'],['Ketchup','Brown sauce'],['Chips','Roast potatoes'],['Summer','Winter'],['Books','Podcasts'],['Controller','Keyboard'],['Single-player','Multiplayer'],['Space station','Underwater city'],['Sword','Magic'],['Detective','Master thief'],['Explore','Build'],['Save the boss','Take the loot'],['Trick','Treat'],['Sharks','Crocodiles'],['Camping','Hotel'],['Train','Plane'],['Robot helper','Dragon pet'],['Tiny mansion','Huge treehouse'],['One superpower','Three wishes'],['Always lucky','Always clever'],['Tidy desk','Creative chaos'],['Breakfast','Midnight snack'],['Comedy','Horror'],['Museum','Theme park']];
class ArcadeGames {
 constructor({campaignStore,now=Date.now,random=Math.random,schedule=setTimeout,cancel=clearTimeout,recordEvent=()=>{},resolveAvatar=null}={}){Object.assign(this,{campaignStore,now,random,schedule,cancel,recordEvent,resolveAvatar});this.events=new EventEmitter();this.events.setMaxListeners(100);this.phase='idle';this.players=new Map();this.serial=0;}
 shuffle(items){return items.map(v=>({v,r:this.random()})).sort((a,b)=>a.r-b.r).map(x=>x.v);}
 start(id,{rounds=id==='number'?7:id==='boss'?8:5,seconds=20,opponent,difficulty='normal',roomSeconds,criticalSeconds,rallySeconds}={},{restart=false,single=false}={}){
  if(!CATALOG.some(g=>g.id===id))throw Error('Unknown game.');
  if(this.phase!=='idle'&&this.phase!=='completed')throw Error('A game is already running.');
  this.pacing={roomSeconds,criticalSeconds,rallySeconds};
  if(id==='boss')rounds=8; // Legacy saved round counts no longer impose a boss turn limit.
  if(!Number.isInteger(rounds)||rounds<3||rounds>10||!Number.isInteger(seconds)||seconds<10||seconds>60)throw Error('Use 3–10 rounds and 10–60 seconds.');
  this.cancel(this.timer);Object.assign(this,{id,rounds,seconds,round:0,gameId:crypto.randomUUID(),players:new Map(),progress:0,bossHp:100,partyHp:100,teamScores:[0,0],currentCard:1+Math.floor(this.random()*13),previousCard:null,cardHistory:[],target:1+Math.floor(this.random()*100),low:1,high:100,result:null});
  this.boss=(id==='boss'&&BOSSES.find(b=>b.id===opponent))||BOSSES[Math.floor(this.random()*BOSSES.length)];this.combat=null;this.bossMaxHp=160;this.bossHp=this.bossMaxHp;this.focus=false;this.potions=2;this.lastBossMove=null;this.lastBossAction=null;this.bossGuard=false;this.bossCharged=false;this.bossHeals=1;this.partyActions=[];
  this.british=this.shuffle(snacks.filter(s=>s.team==='britain'));this.world=this.shuffle(snacks.filter(s=>s.team==='world'));this.rooms=this.shuffle(ROOMS);this.splits=this.shuffle(SPLITS);
  this.campaign=id==='boss'&&opponent==='campaign'?new Campaign(this.campaignStore,{restart,mode:difficulty,random:this.random}):null;
  if(single&&id==='boss'){
   this.campaign=new Campaign(null,{mode:difficulty==='endless'?'normal':difficulty,random:this.random});
   const chapter=['pumpkin','frost','golem','regent'].indexOf(opponent);
   this.campaign.duel(chapter<0?Math.floor(this.random()*4):chapter);
  }
  if(this.campaign)this.round=this.campaign.run.round;
  this.startedAt=this.now();this.track('game_started',{rounds:id==='boss'?null:rounds,seconds});
  return this.nextRound();
 }
 intent(){
  const step=Math.floor(this.random()*3),rage=this.bossHp<=this.bossMaxHp*.3;
  const powers={pumpkin:[24,30,26],frost:[26,28,24],golem:[24,32,24]}[this.boss.id];
  return {action:chooseBossTactic(this),style:step,power:Math.round((Math.min(28,powers[step])+(rage?6:0))*(this.bossCharged?1.6:1))};
 }
 get keysNeeded(){return Math.ceil(this.rounds/2);}
 nextRound(){
  if(this.campaign)return this.campaign.open(this);
  this.round++;this.phase='question';this.votes=new Map();const duration=this.seconds*1000+(this.id==='boss'&&this.round===1?4200:0);this.endsAt=this.now()+duration;this.acceptUntil=this.endsAt+2000;this.result=null;
  if(this.id==='snacks'){this.options=[this.british[(this.round-1)%this.british.length],this.world[(this.round-1)%this.world.length]];this.prompt='Britain vs the world — which snack wins?';}
  if(this.id==='escape'){
   const room=this.rooms[(this.round-1)%this.rooms.length];
   this.prompt=room[0];
   // One safe route and one decoy, with the correct position shuffled each round.
   const safe=room[2].indexOf(2);
   const decoys=room[1].filter((_,i)=>i!==safe);
   const routes=this.shuffle([room[1][safe],decoys[Math.floor(this.random()*decoys.length)]]);
   this.options=routes.map(name=>({name}));
   this.safeRoute=routes.indexOf(room[1][safe]);
  }
  if(this.id==='higher'){this.previousCard=this.currentCard;this.cardHistory.push(this.currentCard);this.prompt=`${rank(this.currentCard)} on the table. Will the next rank be higher or lower?`;this.options=[{name:'Higher'},{name:'Lower'}];this.nextCard=1+Math.floor(this.random()*12);if(this.nextCard>=this.currentCard)this.nextCard++;}
  if(this.id==='split'){this.prompt='Be in the smaller group to score!';this.options=this.splits[(this.round-1)%this.splits.length].map(name=>({name}));}
  if(this.id==='boss'){this.bossIntent=this.intent();this.bossMove=this.bossIntent.action==='attack'?this.boss.moves[this.bossIntent.style]:PROFILES[this.boss.id][{defend:'guardName',heal:'healName',charge:'chargeName'}[this.bossIntent.action]];this.combat=null;this.prompt='Choose one party action. The boss move is hidden until the turn resolves.';this.options=[{name:'Attack',command:'attack'},{name:'Defend',command:'defend'},{name:'Heal',command:'heal'}];}
  if(this.id==='number'){this.prompt=`Find the secret number: ${this.low}–${this.high}. One guess each this round.`;this.options=[];}
  this.arm(duration+2000,()=>this.resolve());return this.publish();
 }
 arm(ms,fn){this.cancel(this.timer);this.timer=this.schedule(fn,ms);this.timer?.unref?.();}
 handleChatEvent(event){
  if(this.phase!=='question')return false;
  const text=String(event.text||'').trim().toLowerCase();let value;
  if(this.campaign&&this.campaign.view.scene!=='fight'){
   if(!/^[1-3]$/.test(text)||!this.campaign.allowed(+text-1))return false;
   value=+text-1;
  }else if(this.id==='boss')value=/^[1-3]$/.test(text)?Number(text)-1:({attack:0,one:0,defend:1,two:1,heal:2,three:2}[text]??-1);
  else if(this.id==='number')value=/^\d{1,3}$/.test(text)?Number(text):-1;
  else if(/^[1-3]$/.test(text))value=Number(text)-1;
  else if(this.id==='higher'||this.id==='split')value=this.options.findIndex(o=>o.name.toLowerCase()===text);
  else value=-1;
  if(value<0||(this.id==='number'?(value<this.low||value>this.high):value>=this.options.length))return false;
  if(this.now()>=this.acceptUntil){this.resolve();return true;}
  const identity=event.user?.id||event.user?.username;if(!identity||!event.platform)return false;
  const key=event.platform+':'+identity;if(this.votes.has(key))return true;
  if(!this.players.has(key)){if(this.players.size>=2000)return true;this.players.set(key,{username:String(event.user.displayName||event.user.username||identity).slice(0,100),platform:event.platform,score:0,profileImageUrl:safeProfileImage(event.user.profileImageUrl)});
   const player=this.players.get(key),gameId=this.gameId;
   if(!player.profileImageUrl&&event.platform==='twitch'&&this.resolveAvatar){
    Promise.resolve().then(()=>this.resolveAvatar(event.user.username)).then(url=>{
     if(this.gameId!==gameId||this.players.get(key)!==player)return;
     player.profileImageUrl=safeProfileImage(url);if(player.profileImageUrl)this.publish();
    }).catch(()=>{});
   }
  }
  const voter=this.players.get(key);
  if(!voter.profileImageUrl)voter.profileImageUrl=safeProfileImage(event.user.profileImageUrl);
  this.votes.set(key,value);this.track('vote',{value,choice:this.id==='number'?String(value):this.options[value].name,action:this.campaign?this.options[value].name:this.id==='boss'?['attack','defend','heal'][value]:null},{platform:event.platform,userId:String(identity),username:this.players.get(key).username});this.publish();return true;
 }
 resolve(){
  if(this.phase!=='question')return this.getState();
  if(this.campaign)return this.campaign.resolve(this);
  this.cancel(this.timer);const counts=this.options.map((_,i)=>[...this.votes.values()].filter(v=>v===i).length);let winner=-1,done=this.id!=='boss'&&this.round>=this.rounds,text='',success=false;
  const max=Math.max(...counts,0),leaders=counts.map((n,i)=>n===max?i:-1).filter(i=>i>=0);
  const majority=max>0?leaders[Math.floor(this.random()*leaders.length)]:-1;
  if(this.id==='snacks'){
   if(max&&leaders.length===1){winner=majority;this.teamScores[winner]++;text=this.options[winner].name+' wins this round!';}else text=max?'Tie — neither team scores.':'No votes — neither team scores.';
   if(done)text+=' '+(this.teamScores[0]===this.teamScores[1]?'Snack Wars ends in a draw.':(this.teamScores[0]>this.teamScores[1]?'Britain':'The world')+' wins Snack Wars!');
  }
  if(this.id==='split'){
   if(counts[0]&&counts[1]&&counts[0]!==counts[1]){winner=counts[0]<counts[1]?0:1;text=this.options[winner].name+' is the smaller group — 1 point each!';}else text='No minority this round — no points awarded.';
  }
  if(this.id==='higher'){winner=this.nextCard>this.currentCard?0:1;text=`${rank(this.nextCard)} — ${this.options[winner].name.toLowerCase()}! Correct guesses earn 1 point.`;this.currentCard=this.nextCard;}
  if(this.id==='escape'){
   const safe=majority>=0 && majority===this.safeRoute;
   if(safe)this.progress++;
   success=this.progress>=this.keysNeeded;
   done=done||success;
   text=majority<0?'No votes. No key.':safe?'Safe route! +1 key.':'Dead end. No key.';
   if(max && leaders.length>1)text='Tie! Random pick. '+text;
   if(done)text+=success?' You escaped!':' The house wins.';
  }
  if(this.id==='boss'){
   const intent=this.bossIntent,action=majority<0?'wait':['attack','defend','heal'][majority];
   const focused=this.focus,guarded=this.bossGuard,rawDamage=action==='attack'?(focused?56:28):0;
   const damage=guarded&&!focused?Math.ceil(rawDamage/2):rawDamage;
   this.bossGuard=false;
   if(action==='attack')this.focus=false;
   if(action==='defend')this.focus=true;
   const heal=action==='heal'&&this.potions>0&&this.partyHp>0?Math.min(40,100-this.partyHp):0;
   const usedPotion=heal>0;
   if(usedPotion)this.potions--;
   this.partyHp=Math.min(100,this.partyHp+heal);
   this.bossHp=Math.max(0,this.bossHp-damage);
   const bossAction=this.bossHp?(intent.action||'attack'):null;
   const attacking=bossAction==='attack';
   const shield=attacking&&action==='defend'?Math.round(intent.power*.75):0;
   const hit=attacking?Math.max(0,intent.power-shield):0;
   const bossHeal=bossAction==='heal'&&this.bossHeals>0?Math.min(PROFILES[this.boss.id].heal,this.bossMaxHp-this.bossHp):0;
   const chargedStrike=attacking&&this.bossCharged;
   if(attacking)this.bossCharged=false;
   if(bossAction==='defend')this.bossGuard=true;
   if(bossAction==='charge')this.bossCharged=true;
   if(bossAction==='heal'&&this.bossHeals>0){this.bossHeals--;this.bossHp+=bossHeal;}
   this.partyHp=Math.max(0,this.partyHp-hit);
   if(bossAction){this.lastBossMove=this.bossMove;this.lastBossAction=bossAction;}
   this.partyActions.push(action);this.partyActions=this.partyActions.slice(-2);
   this.combat={action,damage,shield,heal,hit,bossAction,bossHeal,chargedStrike,guarded:guarded&&rawDamage>0,guardBroken:guarded&&focused&&rawDamage>0,move:bossAction?this.bossMove:null,style:attacking?intent.style:null,focused:action==='attack'&&focused,tied:max>0&&leaders.length>1,usedPotion};
   text=action==='attack'?'Party attacks for '+damage+(guarded?(focused?' — focus pierces the guard.':' — reduced by boss guard.'):'.'):action==='defend'?'Party defends: blocked '+shield+'. Next attack powered up.':action==='heal'?(usedPotion?'Party uses a potion: restored '+heal+'.':this.potions?'Full health. Potion saved.':'No potions left — the heal fails.'):'No votes — the party waits.';
   if(this.combat.tied)text='Tied vote: '+action+' selected. '+text;
   if(attacking)text+=' '+(chargedStrike?'Charged ':'')+this.bossMove+' hits for '+hit+'.';
   if(bossAction==='defend')text+=' '+this.bossMove+': halves the next turn’s normal attack. Focus pierces it.';
   if(bossAction==='charge')text+=' '+this.bossMove+': stores power for a 60% stronger next attack.';
   if(bossAction==='heal')text+=' '+this.bossMove+': boss restores '+bossHeal+' HP. Recovery used up.';
   done=done||this.partyHp<=0||this.bossHp<=0;success=this.bossHp<=0;if(done)text+=success?' Boss defeated!':' Party defeated!';
  }
  if(this.id==='number'){
   const found=[...this.votes].filter(([,v])=>v===this.target);if(found.length){found.forEach(([key])=>this.players.get(key).score++);text=found.slice(0,3).map(([key])=>this.players.get(key).username).join(', ')+(found.length>3?` and ${found.length-3} more`:'')+` found ${this.target}!`;done=true;success=true;}
   else if(done)text='Out of rounds. The number was '+this.target+'.';
   else if(!this.votes.size)text='No guesses. Same range next round.';
   else{
    // Give a half-range clue even when only one viewer is playing.
    const middle=Math.floor((this.low+this.high)/2);
    if(this.target<=middle)this.high=middle;
    else this.low=middle+1;
    for(const v of this.votes.values()){
     if(v<this.target)this.low=Math.max(this.low,v+1);
     if(v>this.target)this.high=Math.min(this.high,v-1);
    }
    text=this.low===this.high?'One left! Type '+this.low+' next round.':'Next round: guess '+this.low+' to '+this.high+'.';
   }
  }
  if(winner>=0)for(const [key,v] of this.votes)if(v===winner)this.players.get(key).score++;
  this.result={text,counts,winner,success};
  if(this.id==='boss')this.result.action=majority;
  if(this.id==='higher')this.result.previousCard=this.previousCard;
  if(this.id==='escape')this.result.route=majority;
  if(this.id==='split')this.result.groups=[0,1].map(side=>[...this.votes].filter(([,v])=>v===side).slice(0,18).map(([key])=>this.players.get(key).username));
  if(this.id==='number')this.result.guesses=[...new Set(this.votes.values())].sort((a,b)=>a-b);this.phase=done?'completed':'reveal';this.endsAt=done?null:this.now()+5000;
  this.track(done?'game_completed':'round_completed',{votes:this.votes.size,result:text,counts,success:['boss','escape','number'].includes(this.id)?success:null,outcome:done?(['boss','escape','number'].includes(this.id)?(success?'win':'loss'):this.id==='snacks'?(this.teamScores[0]===this.teamScores[1]?'draw':this.teamScores[0]>this.teamScores[1]?'britain':'world'):'completed'):null,combat:this.id==='boss'?this.combat:null,partyHp:this.id==='boss'?this.partyHp:null,bossHp:this.id==='boss'?this.bossHp:null,players:this.players.size,durationMs:this.now()-this.startedAt});
  if(!done)this.arm(5000,()=>this.nextRound());return this.publish();
 }
 next(){if(this.phase==='question')return this.resolve();if(this.phase==='reveal'){this.cancel(this.timer);return this.nextRound();}throw Error('No active round.');}
 track(eventType,metadata={},actor={}){try{this.recordEvent({timestamp:new Date(this.now()).toISOString(),tool:'chat_games',eventType,correlationId:this.gameId,...actor,metadata:{schemaVersion:2,game:this.id,round:this.round,boss:this.id==='boss'?this.boss.id:null,...metadata}});}catch(error){console.warn('[Analytics] Game event could not be saved:',error.message);}}
 stop(){if(['question','reveal'].includes(this.phase))this.track('game_stopped',{players:this.players.size,durationMs:this.now()-this.startedAt});this.cancel(this.timer);this.phase='idle';this.endsAt=null;return this.publish();}
 getState(){
  const ranking=this.phase==='question'?[]:[...this.players.values()].sort((a,b)=>b.score-a.score);
  return {campaign:this.campaign?structuredClone(this.campaign.view):undefined,voterRows:portraits.arcadeRows(this),voteTotals:portraits.arcadeTotals(this),gameId:this.gameId||null,id:this.id||null,name:CATALOG.find(g=>g.id===this.id)?.name,help:CATALOG.find(g=>g.id===this.id)?.help,phase:this.phase,round:this.round||0,rounds:this.id==='boss'?null:this.rounds,seconds:this.id==='boss'&&this.campaign?this.campaign.view.seconds:this.seconds,prompt:this.prompt,options:(this.options||[]).map(({name,origin,team,command,image})=>({name,origin,team,command,image})),endsAt:this.endsAt||null,acceptUntil:this.phase==='question'?this.acceptUntil:null,players:this.players.size,answered:this.votes?.size||0,result:this.phase==='question'?null:this.result,revealedNumber:this.id==='number'&&this.phase==='completed'?this.target:undefined,card:this.id==='higher'?this.currentCard:undefined,previousCard:this.id==='higher'?this.previousCard:undefined,cardHistory:this.id==='higher'?[...this.cardHistory]:undefined,cardLabel:this.id==='higher'?rank(this.currentCard):undefined,range:this.id==='number'?{low:this.low,high:this.high}:undefined,boss:this.id==='boss'?this.boss:undefined,moveCounts:this.id==='boss'?[0,1,2].map(i=>[...this.votes.values()].filter(v=>v===i).length):undefined,party:this.id==='boss'?[...this.players.entries()].sort(([a],[b])=>Number(this.votes.has(b))-Number(this.votes.has(a))).slice(0,5).map(([key,{username,platform,profileImageUrl}])=>({username,platform,profileImageUrl,voted:this.votes.has(key),action:this.votes.has(key)?this.votes.get(key)+1:null})):undefined,bossIntent:undefined,bossMove:this.id==='boss'&&this.phase!=='question'?this.combat?.move:undefined,battle:this.id==='boss'?{focus:this.focus,potions:this.potions,lastMove:this.lastBossMove,bossGuard:this.bossGuard,bossCharged:this.bossCharged,bossHeals:this.bossHeals,enraged:this.bossHp<=this.bossMaxHp*.3}:undefined,combat:this.id==='boss'&&this.phase!=='question'?this.combat:null,teamScores:this.teamScores,keysNeeded:this.id==='escape'?this.keysNeeded:undefined,progress:this.progress,bossMaxHp:this.bossMaxHp,bossHp:this.bossHp,partyHp:this.partyHp,leaderboard:ranking.slice(0,5),topCount:ranking.filter(p=>p.score===ranking[0].score).length,revision:this.serial};}
 publish(){this.serial++;const state=this.getState();this.events.emit('state',state);return state;}
 subscribe(fn){this.events.on('state',fn);return()=>this.events.off('state',fn);}
}
function safeProfileImage(value){try{const url=new URL(value);return url.protocol==='https:'&&!url.username&&!url.password?url.href:'';}catch{return '';}}
const arcadeGames=new ArcadeGames({campaignStore:{
 leaderboard:()=>require('./db').getConfigValue('boss_endless_board',[]),
 saveBoard:rows=>require('./db').setConfigValue('boss_endless_board',rows),
 load:()=>require('./db').getConfigValue('boss_campaign_v1'),
 save:run=>require('./db').setConfigValue('boss_campaign_v1',run)
},resolveAvatar:require('./avatar-resolver').resolveTwitchAvatar,recordEvent:event=>require('./db').addEngagementEvent(event)});
function rank(n){return ({1:'Ace',11:'Jack',12:'Queen',13:'King'})[n]||String(n);}
module.exports={ArcadeGames,arcadeGames,CATALOG,BOSSES};
