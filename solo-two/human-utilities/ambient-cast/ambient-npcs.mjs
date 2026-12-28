// Ambient settlement citizens. Exact original safe centerlines; no economy/state effects.
import {parseCivilianCast} from '../civilian-v30.mjs';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)}, tau=Math.PI*2;
const wrap=x=>((x+Math.PI)%tau+tau)%tau-Math.PI, mixYaw=(a,b,t)=>a+wrap(b-a)*smooth(t);
function hash(s){let h=2166136261;for(let c of s){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0}
export function prep(r){const c=[0];for(let i=1;i<r.path.length;i++)c.push(c[i-1]+Math.hypot(r.path[i][0]-r.path[i-1][0],r.path[i][1]-r.path[i-1][1]));return {...r,c,total:c.at(-1)}}
export function sampleWalkPath(r,d){d=clamp(d,0,r.total);let i=1;while(i<r.c.length-1&&r.c[i]<d)i++;let a=r.path[i-1],b=r.path[i],t=(d-r.c[i-1])/Math.max(.00001,r.c[i]-r.c[i-1]);return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]}
function heading(r,d,sign){let a=sampleWalkPath(r,d-.26),b=sampleWalkPath(r,d+.26);return Math.atan2((b[0]-a[0])*sign,(b[1]-a[1])*sign)}
// Stop points are all on the proven pedestrian route, not interpolated through buildings.
export function attachStops(r,points=[]){const n=r.total>=9?4:3;let stops=[];
 const projected=points.map(q=>{let best={q,d:Infinity,along:0};for(let i=1;i<r.path.length;i++){let a=r.path[i-1],b=r.path[i],dx=b[0]-a[0],dz=b[1]-a[1],t=clamp(((q.x-a[0])*dx+(q.z-a[1])*dz)/Math.max(.00001,dx*dx+dz*dz),0,1),d=Math.hypot(q.x-a[0]-dx*t,q.z-a[1]-dz*t);if(d<best.d)best={q,d,along:r.c[i-1]+t*(r.c[i]-r.c[i-1])}}return best});let used=new Set();
 for(let i=0;i<n;i++){let target=i*r.total/(n-1),step=r.total/(n-1);if(i>0&&i<n-1){let candidate=projected.filter(c=>c.d<=7&&!used.has(c.q.name)&&Math.abs(c.along-target)<step*.34).sort((a,b)=>a.d-b.d)[0];if(candidate)target=candidate.along}
 let p=sampleWalkPath(r,target),choices=points.filter(q=>!used.has(q.name)).map(q=>({q,d:Math.hypot(q.x-p[0],q.z-p[1])})).sort((a,b)=>a.d-b.d),near=choices[0],atBuilding=near&&near.d<=7;if(atBuilding)used.add(near.q.name);stops.push({distance:target,p,lookAt:atBuilding?[near.q.x,near.q.z]:null,destination:atBuilding?near.q.name:'Footpath rest point'})}
 return {...r,stops}}
export function makeSchedule(r,speed=.82){let seed=hash(r.id),ss=r.stops??attachStops(r).stops,n=ss.length;
 // Some trips visit all stops, some bypass an intermediate stop; every circuit returns home.
 let order=n===4?(seed%2?[0,1,3,2,0,2,3,1]:[0,2,3,1,0,1,3,2]):[0,1,2,0,2,1];
 let schedule=[],clock=0;
 for(let i=0;i<order.length;i++){let a=ss[order[i]],b=ss[order[(i+1)%order.length]],previous=ss[order[(i+order.length-1)%order.length]],dir=Math.sign(b.distance-a.distance),arrive=heading(r,a.distance,Math.sign(a.distance-previous.distance)),depart=heading(r,a.distance,dir),look=a.lookAt?Math.atan2(a.lookAt[0]-a.p[0],a.lookAt[1]-a.p[1]):arrive;
  let dwell=(order[i]===0?21:9)+(seed>>>((i%4)*6))%18,turn=2.2,dist=Math.abs(b.distance-a.distance),ramp=Math.min(.75,dist/speed*.5),travel=dist/speed+ramp;
  schedule.push({a,b,dir,arrive,depart,look,dwell,turn,dist,ramp,travel,start:clock});clock+=dwell+travel
 }return {schedule,period:clock,speed,seed}}
function easedDistance(u,g,speed){let r=g.ramp,t=g.travel;if(u<=r)return .5*speed*u*u/r;if(u>=t-r)return g.dist-.5*speed*(t-u)**2/r;return speed*(u-r*.5)}
export function poseAmbient(r,elapsed,speed=.82,phase=0,circuit=makeSchedule(r,speed)){
 let u=((elapsed+phase)%circuit.period+circuit.period)%circuit.period,g=circuit.schedule.findLast(x=>x.start<=u)||circuit.schedule[0];u-=g.start;
 if(u<g.dwell){let yaw=u<g.turn?mixYaw(g.arrive,g.look,u/g.turn):u>g.dwell-g.turn?mixYaw(g.look,g.depart,(u-g.dwell+g.turn)/g.turn):g.look;return {p:g.a.p,yaw,clip:'Idle',clipTime:u,blend:1,prev:'Idle',prevTime:u,moving:false,destination:g.a.destination,stop:true}}
 let t=u-g.dwell,d=easedDistance(t,g,speed),along=g.a.distance+d*g.dir,p=sampleWalkPath(r,along),yaw=heading(r,along,g.dir);
 return {p,yaw,clip:'Walk',clipTime:d/.60,blend:smooth(Math.min(t/.45,(g.travel-t)/.45)),prev:'Idle',prevTime:t<g.travel/2?g.dwell:0,moving:true,destination:g.b.destination,stop:false};
}
export async function createAmbientNPCs(scene,height,visibleAt=()=>true,applyFog=()=>{},opts={}){
 const base=new URL('./',import.meta.url);const [roster,layout,stops]=await Promise.all([fetch(new URL('roster.json',base)).then(r=>r.json()),fetch(new URL('ambient-routes.json',base)).then(r=>r.json()),fetch(new URL('errand-destinations.json',base)).then(r=>r.json())]);
 const routes=layout.routes.map(r=>{let route=attachStops(prep(r),stops[r.id]||[]),index=(route.rosterIndex??route.siteNumber)%roster.length,speed=.74+(index%5)*.04;return {...route,index,speed,circuit:makeSchedule(route,speed)}});
 const actors=[],max=Math.min(4,Math.max(1,opts.maxActive??3));let lastNow=null,sim=0,lastPlan=-Infinity,pending=false,latest=null,disposed=false;
 async function load(asset){let response=await fetch(new URL(asset+'-lod.glb.gz?v=cast-v42',base));if(!response.ok)throw Error('Ambient civilian asset unavailable');let raw=await response.arrayBuffer();if(new DataView(raw).getUint32(0,true)!==0x46546c67)raw=await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();return parseCivilianCast(raw,applyFog)}
 function remove(a){a.rig.dispose();actors.splice(actors.indexOf(a),1)}
 function eligible(r,v){return v.span<145&&Math.hypot(r.center[0]-v.x,r.center[1]-v.z)<Math.max(24,v.span*1.25)&&r.path.some(p=>visibleAt(p[0],p[1]))}
 function pose(r){return poseAmbient(r,sim,r.speed,(r.circuit.seed%1000)*.051,r.circuit)}
 const onScreen=(p,v)=>opts.onScreen?opts.onScreen(p[0],p[1]):Math.hypot(p[0]-v.x,p[1]-v.z)<Math.max(50,v.span*2);
 async function plan(v){if(pending||disposed)return;pending=true;try{
  // Stable residents only released when outside the padded camera, never just because they pause or cross a detail threshold.
  for(let a of [...actors])if(!eligible(a.route,v)&&!onScreen(pose(a.route).p,v))remove(a);
  let wanted=routes.filter(r=>eligible(r,v)&&!actors.some(a=>a.route.id===r.id)).sort((a,b)=>Math.hypot(a.center[0]-v.x,a.center[1]-v.z)-Math.hypot(b.center[0]-v.x,b.center[1]-v.z));
  if(actors.length<max&&wanted.length){let route=wanted[0],model=roster[route.index],rig=await load(model.asset);if(disposed||!latest||!eligible(route,latest)||actors.length>=max){rig.dispose();return}rig.root.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=true}});scene.add(rig.root);actors.push({route,rig,model,last:null})}
 }catch(e){console.warn('Ambient civilian unavailable',e)}finally{pending=false}}
 function update(now,view,paused=false){if(disposed)return false;latest=view;if(lastNow==null)lastNow=now;if(!paused)sim+=Math.min(.12,Math.max(0,(now-lastNow)/1000));lastNow=now;
  if(!paused&&now-lastPlan>750){lastPlan=now;plan(view)}
  for(let a of actors){let p=pose(a.route),[x,z]=p.p,active=visibleAt(x,z);a.rig.root.visible=active;if(!active)continue;
   a.rig.root.position.set(x,height(x,z)+.016,z);a.rig.root.rotation.y=p.yaw;
   if(paused){a.pauseAt??=now;let blend=smooth((now-a.pauseAt)/450);a.rig.pose('Idle',(now-a.pauseAt)/1000,p.clip,p.clipTime,blend)}else{a.pauseAt=null;a.rig.pose(p.clip,p.clipTime,p.prev,p.prevTime,p.blend)}a.last=p;
  }return false
 }
 return {update,actors,routes,roster,dispose(){disposed=true;for(let a of [...actors])remove(a)}}
}
