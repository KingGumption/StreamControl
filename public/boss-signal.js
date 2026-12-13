// Optional broadcast skin. Keep the live action and chat input on the same clock.
(() => {
 const {c,rect,wash}=ArcadeDraw;
 const ice='#57fff0', red='#ff3368', white='#f6f8ff', black='#070912';
 function label(s,x,y,size,color=white,align='center',max=1080,face='Consolas,monospace'){
   c.fillStyle=color;c.font=(face.startsWith('Impact')?'normal ':'bold ')+size+'px '+face;c.textBaseline='middle';c.textAlign=align;
   c.fillText(String(s).toUpperCase(),x,y,max);
 }
 function panel(x,y,w,h,color,cut=12){
   c.beginPath();c.moveTo(x+cut,y);c.lineTo(x+w,y);c.lineTo(x+w,y+h-cut);
   c.lineTo(x+w-cut,y+h);c.lineTo(x,y+h);c.lineTo(x,y+cut);c.closePath();
   c.fillStyle=color;c.fill();
 }
 function meter(x,name,hp,max,color){
   panel(x,84,453,67,'#060910e8');
   label(name,x+14,106,23,white,'left',284,'Arial');
   label(hp+' / '+max,x+439,106,21,color,'right',132);
   for(let i=0;i<25;i++){
     const left=x+14+i*17;
     rect(left,126,14,12,'#343b49');
     rect(left,126,14*Math.min(1,Math.max(0,hp/max*25-i)),12,color);
   }
 }
 function interference(t,age,vote,damage){
   // Slice only the arena. Keep numbers, names and instructions stable.
   const impulse=Math.max(0,1-age/420,1-vote/280);
   const burst=t?Math.max(impulse,Math.max(0,1-(t%(3.7-damage*2))/.23)):0;
   for(let y=150;y<456;y+=4)rect(0,y,1080,1,'#05031835');
   const y=157+(t*45)%280;
   rect(0,y,1080,2,'#bbfffe24');
   if(!burst)return;
   for(let i=0;i<12;i++){
     const k=Math.floor(t*18)*97+i*67,x=i%2?72:648;
     const top=166+(k%255),dx=(i%3?-1:1)*(6+Math.floor(27*burst)),h=2+k%10;
     c.drawImage(c.canvas,x,top,330,h,x+dx,top,330,h);
     rect(x+dx,top,330,h,i%2?'#22ffee38':'#ff005938');
   }
 }
 function draw(g,t,age,vote,call){
   const ask=g.phase==='question',lost=1-g.bossHp/g.bossMaxHp;
   c.save();
   c.globalCompositeOperation='screen';
   for(const [x,col] of [[160,'#00e5ed36'],[906,'#ff005560']]){
     const glow=c.createRadialGradient(x,308,10,x,308,318);
     glow.addColorStop(0,col);glow.addColorStop(1,'#00000000');
     rect(0,80,1080,400,glow);
   }
   c.restore();
   interference(t,age,vote,lost);
   rect(0,0,1080,166,wash(0,0,0,166,black,'#070912ec','#07091200'));
   rect(0,403,1080,237,wash(0,403,0,560,'#07091200','#070912f5',black));
   const jitter=t&&t%4<.16?6:0;
   c.save();c.translate(540,42);c.transform(1,0,-.14,1,0,0);
   for(const [dx,col] of [[-3-jitter,ice],[3+jitter,red],[0,white]])
     label('Crowd Boss',dx,0,60,col,'center',424,'Impact,Arial Black,sans-serif');
   c.restore();
   for(let i=0;i<2;i++){
     const x=i?798:24,col=i?red:ice;
     rect(x,69,258,2,col);
     for(let j=0;j<6;j++)panel(i?x+15*j:x+171+15*j,27,11,23,col,5);
   }
   label('TURN  '+String(g.round).padStart(2,'0'),24,41,26,ice,'left');
   label(ask?Math.max(0,Math.ceil((g.endsAt-Date.now())/1000))+' SEC':g.phase==='completed'?'FINAL':'RESULT',1056,41,26,white,'right');
   meter(24,'Chat',g.partyHp,100,ice);meter(603,g.boss.name,g.bossHp,g.bossMaxHp,red);
   if(call){
    panel(376,202,328,57,'#090810ed');
    label(call,540,231,25,white,'center',307);
   }else{
    c.save();c.translate(540,300);c.rotate(Math.PI/4);
    c.strokeStyle='#ffffff66';c.lineWidth=2;c.strokeRect(-36,-36,72,72);
    rect(-36,-36,32,3,ice);rect(4,33,32,3,red);c.restore();
    label('VS',540,301,34,white,'center',70,'Impact,Arial Black,sans-serif');
   }
   g.options.forEach((o,i)=>{
    const x=22+349*i,selected=g.result?.action===i;
    const accent=selected?white:[red,'#a89bff',ice][i];
    const name=i===0&&g.battle.focus?'Power hit':i===2&&!g.battle.potions?'Empty':o.name;
    panel(x,454,337,84,accent);
    panel(x+2,456,333,80,selected?accent:'#10131f');
    panel(x+10,464,54,54,accent,8);
    label(i+1,x+37,492,34,black);
    label(name,x+79,492,31,selected?black:white,'left',180,'Impact,Arial Black,sans-serif');
    label(g.moveCounts[i],x+316,492,28,selected?black:accent,'right',55);
    const share=g.moveCounts[i]/Math.max(1,g.answered);
    rect(x+12,526,310*share,4,selected?black:accent);
   });
   label(ask?'VOTE  1 / 2 / 3    •    MAJORITY WINS    •    '+g.battle.potions+' POTIONS LEFT':
     g.phase==='completed'?(g.result.success?'Victory! Chat wins.':'Defeat! The boss wins.'):g.result.text,540,604,24,white,'center',1020);

 }
 window.BossSignal={draw};
})();
