const cap=x=>Math.max(0,Math.min(1,x));
const TRAVEL_MS=2150;
export const WAVE_MS=4650;
function progress(age){return 1-(1-cap(age/TRAVEL_MS))**1.33;}
export function pulseFront(pulse,t){return pulse.radius*progress(t-pulse.started);}
export function waveReached(pulse,node,t){
 return !pulse||t-pulse.started>=TRAVEL_MS||Math.hypot(pulse.u-node.u,pulse.v-node.v)<=pulseFront(pulse,t);
}
export function drawBlackoutPulse(ctx,pulse,{center,scale,w,h},t,reduced){
 const age=t-pulse.started;
 if(age<0||age>=WAVE_MS)return;
 const x=(pulse.u-center[0])*scale+w/2,y=(pulse.v-center[1])*scale+h/2,maxR=pulse.radius*scale;
 if(x+maxR<0||y+maxR<0||x-maxR>w||y-maxR>h)return;
 ctx.save();ctx.lineCap='round';
 const burst=cap(age/670);
 if(burst<1){
  const r=Math.max(1,(5+16*burst)*scale),g=ctx.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,'#ffbbb1');g.addColorStop(.34,'rgba(255,49,66,.56)');g.addColorStop(1,'transparent');
  ctx.globalAlpha=(1-burst)**1.1*(reduced?.38:.8);ctx.fillStyle=g;
  ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
  ctx.globalAlpha=(1-burst)*.49;ctx.lineWidth=1.6;ctx.strokeStyle='#ff6860';
  ctx.beginPath();ctx.arc(x,y,r*.77,0,Math.PI*2);ctx.stroke();
 }
 const arms=pulse.arms?.length?pulse.arms:[{bearing:null,reach:Math.min(pulse.radius,19)}];

 for(const arm of arms){
  // Keep later crests within this gather corridor; never light neighbouring sites.
  const reach=arm.reach*scale,a=arm.bearing;
  for(const [i,delay] of (reduced?[0]:[0,380,840,1410]).entries()){
   const z=age-delay,p=progress(z);
   if(z<=0||z>=TRAVEL_MS+760)continue;
   const travel=Math.min(reach,maxR),rim=Math.max(1,Math.min(travel,(pulse.arms?.length?maxR:travel)*p));
   const amp=(1-i*.18)*cap(z/170)*cap((TRAVEL_MS+760-z)/750);
   if(amp<=.005)continue;
   const cone=.27+(.14*(1-p));
   const arc=(r,b=.0)=>ctx.arc(x,y,r,a===null?0:a-cone+b,a===null?Math.PI*2:a+cone-b);
   if(!reduced){
    ctx.globalAlpha=amp*.30;ctx.strokeStyle='#f13d4f';ctx.lineWidth=Math.max(4,scale*2.8);
    ctx.beginPath();arc(rim);ctx.stroke();
   }
   ctx.globalAlpha=amp*(reduced?.58:.83);ctx.strokeStyle=i?'#ff7564':'#ffb69d';ctx.lineWidth=Math.max(1.35,Math.min(3,scale*.8));
   ctx.beginPath();arc(rim,.017);ctx.stroke();
   if(!reduced&&a!==null&&p>.17){
    ctx.globalAlpha=amp*.43;ctx.strokeStyle='#ffd3b6';ctx.lineWidth=1;
    const segment=.06+.025*Math.sin(z*.012);ctx.beginPath();
    for(const delta of [-.16,.11]){const b=a+delta;ctx.moveTo(x+Math.cos(b)*rim,y+Math.sin(b)*rim);ctx.arc(x,y,rim,b,b+segment);}
    ctx.stroke();
   }
  }

 }
 ctx.restore();
}
