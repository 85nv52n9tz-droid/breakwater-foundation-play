import {Vector,Mesh,DoorGeometry,DoorAttribute} from './approved-hq-render-library.mjs?rev=portal-1';
import {BAY_OFFSET,HQ_THRESHOLD} from './passage.mjs?rev=continuous-v23';
const seam=HQ_THRESHOLD,texScale=1.45;
export const floorUV=(x,worldZ)=>[x*texScale,1-(-worldZ)*texScale];
const uvFor=(o,offsetZ=0)=>{
 const g=o.geometry,p=g.attributes.position,uv=new Float32Array(2*p.count),v=new Vector();
 for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);const [a,b]=floorUV(v.x,v.z+offsetZ);uv[i*2]=a;uv[i*2+1]=b;}
 return new DoorAttribute(uv,2);
};
function subset(g,indices,uv){
 const out=new DoorGeometry();for(const [k,v] of Object.entries(g.attributes))out.setAttribute(k,k==='uv'&&uv?uv:v);if(uv&&!g.attributes.uv)out.setAttribute('uv',uv);out.setIndex(indices);return out;
}
export function matchContinuousFloor(hq,bay,hqNear){
 let graphite;hqNear.traverse(o=>{if(o.isMesh&&o.material?.name==='BW14 Graphite')graphite=o.material;});
 if(!graphite)throw Error('Shared floor graphite source missing');
 const hqMat=graphite.clone(),bayMat=graphite.clone(),rampMat=graphite.clone();
 for(const m of [hqMat,bayMat,rampMat]){m.name='Shared worn floor graphite';if(m.aoMap){m.aoMap=null;}m.clipShadows=true}
 // Only the floor substrate, never shutters, stencils, tracks, or lighting.
 hqMat.clippingPlanes=[{normal:new Vector(0,0,1),constant:seam}];
 hq.updateMatrixWorld(true);bay.updateMatrixWorld(true);
 let hqTriangles=0,bayTriangles=0;
 const hqMesh=[];
 hq.traverse(o=>{if(!o.isMesh||!['Slate','Gunmetal','Ash'].includes(o.material?.name)||!o.geometry?.index)return;let sector;for(let q=o;q;q=q.parent)if(['Hull','Galleries'].includes(q.name))sector=q.name;if(sector)hqMesh.push(o);});
 for(const o of hqMesh){
  const g=o.geometry,p=g.attributes.position,ix=g.index,pts=Array.from({length:p.count},(_,i)=>new Vector().fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld));
  const floor=[],keep=[];
  for(let i=0;i<ix.count;i+=3){
   const ids=[ix.getX(i),ix.getX(i+1),ix.getX(i+2)],q=ids.map(k=>pts[k]);
   const flat=q[1].clone().sub(q[0]).cross(q[2].clone().sub(q[0])).y>.005&&q.every(v=>v.y>=-.065&&v.y<=.05)&&Math.max(...q.map(v=>v.y))-Math.min(...q.map(v=>v.y))<.008;
   const within=Math.max(...q.map(v=>v.x))>=-7.2&&Math.min(...q.map(v=>v.x))<=7.2&&Math.max(...q.map(v=>v.z))>=-11.5&&Math.min(...q.map(v=>v.z))<=8.5;
   (flat&&within?floor:keep).push(...ids);
  }
  if(!floor.length)continue;
  const plate=o.clone(false);plate.name=o.name+'_shared_floor';plate.geometry=subset(g,floor,uvFor(o));plate.material=hqMat;
  o.geometry=subset(g,keep);o.parent.add(plate);hqTriangles+=floor.length/3;
 }
 const bayFloors=[];
 bay.traverse(o=>{if(o.isMesh&&/^BayFixed_Floor_/.test(o.name)&&o.geometry?.index)bayFloors.push(o)});
 for(const o of bayFloors){
  let g=o.geometry.clone();g.setAttribute('uv',uvFor(o,-BAY_OFFSET));o.geometry=g;o.material=bayMat;bayTriangles+=g.index.count/3;
 }
 // Preserve the source central cassette run (HQ ends 8.497 and bay starts
 // 8.503). Two integrated side sill plates taper the native 37mm substrate
 // difference without hiding the matched central walkway or door hardware.
 const vertices=[],uvs=[],indices=[];
 for(const [x1,x2] of [[-2.24,-1.125],[1.125,2.24]]){
  const i=vertices.length/3;
  for(const [x,z,y] of [[x1,-8.16,.0025],[x2,-8.16,.0025],[x1,-8.51,.0025],[x2,-8.51,.0025],[x1,-9.35,-.034],[x2,-9.35,-.034]]){vertices.push(x,y,z);uvs.push(...floorUV(x,z));}
  indices.push(i,i+1,i+2,i+1,i+3,i+2,i+2,i+3,i+4,i+3,i+5,i+4);
 }
 const g=new DoorGeometry();g.setAttribute('position',new DoorAttribute(new Float32Array(vertices),3));g.setAttribute('uv',new DoorAttribute(new Float32Array(uvs),2));g.setIndex(indices);g.computeVertexNormals();
 const plates=new Mesh(g,rampMat);plates.name='Shared passage floor sill transition';plates.receiveShadow=true;hq.add(plates);
 if(!hqTriangles||!bayTriangles)throw Error('Original walkable floor contracts unavailable');
 return {hqTriangles,bayTriangles,plates,hqMat,bayMat,rampMat};
}
