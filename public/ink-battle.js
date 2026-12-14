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
function hero(i,cx,foot,light,rail,gear){
 pig=asset("heroA");p2=asset("heroB");sword=asset("rigid");
 if(!pig||!p2||!sword)return;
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
 if(rail){
  const base=bot-10;
  const height=(rail-dy)/scale-base;
  if(height>0){
   c.save();c.translate(0,base);
   mask([98,-3,229,-3,243,105,83,105]);
   rect(82,-3,163,111,'#201713');
   // Continue the tunic under the existing belt, without stretching its buckle.
   c.drawImage(pig,ox+116,oy+331,31,29,82,0,163,108);
   rect(82,0,163,108,'#190f09aa');
   c.beginPath();c.moveTo(133,0);c.lineTo(121,43);c.lineTo(146,22);c.lineTo(152,99);c.lineTo(175,99);c.lineTo(166,0);c.fillStyle='#160e0cb0';c.fill();
   c.restore();
  }
 }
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
 if(gear){
  // Sockets inherit the rigid prop transform in every pose.
  const slots=[gear.edge||gear.perks[0],gear.ward||gear.mirror||gear.perks[1],gear.life||gear.perks[2]||gear.items>1||gear.campfire];
  slots.forEach((on,j)=>{if(on)seal(-14,-470-j*134,51,j)});
  if(gear.edge)glow(0,-688,338,'#ff80394d');
 }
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
const prints={forge:0,witch:1,fire:2,grave:3,imp:6,mirror:7,midnight:8};
function print(id,x,y,size,t,rail){
 const k=prints[id];
 if(k==null)return;
 const bob=sin(Math.floor(t*12)*.3);
 const sheet=asset('roads'),top=y+4*bob;
 if(sheet&&rail&&['forge','witch','grave','midnight'].includes(id)){
  // Extend only cropped portrait bases. The fire, mirror and imp have complete silhouettes.
  const cell=sheet.width/3,base=id==='forge'?372:381;
  const start=top+size*base/cell;
  if(start<rail){
   c.save();
   c.translate(x,start);c.scale(size/cell,size/cell);
   const depth=(rail-start)*cell/size+3;
   c.transform(1,0,-.14,-1,0,0);
   c.drawImage(sheet,k%3*cell,Math.floor(k/3)*cell+base-depth,cell,depth,0,-depth,cell,depth+2);
   c.restore();
  }
 }
 creature(sheet,Math.floor(k/3),k%3,x,top,size);
 if(id==='fire'||id==='forge')for(let j=0;j<9;j++){
  const u=(t*.62+j*.23)%1;
  leaf(x+size*(.5+.27*sin(7*j+u)),y+size*(.65-.54*u),j+t,6*sin(u*pi),j%2?red:gold)
 }
}
function rally(g,t){
 const v=g.campaign;
 place('regent',0,0,1080,640);rect(0,0,1080,640,'#10151ab8');
 c.save();c.translate(14,-82);c.scale(.67,.67);hero(g.answered>=v.need?7:5,254,798,.4,534/.67);c.restore();
 text('LAST STAND',704,131,59,paper,635,ArcadeDraw.title);
 text('Revive the hero with 50 HP',726,212,29,gold,496);
 const u=Math.min(1,g.answered/v.need);
 rect(458,274,490,17,ink);rect(458,274,u*490,17,mint);
 text(g.answered+' / '+v.need+' voices   ·   '+clock(g),704,337,35,mint,591);
 g.options.forEach((o,i)=>choice(10+i*360,452,340,i+1,o.name+'  '+g.moveCounts[i],false));
 footer(g.phase==='question'?'Type 1, 2 or 3 · Every voice counts':g.result.text)
}
function combatFX(g,t,ms,cx,foot){
 const v=g.campaign,m=g.combat||{};
 if(!v)return;
 if(v.ice||v.frost){
  const count=v.frost?95:18+v.ice*12;
  for(let j=0;j<count;j++){
   const y=150+(t*170+j*127)%638;
   leaf(((j*359+6000-t*250)%1680+1680)%1680,y,t+j,3+j%9,j%2?'#d7f5ffbb':'#91d7fcb0');
  }
  for(let j=0;j<v.ice*3;j++)leaf(63+j*71,769-j%3*10,-1.42,64,'#b4f5ffdd')
 }
 if(m.ultimate||v.won&&!v.minor||m.perfect){
  const u=clamp((ms-(m.perfect?1500:340))/1100);
  if(u>0&&u<1){
   const col=m.perfect?mint:gold;
   for(let j=0;j<5;j++)inkArc(1110,505,70+480*u+j*44,2.8+j*.25+u,5+j*.16+u,42*(1-u),col,j);
   burst(1160,483,u,col)
  }
 }
}
function flourish(g,t,age){
 const v=g.campaign,m=g.combat||{};
 if(!v||!t||g.phase==='question')return;
 const finish=v.won&&!v.minor,ultimate=m.ultimate;
 if(!finish&&!ultimate&&!m.perfect&&!v.shift)return;
 const start=m.perfect?1550:finish?930:ultimate?180:2450;
 const u=clamp((age-start)/(finish?2110:1450));
 if(!u||u>=1)return;
 const a=sin(pi*u),x=finish?788:ultimate?646:485;
 c.save();
 const rim=m.perfect?mint:v.shift?red:gold;
 for(let side of [-1,1]){
  c.save();c.translate(540,side>0?450:119);c.scale(1,side);
  c.fillStyle=ink;c.beginPath();c.moveTo(-540,0);
  for(let j=0;j<26;j++)c.lineTo(j*45-540,-a*(24+sin(j*13)*4));
  c.lineTo(540,0);c.fill();
  c.restore();
 }
 if(finish||ultimate){
  c.translate(x,278);c.rotate(-.51);
  for(let i=0;i<10;i++){
   const z=clamp(u*2-i*.05),len=900*sin(z*pi);
   const cy=18*i-86;
   c.beginPath();c.moveTo(-len,cy);c.lineTo(48,cy-4-i%4);
   c.lineTo(len*.6,cy);c.lineTo(69,cy+2);
   c.fillStyle=[mint,red,paper,gold][i%4];c.globalAlpha=a*.82;c.fill()
  }
 }
 c.restore();
}
function heraldry(v,t){
 if(v.phase===2&&v.stage===3&&!v.minor){
  for(let i=0;i<10;i++){
   const u=(i*.31+t*.38)%1;
   leaf(1070+i*53,690-480*u,t*1.5+i,17*sin(u*pi),i%2?'#ffa6ba':'#e44a6c')
  }
 }
 if(v.final){
  c.save();c.translate(1060,420);c.rotate(t*.075);c.globalAlpha=.7;
  circle(0,0,236,'#39262c80');circle(0,0,236,gold,4);
  for(let i=0;i<60;i++){
   line(0,-230,0,i%5?-220:-194,i%5?paper:gold,i%5?2:6);c.rotate(tau/60)
  }
  c.rotate(t*.95);line(0,35,0,-191,red,9);c.rotate(2);line(0,20,0,-119,gold,6);
  c.restore()
 }
}
function plate(x,y,w,h){
 c.save();c.translate(x,y);c.fillStyle='#101519ee';
 c.beginPath();for(const [a,b] of [[-8,0],[w-13,0],[w,8],[w-5,h-4],[w-23,h],[9,h],[0,h-6],[3,12]])c.lineTo(a,b);
 c.closePath();c.fill();line(5,1,w-12,1,'#c28a50',2);c.restore()
}
function signal(g,t,age){
 const v=g.campaign,m=g.combat||{},ask=g.phase==='question';
 const title=v.final?'MIDNIGHT':v.minor?'SIDE ROOM':('PHASE '+v.phase);
 const status=[({Frenzy:'Frenzy +5',Thorns:'Thorns −4',Ravenous:'Life drain'})[v.mutation],v.ice?'Ice '+v.ice+'/3':'',v.edge?'+'+v.edge+' ATK':'',v.life?'Revive':'',v.mirror?'×2':'',v.combo?'Chain '+v.combo:''].filter(Boolean);
 const call=!ask&&(m.ultimate?'CROWD ULTIMATE':m.perfect?'PERFECT BLOCK':m.shattered?'SHATTERED':m.critical?'CRITICAL':m.caught?'COUNTERED':v.shift?['CROWN ABLAZE','DEEP FREEZE','SUGAR RUSH','THE BELL TOLLS'][v.stage-1]:v.won?'VICTORY':'');
 if(call&&age>(v.shift&&!m.ultimate?1700:500)&&age<2890){
  plate(375,136,330,45);text(call,540,158,26,gold,315,ArcadeDraw.title)
 }
 if(!ask&&age<2800)return;
 if(ask){
  const imp=v.impHp>0;
  const threat=v.intent==='slam'?'HEAVY STRIKE':imp?'IMP  ·  '+v.impHp+' / '+v.impMax+' HP':v.intent==='summon'?'IMP INCOMING':v.intent==='charge'?'CHARGING':v.intent==='armour'?'ARMOUR SOON':v.intent==='heal'?'ENEMY HEALS':v.intent==='stun'?'STUNNED':g.battle.bossGuard?'ARMOURED':'ENEMY STRIKES';
  const action=v.advice||v.tip;
  plate(391,201,298,85);
  text(threat,540,225,23,imp||v.intent==='slam'?'#ff986b':gold,273,ArcadeDraw.title);
  text(action,540,260,22,paper,271);
 }
 plate(417,363,246,78);
 text(title+(status.length?' · '+status[0]:''),540,380,17,gold,232);
 text(v.ready&&ask?'ULTIMATE READY':'ULTIMATE  '+v.meter+'%',540,409,18,mint,202);
 for(let i=0;i<10;i++){
  rect(437+i*21,426,18,6,'#555355');rect(437+i*21,426,18*clamp((v.meter-i*10)/10),6,v.meter>=90?gold:mint)
 }
 if(status.length>1&&ask){rect(416,329,248,29,ink);text(status.slice(1).join(' · '),540,344,16,paper,235)}
}
function inventory(g,y){
 const v=g.campaign;
 rect(0,y-15,1080,31,'#11161df2');
 text(v.single?v.mode.toUpperCase():v.mode==='endless'?'WAVE '+(v.wave+1):v.mode.toUpperCase()+'  ·  '+v.stage+' / 4',104,y,18,gold,185);
 const fight=v.scene==='fight',items=v.before&&g.combat&&g.phase!=='question'?v.before:null;
 const quantity=items&&Date.now()-v.resolvedAt<620?items.potions:g.battle.potions;
 const ward=items&&Date.now()-v.resolvedAt<1750?items.ward:v.ward;
 text((fight?'':g.partyHp+' HP     ')+quantity+(quantity===1?' potion     ':' potions     ')+ward+' ward',378,y,19,paper,338);
 v.perks.forEach((n,i)=>{const x=614+i*157;jewel(x,y,10,i);text(['Ember','Iron','Bloom'][i]+' ×'+n,x+65,y,18,n?paper:'#b4a794',110)})
}
function procession(g,t,u){
 const v=g.campaign,id=gates[v.stage%4],m=t?ease(u):.5;
 place(gates[v.stage-1],0,0,1080,640,1+.09*m);
 c.save();c.globalAlpha=ease((u-.12)*1.6);place(id,0,0,1080,640,1.12-.12*m);c.restore();
 rect(0,0,1080,640,ArcadeDraw.wash(0,0,0,530,'#10161beb','#10161b44','#12191f22'));
 rect(0,467,1080,173,ink);
 for(let i=-1;i<9;i++){
  const x=i*172-(t?u*492%172:0);
  line(x,464,x+169,464,gold,4);
  line(x,472,x+166,472,'#693930',2);
  line(x+3,480,x-5,513,'#394349',4);
 }
 for(let i=0;i<4;i++){
  const x=185+i*235;
  if(i<3)line(x,180,x+235,180,'#ebdaac91');
  jewel(x,180,17,i<v.stage?1:0);
  text(names[gates[i]],x,219,20,i===v.stage%4?gold:paper,221)
 }
 jewel(185+235*(v.stage-1+m),180,23,2);
 const walk=asset('walk'),frame=t?Math.floor(u*47)%9:0;
 if(g.result.action>=0){
  const x=196+711*(t?u:.5),y=267-155*(1-ease(u*2));
  glow(x,y,86,relics[g.result.action]+'9a');seal(x,y,23,g.result.action);
  burst(x,y,(u-.5)*6,gold);
 }
 if(walk)creature(walk,Math.floor(frame/3),frame%3,70+711*(t?u:.5),219,252);
 text('BEYOND THE '+['ORCHARD','GLACIER','CITADEL','THRONE'][v.stage-1],540,73,41,paper,920,ArcadeDraw.title);
 text(g.result.text,540,529,30,gold,975);
 text('Next gate  ·  '+names[id],540,590,27,paper,935);
 ArcadeDraw.embers(t);
 return true
}
function honours(g,t){
 place('dawn',0,0,1080,640);rect(0,0,1080,640,'#101619cc');
 const v=g.campaign;
 text('THE ORDER OF MIDNIGHT',540,78,48,paper,990,ArcadeDraw.title);
 text(v.contributors+' participants    /    '+g.round+' turns',540,138,24,gold,865);
 v.honours.forEach(({title,name,value,ties},i)=>{
  const x=116+i*212;
  plate(x-96,192,192,310);
  circle(x,283,64,ink);circle(x,283,62,name?gold:'#554a3e',3);
  if(!name)jewel(x,283,25,i%3);
  text(title,x,383,21,i===4?gold:mint,175,ArcadeDraw.title);
  text(name||'Unclaimed',x,425,24,paper,179);
  if(name)text(value+' '+(value===1?['finish','block','HP healed','charge','point']:['finishes','blocks','HP healed','charges','points'])[i]+(ties?'  +'+ties+' tied':''),x,465,18,gold,179);
 });
 text(v.single?'Gate secured':'The valley remembers you',540,576,31,paper,912,ArcadeDraw.title);
 return true
}
function weather(id,t){
 const blue=id==='frost';
 for(let i=0;i<5;i++){
  const x=((i*427+t*(18+6*i))%2130)-210;
  c.save();c.translate(x,682+52*sin(t*.42+i));c.scale(1,.18);
  glow(0,0,610,blue?'#dbf6ff47':'#e3e3d534');c.restore();
 }
 if(id==='pumpkin'){
  c.save();c.translate(630,311);c.rotate(t*.21);line(0,4,0,-14,'#422b2594',2);c.rotate(2.51);line(0,0,0,-8,'#422b25bc',3);c.restore()
 }
}
// Cut-paper silhouettes with a dark keyline and a single chipped light edge.
function cut(d,paint,outline=0){
 const shape=new Path2D(d);
 if(outline){c.strokeStyle='#140f14';c.lineWidth=outline;c.lineJoin='round';c.stroke(shape)}
 c.fillStyle=paint;c.fill(shape);
}
function token(kind,x,y,k,t){
 c.save();c.translate(x,y);c.scale(k,k);
 const rune=['Ember','Iron','Bloom'].indexOf(kind);
 if(rune>=0){
  c.transform(1,0,.09*sin(6*t+x),1+.08*cos(t*7+x),0,0);
  glow(0,0,44,relics[rune]+'75');
  cut('M-2 24L-18 15 -22 1 -12 7 -14 -14 -7 -8 3 -32 7 -10 14 -16 12 1 21 -6 18 12Z',relics[rune],5);
  cut('M-4 20L-12 8 -5 11 1 -12 4 5 10 1 7 15Z',paper);
  cut('M-10 18L-18 5 -12 9 -14 3 -5 11 2 22Z','#1f283178');
 }else if(kind==='Rose'){
  cut('M-3 23L-7 6 -24 3 -30 -9 -9 -7 -2 -1 20 -12 26 -8 19 7 2 14Z','#468c77',5);
  cut('M-21 -7L-16 -21 3 -26 18 -19 22 -6 9 11 -8 14Z','#ad2831',5);
  cut('M-18 -7L-8 -18 11 -20 15 -11 4 3 -6 -5 5 -11 -1 -1 9 -13 -7 -12 -11 0 0 9 -14 3Z','#ff7956');
 }else if(kind==='Eye'){
  cut('M-30 1Q-6 -34 29 -3Q7 27 -20 9Z',paper,6);
  circle(0,-1,14,ink);circle(0,-1,11,mint);
  cut('M-4 -3L0 -13 4 2 -1 10Z',ink);circle(5,-6,3,paper);
 }else if(kind==='Thorn'){
  cut('M-11 27L-10 9 -29 1 -8 2 -4 -10 -12 -24 0 -18 13 -29 9 -7 26 -11 6 5 3 23Z','#568451',6);
  cut('M-9 26L2 -8 12 -26 5 -7 15 -8 2 0Z','#ccdc85');
 }else if(kind==='Ash'){
  cut('M-31 14L-19 5 -10 -16 2 -10 6 -21 20 2 29 14 -2 19Z','#606171',6);
  cut('M-28 14L-14 5 -10 -15 -2 -8 -10 -4 -7 4 6 1 5 -16 16 5 5 9 0 5 -10 12Z','#c7bbab');
  for(let i=0;i<5;i++)leaf(-16+i*7,9-6*(i%3),i,5,i%2?gold:red);
 }else{
  c.rotate(-.48);
  cut('M-5 -6L-7 32 5 30 6 -7Z','#9f482b',5);
  cut('M-6 0L-2 1 -4 29 -6 30Z',gold);
  cut('M-28 -25L-16 -28 -12 -24 21 -24 29 -18 27 0 15 4 -12 1 -25 4Z','#355267',6);
  cut('M-28 -25L-16 -28 -12 -24 21 -24 27 -19 -11 -19 -18 -11 -21 -17 -27 -12Z',paper);
  cut('M-24 3L-12 -9 2 -5 28 -17 27 0 17 4 -10 0Z','#1c2734');
  cut('M-8 -25L7 -25 6 1 -7 2Z',gold,2);jewel(0,-12,9,k>.88?0:1);
 }
 c.restore();
}
function workbench(q,v,t,age,counts,pick){
 const revealed=v.answer!=null,idx=pick;
 const show=revealed?idx:counts.indexOf(Math.max(...counts));
 const beat=revealed?ease((age-120)/400):0,hit=revealed?ease((age-590)/400):0;
 const forge=q.id==='forge',fire=q.id==='fire';
 if(forge){
  const [start,target]=q.clue.match(/\d+/g).map(Number);
  const [a,b]=q.options[show].split(' + ').map(Number);
  const heat=start+a*beat+b*hit;
  const x=457,w=520/(target+3);
  text('Heat '+Math.round(heat)+'    /    Target '+target,720,218,24,paper,582);
  glow(451+w*heat,251,72,'#ff663996');
  for(let i=0;i<target+3;i++){
   rect(x+w*i,244,w-3,19,i<heat?(i>=target?red:gold):'#46444a');
   if(i<heat)rect(x+w*i,244,w-3,4,paper);
  }
  const mark=x+w*target-2;
  line(mark,235,mark,271,mint,4);
  if(revealed){
   for(const start of [475,925])burst(mark,253,(age-start)/440,v.solved?gold:red);
   if(!v.solved&&age>978)cut('M692 237L721 251 712 257 749 274 727 255 732 248Z',ink);
  }
 }else if(fire){
  text(q.question,720,190,23,paper,606);
  q.clue.split(/\s+/).forEach((r,i)=>{
   const x=450+i*73+(i>=4?25:0);
   if(r==='?'&&!revealed)text('?',x,246,43,gold,49);
   else{
    const name=r==='?'?q.options[v.answer]:r;
    token(name,x,235,.68,t);text(name,x,266,17,r==='?'?mint:paper,70);
   }
  });
  line(717,211,717,274,gold,1);
 }else{
  text(q.question,720,196,23,paper,591);
  text(q.clue,720,242,30,paper,585);
 }
 for(let i=0;i<3;i++){
  const x=518+201*i,chosen=show===i&&(counts[i]||revealed);
  const col=revealed&&i===v.answer?mint:chosen?gold:'#ba976a';
  rect(x-91,290,182,82,'#29262a');
  line(x-91,290,x+91,290,col,2);
  text(i+1,x-69,330,29,col,30,ArcadeDraw.title);
  if(forge){
   c.save();c.translate(x+14,326);
   if(chosen)c.rotate(revealed?-.9*(sin(pi*beat)+sin(pi*hit)):.1*sin(t*5));
   token('hammer',0,0,.62+.028*q.options[i].split(' + ').reduce((n,b)=>n+Number(b),0),t);c.restore();
  }else if(fire)token(q.options[i],x+12,332,1.08,t);
  else q.options[i].split(' + ').forEach((item,j)=>token(item,x-20+j*65,333,.91,t));
 }
}

function trial(g,t,age){
 const {title,embers}=ArcadeDraw,v=g.campaign,q=v.trial,ask=g.phase==='question';
 const solved=v.answer!=null,room=v.rooms.find(r=>r.id===q.id);
 place(q.id,0,0,1080,640);rect(0,0,1080,640,'#11181d55');embers(t);
 c.save();c.beginPath();c.rect(0,80,1080,372);c.clip();
 if(v.solved&&age>=1020){
  c.scale(.52,.46);
  hero(age<1760?0:7,268,987,.35,985,age>1900?v:null);
  transfer(v,268,906,age);
 }else print(q.id,-12,86,400,t,453);
 c.restore();
 rect(0,0,1080,91,ink);
 text('ROOM TRIAL',121,33,23,gold,204,title);
 text(q.title,540,33,38,paper,594,title);
 text(clock(g),975,35,26,gold,157,title);inventory(g,75);
 plate(389,104,662,335);
 text(q.id==='fire'?'Remember the order':q.id==='forge'?'Pick the pair that hits the target':room.name,720,148,26,gold,596,title);
 workbench(q,v,t,age,g.moveCounts,g.result?.action);
 text(solved?'Answer '+(v.answer+1)+'   ·   '+q.options[v.answer]:'Prize   ·   '+room.reward,720,405,26,gold,609);
 rect(0,452,1080,188,ink);
 g.options.forEach(({name},i)=>{
  const selected=ask?g.moveCounts[i]>0&&g.moveCounts[i]===Math.max(...g.moveCounts):g.result.action===i;
  choice(10+i*360,452,340,i+1,name+'  ('+g.moveCounts[i]+')',selected);
  if(i===v.answer)rect(10+i*360,452,340,6,mint);
 });
 if(v.spotlight&&age>1250){
  plate(396,111,642,66);
  text(v.spotlight.play+'  ·  '+v.spotlight.name+(v.spotlight.allies?'  +'+v.spotlight.allies:''),718,144,25,mint,602);
 }
 footer(ask?'Vote 1, 2 or 3   ·   One try together   ·   Wrong answer loses the prize':g.result.text);
}
function selection(g,t,age){
 const {title,embers}=ArcadeDraw,v=g.campaign,up=v.scene==='upgrade',ask=g.phase==='question';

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
 const caps=up?['+4 attack damage','−3 incoming damage','+10 healing & recovery'].map((s,i)=>v.perks[i]>=5?'Max · Recover 20 HP':s):[...v.rooms.map(r=>r.reward),v.mutation||v.gate];
 for(let i=0;i<3;i++){
  const x=180+360*i,closed=!up&&v.cleared.includes(i),selected=!ask&&g.result.action===i;
  const lead=selected||ask&&!closed&&g.moveCounts[i]>0&&g.moveCounts[i]===Math.max(...g.moveCounts);
  const pulse=lead?1+.45*sin(t*6):0;
  if(lead)glow(x,281,205,'#61dcc7a8');
  c.save();c.beginPath();c.moveTo(x-145,434);c.lineTo(x-145,264);c.quadraticCurveTo(x-145,204,x,175);c.quadraticCurveTo(x+145,204,x+145,264);c.lineTo(x+145,434);c.closePath();
  c.fillStyle=ink;c.fill();c.strokeStyle=lead?mint:gold;c.lineWidth=5+3*pulse;c.stroke();c.clip();
  const room=v.rooms[i]?.id;
  place(up||i===2?gates[v.stage-1]:room,x-145,173,290,262);
  rect(x-145,174,290,262,'#0c13235c');
  const y=sin(t*2+i)*5;
  c.save();if(lead){c.translate(x,376);c.scale(1+.064*pulse,1+.064*pulse);c.translate(-x,-376);glow(x,278,141,'#ffbb5d88')}
  if(up){
   glow(x,303,125,relics[i]+'90');circle(x,303,78,'#12161ee6');circle(x,303,74,gold,3);
   inkArc(x,303,61,t+i,t+i+4,4,relics[i],i);jewel(x,302+y,46,i)
  }else if(i<2&&prints[room]!=null)print(room,x-99,186,198,t,388);
  else if(i<2)creature(asset('foes'),room==='bat'?0:1,room==='bat'?Math.floor(t*3)%2:Math.floor(t*.7)%2,x-101,185+y,202);
  else if(v.stage===4)creature(asset('foes'),2,0,x-135,183,270);
  else{
   const enemy=asset(['king','frostink','golemink'][v.stage-1]);
   if(enemy)sprite(enemy,lead&&t%2<.55?3:0,x-128,194+y,.83);
  }
  c.restore();if(closed)rect(x-145,164,290,277,'#10161ccf');
  rect(x-145,387,290,48,'#111619f5');text(closed?(v.failed?.includes(i)?'Prize missed':'✓ Collected'):!up&&v.locked[i]?'Need 16 HP':caps[i],x,411,23,closed?mint:paper,268);c.restore();
  choice(x-170,452,340,i+1,g.options[i].name+(closed?'':'  '+g.moveCounts[i]),selected||ask&&!closed&&g.moveCounts[i]>0&&g.moveCounts[i]===Math.max(...g.moveCounts));
 }
 footer(ask?(up?'Type 1, 2 or 3   ·   Your blessing lasts for the campaign':'Vote for a room   ·   1 or 2 for a challenge   ·   3 to face the boss'):g.result.text)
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
 c.save();c.translate(25,-22);c.scale(.68,.68);hero(8,245,778,.52,527/.68);crown(229,271+5*sin(t*3));c.restore();
 rect(440,65,605,411,'#12171cef');line(450,73,1036,73,gold,2);
 text('IV   /   IV',742,119,24,gold,540,title);
 text('Valley restored',742,182,47,paper,541,title);
 text('The Hollow Regent has fallen',742,240,25,mint,522);
 v.perks.forEach((_,i)=>jewel(667+75*i,305+5*sin(t*3+i),28,i));
 text('Crown of Midnight unlocked',742,375,28,gold,550);
 text(v.contributors+' contributors   ·   '+g.round+' turns',742,427,23,paper,530);
 rect(0,505,1080,135,ink);
 text((v.leaders||[]).slice(0,5).map(p=>p.name.slice(0,16)).join('   ·   '),540,544,22,mint,995);
 if(v.mvp)text('MVP   ·   '+v.mvp.name+(v.mvp.ties>1?' + '+(v.mvp.ties-1)+' tied':'')+'   ·   '+v.mvp.points+' points',540,598,28,paper,980);
 if(t)for(let j=0;j<54;j++)leaf((j*233+t*32)%1080,(j*73+t*(38+j%17))%520,t+j,8,j%2?gold:mint);
 return true;
}
// Four painted plates share the same registration and two-pixel bleed.
const locations={forge:5,fire:3,witch:2,grave:4,mirror:2,midnight:2,bat:0,mimic:1,regent:2,dawn:3,frost:4,golem:5};
const gates=['pumpkin','frost','golem','regent'];
const names={forge:'Blacksmith',fire:'Campfire',witch:'Witch’s Hut',grave:'The Ash Knight',mirror:'The Reflection',midnight:'Midnight',bat:'Belfry Bat',mimic:'Vault Mimic',regent:'The Hollow Regent',pumpkin:'The Pumpkin King',frost:'The Frost Wyrm',golem:'The Candy Golem'};
const legends={
 forge:'Hit the exact heat to earn the smith’s blessing.',
 fire:'Restore the missing rune to light the fire.',
 witch:'Find the right brew. Only a winning bargain costs blood.',
 grave:'Take the knight’s sigil and death must spare you once.',
 mirror:'Your shadow remembers your last move.',
 midnight:'The clock strikes twelve. Every blow grows stronger.',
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
 if(['grave','mirror','midnight'].includes(id)){
  const shouting=u>=.26&&u<.75;
  creature(asset(id==='grave'?'roads':'awaken'),id==='midnight'?0:1,shouting?1:0,646-62*ease(u*2),102,477);return;
 }
 if(prints[id]!=null){print(id,646-62*ease(u*2),77,477,t,534);return}
 const row=['bat','mimic','regent'].indexOf(id);
 const im=asset(row<0?id==='pumpkin'?'king':id+'ink':'foes');
 if(!im)return;
 const x=650-74*ease(u*2.4),bob=sin(t*2)*6;
 const roaring=u>=.26&&u<.75;
 if(row<0)sprite(im,roaring?5:1,x,56+bob,1.65);
 else if(!row)creature(im,0,roaring?1:0,x-15,111+bob*3,430);
 else if(row===1)creature(im,1,roaring?1:0,x-4,85+bob,445);
 else creature(im,2,roaring?1:0,x,55+bob,542);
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
  if(v&&!v.single)kind='opening';
 }else if(g.phase==='completed'){
  if(!v||v.single)return false;
  elapsed-=2600;duration=3800;kind=v.lost?'loss':'dawn';
 }else if(v?.falseDawn){
  if(elapsed<2450)return false;
  elapsed-=2450;duration=4750;id='midnight';
 }else if(v?.gateEntry&&v.scene==='map'&&elapsed>=5100){
  elapsed-=5100;duration=4200;id=gates[v.stage-1];
 }else if(v?.scene==='map'&&a>=0){
  elapsed-=850;duration=4150;id=v.rooms[a]?.id||id;
 }else if(v?.scene==='upgrade'&&a>=0){
  elapsed-=900;duration=4100;kind='blessing';id=gates[v.stage%4];
 }else if(v?.gateEntry){
  elapsed-=3200;duration=4200;id=gates[v.stage-1];
 }else return false;
 if(elapsed<0||elapsed>=duration)return false;
 const u=elapsed/duration,m=t?ease(u):.5;
 if(kind==='blessing')return procession(g,t,u);
 const {title,embers,wash}=ArcadeDraw;
 const opening=kind==='opening',dawn=kind==='dawn',fallen=kind==='loss',up=kind==='blessing';
 const heading=opening?'The stolen dawn':dawn?'Daybreak':fallen?'A light remains':up?g.options[a].name+' awakened':names[id];
 const line1=opening?'The Regent stole the sun. Four gates stand in our way.':dawn?'The bells ring again. The valley wakes.':fallen?(['nightmare','endless'].includes(v.mode)?'The road begins again at the first gate.':'Your blessings endure. Return to the chapter gate.'):up?'The road opens to '+names[id]+'.':legends[id];
 const label=opening?'PROLOGUE':dawn?'EPILOGUE':fallen?'THE ROAD TO MIDNIGHT':up?'CHAPTER '+(v.stage+1):['fire','forge','witch'].includes(id)?'ROOM TRIAL':['grave','mirror','bat','mimic'].includes(id)?'SIDE ROOM':'GUARDIAN';
 rect(0,0,1080,640,ink);
 place(opening?'regent':dawn?'dawn':id,0,0,1080,640,1+.09*m);
 c.save();c.beginPath();c.rect(0,57,1080,479);c.clip();
 if(opening||dawn||fallen||up){
  c.save();c.translate(551+90*m,-60);c.scale(.81,.81);
  hero(fallen?5:dawn?8:up?7:u<.46?0:1,270,762,.36);
  if(dawn||v.crowned)crown(245,252+4*sin(t*3));
  c.restore();
  if(up){glow(595,332,84,relics[a]+'af');jewel(595,374-65*m,28,a)}
 }else{entrance(id,t,u);portrait(id,t,u)}
 rect(0,0,690,540,wash(0,0,690,0,'#0c1117f8','#10151acf','#10151a00'));
 embers(t);c.restore();
 rect(0,0,1080,59,'#11161a');rect(0,533,1080,107,'#11161a');
 line(0,58,1080,58,gold,2);line(0,534,1080,534,gold,2);
 text('THE ROAD TO MIDNIGHT',540,31,24,gold,780,title);
 const x=305-14*(1-m);
 text(label,x,198,21,mint,480,title);line(x-144,225,x+144,225,gold,1);
 text(heading,x-3,297,52,red,493,title);text(heading,x,294,52,paper,493,title);
 lines(line1,x,400,480,27,paper);
 const hint=v?.rooms?.find(room=>room.id===id)?.reward||(opening?'Choose a path when the map appears':dawn?'The crown returns to its keeper':fallen?'Resume to try again':up?g.result.text:id==='bat'?'Reward  ·  One shared potion':id==='mimic'?'Reward  ·  A shield worth 24 HP':'Vote together  ·  1 Attack     2 Defend     3 Heal');
 const tactic={pumpkin:'1  Break the imp before its fire burns chat',frost:'2  Reflect the breath   ·   1  Break the ice',golem:'2  Charge up   ·   1  Shatter the shell for ward',regent:'Change moves to steal time and charge your ultimate',midnight:'Each strike hits harder   ·   Finish before midnight'};
 if(v?.scene==='map'&&v.spotlight&&u<.43)spotlight(v,585);
 else text(!opening&&!fallen&&!dawn&&tactic[id]||hint,540,585,25,paper,996);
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

// Fill just the overscan below a painted hem. The highest bob can
// otherwise expose a few pixels of sky directly above the vote rail.
function hem(sheet,sx,sy,cell,x,y,size,row){
 const k=size/cell,from=y+row*k;
 if(from<788)c.drawImage(sheet,sx,sy+row-3,cell,3,x,from-1,size,789-from);
}
// Complete clipped horn tips behind the original silhouettes.
function tip(sheet,sx,sy,cell,x,y,size,edge,top,height,reach){
 const k=size/cell;
 if(x+edge*k>=1677)return;
 c.save();c.translate(x+(edge-6)*k,y+top*k);c.scale(k,k);
 mask([-1,0,reach*.72,height*.28,reach,height*.65,reach*.63,height*1.04,-1,height]);
 c.transform(-1,-.12,0,1,0,0);
 c.drawImage(sheet,sx+edge-17,sy+top,11,height,-reach,0,reach+1,height);
 c.restore();
}
// The last few pixels of a cut edge contain green-screen fringe.
// Continue the paint from just inside it, leaving the silhouette above intact.
function drawExtended(sheet,sx,sy,cell,x,y,size,edge,top,bottom,kind){
 const k=size/cell;
 c.drawImage(sheet,sx,sy,cell,cell,x,y,size,size);
 if(!edge||x+edge*k>1680||y+top*k>=788)return;
 const rock=kind==='golem',ice=kind==='frost';
 const seam=edge-4,h=bottom-top;
 const shape=rock?
  [-1,0,21,1,41,17,39,24,65,34,88,57,84,72,123,79,163,136,220,147]:
  ice?[-1,0,65,-17,32,5,103,-12,64,22,184,-5,98,45,216,58]:
  [-1,0,31,-6,77,-13,47,5,128,-4,81,20,173,10,129,38,232,42];
 c.save();c.translate(x+seam*k,y+top*k);c.scale(k,k);
 mask([...shape,234,h+65,-1,h+65]);
 c.transform(-1,rock?-.39:.16,0,1,0,0);
 const band=rock?25:61;
 // Keep the highlights near the seam, then taper the outer folds.
 const reach=rock?84:145;
 c.drawImage(sheet,sx+seam-band,sy+top,band,h,-reach,-.5,reach+1,h+.5);
 c.drawImage(sheet,sx+seam-band,sy+bottom-6,band,5,-reach,h-1,reach+1,88);
 if(seam+reach<(1672-x)/k){
  c.translate(-reach+1,0);
  c.transform(-1,rock?.25:-.22,0,1,0,0);
  c.drawImage(sheet,sx+seam-band,sy+top,band,h,0,-.5,146,h+.5);
  c.drawImage(sheet,sx+seam-band,sy+bottom-6,band,5,0,h-1,146,88);
 }
 c.restore();
}
function charging(m,ms){
 return m.bossAction==='charge'&&ms>=1440&&ms<2470;
}
function ruin(g,t,ms,X,Y){
 const v=g.campaign;
 if(!v||v.minor)return false;
 const dead=v.won||v.falseDawn,m=g.combat||{};
 const row=gates.indexOf(g.boss.id),sheet=asset('ruin');
 if(row<0||!sheet)return false;
 const dying=dead&&ms>=680,hit=m.bossAction==='attack'&&!(m.perfect&&m.impBefore)&&ms>1430&&ms<2190,rise=v.shift&&ms>=1850;
 if(!dying&&!rise&&!(v.phase===2&&row!==0)&&!hit&&!charging(m,ms))return false;
 if(v.final&&!dying)return false;
 const recoil=m.damage>0&&ms>665&&ms<1250;
 const n=dying?(ms<1350?2:3):recoil?2:hit||charging(m,ms)||rise&&ms<3850||t&&t%6<.48?1:0;
 const drop=dying?ease((ms-1350)/940):0;
 const lunge=hit?ease((ms-1430)/270)-ease((ms-1870)/320):0;
 const y=Y-676+7*sin(t*3)+drop*380;
 const x=X-98-lunge*(m.action==='defend'?220:426);
 c.save();c.globalAlpha=1-drop*.77;
 const cell=sheet.width/4;
 const [edge,top,bottom]=[
  [[282,174,281],[290,174,282],[292,235,278],[294,223,281]],
  [[283,170,274],[292,160,273],[0,0,0],[294,219,272]],
  [[281,132,273],[292,127,273],[290,159,272],[294,137,273]],
  [[0,0,0],[294,159,270],[292,223,271],[294,219,270]]
 ][row][n];
 if(row===1&&n===2)hem(sheet,n*cell,row*cell,cell,x,y,780,254);
 drawExtended(sheet,n*cell,row*cell,cell,x,y,780,edge,top,bottom,g.boss.id);
 if(row===2&&(n===0||n===2))tip(sheet,n*cell,row*cell,cell,x,y,780,n===0?283:291,n===0?51:84,42,14);
 if(row===3&&n===2)tip(sheet,n*cell,row*cell,cell,x,y,780,292,34,41,19);
 c.restore();
 if(dying||rise){
  const u=clamp((ms-(dying?920:1800))/1450);
  for(let j=0;j<38;j++){
   const dx=sin(j*73)*u*377;
   leaf(1200+dx,465+u*(j%2?1:-1)*(160+j*8)+drop*95,j+u*8,29*sin(pi*u),j%3?g.boss.tint:gold)
  }
 }
 return true;
}
function seal(x,y,r,n){
 circle(x,y,r+3,ink);circle(x,y,r,gold);circle(x,y,r-3,'#372328');
 jewel(x,y,r*.81,n);
}
function transfer(v,x,y,age){
 const u=ease((age-1030)/880),n={forge:0,witch:0,fire:2,grave:2,bat:2,mimic:1,mirror:1}[v.prize];
 if(n==null||age<1030||age>2480)return;
 const dx=x+(1230-x)*(1-u),dy=y-(y-420)*(1-u)-205*sin(pi*u);
 glow(dx,dy,143,relics[n]+'bf');seal(dx,dy,30+23*(1-u),n);
 burst(x,y,(age-1910)/550,relics[n]);
}
function spotlight(v,y){
 const {name,play,allies}=v.spotlight;
 plate(318,y-26,444,54);
 text(play+'  ·  '+name+(allies?'  +'+allies:''),540,y,23,gold,406);
}
function smoke(ms,start,reverse){
 const u=(ms-start)/740;
 if(u<0||u>1)return;
 c.save();c.globalAlpha=sin(pi*u);
 for(let j=0;j<32;j++){
  const a=j*2.4,d=(90+j%7*37)*(reverse?1.25-u:.25+u);
  const x=1280+cos(a)*d,y=519+sin(a)*d-127*u;
  c.save();c.translate(x,y);c.rotate(a+.5*u);c.scale(.63+j%4*.16,.8);
  cut('M-119 0L-78 -15 -55 -48 17 -60 54 -36 116 -30 95 0 40 10 9 59 -73 42Z',j%3?'#171d24':'#293741');
  cut('M-103 0L-55 -48 16 -60 -42 -32Z',j%5?'#415257':red);
  c.restore();
 }
 c.restore();
}
function entrance(id,t,u){
 const heavy=sin(u*pi);
 if(id==='pumpkin'){
  glow(836,358,390,'#ff682078');
  for(let i=0;i<37;i++)leaf(590+i*13+sin(i+t)*34,562-(i*79+t*134)%540,t+i,9*heavy,i%2?gold:red);
 }else if(id==='frost'||id==='golem'){
  for(let i=0;i<18;i++){
   const x=498+35*i,h=(28+(i*73)%165)*heavy;
   c.save();c.translate(x,540);c.scale(1,h/100);
   cut('M-25 0L-12 -63 21 -100 27 -35 9 8Z',id==='frost'?'#2f778c':'#96234c',4);
   cut('M-19 0L-12 -63 21 -100 2 -43Z',id==='frost'?'#a1e8ef':'#ff698e');
   c.restore();
  }
 }else if(id==='regent'||id==='midnight'){
  c.save();c.translate(807,304);c.rotate(-u*1.2);circle(0,0,233,'#161217ac');
  for(let i=0;i<60;i++){line(0,233,0,i%5?218:195,gold,i%5?2:6);c.rotate(tau/60)}
  c.rotate(-u*6);line(0,0,0,212,red,8);c.restore();
 }
}
function stage(g,t,age){
 const id=g.boss.id,v=g.campaign,m=g.combat||{};
 const awakened=id==='pumpkin'&&v?.phase>=2;
 const special=awakened||id==='grave'||id==='mirror'||v?.final;
 const classic=id==='pumpkin'&&!special;
 pig=asset('heroA');p2=asset('heroB');sword=asset('rigid');
 const extra=['bat','mimic','regent'].indexOf(id);
 king=asset(special?(id==='grave'?'roads':'awaken'):extra>=0?'foes':classic?'king':id+'ink');
 sky=load(id==='pumpkin'?'sky':'horizons');
 if(classic){mantle=asset('mantle');k2=asset('betweenK')}
 if(!pig||!p2||!king||!sword||!sky||classic&&(!mantle||!k2))return;
 const ask=g.phase==='question',done=g.phase==='completed'||g.campaign?.won,won=done&&g.result.success;
 const freeze=age>690&&age<1160?Math.min(age-690,105)*(1-ease((age-905)/255)):0;
 const ms=ask?-1:Math.floor((age-(m.damage?freeze:0))*18/1000)*1000/18;
 const time=Math.floor(t*18)/18;
 const ramp=(i,j)=>ease((ms-i)/(j-i)),arc=(i,j,h)=>ramp(i,j)-ramp(j,h);
 const pose=(initial,...steps)=>{for(let i=0;i<steps.length;i+=2)if(ms>=steps[i])initial=steps[i+1];return initial};
 let p=[0,0,1,0,2,0,0,1,0,0][Math.floor(time*3)%10],b=[0,0,1,2,1,0][Math.floor(time*2)%6];
 let X=995,Y=795,cx=249+6*sin(time*2),foot=806+6*sin(time*pi),energy=.09+.04*sin(time*3);
 const angry=g.battle.enraged&&!won;
 if(angry)b=time%2.2<.35?9:8;
 const strike=m.action==='attack',block=m.action==='defend',heal=m.heal>0,hit=m.bossAction==='attack';
 let wide=-1;
 if(!ask){
  if(strike){
   p=pose(0,160,6,330,9,495,10,666,11,930,12,1090,13,1280,10,1440,0);
   cx+=-30*arc(200,400,670)+128*arc(420,670,1430);
   if(!m.impBefore){b=pose(b,780,6,1090,7,1560,b);X+=55*arc(780,935,1450)}
  }
  if(block)p=pose(0,200,14,500,15,1360,16,2420,15,2710,14,2960,0);
  if(heal){p=pose(0,220,14,540,17,1030,1,1310,2,1510,0);energy+=.36*arc(100,610,1550)}
  if(won){
   b=pose(1,780,8,1190,9,1730,10,2360,11);
   Y+=79*ramp(2140,2700);
   p=pose(p,1720,7,2410,8,3290,7,3690,8);
  }else if(hit){
   if(!(m.perfect&&m.impBefore)&&ms>=1350&&ms<2630){
    if(classic)wide=pose(0,1550,1,1740,2,2100,1,2300,block?3:0);
    else b=pose(4,1600,3,1740,5,2220,block?6:4);
   }
   X+=62*arc(1010,1380,1640)-42*arc(1470,1760,2510);
   if(!block){
    p=pose(p,1650,3,1820,4,2210,5,2780,done?5:6,3120,done?5:0);
    cx-=72*arc(1770,2000,done?1e6:3060);
   }
   if(done){foot+=35*ramp(2100,2880);b=pose(b,2630,3,3500,4,3900,3)}
  }else if(ms>1300)b=m.bossAction==='heal'?2:m.bossAction==='charge'?3:1;
 }
 c.save();c.scale(1080/1672,366/636);c.beginPath();c.rect(0,148,1672,640);c.clip();
 // Shake the scenery only. Portrait bases stay pinned to the vote rail.
 const impact=Math.max(0,strike?1-Math.abs(ms-720)/320:0,hit?1-Math.abs(ms-1775)/265:0);
 const drift=12*sin(time*.29)+12*impact*sin(ms*.037);
 if(id==='pumpkin')c.drawImage(sky,drift-14,115,1700,700);
 else place(id,drift-14,142,1700,651);
 weather(id,time);
 air(time,angry?1:0);
 if(v)heraldry(v,time);
 if(m.summoned)X+=62*arc(1160,1555,1950);
 if(m.impBefore&&!m.impHp)X+=78*arc(300,710,1140);
 // Replace the guardian in the same render pass, including the impact frame.
 const imp=ask?v?.impHp:ms<(m.perfect?1720:680)?m.impBefore:m.summoned&&ms<1550?0:m.impHp;
 if(imp){
  const leap=hit?arc(1390,1720,2310):0;
  const x=1265-282*leap+(m.impDamage?58*arc(680,820,1210):0);
  const y=523+13*sin(time*4)-47*leap+(m.summoned?70*(1-ramp(1550,1840)):0);
  glow(x,y,278,'#ff79299c');
  print('imp',x-231,y-231,462,time);
  rect(1112,221,306,24,ink);rect(1116,225,298*imp/v.impMax,16,gold);
 }else if(ruin(g,time,ms,X,Y)){
  if(v.shift&&t)glitch(time*8,.4);
 }else if(special){
  const hitFrame=hit&&!(m.perfect&&m.impBefore)&&ms>=1390&&ms<2400,stagger=won||strike&&!m.impBefore&&ms>=680&&ms<1300;
  const row=awakened?2:v.final?0:1;
  const leap=hit&&!(m.perfect&&m.impBefore)?arc(1320,1730,2490):0;
  const n=stagger?2:hitFrame||charging(m,ms)?1:0,x=X-60-leap*295,y=Y-662+5*sin(time*3);
  if(id==='mirror'&&n===1)hem(king,418,row*418,418,x,y,723,374);
  if(v.final&&n===0)hem(king,0,0,418,x,y,723,359);
  if(awakened&&n===1)drawExtended(king,418,836,418,x,y,723,397,325,366,id);
  else creature(king,row,n,x,y,723);
  if(id==='grave'&&n===1){
   const k=723/418;
   c.save();c.translate(x+389*k,y+339*k);c.scale(k,k);
   mask([-1,0,22,11,31,45,16,60,-1,59]);
   c.transform(-1,-.45,0,1,0,0);
   c.drawImage(king,783,757,24,50,-33,0,34,50);c.restore();
  }
 }else if(extra>=0){
  const hurt=won&&ms>710||strike&&!m.impBefore&&ms>=680&&ms<1130;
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
 else{
  const y=Y-691+5*sin(time*3);
  if(id==='golem'&&X+339*2.05<1672)drawExtended(king,b%4*362,Math.floor(b/4)*362,362,Math.round(X),Math.round(y),362*2.05,339,170,334,id);
  else sprite(king,b,X,y,2.05);
 }
 if(t&&!imp)glitch(time*12,angry?.2+.55*sin(time*4)**4:won?arc(850,1740,2540):0);
 const perks=g.campaign?.perks;
 if(perks?.some(Boolean)){
  const u=cx+42,v=foot-300;
  perks.forEach((count,i)=>{if(count){
   glow(u,v,260,relics[i]+'53');
   inkArc(u,v,220+i*21,time*.65+i*2,time*.65+i*2+1.8,7,relics[i],i);
  }});
 }
 if(m.summoned)smoke(ms,1200,false);
 if(m.impBefore&&!m.impHp)smoke(ms,m.perfect?1400:390,true);
 if(impact>0)for(let j=0;j<19;j++){
  const u=1-impact;
  leaf(80+j*82,786-u*(70+j%5*37),j+u,18*impact,j%2?gold:'#543835');
 }
 if(m.impDamage)burst(m.perfect?985:1250,m.perfect?475:534,(ms-(m.perfect?1720:680))/570,gold);
 hero(p,cx,foot,v?.ready?.9:energy,undefined,v);
 if(v?.prize)transfer(v,cx,foot-83,ms);
 combatFX(g,time,ms,cx,foot);
 if(g.campaign?.crowned)crown(cx,foot-488+4*sin(time*3));
 if(strike&&ms>=440&&ms<965)slash((ms-440)/525);
 if(strike&&!m.impDamage)burst(1115,555,(ms-680)/480,mint);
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
 if(v?.honours&&v.won&&age>=9800)return honours(g,t);
 if(v?.falseDawn&&age<2450){rect(0,0,1080,640,ink);stage(g,t,age);rect(0,0,1080,640,'rgba(7,12,15,'+(.12+.8*ease((age-1020)/1390))+')');if(age>1370)text('THE REGENT FALLS',540,300,56,paper,900,ArcadeDraw.title);return true}
 if(cinema(g,t,age))return true;
 if(v?.single&&g.phase==='completed'&&age>3500&&v.won){
  place('dawn',0,0,1080,640);rect(0,0,1080,640,'#11151a77');
  c.save();c.scale(.72,.72);hero(8,260,755,.5,640/.72);c.restore();
  text('VICTORY',738,198,75,gold,515,ArcadeDraw.title);
  text(g.boss.name+' defeated',738,292,33,paper,538);
  text(v.contributors+' voices    ·    '+g.round+' turns',738,380,27,mint,509);
  footer('MVP  ·  '+(v.mvp?.name||'Chat')+'  ·  '+(v.mvp?.points||0)+' points');return true;
 }
 if(v?.lost&&g.phase==='completed'&&age>6400){
  place('regent',0,0,1080,640);rect(0,0,1080,640,'#0b1119c9');
  text(v.mode==='endless'?'ENDLESS  ·  BEST RUNS':'THE VALLEY FALLS',540,109,47,gold,960,ArcadeDraw.title);
  (v.records||v.leaders||[]).forEach((p,i)=>text((i+1)+'   '+p.name+'   ·   '+(p.wave!=null?p.wave+' gates  ·  ':'')+p.points+' pts',540,201+60*i,29,i?paper:mint,906));
  footer(g.result.text);return true;
 }
 if(v?.scene==='rally'&&g.phase!=='completed')return rally(g,t);
 if(v?.scene==='trial')return trial(g,t,age);
 if(v&&v.scene!=='fight'&&v.scene!=='rally')return selection(g,t,age);
 if(v?.won&&!v.single&&g.phase==='completed'&&age>=3350)return ending(g,t,age);
 const ask=g.phase==='question',done=g.phase==='completed'||v?.won,m=g.combat||{},a=g.battle;
 rect(0,0,1080,640,ink);stage(g,t,age);
 const r=ms=>ask?1:ease((age-ms)/420);
 const party=Math.min(100,g.partyHp+((m.hit||0)*(1-r(1750)))-((m.heal||0)*(1-r(600))));
 const enemy=Math.min(g.bossMaxHp,g.bossHp+(m.damage||0)*(1-r(680))-(m.bossHeal||0)*(1-r(1350)));
 hp(18,Math.round(party),100,'Chat   /   Turn '+(v?.turn||g.round),'#399d96');
 hp(624,Math.round(enemy),g.bossMaxHp,g.boss.name,red);
 text('CROWD',540,22,23,paper,149);text('BOSS',540,52,31,paper,145);
 line(0,81,1080,81,paper,2);
 const cy=v?151:100;
 if(ask){circle(540,cy,36,ink);circle(540,cy,33,paper,2);text(clock(g),540,cy+2,21,paper,61)}
 let call=ask?(a.bossCharged?'Charged':a.bossGuard?'Guarded':a.enraged?'Enraged':''):
  age<1350?(m.action==='attack'?'−'+m.damage+' boss HP':m.action==='defend'?'Guard up':m.usedPotion?'+'+m.heal+' chat HP':m.action==='heal'&&a.potions?'Potion saved':'No action'):
  m.bossAction==='attack'?'−'+m.hit+' chat HP':m.bossAction==='heal'?'+'+m.bossHeal+' boss HP':m.bossAction==='defend'?'Boss guards':m.bossAction==='charge'?'Charging':'';
 if(done&&age>=2160)call=g.result.success?'Victory':'Defeat';
 if(!ask&&m.impDamage&&!m.perfect&&age<1400)call=age<723?'Targeting imp':m.impHp?'Imp −'+m.impDamage+' HP':'Imp defeated';
 if(!ask&&m.summoned&&age>=1555)call='Imp shields boss';
 if(call&&!(v&&ask)&&!(v&&age>500&&age<2890&&!ask&&(m.perfect||m.caught||m.ultimate||m.shattered||m.critical||v.shift||v.won))){
  const y=cy+10,x=540;
  rect(x-116,y-21,232,42,ink);text(call.toUpperCase(),x,y,24,done?gold:paper,222)
 }
 const count=Math.max(...g.moveCounts);
 [ask&&v?.impHp?'Hit imp':v?.ready?'Unleash':a.focus&&ask?'Power hit':'Attack','Defend',ask&&!a.potions?'Empty':'Heal'].forEach((name,i)=>{
  choice(10+i*360,452,340,i+1,name+'  '+g.moveCounts[i],ask?count>0&&g.moveCounts[i]===count:g.result.action===i)
 });
 const tip=a.bossCharged?'Defend now to soften the next hit':a.focus?'Power hit doubles damage':a.bossGuard?'Defend to charge a power hit':'Defend powers up your next attack';
 const result=done?(g.result.success?'Chat defeated '+g.boss.name+' in '+g.round+' turns!':g.boss.name+' won. Try defending before a power hit.'):(m.tied?'Tie broken • ':'')+(m.action==='attack'?'Dealt '+m.damage:m.action==='defend'?'Blocked '+m.shield:m.usedPotion?'Restored '+m.heal:m.action==='wait'?'Chat waited':a.potions?'Full health · Potion saved':'Out of potions')+'   •   '+(m.move||'')+(m.hit?'  −'+m.hit+' HP':m.bossHeal?'  +'+m.bossHeal+' HP':'');
 if(v){
  inventory(g,102);
  c.save();c.beginPath();c.rect(0,118,1080,332);c.clip();
  flourish(g,t,age);c.restore();signal(g,t,age);
  if(v.spotlight&&age>2050&&age<3160)spotlight(v,310);
  else if(v.won&&age>3160&&v.mvp&&!v.minor){
   rect(345,310,390,54,'#10171ef5');
   text('MVP  ·  '+v.mvp.name+'  ·  '+v.mvp.points+' pts',540,337,23,gold,365);
  }
  const hint=v.impHp&&v.stage!==1&&v.intent!=='slam'?'Boss protected · '+(v.meter===100?'Ultimate saved':'Hit the imp first'):v.tip;
  const summary=m.impDamage&&age<(m.perfect?1723:723)?'The imp shields '+g.boss.name:m.summoned&&age<1556?'A substitute is coming':g.result?.text;
  footer(ask?'Type 1, 2 or 3 in chat   ·   '+hint:summary);
  return;
 }
 footer(ask?'Type 1, 2 or 3   ·   '+tip+'   ·   '+a.potions+' potions':result)
};
// Start the next encounter's downloads while this one is visible.
// Only wait for artwork used by this scene, so an unrelated file cannot stall it.
let warmed=false;
window.InkBattle.ready=g=>{
 const v=g.campaign,id=g.boss.id;
 const main=id==='pumpkin'?'king':id==='frost'||id==='golem'?id+'ink':
  id==='grave'?'roads':id==='mirror'?'awaken':'foes';
 const required=['heroA','rigid','horizons',main];
 if(id==='pumpkin')required.push('sky');
 if(v?.scene==='trial')required.push('roads','heroB');
 else if(v?.scene==='map')required.push('roads','foes','awaken');
 else if(v?.scene==='upgrade')required.push('walk');
 else{
  required.push('heroB');
  if(!v?.minor)required.push('ruin');
  if(id==='pumpkin')required.push('mantle','betweenK','awaken','roads');
  if(id==='regent')required.push('awaken','roads');
 }
 const ready=required.map(name=>load(name)).every(Boolean);
 if(!warmed){
  warmed=true;
  for(const name of ['sky','heroB','king','awaken','ruin','foes','roads','mantle','betweenK','walk','frostink','golemink'])load(name);
 }
 return ready;
};
window.InkBattle.replay=()=>{replayUntil=Date.now()+4200};
})();
