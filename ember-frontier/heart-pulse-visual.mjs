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
// The effect rides the existing authored cue like a short electrical packet.
// Work backwards in screen distance so slow sections of the chase do not balloon.
function packetSamples(trace,progress,spacing){
 const points=[trace.point(progress)];let last=points[0],carry=0;
 for(let i=1;i<=64&&points.length<11;i++){
  const q=Math.max(0,progress-i*.007),next=trace.point(q);
  let length=Math.hypot(next[0]-last[0],next[1]-last[1]);
  while(length>1e-5&&length+carry>=spacing&&points.length<11){
   const t=(spacing-carry)/length;
   last=[mix(last[0],next[0],t),mix(last[1],next[1],t)];
   points.push(last);carry=0;length=Math.hypot(next[0]-last[0],next[1]-last[1]);
  }
  carry+=length;last=next;
  if(q===0)break;
 }
 if(points.length===1&&carry>.45)points.push(last);
 return points;
}
function unitNormal(a,b){
 const dx=a[0]-b[0],dy=a[1]-b[1],length=Math.hypot(dx,dy)||1;
 return [-dy/length,dx/length];
}
export function drawHeartFilament(ctx,trace,p,scale,tailShot=false,reduced=false,size=1,opacity=1){
 const gain=clamp((p-.015)*13)*opacity;
 if(!gain)return;
 const k=Math.max(.68,Math.min(1.27,scale*.49))*size;
 const points=packetSamples(trace,p,(tailShot?1.82:2.26)*k);
 if(points.length<2)return;
 const flip=tailShot?-1:1,phase=reduced?0:p*(tailShot?98:117);
 const colors=tailShot
   ?{corona:'#901933',track:'#ed465d',core:'#fff2e4',fork:'#ff9c75',offset:'#fa5e73'}
   :{corona:'#305dbd',track:'#429eee',core:'#e4faff',fork:'#81d9ff',offset:'#ec648c'};
 const jitter=[0,-.62,.98,-1.17,.50,1.25,-.95,.39,-.63,.36,0];
 const spine=points.map((a,i)=>{
   const n=unitNormal(points[Math.max(0,i-1)],points[Math.min(points.length-1,i+1)]);
   if(!i||i===points.length-1)return a;
   const v=k*flip*(jitter[i]+(reduced?0:Math.sin(phase+i*1.72)*.32));
   return [a[0]+n[0]*v,a[1]+n[1]*v];
 });
 function stroke(v,color,width,alpha){
  if(v.length<2||alpha<=0)return;
  ctx.beginPath();ctx.moveTo(...v[0]);v.slice(1).forEach(pt=>ctx.lineTo(...pt));
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.globalAlpha=gain*alpha;ctx.stroke();
 }
 ctx.save();
 ctx.lineCap='round';ctx.lineJoin='round';
 // Layer thin sheaths per segment, with a discontinuous glow near the old tail.
 // No closed path, filled shell, radial head or projectile-shaped silhouette.
 for(let j=spine.length-1;j>0;j--){
   const strength=1-(j-1)/spine.length;
   const a=[spine[j],spine[j-1]];
   stroke(a,colors.corona,(.9+3.2*strength)*k,.28*strength);
   stroke(a,colors.track,(.6+1.20*strength)*k,.62*strength);
   if(j<8&&(j%4!==3||j<4))stroke(a,colors.core,Math.max(.57,(.51+.47*strength)*k),.91*strength);
 }
 // Split side branches, following the trace but leaving empty space between tips.
 for(const [take,sign,reach] of [[2,flip,3.5],[4,-flip,4.3],[6,flip,2.6]]){
   if(take+1>=spine.length)continue;
   const a=spine[take],b=spine[take+1],normal=unitNormal(a,b);
   const f=(reduced?.8:.79+.16*Math.sin(phase+take*1.61));
   const q=(dx,dy)=>[mix(a[0],b[0],dx)+normal[0]*sign*dy*k,mix(a[1],b[1],dx)+normal[1]*sign*dy*k];
   const branch=[a,q(.36,reach*.37),q(1.25,reach*.65),q(1.45,reach)];
   stroke(branch,colors.corona,1.6*k,.26*f);
   stroke(branch,take===4?colors.offset:colors.fork,Math.max(.60,.67*k),.85*f);
   if(!reduced&&take===4)stroke([branch[2],q(2.20,reach*.26)],colors.fork,.57*k,.47*f);
 }
 ctx.restore();
}

// Cosmetic arrivals on the Heart contact clock. These are not damage cues.
const FRONT_BEAT_MS=5000,FLANK_TRAVEL_MS=1260,FLANK_FLASH_MS=125;
export function heartFrontFlanks(age,limit){
 if(limit<FRONT_BEAT_MS||age<0||age>limit)return [];
 return [-1,1].flatMap(side=>{
  const arrival=FRONT_BEAT_MS+side*500,delta=age-arrival;
  if(arrival>limit||delta< -FLANK_TRAVEL_MS||delta>=FLANK_FLASH_MS)return [];
  return [{side,progress:clamp(1+delta/FLANK_TRAVEL_MS),flash:delta>=0?1-delta/FLANK_FLASH_MS:0}];
 });
}
export function heartFlankTrace(trace,scale,side){
 const source=trace.point(0),target=trace.point(1);
 const [dx,dy]=unitNormal(target,source),bend=Math.max(26,Math.min(62,Math.hypot(target[0]-source[0],target[1]-source[1])*.43+scale*2));
 return {point(p){
  p=clamp(p);
  const along=p*p*(3-2*p),offset=side*(bend*Math.sin(Math.PI*p)+Math.max(7,Math.min(14,scale*4))*p);
  return [mix(source[0],target[0],along)+dx*offset,mix(source[1],target[1],along)+dy*offset];
 }};
}
