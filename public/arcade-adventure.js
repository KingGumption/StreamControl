(() => {
 const {c,ink,wine,cream,gold,night,title,book,load,art,rect,wash,at,text,lines,rule,clock,page,embers,heading,footer,choice,scenes}=ArcadeDraw;
 function key(x,y,lit){
  at(x,y,-.65,()=>{
   const metal=lit?wash(0,-12,0,13,'#fff3b8','#c58e38','#88511f'):'#a69787';
   c.strokeStyle=metal;c.lineWidth=6;c.lineCap='round';
   c.beginPath();c.arc(-17,0,12,0,Math.PI*2);c.stroke();
   c.beginPath();c.moveTo(-4,0);c.lineTo(23,0);c.lineTo(23,10);c.moveTo(14,0);c.lineTo(14,7);c.stroke();
  });
 }
 scenes.escape=(g,p,t,age,voteAge)=>{
  const ask=g.phase==='question',chosen=g.result?.route;
  const [room,detail]=g.prompt.split(':');
  page('door');
  window.CharacterMotion.draw(c,'escape',t,voteAge);
  rect(0,0,1080,640,wash(410,0,700,0,'#120c1100','#120c11b0','#120c11d8'));
  embers(t,0,480);
  heading(g,'Haunted House',p,'Room');
  text(room,775,163,36,gold,492,title);
  rule(775,202,362,gold);
  lines(detail.trim().replace(/^./,s=>s.toUpperCase()),775,274,460,34,cream);
  for(let i=0;i<g.keysNeeded;i++)key(775+(i-(g.keysNeeded-1)/2)*67,387,i<g.progress);
  g.options.forEach((op,i)=>choice(28+i*523,456,501,i+1,ask?op.name:op.name+'  ·  '+g.result.counts[i],chosen===i));
  footer(ask?'Type 1 or 2   ·   '+g.progress+' of '+g.keysNeeded+' keys to escape':g.result.text);
 };
 scenes.number=(g,p)=>{
  const {low,high}=g.range,done=g.phase==='completed',ask=g.phase==='question';
  page('dial');
  heading(g,'Number Hunt',p,'Search');
  const guesses=new Set(g.result?.guesses);
  const sign=done?g.revealedNumber:low===high?low:low+'–'+high;
  c.save();c.shadowColor='#221011';c.shadowBlur=6;
  rect(70,414,391,128,'#131619ed');
  text(done?(g.result.success?'Found':'Answer'):'Guess',269,448,27,cream,229,title);
  text(sign,269,503,56,cream,218,title);c.restore();
  for(let i=0;i<100;i++){
   const n=i+1,x=522+i%10*54,y=134+Math.floor(i/10)*44;
   const live=n>=low&&n<=high&&!done,found=n===g.revealedNumber;
   if(found||live||guesses.has(n))rect(x-24,y-16,48,32,found?wine:live?'#234139':'#ac8468',6);
   const portrait=g.voterRows?.[n]?.length;
   text(n,x-(portrait?10:0),y+1,portrait?17:23,found||live?cream:guesses.has(n)?night:'#ac9e94',portrait?23:43);
  }
  footer(ask?'Type one guess in chat   ·   '+g.answered+(g.answered===1?' guess':' guesses'):g.result.text);
 };
 scenes.boss=window.InkBattle;
})();
