import {missions,start,pick} from './stories.mjs';
export {missions,start,pick};
export const saveKey='breakwater.solo2.field-events.v1';
export const storyRequirements={
 'last-light':['wash-beacon'],
 'road-home':['south-recovery-survey']
};
export const newJournal=()=>({stories:{},delivery:null,receipt:null});
export function readJournal(storage){try{let v=JSON.parse(storage.getItem(saveKey));if(v&&typeof v.stories==='object'&&v.stories)return {...newJournal(),...v};}catch{}return newJournal()}
export function writeJournal(storage,journal){try{const previous=readJournal(storage),stories={...previous.stories};for(const [id,state] of Object.entries(journal.stories))if(!stories[id]||state.step>=stories[id].step)stories[id]=state;storage.setItem(saveKey,JSON.stringify({stories,delivery:previous.delivery?.arrivalAt!=null?previous.delivery:journal.delivery??previous.delivery,receipt:previous.receipt??journal.receipt}));return true}catch{return false}}
export function availableStory(id,seen){return storyRequirements[id]?.every(s=>seen.has(s))??false}
export function availableRoads(network,seen){let stops=new Map(network.stops.map(s=>[s.id,s]));return network.routes.filter(r=>{const a=stops.get(r.from),b=stops.get(r.to);return a?.siteId&&b?.siteId&&seen.has(a.siteId)&&seen.has(b.siteId)&&r.points.length>1}).sort((a,b)=>a.length-b.length)}
export function startDelivery(route,t){return {routeId:route.id,startedAt:t,durationMs:Math.max(8000,Math.ceil(route.length/4.1*1000)),unloadMs:6000}}
export function deliveryPhase(delivery,t){const elapsed=Math.max(0,t-delivery.startedAt);if(elapsed<delivery.durationMs)return {phase:'travel',progress:elapsed/delivery.durationMs};if(elapsed<delivery.durationMs+delivery.unloadMs)return {phase:'unload',progress:(elapsed-delivery.durationMs)/delivery.unloadMs};return {phase:'arrived',progress:1}}
export function takeReceipt(journal,t){if(journal.receipt||!journal.delivery||(journal.delivery.actorId?liveDeliveryPhase(journal.delivery,t):deliveryPhase(journal.delivery,t)).phase!=='arrived')return journal;return {...journal,receipt:{at:t,kind:'civilian supply crate (preview only)'}}}
export function routePoint(points,p){const lengths=[0];for(let i=1;i<points.length;i++)lengths.push(lengths.at(-1)+Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]));let d=lengths.at(-1)*Math.max(0,Math.min(1,p));let i=lengths.findIndex((l,j)=>j>0&&l>=d);if(i<1)return points.at(-1);let a=points[i-1],b=points[i],f=(d-lengths[i-1])/(lengths[i]-lengths[i-1]||1);return [a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f]}
export function actorRouteId(actor){return actor.legRoute??actor.pose?.legRoute??actor.r?.id??actor.id}
export function liveDispatchOptions(network,seen,actors,visible=()=>true){
 const roads=new Map(availableRoads(network,seen).map(r=>[r.id,r]));
 return actors.flatMap(actor=>{
  const route=roads.get(actorRouteId(actor)),p=actor.pose;if(!route||!p?.active||p.docked||(Object.hasOwn(p,'destinationStop')&&p.destinationStop==null)||!visible(p.x,p.z)||!Number.isFinite(p.x)||!Number.isFinite(p.z)||p.velocity<.2)return [];
  return [{actor,route}];
 });
}
export function trackDispatch(option,now){
 const {actor,route}=option,p=actor.pose;
 const from=route.points[0],to=route.points.at(-1),dest=p.destinationStop??actor.destinationStop??p.destination??p.toStop??actor.destination??actor.toStop;
 // Heading of the actual asset distinguishes route direction when runtime doesn't report stop identity.
 const nearestSegment=route.points.slice(1).map((b,i)=>{let a=route.points[i],mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2;return {a,b,dist:Math.hypot(p.x-mx,p.z-mz)}}).sort((a,b)=>a.dist-b.dist)[0];
 const direction=nearestSegment?(nearestSegment.b[0]-nearestSegment.a[0])*Math.sin(p.yaw)+(nearestSegment.b[1]-nearestSegment.a[1])*Math.cos(p.yaw):1;
 const target=Array.isArray(p.destinationPoint)&&p.destinationPoint.length===2?p.destinationPoint:(dest===route.from?from:dest===route.to?to:direction<0?from:to);
 return {actorId:actor.id,routeId:route.id,startedAt:now,target,destinationStop:dest??(target===from?route.from:route.to),arrivalAt:null,unloadMs:6000};
}
export function observeDispatch(delivery,actor,t,visible=()=>true){
 if(!delivery?.actorId||delivery.arrivalAt!==null||!actor||actor.id!==delivery.actorId||!actor.pose)return delivery;
 let p=actor.pose;if((!p.active&&!p.docked)||!visible(p.x,p.z))return delivery;
 const distance=Math.hypot(p.x-delivery.target[0],p.z-delivery.target[1]);
 // Accept the observed existing actor physically near the known stop with slow arrival, never a clock-only arrival.
 return distance<=2.0&&p.velocity<.9?{...delivery,arrivalAt:t}:delivery;
}
export function liveDeliveryPhase(delivery,t){if(delivery.arrivalAt===null)return {phase:'travel',progress:0};let p=Math.max(0,t-delivery.arrivalAt)/(delivery.unloadMs||6000);return p<1?{phase:'unload',progress:p}:{phase:'arrived',progress:1}}
