import * as T from '../three.module.js';
import {Builder,random} from '../environment-geometry.mjs';
const up=new T.Vector3(0,1,0),box=new T.BoxGeometry(1,1,1),ring=new T.CylinderGeometry(.1,.1,.11,8),one=new T.Vector3(1,1,1);
const colors={stone:0x8e8270,slab:0xa0927b,edge:0x716657,copper:0x71614a,insulator:0x344747,steel:0x8b7960,mark:0x6f9a96};
export function humanCableTail(route,height,detail=true){
 const b=new Builder,m=new T.Matrix4,q=new T.Quaternion,pts=route.tail??[];
 function at(i,ofs){let a=pts[Math.max(0,i-1)],c=pts[Math.min(pts.length-1,i+1)],p=pts[i],dx=c[0]-a[0],dz=c[2]-a[2],n=Math.hypot(dx,dz)||1,x=p[0]-dz/n*ofs,z=p[2]+dx/n*ofs;return new T.Vector3(x,height(x,z)+.035,z)}
 for(let i=1;i<pts.length;i++)for(let off of [-.075,.075]){let a=at(i-1,off),c=at(i,off),d=c.clone().sub(a);if(d.length()<.001)continue;let g=new T.CylinderGeometry(.035,.035,d.length(),detail?6:4,1);m.compose(a.add(c).multiplyScalar(.5),q.setFromUnitVectors(up,d.normalize()),one);b.add(g,off<0?0x635744:0x5e5645,m);g.dispose()}return b.geometry();
}
export function humanLinkGeometry(route,height,detail=true,seed=3,includeTail=true){
 const b=new Builder,rng=random(seed),m=new T.Matrix4,q=new T.Quaternion,pts=route.points;
 const use=(g,c,position,scale=[1,1,1],rot=0)=>{m.compose(new T.Vector3(...position),q.setFromEuler(new T.Euler(0,rot,0)),new T.Vector3(...scale));b.add(g,c,m)};
 const vec=(i)=>{let a=pts[Math.max(0,i-1)],c=pts[Math.min(pts.length-1,i+1)],dx=c[0]-a[0],dz=c[2]-a[2],n=Math.hypot(dx,dz)||1;return [dx/n,dz/n]};
 const offset=(i,d)=>{let p=pts[i],[dx,dz]=vec(i),x=p[0]-dz*d,z=p[2]+dx*d;return [x,height(x,z),z]};
 let raw=[],col=[],uv=[];
 function tri(a,c,d,color,shade=1,raise=.048){let rgb=new T.Color(color);for(let v of [a,c,d]){raw.push(v[0],v[1]+raise,v[2]);col.push(rgb.r*shade,rgb.g*shade,rgb.b*shade);uv.push(v[0]*.22,v[2]*.22)}}
 function strip(i,l,r,c,shade=1,raise=.048){let a=offset(i-1,l),bb=offset(i-1,r),cc=offset(i,l),dd=offset(i,r);tri(a,bb,cc,c,shade,raise);tri(cc,bb,dd,c,shade,raise)}
 function wire(a,c,r,paint){let va=new T.Vector3(a[0],a[1]+.09,a[2]),vc=new T.Vector3(c[0],c[1]+.09,c[2]),d=vc.clone().sub(va);if(d.length()<.0001)return;let g=new T.CylinderGeometry(r,r,d.length(),detail?6:4,1);m.compose(va.add(vc).multiplyScalar(.5),q.setFromUnitVectors(up,d.normalize()),one);b.add(g,paint,m);g.dispose()}
 for(let i=1;i<pts.length;i++){
  // Narrow interrupted weathered pedestrian service strip; not a pristine road.
  const paving=route.kind==='street'?.48:.31;
  strip(i,-paving,paving,colors.stone,.87+(i%5)*.036);
  if(detail&&i%4!==2){strip(i,-paving,-paving+.10,colors.slab,.98);strip(i,paving-.10,paving,colors.edge,.93)}
  for(let [d,r] of [[.57,.044],[.70,.036]]){let a=offset(i-1,d),c=offset(i,d);wire(a,c,r,colors.copper)}
  if(detail&&i%4===0){let p=offset(i,.63);use(box,colors.steel,[p[0],p[1]+.043,p[2]],[.29,.08,.30],Math.atan2(-vec(i)[1],vec(i)[0]))}
 }
 let g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(raw,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();b.add(g,0xffffff,new T.Matrix4());for(let j=0;j<col.length;j++)b.c[b.c.length-col.length+j]=col[j];g.dispose();
 // Junction boxes on the actual cleared path endpoints. Old, unpowered local
 // utility hardware, visibly connecting to the existing human installation.
 for(let i of [0,pts.length-1]){
  let p=offset(i,0),v=vec(i),ry=Math.atan2(-v[1],v[0]),x=p[0],y=p[1],z=p[2];
  use(box,colors.edge,[x,y+.065,z],[.71,.13,.56],ry);
  use(box,colors.steel,[x,y+.27,z],[.47,.35,.34],ry);
  use(box,colors.insulator,[x,y+.47,z],[.43,.10,.34],ry);
  if(detail){let side=offset(i,.30);use(box,colors.mark,[x,y+.529,z],[.21,.027,.14],ry);use(ring,colors.copper,[side[0],side[1]+.17,side[2]]);for(let a of [-.12,.12]){let pt=offset(i,a);use(box,colors.edge,[pt[0],y+.29,pt[2]],[.1,.18,.40],ry)}}
 }
 if(includeTail&&route.tail){let tail=humanCableTail(route,height,detail);b.add(tail,0x635744,new T.Matrix4());tail.dispose()}
 return b.geometry();
}
export function withinHumanLink(x,z,c,margin=0){for(let route of c.links??[])for(let seq of [route.points,route.tail??[]])for(let i=1;i<seq.length;i++){let a=seq[i-1],b=seq[i],dx=b[0]-a[0],dz=b[2]-a[2],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[2])*dz)/Math.max(1e-8,dx*dx+dz*dz)));if(Math.hypot(x-a[0]-t*dx,z-a[2]-t*dz)<(seq===route.points?.83:.15)+margin)return true}return false}
