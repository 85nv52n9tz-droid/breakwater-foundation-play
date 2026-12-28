import * as T from '../three.module.js';
export const UMBRA_SCALE=.62, BUILD_SECONDS=5.8, IDLE_SECONDS=85;
export const CAUTER_NODE_IDS=new Set(['cauter-grid-heart-node-1','cauter-grid-heart-node-2']);
export const UMBRA_NODE_IDS=new Set(['driftgate-core-node-1','driftgate-atlas-uplink']);
export const signalPulse=seconds=>.82+.35*(.5+.5*Math.sin(seconds*2.7));
export function umbraPlacement(anchor,height){return {x:anchor.x,z:anchor.z,y:height(anchor.x,anchor.z)+.08,scale:UMBRA_SCALE}}
// Exact-bytes texture reuse across Citadels with identical embedded maps.
// A failed decode retries once; geometry still appears using its material tint.
const textureEntries=[];
async function loadCitadelTexture(bytes,mime){
 const existing=textureEntries.find(t=>t.mime===mime&&t.bytes.length===bytes.length&&t.bytes.every((v,i)=>v===bytes[i]));
 if(existing)return existing.promise;
 const entry={mime,bytes:bytes.slice(),promise:null};
 entry.promise=(async()=>{let error;for(let attempt=0;attempt<2;attempt++){let u=URL.createObjectURL(new Blob([entry.bytes],{type:mime}));try{let t=await new T.TextureLoader().loadAsync(u);t.flipY=false;t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t}catch(e){error=e}finally{URL.revokeObjectURL(u)}}throw error})().catch(error=>{let i=textureEntries.indexOf(entry);if(i>=0)textureEntries.splice(i,1);throw error});
 textureEntries.push(entry);return entry.promise;
}
export async function parseUmbrafold(buf,withTexture=true){
 const dv=new DataView(buf);if(dv.getUint32(0,true)!==0x46546c67||dv.getUint32(4,true)!==2)throw Error('Invalid exact Umbrafold GLB');
 const js=dv.getUint32(12,true),d=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,20,js))),bin=28+js;
 const attrib=i=>{let a=d.accessors[i],v=d.bufferViews[a.bufferView],size={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[a.type],C={5126:Float32Array,5123:Uint16Array,5125:Uint32Array}[a.componentType];if(!size||!C||v.byteStride)throw Error('Unsupported approved GLB layout');return new T.BufferAttribute(new C(buf,bin+(v.byteOffset||0)+(a.byteOffset||0),a.count*size),size,a.normalized||false)};
 let mats=[];for(let m of d.materials){let p=m.pbrMetallicRoughness||{},bc=p.baseColorFactor||[1,1,1,1],ec=m.emissiveFactor||[0,0,0];let mat=new T.MeshStandardMaterial({name:m.name,color:new T.Color().setRGB(...bc.slice(0,3)),metalness:p.metallicFactor??1,roughness:p.roughnessFactor??1,emissive:new T.Color().setRGB(...ec),side:m.doubleSided?T.DoubleSide:T.FrontSide,vertexColors:!!p.baseColorTexture});if(withTexture&&p.baseColorTexture){let im=d.images[d.textures[p.baseColorTexture.index].source],v=d.bufferViews[im.bufferView],bytes=new Uint8Array(buf,bin+(v.byteOffset||0),v.byteLength);try{mat.map=await loadCitadelTexture(bytes,im.mimeType)}catch(e){console.warn('Citadel texture unavailable; retaining native geometry and material',m.name,e);mat.color.multiplyScalar(.43)}}mats.push(mat)}
 const root=new T.Group(),nodes=d.nodes.map((n,i)=>{let o=new T.Group;o.name='u'+i;o.userData.authoredName=n.name;if(n.translation)o.position.set(...n.translation);if(n.rotation)o.quaternion.set(...n.rotation);if(n.scale)o.scale.set(...n.scale);if(n.mesh!=null)for(let p of d.meshes[n.mesh].primitives){let g=new T.BufferGeometry;for(let [k,name] of Object.entries({POSITION:'position',NORMAL:'normal',COLOR_0:'color',TEXCOORD_0:'uv'}))if(p.attributes[k]!=null)g.setAttribute(name,attrib(p.attributes[k]));if(p.indices!=null)g.setIndex(attrib(p.indices));g.computeBoundingBox();g.computeBoundingSphere();let mesh=new T.Mesh(g,mats[p.material]);mesh.castShadow=mesh.receiveShadow=true;o.add(mesh)}return o});
 d.nodes.forEach((n,i)=>{for(let child of n.children||[])nodes[i].add(nodes[child])});for(let i of d.scenes[d.scene||0].nodes)root.add(nodes[i]);root.updateMatrixWorld(true);
 const clips=d.animations.map(a=>new T.AnimationClip(a.name,-1,a.channels.map(c=>{const s=a.samplers[c.sampler],kind=c.target.path,prop=kind==='translation'?'position':kind;let Track=kind==='rotation'?T.QuaternionKeyframeTrack:T.VectorKeyframeTrack;return new Track('u'+c.target.node+'.'+(prop==='rotation'?'quaternion':prop),attrib(s.input).array,attrib(s.output).array,s.interpolation==='STEP'?T.InterpolateDiscrete:T.InterpolateLinear)})));
 let box=new T.Box3().setFromObject(root,true),triangles=0;root.traverse(o=>{if(o.isMesh)triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3});
 const build=clips.find(c=>c.name==='Build'),idle=clips.find(c=>c.name==='Idle');if(!build||!idle)throw Error('Missing exact native Build/Idle clips');
 // Sample original authored tracks directly, no synthetic motion or frame packing.
 // Applying final build tracks first preserves staged node scale and translations,
 // then Idle replaces only the two rotating aperture quaternions.
 const bind=c=>c.tracks.map(t=>{let [node,prop]=t.name.split('.'),o=nodes[Number(node.slice(1))],interpolant=t.createInterpolant();return {o,prop,interpolant}});
 const bt=bind(build),it=bind(idle),sample=(tracks,t)=>{for(let a of tracks)a.o[a.prop].fromArray(a.interpolant.evaluate(t))};
 function apply(buildTime,idleTime=null){sample(bt,Math.max(0,Math.min(build.duration,buildTime)));if(idleTime!=null)sample(it,((idleTime%idle.duration)+idle.duration)%idle.duration);(mats.find(m=>m.emissive.r+m.emissive.g+m.emissive.b>0)??mats[1]).emissiveIntensity=signalPulse(idleTime??buildTime);root.updateMatrixWorld(true)}
 return {root,nodes,clips,build,idle,box,triangles,mats,apply};
}
async function readCitadel(url){
 let error;for(let attempt=0;attempt<2;attempt++)try{let r=await fetch(url,attempt?{cache:'reload'}:undefined);if(!r.ok)throw Error('Citadel asset HTTP '+r.status);let raw=await r.arrayBuffer();if(new DataView(raw).getUint32(0,true)!==0x46546c67)raw=await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();if(new DataView(raw).getUint32(0,true)!==0x46546c67)throw Error('Invalid Citadel asset');return raw}catch(e){error=e}throw error;
}
export async function createUmbrafold(scene,anchor,height){
 let raw=await readCitadel(new URL('Umbrafold.glb.gz?v=umbrafold-v13',import.meta.url));let rig=await parseUmbrafold(raw),p=umbraPlacement(anchor,height);
 rig.root.position.set(p.x,p.y,p.z);rig.root.scale.setScalar(p.scale);rig.root.visible=false;scene.add(rig.root);rig.apply(0);return {...rig,placement:p,show(state){rig.root.visible=state.phase==='building'||state.phase==='revealed';if(rig.root.visible)rig.apply(state.buildTime,state.phase==='revealed'?state.idleTime:null)}};
}

// Cauter exact Codex original: authored footprint, scale and anchor unchanged.
export async function createCauter(scene,anchor,height){
 let raw=await readCitadel(new URL('Cauter.glb.gz?v=cauter-v19',import.meta.url));let rig=await parseUmbrafold(raw),p={x:anchor.x,y:anchor.elevation,z:anchor.z,scale:1};
 rig.root.position.set(p.x,p.y,p.z);rig.root.scale.setScalar(1);rig.root.visible=false;scene.add(rig.root);rig.apply(0);return {...rig,placement:p,show(state){rig.root.visible=state.phase==='building'||state.phase==='revealed';if(rig.root.visible)rig.apply(state.buildTime,state.phase==='revealed'?state.idleTime:null)}};
}

// Exact Codex Charred Watch #03, a third independent test scout. The model
// retains its full authored Build and Idle clips and geometry, uniformly
// sized to the existing flat dark clearing at canonical site #45.
export const CHARRED_NODE_IDS=new Set(['north-watch-survey-node-1','north-watch-survey-node-2']);
export const CHARRED_SCALE=.76;
export async function createCharred(scene,anchor,height){
 let raw=await readCitadel(new URL('CharredWatch.glb.gz?v=charred-v24',import.meta.url));let rig=await parseUmbrafold(raw);rig.apply(5.8,0);let fullHeight=new T.Box3().setFromObject(rig.root,true).max.y,p={x:anchor.x,y:height(anchor.x,anchor.z)+.08,z:anchor.z,scale:CHARRED_SCALE};
 rig.root.position.set(p.x,p.y,p.z);rig.root.scale.setScalar(p.scale);rig.root.visible=false;scene.add(rig.root);rig.apply(0);return {...rig,fullHeight,placement:p,show(state){rig.root.visible=state.phase==='building'||state.phase==='revealed';if(rig.root.visible)rig.apply(state.buildTime,state.phase==='revealed'?state.idleTime:null)}};
}

// Exact Codex Flint Shards native geometry and clips, fitted to the canonical clearing.
export const FLINT_NODE_IDS=new Set(['northwest-shards-survey-node-1','northwest-shards-survey-node-2']);
export const FLINT_SCALE=.70;
export async function createFlint(scene,anchor,height){
 let raw=await readCitadel(new URL('FlintShards.glb.gz?v=flint-v26',import.meta.url));let rig=await parseUmbrafold(raw);rig.apply(5.8,0);let fullHeight=new T.Box3().setFromObject(rig.root,true).max.y,p={x:anchor.x,y:height(anchor.x,anchor.z)+.08,z:anchor.z,scale:FLINT_SCALE};
 rig.root.position.set(p.x,p.y,p.z);rig.root.scale.setScalar(p.scale);rig.root.visible=false;scene.add(rig.root);rig.apply(0);return {...rig,fullHeight,placement:p,show(state){rig.root.visible=state.phase==='building'||state.phase==='revealed';if(rig.root.visible)rig.apply(state.buildTime,state.phase==='revealed'?state.idleTime:null)}};
}

// Exact Codex Ferroclast #05 native long-loop clips, fitted to existing basalt clearing.
export const FERRO_NODE_IDS=new Set(['basalt-shear-core-node-1','basalt-shear-core-node-2']);
export const FERRO_SCALE=.68;
export async function createFerro(scene,anchor,height){
 let raw=await readCitadel(new URL('Ferroclast.glb.gz?v=ferro-v29',import.meta.url));let rig=await parseUmbrafold(raw);rig.apply(5.8,0);let fullHeight=new T.Box3().setFromObject(rig.root,true).max.y,p={x:anchor.x,y:height(anchor.x,anchor.z)+.08,z:anchor.z,scale:FERRO_SCALE};
 rig.root.position.set(p.x,p.y,p.z);rig.root.scale.setScalar(p.scale);rig.root.visible=false;scene.add(rig.root);rig.apply(0);return {...rig,fullHeight,placement:p,show(state){rig.root.visible=state.phase==='building'||state.phase==='revealed';if(rig.root.visible)rig.apply(state.buildTime,state.phase==='revealed'?state.idleTime:null)}};
}

// Exact Codex Blackstone #07, gallery-only original. Visual-only fit to unused canonical tier 7 heart #65; campaign metadata unchanged.
export const BLACKSTONE_NODE_IDS=new Set(['blind-dish-node-1','blind-atlas-uplink']);
export const BLACKSTONE_SCALE=.61;
export async function createBlackstone(scene,anchor,height){
 let raw=await readCitadel(new URL('Blackstone.glb.gz?v=blackstone-v32',import.meta.url));let rig=await parseUmbrafold(raw);rig.apply(5.8,0);let fullHeight=new T.Box3().setFromObject(rig.root,true).max.y,p={x:anchor.x,y:height(anchor.x,anchor.z)+.08,z:anchor.z,scale:BLACKSTONE_SCALE};
 rig.root.position.set(p.x,p.y,p.z);rig.root.scale.setScalar(p.scale);rig.root.visible=false;scene.add(rig.root);rig.apply(0);return {...rig,fullHeight,placement:p,show(state){rig.root.visible=state.phase==='building'||state.phase==='revealed';if(rig.root.visible)rig.apply(state.buildTime,state.phase==='revealed'?state.idleTime:null)}};
}

export const IRONSPAN_NODE_IDS=new Set(['fallow-array-core-node-1', 'fallow-array-core-node-3']);
export const IRONSPAN_SCALE=0.45;
export async function createIronspan(scene,anchor,height){
 let raw=await readCitadel(new URL('Ironspan.glb.gz?v=ironspan-v35',import.meta.url));let rig=await parseUmbrafold(raw);rig.apply(5.8,0);let fullHeight=new T.Box3().setFromObject(rig.root,true).max.y,p={x:anchor.x,y:height(anchor.x,anchor.z)+.08,z:anchor.z,scale:IRONSPAN_SCALE};
 rig.root.position.set(p.x,p.y,p.z);rig.root.scale.setScalar(p.scale);rig.root.visible=false;scene.add(rig.root);rig.apply(0);return {...rig,fullHeight,placement:p,show(state){rig.root.visible=state.phase==='building'||state.phase==='revealed';if(rig.root.visible)rig.apply(state.buildTime*rig.build.duration/5.8,state.phase==='revealed'?state.idleTime:null)}};
}

export const VERMILION_NODE_IDS=new Set(['iron-veil-survey-node-3', 'iron-veil-atlas-uplink']);
export const VERMILION_SCALE=0.49;
export async function createVermilion(scene,anchor,height){
 let raw=await readCitadel(new URL('Vermilion.glb.gz?v=vermilion-v35',import.meta.url));let rig=await parseUmbrafold(raw);rig.apply(5.8,0);let fullHeight=new T.Box3().setFromObject(rig.root,true).max.y,p={x:anchor.x,y:height(anchor.x,anchor.z)+.08,z:anchor.z,scale:VERMILION_SCALE};
 rig.root.position.set(p.x,p.y,p.z);rig.root.scale.setScalar(p.scale);rig.root.visible=false;scene.add(rig.root);rig.apply(0);return {...rig,fullHeight,placement:p,show(state){rig.root.visible=state.phase==='building'||state.phase==='revealed';if(rig.root.visible)rig.apply(state.buildTime*rig.build.duration/5.8,state.phase==='revealed'?state.idleTime:null)}};
}

export const CROWN_NODE_IDS=new Set(['black-crown-survey-node-3','black-crown-atlas-uplink']);
export const CROWN_SCALE=0.49;
export async function createCrown(scene,anchor,height){
 let raw=await readCitadel(new URL('Crown.glb.gz?v=black-crown-v38',import.meta.url));let rig=await parseUmbrafold(raw);rig.apply(5.8,0);let fullHeight=new T.Box3().setFromObject(rig.root,true).max.y,p={x:anchor.x,y:height(anchor.x,anchor.z)+.08,z:anchor.z,scale:CROWN_SCALE};
 rig.root.position.set(p.x,p.y,p.z);rig.root.scale.setScalar(p.scale);rig.root.visible=false;scene.add(rig.root);rig.apply(0);return {...rig,fullHeight,placement:p,show(state){rig.root.visible=state.phase==='building'||state.phase==='revealed';if(rig.root.visible)rig.apply(state.buildTime*rig.build.duration/5.8,state.phase==='revealed'?state.idleTime:null)}};
}

// Rivet Ward #02 uses its existing canonical control-deck clearing; no campaign tier change.
export const RIVET_NODE_IDS=new Set(['rivet-ward-core-node-1','rivet-ward-core-node-2']);
export const RIVET_SCALE=.50;
export async function createRivet(scene,anchor,height){
 let raw=await readCitadel(new URL('RivetWard.glb.gz?v=rivet-v41',import.meta.url));
 let rig=await parseUmbrafold(raw);rig.apply(rig.build.duration,0);let fullHeight=new T.Box3().setFromObject(rig.root,true).max.y,p={x:anchor.x,y:height(anchor.x,anchor.z)+.08,z:anchor.z,scale:RIVET_SCALE};
 rig.root.position.set(p.x,p.y,p.z);rig.root.scale.setScalar(p.scale);rig.root.visible=false;scene.add(rig.root);rig.apply(0);return {...rig,fullHeight,placement:p,show(state){rig.root.visible=state.phase==='building'||state.phase==='revealed';if(rig.root.visible)rig.apply(state.buildTime*rig.build.duration/5.8,state.phase==='revealed'?state.idleTime:null)}};
}
