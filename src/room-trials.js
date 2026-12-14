'use strict';
// Persist the exact ballot across restarts. Only the prompt goes to the overlay.
function trial(id,slot,random){
 const draw=n=>Math.floor(random()*n);
 function shuffle(items){
  for(let i=items.length-1;i>0;i--){
   const j=draw(i+1);
   [items[i],items[j]]=[items[j],items[i]];
  }
  return items;
 }
 let title,clue,question,correct,others;
 if(id==='forge'){
  const start=4+draw(6),heat=7+draw(7);
  const pair=n=>{const a=2+draw(n-3);return a+' + '+(n-a)};
  title='Temper the steel';
  clue=start+' heat   →   '+(start+heat)+' heat';
  question='Which two strikes reach the target exactly?';
  correct=pair(heat);
  const delta=shuffle([-2,-1,1,2]);
  others=delta.slice(0,2).map(d=>pair(heat+d));
 }else if(id==='witch'){
  const [a,b,c,d]=shuffle(['Ash','Rose','Eye','Thorn']);
  title='Brew the elixir';
  clue='Use '+a+'   ·   Avoid '+b;
  question='Which brew follows both rules?';
  const mix=(x,y)=>shuffle([x,y]).join(' + ');
  correct=mix(a,c);others=[mix(a,b),mix(c,d)];
 }else{
  const runes=shuffle(['Ember','Iron','Bloom']);
  const pattern=shuffle([0,1,2,draw(3)]);
  const hole=4+draw(4);
  title='Rekindle the flame';
  clue=pattern.concat(pattern).map((k,i)=>i===hole?'?':runes[k]).join('  ');
  question='Four runes repeat. Which one is missing?';
  correct=runes[pattern[hole-4]];others=runes.filter(x=>x!==correct);
 }
 const options=shuffle([correct,...others]);
 return {slot,answer:options.indexOf(correct),prompt:{id,title,clue,question,options}};
}
module.exports=trial;
