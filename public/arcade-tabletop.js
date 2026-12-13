(() => {
 const {c,ink,wine,cream,gold,night,title,book,art,rect,wash,at,text,lines,rule,clock,page,embers,heading,footer,choice,score,scenes}=ArcadeDraw;
 const rank=n=>({1:'A',11:'J',12:'Q',13:'K'})[n]||String(n);
 function card(n,back){
  c.save();c.shadowColor='#0b0608';c.shadowBlur=18;c.shadowOffsetY=12;
  rect(-92,-132,184,264,'#e7c799',13);c.restore();
  c.save();c.beginPath();c.roundRect(-90,-130,180,260,12);c.clip();
  rect(-90,-130,180,260,wash(-90,-130,92,132,'#ceb38b','#fff1cc','#fff7d9','#d2b88b'));c.restore();
  const red=n%2===0,col=red?wine:'#252432';
  if(back){
   rect(-84,-124,168,248,wash(0,-125,0,125,'#6b252b','#361723'),9);
   c.save();c.beginPath();c.rect(-79,-119,158,238);c.clip();
   for(let i=-340;i<=340;i+=23){
    at(i,0,.65,()=>rect(0,-200,1,400,'#cb996b80'));
    at(i,0,-.65,()=>rect(0,-200,1,400,'#cb996b80'));
   }
   c.restore();
   at(0,0,.785,()=>{rect(-54,-54,108,108,gold,8);rect(-51,-51,102,102,'#341822',7);});
   text('?',0,6,85,gold,95,book);
  }else{
   for(const angle of [0,Math.PI])at(0,0,angle,()=>{
    text(rank(n),-63,-100,34,col,44);text(red?'♦':'♠',-63,-67,26,col);
   });
   text(rank(n),0,-5,108,col,128,book);
   rule(0,59,66,col);
  }
 }
 scenes.higher=(g,p,t,age)=>{
  const ask=g.phase==='question';
  page('dealer');
  window.CharacterMotion.draw(c,'higher',t,age);
  embers(t,0,550);
  heading(g,'Higher or Lower',p,'Draw');
  at(694,276,-.09,()=>card(g.previousCard||g.card,false));
  at(917,273,.09,()=>{if(!ask)c.scale(Math.min(1,.025+age/320),1);card(g.card,ask);});
  if(g.phase==='reveal'&&g.leaderboard?.[0]?.score) {
   rect(34,315,418,51,'#131719ef');
   text(score(g),243,341,22,cream,395);
  }
  const past=g.cardHistory.slice(0,-1).slice(-5);
  if(past.length){
   rect(34,378,418,51,'#171019d9',7);
   text('Past draws   '+past.map(rank).join('   '),243,404,24,cream,390);
  }
  for(const [i,name] of ['Higher','Lower'].entries())choice(48+i*509,454,475,i+1,name,g.result?.winner===i);
  footer(ask?'Type 1 or 2   ·   Correct = 1 point   ·   Ace low, King high   ·   '+g.answered+(g.answered===1?' vote':' votes'):g.phase==='completed'?score(g):g.result.text);
 };
 scenes.split=(g,p,t,age,vote)=>{
  const ask=g.phase==='question',winner=g.result?.winner;
  page('duel');
  window.CharacterMotion.draw(c,'split',t);
  heading(g,'Split the Crowd',p);
  const size=1+Math.max(0,1-vote/350)*.12;
  rect(409,219,262,146,'#111519ce');
  if(g.phase==='reveal'&&g.leaderboard?.[0]?.score){
   text('Leading',540,250,22,gold,228,title);
   text(g.topCount>1?g.topCount+' tied':g.leaderboard[0].username,540,291,31,cream,236);
   text(g.leaderboard[0].score+(g.leaderboard[0].score===1?' pt':' pts'),540,335,24,gold,220);
  }else text(ask?g.answered:'vs',540,284,65*size,cream,158,title);
  if(ask)text('locked in',540,342,22,gold,180,title);
  for(const i of [0,1]){
   const x=48+i*508;
   choice(x,447,476,i+1,g.options[i].name,winner===i);
   if(!ask){
    const n=g.result.counts[i];
    rect(x+75,379,325,54,'#100c14df',9);
    text(n+' votes'+(winner===i?'   ·   +1 point':''),x+237,403,26,cream,309);
    if(n)rect(x+76,426,323*n/g.answered*Math.min(1,age/460),5,gold,3);
   }
  }
  footer(ask?'Type 1 or 2   ·   Smaller group scores if both sides vote':g.phase==='completed'?score(g):g.result.text);
 };
 scenes.snacks=(g,p,t,age)=>{
  const ask=g.phase==='question';
  page('shop');
  heading(g,'Snack Wars',p);
  for(const [i,o] of g.options.entries()){
   const x=i?759:316,win=g.result?.winner===i;
   rect(x-165,109,330,60,'#12151aee');
   text((i?'World':'Britain')+'   '+g.teamScores[i],x,140,33,gold,327,title);
   at(x,285,i?.05:-.05,()=>{
    c.shadowColor='#110b08';c.shadowBlur=12;c.shadowOffsetY=11;
    art(o.image,-147,-111,294,222);
   });
   rect(x-171,400,342,39,'#140d0ced',7);
   text(o.origin,x,421,21,cream,324,book,'italic');
   choice(40+i*512,451,488,i+1,o.name,win);
  }
  text('vs',540,293,45,gold,80,book,'bold italic');
  footer(ask?'Type 1 or 2   ·   Win the most rounds   ·   '+g.answered+' votes':g.result.text);
 };
})();
