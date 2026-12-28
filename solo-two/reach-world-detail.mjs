// Cauter Reach treatment adapted onto the exact Solo Two world. Distance-gated
// fine details do not alter the canonical terrain, collision routes or sites.
import * as T from './three.module.js';
import {cinematicHouse} from './cinematic-architecture.mjs';
import {Builder,random} from './environment-geometry.mjs';

const cell=64,key=(x,z)=>Math.floor(x/cell)+':'+Math.floor(z/cell);
const box=new T.BoxGeometry(),pole=new T.CylinderGeometry(.5,.5,1,8);
const color=c=>new T.Color(c);
const smooth=(a,b,x)=>{let t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
export function applyReachAtmosphere(scene,renderer,sun){
 scene.background=new T.Color(0xc4c9c6);scene.fog=new T.FogExp2(0xc4c9c6,.0024);
 const sky=new T.Mesh(new T.SphereGeometry(1,36,18),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,
 vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'varying vec3 v;void main(){vec3 n=normalize(v);float d=max(0.,dot(n,normalize(vec3(-.64,.26,-.74))));gl_FragColor=vec4(mix(vec3(.63,.68,.7),vec3(.078,.21,.39),smoothstep(.0,.54,n.y))+vec3(.62,.32,.1)*pow(d,10.)+pow(d,600.),1.);\n#include <colorspace_fragment>\n}' }));
 sky.frustumCulled=false;sky.renderOrder=-10;scene.add(sky);
 let last=0;
 return {sky,update(view,camera,now){sky.position.copy(camera.position);sky.scale.setScalar(Math.min(camera.far*.88,2800));if(now-last>100){scene.fog.density=.00335*(1-smooth(75,900,view.span))+.00032;last=now;}}}
}
export function canUseCinematicHouse(s,height){if(s.kind>=4||s.w<2.7||s.d<2.5)return false;let h=[],a=s.angle||0,cs=Math.cos(a),sn=Math.sin(a);for(let i of [-.48,.48])for(let j of [-.48,.48]){let x=i*s.w,z=j*s.d;h.push(height(s.x+x*cs+z*sn,s.z-x*sn+z*cs))}return Math.max(...h)-Math.min(...h)<2.6;}
export function buildRoadDetails(routes,height,blocked=()=>false){
 // Only overlay the verified safe traffic centre-lines. Each segment has a
 // textured tarmac/dirt strip, shoulder, weathered paint and crack fragments.
 let chunks=new Map(),seen=new Set(),roadSegments=0,lampCount=0;
 function get(x,z){let k=key(x,z);if(!chunks.has(k))chunks.set(k,{key:k,cx:(Math.floor(x/cell)+.5)*cell,cz:(Math.floor(z/cell)+.5)*cell,positions:[],uv:[],colors:[],fixtures:new Builder,lamp:new Builder});return chunks.get(k)}
 const m=new T.Matrix4,q=new T.Quaternion(),v=new T.Vector3(),s=new T.Vector3(),e=new T.Euler();
 function prop(row,b,x,y,z,w,h,d,c,a=0,rz=0,g=box){m.compose(v.set(x,y,z),q.setFromEuler(e.set(0,a,rz)),s.set(w,h,d));b.add(g,c,m)}
 function tri(row,a,b,c,col){for(let v of [a,b,c]){row.positions.push(v[0],height(v[0],v[1])+v[2],v[1]);row.colors.push(col.r,col.g,col.b);row.uv.push(v[0]*.34,v[1]*.34)}}
 function ribbon(row,A,B,w,offset,col,y){let [x,z]=A,[xx,zz]=B,l=Math.hypot(xx-x,zz-z);if(l<.02)return;
  let dx=(zz-z)/l,dz=-(xx-x)/l,point=(v,s)=>[v[0]+dx*s,v[1]+dz*s,y],n=Math.max(1,Math.ceil(l/.62));for(let j=0;j<n;j++){let a=[x+(xx-x)*j/n,z+(zz-z)*j/n],b=[x+(xx-x)*(j+1)/n,z+(zz-z)*(j+1)/n],p=point(a,offset-w/2),q=point(a,offset+w/2),r=point(b,offset-w/2),s=point(b,offset+w/2);tri(row,p,r,q,col);tri(row,r,s,q,col)}
 }
 for(let route of routes){
  let pts=route.points,seed=0;for(let t of route.id)seed=seed*31+t.charCodeAt(0);let r=random(seed),distance=0;
  for(let i=1;i<pts.length;i++){let A=pts[i-1],B=pts[i],mx=(A[0]+B[0])/2,mz=(A[1]+B[1])/2,l=Math.hypot(B[0]-A[0],B[1]-A[1]);if(l<.03)continue;
   let id=[A.map(x=>Math.round(x*8)).join(':'),B.map(x=>Math.round(x*8)).join(':')].sort().join('/');if(seen.has(id))continue;seen.add(id);
   let row=get(mx,mz),slope=Math.abs(height(...A)-height(...B))/l,short=route.id.includes('local'),paved=slope<.48&&!short;
   let w=paved?3.9:3.0,shade=.92+r()*.15,base=color(paved?0x746e66:0x8f806a).multiplyScalar(shade);
   ribbon(row,A,B,w+.28,0,color(0xb3a084).multiplyScalar(shade*.83),.073);
   ribbon(row,A,B,w,0,base,.083);
   if(paved){for(let side of [-1,1])ribbon(row,A,B,.075,side*(w*.43),color(0xc5bba3).multiplyScalar(.8+r()*.2),.089);
    if((i+seed)%4===0){let a=A.map((x,k)=>x+(B[k]-x)*.26),b=A.map((x,k)=>x+(B[k]-x)*.75);ribbon(row,a,b,.086,0,color(0xc6a364).multiplyScalar(.82+r()*.18),.092)}
   }
   if(i%5===0&&paved){let j=(r()-.5)*w*.63,sz=.12+r()*.35;let a=[mx+(B[1]-A[1])/l*j,mz-(B[0]-A[0])/l*j];
    ribbon(row,[a[0]-.21,a[1]-.16],[a[0]+.36,a[1]+.27],sz*.25,0,color(0x554c41),.099)}
   roadSegments++;distance+=l;
   // Cylindrical utility posts and amber safe-road lamps are outside the
   // vehicle envelopes. Only verified open shoulders are used, never local
   // narrow routes, and no points are added to the driving network.
   if(paved&&distance>42&&lampCount<150){
    distance=0;let side=(i%2?1:-1),x=mx+((B[1]-A[1])/l)*side*3.8,z=mz-((B[0]-A[0])/l)*side*3.8,y=height(x,z);
    if(!blocked(x,z)&&Math.abs(y-height(mx,mz))<1.8){let a=Math.atan2(B[0]-A[0],B[1]-A[1]);let f=row.fixtures,lam=row.lamp;
     prop(row,f,x,y+.12,z,.33,.24,.33,0x91847a,0,0,pole);prop(row,f,x,y+1.57,z,.075,3.1,.075,0x756d60,0,0,pole);
     prop(row,f,x+Math.sin(a+Math.PI/2)*side*.29,y+3.03,z+Math.cos(a+Math.PI/2)*side*.29,.06,.05,.62,0x5e6968,a+Math.PI/2);
     let lx=x+Math.sin(a+Math.PI/2)*side*.62,lz=z+Math.cos(a+Math.PI/2)*side*.62;
     prop(row,f,lx,y+3.04,lz,.28,.09,.19,0x53605e,a);prop(row,lam,lx,y+2.982,lz,.22,.035,.14,0xffd390,a);
     lampCount++;
    }
   }
  }
 }
 return {chunks,roadSegments,lampCount};
}
export function createReachWorldDetail(scene,height,{routes=[],originals=[],lots=[],applyFog,ruinMat,blocked=()=>false}){
 const loader=new T.TextureLoader(),texture=loader.load('ruin-concrete.webp');texture.colorSpace=T.SRGBColorSpace;texture.wrapS=texture.wrapT=T.RepeatWrapping;texture.anisotropy=4;
 const streetMat=new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,map:texture,bumpMap:texture,bumpScale:.035,roughness:.87,metalness:.02,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
 const fixtureMat=new T.MeshStandardMaterial({vertexColors:true,map:texture,roughness:.68,metalness:.3,bumpMap:texture,bumpScale:.05});
 const lightMat=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false});
 for(let m of [streetMat,fixtureMat,lightMat])applyFog(m);
 let root=new T.Group();root.name='Cauter Reach cinematic street detail';scene.add(root);
 let road=buildRoadDetails(routes,height,blocked),roadChunks=[...road.chunks.values()].map(c=>({...c,mesh:null,parts:null,last:0}));
 const buildPart=(r,material)=>{if(!r.p.length)return null;let m=new T.Mesh(r.geometry(),material);m.castShadow=true;m.receiveShadow=true;root.add(m);return m}
 function buildRoad(c){let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(c.positions,3));g.setAttribute('color',new T.Float32BufferAttribute(c.colors,3));g.setAttribute('uv',new T.Float32BufferAttribute(c.uv,2));g.computeVertexNormals();g.computeBoundingSphere();let m=new T.Mesh(g,streetMat);m.name='Exact safe road '+c.key;m.receiveShadow=true;root.add(m);c.mesh=m;c.parts=[buildPart(c.fixtures,fixtureMat),buildPart(c.lamp,lightMat)].filter(Boolean)}
 // New street lots use verified open shoulders, with far silhouette batches
 // and bounded close geometry caches. Each lot has its own geometry and finish.
 let lotCells=new Map();for(let s of lots){let k=key(s.x,s.z);if(!lotCells.has(k))lotCells.set(k,{cx:(Math.floor(s.x/cell)+.5)*cell,cz:(Math.floor(s.z/cell)+.5)*cell,lots:[],near:null,far:null,last:0});lotCells.get(k).lots.push(s)}
 const lotRows=[...lotCells.values()];
 function batchLots(c,detailed){let b=new Builder;for(let s of c.lots){let m=new T.Matrix4().compose(new T.Vector3(s.x,s.y,s.z),new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),s.angle),new T.Vector3(1,1,1));if(detailed){let g=cinematicHouse(s,height,{reclaimed:s.reclaimed});b.add(g,0xffffff,m,true);g.dispose()}else{let h=Math.min(s.w,s.d)*.7,mt=m.clone().multiply(new T.Matrix4().makeTranslation(0,h*.5,0)).multiply(new T.Matrix4().makeScale(s.w*.92,h,s.d*.90));b.add(box,s.reclaimed?0x9d8975:0x847468,mt);let roof=m.clone().multiply(new T.Matrix4().makeTranslation(0,h,0)).multiply(new T.Matrix4().makeScale(s.w*.97,.23,s.d*.97));b.add(box,s.reclaimed?0x697879:0x765e50,roof)}}let g=b.geometry(),mesh=new T.Mesh(g,ruinMat);mesh.name=detailed?'Detailed survivor street block':'Survivor street silhouette';mesh.castShadow=detailed;mesh.receiveShadow=true;root.add(mesh);return mesh}
 for(let c of lotRows)c.far=batchLots(c,false);
 let rows=originals.filter(r=>canUseCinematicHouse(r.s,height)).map(r=>({...r,detail:null,last:0})),last=-Infinity,stats={...road,roadChunks:roadChunks.length,eligibleBuildings:rows.length,loadedRoadChunks:0,loadedBuildings:0};
 function update(now,view){
  if(now-last<130)return false;last=now;let changed=false,rr=roadChunks.map(r=>[r,Math.hypot(r.cx-view.x,r.cz-view.z)]).sort((a,b)=>a[1]-b[1]),roadSet=new Set(view.span>330?[]:rr.filter(([r,d])=>d<Math.max(98,view.span*1.08)).slice(0,24).map(([r])=>r)),count=0;
  for(let [r,d] of rr){if(roadSet.has(r)&&!r.mesh&&count++<3){buildRoad(r);changed=true}if(roadSet.has(r))r.last=now;if(r.mesh){let enable=roadSet.has(r);changed||=r.mesh.visible!==enable;r.mesh.visible=enable;r.parts.forEach(p=>p.visible=enable)}}
  let ranked=rows.map(r=>[r,Math.hypot(r.s.x-view.x,r.s.z-view.z)]).sort((a,b)=>a[1]-b[1]),near=new Set(view.span>155?[]:ranked.filter(([r,d])=>d<Math.max(62,view.span*.84)).slice(0,20).map(([r])=>r));count=0;
  for(let [r,d] of ranked){if(near.has(r)&&!r.detail&&count++<3){let g=cinematicHouse(r.s,height),m=new T.Mesh(g,ruinMat);m.name='Reach detailed ruin '+r.s.seed;m.position.set(r.s.x,r.s.y,r.s.z);m.rotation.y=r.s.angle;m.castShadow=m.receiveShadow=true;root.add(m);r.detail=m;changed=true}
   if(near.has(r))r.last=now;let v=near.has(r)&&!!r.detail;if(r.detail){changed||=r.detail.visible!==v;r.detail.visible=v}r.mesh.visible=!v;
  }
  const rankedLots=lotRows.map(c=>[c,Math.hypot(c.cx-view.x,c.cz-view.z)]).sort((a,b)=>a[1]-b[1]),closeLots=new Set(view.span>175?[]:rankedLots.filter(([c,d])=>d<Math.max(64,view.span*.9)).slice(0,12).map(([c])=>c));count=0;
  for(let [c,d] of rankedLots){if(closeLots.has(c)&&!c.near&&count++<2){c.near=batchLots(c,true);changed=true}if(closeLots.has(c))c.last=now;let v=closeLots.has(c)&&!!c.near;if(c.near){changed||=c.near.visible!==v;c.near.visible=v}c.far.visible=!v&&view.span<700}
  for(let c of lotRows.filter(c=>c.near&&!closeLots.has(c)).sort((a,b)=>b.last-a.last).slice(12)){root.remove(c.near);c.near.geometry.dispose();c.near=null}
  // Fixed upper bounds on close geometry memory; low-detail base is untouched.
  let old=rows.filter(r=>r.detail&&!near.has(r)).sort((a,b)=>b.last-a.last);for(let r of old.slice(24)){root.remove(r.detail);r.detail.geometry.dispose();r.detail=null}
  let cached=roadChunks.filter(r=>r.mesh&&!roadSet.has(r)).sort((a,b)=>b.last-a.last);for(let r of cached.slice(32)){for(let m of [r.mesh,...r.parts]){root.remove(m);m.geometry.dispose()}r.mesh=null;r.parts=null}
  stats.loadedRoadChunks=roadChunks.filter(r=>r.mesh&&r.mesh.visible).length;stats.loadedBuildings=rows.filter(r=>r.detail&&r.detail.visible).length;
  return changed;
 }
 return {root,update,stats,roadChunks,rows};
}
