import * as T from '../three.module.js';
import {roadDistance,inAI,CROSS,roadA,roadB,roadX,LANES} from '../reach-geography.mjs?v=compact21';
const types={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}, comps={5126:Float32Array,5125:Uint32Array,5123:Uint16Array,5121:Uint8Array,5122:Int16Array};
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export async function parseVehicle(raw,applyFog=()=>{}){
 const dv=new DataView(raw),n=dv.getUint32(12,true),d=JSON.parse(new TextDecoder().decode(new Uint8Array(raw,20,n))),bin=n+28;
 if(dv.getUint32(0,true)!==0x46546c67)throw Error('not glb');
 const attr=i=>{let a=d.accessors[i],bv=d.bufferViews[a.bufferView],C=comps[a.componentType],k=types[a.type],o=bin+(bv.byteOffset||0)+(a.byteOffset||0),sz=k*C.BYTES_PER_ELEMENT,s=bv.byteStride||sz;if(s===sz&&o%C.BYTES_PER_ELEMENT===0)return new T.BufferAttribute(new C(raw,o,a.count*k),k,a.normalized||false);let out=new C(a.count*k);for(let i=0;i<a.count;i++)out.set(new C(raw,o+i*s,k),i*k);return new T.BufferAttribute(out,k,a.normalized||false)};
 const textures=await Promise.all((d.textures||[]).map(async t=>{let im=d.images[t.source],v=d.bufferViews[im.bufferView],blob=new Blob([new Uint8Array(raw,bin+(v.byteOffset||0),v.byteLength)],{type:im.mimeType});let tex=new T.Texture(await createImageBitmap(blob));tex.flipY=false;tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.needsUpdate=true;return tex}));
 const mats=d.materials.map(m=>{let p=m.pbrMetallicRoughness||{},c=p.baseColorFactor||[1,1,1,1],m0=new T.MeshStandardMaterial({color:new T.Color().setRGB(...c.slice(0,3)),map:textures[p.baseColorTexture?.index]||null,metalness:p.metallicFactor??0,roughness:p.roughnessFactor??.8,side:T.DoubleSide});applyFog(m0);return m0});
 const groups=d.nodes.map(node=>{let o=new T.Group;o.name=node.name||'';if(node.translation)o.position.fromArray(node.translation);if(node.rotation)o.quaternion.fromArray(node.rotation);if(node.scale)o.scale.fromArray(node.scale);if(node.matrix)new T.Matrix4().fromArray(node.matrix).decompose(o.position,o.quaternion,o.scale);if(node.mesh!=null)for(let p of d.meshes[node.mesh].primitives){let g=new T.BufferGeometry;for(let [key,name] of [['POSITION','position'],['NORMAL','normal'],['TEXCOORD_0','uv']])if(p.attributes[key]!=null)g.setAttribute(name,attr(p.attributes[key]));if(p.indices!=null)g.setIndex(attr(p.indices));let mesh=new T.Mesh(g,mats[p.material]);mesh.receiveShadow=true;o.add(mesh)}return o});
 d.nodes.forEach((n,i)=>{for(let j of n.children||[])groups[i].add(groups[j])});let root=new T.Group;for(let i of d.scenes[d.scene||0].nodes)root.add(groups[i]);root.visible=false;let wheels=groups.filter(o=>/^WHEEL_[A-Z]+_[LR]_(FRONT|REAR)$/.test(o.name)).map(o=>({o,q:o.quaternion.clone()}));return {root,wheels,dispose(){root.removeFromParent();root.traverse(o=>{if(o.isMesh)o.geometry.dispose()});mats.forEach(m=>m.dispose());textures.forEach(t=>{t.image?.close?.();t.dispose()})}};
}
function pathInfo(route){let pts=route.points,cum=[0];for(let i=1;i<pts.length;i++)cum.push(cum[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));return {...route,cum,total:cum.at(-1)}}
export function sampleRoute(r,x){let d=clamp(x,0,r.total),lo=0,hi=r.cum.length-1;while(hi-lo>1){let m=(lo+hi)>>1;if(r.cum[m]<=d)lo=m;else hi=m}let t=(d-r.cum[lo])/(r.cum[hi]-r.cum[lo]||1),a=r.points[lo],b=r.points[hi];return [T.MathUtils.lerp(a[0],b[0],t),T.MathUtils.lerp(a[1],b[1],t)]}
function roadGeometry(routes,height){let pos=[],colors=[],col=new T.Color(0x776c55);for(let route of routes){let r=pathInfo(route);for(let i=1;i<r.points.length;i++){let a=r.points[i-1],b=r.points[i],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);if(l<.01)continue;let k=Math.ceil(l/.6);for(let j=0;j<k;j++){let aa=[a[0]+dx*j/k,a[1]+dz*j/k],bb=[a[0]+dx*(j+1)/k,a[1]+dz*(j+1)/k];let px=-dz/l*1.35,pz=dx/l*1.35;
 for(let side of [-.75,.75]){let vx=px*side,vz=pz*side,wx=px*.19,wz=pz*.19;
 let p=[aa[0]+vx-wx,aa[1]+vz-wz],q=[aa[0]+vx+wx,aa[1]+vz+wz],s=[bb[0]+vx-wx,bb[1]+vz-wz],t=[bb[0]+vx+wx,bb[1]+vz+wz];for(let z of [p,q,s,q,t,s]){pos.push(z[0],height(...z)+.045,z[1]);colors.push(col.r,col.g,col.b)}}}}}let g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();return g}

const smooth=t=>t*t*(3-2*t);
export function easedProgress(u){u=clamp(u,0,1);const a=.16,v=1/(1-a),r=x=>v*a*(x**3-.5*x**4);return u<a?r(u/a):u>1-a?1-r((1-u)/a):v*(u-a/2)}
export function smoothRoute(r,d){const a=sampleRoute(r,d-.55),b=sampleRoute(r,d),c=sampleRoute(r,d+.55);return[(a[0]+6*b[0]+c[0])/8,(a[1]+6*b[1]+c[1])/8]}
export function trafficPose(a,t,height){
 const {r,model,travel,wait,period,phase}=a,u=((t+phase)%period+period)%period,returning=u>=travel+wait,leg=u-(returning?travel+wait:0),inDock=u>=2*travel+wait,progress=easedProgress(leg/travel),dist=(returning?1-progress:progress)*r.total,p=smoothRoute(r,dist);
 let before=smoothRoute(r,dist-1.75),after=smoothRoute(r,dist+1.75);
 if(returning&&!r.compactReverse)[before,after]=[after,before];let dx=after[0]-before[0],dz=after[1]-before[1],dy=height(...after)-height(...before),yaw=Math.atan2(dx,dz),pitch=-Math.atan2(dy,Math.hypot(dx,dz));let turnaround=!returning&&leg>travel;
 if(turnaround&&!r.compactReverse){let f=smooth(clamp((leg-travel)/wait,0,1));yaw+=Math.PI*f;pitch*=1-f}
 const velocity=leg>travel?0:(easedProgress((leg+.04)/travel)-easedProgress((leg-.04)/travel))*r.total/.08;
 let front=smoothRoute(r,dist+3),back=smoothRoute(r,dist-3),headingA=Math.atan2(p[0]-back[0],p[1]-back[1]),headingB=Math.atan2(front[0]-p[0],front[1]-p[1]),bend=Math.atan2(Math.sin(headingB-headingA),Math.cos(headingB-headingA));
 const roll=clamp(-bend*.10*velocity/4,-.07,.07)*(returning?-1:1),suspension=velocity>0?.013*Math.sin(dist*3.4):0;
 return {x:p[0],z:p[1],y:height(...p)+.025+suspension,yaw,pitch:clamp(pitch,-.19,.19),roll,active:!inDock,dist,wheelDistance:returning&&!r.compactReverse?2*r.total-dist:dist,velocity,docked:inDock};
}

// Each logical actor has a permanent home and a collision-verified itinerary.
export function itineraryActor(record,routes,model,period){return {...record,model,period,scale:.85,asset:null,pose:null,trips:record.trips.map(trip=>({...trip,legs:trip.legs.map(l=>({...l,r:routes.get(l.route)}))}))}}
function legDistance(l,u){let f=T.MathUtils.lerp(l.startFraction??0,l.endFraction??1,clamp(u,0,1));return (l.reverse?1-f:f)*l.r.total}
function legHeading(l,d){let before=smoothRoute(l.r,d-1.75),after=smoothRoute(l.r,d+1.75);if(l.reverse)[before,after]=[after,before];return Math.atan2(after[0]-before[0],after[1]-before[1])}
function angle(a,b,t){return a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*t}
export function itineraryPose(a,seconds,height){
 let t=((seconds%a.period)+a.period)%a.period,trip=null,previous=null,next=null;
 for(let q of a.trips){let duration=q.legs.reduce((s,l)=>s+l.travel+l.wait,0);if(t>=q.start&&t<q.start+duration){trip=q;break}if(t>=q.start+duration)previous=q;else if(!next)next=q}
 if(!trip){let prev=previous??a.trips.at(-1),nxt=next??a.trips[0],l=prev?.legs.at(-1),k=nxt?.legs[0],yaw=l?legHeading(l,legDistance(l,1)):0,end=previous?previous.start+previous.legs.reduce((s,l)=>s+l.travel+l.wait,0):-100;if(k)yaw=legHeading(k,legDistance(k,0));return {x:a.home[0],z:a.home[1],y:height(...a.home)+.025,yaw,pitch:0,roll:0,velocity:0,wheelDistance:0,active:true,docked:true,home:true,legRoute:null,progress:0,destinationStop:null,destinationPoint:a.home}}
 let elapsed=t-trip.start,odometer=0,idx=0;
 for(;idx<trip.legs.length-1;idx++){let l=trip.legs[idx],dur=l.travel+l.wait;if(elapsed<dur)break;elapsed-=dur;odometer+=Math.abs(legDistance(l,1)-legDistance(l,0))}
 let l=trip.legs[idx],u=easedProgress(elapsed/l.travel),dist=legDistance(l,u),p=smoothRoute(l.r,dist),docked=elapsed>=l.travel,yaw=legHeading(l,dist),future=trip.legs[idx+1]??a.trips[(a.trips.indexOf(trip)+1)%a.trips.length]?.legs[0],velocity=docked?0:Math.abs(legDistance(l,easedProgress((elapsed+.04)/l.travel))-legDistance(l,easedProgress((elapsed-.04)/l.travel)))/.08;
 let before=smoothRoute(l.r,dist-1.75),after=smoothRoute(l.r,dist+1.75);if(l.reverse)[before,after]=[after,before];let pitch=-Math.atan2(height(...after)-height(...before),Math.hypot(after[0]-before[0],after[1]-before[1])),roll=0;
 if(docked&&future){yaw=angle(yaw,legHeading(future,legDistance(future,0)),smooth(clamp((elapsed-l.travel)/Math.min(4,l.wait),0,1)));pitch*=1-smooth(clamp((elapsed-l.travel)/Math.min(4,l.wait),0,1))}
 return {x:p[0],z:p[1],y:height(...p)+.025+(velocity>.1?.013*Math.sin(dist*3.4):0),yaw,pitch:clamp(pitch,-.19,.19),roll,active:true,docked,home:false,dist,wheelDistance:odometer+Math.abs(dist-legDistance(l,0)),velocity,legRoute:l.route,routeReverse:l.reverse,progress:u,destinationStop:(l.endFraction??1)<1?null:l.reverse?l.r.from:l.r.to,destinationPoint:smoothRoute(l.r,legDistance(l,1))};
}

// Runtime traffic is a persistent visual simulation. Every vehicle keeps its assigned
// routes, parks in a road shoulder bay, and advances only into free space.
const TRAFFIC_STEP=.05, GAP=.18;
// Exact high-detail GLB vertex bounds; the old decimator introduced a few
// stray LOD vertices (on some trucks several metres outside the actual body).
// Clamp only those outliers in root space and remove their incident triangles,
// retaining every authored vehicle mesh/material and every in-envelope face.
const BOUNDS={"van":[-0.98,-0.01,-2.26,0.98,2.06,2.29],"pickup":[-1.01,-0.01,-2.35,1.01,1.72,2.38],"service":[-0.84,-0.01,-1.69,0.84,1.74,1.72],"wagon":[-1.05,-0.01,-2.63,1.05,2.4,2.66],"recovery":[-1.03,-0.01,-2.45,1.03,2.11,2.48],"cairn":[-0.92,-0.01,-1.92,0.92,1.61,1.96],"bracken":[-0.96,-0.01,-2.15,0.96,2.01,2.18],"sable":[-1,-0.01,-2.2,1,2.05,2.23],"briar":[-1.09,-0.01,-2.85,1.09,2.57,2.88],"thorn":[-1.1,-0.01,-3.27,1.1,2.54,2.76],"alderflat":[-1.14,-0.01,-2.97,1.14,1.97,3.01],"moss":[-1.11,-0.01,-2.85,1.11,2.13,2.88],"reed":[-1.1,-0.01,-3.12,1.1,2.47,3.15],"silt":[-1.13,-0.01,-2.69,1.13,1.93,2.73],"heath":[-0.93,-0.01,-1.94,0.93,1.94,1.98],"granite":[-1.14,-0.01,-2.88,1.14,2.75,2.91],"lark":[-1.08,-0.01,-2.66,1.08,2.53,2.68],"gorse":[-1.19,-0.01,-3.18,1.19,2.59,3],"flax":[-1.11,-0.01,-2.77,1.11,2.32,2.81],"pebble":[-0.98,-0.01,-2.22,0.98,2.06,2.26]};
export function sanitizeReachLOD(asset,id){
 const b=BOUNDS[id];if(!b)return 0;
 const guard=new T.Box3(new T.Vector3(...b.slice(0,3)),new T.Vector3(...b.slice(3))).expandByScalar(.12),point=new T.Vector3;let clipped=0;
 asset.root.updateMatrixWorld(true);
 asset.root.traverse(o=>{if(!o.isMesh)return;let g=o.geometry,pos=g.attributes.position,inv=o.matrixWorld.clone().invert(),bad=new Set();
  for(let i=0;i<pos.count;i++){point.fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld);if(!guard.containsPoint(point)){bad.add(i);guard.clampPoint(point,point).applyMatrix4(inv);pos.setXYZ(i,point.x,point.y,point.z)}}
  if(!bad.size)return;clipped+=bad.size;let old=g.index,keep=[],N=old?.count??pos.count;
  for(let i=0;i<N;i+=3){let a=old?old.getX(i):i,b=old?old.getX(i+1):i+1,c=old?old.getX(i+2):i+2;if(!bad.has(a)&&!bad.has(b)&&!bad.has(c))keep.push(a,b,c)}
  g.setIndex(keep);pos.needsUpdate=true;g.computeBoundingBox();g.computeBoundingSphere()
 });
 return clipped;
}
function extents(a){let b=BOUNDS[a.model.id];return b?[(Math.max(Math.abs(b[2]),Math.abs(b[5]))+.12+(b[4]+.12)*Math.sin(.19))*a.scale,(Math.max(Math.abs(b[0]),Math.abs(b[3]))+.12)*a.scale]:[a.model.nominalArtScaleMetres[0]*a.scale/2,a.model.nominalArtScaleMetres[2]*a.scale/2]}

const JUNCTIONS=CROSS.flatMap((z,i)=>LANES.map(j=>({x:roadX(j,z),z,id:i*LANES.length+j,r:16}))).concat([10,127].map((z,i)=>({x:roadA(z),z,id:CROSS.length*LANES.length+i,r:8.5})));
function zoneAt(p,r=16){for(let j of JUNCTIONS){let radius=j.r+r-16;if(Math.abs(p.z-j.z)<radius&&Math.abs(p.x-j.x)<radius&&Math.hypot(p.x-j.x,p.z-j.z)<radius)return j}return null}
function loopSample(r,d){return sampleRoute(r,((d%r.total)+r.total)%r.total)}
function loopSmooth(r,d){let a=loopSample(r,d-2),b=loopSample(r,d),c=loopSample(r,d+2);return[(a[0]+2*b[0]+c[0])/4,(a[1]+2*b[1]+c[1])/4]}
function rotateRoute(r,start){let pts=r.points.slice(0,-1),p=pts.slice(start).concat(pts.slice(0,start));p.push(p[0]);return pathInfo({...r,points:p})}
function normalizedLoop(top,bottom,lane,baseLane=0){
 // Shared road edges meet exactly at the four lane corners. The old loops
 // briefly doubled back through the junction before turning north/south.
 let points=[],lo=bottom+lane,hi=top-lane;
 const add=(n,fn)=>{for(let i=0;i<n;i++)points.push(fn(i/n))};
 const ax=z=>roadX(baseLane,z)+lane,bx=z=>roadX(baseLane+1,z)-lane;
 add(Math.ceil((hi-lo)/2.5),t=>{let z=hi+(lo-hi)*t;return[ax(z),z]});
 add(Math.ceil((bx(lo)-ax(lo))/2.5),t=>[ax(lo)+(bx(lo)-ax(lo))*t,lo]);
 add(Math.ceil((hi-lo)/2.5),t=>{let z=lo+(hi-lo)*t;return[bx(z),z]});
 add(Math.ceil((bx(hi)-ax(hi))/2.5),t=>[bx(hi)+(ax(hi)-bx(hi))*t,hi]);
 points.push(points[0]);return points
}
function laneNormalizedActor(a){
 const trips=a.trips.map(trip=>({...trip,legs:trip.legs.map(l=>{
  let r=l.r,z=l.r.points.map(p=>p[1]),min=Math.min(...z),max=Math.max(...z);
  if(min>-160){
   let points=[],low=10,high=127,off=2.15;for(let z=high;z>low;z-=2)points.push([roadA(z)+off,z]);for(let a=0;a<=Math.PI;a+=Math.PI/12)points.push([roadA(low)+off*Math.cos(a),low-3.4*Math.sin(a)]);for(let z=low;z<high;z+=2)points.push([roadA(z)-off,z]);for(let a=0;a<=Math.PI;a+=Math.PI/12)points.push([roadA(high)-off*Math.cos(a),high+3.4*Math.sin(a)]);points.push(points[0]);return {...l,r:pathInfo({...r,points})}
  }
  let closest=z=>CROSS.reduce((best,p)=>Math.abs(p-z)<Math.abs(best-z)?p:best,CROSS[0]),left=Math.min(...r.points.map(p=>p[0])),baseLane=LANES.slice(0,-1).reduce((best,j)=>Math.abs(roadX(j,(min+max)/2)-left)<Math.abs(roadX(best,(min+max)/2)-left)?j:best,0),pts=normalizedLoop(closest(max),closest(min),1.7,baseLane);
  return {...l,r:pathInfo({...r,points:pts})}
 })}));
 return {...a,trips}
}
function pickBay(a,existing=[]){
 const first=a.trips[0].legs[0].r,pts=first.points.slice(0,-1),o=a.home,N=pts.length;
 let best=null;
 for(let i=0;i<N;i++){
  let p=pts[i],d=Math.hypot(p[0]-o[0],p[1]-o[1]);if(d>135||zoneAt({x:p[0],z:p[1]},23))continue;
  const m=pts[(i+N-2)%N],n=pts[(i+2)%N],dx=n[0]-m[0],dz=n[1]-m[1],len=Math.hypot(dx,dz);
  if(len<4)continue;
  let bend=Math.abs(Math.atan2(Math.sin(Math.atan2(p[0]-m[0],p[1]-m[1])-Math.atan2(n[0]-p[0],n[1]-p[1])),Math.cos(Math.atan2(p[0]-m[0],p[1]-m[1])-Math.atan2(n[0]-p[0],n[1]-p[1]))));
  if(bend>.17)continue;
  let rp=roadDistance(...p);if(rp<.85||rp>2.3)continue;
  let vx=dz/len,vz=-dx/len;
  for(let sign of [-1,1])for(let off of [2.7,2.95,3.2,3.4,3.65,3.9]){
   let park=[p[0]+vx*off*sign,p[1]+vz*off*sign],dist=roadDistance(...park);
   if(dist<4.55||dist>5.7||inAI(...park,2)||existing.some(p=>Math.hypot(p[0]-park[0],p[1]-park[1])<17.5))continue;
   let routes=[],valid=true;
   for(let trip of a.trips){
    let r=trip.legs[0].r,ix=0,gap=Infinity;
    for(let j=0;j<r.points.length-1;j++){let dis=Math.hypot(p[0]-r.points[j][0],p[1]-r.points[j][1]);if(dis<gap){ix=j;gap=dis}}
    if(gap>3){valid=false;break;}routes.push(rotateRoute(r,ix))
   }
   if(valid){let score=d+.6*Math.abs(dist-5.55)+bend*8;if(!best||score<best.score)best={park,routes,score}}
  }
 }
 if(!best)throw Error('Traffic shoulder bay not found: '+a.id);
 return best
}
function lanePath(r,park){
 const start=loopSmooth(r,0),px=park[0]-start[0],pz=park[1]-start[1];
 function at(d){const p=loopSmooth(r,d),q=1-smooth(clamp(Math.min(d,r.total-d)/9.5,0,1));return[p[0]+px*q,p[1]+pz*q]}
 let samples=[],n=Math.ceil(r.total/.45);
 for(let i=0;i<=n;i++){let d=i/n*r.total,p=at(d),b=at(clamp(d-.45,0,r.total)),f=at(clamp(d+.45,0,r.total));let yaw=Math.atan2(f[0]-b[0],f[1]-b[1]);samples.push([p[0],p[1],yaw])}
 return {total:r.total,route:r.id,samples}
}
function planarPose(a,d){
 let r=a.paths[a.tripIndex],u=clamp(d/r.total,0,1)*(r.samples.length-1),i=Math.min(r.samples.length-2,Math.floor(u)),f=u-i,b=r.samples[i],c=r.samples[i+1],yaw=angle(b[2],c[2],f);
 return {x:T.MathUtils.lerp(b[0],c[0],f),z:T.MathUtils.lerp(b[1],c[1],f),yaw};
}
// Separating-axis collision in X/Z using the vehicle's real design dimensions.
export function reachTrafficOverlap(a,p,b,q,margin=GAP){
 const A=a.extents??extents(a),B=b.extents??extents(b),al=A[0]+margin,aw=A[1]+margin,bl=B[0]+margin,bw=B[1]+margin,dx=q.x-p.x,dz=q.z-p.z;
 let broad=al+bl+aw+bw;if(Math.abs(dx)>broad||Math.abs(dz)>broad)return false;
 const ax=Math.sin(p.yaw),az=Math.cos(p.yaw),bx=Math.sin(q.yaw),bz=Math.cos(q.yaw),dot=ax*bx+az*bz,cross=ax*bz-az*bx,c=Math.abs(dot),s=Math.abs(cross);
 return Math.abs(dx*ax+dz*az)<al+bl*c+bw*s&&Math.abs(dx*az-dz*ax)<aw+bl*s+bw*c&&Math.abs(dx*bx+dz*bz)<bl+al*c+aw*s&&Math.abs(dx*bz-dz*bx)<bw+al*s+aw*c
}
export function createReachTrafficMotion(actors){
 let parking=[],states=actors.map(original=>{let a=laneNormalizedActor(original),bay=pickBay(a,parking);parking.push(bay.park);let paths=bay.routes.map(r=>lanePath(r,bay.park));return {...a,extents:extents(a),paths,park:bay.park,tripIndex:0,departure:a.trips[0].start,cycleStart:0,distance:0,odometer:0,travelled:0,speed:0,parked:true,completed:0,blocked:0,waited:0,planar:null,previous:null}}),seconds=0;
 for(let a of states){a.planar=planarPose(a,0);a.previous=a.planar;}
 const locks=new Map();
 function safeAt(a,p){
  let j=zoneAt(p);
  if(j&&locks.get(j.id)?.actor!==a)return false;
  return states.every(b=>a===b||!reachTrafficOverlap(a,p,b,b.planar))
 }
 function reserve(a,look){
  for(let d=0;d<=look;d+=.5){let j=zoneAt(planarPose(a,Math.min(a.paths[a.tripIndex].total,a.distance+d)));if(j&&!locks.has(j.id)){locks.set(j.id,{actor:a,entered:false});break}}
 }
 
 let maxBlock=0;
 function step(){
  seconds+=TRAFFIC_STEP;
  for(let [id,lock] of locks){let j=JUNCTIONS[id],inside=Math.hypot(lock.actor.planar.x-j.x,lock.actor.planar.z-j.z)<j.r+.01;if(inside)lock.entered=true;else if(lock.entered)locks.delete(id);}
 
  // Rotate equal-priority order over time; cars already travelling have priority
  // over those trying to merge from a parking bay.
  const order=states.slice().sort((a,b)=>(a.parked-b.parked)||(b.blocked-a.blocked)||a.departure-b.departure);
  for(let a of states)a.previous=a.planar;
  for(let a of order){
   if(a.parked&&seconds<a.departure)continue;
   // A vehicle pulls out only when the approaching traffic has passed.
   if(a.parked&&states.some(b=>b!==a&&!b.parked&&Math.hypot(b.planar.x-a.park[0],b.planar.z-a.park[1])<32))continue;
   let path=a.paths[a.tripIndex],leg=a.trips[a.tripIndex].legs[0],remaining=path.total-a.distance,target=Math.min(5.6,path.total/leg.travel),baseSpeed=Math.min(target,Math.sqrt(2*1.9*Math.max(remaining-.015,0)));
   // Probe the whole braking corridor so cars slow well before impact rather
   // than snapping to a halt on contact. SAT protects both parallel lanes.
   let look=Math.max(1.4,a.speed*a.speed/(2*2.8)+a.speed*.35+.7),free=look;reserve(a,look+.5);
   for(let d=.50;d<look+.49;d+=.50){if(!safeAt(a,planarPose(a,Math.min(path.total,a.distance+d)))){free=Math.max(0,d-.5);break}}
   if(free<look)baseSpeed=Math.min(baseSpeed,Math.sqrt(2*2.6*Math.max(0,free-.30)));
   let speed=clamp(baseSpeed,a.speed-2.8*TRAFFIC_STEP,a.speed+1.5*TRAFFIC_STEP),delta=Math.min(remaining,Math.max(0,speed*TRAFFIC_STEP));
   if(remaining<=.025)delta=remaining;
   let candidate=planarPose(a,a.distance+delta);
   if(!safeAt(a,candidate)){
    // Tiny final sweep guard includes an extra margin. Keep exact old pose if
    // no positive safe advance exists; never separate objects by teleporting.
    let lo=0,hi=delta;
    for(let i=0;i<8;i++){let m=(lo+hi)/2;if(safeAt(a,planarPose(a,a.distance+m)))lo=m;else hi=m}
    delta=lo;candidate=planarPose(a,a.distance+delta)
   }
   if(delta<.001&&remaining>.025){a.speed=0;a.blocked+=TRAFFIC_STEP;a.waited+=TRAFFIC_STEP;maxBlock=Math.max(maxBlock,a.blocked);continue}
   a.blocked=0;a.parked=false;a.distance+=delta;a.odometer+=delta;a.travelled+=delta;a.speed=delta/TRAFFIC_STEP;a.planar=candidate;
   if(a.distance>=path.total-.001){
    a.parked=true;a.completed++;a.speed=0;a.distance=0;a.tripIndex=(a.tripIndex+1)%a.paths.length;
    if(a.tripIndex===0)a.cycleStart+=a.period;
    a.departure=Math.max(a.cycleStart+a.trips[a.tripIndex].start+(a.tripIndex?((Number(a.id.slice(-2))||1)%9)*7:0),seconds+leg.wait);
    // Both paths end at exactly the same physical shoulder position.
    let next=planarPose(a,0);a.planar={...next,yaw:candidate.yaw};a.previous=candidate;
   }
  }
 }
 // The real browser advances with an accumulator; tests call the same step.
 let accumulator=0;
 function advance(dt){accumulator+=Math.max(0,Math.min(dt,.35));while(accumulator>=TRAFFIC_STEP){step();accumulator-=TRAFFIC_STEP}}
 function poses(height,withHeight=true){return states.map(a=>{
   const q=a.planar,p=a.previous||q,f=clamp(accumulator/TRAFFIC_STEP,0,1),x=T.MathUtils.lerp(p.x,q.x,f),z=T.MathUtils.lerp(p.z,q.z,f),yaw=angle(p.yaw,q.yaw,f),d=a.distance,route=a.paths[a.tripIndex];
   let pitch=0,y=0;
   if(withHeight){y=height(x,z)+.025;let dx=Math.sin(yaw),dz=Math.cos(yaw);pitch=clamp(-Math.atan2(height(x+dx,z+dz)-height(x-dx,z-dz),2),-.19,.19)}
   return {x,z,y,yaw,pitch,roll:0,velocity:a.speed,wheelDistance:a.odometer,dist:d,active:true,docked:a.parked,home:a.parked,legRoute:a.parked?null:route.route,progress:d/route.total,destinationStop:null,destinationPoint:a.park};
  })}
 return {states,step,advance,poses,get seconds(){return seconds},get maxBlock(){return maxBlock}};
}
export async function createCivilianTraffic(scene,height,applyFog=()=>{}){
 const base=new URL('./',import.meta.url);let [manifest,layout,schedule]=await Promise.all([fetch(new URL('manifest.json',base)).then(r=>r.json()),Promise.all([1,2,3,4,5].map(i=>fetch(new URL('routes-reach-'+i+'.json?v=compact21',base)).then(r=>r.json()))).then(parts=>({routes:parts.flatMap(p=>p.routes)})),fetch(new URL('itineraries-reach.json?v=compact21',base)).then(r=>r.json())]);const routes=layout.routes.map(pathInfo),models=manifest.models,byRoute=new Map(routes.map(r=>[r.id,r])),byModel=new Map(models.map(m=>[m.id,m]));
 let roadmat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,opacity:.52,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});applyFog(roadmat);let roads=new T.Group;let roadMeshes=routes.map(r=>{let m=new T.Mesh(roadGeometry([r],height),roadmat);m.receiveShadow=true;m.geometry.computeBoundingBox();roads.add(m);return m});scene.add(roads);
 const campaign=typeof location!=='undefined'&&new URLSearchParams(location.search).get('campaign')==='1';const actors=schedule.schedule.map(a=>itineraryActor(a,byRoute,byModel.get(campaign&&a.id==='hq-neutral-59'?'bracken':a.model),schedule.cycleSeconds));if(actors.length!==50||actors.some(a=>!a.trips.length||!a.model))throw Error('Global traffic itinerary invalid');
 const axis=new T.Vector3(1,0,0),rot=new T.Quaternion,MAX_POOL=5;let clockRate=1,lastNow=null,lastPlan=-Infinity,pending=false;const motion=createReachTrafficMotion(actors);
 async function fetchAsset(model,low=false){let path=low?'lod/'+model.id+'.glb.gz':model.asset;let r=await fetch(new URL(path,base));if(!r.ok)throw Error('Vehicle unavailable '+path);let raw=await r.arrayBuffer();if(new DataView(raw).getUint32(0,true)!==0x46546c67)raw=await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();let asset=await parseVehicle(raw,applyFog);if(low)sanitizeReachLOD(asset,model.id);return asset}
 // A persistent, authored lower-detail mesh exists for each of the 50 actors.
 // LOD shares geometries, materials and textures; no actor disappears when parked or when its detailed asset is evicted.
 let templates=new Map();for(let id of new Set(actors.map(a=>a.model.id))){let model=byModel.get(id);let template;try{template=await fetchAsset(model,true)}catch(e){console.warn('Civilian LOD unavailable, using original',id,e);template=await fetchAsset(model)}templates.set(id,template)}
 for(let a of actors){let temp=templates.get(a.model.id),root=temp.root.clone(true);root.visible=false;scene.add(root);let wheels=[];root.traverse(o=>{if(/^WHEEL_[A-Z]+_[LR]_(FRONT|REAR)$/.test(o.name))wheels.push({o,q:o.quaternion.clone()})});a.low={root,wheels}}
 const gap=(a,view)=>Math.hypot(a.pose.x-view.x,a.pose.z-view.z);
 async function tickPool(view){if(pending)return;pending=true;try{
  const dist=Math.max(65,view.span*.78),near=actors.filter(a=>a.pose&&view.span<260&&gap(a,view)<dist).sort((a,b)=>(gap(a,view)-(a.asset?10:0))-(gap(b,view)-(b.asset?10:0))).slice(0,MAX_POOL),want=new Set(near);
  for(let a of actors)if(a.asset&&!want.has(a)){a.low.root.visible=a.asset.root.visible;a.asset.dispose();a.asset=null}
  for(let a of near)if(!a.asset){let asset=await fetchAsset(a.model);scene.add(asset.root);a.asset=asset}
 }catch(e){console.warn('Civilian traffic unavailable',e)}finally{pending=false}}
 function transform(a,asset,p){asset.root.position.set(p.x,p.y,p.z);asset.root.scale.setScalar(a.scale);asset.root.quaternion.setFromEuler(new T.Euler(p.pitch,p.yaw,p.roll,'YXZ'));let angular=p.wheelDistance/(a.model.wheelRadiusArtMetres*a.scale);for(let w of asset.wheels){rot.setFromAxisAngle(axis,-angular);w.o.quaternion.copy(w.q).multiply(rot)}}
 function update(now,view){if(lastNow==null)lastNow=now;motion.advance((now-lastNow)/1000*clockRate);lastNow=now;const poses=motion.poses(height);
 for(let m of roadMeshes){let b=m.geometry.boundingBox,dx=Math.max(0,b.min.x-view.x,view.x-b.max.x),dz=Math.max(0,b.min.z-view.z,view.z-b.max.z);m.visible=view.span<400&&Math.hypot(dx,dz)<Math.max(70,view.span*.8)}
 for(let i=0;i<actors.length;i++){let a=actors[i];a.pose=poses[i];let p=a.pose,visible=view.span<480&&gap(a,view)<Math.max(130,view.span*2.2);transform(a,a.low,p);a.low.root.visible=visible&&!a.asset;if(a.asset){transform(a,a.asset,p);a.asset.root.visible=visible}}
 if(now-lastPlan>900){lastPlan=now;tickPool({...view})}return false}
 return {update,roads,actors,routes,models,maxPool:MAX_POOL,setMissionClock(now,seconds,rate){lastNow=now;clockRate=rate},getActors:()=>actors.map(a=>({id:a.id,modelId:a.model.id,pose:a.pose,legRoute:a.pose?.legRoute,destinationStop:a.pose?.destinationStop,destinationPoint:a.pose?.destinationPoint}))};
}
