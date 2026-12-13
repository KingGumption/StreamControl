/* Midnight parlour • one logical 1080 × 640 page per live game. */
(() => {
 const c=document.getElementById('board').getContext('2d');
 const ink='#392118',wine='#762e2a',cream='#fff0cf',gold='#efc47d',night='#120f18';
 const title='Cinzel,Georgia,serif',book='Georgia,serif';
 document.fonts.load('bold 48px Cinzel').catch(()=>{});
 const images=new Map();
 function load(name){
  const url=name.startsWith('/assets/')?name:'/assets/story/ink/'+name+'.webp';
  let entry=images.get(url);
  if(!entry){
   if(images.size>=56)images.delete(images.keys().next().value);
   entry={image:null,retryAt:0,delay:1000};
   images.set(url,entry);
  }
  if(!entry.image&&performance.now()>=entry.retryAt){
   const im=entry.image=new Image();
   im.onerror=()=>{
    entry.image=null;
    entry.retryAt=performance.now()+entry.delay;
    entry.delay=Math.min(30000,entry.delay*2);
   };
   im.src=url;
  }
  // Sprite processing caches the first draw. WebP dimensions can arrive before the pixels.
  const im=entry.image;
  return im?.complete&&im.naturalWidth&&im.naturalHeight?im:null;
 }
 function art(name,x,y,w,h,cover=false){
  if(!name)return;
  const im=load(name);if(!im)return;
  const k=(cover?Math.max:Math.min)(w/im.width,h/im.height),dw=im.width*k,dh=im.height*k;
  c.save();c.beginPath();c.rect(x,y,w,h);c.clip();c.drawImage(im,x+(w-dw)/2,y+(h-dh)/2,dw,dh);c.restore();
 }
 function rect(x,y,w,h,color,r=0){
  c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill();
 }
 function wash(x,y,u,v,...colors){
  const g=c.createLinearGradient(x,y,u,v);
  colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));return g;
 }
 function at(x,y,angle,draw){
  c.save();c.translate(x,y);c.rotate(angle);draw();c.restore();
 }
 function text(s,x,y,size,color=ink,max=1010,font=book,style='bold'){
  c.font=style+' '+size+'px '+font;c.fillStyle=color;c.textAlign='center';c.textBaseline='middle';
  c.fillText(String(s),x,y,max);
 }
 function lines(value,x,y,width,size,color=ink,font=book){
  const words=value.trim().split(/\s+/);
  c.font='bold '+size+'px '+font;
  if(c.measureText(value).width<=width||words.length<2)return text(value,x,y,size,color,width,font);
  let cut=1,best=Infinity;
  for(let i=1;i<words.length;i++){
   const w=Math.max(c.measureText(words.slice(0,i).join(' ')).width,c.measureText(words.slice(i).join(' ')).width);
   if(w<best){best=w;cut=i;}
  }
  const fitted=Math.max(19,Math.min(size,Math.floor(size*width/best)));
  text(words.slice(0,cut).join(' '),x,y-fitted*.55,fitted,color,width,font);
  text(words.slice(cut).join(' '),x,y+fitted*.55,fitted,color,width,font);
 }
 function rule(x,y,w,color){
  rect(x-w/2,y,w,1,color);
  for(const dx of [-w/2,0,w/2])at(x+dx,y,Math.PI/4,()=>rect(-3,-3,6,6,color));
 }
 function clock(g){
  if(g.phase!=='question')return g.phase==='completed'?'Final':'Reveal';
  const s=Math.max(0,Math.ceil((g.endsAt-Date.now())/1000));
  return s?s+'s':'Last call';
 }
 function page(name){
  rect(0,0,1080,640,night);
  art(name,0,0,1080,640,true);
  rect(0,0,1080,640,wash(0,0,0,640,'#090d16aa','#090d1600','#090d1699'));
 }
 function embers(t,x=0,w=1080){
  c.save();
  for(let i=0;i<44;i++){
   const u=(i*.618+t*(.023+i%4*.006))%1;
   c.globalAlpha=.72*Math.sin(Math.PI*u);
   const px=x+((i*151)%w)+Math.sin(t*.5+i)*14,py=528-u*460;
   const r=i%3+1;
   rect(px-r,py-r,2*r,2*r,'#ffdb95',r);
  }
  c.restore();
 }
 function heading(g,name,p,turn='Round'){
  rect(0,0,1080,125,wash(0,0,0,125,'#0e0c12f7','#18111bdb','#19111a00'));
  text(turn.toUpperCase()+' '+g.round+(g.rounds?' / '+g.rounds:''),115,46,24,gold,182,title);
  text(name.toUpperCase(),538,48,44,'#b94032',610,title);
  text(name.toUpperCase(),540,46,44,cream,610,title);
  text(clock(g),970,45,33,gold,168,title);
  rule(540,87,967,p.b);
 }
 function footer(str){
  rect(0,548,1080,92,wash(0,548,0,628,'#140f1900','#140f19fc','#0e0b12'));
  c.save();c.shadowColor='#100809';c.shadowBlur=6;
  lines(str,540,600,1008,27,cream);c.restore();
 }
 function choice(x,y,w,key,name,chosen=false){
  rect(x,y,w,114,'#111519f7');
  rect(x,y,w,2,'#d6b890');
  if(chosen){
   rect(x+6,y+6,w-22,69,'#983227');
   for(let i=0;i<19;i++)rect(x+w-28,y+6+i*3.6,11+Math.sin(i*15)*10,2.6,'#c44330')
  }
  rect(x+64,y+15,1,46,'#b6926e');
  text(key,x+32,y+39,37,gold,46,title);
  lines(name,x+(w+60)/2,y+39,w-82,29,cream);
  rect(x+12,y+75,w-24,1,'#d6b890');
 }
 function score(g){
  const top=g.leaderboard?.[0];if(!top?.score)return 'No points this game. '+g.result.text;
  const names=g.leaderboard.filter(m=>m.score===top.score).slice(0,3).map(m=>m.username).join(' & ');
  const more=(g.topCount||0)-3;
  return 'Top score  •  '+names+(more>0?' +'+more:'')+'  ·  '+top.score+(top.score===1?' pt':' pts');
 }
 window.ArcadeDraw={c,ink,wine,cream,gold,night,title,book,load,art,rect,wash,at,text,lines,rule,clock,page,embers,heading,footer,choice,score,scenes:{}};
})();
