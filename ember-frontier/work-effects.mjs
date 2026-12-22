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
 ctx.save();ctx.lineCap='round';
 if(attack){
  const b=attackBeat(age,reduced);
  const svg=(points,color,opacity,width=0)=>{
   ctx.globalAlpha=alpha*opacity;ctx.beginPath();
   for(const [i,p] of points.entries()){if(i)ctx.lineTo(...p);else ctx.moveTo(...p);}
   if(width){ctx.lineJoin='round';ctx.lineWidth=k*width;ctx.strokeStyle=color;ctx.stroke();}
   else{ctx.closePath();ctx.fillStyle=color;ctx.fill();}
  };
  // One forked, tapered packet, pointed along the exact original flight tangent.
  // The bright leading face is only a few pixels thick. No additive round glow.
  const ledge=(from,to,t,w)=>point(mix(from,to,t),k*w);
  const stripe=(from,to,width,shade,opacity)=>{
   svg([[0,0],[.19,-.34],[.52,-.64],[.77,-1],[.88,-.71],[1,0],
    [.88,.47],[.72,.83],[.44,.41],[.19,.28]].map(([t,w])=>ledge(from,to,t,w*width)),shade,opacity);
  };
  if(b.charge>0){
   const q=b.charge,p=Math.min(.032,k*5.5/len),spark=.48+.45*q;
   svg([[.3,-1.02],[.78,-.35],[1,0],[.78,.35],[.3,1.02]].map(([t,w])=>ledge(0,p,t,w)), '#a83847',spark,.61);
   svg([ledge(0,p,.45,0),ledge(0,p,.96,0)],'#ff957e',q*.8,.64);
  }
  if(b.fire){
   const {tail,front}=b,D=front-tail;
   if(D*len>.9){
    stripe(tail,front,2.68,'#da3947',.26);
    stripe(tail,front,1.69,'#9f2239',.96);
    stripe(mix(tail,front,.25),front,1.29,'#ff6756',.99);
    stripe(mix(tail,front,.62),front,.57,'#ffe0a3',.96);
    // Broken oblique traces branch off the packet body, not parallel beam rails.
    if(!reduced)for(let i=0;i<4;i++){
     const pulse=Math.sin(time*.012+i*2.3),side=i%2?1:-1,t=.13+.15*i;
     const s=k*(.74+.47*i),start=ledge(tail,front,t,side*.44);
     const elbow=point(mix(tail,front,t+.086),side*s*(1.39+.26*pulse));
     svg([start,elbow,point(mix(tail,front,t+.15),side*s*.71)],i<2?'#e24757':'#ff9673',.48+.18*pulse,.52+i%2*.20);
    }
   }
  }
  if(b.impact){
   const q=b.hit,fade=(1-q)**1.8,step=Math.min(.028,k*(4+q*3)/len);
   // Localized energy release at the already-resolved visual contact point.
   // This layer never travels with the projectile and never touches gameplay.
   const contactScale=heart?1.56:1;
   const expand=1-(1-q)**1.48;
   const spread=k*contactScale*(2.85+9.4*expand);
   const rise=Math.min(1,.26+q*12),soft=fade*rise;
   ctx.save();
   ctx.translate(u,v);
   ctx.scale(1,.62);
   const hazeR=spread*(reduced?.75:.92);
   const haze=ctx.createRadialGradient(0,0,0,0,0,hazeR);
   haze.addColorStop(0,'#efae8251');haze.addColorStop(.34,'#df855d44');
   haze.addColorStop(.75,'#a34b3c24');haze.addColorStop(1,'transparent');
   ctx.globalAlpha=alpha*soft*(reduced?.41:.76);
   ctx.fillStyle=haze;ctx.fillRect(-hazeR,-hazeR,hazeR*2,hazeR*2);
   ctx.lineWidth=k*(reduced?.68:.91);
   const ringInk=reduced?'#c5876c':'#df9874';
   ctx.strokeStyle=ringInk;ctx.globalAlpha=alpha*soft*(reduced?.73:1);
   ctx.beginPath();ctx.arc(0,0,spread,0,TAU);ctx.stroke();
   if(!reduced){
    ctx.globalAlpha=alpha*soft*.32;ctx.lineWidth=k*.48;ctx.strokeStyle='#bb604b';
    ctx.beginPath();ctx.arc(0,0,spread*1.15,Math.PI*.16,Math.PI*1.48);ctx.stroke();
   }
   ctx.restore();
   if(!reduced){
    const sparks=heart?11:7;
    for(let i=0;i<sparks;i++){
     const angle=i*2.39996+.29;
     const cr=Math.cos(angle),sr=Math.sin(angle),j=.52+((i*11+3)%8)*.10;
     const reach=spread*j, tipX=u+cr*reach,tipY=v+sr*reach*.59-k*q*(.6+i%3);
     const tail=k*(1.6+i%3*.78)*(1-q*.56);
     svg([[tipX,tipY],[tipX-cr*tail,tipY-sr*tail*.65]],i%3?'#ffab6f':'#ffe4b0',soft*(.93-i%3*.13),.72+i%2*.20);
    }
   }
   // A small deflection at contact: two asymmetric directional splinters with no bloom.
   svg([point(1-step,-k*(1+q*2.1)),point(1,0),point(1-step*.72,k*(.72+1.7*q))],'#ff7c68',fade*.92,1.02);
   svg([point(1-step*.45,0),point(1,0)],'#ffe2ae',fade*.88,.95);
   if(!reduced&&q<.58)for(let i=0;i<3;i++){
    const side=i%2?-1:1,shard=k*(.86+q*3+i*.33);
    const p=1-step*(.41+i*.36+q*.26);
    svg([point(p,side*shard),point(p-step*(.38+q*.26),side*shard*1.32)],'#f56653',fade*(.70-i*.10),.52);
   }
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
