import * as T from '../three.module.js';
// The approved five artist GLBs are the only geometry source. For phone performance
// static surfaces are combined by original authored material; animated groups retain
// exact local pivots and quaternion keyframes. The regional LOD selects larger original
// mesh components, not a second invented node. No underlying plan IDs/roles are edited.
// V11 raises only authored pulse red signals, preserving exact hue, rhythm and geometry.
export const nodeRedPulse=now=>(.58+.42*(.5+.5*Math.sin(now*.0033)))*3.12;
export const ROLES=['power','uplink','shield','backup','control'];
const controls=new Set(['north-bastion-atlas-uplink','driftgate-atlas-uplink','black-crown-atlas-uplink','south-atlas-atlas-uplink','emberbreak-atlas-uplink']);
// Map exact support visuals only to verified native support IDs.
export const UNIQUE_NODE_DESIGNS=Object.freeze({
 'cauter-grid-heart-node-1':'01','cauter-grid-heart-node-2':'02',
 'rivet-ward-core-node-1':'03','rivet-ward-core-node-2':'04',
 'north-watch-survey-node-1':'05','north-watch-survey-node-2':'06',
 'northwest-shards-survey-node-1':'07','northwest-shards-survey-node-2':'08',
 'basalt-shear-core-node-1':'09','basalt-shear-core-node-2':'10',
 'driftgate-core-node-1':'11','driftgate-atlas-uplink':'12',
 'blind-dish-node-1':'13','blind-atlas-uplink':'14',
 'fallow-array-core-node-1':'15','fallow-array-core-node-3':'16',
 'iron-veil-survey-node-3':'17','iron-veil-atlas-uplink':'18',
 'black-crown-survey-node-3':'19','black-crown-atlas-uplink':'20'
});
export function selectNodes(sites,districts){
 const occupied=new Set(districts.filter(d=>d.faction==='occupied').map(d=>d.id));
 return sites.filter(s=>occupied.has(s.zone)&&['power','uplink','shield','backup'].includes(s.role)).map(s=>({site:s,design:UNIQUE_NODE_DESIGNS[s.id]?'unique/'+UNIQUE_NODE_DESIGNS[s.id]:s.role==='uplink'&&controls.has(s.id)?'control':s.role}));
}
export function placeNode(s,b,height){
 const w=b.max.x-b.min.x,d=b.max.z-b.min.z; // keep centre origin and authored +Z entrance
 // V9: enlarge within the actual occupied clearing, not the small planning marker.
 // Retain the centre and entrance. The authored 18m + half-pad stain radius
 // and surrounding flat terrain provide a wide independent art-only clearance.
 const scale=2.80;
 const yScale=Math.min(scale,13/Math.max(.1,b.max.y));
 const y=height(s.x,s.z);
 return {scale,yScale,y,width:w*scale,depth:d*scale,top:b.max.y*yScale,buried:b.min.y*yScale};
}
const images=new Map(),nodeFinish=new Set(['obsidian','iron','stone','rock','rubber']),finishCache=new Map();
export const readableNodeMaterials=Array.from(nodeFinish);
export function nodeTone(name,metalness){return nodeFinish.has(name)?{metalness:Math.min(metalness,.15),fill:['obsidian','iron'].includes(name)?.12:.055}:null}
async function finishTexture(name){
 if(!finishCache.has(name))finishCache.set(name,(async()=>{let t=await new T.TextureLoader().loadAsync(new URL('readable-v10/'+name+'.png?v=nodes-v10',import.meta.url).href);t.flipY=false;t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t})());
 return finishCache.get(name);
}
async function textureFor(d,buf,bin,i,color){
 const tex=d.textures[i],im=d.images[tex.source],sam=d.samplers?.[tex.sampler]||{},iv=d.bufferViews[im.bufferView],imageBytes=new Uint8Array(buf,bin+(iv.byteOffset||0),iv.byteLength);let hash=2166136261;for(let j=0;j<imageBytes.length;j++)hash=Math.imul(hash^imageBytes[j],16777619);const key=im.name+':'+color+':'+imageBytes.length+':'+(hash>>>0);
 if(!images.has(key))images.set(key,(async()=>{
  const v=d.bufferViews[im.bufferView],blob=new Blob([new Uint8Array(buf,bin+(v.byteOffset||0),v.byteLength)],{type:im.mimeType});
  const u=URL.createObjectURL(blob);try{let t=await new T.TextureLoader().loadAsync(u);t.flipY=false;t.colorSpace=color?T.SRGBColorSpace:T.NoColorSpace;t.wrapS=sam.wrapS===33071?T.ClampToEdgeWrapping:sam.wrapS===33648?T.MirroredRepeatWrapping:T.RepeatWrapping;t.wrapT=sam.wrapT===33071?T.ClampToEdgeWrapping:sam.wrapT===33648?T.MirroredRepeatWrapping:T.RepeatWrapping;t.anisotropy=4;return t}finally{URL.revokeObjectURL(u)}
 })());return images.get(key)
}
export async function parseNode(buf,withTexture=true){
 let dv=new DataView(buf);if(dv.getUint32(0,true)!==0x46546c67||dv.getUint32(4,true)!==2)throw Error('Invalid approved node GLB');
 let js=dv.getUint32(12,true),d=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,20,js))),bin=28+js;
 const acc=i=>{let a=d.accessors[i],v=d.bufferViews[a.bufferView],size={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[a.type],C={5126:Float32Array,5123:Uint16Array,5125:Uint32Array}[a.componentType];if(!size||!C||v.byteStride)throw Error('Unsupported node GLB layout');return new T.BufferAttribute(new C(buf,bin+(v.byteOffset||0)+(a.byteOffset||0),a.count*size),size,a.normalized||false)};
 let mats=await Promise.all(d.materials.map(async m=>{let p=m.pbrMetallicRoughness,b=p.baseColorFactor||[1,1,1,1],e=m.emissiveFactor||[0,0,0];let mat=new T.MeshStandardMaterial({name:m.name,color:new T.Color().setRGB(...b.slice(0,3)),metalness:p.metallicFactor??1,roughness:p.roughnessFactor??1,emissive:new T.Color().setRGB(...e),emissiveIntensity:m.extensions?.KHR_materials_emissive_strength?.emissiveStrength??1,side:m.doubleSided?T.DoubleSide:T.FrontSide});
 if(withTexture){if(p.baseColorTexture)mat.map=await textureFor(d,buf,bin,p.baseColorTexture.index,true);if(m.normalTexture){mat.normalMap=await textureFor(d,buf,bin,m.normalTexture.index,false);mat.normalScale.setScalar(m.normalTexture.scale??1)}}const tone=nodeTone(m.name,mat.metalness);if(tone){mat.metalness=tone.metalness;mat.emissive.setRGB(1,1,1);mat.emissiveIntensity=tone.fill;if(withTexture){mat.map=await finishTexture(m.name);mat.emissiveMap=mat.map}}
 mat.userData.pulse=/PULSE_RED/i.test(m.name);return mat}));
 const root=new T.Group(),nodes=d.nodes.map((n,i)=>{let o=new T.Group;o.name='n'+i;if(n.translation)o.position.set(...n.translation);if(n.rotation)o.quaternion.set(...n.rotation);if(n.scale)o.scale.set(...n.scale);if(n.matrix)o.matrix.fromArray(n.matrix).decompose(o.position,o.quaternion,o.scale);if(n.mesh!=null)for(let p of d.meshes[n.mesh].primitives){let g=new T.BufferGeometry;g.setAttribute('position',acc(p.attributes.POSITION));g.setAttribute('normal',acc(p.attributes.NORMAL));if(p.attributes.TEXCOORD_0!=null)g.setAttribute('uv',acc(p.attributes.TEXCOORD_0));g.setIndex(acc(p.indices));g.computeBoundingBox();let mesh=new T.Mesh(g,mats[p.material]);mesh.userData.mi=p.material;o.add(mesh)}return o});
 d.nodes.forEach((n,i)=>{for(let child of n.children||[])nodes[i].add(nodes[child])});for(let i of d.scenes[d.scene||0].nodes)root.add(nodes[i]);root.updateMatrixWorld(true);
 const animated=new Set(),clips=(d.animations??[]).map(a=>new T.AnimationClip(a.name,-1,a.channels.map(c=>{if(c.target.path!=='rotation')throw Error('Unexpected approved motion');let s=a.samplers[c.sampler];animated.add(nodes[c.target.node]);return new T.QuaternionKeyframeTrack('n'+c.target.node+'.quaternion',acc(s.input).array,acc(s.output).array)})));
 let envelope=new T.Box3().setFromObject(root,true);let mixer=new T.AnimationMixer(root);for(let clip of clips)mixer.clipAction(clip).play();for(let t=0;t<=2;t+=.125){mixer.setTime(t);root.updateMatrixWorld(true);envelope.union(new T.Box3().setFromObject(root,true))}mixer.stopAllAction();root.updateMatrixWorld(true);
 const batches=new Map(),low=new Map(),animRoots=new Map();
 function store(map,mi,geom,matrix){const g=geom.clone().applyMatrix4(matrix);let list=map.get(mi)||[];list.push(g);map.set(mi,list)}
 const identity=new T.Matrix4;
 function walk(obj,group){if(animated.has(obj)){group=obj;animRoots.set(group,new Map())}if(obj.isMesh){let mi=obj.userData.mi,g=obj.geometry;if(group){let m=group.matrixWorld.clone().invert().multiply(obj.matrixWorld);store(animRoots.get(group),mi,g,m)}else store(batches,mi,g,obj.matrixWorld);
 // retain dominant authored components at regional scale, inclusive red signal surfaces
 let box=g.boundingBox.clone().applyMatrix4(obj.matrixWorld),sz=box.getSize(new T.Vector3),s=[sz.x,sz.y,sz.z].sort((a,b)=>b-a);
 if(s[0]>1.37&&s[1]>.68)store(low,mi,g,obj.matrixWorld)
 }for(let c of obj.children)walk(c,group)}
 walk(root,null);
 function merge(list){let v=0,n=0;for(let g of list){v+=g.attributes.position.count;n+=g.index.count}let p=new Float32Array(v*3),norm=new Float32Array(v*3),uv=new Float32Array(v*2),idx=new Uint32Array(n),a=0,b=0;for(let g of list){p.set(g.attributes.position.array,a*3);norm.set(g.attributes.normal.array,a*3);if(g.attributes.uv)uv.set(g.attributes.uv.array,a*2);for(let i=0;i<g.index.count;i++)idx[b+i]=g.index.array[i]+a;a+=g.attributes.position.count;b+=g.index.count;g.dispose()}let out=new T.BufferGeometry;out.setAttribute('position',new T.BufferAttribute(p,3));out.setAttribute('normal',new T.BufferAttribute(norm,3));out.setAttribute('uv',new T.BufferAttribute(uv,2));out.setIndex(new T.BufferAttribute(idx,1));out.computeBoundingSphere();return out}
 function merged(map){return Array.from(map,([mi,l])=>({g:merge(l),mat:mats[mi]}))}
 let stat=merged(batches),far=merged(low),moving=Array.from(animRoots,([r,l])=>({name:r.name,position:r.position.clone(),quaternion:r.quaternion.clone(),scale:r.scale.clone(),parts:merged(l)}));
 let tri=l=>l.reduce((n,o)=>n+o.g.index.count/3,0);
 return {stat,far,moving,clips,envelope,mats,triangles:tri(stat)+moving.reduce((n,o)=>n+tri(o.parts),0),farTriangles:tri(far)};
}
export async function createAINodes(scene,sites,districts,height,isVisible=()=>true,applyFog=()=>{}){
 const rows=selectNodes(sites,districts),assets=new Map(),root=new T.Group;root.name='Approved AI nodes V41';scene.add(root);
 await Promise.all([...new Set(rows.map(r=>r.design))].map(async k=>{let r=await fetch(new URL(k+'.glb?v=unique-approved-v41',import.meta.url));if(!r.ok)throw Error('Node asset unavailable '+k);const a=await parseNode(await r.arrayBuffer());a.mats.forEach(applyFog);assets.set(k,a)}));
 const instanceRows=[],temp=new T.Object3D;
 for(let {site,design} of rows){const a=assets.get(design),p=placeNode(site,a.envelope,height);let near=new T.Group;near.name=site.id;near.position.set(site.x,p.y,site.z);near.scale.set(p.scale,p.yScale,p.scale);let mesh=(g,mat)=>{let m=new T.Mesh(g,mat);m.castShadow=true;m.receiveShadow=true;return m};
 for(let {g,mat} of a.stat)near.add(mesh(g,mat));for(let o of a.moving){let r=new T.Group;r.name=o.name;r.position.copy(o.position);r.quaternion.copy(o.quaternion);r.scale.copy(o.scale);for(let {g,mat} of o.parts)r.add(mesh(g,mat));near.add(r)}let mixer=new T.AnimationMixer(near);for(let clip of a.clips)mixer.clipAction(clip).play();near.visible=false;root.add(near);instanceRows.push({site,design,p,near,mixer,a});
 }
 let lods=[];for(let [k,a] of assets){let entries=instanceRows.filter(r=>r.design===k),meshes=a.far.map(({g,mat})=>{let m=new T.InstancedMesh(g,mat,entries.length);m.count=0;m.receiveShadow=true;m.frustumCulled=false;root.add(m);return m});lods.push({entries,meshes})}
 let last=0,detail=new Set;
 function update(now,view){
 if(now-last>=140||last===0){last=now;const rank=instanceRows.map(r=>[r,Math.hypot(r.site.x-view.x,r.site.z-view.z)]).sort((a,b)=>a[1]-b[1]);detail=new Set(rank.filter(([r,d])=>isVisible(r.site)&&view.span<410&&d<Math.max(100,view.span*1.02)).slice(0,7).map(([r])=>r));for(let r of instanceRows)r.near.visible=detail.has(r);for(let {entries,meshes} of lods){let n=0;for(let r of entries){if(detail.has(r)||!isVisible(r.site))continue;if(view.span<700&&Math.hypot(r.site.x-view.x,r.site.z-view.z)>Math.max(180,view.span*1.6))continue;temp.position.set(r.site.x,r.p.y,r.site.z);temp.scale.set(r.p.scale,r.p.yScale,r.p.scale);temp.updateMatrix();for(let m of meshes)m.setMatrixAt(n,temp.matrix);n++}for(let m of meshes){m.count=n;m.instanceMatrix.needsUpdate=true}}}
 for(let r of detail)r.mixer.setTime(now/1000);
 let pulse=nodeRedPulse(now);for(let a of assets.values())for(let m of a.mats)if(m.userData.pulse)m.emissiveIntensity=pulse;
 }
 return {rows:instanceRows,assets,update,root};
}
export function drawFlatNodes(ctx,rows,view){let span=view.span;for(let {site,design} of rows){let x=site.x-view.x,z=site.z-view.z;if(Math.hypot(x,z)>span*2)continue;const w=design==='shield'?20.0:design==='power'?20.65:design==='backup'?20.3:design==='control'?20.85:20.14,d=design==='power'?14.12:design==='shield'?13.66:design==='backup'?13.97:design==='control'?13.65:13.6,b=Math.max(.15,span/1200);ctx.save();ctx.translate(x,z);ctx.fillStyle='#252a2e';ctx.strokeStyle='#783629';ctx.lineWidth=b;ctx.fillRect(-w*.46,-d*.46,w*.92,d*.92);ctx.strokeRect(-w*.46,-d*.46,w*.92,d*.92);ctx.fillStyle='#a74632';if(design==='power'){for(let i of [-1,1]){ctx.beginPath();ctx.arc(i*w*.19,0,d*.22,0,Math.PI*2);ctx.fill()}}else if(design==='backup'){ctx.fillRect(-w*.30,-d*.18,w*.6,d*.36)}else{ctx.beginPath();ctx.arc(0,0,d*.27,0,Math.PI*2);ctx.stroke();ctx.fillRect(-w*.08,-d*.36,w*.16,d*.72)}ctx.restore()}}
