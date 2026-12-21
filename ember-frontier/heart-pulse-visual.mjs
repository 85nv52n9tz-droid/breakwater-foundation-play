// Fictional Canvas-only sweep: no gameplay targeting, physics or damage writes.
const clamp=n=>Math.max(0,Math.min(1,n));
const mix=(a,b,t)=>a+(b-a)*t;
export function fanPixel([x,y],pix,anchor=[80,112]){
 return [x+(80-anchor[0])*pix/160,y+(50-anchor[1])*pix/160];
}
export function pulseTrace(source,ship,dir,scale,side,tail=0){
 const [sx,sy]=source,[x,y]=ship;
 const reach=Math.max(8,Math.min(44,Math.hypot(x-sx,y-sy)*.23));
 const rise=Math.max(14,Math.min(36,scale*9));
 const end=[x-dir[0]*tail,y-dir[1]*tail];
 const a=[sx,sy-rise],b=[sx+side*reach,sy-rise*1.43];
 const bend=[mix(sx,end[0],.46)+side*reach,mix(sy-rise,end[1],.40)-rise*.32];
 const c=bend.map((v,i)=>v+(v-b[i])*(.54/.46));
 const d=tail?[end[0]-dir[0]*reach,end[1]-dir[1]*reach]:[end[0]+side*reach*.9,end[1]-rise*.18];
 function cubic(a,b,c,d,t){const u=1-t;return a.map((n,i)=>n*u**3+3*b[i]*u*u*t+3*c[i]*u*t*t+d[i]*t**3)}
 return {end,point(p){p=clamp(p);return p<.46?cubic(source,a,b,bend,p/.46):cubic(bend,c,d,end,(p-.46)/.54)}};
}
// Follow already-authored orbit samples; the entrance alone is a drawn curve.
export function chaseTrace(source,ship,dir,scale,side,tail,orbitSample){
 const end=[ship[0]-dir[0]*tail,ship[1]-dir[1]*tail];
 if(!orbitSample)return pulseTrace(source,ship,dir,scale,side,tail);
 const lead=.42, lag=4200;
 const join=orbitSample(lag),ahead=orbitSample(lag-140);
 if(!join||!ahead)return pulseTrace(source,ship,dir,scale,side,tail);
 const rise=Math.max(18,Math.min(46,scale*10));
 const cross=(p)=>p.map((n,i)=>n-ahead[i]);
 const j=cross(join),strength=Math.min(6,Math.max(1,24/(Math.hypot(...j)||1)));
 const incoming=pulseTrace(source,join,[0,0],scale,side);
 const [bx,by]=incoming.point(.38),a=[source[0],source[1]-rise],
  b=[bx+side*rise*.33,by-rise*.56],c=[join[0]+j[0]*strength,join[1]+j[1]*strength];
 return {end,join,point(p){
  p=clamp(p);
  if(p<lead){
   const t=p/lead,m=1-t;
   return source.map((n,i)=>n*m**4+4*a[i]*m**3*t+6*b[i]*m*m*t*t+4*c[i]*m*t**3+join[i]*t**4);
  }
  const t=(p-lead)/(1-lead),v=orbitSample(lag*(1-t))??ship;
  const u=clamp((t-.78)/.22),sink=u*u*(3-2*u);
  return [v[0]-dir[0]*tail*sink,v[1]-dir[1]*tail*sink];
 }};
}
export function drawHeartCapsule(ctx,trace,p,scale,tailShot=false,reduced=false){
 const [x,y]=trace.point(p),[a,b]=trace.point(Math.max(0,p-.015)),[c,d]=trace.point(Math.min(1,p+.015));
 const k=Math.max(.67,Math.min(1.5,scale*.52)),r=(tailShot?4.4:5.9)*k,phase=p*16;
 const gain=clamp(p*11),span=tailShot?.23:.28;
 if(p<.025||gain===0)return;
 ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
 for(let i=12;i>0;i--){
  const q=Math.max(0,p-i*span/12),f=1-i/13,[u,v]=trace.point(q),[m,n]=trace.point(Math.min(p,q+span/11));
  ctx.beginPath();ctx.moveTo(u,v);ctx.lineTo(m,n);
  ctx.globalAlpha=gain*f*.23;ctx.strokeStyle='#2867cf';ctx.lineWidth=r*(1+1.15*f);ctx.stroke();
  ctx.globalAlpha=gain*f*.65;ctx.strokeStyle=i%3===0?'#ec526f':'#7fd8ff';ctx.lineWidth=r*(.12+f*.19);ctx.stroke();
 }
 ctx.translate(x,y);ctx.rotate(Math.atan2(d-b,c-a));ctx.globalAlpha=gain;
 const g=ctx.createRadialGradient(r*.36,-r*.16,0,0,0,r*1.67);
 g.addColorStop(0,'#fffafa');g.addColorStop(.23,'#b9f7ff');g.addColorStop(.53,'#43a9ff');g.addColorStop(.77,'#143973');g.addColorStop(1,'#05132600');
 ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(0,0,r*1.62,r*.79,0,0,Math.PI*2);ctx.fill();
 ctx.strokeStyle='#fa6785';ctx.lineWidth=Math.max(.7,r*.16);ctx.globalAlpha=gain*(reduced?.55:.62+.13*Math.sin(phase));
 ctx.beginPath();ctx.moveTo(-r*1.13,r*.25);ctx.quadraticCurveTo(-r*.49,-r*.35,r*.5,r*.21);ctx.stroke();
 ctx.restore();
}
