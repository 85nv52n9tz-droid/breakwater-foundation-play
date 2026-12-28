import * as T from '../three.module.js';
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
export async function createCivilianTraffic(scene,height,applyFog=()=>{}){
 const base=new URL('./',import.meta.url);let [manifest,layout,schedule]=await Promise.all([fetch(new URL('manifest.json',base)).then(r=>r.json()),fetch(new URL('routes.json',base)).then(r=>r.json()),fetch(new URL('itineraries-v41.json',base)).then(r=>r.json())]);const routes=layout.routes.map(pathInfo),models=manifest.models,byRoute=new Map(routes.map(r=>[r.id,r])),byModel=new Map(models.map(m=>[m.id,m]));
 let roadmat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,opacity:.52,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});applyFog(roadmat);let roads=new T.Group;let roadMeshes=routes.map(r=>{let m=new T.Mesh(roadGeometry([r],height),roadmat);m.receiveShadow=true;m.geometry.computeBoundingBox();roads.add(m);return m});scene.add(roads);
 const campaign=typeof location!=='undefined'&&new URLSearchParams(location.search).get('campaign')==='1';const actors=schedule.schedule.map(a=>itineraryActor(a,byRoute,byModel.get(campaign&&a.id==='hq-neutral-59'?'bracken':a.model),schedule.cycleSeconds));if(actors.length!==50||actors.some(a=>!a.trips.length||!a.model))throw Error('Global traffic itinerary invalid');
 const axis=new T.Vector3(1,0,0),rot=new T.Quaternion,MAX_POOL=5;let clockSeconds=0,clockRate=1,epoch=null,lastPlan=-Infinity,pending=false;
 async function fetchAsset(model,low=false){let path=low?'lod/'+model.id+'.glb.gz':model.asset;let r=await fetch(new URL(path,base));if(!r.ok)throw Error('Vehicle unavailable '+path);let raw=await r.arrayBuffer();if(new DataView(raw).getUint32(0,true)!==0x46546c67)raw=await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();return await parseVehicle(raw,applyFog)}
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
 function update(now,view){if(epoch==null)epoch=now;let t=clockSeconds+(now-epoch)/1000*clockRate;
 for(let m of roadMeshes){let b=m.geometry.boundingBox,dx=Math.max(0,b.min.x-view.x,view.x-b.max.x),dz=Math.max(0,b.min.z-view.z,view.z-b.max.z);m.visible=view.span<400&&Math.hypot(dx,dz)<Math.max(70,view.span*.8)}
 for(let a of actors){a.pose=itineraryPose(a,t,height);let p=a.pose,visible=view.span<480&&gap(a,view)<Math.max(130,view.span*2.2);transform(a,a.low,p);a.low.root.visible=visible&&!a.asset;if(a.asset){transform(a,a.asset,p);a.asset.root.visible=visible}}
 if(now-lastPlan>900){lastPlan=now;tickPool({...view})}return false}
 return {update,roads,actors,routes,models,maxPool:MAX_POOL,setMissionClock(now,seconds,rate){epoch=now;clockSeconds=seconds;clockRate=rate},getActors:()=>actors.map(a=>({id:a.id,modelId:a.model.id,pose:a.pose,legRoute:a.pose?.legRoute,destinationStop:a.pose?.destinationStop,destinationPoint:a.pose?.destinationPoint}))};
}
