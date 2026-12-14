'use strict';
const rooms={
 bat:['Belfry','Extra potion',4],mimic:['Vault','24 HP shield',5],
 forge:['Blacksmith','+7 attack this chapter'],witch:['Witch’s hut','−15 HP · +12 attack'],
 grave:['Graveyard','Extra life',6],fire:['Campfire','+32 HP · spare to ward'],
 mirror:['Mirror','Double the next strike',7]
};
const modes=['normal','story','nightmare','endless'];
const affixes=['Thorns','Ravenous','Frenzy'];
function drawRooms(random){
 const pool=Object.keys(rooms);
 const draw=()=>pool.splice(Math.floor(random()*pool.length),1)[0];
 return [draw(),draw()];
}
function roll(r,random){
 if(!r.rooms)r.rooms=drawRooms(random);
 if(r.mutation==null)r.mutation=r.mode==='story'||(!r.stage&&!r.wave&&r.mode!=='nightmare')?'':affixes[Math.floor(random()*3)];
}
function health(r,hp){
 const factor=r.mode==='story'?.82:r.mode==='nightmare'?1.35:r.mode==='endless'?1+.08*r.wave:1;
 return Math.round(hp*factor);
}
const IMP_HP=24;
function impHp(r){
 // Migrate the old two-imp flag on resumed runs.
 return r.impHp??(r.adds?IMP_HP:0);
}
function intent(r){
 const n=r.enemy,t=r.turn;
 if(r.stun)return 'stun';
 if(r.charge)return 'slam';
 if(n===0&&t%4===1&&!impHp(r))return 'summon';
 if(n===1&&t%4===0)return 'charge';
 if(n===2&&t%4===2&&!r.exposed)return 'armour';
 if(n===3){
  if(t%5===0)return 'charge';
  if(t%5===2&&!impHp(r))return 'summon';
  if(t%5===3)return 'armour';
 }
 if(n===6&&t%3===1)return 'charge';
 if(n===7&&r.last===1&&!r.guard)return 'armour';
 if(n===7&&r.last===2&&r.enemyHp<r.max)return 'heal';
 return 'strike';
}
function read(r){
 const move=intent(r),n=r.enemy;
 const counter=n===3&&r.repeats>=2&&!r.stun&&!r.charge?r.last:-1;
 const phase=r.final?3:r.enemyHp<=r.max*.5?2:1;
 const frost=n===1&&r.enemyHp<=r.max*.3;
 const text=move==='slam'?'Heavy strike · 2 Defend to reflect and stun':
  impHp(r)?(n===0?'1 Break the imp to douse its fire · Burns for 4 HP':'Imp shields the boss · 1 Attack the imp'):
  counter>=0?'Regent counters '+['Attack','Defend','Heal'][counter]+' · Change tactics':
  r.ice>=2?'Freezing · 1 Break the ice for 8 bonus damage':
  r.exposed?'Armour shattered · 1 Attack for bonus damage':
  n===2&&r.guard&&r.focus?'1 Shatter the shell · Earn 8 ward':r.guard&&!r.focus?'Armoured · 2 Defend to prepare a power hit':
  r.focus?'1 Power hit ready':move==='stun'?'Stunned · Attack now':
  move==='charge'?'Charging · Heavy strike next turn':move==='summon'?'An imp will shield the boss next turn':
  move==='armour'?'Armour incoming · Defend to power up':
  n===7?move==='heal'?'The reflection will heal · Strike now':r.last===0?'Reflected strike · 2 Defend':'Your reflection copies your last move':frost?'Blizzard · Attack to thaw':
  r.hp<42&&r.potions?'Low health · 3 Heal':'1 Attack   ·   2 Defend   ·   3 Heal';
 const advice=move==='slam'?'2  Defend to reflect':
  impHp(r)?'1  Hit the imp':
  counter>=0?(counter===0?'2  Switch to defend':'1  Switch to attack'):
  r.ice>=2?'1  Break the ice':
  r.exposed?'1  Hit weak spot':
  r.guard&&!r.focus||move==='armour'&&!r.focus?'2  Charge a power hit':
  r.focus?'1  Use power hit':
  n===7&&r.last===0?'2  Block reflection':
  r.hp<42&&r.potions&&move==='strike'&&!frost?'3  Drink a potion':'1  Attack';
 return {move,counter,phase,frost,text,advice};
}
function battle(r,i,votes){
 const n=r.enemy,minor=n>=4,[ember,iron,bloom]=r.perks;
 const {move,counter,phase,frost}=read(r);
 const impBefore=impHp(r);
 const attack=i===0,block=i===1,focused=r.focus&&attack,perfect=block&&move==='slam';
 const caught=i>=0&&counter===i;
 const action=['attack','defend','heal'][i]||'wait';
 const mutation=minor?'':r.mutation;
 const tactical=perfect||attack&&(r.stun||r.exposed||impBefore||r.ice>=2||focused&&r.guard)||i===2&&r.hp<=40&&r.potions;
 r.combo=tactical?Math.min(3,r.combo+1):0;
 const critical=attack&&r.combo>=2;
 const heal=i===2&&r.potions?Math.min(100-r.hp,40+10*bloom):0;
 if(heal)r.potions--;
 r.hp+=heal;
 const thaw=n===1&&attack&&r.ice>=2;
 const rewind=counter>=0&&i>=0&&!caught&&(i!==2||heal>0);
 const shattered=focused&&r.guard&&!impBefore;
 const base=28+4*ember+(r.edge||0);
 const scale=(focused?1.5:r.guard?.45:1)*(critical?1.35:1)*(r.exposed?1.5:1)*(caught?.4:1);
 let damage=attack?Math.ceil(base*scale*(r.mirror?2:1)):0;
 if(thaw)damage+=8;
 if(attack){r.focus=false;if(!impBefore)r.mirror=false}
 if(block)r.focus=true;
 if(perfect)damage+=n===1?16:10;
 const ultimate=r.meter===100&&!minor&&attack&&!impBefore;
 const meterBefore=r.meter;
 if(ultimate){damage+=42;r.meter=0}
 else if(votes)r.meter=Math.min(100,r.meter+8+Math.min(6,votes)*2+(perfect?8:0)+(rewind?12:0));
 const chargedBy=Math.max(0,r.meter-meterBefore);
 // A substitute intercepts the entire blow, including reflected damage.
 const impDamage=Math.min(impBefore,damage);
 r.impHp=impBefore-impDamage;
 delete r.adds;
 damage=impBefore?0:Math.min(r.enemyHp,damage);
 r.enemyHp-=damage;
 const dead=r.enemyHp<=0;
 const scorch=n===0&&r.impHp>0;
 const shards=n===2&&shattered?8:0;
 r.ward+=shards;
 const bossAction=dead?null:move==='stun'?'stun':move==='armour'?'defend':move==='charge'?'charge':move==='summon'?'summon':move==='heal'?'heal':'attack';
 let power=bossAction==='attack'?[14,17,20,22,6,9,15,13][n]:0;
 if(power&&phase>1&&!minor)power+=n===0?6:4;
 if(power&&n===7&&r.last===0)power+=9;
 if(power&&mutation==='Frenzy'&&phase>1)power+=5;
 if(power&&r.final)power+=5+2*r.turn;
 if(move==='slam')power*=2;
 if(n===1)r.ice=attack?0:Math.min(3,r.ice+1);
 const frozen=r.ice>=3;
 if(frozen)r.ice=0;
 if(!dead){
  power+=(scorch?4:0)+(caught?12:0)+(frozen?15:0)+(frost?4:0);
  if(mutation==='Thorns'&&attack&&!focused)power+=4;
 }
 const mult=r.mode==='story'?.68:r.mode==='nightmare'?1.52:r.mode==='endless'?1+.09*r.wave:1;
 const after=Math.max(0,Math.ceil(power*mult*(perfect?.12:block?.4:1))-3*iron);
 const absorbed=minor?0:Math.min(r.ward,after);
 r.ward-=absorbed;
 const hit=Math.min(r.hp,after-absorbed);
 r.hp-=hit;
 const bossHeal=bossAction==='heal'?Math.min(16,r.max-r.enemyHp):mutation==='Ravenous'&&hit?Math.min(r.max-r.enemyHp,Math.ceil(hit/3)):0;
 r.enemyHp+=bossHeal;
 r.stun=perfect;r.charge=move==='charge';
 const summoned=move==='summon'&&!dead;
 if(summoned)r.impHp=IMP_HP;
 r.exposed=shattered;
 r.guard=!shattered&&(move==='armour'||n===2&&(r.guard||block&&r.last===1));
 r.repeats=i===r.last?r.repeats+1:1;r.last=i;r.turn++;
 if(hit>=18)r.scar=true;
 const label={heal:'Mirror heal',charge:'Charging',armour:'Armour',summon:'Imp shields boss',stun:'Stunned',slam:'Heavy strike',strike:'Strike'}[move];
 return {thaw,rewind,shards,scorch,impBefore,impDamage,impHp:r.impHp,summoned,chargedBy,action,damage,shield:Math.max(0,power-hit),heal,hit,bossAction,bossHeal,move:label,usedPotion:heal>0,focused,chargedStrike:move==='slam',absorbed,perfect,ultimate,critical,shattered,caught,frozen};
}
module.exports={IMP_HP,impHp,rooms,modes,roll,health,read,battle};
