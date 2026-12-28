import {applySatinHull} from './satin-hull-finish.mjs?rev=realism-v1';
// Build only the selected ship's GLB in memory from the exact installed
// packed mesh used by the map. No additional deployment copies of hulls.
const ids=/^(fleet-(aster|atlas|bison|caldera|cicada|glacier|mako|narwhal|orchid|scorpion|seraph|sundial|tern|vesper|wraith)|kestrel|ashglass-sablewing)$/;
export async function unpackNativeHull(buffer){
 const raw=new Uint8Array(buffer);
 if(raw[0]!==31||raw[1]!==139||raw[2]!==8)return buffer;
 if(typeof DecompressionStream!=='function'||raw.byteLength<18)throw Error('Native packed hull requires gzip support');
 const size=new DataView(buffer).getUint32(raw.length-4,true);
 if(size<52||size>12582912)throw Error('Invalid native hull compressed size');
 const unpacked=await new Response(new Blob([buffer]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
 if(unpacked.byteLength!==size)throw Error('Truncated native hull');
 return unpacked;
}
export function nativeHullGLB(buffer,id){
 if(!ids.test(id))throw Error('Unknown installed hull');
 if(buffer.byteLength<16)throw Error('Invalid hull header');
 const d=new DataView(buffer),n=d.getUint32(0,true),c=d.getUint32(4,true),bits=d.getUint32(8,true),pins=d.getUint32(12,true),off=16+pins*12;
 if(n<3||n>200000||c%3||c<3||![16,32].includes(bits)||pins>12||off+n*18+c*bits/8!==buffer.byteLength)throw Error('Invalid native hull dimensions');
 const verts=new Float32Array(n*3),norms=new Float32Array(n*3),paint=new Float32Array(n*3),surface=new Uint8Array(n*2),emission=new Uint8Array(n*3);
 let ax=0,az=0;
 for(let i=0;i<n;i++){
  const k=off+i*18,p=i*3;let len=0;
  for(let j=0;j<3;j++){
   verts[p+j]=d.getInt16(k+j*2,true)/16000*6.63;
   const normal=d.getInt8(k+6+j)/127;norms[p+j]=normal;len+=normal*normal;
   paint[p+j]=d.getUint8(k+9+j)/255;emission[p+j]=d.getUint8(k+12+j);
  }
  const denom=Math.max(1e-8,Math.sqrt(len));for(let j=0;j<3;j++)norms[p+j]/=denom;
  surface[2*i]=d.getUint8(k+15);surface[2*i+1]=d.getUint8(k+16);
  ax=Math.max(ax,Math.abs(verts[p]));az=Math.max(az,Math.abs(verts[p+2]));
 }
 const scale=Math.max(1,ax/5.68,az/6.99);let floor=Infinity;
 for(let i=0;i<verts.length;i++){verts[i]/=scale;if(i%3===1)floor=Math.min(floor,verts[i]);}
 const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
 for(let i=0;i<verts.length;i++){const j=i%3;if(j===1)verts[i]-=floor+.89;min[j]=Math.min(min[j],verts[i]);max[j]=Math.max(max[j],verts[i]);}
 // Keep every new hull inside the already approved Redwing arrival envelope.
 // Uniform scale (never stretch); preserve the exact -0.89 deck-contact floor.
 const fit=Math.min(1,11.36/Math.max(1e-9,max[0]-min[0]),2.852/Math.max(1e-9,max[1]-min[1]),11.93/Math.max(1e-9,max[2]-min[2]));
 const dx=0,dy=-.89-min[1]*fit;
 let dz=0;if(min[2]*fit+dz< -4.94)dz=-4.94-min[2]*fit;if(max[2]*fit+dz>6.99)dz=6.99-max[2]*fit;
 const shift=[dx,dy,dz];for(let k=0;k<3;k++){min[k]=min[k]*fit+shift[k];max[k]=max[k]*fit+shift[k];}
 for(let i=0;i<verts.length;i++)verts[i]=verts[i]*fit+shift[i%3];
 const indexStart=off+n*18,groups=new Map(),width=bits/8;
 const readIndex=i=>bits===16?d.getUint16(indexStart+i*width,true):d.getUint32(indexStart+i*width,true);
 for(let i=0;i<c;i+=3){
  const ids=[readIndex(i),readIndex(i+1),readIndex(i+2)];
  if(ids.some(j=>j>=n))throw Error('Native hull index out of bounds');
  let m=0,r=0,em=[0,0,0];for(const j of ids){m+=surface[j*2];r+=surface[j*2+1];for(let k=0;k<3;k++)em[k]+=emission[j*3+k];}
  m/=765;r/=765;em=em.map(v=>v/765);
  let key=Math.min(3,Math.floor(m*4))*3+Math.min(2,Math.floor(r*3));if(Math.max(...em)>.15)key=12;
  if(!groups.has(key))groups.set(key,{indices:[],m:0,r:0,e:[0,0,0],count:0});
  const g=groups.get(key);g.indices.push(...ids);g.m+=m;g.r+=r;g.count++;for(let k=0;k<3;k++)g.e[k]+=em[k];
 }
 const chunks=[],views=[],accessors=[];let length=0;
 function accessor(a,target,componentType,type,count,bounds){
  const aligned=(length+3)&~3;if(aligned!==length)chunks.push(new Uint8Array(aligned-length));length=aligned;
  const u=new Uint8Array(a.buffer,a.byteOffset,a.byteLength);views.push({buffer:0,byteOffset:length,byteLength:u.length,target});chunks.push(u);length+=u.length;
  accessors.push({bufferView:views.length-1,componentType,count,type,...bounds});return accessors.length-1;
 }
 const POSITION=accessor(verts,34962,5126,'VEC3',n,{min,max}),NORMAL=accessor(norms,34962,5126,'VEC3',n),COLOR_0=accessor(paint,34962,5126,'VEC3',n);
 const materials=[],primitives=[];
 for(const key of [...groups.keys()].sort((a,b)=>a-b)){
  const g=groups.get(key),a=bits===16?new Uint16Array(g.indices):new Uint32Array(g.indices);
  const indices=accessor(a,34963,bits===16?5123:5125,'SCALAR',a.length);
  const material={name:'Installed hull surface '+key,pbrMetallicRoughness:{baseColorFactor:[1,1,1,1],metallicFactor:g.m/g.count,roughnessFactor:Math.max(.1,g.r/g.count)}};
  if(key===12)material.emissiveFactor=g.e.map(v=>v/g.count);
  materials.push(material);primitives.push({attributes:{POSITION,NORMAL,COLOR_0},indices,material:materials.length-1});
 }
 const gltf={asset:{version:'2.0',generator:'Breakwater native geometry'},scene:0,scenes:[{nodes:[0]}],nodes:[{mesh:0,name:id}],meshes:[{primitives}],materials,accessors,bufferViews:views,buffers:[{byteLength:length}]};
 const json=new TextEncoder().encode(JSON.stringify(gltf)),jlen=(json.length+3)&~3,blen=(length+3)&~3,out=new Uint8Array(28+jlen+blen),h=new DataView(out.buffer);
 out.set([103,108,84,70],0);h.setUint32(4,2,true);h.setUint32(8,out.length,true);h.setUint32(12,jlen,true);out.set([74,83,79,78],16);out.fill(32,20,20+jlen);out.set(json,20);
 h.setUint32(20+jlen,blen,true);out.set([66,73,78,0],24+jlen);let at=28+jlen;for(const bytes of chunks){out.set(bytes,at);at+=bytes.length;}
 return out.buffer;
}
export async function loadNativeHull(loader,id){
 if(!ids.test(id))throw Error('Unknown installed hull');
 // Load the native map LOD directly; detailed mobile GLBs stay separate so
 // the owner's browser game remains within the private site artifact budget.
 const path=new URL('../ember-frontier/fleet-gl/meshes/'+id+'.mesh?fleet-ai-material-review-1&fleet-geometry-detail-1&satin-codex-v2&fleet-realism-v1&native-bay-1&fleet-realism-v1',import.meta.url);
 const response=await fetch(path);if(!response.ok)throw Error('Installed hull unavailable: '+id);
 const glb=nativeHullGLB(await unpackNativeHull(await response.arrayBuffer()),id);
 const result=await loader.parseAsync(glb,new URL('.',import.meta.url).href);
 applySatinHull(result.scene);result.scene.userData.hullVisualSource='Native realism-refitted map hull with actual surface fittings';return result;
}
