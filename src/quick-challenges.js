'use strict';
const portraits=require('./voter-portraits');
const {rivalName}=require('./seasonal-rival');

// Three simultaneous community decisions. Only the clock or an early close
// can settle a vote. A reconnect never rerolls a vault or a shuffle.
class QuickChallenge {
 constructor(id,{publish,theme,random=Math.random,now=Date.now,schedule=setTimeout,cancel=clearTimeout}){
  Object.assign(this,{id,publish,theme,random,now,schedule,cancel});
  this.heist=id==='heist';
  this.phase='idle';
  this.generation=0;
 }
 start({seconds=15}={}){
  this.seconds=Number(seconds);
  if(!Number.isInteger(this.seconds)||this.seconds<10||this.seconds>60)throw Error('Choose 10–60 seconds.');
  this.round=this.points=0;
  this.rival=rivalName(this.theme());
  this.open();
 }
 clear(){
  this.generation++;
  this.cancel(this.timer);
  this.endsAt=null;
 }
 stop(){this.clear();this.phase='idle';this.portraits=new Map()}
 arm(seconds){
  this.clear();
  const token=this.generation;
  this.endsAt=this.now()+seconds*1000;
  this.timer=this.schedule(()=>{if(token===this.generation)this.act('next')},seconds*1000);
  this.timer?.unref?.();
 }
 open(){
  this.round++;
  this.phase=this.heist?'job-vote':'challenge';
  this.options=this.heist?['Take 100','Risk it · 300 or 0']:['Left','Middle','Right'];
  this.votes=this.options.map(()=>0);
  this.voters=new Set();
  this.portraits=new Map();
  this.result='';
  this.chosen=null;
  if(!this.heist){
   this.startSlot=Math.floor(this.random()*3);
   this.slot=this.startSlot;
   this.swaps=[];
   for(let i=0;i<=this.round;i++){
    const a=i===0?this.slot:Math.floor(this.random()*3);
    // Adjacent cups never pass through a stationary middle cup.
    const b=a===1?(this.random()<.5?0:2):1;
    this.swaps.push([a,b]);
    if(this.slot===a)this.slot=b;
    else if(this.slot===b)this.slot=a;
   }
  }
  this.arm(this.seconds);
  this.publish();
 }
 chat(event){
  if(!['challenge','job-vote'].includes(this.phase))return false;
  if(this.now()>=this.endsAt){this.act('next');return false}
  const match=/^(?:!vote\s+)?([123])$/i.exec(String(event.text||'').trim());
  const id=event.user?.id||event.user?.username;
  if(!match||!id||!event.platform||+match[1]>this.options.length)return false;
  const key=JSON.stringify([event.platform.toLowerCase(),String(id)]);
  if(this.voters.has(key)||this.voters.size>=2000)return true;
  this.voters.add(key);
  const choice=+match[1]-1;
  this.votes[choice]++;
  portraits.remember(this,choice,event);
  this.publish();
  return true;
 }
 act(action){
  if(action!=='next'||['idle','completed'].includes(this.phase))throw Error('No active vote.');
  if(this.phase==='reveal')return this.open();
  this.clear();
  const high=Math.max(...this.votes);
  const leaders=this.votes.flatMap((n,i)=>n===high?[i]:[]);
  const tied=high&&leaders.length>1;
  this.chosen=high?leaders[tied&&!this.heist?Math.floor(this.random()*leaders.length):0]:null;
  if(this.heist){
   const amount=!high?0:this.chosen===0?100:this.random()<.5?300:0;
   this.points+=amount;
   this.result=!high?'No votes. The crew slipped past empty-handed.':this.chosen===0?
    (tied?'Tie. ':'')+'The crew took the safe 100.':amount?'Vault cracked! +300':'Alarm tripped! No loot this stop.';
  }else{
   const found=this.chosen===this.slot;
   if(found)this.points++;
   this.result=(tied?'Tie break. ':!high?'No votes. ':'')+'Cup '+(this.slot+1)+' held the jewel. '+(found?'Chat scores!':this.rival+' scores!');
  }
  this.phase=this.round===3?'completed':'reveal';
  if(this.phase==='reveal')this.arm(4);
  this.publish();
 }
 getState(){
  const done=this.phase==='completed',reveal=done||this.phase==='reveal';
  const options=this.options||[],hide=!this.heist&&!reveal;
  const state={quick:true,phase:this.phase,round:this.round,rounds:3,endsAt:this.endsAt,
   title:this.heist?['The Getaway','The Drop','Last Score'][this.round-1]:'Find the Jewel',
   prompt:this.heist?'Bank 500 in three stops. Take 100 or try the vault?':'Follow the jewel. Which cup hides it at the end?',
   result:reveal?this.result:'',options:[...options],votes:hide?[0,0,0]:[...this.votes],
   submitted:this.voters.size,voterRows:hide?[]:portraits.rowsFor(this,options.map((_,i)=>i)),
   chosen:this.chosen,actions:done?[]:[{id:'next',label:reveal?'Next round':'Close vote'}]};
  if(this.heist){
   Object.assign(state,{pot:this.points,banked:this.points});
   if(!reveal&&this.round>1){
    const need=500-this.points;
    state.prompt=need<=0?'Target reached! How much extra can the crew carry?':
      need>(4-this.round)*300?'The target slipped away. Grab a consolation haul!':
      need<=(4-this.round)*100?'The safe route is enough. Dare to take more?':
      this.round===3?'Last stop! Only the vault can save the getaway.':'Still need '+need+'. At least one vault must open.';
   }
   if(done)state.prompt=this.points>=500?'Clean getaway! The crew banked '+this.points+'.':'The crew came up '+(500-this.points)+' short of 500.';
   else if(reveal){state.prompt=this.result;state.result=''}
  }else{
   Object.assign(state,{rivalName:this.rival,sack:this.round-this.points-(reveal?0:1),recovered:this.points,
    shuffle:{start:this.startSlot,swaps:this.swaps.map(pair=>[...pair]),startedAt:this.endsAt-this.seconds*1000}});
   if(reveal){state.answer=this.slot;state.prompt=this.result;state.result=''}
   if(done){
    state.winner=this.points>=2?'chat':'rival';
    state.prompt=(this.points>=2?'Chat wins! ':this.rival+' wins! ')+this.result;
   }
  }
  return state;
 }
}
module.exports={QuickChallenge};
