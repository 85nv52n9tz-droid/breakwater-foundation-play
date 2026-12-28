import * as T from '../three.module.js';
const images=new Map();
async function textureFor(d,buf,bin,i,color){
 const tex=d.textures[i],im=d.images[tex.source],sam=d.samplers?.[tex.sampler]||{},key=im.uri+':'+color;
 if(!images.has(key))images.set(key,(async()=>{
  let t=await new T.TextureLoader().loadAsync(new URL(im.uri,import.meta.url).href);t.flipY=false;t.colorSpace=color?T.SRGBColorSpace:T.NoColorSpace;t.wrapS=sam.wrapS===33071?T.ClampToEdgeWrapping:sam.wrapS===33648?T.MirroredRepeatWrapping:T.RepeatWrapping;t.wrapT=sam.wrapT===33071?T.ClampToEdgeWrapping:sam.wrapT===33648?T.MirroredRepeatWrapping:T.RepeatWrapping;t.anisotropy=4;return t
 })());return images.get(key)
}
export async function parseNode(buf,withTexture=true){
 let dv=new DataView(buf);if(dv.getUint32(0,true)!==0x46546c67||dv.getUint32(4,true)!==2)throw Error('Invalid native facility GLB');
 let js=dv.getUint32(12,true),d=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,20,js))),bin=28+js;
 const acc=i=>{let a=d.accessors[i],v=d.bufferViews[a.bufferView],size={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[a.type],C={5126:Float32Array,5123:Uint16Array,5125:Uint32Array}[a.componentType];if(!size||!C||v.byteStride)throw Error('Unsupported node GLB layout');return new T.BufferAttribute(new C(buf,bin+(v.byteOffset||0)+(a.byteOffset||0),a.count*size),size,a.normalized||false)};
 let mats=await Promise.all(d.materials.map(async m=>{let p=m.pbrMetallicRoughness,b=p.baseColorFactor||[1,1,1,1],e=m.emissiveFactor||[0,0,0];let mat=new T.MeshStandardMaterial({name:m.name,color:new T.Color().setRGB(...b.slice(0,3)),metalness:p.metallicFactor??1,roughness:p.roughnessFactor??1,emissive:new T.Color().setRGB(...e),emissiveIntensity:m.extensions?.KHR_materials_emissive_strength?.emissiveStrength??1,side:m.doubleSided?T.DoubleSide:T.FrontSide});
 if(withTexture){if(p.baseColorTexture)mat.map=await textureFor(d,buf,bin,p.baseColorTexture.index,true);if(m.normalTexture){mat.normalMap=await textureFor(d,buf,bin,m.normalTexture.index,false);mat.normalScale.setScalar(m.normalTexture.scale??1)}}mat.userData.pulse=/HUMAN_SIGNAL/i.test(m.name);return mat}));
 const root=new T.Group(),nodes=d.nodes.map((n,i)=>{let o=new T.Group;o.name='n'+i;if(n.translation)o.position.set(...n.translation);if(n.rotation)o.quaternion.set(...n.rotation);if(n.scale)o.scale.set(...n.scale);if(n.matrix)o.matrix.fromArray(n.matrix).decompose(o.position,o.quaternion,o.scale);if(n.mesh!=null)for(let p of d.meshes[n.mesh].primitives){let g=new T.BufferGeometry;g.setAttribute('position',acc(p.attributes.POSITION));g.setAttribute('normal',acc(p.attributes.NORMAL));if(p.attributes.TEXCOORD_0!=null)g.setAttribute('uv',acc(p.attributes.TEXCOORD_0));g.setIndex(acc(p.indices));g.computeBoundingBox();let mesh=new T.Mesh(g,mats[p.material]);mesh.userData.mi=p.material;o.add(mesh)}return o});
 d.nodes.forEach((n,i)=>{for(let child of n.children||[])nodes[i].add(nodes[child])});for(let i of d.scenes[d.scene||0].nodes)root.add(nodes[i]);root.updateMatrixWorld(true);
 const animated=new Set(),clips=d.animations.map(a=>new T.AnimationClip(a.name,-1,a.channels.map(c=>{if(c.target.path!=='rotation')throw Error('Unexpected native facility motion');let s=a.samplers[c.sampler];animated.add(nodes[c.target.node]);return new T.QuaternionKeyframeTrack('n'+c.target.node+'.quaternion',acc(s.input).array,acc(s.output).array)})));
 let envelope=new T.Box3().setFromObject(root,true);let mixer=new T.AnimationMixer(root);for(let clip of clips)mixer.clipAction(clip).play();for(let t=0;t<=4;t+=.125){mixer.setTime(t);root.updateMatrixWorld(true);envelope.union(new T.Box3().setFromObject(root,true))}mixer.stopAllAction();root.updateMatrixWorld(true);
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
