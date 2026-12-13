// Public snapshots drive the illustrated stage. No scripted HP or sample players.
(() => {
const {c,load,text,lines,clock,choice,footer}=ArcadeDraw;
const cv=c.canvas;
const ink='#151719',paper='#f9dfb5',red='#e75239',mint='#56e1d4',gold='#ffc371',pi=Math.PI,tau=2*pi,{sin,cos}=Math;
const clamp=v=>Math.max(0,Math.min(1,v)),ease=v=>clamp(v)**2*(3-2*clamp(v));
function rect(x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
function line(x,y,X,Y,col,w=2){c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke()}
function circle(x,y,r,col,w=0){c.beginPath();c.arc(x,y,r,0,tau);if(w){c.strokeStyle=col;c.lineWidth=w;c.stroke()}else{c.fillStyle=col;c.fill()}}
function glow(x,y,r,col){let z=c.createRadialGradient(x,y,0,x,y,r);z.addColorStop(0,col);z.addColorStop(1,'transparent');rect(x-r,y-r,r*2,r*2,z)}
function keyed(im){
 let a=document.createElement('canvas');a.width=im.width;a.height=im.height;let b=a.getContext('2d');b.drawImage(im,0,0);
 let p=b.getImageData(0,0,a.width,a.height),d=p.data;
 for(let i=0;i<d.length;i+=4){let m=Math.max(d[i],d[i+2]),g=d[i+1]-m;if(g>14){d[i+3]=255*clamp(1-(g-14)/145);d[i+1]=m+6}}
 b.putImageData(p,0,0);return a
}
let pig,king,sky,sword,p2,k2,mantle;
function sprite(sheet,n,x,y,k){c.drawImage(sheet,n%4*362,Math.floor(n/4)*362,362,362,Math.round(x),Math.round(y),362*k,362*k)}
function guard(x,y,r,t){
 c.save();c.translate(x,y);c.scale(r/210,r/210);
 circle(0,0,205,'#10313bed');circle(0,0,202,ink,14);circle(0,0,201,gold,8);
 circle(0,0,175,'#bb793d',14);circle(0,0,162,mint,4);
 c.save();c.rotate(t*.25);for(let j=0;j<16;j++){circle(0,-182,7,gold);circle(1,-182,3,ink);c.rotate(tau/16)}c.restore();
 c.save();circle(0,0,145,ink);c.clip();c.drawImage(sword,317,865,369,292,-184,-146,369,292);c.restore();c.restore()
}
function inkArc(x,y,r,a,b,w,col,seed=0){
 c.fillStyle=col;c.beginPath();
 for(let i=0;i<=40;i++){
   let u=i/40,angle=a+(b-a)*u,d=r+w*Math.sin(u*pi)*(.79+.19*sin(seed+i*25.3));
   c.lineTo(x+cos(angle)*d,y+sin(angle)*d)
 }
 for(let i=40;i>=0;i--){
   let u=i/40,angle=a+(b-a)*u,d=r-2*sin(i*17.23+seed);
   c.lineTo(x+cos(angle)*d,y+sin(angle)*d)
 }
 c.fill()
}
function leaf(x,y,a,s,col){
 c.save();c.translate(x,y);c.rotate(a);c.fillStyle=col;c.beginPath();
 c.moveTo(-s,0);c.quadraticCurveTo(-s*.25,-s*.65,s,0);c.quadraticCurveTo(-s*.2,s*.76,-s,0);c.fill();
 line(-s,0,s*.55,0,ink,1.2);c.restore()
}
function air(time,pulse){
 const x=780,y=340;
 glow(x,y,57+5*sin(time*3),'#ffc47a66');
 line(x,y,x+12*sin(time*1.6),y-12*cos(time*1.6),ink,2);
 for(const [a,b] of [[723,439],[760,401],[813,352]])glow(a,b,19,'rgba(255,192,100,'+(.3+.22*sin(a+time*5))+')');
 for(let i=0;i<11;i++){
  const xx=((i*211+time*36)%2200)-270,yy=614+85*sin(i*8+time*.5);
  c.save();c.translate(xx,yy);c.scale(3,.6);glow(0,0,170,'#d6e6dc39');c.restore()
 }
 for(let i=0;i<16;i++){
  const xx=1820-(time*(75+i*3)+i*587)%1980,yy=200+(i*173)%516+53*sin(time+i);
  leaf(xx,yy,sin(i+time*2),3+i%6,pulse>.5?red:'#d0b28aaf')
 }
}
// Ink masks in atlas coordinates. Each pose has one pivot and a single rotation.
const idle=[275,336,.343,[267,65,267,210,227,254,246,271,225,292,222,307,244,318,257,316],[224,327,256,321,262,307,276,301,304,307,309,320,283,369,249,368,224,375]];
const atlas=[
 idle,idle,idle,idle,
 [262,318,.51,[221,50,221,234,218,252,208,271,224,286,249,288],[210,292,251,291,268,282,291,285,308,300,278,354,237,349,214,346]],
 [244,351,.76,[270,90,253,226,230,276,205,295,203,311,217,333],[191,338,226,333,247,322,264,322,283,337,253,382,221,376,190,380]],
 [267,331,.56,[276,78,266,228,265,258,232,269,224,300,239,311],[211,308,251,311,272,295,301,312,285,345,257,368,226,359,208,367]],
 [276,335,.42,[266,50,266,208,231,234,230,266,224,293,241,309,256,305],[225,316,254,311,267,300,280,299,307,310,290,366,251,363,223,371]],
 [276,335,.42,[266,50,266,208,231,234,230,266,224,293,241,309,256,305],[225,316,254,311,267,300,280,299,307,310,290,366,251,363,223,371]],
 [319,259,.145,[284,48,292,165,268,211,280,240,299,249],[278,261,304,232,334,232,341,251,330,288,295,291,278,283]],
 [779,236,.76,[773,60,767,178,795,199,764,216],[730,227,780,202,797,202,819,221,791,252,770,273,732,258]],
 [1273,237,1.48,[1295,55,1284,188,1276,208,1252,221],[1215,220,1265,210,1301,216,1307,243,1262,264,1242,248,1216,246]],
 [295,581,1.55,[323,435,310,546,294,564,280,567],[242,579,256,554,297,555,322,565,326,596,282,607,270,587]],
 [797,579,.93,[822,438,798,531,800,548,777,563],[745,577,799,550,820,554,836,576,791,616,748,593]],
 [1306,585,.246,[1302,380,1288,503,1260,540,1280,573],[1274,575,1298,552,1328,555,1332,579,1316,611,1272,609]],
 [313,948,.19,[300,695,299,845,273,874,277,916,282,940],[269,952,298,922,327,916,346,925,322,976,281,977]],
 [800,948,.16,[775,690,783,846,761,888,763,912,764,951],[761,950,783,919,810,914,832,924,814,977,766,977]],
 [1314,905,.195,[1293,700,1289,811,1257,857,1261,883,1270,914],[1278,905,1305,873,1330,873,1340,895,1325,933,1290,937]]
];
function mask(points){
 c.beginPath();for(let j=0;j<points.length;j+=2)c.lineTo(points[j],points[j+1]);c.closePath();c.clip()
}
function hero(i,cx,foot,light){
 const [sx,sy,w,h,belt,scale]=[
 [0,0,418,408,172,1.51],[418,0,418,408,593,1.51],[836,0,418,408,1007,1.51],
 [0,418,410,408,173,1.51],[411,418,425,408,591,1.51],[836,418,418,408,1007,1.51],
 [0,836,418,408,133,1.51],[418,836,418,408,592,1.51],[836,836,418,408,1010,1.51],
 [0,0,432,331,227,1.85],[480,0,478,327,630,1.85],[941,0,595,326,1104,1.85],
 [0,341,530,301,153,1.87],[532,341,478,302,667,1.85],[1013,341,523,307,1225,1.92],
 [0,659,461,346,197,1.8],[478,659,462,346,695,1.8],[1015,659,521,346,1229,1.80]
 ][i];
 const [u,v,angle,edge,front]=atlas[i];
 const ox=i<9?i%3*418:0,oy=i<9?Math.floor(i/3)*418:0;
 const dx=cx+(ox-belt)*scale,dy=foot-(sy+h-oy)*scale;
 const draw=()=>c.drawImage(i<9?pig:p2,sx,sy,w,h,sx-ox,sy-oy,w,h);
 c.save();c.translate(dx,dy);c.scale(scale,scale);
 const l=sx-ox,top=sy-oy,bot=top+h;
 const left=i===11?[l,bot,l,190,l+52,126,l+52,top]:[l,bot,l,top];
 const tail=[
 [232,374,232,392,241,407],[232,374,231,394,241,407],[232,374,232,392,241,407],[227,374,231,393,240,407],
 [219,350,219,375,254,405],[196,380,202,406],[213,367,209,405],[231,371,226,387,239,407],[231,371,226,387,239,407],
 [292,290,292,329],[710,264,708,324],[1210,251,1190,320],[233,588,224,640],[735,597,720,638],[1274,610,1284,644],[277,980,275,1003],[770,980,766,1005],[1282,940,1280,1005]
 ][i];
 mask([...left,edge[0],top,...edge,...front.slice(2),...tail]);draw();c.restore();
 c.save();c.translate(dx+u*scale,dy+v*scale);c.rotate(angle);
 // Never stretch, shear or articulate the prop. Uniform size in stage pixels.
 const size=.374;
 c.scale(size,size);
 c.drawImage(sword,-512,-1280);
 c.globalCompositeOperation='lighter';glow(0,-652,260,'rgba(0,145,137,'+light+')');
 c.restore();
 c.save();c.translate(dx,dy);c.scale(scale,scale);mask(front);draw();c.restore();
}
function slash(u){
 if(u<=0||u>=1)return;
 c.save();c.translate(695,583);c.globalAlpha=Math.min(1,4*(1-u));
 const end=-1.25+1.45*ease(u*1.6),start=-1.25+1.41*ease(u);
 for(const [r,w,col] of [[405,35,'#18bba99a'],[430,9,mint],[392,6,paper],[448,3,red]]){
 inkArc(0,0,r,start,end,w,col,r);
 }
 c.restore()
}
function burst(x,y,u,col){
 if(u<0||u>=1)return;
 c.save();c.globalAlpha=1-u;
 for(let j=0;j<22;j++){
 const a=j*2.4,d=20+(j%9+2)*u*26;
 leaf(x+cos(a)*d,y+sin(a)*d,a,(27+j%7)*(1-u),j%3?col:paper)
 }
 c.restore()
}
function glitch(f,p){
 if(!p)return;
 for(let j=0;j<14;j++){let y=160+(j*129+f*29)%535,x=920+((j*87)%490),h=3+j%5*4,dx=Math.round(sin(j*25+f)*p*48);
 c.drawImage(cv,x,y,245,h,x+dx,y,245,h);rect(x+dx,y,Math.abs(dx)*1.4,3,j%2?red:mint)}
}
const cache=new Map();
function asset(name){
 if(cache.has(name))return cache.get(name);
 const im=load('/assets/story/ink/'+name+'.webp');
 if(!im)return null;
 const sheet=keyed(im);cache.set(name,sheet);return sheet;
}
const relics=['#fc6745','#6be2dc','#a0d674'];
function jewel(x,y,r,i){
 const color=relics[i];
 c.save();c.translate(x,y);
 c.beginPath();c.moveTo(0,-r);c.lineTo(.7*r,0);c.lineTo(0,r);c.lineTo(-.7*r,0);c.closePath();
 c.fillStyle=color;c.fill();c.lineWidth=3;c.strokeStyle=gold;c.stroke();
 c.beginPath();c.moveTo(0,-r*.9);c.lineTo(0,r*.75);c.lineTo(-.65*r,0);c.fillStyle='#10192490';c.fill();
 line(0,-r*.8,r*.48,-r*.1,paper,3);c.restore()
}
function creature(sheet,row,n,x,y,size){
 if(!sheet)return;
 const cell=sheet.width/3;
 c.drawImage(sheet,n*cell,row*cell,cell,cell,x,y,size,size);
}
function inventory(g,y){
 const v=g.campaign;
 rect(0,y-15,1080,31,'#11161df2');
 text('CHAPTER '+v.stage+' / 4',104,y,18,gold,185);
 text(g.partyHp+' HP     '+g.battle.potions+' potions     '+v.ward+' ward',378,y,19,paper,338);
 v.perks.forEach((n,i)=>{const x=614+i*157;jewel(x,y,10,i);text(['Ember','Iron','Bloom'][i]+' ×'+n,x+65,y,18,n?paper:'#b4a794',110)})
}
function selection(g,t,age){
 const {title,embers}=ArcadeDraw,v=g.campaign,up=v.scene==='upgrade',ask=g.phase==='question';
 const sheet=asset('foes');
 place(up?'dawn':gates[v.stage-1],0,0,1080,640);rect(0,0,1080,640,'#10141b96');embers(t);
 rect(0,0,1080,92,'#10151af5');
 const heading=up?'Choose a blessing':'The road to midnight';
 text(heading,538,36,39,red,620,title);text(heading,540,34,39,paper,620,title);
 text(up?'CHAPTER CLEAR':'ROOM VOTE',111,35,21,gold,191,title);
 text(clock(g),977,35,26,gold,155,title);
 inventory(g,75);
 const names=['Pumpkin King','Frost Wyrm','Candy Golem',v.stage===4?'Hollow Regent':'???'];
 line(152,134,928,134,'#d49d61',3);
 names.forEach((name,i)=>{
  const x=152+i*258,passed=i+1<v.stage||up&&i+1===v.stage,live=i+1===v.stage;
  rect(x-103,110,206,48,live?'#842f22':'#15171a');
  text((passed?'✓  ':'')+name,x,134,22,passed?mint:live?paper:gold,195);
 });
 const caps=up?['+6 attack damage','−3 incoming damage','+10 healing & recovery']:['Extra potion','24 HP shield',v.gate];
 for(let i=0;i<3;i++){
  const x=180+360*i,closed=!up&&v.cleared.includes(i),selected=!ask&&g.result.action===i;
  c.save();c.beginPath();c.moveTo(x-145,434);c.lineTo(x-145,264);c.quadraticCurveTo(x-145,204,x,175);c.quadraticCurveTo(x+145,204,x+145,264);c.lineTo(x+145,434);c.closePath();
  c.fillStyle=ink;c.fill();c.strokeStyle=selected?mint:gold;c.lineWidth=5;c.stroke();c.clip();
  place(up?gates[v.stage-1]:['bat','mimic',gates[v.stage-1]][i],x-145,173,290,262);
  rect(x-145,174,290,262,'#0c13235c');
  const y=sin(t*2+i)*5;
  if(up){
   glow(x,303,125,relics[i]+'90');circle(x,303,78,'#12161ee6');circle(x,303,74,gold,3);
   inkArc(x,303,61,t+i,t+i+4,4,relics[i],i);jewel(x,302+y,46,i)
  }else if(i<2)creature(sheet,i,i===0?Math.floor(t*3)%2:Math.floor(t*.7)%2,x-101,185+y,202);
  else if(v.stage===4)creature(sheet,2,0,x-135,183,270);
  else{
   const enemy=asset(['king','frostink','golemink'][v.stage-1]);
   if(enemy)sprite(enemy,0,x-128,194+y,.83);
  }
  if(closed)rect(x-145,164,290,277,'#10161ccf');
  rect(x-145,387,290,48,'#111619f5');text(closed?'✓ Collected':caps[i],x,411,23,closed?mint:paper,268);c.restore();
  choice(x-170,452,340,i+1,g.options[i].name+(closed?'':'  '+g.moveCounts[i]),selected||ask&&!closed&&g.moveCounts[i]>0&&g.moveCounts[i]===Math.max(...g.moveCounts));
 }
 footer(ask?(up?'Type 1, 2 or 3   ·   Your blessing lasts for the campaign':'Vote for a room   ·   1 or 2 for loot   ·   3 to face the boss'):g.result.text)
}
function crown(x,y){
 c.save();c.translate(x,y);c.beginPath();
 for(const [a,b] of [[-54,17],[-68,-29],[-30,-5],[0,-49],[30,-5],[68,-29],[54,17]])c.lineTo(a,b);
 c.closePath();c.fillStyle='#d58b30';c.fill();c.strokeStyle=gold;c.lineWidth=5;c.stroke();
 line(-53,7,53,7,paper,4);jewel(0,-5,18,1);c.restore();
}
function ending(g,t,age){
 const {title,embers}=ArcadeDraw,v=g.campaign;
 place('dawn',0,0,1080,640);rect(0,0,1080,640,'#0b121a55');embers(t);
 c.save();c.translate(25,-22);c.scale(.68,.68);hero(8,245,778,.52);crown(229,271+5*sin(t*3));c.restore();
 rect(440,65,605,411,'#12171cef');line(450,73,1036,73,gold,2);
 text('IV   /   IV',742,119,24,gold,540,title);
 text('Valley restored',742,182,47,paper,541,title);
 text('The Hollow Regent has fallen',742,240,25,mint,522);
 v.perks.forEach((_,i)=>jewel(667+75*i,305+5*sin(t*3+i),28,i));
 text('Crown of Midnight unlocked',742,375,28,gold,550);
 text(v.contributors+' contributors   ·   '+g.round+' turns',742,427,23,paper,530);
 rect(0,505,1080,135,ink);
 if(v.mvp)text('MVP   ·   '+v.mvp.name+(v.mvp.ties>1?' + '+(v.mvp.ties-1)+' tied':'')+'   ·   '+v.mvp.points+' points',540,598,28,paper,980);
 if(t)for(let j=0;j<54;j++)leaf((j*233+t*32)%1080,(j*73+t*(38+j%17))%520,t+j,8,j%2?gold:mint)
}
// Four painted plates share the same registration and two-pixel bleed.
const locations={bat:0,mimic:1,regent:2,dawn:3,frost:4,golem:5};
const gates=['pumpkin','frost','golem','regent'];
const names={bat:'Belfry Bat',mimic:'Vault Mimic',regent:'The Hollow Regent',pumpkin:'The Pumpkin King',frost:'The Frost Wyrm',golem:'The Candy Golem'};
const legends={
 bat:'An old bell rings. Something stirs in the rafters.',
 mimic:'The last chest in the vault is breathing.',
 pumpkin:'A king of embers guards the first gate.',
 frost:'Beyond the ice, a second heartbeat wakes.',
 golem:'The sugar citadel has grown a living wall.',
 regent:'Only the thief of dawn remains.'
};
function place(id,x,y,w,h,zoom=1){
 const index=locations[id],im=load(index==null?'sky':'horizons');
 if(!im)return;
 // The painted horizon breaks fall on rows 339 and 680 of the 1536 × 1024 print.
 const band=index==null?0:Math.floor(index/2);
 const edges=[0,339,680,1024];
 const iw=index==null?im.width:im.width/2,ih=index==null?im.height:edges[band+1]-edges[band];
 const k=Math.max(w/(iw-8),h/(ih-8))*zoom;
 const ox=index==null?0:(index%2)*iw,oy=edges[band];
 c.drawImage(im,ox+(iw-w/k)/2,oy+(ih-h/k)/2,w/k,h/k,x,y,w,h);
}
function portrait(id,t,u){
 const row=['bat','mimic','regent'].indexOf(id);
 const im=asset(row<0?id==='pumpkin'?'king':id+'ink':'foes');
 if(!im)return;
 const x=650-74*ease(u*2.4),bob=sin(t*2)*6;
 if(row<0)sprite(im,u>.58&&u<.85?3:1,x,56+bob,1.65);
 else if(!row)creature(im,0,Math.floor(t*3)%2,x-15,111+bob*3,430);
 else if(row===1)creature(im,1,u>.47?1:0,x-4,85+bob,445);
 else creature(im,2,u>.6?1:0,x,55+bob,542);
}
let replayUntil=0;
function cinema(g,t,age){
 const v=g.campaign,ask=g.phase==='question',a=g.result?.action;
 let id=g.boss.id,elapsed=age,duration=4200,kind='arrival';
 if(replayUntil>Date.now()&&v&&ask){
  kind='opening';elapsed=duration-(replayUntil-Date.now());
 }else if(ask){
  if(g.round!==1)return false;
  elapsed=Date.now()-g.endsAt+g.seconds*1000+duration;
  if(v)kind='opening';
 }else if(g.phase==='completed'){
  if(!v)return false;
  elapsed-=2600;duration=3800;kind=v.lost?'loss':'dawn';
 }else if(v?.scene==='map'&&a>=0){
  elapsed-=850;duration=4150;id=['bat','mimic',id][a];
 }else if(v?.scene==='upgrade'&&a>=0){
  elapsed-=900;duration=4100;kind='blessing';id=gates[v.stage];
 }else if(v?.gateEntry){
  elapsed-=3200;duration=4200;id=gates[v.stage-1];
 }else return false;
 if(elapsed<0||elapsed>=duration)return false;
 const u=elapsed/duration,m=t?ease(u):.5;
 const {title,embers,wash}=ArcadeDraw;
 const opening=kind==='opening',dawn=kind==='dawn',fallen=kind==='loss',up=kind==='blessing';
 const heading=opening?'The stolen dawn':dawn?'Daybreak':fallen?'A light remains':up?g.options[a].name+' awakened':names[id];
 const line1=opening?'The Regent stole the sun. Four gates stand in our way.':dawn?'The bells ring again. The valley wakes.':fallen?'Your blessings endure. Return to the chapter gate.':up?'The road opens to '+names[id]+'.':legends[id];
 const label=opening?'PROLOGUE':dawn?'EPILOGUE':fallen?'THE ROAD TO MIDNIGHT':up?'CHAPTER '+(v.stage+1):id==='bat'||id==='mimic'?'SIDE ROOM':'GUARDIAN';
 rect(0,0,1080,640,ink);
 place(opening?'regent':dawn?'dawn':id,0,0,1080,640,1+.09*m);
 c.save();c.beginPath();c.rect(0,57,1080,479);c.clip();
 if(opening||dawn||fallen||up){
  pig=asset('heroA');sword=asset('rigid');
  if(pig&&sword){
   c.save();c.translate(551+90*m,-60);c.scale(.81,.81);
   hero(fallen?5:dawn?8:up?7:u<.46?0:1,270,762,.36);
   if(dawn||v.crowned)crown(245,252+4*sin(t*3));
   c.restore();
  }
  if(up){glow(595,332,84,relics[a]+'af');jewel(595,374-65*m,28,a)}
 }else portrait(id,t,u);
 rect(0,0,690,540,wash(0,0,690,0,'#0c1117f8','#10151acf','#10151a00'));
 embers(t);c.restore();
 rect(0,0,1080,59,'#11161a');rect(0,533,1080,107,'#11161a');
 line(0,58,1080,58,gold,2);line(0,534,1080,534,gold,2);
 text('THE ROAD TO MIDNIGHT',540,31,24,gold,780,title);
 const x=305-14*(1-m);
 text(label,x,198,21,mint,480,title);line(x-144,225,x+144,225,gold,1);
 text(heading,x-3,297,52,red,493,title);text(heading,x,294,52,paper,493,title);
 lines(line1,x,400,480,27,paper);
 const hint=opening?'Choose a path when the map appears':dawn?'The crown returns to its keeper':fallen?'Resume to try again':up?g.result.text:id==='bat'?'Reward  ·  One shared potion':id==='mimic'?'Reward  ·  A shield worth 24 HP':'Vote together  ·  1 Attack     2 Defend     3 Heal';
 text(hint,540,585,25,paper,996);
 rect(0,636,1080*u,4,mint);
 if(t){
  const close=1-ease(Math.min(u,1-u)*9);
  for(let i=0;i<18;i++){
   const w=Math.max(0,close*1230-(i*53%141));
   rect(0,i*36,w,37,ink);if(w>1)rect(w,i*36,4+i%3*2,34,i%2?mint:red);
  }
 }
 return true;
}

function stage(g,t,age){
 const id=g.boss.id,classic=id==='pumpkin',m=g.combat||{};
 pig=asset('heroA');p2=asset('heroB');sword=asset('rigid');
 const extra=['bat','mimic','regent'].indexOf(id);
 king=asset(extra>=0?'foes':classic?'king':id+'ink');
 sky=load(classic?'sky':'horizons');
 if(classic){mantle=asset('mantle');k2=asset('betweenK')}
 if(!pig||!p2||!king||!sword||!sky||classic&&(!mantle||!k2))return;
 const ask=g.phase==='question',done=g.phase==='completed'||g.campaign?.won,won=done&&g.result.success;
 const ms=ask?-1:Math.floor(age*18/1000)*1000/18;
 const time=Math.floor(t*18)/18;
 const ramp=(i,j)=>ease((ms-i)/(j-i)),arc=(i,j,h)=>ramp(i,j)-ramp(j,h);
 const pose=(initial,...steps)=>{for(let i=0;i<steps.length;i+=2)if(ms>=steps[i])initial=steps[i+1];return initial};
 let p=[0,0,1,0,2,0,0,1,0,0][Math.floor(time*3)%10],b=[0,0,1,2,1,0][Math.floor(time*2)%6];
 let X=995,Y=795,cx=249,foot=806+4*sin(time*pi),energy=.09+.04*sin(time*3);
 const angry=g.battle.enraged&&!won;
 if(angry)b=time%2.2<.35?9:8;
 const strike=m.action==='attack',block=m.action==='defend',heal=m.heal>0,hit=m.bossAction==='attack';
 let wide=-1;
 if(!ask){
  if(strike){
   p=pose(0,160,6,330,9,495,10,666,11,930,12,1090,13,1280,10,1440,0);
   cx+=-30*arc(200,400,670)+128*arc(420,670,1430);
   b=pose(b,780,6,1090,7,1560,b);X+=55*arc(780,935,1450);
  }
  if(block)p=pose(0,200,14,500,15,1360,16,2420,15,2710,14,2960,0);
  if(heal){p=pose(0,220,14,540,17,1030,1,1310,2,1510,0);energy+=.36*arc(100,610,1550)}
  if(won){
   b=pose(1,780,8,1190,9,1730,10,2360,11);
   Y+=79*ramp(2140,2700);
   p=pose(p,1720,7,2410,8,3290,7,3690,8);
  }else if(hit){
   if(ms>=1350&&ms<2630){
    if(classic)wide=pose(0,1550,1,1740,2,2100,1,2300,block?3:0);
    else b=pose(4,1600,3,1740,5,2220,block?6:4);
   }
   if(classic)X-=(block?246:454)*arc(1380,1780,2630);
   else X-=22*arc(1420,1780,2580);
   if(!block){
    p=pose(p,1650,3,1820,4,2210,5,2780,done?5:6,3120,done?5:0);
    cx-=72*arc(1770,2000,done?1e6:3060);
   }
   if(done){foot+=35*ramp(2100,2880);b=pose(b,2630,3,3500,4,3900,3)}
  }else if(ms>1300)b=m.bossAction==='heal'?2:m.bossAction==='charge'?3:1;
 }
 c.save();c.scale(1080/1672,366/636);c.beginPath();c.rect(0,148,1672,640);c.clip();
 if(classic)c.drawImage(sky,0,115,1672,700);
 else place(id,0,142,1672,651);
 air(time,angry?1:0);
 if(extra>=0){
  const hurt=won&&ms>710||strike&&ms>=680&&ms<1130;
  const lunging=hit&&ms>=1370&&ms<2300;
  const n=hurt?2:lunging?1:extra===0?Math.floor(time*3)%2:time%3<.45?1:0;
  const scale=[500,450,705][extra];
  const leap=hit?arc(1370,1740,2290):0;
  const x=X+[0,14,-62][extra]-leap*(extra===2?94:250);
  if(extra===1){
   c.fillStyle='#17233280';c.beginPath();c.ellipse(x+218,Y-43,158-55*leap,14,0,0,tau);c.fill();
  }
  const y=extra===2?Y-652:extra===0?Y-565+27*sin(time*4)+105*leap:Y-468-115*leap;
  creature(king,extra,n,x,y,scale);
 }else if(wide>=0)c.drawImage(mantle,wide%2*887,Math.floor(wide/2)*444,887,443,X,Y-675,1450,724);
 else sprite(king,b,X,Y-691+5*sin(time*3),2.05);
 if(t)glitch(time*12,angry?.2+.55*sin(time*4)**4:won?arc(850,1740,2540):0);
 const perks=g.campaign?.perks;
 if(perks?.some(Boolean)){
  const u=cx+42,v=foot-300;
  perks.forEach((count,i)=>{if(count){
   glow(u,v,260,relics[i]+'53');
   inkArc(u,v,220+i*21,time*.65+i*2,time*.65+i*2+1.8,7,relics[i],i);
  }});
 }
 hero(p,cx,foot,energy);
 if(g.campaign?.crowned)crown(cx,foot-488+4*sin(time*3));
 if(perks)perks.forEach((count,i)=>{if(count)jewel(cx-147+40*i,foot-96+5*sin(time*3+i),17,i)});
 if(strike&&ms>=440&&ms<965)slash((ms-440)/525);
 if(strike)burst(1115,555,(ms-680)/480,mint);
 if(heal&&ms<1590)for(let i=0;i<23;i++){
  const u=((ms+i*143)%1250)/1250;
  leaf(690-540*u+48*sin(i*u),451+134*sin(u*pi+i*.4)-u*98,u*4+i,23*sin(u*pi),i%2?mint:gold)
 }
 if(block&&ms>250&&ms<2800)guard(707-24*arc(1660,1780,2140),470,152*ramp(250,900)*(1-ramp(2210,2790)),time);
 if(hit&&ms>=1420&&ms<1910&&!classic)for(let j=0;j<18;j++){
  const u=clamp((ms-1420-j*6)/360);
  leaf(1130-(block?300:546)*u,448+sin(j*8)*72*u,j*.05,28*sin(u*pi),j%2?g.boss.tint:paper)
 }
 if(hit)burst(block?815:576,465,(ms-1750)/515,block?mint:gold);
 if(won)burst(1250,421,(ms-1600)/1350,gold);
 c.restore()
}
function hp(x,n,max,label,col){
 text(label.toUpperCase(),x+132,28,23,paper,260);
 text(n+' / '+max,x+362,28,22,paper,150);
 rect(x,52,438,15,'#494039');rect(x,52,438*n/max,15,col)
}
window.InkBattle=(g,p,t,age)=>{
 const v=g.campaign;
 if(cinema(g,t,age))return true;
 if(v&&v.scene!=='fight')return selection(g,t,age);
 if(v?.won&&g.phase==='completed'&&age>=3350)return ending(g,t,age);
 const ask=g.phase==='question',done=g.phase==='completed'||v?.won,m=g.combat||{},a=g.battle;
 rect(0,0,1080,640,ink);stage(g,t,age);
 const r=ms=>ask?1:ease((age-ms)/420);
 const party=Math.min(100,g.partyHp+((m.hit||0)*(1-r(1750)))-((m.heal||0)*(1-r(600))));
 const enemy=Math.min(g.bossMaxHp,g.bossHp+(m.damage||0)*(1-r(680))-(m.bossHeal||0)*(1-r(1350)));
 hp(18,Math.round(party),100,'Chat   /   Turn '+(v?.turn||g.round),'#399d96');
 hp(624,Math.round(enemy),g.bossMaxHp,g.boss.name,red);
 text('CROWD',540,22,23,paper,149);text('BOSS',540,52,31,paper,145);
 line(0,81,1080,81,paper,2);
 const cy=v?144:100;
 circle(540,cy,36,ink);circle(540,cy,33,paper,2);text(clock(g),540,cy+2,21,paper,61);
 let call=ask?(a.bossCharged?'Charged':a.bossGuard?'Guarded':a.enraged?'Enraged':''):
  age<1350?(m.action==='attack'?'−'+m.damage+' boss HP':m.action==='defend'?'Guard up':m.usedPotion?'+'+m.heal+' chat HP':m.action==='heal'&&a.potions?'Potion saved':'No action'):
  m.bossAction==='attack'?'−'+m.hit+' chat HP':m.bossAction==='heal'?'+'+m.bossHeal+' boss HP':m.bossAction==='defend'?'Boss guards':m.bossAction==='charge'?'Charging':'';
 if(done&&age>=2160)call=g.result.success?'Victory':'Defeat';
 if(call){rect(418,cy+54,244,47,ink);text(call.toUpperCase(),540,cy+79,26,done?gold:paper,230)}
 const count=Math.max(...g.moveCounts);
 [a.focus&&ask?'Power hit':'Attack','Defend',ask&&!a.potions?'Empty':'Heal'].forEach((name,i)=>{
  choice(10+i*360,452,340,i+1,name+'  '+g.moveCounts[i],ask?count>0&&g.moveCounts[i]===count:g.result.action===i)
 });
 const tip=a.bossCharged?'Defend now to soften the next hit':a.focus?'Power hit doubles damage':a.bossGuard?'Defend to charge a power hit':'Defend powers up your next attack';
 const result=done?(g.result.success?'Chat defeated '+g.boss.name+' in '+g.round+' turns!':g.boss.name+' won. Try defending before a power hit.'):(m.tied?'Tie broken • ':'')+(m.action==='attack'?'Dealt '+m.damage:m.action==='defend'?'Blocked '+m.shield:m.usedPotion?'Restored '+m.heal:m.action==='wait'?'Chat waited':a.potions?'Full health · Potion saved':'Out of potions')+'   •   '+(m.move||'')+(m.hit?'  −'+m.hit+' HP':m.bossHeal?'  +'+m.bossHeal+' HP':'');
 if(v){
  inventory(g,102);
  if(v.won&&age>2450&&v.mvp&&!v.minor){
   rect(345,310,390,54,'#10171ef5');
   text('MVP  ·  '+v.mvp.name+'  ·  '+v.mvp.points+' pts',540,337,23,gold,365);
  }
  footer(ask?'1 / 2 / 3   ·   '+v.tip:g.result.text);
  return;
 }
 footer(ask?'Type 1, 2 or 3   ·   '+tip+'   ·   '+a.potions+' potions':result)
};
window.InkBattle.replay=()=>{replayUntil=Date.now()+4200};
})();
