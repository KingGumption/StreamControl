/* Painted on the broadcast canvas. The map position, balance and loot tokens
   are derived from the public game snapshot and survive overlay reconnects. */
(() => {
  const canvas=document.getElementById('tableau'), ctx=canvas.getContext('2d');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let state=null, frame=0, last=0, palette={}, previous=null, changedAt=0, themeKey;
  function fill(col,x,y,w,h){ctx.fillStyle=col;ctx.fillRect(x,y,w,h);}
  function line(col,width,points,dash=[]){
    ctx.beginPath();ctx.strokeStyle=col;ctx.lineWidth=width;ctx.setLineDash(dash);
    points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke();ctx.setLineDash([]);
  }
  function polygon(col,points){
    ctx.beginPath();ctx.fillStyle=col;points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fill();
  }
  function circle(col,x,y,r){ctx.beginPath();ctx.fillStyle=col;ctx.arc(x,y,r,0,2*Math.PI);ctx.fill();}
  function ring(col,x,y,r,w){ctx.beginPath();ctx.strokeStyle=col;ctx.lineWidth=w;ctx.arc(x,y,r,0,2*Math.PI);ctx.stroke();}
  function text(col,value,x,y,size,align='center'){
    ctx.fillStyle=col;ctx.font='bold '+size+'px Consolas,monospace';ctx.textAlign=align;ctx.fillText(value,x,y);
  }
  function colours(){
    const s=getComputedStyle(canvas.parentElement);
    const resolve=(key,fallback)=>s.getPropertyValue(key).trim()||fallback;
    palette={accent:resolve('--accent','#77dfc4'),foil:resolve('--gold','#f7d17e'),rose:resolve('--secondary','#f2927b'),deep:resolve('--theme-deep','#0b1f29')};
  }
  const pins=[[309,311],[565,190],[829,307]];
  const legs=[[[116,410],[224,410],[224,346],[309,311]],[[309,311],[423,264],[477,264],[565,190]],[[565,190],[675,190],[713,234],[774,234],[829,307]]];
  function map(g,t){
    const {accent,foil,deep}=palette;
    fill('#142e33',0,0,1080,640);
    if(plates.map.naturalWidth)ctx.drawImage(plates.map,0,0,1080,640);
    fill('#11182265',0,0,1080,640);
    fill('#07191fa8',0,0,1080,107);
    const stop=Math.max(0,Math.min(2,g.round-1));
    for(let i=0;i<3;i++){
      const p=pins[i],live=i===stop&&g.phase!=='completed',done=i<stop||g.phase==='completed';
      line('#0d242c',11,legs[i]);line(live?foil:done?accent:'#91aaa3',live?5:3,legs[i],live?[]:[8,7]);
      if(live&&!reduced.matches)ring('#fff3',p[0],p[1],25+(t%1700)/65,2);
      circle('#07191f',p[0],p[1],21);ring(done?accent:live?foil:'#b1b8a9',p[0],p[1],20,3);
      text(live?foil:'#e6edda',done?'✓':String(i+1),p[0],p[1]+7,22);
      const label=['GETAWAY','THE DROP','LAST SCORE'][i];
      fill('#0a2028',p[0]-52,p[1]+27,104,23);text(done?accent:live?foil:'#dce8df',label,p[0],p[1]+43,14);
    }
    if(g.phase==='job'||g.quick&&g.phase==='reveal'){
      const path=legs[stop],pos=reduced.matches ? .8 : (t%5000)/5000,index=Math.min(path.length-2,Math.floor(pos*(path.length-1))),f=pos*(path.length-1)-index;
      const [a,b]=path.slice(index,index+2);ctx.save();ctx.translate(a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f);ctx.rotate(Math.atan2(b[1]-a[1],b[0]-a[0]));
      fill('#07131b',-13,-8,26,16);fill(foil,-11,-6,22,12);fill(deep,1,-5,5,10);ctx.restore();
    }
    fill('#091c24',0,595,1080,45);
  }
  function court(g,t){
    const {foil,rose,deep}=palette;
    fill('#e8ddc3',0,0,1080,640);
    for(let y=0;y<600;y+=8)fill('#6d482206',409,y,671,1);
    polygon('#38272c',[[0,0],[396,0],[412,596],[0,596]]);
    for(let x=-22;x<385;x+=56){
      fill('#49343a',x,32,20,491);fill('#694e4a',x+2,47,4,460);
    }
    fill('#281c22',0,0,396,38);fill('#634441',0,31,396,9);fill('#453234',0,445,407,151);
    const cx=205,cy=217,ballots=g.votes||[],left=ballots[0]||0,right=ballots[1]||0;
    const angle=(right-left)/Math.max(1,left+right)*.18;
    polygon(foil,[[cx-12,338],[cx,130],[cx+12,338]]);
    fill(foil,cx-45,338,90,9);circle(foil,cx,137,10);
    const ends=[-92,92].map(v=>[cx+Math.cos(angle)*v,cy+Math.sin(angle)*v]);
    line(foil,8,ends);
    ends.forEach(([x,y],i)=>{line('#eee1bc',2,[[x-36,y+66],[x,y],[x+36,y+66]]);polygon(i?rose:'#90c0aa',[[x-38,y+65],[x+38,y+65],[x+27,y+79],[x,y+87],[x-27,y+79]]);});
    text('#f8eaca',(g.job?.title || 'Crew on trial').toUpperCase(),cx,397,23);
    text('#ded0bd',g.phase==='verdict'?'JURY IN SESSION':'HEARING THE CREW',cx,422,15);
    fill(deep,0,596,1080,44);
  }
  const plates={};
  for(const name of ['map','bridge']){
    const img=plates[name]=new Image();
    img.onload=()=>paint(performance.now());
    img.src='/assets/story/ink/'+name+'.webp';
  }
  function gem(x,y,s,colour){
    polygon(colour,[[x,y-s],[x+s,y],[x,y+s],[x-s,y]]);polygon('#ffffff8a',[[x,y-s],[x,y+1],[x-s,y]]);polygon('#0003',[[x,y],[x+s,y],[x,y+s]]);
  }
  function cups(g){
    const {foil}=palette;
    const {start,swaps,startedAt}=g.shuffle;
    const reveal=g.answer!=null;
    const elapsed=Math.max(0,Date.now()-startedAt);
    const beat=820-(g.round-1)*85;
    const end=1750+swaps.length*beat;
    const cycle=end+2300;
    const repeat=Math.min(Math.floor(elapsed/cycle),Math.floor((g.endsAt-startedAt-end-1300)/cycle));
    const ms=reveal?cycle:elapsed-repeat*cycle;
    const pos=i=>356+i*184;
    const lift=reveal?1:Math.max(0,Math.min(1,(1650-ms)/400));
    const slots=[0,1,2];
    const tokens=slots.map(i=>({x:pos(i),y:265}));
    const swapping=ms>=1750&&ms<end;
    swaps.forEach(([a,b],i)=>{
      const u=Math.min(1,Math.max(0,(ms-1750-i*beat)/beat));
      if(!u)return;
      const smooth=(1-Math.cos(Math.PI*u))/2;
      const arc=52*Math.sin(Math.PI*u);
      tokens[slots[a]]={x:pos(a)+(pos(b)-pos(a))*smooth,y:265-arc};
      tokens[slots[b]]={x:pos(b)+(pos(a)-pos(b))*smooth,y:265+arc};
      if(u===1)[slots[a],slots[b]]=[slots[b],slots[a]];
    });
    fill('#10191dea',247,308,586,37);
    fill('#c69b59',247,308,586,3);
    if(lift>0)gem(pos(reveal?g.answer:start),283,23,'#42e6d8');
    function cup(x,y){
      ctx.save();ctx.translate(x,y);
      polygon('#110f15',[[-59,39],[-41,-52],[41,-52],[59,39]]);
      polygon('#974230',[[-53,34],[-37,-46],[36,-46],[53,34]]);
      polygon('#c95d38',[[-50,30],[-35,-42],[-8,-42],[-22,30]]);
      polygon('#56202a',[[13,-43],[36,-43],[51,31],[27,31]]);
      polygon('#ffcc81',[[-39,-43],[-37,-49],[37,-49],[39,-43]]);
      fill('#21131a',-61,28,122,16);fill(foil,-57,31,114,7);
      gem(0,-7,16,foil);ctx.restore();
    }
    if(reduced.matches&&!reveal){
      text(foil,'Jewel starts at '+(start+1),540,190,26);
      text('#fff1cf',swaps.map(([a,b])=>(a+1)+' ↔ '+(b+1)).join('   /   '),540,248,28);
    }else for(const {x,y} of tokens.sort((a,b)=>a.y-b.y))cup(x,y-72*lift);
    for(let i=0;i<3;i++)text(foil,String(i+1),pos(i),336,24);
    const cue=reveal?'CUP '+(g.answer+1):reduced.matches?'SWAP IN ORDER':lift?'WATCH THE JEWEL':swapping?'FOLLOW THE CUP':'VOTE NOW';
    fill('#11171eeb',393,91,294,39);text(foil,cue,540,118,21);
  }
  function rival(g,t){
    const {foil,deep}=palette;
    fill(deep,0,0,1080,640);
    if(plates.bridge.naturalWidth)ctx.drawImage(plates.bridge,0,-62,1080,600);
    window.CharacterMotion.draw(ctx,'rival',t/1000);
    fill('#120e16c9',0,0,1080,83);
    fill('#140f18eb',0,349,1080,291);
    if(g.quick){cups(g);fill('#101a2a',0,590,1080,50);return}
    const scorePulse=t-changedAt<900&&!reduced.matches?Math.sin((t-changedAt)/900*Math.PI):0;
    const count=Math.max(1,g.sack+g.recovered),position=427+227*g.recovered/count;
    gem(position,243-scorePulse*21+(reduced.matches?0:Math.sin(t/410)*3),21+scorePulse*3,foil);
    if(g.winner)text(foil,g.winner==='chat'?'CHAT WINS':'RIVAL WINS',540,120,23);
    fill('#0c2027',0,347,1080,13);
    fill('#101a2a',0,590,1080,50);
  }
  function paint(t){
    if(!state)return;
    const theme=document.documentElement.dataset.theme||'classic';
    if(theme!==themeKey){colours();themeKey=theme;}
    const {active,game}=state;
    if(active==='rival')rival(game,t);else if(['defence','verdict'].includes(game.phase))court(game,t);else map(game,t);
  }
  function loop(t){frame=0;if(!state)return;if(t-last>=70){paint(t);last=t;}if(!reduced.matches)frame=requestAnimationFrame(loop);}
  window.AdventureStage={render(data){
    state=data;if(!state){cancelAnimationFrame(frame);frame=0;previous=null;return;}
    if(previous&&(previous.sack!==state.game.sack||previous.recovered!==state.game.recovered))changedAt=performance.now();
    previous=state.game;paint(performance.now());if(!frame&&!reduced.matches)frame=requestAnimationFrame(loop);
  }};
  new MutationObserver(()=>paint(performance.now())).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
  reduced.addEventListener('change',()=>{if(state)window.AdventureStage.render(state);});
})();
