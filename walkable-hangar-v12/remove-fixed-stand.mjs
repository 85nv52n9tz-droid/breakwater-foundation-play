import {Vector,DoorGeometry} from './approved-hq-render-library.mjs?rev=portal-1';

// Scope only to original baked bay mesh; never run on the normal Ship Hangar.
const materialOnly=/^BayFixed_(?:Inspection\b|Forged[_ ]service[_ ]insignia\b)/;
const residual={
 'Layered warm graphite casting':[
  [3.997285,4.284885,.016825,.135515,7.420544,7.815032],
  [4.127576,4.415175,.016825,.135515,6.613190,7.007678],
  [5.660862,5.948462,.016825,.135515,7.689011,8.083500],
  [5.791152,6.078752,.016825,.135515,6.881657,7.276145],
 ],
 'Oxidised brass channels':[
  [4.124048,4.257365,1.575980,1.700480,7.203350,7.417264],
  [4.124048,4.257365,.837280,.961780,7.203350,7.417264],
  [5.787625,5.920942,1.575980,1.700480,7.471817,7.685730],
  [5.787625,5.920942,.837280,.961780,7.471817,7.685730],
 ],
};
const fits=(p,r,e=.00076)=>p.x>=r[0]-e&&p.x<=r[1]+e&&p.y>=r[2]-e&&p.y<=r[3]+e&&p.z>=r[4]-e&&p.z<=r[5]+e;
export function removeFixedStand(bay){
 // Call before setting bay.position/adding it to HQ; bounds are in native bay-local coordinates.
 bay.updateMatrixWorld(true);
 const mesh=[],hidden=[],changes=[];
 const stats={dedicated:0,triangles:0,shared:[]};
 const inv=bay.matrixWorld.clone().invert();
 bay.traverse(o=>{if(o.isMesh&&o.name.startsWith('BayFixed_'))mesh.push(o)});
 for(const o of mesh){
  const g=o.geometry,p=g.attributes.position,ix=g.index;
  if(materialOnly.test(o.name)||/^(?:Inspection|Forged service insignia)\s*•/.test(o.material?.name??'')){
   hidden.push(o);stats.dedicated++;stats.triangles+=(ix?.count??p.count)/3;continue;
  }
  const boxes=residual[o.material?.name];
  if(!boxes)continue;
  const relevant=(points,r)=>points.every(v=>fits(v,r));
  const result=[],hits=boxes.map(()=>0),n=ix?.count??p.count;
  const from=inv.clone().multiply(o.matrixWorld);
  for(let k=0;k+2<n;k+=3){
   const ids=[0,1,2].map(x=>ix?ix.getX(k+x):k+x);
   const points=ids.map(x=>new Vector().fromBufferAttribute(p,x).applyMatrix4(from));
   const index=boxes.findIndex(r=>relevant(points,r));
   if(index<0)result.push(...ids);else hits[index]++;
  }
  if(hits.some(Boolean)){
   const z=new DoorGeometry();
   for(const [k,v] of Object.entries(g.attributes))z.setAttribute(k,v);
   z.setIndex(result);changes.push([o,z]);stats.shared.push({name:o.material.name,before:n/3,after:result.length/3,hits});
  }
 }
 if(stats.dedicated!==17||stats.shared.length!==2||stats.shared.some(r=>r.hits.some(n=>n===0)))throw Error('Original inspection stand asset changed; removal not applied');
 for(const o of hidden)o.removeFromParent();
 for(const [o,g] of changes)o.geometry=g;
 return stats;
}
