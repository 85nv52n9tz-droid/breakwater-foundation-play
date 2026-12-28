import {cinematicHouse,cinematicCamp} from '../cinematic-architecture.mjs';
import {canUseCinematicHouse} from '../reach-world-detail.mjs';
import * as T from '../three.module.js';
import {Builder,random} from '../environment-geometry.mjs';
import {humanLinkGeometry,withinHumanLink} from './links.mjs?v=human-links-v27';
import {ruinedHouse} from '../street-ruins.mjs';
const boxGeo=new T.BoxGeometry(1,1,1),rockGeo=new T.DodecahedronGeometry(1,0),up=new T.Vector3(0,1,0),one=new T.Vector3(1,1,1);
// Authored low/roofless masonry variants. All concrete, rafters and wrecks
// are real geometry, faded human materials, recessed onto sampled terrain.
function brokenShell(s,height,detail=true){
 const b=new Builder,rnd=random(s.seed),M=new T.Matrix4,q=new T.Quaternion,w=s.w,d=s.d,a=s.angle,cs=Math.cos(a),sn=Math.sin(a),world=(x,z)=>[s.x+x*cs+z*sn,s.z-x*sn+z*cs],gy=(x,z)=>height(...world(x,z))-s.y,kind=s.kind;
 const shades=[0x8b8170,0x9b8b76,0x77766d,0x8b7461,0x81776a],main=shades[kind%shades.length],brick=0x957e68,steel=0x746653,rust=0x875d43;
 function add(g,x,y,z,sx,sy,sz,color,rot=[0,0,0]){M.compose(new T.Vector3(x,y,z),q.setFromEuler(new T.Euler(...rot)),new T.Vector3(sx,sy,sz));b.add(g,color,M)}
 function box(x,y,z,W,H,D,c,rot=[0,0,0]){add(boxGeo,x,y,z,W,H,D,c,rot)}
 function wall(points,x,y,z,ry,c=main,thick=.18){let sh=new T.Shape;points.forEach((p,i)=>i?sh.lineTo(...p):sh.moveTo(...p));sh.closePath();let g=new T.ExtrudeGeometry(sh,{depth:thick,bevelEnabled:false});M.compose(new T.Vector3(x,y,z),q.setFromEuler(new T.Euler(0,ry,0)),one);b.add(g,c,M);g.dispose()}
 function stick(A,B,r,c,segments=5){let p=new T.Vector3(...A),v=new T.Vector3(...B),dir=v.clone().sub(p);if(dir.length()<.001)return;let g=new T.CylinderGeometry(r*.7,r,dir.length(),segments,1);M.compose(p.add(v).multiplyScalar(.5),q.setFromUnitVectors(up,dir.normalize()),one);b.add(g,c,M);g.dispose()}
 // Terrain anchored foundation skirt. No terrain sculpting, no floating slab.
 let xy=[[-w*.47,-d*.48],[w*.40,-d*.48],[w*.48,-d*.27],[w*.44,d*.44],[-w*.40,d*.48],[-w*.48,d*.21]],floor=Math.max(...xy.map(p=>gy(...p)),0)+.025,ps=[];
 for(let i=0;i<xy.length;i++){let a=xy[i],c=xy[(i+1)%xy.length],a0=gy(...a)-.14,c0=gy(...c)-.14;ps.push(a[0],floor,a[1],c[0],floor,c[1],a[0],a0,a[1],c[0],floor,c[1],c[0],c0,c[1],a[0],a0,a[1])}
 // Direct triangle fan for broken native concrete slab.
 for(let i=1;i<xy.length-1;i++)ps.push(xy[0][0],floor,xy[0][1],xy[i][0],floor,xy[i][1],xy[i+1][0],floor,xy[i+1][1]);
 let g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(ps,3));g.setAttribute('uv',new T.Float32BufferAttribute(ps.filter((_,i)=>i%3!==1).map(v=>v*.45),2));g.computeVertexNormals();b.add(g,0x8b8071,new T.Matrix4());g.dispose();
 if(kind===6){
  // Weathered abandoned civilian utility cart: corroded chassis, missing
  // open roof, two sunken tires, no motion/lighting or interactable body.
  const y=floor+.19;box(0,y,0,w*.83,.28,d*.65,0x635b50);box(-w*.18,y+.29,0,w*.45,.48,d*.60,0x876a4b,[-.03,0,.08]);box(w*.23,y+.16,0,w*.40,.15,d*.65,0x756956);
  for(let x of [-w*.27,w*.29])for(let z of [-d*.31,d*.31]){if(x>0&&z>0&&detail)continue;let r=.31;add(new T.CylinderGeometry(r,r,.18,10),x,Math.max(gy(x,z)+r*.55,y),z,1,1,1,0x554e41,[Math.PI/2,0,0]);add(new T.CylinderGeometry(r*.53,r*.53,.20,8),x,Math.max(gy(x,z)+r*.55,y),z,1,1,1,rust,[Math.PI/2,0,0])}
  for(let z of [-d*.29,d*.29]){stick([-w*.37,y+.30,z],[-w*.22,y+.88,z],.047,rust);stick([-w*.22,y+.88,z],[0,y+.80,z],.043,steel)}
  box(-w*.19,y+.93,0,w*.40,.07,d*.46,0x8c7862,[0,.14,.18]);return b.geometry()
 }
 let H=kind===5?.54:kind===4?2.65:kind===2?4.10:2.36;
 // Stepped broken façades with deliberately absent middle sections. The
 // surviving piers carry lintels; no opaque fake black window rectangles.
 const makeWall=(span,x,z,ry,back=false)=>{let count=kind===5?3:4,seg=span/count;for(let j=0;j<count;j++){let local=-span*.48+j*seg;if((kind===5&&j===1)||(j===2&&rnd()<.58))continue;let hh=H*(.40+rnd()*.59),pier=Math.min(.29,seg*.32),px=x+local*Math.cos(ry),pz=z-local*Math.sin(ry);
  wall([[0,0],[pier,0],[pier,hh],[pier*.45,hh+.10],[0,hh*.94]],px,floor,pz,ry,brick);
  if(kind!==5&&hh>.85&&j!==1){let sill=Math.min(.64,hh*.32);wall([[0,0],[seg-pier,0],[seg-pier,sill*.88],[.12,sill]],px+pier*Math.cos(ry),floor,pz-pier*Math.sin(ry),ry,main);
   if(detail&&hh>1.35&&rnd()>.38){let lint=Math.min(.32,hh*.18),yy=floor+hh-lint;wall([[0,0],[seg-pier,0],[seg*.8,lint],[.08,lint*.88]],px+pier*Math.cos(ry),yy,pz-pier*Math.sin(ry),ry,main)}
  }else if(kind===5&&j!==2)wall([[0,0],[seg*.60,0],[seg*.55,.31],[.08,.39]],px+pier*Math.cos(ry),floor,pz-pier*Math.sin(ry),ry,main)
 }}
 makeWall(w,0,-d*.47,0,true);if(kind!==5||rnd()>.4)makeWall(d,-w*.47,0,Math.PI/2);if(kind!==5)makeWall(w,0,d*.41,0);
 if(kind!==5&&rnd()>.35)makeWall(d,w*.42,0,Math.PI/2);
 if(kind<4){let rh=H*.90;box(-w*.17,floor+rh+.10,-d*.19,w*.64,.10,d*.44,kind===1?0x715747:0x74665a,[.22,.03,0]);if(detail){for(let j=0;j<3;j++){let x=-w*.30+j*w*.26;stick([x,floor+rh,-d*.39],[x,floor+rh+.48,0],.045,steel)}}}
 if(kind===4&&detail){for(let j=0;j<4;j++){let x=-w*.33+j*w*.22;stick([x,floor+.12,-d*.27],[x+.32,floor+.35,d*.16],.045,steel)}}
 let rubble=detail?(kind===5?20:25):6;for(let i=0;i<rubble;i++){let x=(rnd()-.5)*w*1.04,z=(rnd()-.5)*d*1.03,r=.10+rnd()*.25;add(rockGeo,x,gy(x,z)+r*.22,z,r,r*.45,r*.71,shades[i%shades.length],[rnd(),rnd()*6,rnd()])}
 return b.geometry()
}
export function settlementHouse(s,height,detail=true){return detail&&s.kind<4?ruinedHouse(s,height):brokenShell(s,height,detail)}
export function settlementRoad(road,height){
 let p=[],uv=[],color=[],c=new T.Color(0x81766a);let tri=(a,b,d,t)=>{for(let v of [a,b,d]){p.push(...v);uv.push(v[0]*.22,v[2]*.22);color.push(c.r*t,c.g*t,c.b*t)}};
 for(let i=1;i<road.length;i++){let a=road[i-1],b=road[i],vx=b[0]-a[0],vz=b[2]-a[2],l=Math.hypot(vx,vz);if(!l||i%7===0)continue;let r=.86+(i%4)*.055,ux=-vz/l*r,uz=vx/l*r;
  let point=(x,z)=>[x,height(x,z)+.045,z],P=point(a[0]-ux,a[2]-uz),Q=point(a[0]+ux,a[2]+uz),R=point(b[0]-ux,b[2]-uz),S=point(b[0]+ux,b[2]+uz);tri(P,Q,R,.84+i%3*.055);tri(R,Q,S,.89+i%2*.08)
 }
 let g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(color,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();g.computeBoundingSphere();return g
}
export function occupiedBySettlement(x,z,layout,pad=0){
 for(let c of layout.clusters){if(Math.hypot(x-c.x,z-c.z)>78+pad)continue;if(withinHumanLink(x,z,c,pad))return true;for(let h of c.houses)if(Math.hypot(x-h.x,z-h.z)<h.radius+pad)return true;for(let road of c.roads)for(let i=1;i<road.length;i++){let a=road[i-1],b=road[i],dx=b[0]-a[0],dz=b[2]-a[2],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[2])*dz)/Math.max(1e-8,dx*dx+dz*dz)));if(Math.hypot(x-a[0]-t*dx,z-a[2]-t*dz)<1.12+pad)return true}}
 return false
}
function merge(list){let n=list.reduce((a,g)=>a+g.attributes.position.count,0),p=new Float32Array(n*3),norm=new Float32Array(n*3),color=new Float32Array(n*3),uv=new Float32Array(n*2),off=0;for(let g of list){let v=g.attributes.position.count;p.set(g.attributes.position.array,off*3);norm.set(g.attributes.normal.array,off*3);color.set(g.attributes.color.array,off*3);if(g.attributes.uv)uv.set(g.attributes.uv.array,off*2);off+=v;g.dispose()}let g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',new T.BufferAttribute(norm,3));g.setAttribute('color',new T.BufferAttribute(color,3));g.setAttribute('uv',new T.BufferAttribute(uv,2));g.computeBoundingSphere();return g}
export function buildSettlementBatch(cluster,height,detail){
 let list=[],m=new T.Matrix4();for(let s of cluster.houses){if(s.reclamation)continue;let g=detail&&cluster.faction==='reclaimed'&&s.kind===5&&s.seed%3===0?cinematicCamp(s,height):detail&&canUseCinematicHouse(s,height)?cinematicHouse(s,height,{reclaimed:cluster.faction==='reclaimed'}):settlementHouse(s,height,detail);m.makeRotationY(s.angle);m.setPosition(s.x,s.y,s.z);g.applyMatrix4(m);list.push(g)}for(let road of cluster.roads)list.push(settlementRoad(road,height));for(let [i,r] of (cluster.links??[]).entries())list.push(humanLinkGeometry(r,height,detail,cluster.siteNumber*123+i));return merge(list)
}
export function createSettlementRig(scene,layout,height,material,visibleAt=()=>true){
 let root=new T.Group;root.name='Abandoned human settlement scenery V25';scene.add(root);let records=layout.clusters.map(c=>({c,near:null,far:null,last:0})),last=-1e9;
 function build(rec,detail){let mesh=new T.Mesh(buildSettlementBatch(rec.c,height,detail),material);mesh.name=rec.c.id+(detail?' detail':' regional');mesh.castShadow=detail;mesh.receiveShadow=true;mesh.visible=false;root.add(mesh);return mesh}
 function update(now,view){if(now-last<130)return false;last=now;let changed=false,ranked=records.map(r=>[r,Math.hypot(r.c.x-view.x,r.c.z-view.z)]).sort((a,b)=>a[1]-b[1]),eligible=ranked.filter(([r,d])=>d<Math.max(145,view.span*1.22)&&[r.c,...r.c.houses.slice(0,4)].some(p=>visibleAt(p.x,p.z))),nearSet=new Set(eligible.filter(([r,d])=>view.span<205&&d<Math.max(85,view.span*.76)).slice(0,5).map(([r])=>r)),farSet=new Set(eligible.slice(0,view.span>460?48:12).map(([r])=>r));let nb=0,fb=0;
  for(let [r,d] of ranked){if(nearSet.has(r)&&!r.near&&nb<1){r.near=build(r,true);nb++;changed=true}if(farSet.has(r)&&(!nearSet.has(r)||!r.near)&&!r.far&&fb<3){r.far=build(r,false);fb++;changed=true}if(nearSet.has(r))r.last=now;
   if(r.near){let v=nearSet.has(r);changed||=r.near.visible!==v;r.near.visible=v}if(r.far){let v=farSet.has(r)&&!(nearSet.has(r)&&r.near);changed||=r.far.visible!==v;r.far.visible=v}
  }
  // Keep only the most recently visited detailed neighborhoods resident.
  let cache=records.filter(r=>r.near).sort((a,b)=>b.last-a.last);for(let r of cache.slice(8)){root.remove(r.near);r.near.geometry.dispose();r.near=null}
  return changed
 }
 return {root,records,update}
}
