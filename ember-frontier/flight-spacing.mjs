// Purely drawn altitude. Slots, clocks, route geometry, bank and yaw are kept.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const ease=x=>{x=clamp(x,0,1);return x*x*(3-2*x);};
const work=p=>p?.phase==='At destination';
function open(plan,p){
 if(!plan||!p?.visible||p.inside||!p.path||!plan.anchors?.dock)return false;
 const [x,y]=plan.anchors.dock;
 return Math.min(p.rampDistance,Math.hypot(p.p[0]-x,p.p[1]-y))>Math.max(36,(plan.cabin??0)+31);
}
export function withVisualLift(p,lift){
 return p&&lift>0?{...p,altitude:(p.altitude??0)+lift,visualLift:lift}:p;
}
export function createFlightSpacing(){
 const previous=[];
 let ordering=[],encounter=false;
 // At most four marches. Solve in stable slot priority without lateral moves or
 // reacting to the already rendered pixels (so camera motion cannot feed back).
 return (plans,poses,projectedWidth,sampleAhead,dt)=>{
  const viable=poses.map((p,i)=>open(plans[i],p));
  const nearby=(a,b)=>Math.hypot(a.p[0]-b.p[0],a.p[1]-b.p[1])<115;
  const nearWork=(p,i)=>work(p)||(plans[i]?.ts?.[3]>=p.t&&plans[i].ts[3]-p.t<=680);
  const consider=poses.map((p,i)=>viable[i]&&poses.some((q,j)=>j!==i&&viable[j]&&nearby(p,q)&&(nearWork(p,i)||nearWork(q,j))));
  const crowded=consider.some(Boolean);

  const previews=crowded?[0,230,460,660].map(ms=>poses.map((p,i)=>{
   if(!consider[i])return null;
   const q=ms?sampleAhead(plans[i],ms):p;
   if(!open(plans[i],q))return null;
   return {x:q.p[0],y:q.p[1]-(q.altitude??0),w:projectedWidth(plans[i],q),work:work(q)};
  })):[];
  const lifts=poses.map((p,i)=>{
   const plan=plans[i];
   if(!viable[i]){previous[i]=null;return 0;}
   const last=previous[i]?.plan===plan?previous[i].value:0;
   previous[i]={plan,value:last};
   return last;
  });
  // Acquire order from existing apparent height before their silhouettes cross.
  // Hold it until the local encounter clears, avoiding a swap in mid-pass.
  const active=previews.some(row=>row.some((p,i)=>p&&row.some((q,j)=>j<i&&q&&(p.work||q.work)&&Math.abs(p.x-q.x)<.62*(p.w+q.w)&&Math.abs(p.y-q.y)<.64*(p.w+q.w))));
  if(active!==encounter||ordering.length!==poses.length){
   encounter=active;
   ordering=poses.map((_,i)=>i).sort((i,j)=>((poses[j]?.p[1]??0)-(poses[j]?.altitude??0))-((poses[i]?.p[1]??0)-(poses[i]?.altitude??0))||i-j);
  }
  for(let k=0;k<ordering.length;k++){
   const i=ordering[k];
   if(!viable[i])continue;
   let wanted=0;
   for(let l=0;l<k;l++){
    const j=ordering[l];
    if(!viable[j])continue;
    for(const row of previews){
     const p=row[i],q=row[j];
     if(!p||!q||!(p.work||q.work))continue;
     // Sprite and native canvases enclose the same effective footprint.
     const rX=(p.w+q.w)*.39,rY=(p.w+q.w)*.32;
     const x=Math.abs(p.x-q.x),y=p.y-(q.y-lifts[j]);
     const horiz=ease((1.42-x/rX)/.42);
     const vert=ease((2.12-Math.abs(y/rY))/1.10);
     const clear=rY*Math.sqrt(Math.max(.32,1-(x/rX)**2));
     wanted=Math.max(wanted,Math.max(0,y+clear)*horiz*vert);
    }
   }
   // Root camera follows the authored pose, never this gradual drawing-only lift.
   const amount=lifts[i],maximum=(k+1)*14;
   const blend=1-Math.exp(-clamp(dt,0,50)/(wanted>amount?102:260));
   const value=amount+(Math.min(maximum,wanted)-amount)*blend;
   lifts[i]=value<.012?0:value;previous[i].value=lifts[i];
  }
  return poses.map((p,i)=>withVisualLift(p,lifts[i]));
 };
}
