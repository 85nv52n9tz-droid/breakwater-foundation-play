import * as T from '../three.module.js';
const types={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16};
const components={5126:Float32Array,5125:Uint32Array,5123:Uint16Array,5122:Int16Array,5121:Uint8Array,5120:Int8Array};
const clamp=(t,a=0,b=1)=>Math.max(a,Math.min(b,t));
const smooth=t=>{t=clamp(t);return t*t*(3-2*t)};
export function parseCivilianCast(buf,applyFog=()=>{}){
 const dv=new DataView(buf);if(dv.getUint32(0,true)!==0x46546c67||dv.getUint32(4,true)!==2)throw Error('Invalid native civilian cast GLB');let len=dv.getUint32(12,true),d=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,20,len))),bin=28+len;
 const root=new T.Group;root.name='Native civilian cast runtime';
 const attr=i=>{let a=d.accessors[i],v=d.bufferViews[a.bufferView],n=types[a.type],C=components[a.componentType];if(!n||!C||a.sparse)throw Error('Unsupported native cast accessor');let stride=v.byteStride??n*C.BYTES_PER_ELEMENT,offset=bin+(v.byteOffset||0)+(a.byteOffset||0);if(stride===n*C.BYTES_PER_ELEMENT&&offset%C.BYTES_PER_ELEMENT===0)return new T.BufferAttribute(new C(buf,offset,a.count*n),n,a.normalized||false);let arr=new C(a.count*n);for(let j=0;j<a.count;j++)arr.set(new C(buf,offset+j*stride,n),j*n);return new T.BufferAttribute(arr,n,a.normalized||false)};
 let mats=d.materials.map(m=>{let p=m.pbrMetallicRoughness||{},base=p.baseColorFactor||[1,1,1,1],m0=new T.MeshStandardMaterial({name:m.name||'',color:new T.Color().setRGB(...base.slice(0,3)),metalness:p.metallicFactor??0,roughness:p.roughnessFactor??.8,side:m.doubleSided?T.DoubleSide:T.FrontSide});m0.userData.nativeColor=m0.color.clone();applyFog(m0);return m0});
 let joints=new Set((d.skins??[]).flatMap(s=>s.joints)),skinned=[];
 let nodes=d.nodes.map((n,i)=>{let o=joints.has(i)?new T.Bone:new T.Group;o.name=n.name??('cast-'+i);if(n.translation)o.position.fromArray(n.translation);if(n.rotation)o.quaternion.fromArray(n.rotation);if(n.scale)o.scale.fromArray(n.scale);if(n.matrix)new T.Matrix4().fromArray(n.matrix).decompose(o.position,o.quaternion,o.scale);
  if(n.mesh!=null)for(let p of d.meshes[n.mesh].primitives){let g=new T.BufferGeometry;for(let [k,name] of [['POSITION','position'],['NORMAL','normal'],['TEXCOORD_0','uv'],['COLOR_0','color'],['JOINTS_0','skinIndex'],['WEIGHTS_0','skinWeight']])if(p.attributes[k]!=null)g.setAttribute(name,attr(p.attributes[k]));if(p.indices!=null)g.setIndex(attr(p.indices));if(!g.attributes.normal)g.computeVertexNormals();g.computeBoundingSphere();let mat=mats[p.material];if(g.attributes.color)mat.vertexColors=true;let mesh=n.skin!=null?new T.SkinnedMesh(g,mat):new T.Mesh(g,mat);mesh.castShadow=true;mesh.receiveShadow=true;mesh.frustumCulled=false;if(n.skin!=null){if(!g.attributes.skinIndex||!g.attributes.skinWeight)throw Error('Missing native skin attributes');skinned.push({mesh,skin:n.skin})}o.add(mesh);
 }return o});
 d.nodes.forEach((n,i)=>{for(let j of n.children??[])nodes[i].add(nodes[j])});for(let i of d.scenes[d.scene||0].nodes)root.add(nodes[i]);root.updateMatrixWorld(true);
 let skeletons=(d.skins??[]).map(s=>{let bones=s.joints.map(j=>nodes[j]),inverses=s.inverseBindMatrices!=null?Array.from({length:bones.length},(_,i)=>new T.Matrix4().fromArray(attr(s.inverseBindMatrices).array,i*16)):bones.map(()=>new T.Matrix4);return new T.Skeleton(bones,inverses)});
 for(let {mesh,skin} of skinned){mesh.bind(skeletons[skin],new T.Matrix4())}
 const props=new Map,clips={};for(let c of d.animations){let tracks=[];for(let ch of c.channels){let sm=c.samplers[ch.sampler],p=ch.target.path,prop=p==='translation'?'position':p==='rotation'?'quaternion':p,Track=p==='rotation'?T.QuaternionKeyframeTrack:T.VectorKeyframeTrack,t=attr(sm.input).array,v=attr(sm.output).array;if(!['position','quaternion','scale'].includes(prop)||sm.interpolation==='CUBICSPLINE')throw Error('Unsupported native cast clip channel');let track=new Track(ch.target.node+'.'+prop,t,v,sm.interpolation==='STEP'?T.InterpolateDiscrete:T.InterpolateLinear),id=ch.target.node+':'+prop;if(!props.has(id))props.set(id,{node:nodes[ch.target.node],prop,rest:nodes[ch.target.node][prop].clone()});tracks.push({id,time:t.at(-1),interp:track.createInterpolant()})}clips[c.name]={name:c.name,duration:Math.max(...tracks.map(t=>t.time)),tracks:new Map(tracks.map(t=>[t.id,t]))}}
 if(!['Walk','Greet','Idle'].every(k=>clips[k]))throw Error('Missing native civilian cast animation');
 const V=new T.Vector3(),Q=new T.Quaternion(),V1=new T.Vector3(),Q1=new T.Quaternion();
 function sample(id,prop,clip,time,out){let t=clips[clip],track=t?.tracks.get(id);if(!track)return out.copy(prop.rest);let sec=clip==='Greet'?clamp(time,0,t.duration):((time%t.duration)+t.duration)%t.duration;return out.fromArray(track.interp.evaluate(sec))}
 function pose(clip,time,prev=null,prevTime=0,blend=1){for(let [id,p] of props){let q=p.prop==='quaternion',a=q?Q:V,b=q?Q1:V1;sample(id,p,clip,time,a);if(prev&&blend<1){sample(id,p,prev,prevTime,b);if(q)b.slerp(a,blend);else b.lerp(a,blend);p.node[p.prop].copy(b)}else p.node[p.prop].copy(a)}root.updateMatrixWorld(true);for(let s of skeletons)s.update()}
 let triangles=0;root.traverse(o=>{if(o.isMesh)triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3});for(let s of skeletons)s.update();let bounds=new T.Box3().setFromObject(root,true);root.visible=false;
 function setProfile(profile){for(let mat of mats){mat.color.copy(mat.userData.nativeColor);let category=mat.name.split('|')[0].trim().toLowerCase(),value=profile.palette?.[category];if(value&&typeof value==='string'){let tint=new T.Color(value);mat.color.lerp(tint,.72)}}root.userData.profileKey=profile.key}
 function show(shot){root.visible=!!shot?.active;if(!root.visible)return;root.position.set(...shot.position);root.rotation.y=shot.heading;let prev=null,pt=0,blend=1,clip=shot.clip,time=shot.clipTime;
  if(clip==='Walk'&&shot.gaitTime!=null)time=shot.gaitTime*clips.Walk.duration;
  if(clip==='Greet'){prev='Walk';pt=(shot.walkEndCycles??2)*clips.Walk.duration;blend=smooth(shot.clipTime/.22);time=shot.clipTime*clips.Greet.duration/(shot.greetDuration??2)}
  else if(clip==='Idle'){prev='Greet';pt=clips.Greet.duration;blend=smooth(shot.clipTime/.25)}
  pose(clip,time,prev,pt,blend)
 }
 function dispose(){root.removeFromParent();root.traverse(o=>{if(o.isMesh)o.geometry.dispose()});for(let m of mats)m.dispose();for(let s of skeletons)s.dispose()}
 return {root,nodes,clips,mats,bounds,triangles,pose,show,setProfile,dispose,skeletons,skinnedMeshes:skinned.map(x=>x.mesh)};
}
export async function createCastCivilian(scene,profile,applyFog){
 let r=await fetch(new URL(profile.greetingAsset?'greeting-refit/'+profile.greetingAsset+'.glb.gz?v=cast-v42':'cast/'+profile.asset+'.glb.gz?v=cast-v30',import.meta.url));if(!r.ok)throw Error('Native cast unavailable');let raw=await r.arrayBuffer();if(new DataView(raw).getUint32(0,true)!==0x46546c67)raw=await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();let rig=parseCivilianCast(raw,applyFog);rig.setProfile(profile);rig.root.scale.setScalar(profile.greetingScale??1);scene.add(rig.root);return rig
}
