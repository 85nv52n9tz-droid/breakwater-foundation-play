import {dock} from './ashglass-arrival.mjs';
export function berth(home){
 const at=(x,y)=>[home.u+x,home.v+y];
 const [x,y]=dock;return {dock:at(x,y),threshold:at(x+.9,y+4.91833),approach:at(x+2.52,y+13.771324)};
}
export function berthHQClearance(home,width=69){return {id:"premium-protected-hangar",x:home.u,y:home.v-width*.121,r:width*.53};}
export function lightPad(ctx,pt,k,pose,time,reduced){
 if(!pose)return;
 const r=pose.rampDistance??0;
 if(r>44||pose.phase==='At destination')return;
 ctx.save();ctx.translate(...pt);ctx.scale(k,k*.666);
 const phase=reduced?1:.75+.25*Math.sin(time/156);
 for(let i=0;i<12;i++){
  const a=i*Math.PI/6,x=7.8*Math.sin(a),y=7.8*Math.cos(a)-1.4;
  const g=ctx.createRadialGradient(x,y,0,x,y,1.55);
  g.addColorStop(0,'#f4ffe8');g.addColorStop(.32,'#79ffe0');g.addColorStop(1,'#52ffe000');
  ctx.globalAlpha=phase*Math.min(1,(44-r)/20);ctx.fillStyle=g;ctx.fillRect(x-2,y-2,4,4);
 }
 ctx.restore()
}
const KEY='vice-blackout-orders-v1';
export function persistOrders(slots){
 try{localStorage.setItem(KEY,JSON.stringify(slots.map(p=>!p?null:{
  ...p.ticket,missionId:p.missionId,slot:p.slot,epoch:Date.now()+p.epoch-performance.now(),
  resolved:!!p.resolved,wait:p.hangar.delay,holdFrom:p.hangar.holdFrom,holdEnd:p.hangar.holdEnd,
  intervals:p.hangar.intervals.map(pair=>pair.map(t=>t-p.epoch)),lane:p.hangar.orbit?.lane
 })))}catch{}
}
export function resumeOrders({core,storage,campaign,shops,fleet,count,landmarks,prepare}){
 let jobs;try{jobs=JSON.parse(storage.getItem(KEY))}catch{}
 if(!Array.isArray(jobs))return;
 const runs=campaign.status().runs;
 for(const j of jobs){
  if(!j)continue;
  const run=runs[j.missionId];
  try{
   if(j.slot>=count||!shops.has(j.ship)||(!j.resolved&&!run)||!Number.isFinite(j.epoch))throw Error();
   const epoch=performance.now()+j.epoch-Date.now();
   let at=0;const p=core.plan(epoch,j.ship,j.dest,69,j.anchors,j.home,{...j.opts,isSeen:j.seen?()=>!!j.seen[at++]:undefined});
   if(!p)throw Error();
   if(j.resolved&&j.quickHeartApplied)core.speedHeartReturn(p);
   if(j.quickWork)core.speedMissionWork(p,j.quickWork.elapsed,j.quickWork.saved);
   const orbit=j.lane==null?null:core.holdingOrbit(p,j.lane,j.holdEnd);
   Object.assign(p,{ticket:j,task:j.opts.action,slot:j.slot,missionId:j.missionId,resolved:j.resolved,contactMs:j.opts.attackContactMs,volleyMs:j.opts.heartVolleyMs,tailDamage:j.opts.heartTailDamage,combatOrigin:landmarks.get(p.target.zone),wallTotal:p.total+j.wait,hangar:{delay:j.wait,orbit,holdFrom:j.holdFrom,holdEnd:j.holdEnd,intervals:j.intervals.map(pair=>pair.map(t=>t+epoch))}});
   if(!fleet.start(j.slot,p))throw Error();
   prepare(j.ship)
  }catch{if(run)campaign.cancel(j.missionId)}
 }
}
// Keep the ship above the open pad through the final metres of the normal landing.
export function padPose(pose){
 if(!pose||pose.rampDistance>16||pose.phase==='At destination')return pose;
 const a=pose.phase==='Doors opening'?Math.PI*(1-pose.door):0;
 const [x,y]=pose.dir;
 const approach=pose.phase==='Doors closing'||pose.phase==='Docked';
 return {...pose,visible:true,alpha:1,inside:false,altitude:1.1*(1-pose.rampDistance/16),body:pose.visible?pose.body:.64,
  dir:approach?[-x,-y]:[x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)],
  phase:pose.phase==='Doors opening'?'Berth IV departure':approach?'Securing berth':pose.phase==='Entering hangar'?'Landing on IV':pose.phase==='Leaving hangar'?'Leaving IV':pose.phase};
}
