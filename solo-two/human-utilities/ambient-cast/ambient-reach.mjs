// Ambient settlement citizens. Exact original safe centerlines; no economy/state effects.
import {parseCivilianCast} from '../civilian-v30.mjs';
import * as T from '../../three.module.js';
import {REGIONS,roadA,roadB} from '../../reach-geography.mjs?v=compact21';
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
  let dwell=(order[i]===0?14:7)+(seed>>>((i%4)*6))%13,turn=2.0,dist=Math.abs(b.distance-a.distance),ramp=Math.min(.75,dist/speed*.5),travel=dist/speed+ramp;
  schedule.push({a,b,dir,arrive,depart,look,dwell,turn,dist,ramp,travel,start:clock,greet:(seed+i*17)%5===0&&dwell>11&&a.lookAt!=null});clock+=dwell+travel
 }return {schedule,period:clock,speed,seed}}
function easedDistance(u,g,speed){let r=g.ramp,t=g.travel;if(u<=r)return .5*speed*u*u/r;if(u>=t-r)return g.dist-.5*speed*(t-u)**2/r;return speed*(u-r*.5)}
// Keep the route, turn and animation phase continuous. Each stable resident has
// its own stride, visits, rests and occasional real authored greeting.
export function poseAmbient(r,elapsed,speed=.82,phase=0,circuit=makeSchedule(r,speed),stride=.60){
 let u=((elapsed+phase)%circuit.period+circuit.period)%circuit.period,g=circuit.schedule.findLast(x=>x.start<=u)||circuit.schedule[0];u-=g.start;
 if(u<g.dwell){
  let turning=u<g.turn||u>g.dwell-g.turn,begin=u<g.turn,turnT=begin?u/g.turn:(u-g.dwell+g.turn)/g.turn;
  let from=begin?g.arrive:g.look,to=begin?g.look:g.depart,yaw=turning?mixYaw(from,to,turnT):g.look;
  let turnAmount=Math.abs(wrap(to-from)),waveTime=u-g.turn-1.4;
  if(turning&&turnAmount>.25){let step=Math.sin(Math.PI*clamp(turnT,0,1));return {p:g.a.p,yaw,clip:'Walk',clipTime:turnT*(turnAmount>1.5?1.5:1),blend:.52*step,prev:'Idle',prevTime:u,moving:false,turning:true,destination:g.a.destination,stop:true}}
  if(g.greet&&!turning&&waveTime>=0&&waveTime<3.4){
   let wt=clamp((waveTime-.35)/2.45,0,1)*2.4,blend=smooth(Math.min(waveTime/.55,(3.4-waveTime)/.55));return {p:g.a.p,yaw,clip:'Greet',clipTime:wt,blend,prev:'Idle',prevTime:u,moving:false,turning:false,destination:g.a.destination,stop:true}
  }
  return {p:g.a.p,yaw,clip:'Idle',clipTime:u,blend:1,prev:'Idle',prevTime:u,moving:false,turning:false,destination:g.a.destination,stop:true}
 }
 let t=u-g.dwell,d=easedDistance(t,g,speed),along=g.a.distance+d*g.dir,p=sampleWalkPath(r,along),yaw=heading(r,along,g.dir);
 return {p,yaw,clip:'Walk',clipTime:d/stride,blend:smooth(Math.min(t/.7,(g.travel-t)/.7)),prev:'Idle',prevTime:t<g.travel/2?g.dwell:0,moving:true,turning:false,destination:g.b.destination,stop:false};
}
// Exact V42 detail meshes are already in the original game preview. Preserve
// their geometry, skin weights and colors while combining nearby roughness
// values into three draw calls instead of 24–30 primitives per person.
export function batchCivilian(rig,applyFog=()=>{}){
 let meshes=rig.skinnedMeshes;if(!meshes.length)return rig;let first=meshes[0],parent=first.parent;
 if(!meshes.every(m=>m.parent===parent&&m.skeleton===first.skeleton&&m.bindMatrix.equals(first.bindMatrix)&&m.matrix.equals(first.matrix)))return rig;
 let buckets=new Map();
 for(let m of meshes){
  let mat=m.material,g=m.geometry;if(!g.attributes.position||!g.attributes.normal||!g.attributes.skinIndex||!g.attributes.skinWeight)return rig;
  let k=mat.metalness>.2?'metal':mat.roughness<.54?'polish':'cloth';if(!buckets.has(k))buckets.set(k,[]);buckets.get(k).push(m)
 }
 let newMeshes=[],materials=[];
 for(let [k,group] of buckets){
  const nv=group.reduce((n,m)=>n+m.geometry.attributes.position.count,0),ni=group.reduce((n,m)=>n+(m.geometry.index?.count??m.geometry.attributes.position.count),0);
  const position=new Float32Array(nv*3),normal=new Float32Array(nv*3),colors=new Float32Array(nv*3),joints=new Uint16Array(nv*4),weights=new Float32Array(nv*4),indices=nv<65536?new Uint16Array(ni):new Uint32Array(ni);
  let offset=0,ii=0;
  for(let m of group){let g=m.geometry,a=g.attributes,n=a.position.count,c=m.material.color;
   // Standard glTF numeric attributes are contiguous. Only normalized
   // inputs need component decoding, otherwise typed-array copies avoid
   // allocating thousands of temporary arrays during a mobile LOD switch.
   function copy(attr,dst,base,components){
    if(!attr.normalized&&attr.itemSize===components){dst.set(attr.array,base);return}
    for(let i=0;i<n;i++){let j=base+i*components;dst[j]=attr.getX(i);dst[j+1]=attr.getY(i);dst[j+2]=attr.getZ(i);if(components===4)dst[j+3]=attr.getW(i)}
   }
   copy(a.position,position,offset*3,3);copy(a.normal,normal,offset*3,3);copy(a.skinIndex,joints,offset*4,4);copy(a.skinWeight,weights,offset*4,4);
   for(let i=0;i<n;i++){let j=(offset+i)*3;colors[j]=c.r*(a.color?.getX(i)??1);colors[j+1]=c.g*(a.color?.getY(i)??1);colors[j+2]=c.b*(a.color?.getZ(i)??1)}
   for(let i=0;i<(g.index?.count??n);i++)indices[ii++]=offset+(g.index?.getX(i)??i);offset+=n;
  }
  let g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(position,3));g.setAttribute('normal',new T.BufferAttribute(normal,3));g.setAttribute('color',new T.BufferAttribute(colors,3));g.setAttribute('skinIndex',new T.BufferAttribute(joints,4));g.setAttribute('skinWeight',new T.BufferAttribute(weights,4));g.setIndex(new T.BufferAttribute(indices,1));g.computeBoundingSphere();
  let mat=new T.MeshStandardMaterial({name:'Civilian '+k,vertexColors:true,roughness:k==='cloth'?.76:k==='metal'?.50:.40,metalness:k==='metal'?.62:0,side:T.DoubleSide});applyFog(mat);materials.push(mat);
  let m=new T.SkinnedMesh(g,mat);m.name='Batched civilian '+k;m.bindMode=first.bindMode;m.position.copy(first.position);m.quaternion.copy(first.quaternion);m.scale.copy(first.scale);m.bind(first.skeleton,first.bindMatrix);m.frustumCulled=false;m.castShadow=false;m.receiveShadow=true;parent.add(m);newMeshes.push(m);
 }
 for(let m of meshes){m.removeFromParent();m.geometry.dispose()}
 const dispose=rig.dispose;rig.skinnedMeshes=newMeshes;rig.dispose=()=>{dispose();for(let m of materials)m.dispose()};
 return rig;
}
// Derive gait length from the original motion clip's grounded stance rather
// than running every character's legs at an arbitrary common cadence.
export function calibrateStride(rig){
 const feet=['Foot.L','Foot.R'].map(n=>rig.nodes.find(o=>o.name===n));if(feet.some(f=>!f))return .60;
 const duration=rig.clips.Walk.duration,frames=36,pts=[];let V=new T.Vector3();
 for(let i=0;i<frames;i++){rig.pose('Walk',duration*i/frames);pts.push(feet.map(f=>f.getWorldPosition(V).clone()))}
 const strides=[];for(let f=0;f<2;f++){let ground=Math.min(...pts.map(p=>p[f].y));for(let i=0;i<frames;i++){let a=pts[i][f],b=pts[(i+1)%frames][f];if(a.y<=ground+.027&&b.y<=ground+.027&&b.z<a.z-.004)strides.push((a.z-b.z)*frames)}}
 strides.sort((a,b)=>a-b);return clamp(strides[Math.floor(strides.length*.5)]||.6,.42,.94);
}
// Reach paths follow sidewalk centers, including the raised original
// harbour curbs and later district curbs. Grounding against bare terrain
// alone sank ankles/boots into these slabs.
export function pedestrianGround(x,z,height){
 let y=height(x,z),lane=Math.abs(x-roadA(z))<=Math.abs(x-roadB(z))?0:1,road=lane?roadB:roadA,offset=Math.abs(x-road(z));
 if(Math.abs(offset-5)>1.04)return y;
 if(lane===0&&z>-48.9&&z<97.9)return Math.max(y,.23);
 if(z<-165.2&&REGIONS.some(a=>a.index&&a.lane===lane&&Math.abs(z-a.z)<100))return Math.max(y,height(road(z),z)+.27);
 return y;
}
export async function createAmbientNPCs(scene,height,visibleAt=()=>true,applyFog=()=>{},opts={}){
 const base=new URL('./',import.meta.url);const [roster,layout,stops]=await Promise.all([fetch(new URL('roster.json',base)).then(r=>r.json()),fetch(new URL('ambient-routes-reach.json?v=compact21',base)).then(r=>r.json()),fetch(new URL('errand-destinations-reach.json?v=compact21',base)).then(r=>r.json())]);
 const routes=layout.routes.map(r=>{let route=attachStops(prep(r),stops[r.id]||[]),index=(route.rosterIndex??route.siteNumber)%roster.length,speed=.63+(index%7)*.032;return {...route,index,speed,circuit:makeSchedule(route,speed)}});
 const actors=[],max=Math.min(5,Math.max(1,opts.maxActive??4));let lastNow=null,sim=0,lastPlan=-Infinity,pending=false,latest=null,disposed=false;
 // Contact shadows are small, terrain-aligned and only rendered with the actor.
 const shadowGeo=new T.PlaneGeometry(.96,.76),shadowMat=new T.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,uniforms:{},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 v;void main(){float d=length((v-.5)*2.);float a=(1.-smoothstep(.05,1.,d))*.28;gl_FragColor=vec4(.06,.055,.04,a);}'});
 async function load(asset,detail){let url=detail?new URL('../greeting-refit/'+asset+'.glb.gz?v=cast-v42',base):new URL(asset+'-lod.glb.gz?v=cast-v42',base),response=await fetch(url);if(!response.ok)throw Error('Ambient civilian asset unavailable');let raw=await response.arrayBuffer();if(new DataView(raw).getUint32(0,true)!==0x46546c67)raw=await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();let rig=batchCivilian(parseCivilianCast(raw,applyFog),applyFog);let stride=calibrateStride(rig);rig.pose('Idle',0);let feet=['Foot.L','Foot.R'].map(n=>rig.nodes.find(o=>o.name===n)),ground=feet.map(f=>f?.getWorldPosition(new T.Vector3()).y??.1);rig.root.userData.groundAnkles=ground;rig.root.userData.feet=feet;rig.root.userData.detail=detail;rig.root.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=true}});return {rig,stride}}
 function remove(a){a.rig.dispose();a.shadow.removeFromParent();actors.splice(actors.indexOf(a),1)}
 const pose=(r,stride=.60)=>poseAmbient(r,sim,r.speed,(r.circuit.seed%1000)*.051,r.circuit,stride);
 const range=(r,v)=>{let p=pose(r).p;return Math.hypot(p[0]-v.x,p[1]-v.z)};
 function eligible(r,v){let p=pose(r).p;return v.span<145&&range(r,v)<Math.max(20,v.span*.96)&&visibleAt(p[0],p[1])}
 const onScreen=(p,v)=>opts.onScreen?opts.onScreen(p[0],p[1]):Math.hypot(p[0]-v.x,p[1]-v.z)<Math.max(18,v.span*1.06);
 const detailWanted=(r,v,currently=false)=>v.span<(currently?52:38)&&range(r,v)<Math.max(currently?20:14,v.span*(currently?.8:.63))&&(opts.detailAllowed?.()??true);
 async function plan(v){if(pending||disposed)return;pending=true;try{
  // Do not unload a person just because they stop, turn or change route.
  for(let a of [...actors]){let p=pose(a.route).p;if(!eligible(a.route,v)&&(!onScreen(p,v)||!visibleAt(p[0],p[1])))remove(a)}
  let ranked=actors.slice().sort((a,b)=>range(a.route,v)-range(b.route,v)),detailLimit=v.span<22?2:1;
  for(let a of ranked){let desired=ranked.indexOf(a)<detailLimit&&detailWanted(a.route,v,a.detail);if(desired===a.detail)continue;
   let {rig,stride}=await load(a.model.asset,desired);if(disposed||!actors.includes(a)||!latest){rig.dispose();return}
   let old=a.rig;rig.root.visible=false;scene.add(rig.root);a.rig=rig;a.stride=stride;a.detail=desired;a.last=null;old.dispose();return;
  }
  let wanted=routes.filter(r=>eligible(r,v)&&!actors.some(a=>a.route.id===r.id)).sort((a,b)=>range(a,v)-range(b,v));
  if(actors.length<max&&wanted.length){let route=wanted[0],model=roster[route.index],detail=detailWanted(route,v)&&actors.filter(a=>a.detail).length<detailLimit,{rig,stride}=await load(model.asset,detail);
   if(disposed||!latest||!eligible(route,latest)||actors.length>=max){rig.dispose();return}
   let shadow=new T.Mesh(shadowGeo,shadowMat);shadow.rotation.x=-Math.PI/2;shadow.visible=false;scene.add(shadow,rig.root);actors.push({route,rig,model,last:null,stride,detail,shadow})
  }
 }catch(e){console.warn('Ambient civilian unavailable',e)}finally{pending=false}}
 const feetVec=new T.Vector3();
 function update(now,view,paused=false){if(disposed)return false;latest=view;if(lastNow==null)lastNow=now;if(!paused)sim+=Math.min(.20,Math.max(0,(now-lastNow)/1000));lastNow=now;
  if(!paused&&now-lastPlan>550){lastPlan=now;plan(view)}
  for(let a of actors){let p=pose(a.route,a.stride),[x,z]=p.p,active=visibleAt(x,z)&&onScreen(p.p,view);a.rig.root.visible=a.shadow.visible=active;if(!active)continue;
   let y=pedestrianGround(x,z,height);a.rig.root.position.set(x,y+.027,z);a.rig.root.rotation.y=p.yaw;
   if(paused){a.pauseAt??=now;let blend=smooth((now-a.pauseAt)/450);a.rig.pose('Idle',(now-a.pauseAt)/1000,p.clip,p.clipTime,blend)}else{a.pauseAt=null;a.rig.pose(p.clip,p.clipTime,p.prev,p.prevTime,p.blend)}
   // Fit the lowest contacting boot to the local (possibly sloped) path.
   // Cap the correction so swing feet remain visibly raised.
   let correction=-Infinity;for(let i=0;i<2;i++){let f=a.rig.root.userData.feet[i];if(!f)continue;f.getWorldPosition(feetVec);let delta=pedestrianGround(feetVec.x,feetVec.z,height)+a.rig.root.userData.groundAnkles[i]-feetVec.y+.02;correction=Math.max(correction,delta)}
   if(Number.isFinite(correction))a.rig.root.position.y+=clamp(correction,-.075,.12);
   a.shadow.position.set(x,y+.039,z);a.shadow.rotation.set(-Math.PI/2,0,p.yaw);a.last=p;
  }return false
 }
 return {update,actors,routes,roster,dispose(){disposed=true;for(let a of [...actors])remove(a);shadowGeo.dispose();shadowMat.dispose()}}
}
