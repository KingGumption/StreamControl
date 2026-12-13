/* Portrait details in the 1080 × 640 stage coordinates. The eyes close from
   the upper lid; the lower edge stays attached to the cheek. */
(() => {
 const reduce = matchMedia('(prefers-reduced-motion: reduce)');
 function blink(t,period,offset=0) {
  const local=(t+offset)%period;
  if(local>.34)return 0;
  const u=Math.min(1,local<.115?local/.115:(.34-local)/.19);
  return u*u*(3-2*u);
 }
 function eye(c,x,y,angle,w,h,amount,coat) {
  if(amount<.001)return;
  c.save();c.translate(x,y);c.rotate(angle);
  const top=-h*1.55,edge=top+amount*h*3.25;
  const shade=c.createLinearGradient(0,-h,0,h);
  shade.addColorStop(0,'#100905');shade.addColorStop(.49,coat);shade.addColorStop(1,'#211110');
  c.beginPath();c.moveTo(-w,0);c.quadraticCurveTo(0,top,w,0);
  c.quadraticCurveTo(0,edge,-w,0);c.fillStyle=shade;c.fill();
  c.beginPath();c.moveTo(-w,0);c.quadraticCurveTo(0,edge,w,0);
  c.strokeStyle='#0d0705';c.lineWidth=2.6;c.lineCap='round';c.stroke();
  c.restore();
 }
 function vapour(c,x,y,direction,t,scale=1) {
  // A short exhale with several wisps travelling at different speeds.
  for(let i=0;i<8;i++){
   const u=((t+i*.055)%3.6)/1.65;
   if(u>=1)continue;
   const r=(4+u*31)*scale,cx=x+direction*(10+u*(64+i*5))*scale;
   const cy=y+(u*(12+i)-u*u*60+4*Math.sin(i+u*4))*scale;
   const fog=c.createRadialGradient(cx,cy,0,cx,cy,r);
   fog.addColorStop(0,'rgba(218,232,238,'+Math.sin(Math.PI*u)*.11+')');
   fog.addColorStop(1,'rgba(217,232,240,0)');
   c.fillStyle=fog;c.fillRect(cx-r,cy-r,2*r,2*r);
  }
 }
 function shine(c,x,y,r,t) {
  const u=(t%5.4)/1.15;
  if(u>1)return;
  c.save();c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.clip();
  c.translate(x,y);c.rotate(.35);
  const a=(u*2-1)*r*1.6;
  const gleam=c.createLinearGradient(a-18,0,a+18,0);
  for(const [p,alpha] of [[0,0],[.45,.17],[.55,.25],[1,0]])gleam.addColorStop(p,'rgba(255,236,185,'+alpha+')');
  c.fillStyle=gleam;c.fillRect(a-18,-r,36,r*2);
  c.restore();
 }
 function draw(c,id,t,age=1e4,pose=''){
  if(reduce.matches)return;
  c.save();
  if(id==='higher'){
   eye(c,313,195,.27,26,12,Math.max(blink(t,4.3,1.2),blink(age/1000,100,.035)),'#4d382a');
   shine(c,371,206,36,t);
  }else if(id==='escape'){
   const lid=blink(t,5.6,.4);
   const pulse=Math.exp(-age/570);
   for(const [x,y,w] of [[329,260,15],[403,272,11]]){
    c.save();c.translate(x,y);c.rotate(.13);
    c.globalAlpha=(1-lid)*(.23+.12*Math.sin(t*2.4)+pulse*.64);
    c.shadowColor='#ff7c1a';c.shadowBlur=10+14*pulse;
    c.fillStyle='#ffb232';c.beginPath();c.ellipse(0,1,w*.69,3,0,0,Math.PI*2);c.fill();
    c.fillStyle='#fff3b1';c.beginPath();c.ellipse(2+Math.sin(t*1.4)*3,1,2,3,0,0,Math.PI*2);c.fill();
    c.restore();
    eye(c,x,y,.13,w,7,lid,'#805432');
   }
  }else if(id==='split'){
   eye(c,195,233,.31,23,8,blink(t,4.2,.7),'#b16636');
   eye(c,885,239,-.55,20,10,blink(t,5.2,2.7),'#c4aa94');
   vapour(c,341,255,1,t,.78);vapour(c,835,347,-1,t+1.6,.7);
  }else if(id==='boss'){
   eye(c,267,205,-.16,19,10,pose==='attack'?1:blink(t,3.6,.65),'#69422c');
   vapour(c,333,194,1,t,.84);
   for(let i=0;i<4;i++){
    const bend=Math.sin(t*4+i*.25)*4;
    c.beginPath();c.moveTo(303,211+i*3);c.quadraticCurveTo(348,185+i*6+bend,379-i*5,203+i*11+bend);
    c.strokeStyle='#f7c78866';c.lineWidth=.9;c.stroke();
   }
  }else if(id==='rival'){
   vapour(c,335,209,1,t,.52);vapour(c,765,212,-1,t+1.4,.55);
   const light=c.createRadialGradient(818,246,1,818,246,54+6*Math.sin(5*t));
   light.addColorStop(0,'#ffbd555e');light.addColorStop(1,'#ff9e3800');
   c.fillStyle=light;c.fillRect(753,181,130,130);
  }else if(id==='quiz'){
   shine(c,322,352,23,t);shine(c,365,348,17,t);
  }
  c.restore();
 }
 window.CharacterMotion={draw};
 // Quiz players are DOM elements. Keep the transparent glasses layer independent of them.
 const machine=document.getElementById('quizMachine');
 if(!machine)return;
 const layer=document.createElement('canvas');
 layer.width=1080;layer.height=640;layer.style.cssText='position:absolute;inset:0;pointer-events:none';
 machine.append(layer);
 const ctx=layer.getContext('2d');
 let frame=0,last=0;
 function tick(ms){
  frame=0;
  if(ms-last>=40){ctx.clearRect(0,0,1080,640);draw(ctx,'quiz',ms/1000);last=ms;}
  frame=requestAnimationFrame(tick);
 }
 function sync(){
  const enabled=!document.hidden&&!reduce.matches&&machine.querySelector('[data-phase="lobby"]');
  if(enabled&&!frame)frame=requestAnimationFrame(tick);
  if(!enabled){cancelAnimationFrame(frame);frame=0;ctx.clearRect(0,0,1080,640);}
 }
 new MutationObserver(sync).observe(machine,{attributes:true,subtree:true,attributeFilter:['data-phase']});
 document.addEventListener('visibilitychange',sync);reduce.addEventListener('change',sync);sync();
})();
