// One throat on the map. Paths, work clocks and cargo stay independent.
const minGap=260;
export function reserveHangar(plan,now,other,makeOrbit,{keepDeparture=false}={}){
 const busy=other.filter(Boolean).flatMap(f=>f.hangar?.intervals??[]).sort((a,b)=>a[0]-b[0]);
 const find=(from,duration)=>{
  let t=from;
  for(const [a,b] of busy){
   if(t+duration+minGap<=a)break;
   if(t<b+minGap)t=b+minGap;
  }
  return t;
 };
 const lane=plan.throat??{out:plan.ts[2]+300,in:plan.ts[5]-350};
 const departureLength=lane.out+220;
 const depart=keepDeparture?plan.hangar.intervals[0]:null;
 const epoch=keepDeparture?plan.epoch:find(now,departureLength),arrivalLength=plan.total-lane.in+180;
 const nominal=epoch+lane.in;
 let inbound=find(nominal,arrivalLength),delay=Math.max(0,inbound-nominal),orbit=null;
 if(delay>0&&makeOrbit){
  const occupied=new Set(other.filter(p=>p?.hangar?.orbit&&p.hangar.intervals[1][0]>=epoch+plan.ts[4]&&p.epoch+p.hangar.orbit.at<=inbound+9000).map(p=>p.hangar.orbit.lane));
  for(const orbitLane of [0,1]){
   if(occupied.has(orbitLane))continue;
   orbit=makeOrbit(plan,orbitLane,lane.in);
   if(orbit){inbound=find(nominal+Math.max(delay,orbit.minMs),arrivalLength);delay=inbound-nominal;break;}
  }
 }
 const holdFrom=plan.ts[4]+Math.max(90,(lane.in-plan.ts[4])*.12);
 plan.epoch=epoch;plan.wallTotal=plan.total+delay;
 plan.hangar={delay,orbit,holdFrom,holdEnd:lane.in,intervals:[depart??[epoch,epoch+departureLength],[inbound,inbound+arrivalLength]]};
 return plan.hangar;
}
export function marchPose(plan,now,sample){
 const data=plan.hangar,wall=now-plan.epoch;
 if(wall<0){
  const pose=sample(plan,plan.epoch);return {...pose,visible:false,door:0,phase:'Queued at hangar',queued:true};
 }
 let v=wall,holding=false;
 if(data?.orbit&&wall>=data.orbit.at){
  const z=wall-data.orbit.at;
  if(z<data.delay){
   const u=z/data.delay,extra=data.orbit.sample(u),s=sample(plan,plan.epoch+data.orbit.at);
   return {...s,...extra,altitude:(s.altitude??0)+extra.lift,inside:false,door:0,visible:true,phase:'Holding above HQ',holding:true,orbiting:true,progress:wall/plan.wallTotal};
  }
  v-=data.delay;
 }else if(!data?.orbit&&data?.delay>0&&wall>data.holdFrom){
  const natural=Math.max(1,data.holdEnd-data.holdFrom),L=natural+data.delay,z=wall-data.holdFrom;
  if(z>=L)v-=data.delay;
  else{
   // Speed eases down and back up, with no stop or sideways jump.
   const e=Math.min(260,natural*.20),slow=(natural-e)/(L-e);
   const lead=w=>w+(slow-1)*w*w/(2*e);
   v=data.holdFrom+(z<e?lead(z):z>L-e?natural-lead(L-z):slow*z+(1-slow)*e/2);
   holding=true;
  }
 }
 const s=sample(plan,plan.epoch+v);
 return {...s,holding,progress:Math.max(0,Math.min(1,wall/(plan.wallTotal??plan.total)))};
}
