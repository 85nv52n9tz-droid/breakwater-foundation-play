import {attackBeat,gatherBatch} from './work-rhythm.mjs?rev=2';
const cap=x=>Math.max(0,Math.min(1,x)),mix=(a,b,t)=>a+(b-a)*t,TAU=Math.PI*2;

export function drawWorkEffect(ctx,{kind,ship,target,scale,time,age,remain,reduced=false,heart=false}){
 if(!['attack','gather','recover'].includes(kind))return;
 const [x,y]=ship,[u,v]=target,dx=u-x,dy=v-y,len=Math.hypot(dx,dy);
 const alpha=Math.min(cap(age/330),cap(remain/520));
 if(!alpha||len<2)return;
 const k=Math.max(.79,Math.min(3.6,scale*1.04)),nx=-dy/len,ny=dx/len,attack=kind==='attack';
 const colors=attack?['#661e27','#ff6e5c','#fff0ba']:['#215344','#75dca1','#e4ffe6'];
 const point=(p,side=0)=>[mix(x,u,p)+nx*side,mix(y,v,p)+ny*side];
 const glow=(at,r,hot,opacity)=>{
  ctx.globalAlpha=alpha*opacity;const [px,py]=at,g=ctx.createRadialGradient(px,py,0,px,py,r);
  g.addColorStop(0,hot);g.addColorStop(1,'transparent');ctx.fillStyle=g;ctx.fillRect(px-r,py-r,r*2,r*2);
 };
 const ring=(p,r,opacity,perpendicular=true)=>{
  ctx.globalAlpha=alpha*opacity;ctx.lineWidth=k*.70;ctx.strokeStyle=colors[1];
  ctx.beginPath();ctx.ellipse(...point(p),r,r*.42,perpendicular?Math.atan2(dy,dx)+Math.PI/2:0,0,TAU);ctx.stroke();
 };
 function path(a,b,thick,color,opacity){
  ctx.globalAlpha=alpha*opacity;ctx.lineWidth=thick;ctx.strokeStyle=color;ctx.beginPath();ctx.moveTo(...point(a));ctx.lineTo(...point(b));ctx.stroke();
 }
 ctx.save();ctx.lineCap='round';
 if(attack){
  const b=attackBeat(age,reduced);
  ring(0,k*4.2,.49);
  if(b.charge>0){glow(ship,k*(4+4*b.charge),colors[1],.32+.48*b.charge);ring(.015+.035*b.charge,k*(6-2*b.charge),.80);}
  if(b.fire){
   const {tail,front}=b;
   path(tail,front,k*(heart?11:8),colors[1],.16);
   path(tail,front,k*(heart?7:5.6),colors[0],.92);
   path(tail,front,k*2.9,colors[1],.95);
   path(mix(tail,front,.25),front,k*1.05,colors[2],.94);
   for(let i=0;i<3;i++){
    const p=front-i*.067-.015;if(p>tail)ring(p,k*(5.7-i*.96),.88-i*.16);
   }
  }
  if(b.impact){
   const amp=(1-b.hit)**.9;
   glow(target,k*(heart?13:9),colors[1],amp*.77);
   ring(1,k*(3+17*b.hit),amp*.74,false);
   ring(1,k*(2+11*b.hit),amp*.59,false);
  }
 }else{
  ring(1,k*7,.69);ring(1,k*4.5,.56);ring(0,k*3.7,.55);
  glow(target,k*8,colors[1],.25);
  for(let i=0;i<3;i++){
   const b=gatherBatch(age,i,reduced);if(!b)continue;
   const {p,alpha:strength,progress,spin}=b,r=k*(4.3-2.7*progress);
   for(let j=0;j<3;j++){
    const [cx,cy]=point(cap(p+j*.018),Math.cos(spin+j*TAU/3)*r);
    const d=k*(j===0?2.6:1.6);
    glow([cx,cy],d*2.5,colors[1],strength*.40);
    ctx.globalAlpha=alpha*strength*.92;ctx.fillStyle=colors[j===0?2:1];
    ctx.beginPath();ctx.ellipse(cx,cy,d*.51,d*.89,Math.atan2(dy,dx)-Math.PI/2,0,TAU);ctx.fill();
    if(j===0){
     ctx.globalAlpha=alpha*strength*.73;ctx.fillStyle='#f0ffec';
     ctx.beginPath();ctx.ellipse(cx+nx*d*.12,cy,d*.21,d*.58,Math.atan2(dy,dx)-Math.PI/2,0,TAU);ctx.fill();
    }
   }
   ring(p,r+1.7*k,strength*.69);
  }
 }
 ctx.restore();
}
