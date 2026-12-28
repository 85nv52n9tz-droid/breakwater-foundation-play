import * as T from '../three.module.js';
import {interiorFov,exteriorEntryPose,interiorPose,hangarPhase,settledViewport,worldFromRoom,roomFromWorld,GATE_Z,MAP_GATE_Z,MAP_FLOOR,GATE_SCALE} from './camera.mjs?v=hangar-v23';
const HERE=new URL('./',import.meta.url);
async function loadAsset(file){let r=await fetch(new URL(file+'?v=hangar-v20',HERE));if(!r.ok)throw Error('HQ interior asset unavailable');return r}
export async function parseInteriorGLB(buf,withTexture=true){
 const dv=new DataView(buf);if(dv.getUint32(0,true)!==0x46546c67||dv.getUint32(4,true)!==2)throw Error('Invalid native HQ interior GLB');const n=dv.getUint32(12,true),d=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,20,n))),bin=28+n;
 const acc=i=>{let a=d.accessors[i],v=d.bufferViews[a.bufferView],size={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[a.type],C={5126:Float32Array,5123:Uint16Array,5125:Uint32Array,5121:Uint8Array,5122:Int16Array,5120:Int8Array}[a.componentType];if(!size||!C||a.sparse)throw Error('Unsupported native interior accessor');let offset=bin+(v.byteOffset||0)+(a.byteOffset||0),stride=v.byteStride||size*C.BYTES_PER_ELEMENT,arr;if(stride===size*C.BYTES_PER_ELEMENT)arr=new C(buf,offset,a.count*size);else{arr=new C(a.count*size);for(let j=0;j<a.count;j++)arr.set(new C(buf,offset+j*stride,size),j*size)}return new T.BufferAttribute(arr,size,a.normalized||false)};
 const textures=new Map;async function tex(i,color){let k=i+':'+color;if(!textures.has(k))textures.set(k,(async()=>{let a=d.textures[i],im=d.images[a.source],v=d.bufferViews[im.bufferView],sam=d.samplers?.[a.sampler]||{},url=URL.createObjectURL(new Blob([new Uint8Array(buf,bin+(v.byteOffset||0),v.byteLength)],{type:im.mimeType}));try{let t=await new T.TextureLoader().loadAsync(url);t.flipY=false;t.colorSpace=color?T.SRGBColorSpace:T.NoColorSpace;t.wrapS=sam.wrapS===33071?T.ClampToEdgeWrapping:sam.wrapS===33648?T.MirroredRepeatWrapping:T.RepeatWrapping;t.wrapT=sam.wrapT===33071?T.ClampToEdgeWrapping:sam.wrapT===33648?T.MirroredRepeatWrapping:T.RepeatWrapping;t.anisotropy=4;return t}finally{URL.revokeObjectURL(url)}})());return textures.get(k)}
 const mats=await Promise.all(d.materials.map(async m=>{let p=m.pbrMetallicRoughness||{},bc=p.baseColorFactor||[1,1,1,1],ec=m.emissiveFactor||[0,0,0],mat=new T.MeshStandardMaterial({name:m.name,color:new T.Color().setRGB(...bc.slice(0,3)),opacity:bc[3]??1,metalness:p.metallicFactor??1,roughness:p.roughnessFactor??1,emissive:new T.Color().setRGB(...ec),emissiveIntensity:m.extensions?.KHR_materials_emissive_strength?.emissiveStrength??1,side:m.doubleSided?T.DoubleSide:T.FrontSide,transparent:m.alphaMode==='BLEND',alphaTest:m.alphaMode==='MASK'?m.alphaCutoff??.5:0});if(withTexture){if(p.baseColorTexture)mat.map=await tex(p.baseColorTexture.index,true);if(p.metallicRoughnessTexture){mat.roughnessMap=mat.metalnessMap=await tex(p.metallicRoughnessTexture.index,false)}if(m.normalTexture){mat.normalMap=await tex(m.normalTexture.index,false);mat.normalScale.setScalar(m.normalTexture.scale??1)}if(m.emissiveTexture)mat.emissiveMap=await tex(m.emissiveTexture.index,true);if(m.occlusionTexture){mat.aoMap=await tex(m.occlusionTexture.index,false);mat.aoMapIntensity=m.occlusionTexture.strength??1}}return mat}));
 const root=new T.Group();let triangles=0,meshCount=0,nodes=d.nodes.map((n,i)=>{let o=new T.Group;o.name=n.name||'hangarNode'+i;if(n.translation)o.position.set(...n.translation);if(n.rotation)o.quaternion.set(...n.rotation);if(n.scale)o.scale.set(...n.scale);if(n.matrix)o.matrix.fromArray(n.matrix).decompose(o.position,o.quaternion,o.scale);if(n.mesh!=null)for(let p of d.meshes[n.mesh].primitives){let g=new T.BufferGeometry;for(let [k,name] of Object.entries({POSITION:'position',NORMAL:'normal',COLOR_0:'color',TEXCOORD_0:'uv',TEXCOORD_1:'uv1'}))if(p.attributes[k]!=null)g.setAttribute(name,acc(p.attributes[k]));if(p.indices!=null)g.setIndex(acc(p.indices));g.computeBoundingBox();g.computeBoundingSphere();let m=mats[p.material];if(g.hasAttribute('color'))m.vertexColors=true;let mesh=new T.Mesh(g,m);mesh.castShadow=mesh.receiveShadow=true;o.add(mesh);triangles+=(g.index?.count??g.attributes.position.count)/3;meshCount++}return o});
 d.nodes.forEach((n,i)=>{for(let j of n.children||[])nodes[i].add(nodes[j])});for(let i of d.scenes[d.scene||0].nodes)root.add(nodes[i]);root.updateMatrixWorld(true);return {root,triangles,meshCount,materials:mats,nodes,asset:d.asset};
}
export async function loadInterior(cloneRedwing){
 const contract=await (await loadAsset('contract.json')).json();let raw=await(await loadAsset(contract.asset||'v3-interior.glb.gz')).arrayBuffer();if(new DataView(raw).getUint32(0,true)!==0x46546c67)raw=await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();let rig=await parseInteriorGLB(raw),scene=new T.Scene();scene.background=new T.Color(contract.background??0x10161c);scene.add(rig.root);
 for(let l of contract.lights||[]){let color=Array.isArray(l.color)?new T.Color().setRGB(...l.color):new T.Color(l.color??'#ffffff'),light;if(l.type==='hemi')light=new T.HemisphereLight(color,new T.Color(l.ground??'#312820'),l.intensity??1);else if(l.type==='ambient')light=new T.AmbientLight(color,l.intensity??1);else if(l.type==='directional'){light=new T.DirectionalLight(color,l.intensity??1);if(l.target)light.target.position.set(...l.target);scene.add(light.target)}else if(l.type==='spot'){light=new T.SpotLight(color,l.intensity??25,l.distance??20,l.angle??.8,l.penumbra??.5,l.decay??2);if(l.target)light.target.position.set(...l.target);scene.add(light.target)}else light=new T.PointLight(color,l.intensity??25,l.distance??20,l.decay??2);if(l.position)light.position.set(...l.position);if(l.shadow){light.castShadow=true;light.shadow.mapSize.set(512,512);light.shadow.bias=-.0005}scene.add(light)}
 if(!(contract.lights||[]).length){scene.add(new T.HemisphereLight(0xe1e6de,0x382e28,1.15));for(let p of [[0,4,2],[0,4,-3],[2.2,4,-10]]){let l=new T.PointLight(0xffe1b7,45,16,2);l.position.set(...p);scene.add(l)}}
 let ship=cloneRedwing();if(!ship)throw Error('Exact Redwing unavailable');ship.visible=true;ship.position.set(...contract.ship.position);ship.scale.setScalar(contract.ship.scale);ship.rotation.set(0,contract.ship.yaw??0,0);scene.add(ship);
 let camera=new T.PerspectiveCamera(90,1,.045,100);return {scene,camera,contract,rig,ship};
}
// Render the actual interior through the exact open exterior aperture. The
// screen-space texture is a live render from the same physically mapped camera,
// not an image, video or fade. The plane occupies only the doorway.
export function installPortal(asset,scene,home,height,renderer){
 if(asset.portal)return asset.portal;
 // One reusable render target and colour pipeline for both the doorway and
 // the full-screen interior. No exposure, antialias, resolution or material
 // switch as we cross; both passes sample the identical native scene texture.
 let hdr=renderer?.extensions?.has('EXT_color_buffer_float')===true;
 const target=new T.WebGLRenderTarget(390,695,{depthBuffer:true,stencilBuffer:false,type:hdr?T.HalfFloatType:T.UnsignedByteType});
 let gl=renderer?.getContext();let samples=gl?.getInternalformatParameter(gl.RENDERBUFFER,hdr?gl.RGBA16F:gl.RGBA8,gl.SAMPLES);target.samples=samples?.includes(2)?2:0;
 const material=screen=>new T.ShaderMaterial({uniforms:{room:{value:target.texture},resolution:{value:new T.Vector2(390,695)},screen:{value:screen?1:0},exposureRatio:{value:(asset.contract.exposure??1.15)/1.15}},vertexShader:'varying vec2 roomUV; void main(){roomUV=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`uniform sampler2D room; uniform vec2 resolution; uniform float screen; uniform float exposureRatio; varying vec2 roomUV; void main(){vec2 uv=mix(gl_FragCoord.xy/resolution,roomUV,screen);gl_FragColor=texture2D(room,uv);gl_FragColor.rgb*=exposureRatio;
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`,toneMapped:true,depthWrite:!screen,depthTest:!screen});
 const plane=new T.Mesh(new T.PlaneGeometry(6.36*GATE_SCALE,3.65*GATE_SCALE),material(false));
 plane.position.set(home.x,height(home.x,home.z)+MAP_FLOOR+1.825*GATE_SCALE,home.z+MAP_GATE_Z+.045);plane.visible=false;plane.frustumCulled=false;scene.add(plane);
 const screenScene=new T.Scene(),screenCamera=new T.OrthographicCamera(-1,1,1,-1,0,2),screenQuad=new T.Mesh(new T.PlaneGeometry(2,2),material(true));screenCamera.position.z=1;screenQuad.frustumCulled=false;screenScene.add(screenQuad);
 return asset.portal={target,material:plane.material,plane,screenScene,screenCamera,screenQuad,camera:new T.PerspectiveCamera(43,1,.045,100),home,height,hdr,roomShadowReady:false};
}
function renderRoom(asset,renderer,camera){
 let p=asset.portal,size=renderer.getDrawingBufferSize(new T.Vector2),rw=Math.max(1,Math.round(size.x)),rh=Math.max(1,Math.round(size.y));
 if(p.target.width!==rw||p.target.height!==rh)p.target.setSize(rw,rh);
 p.material.uniforms.resolution.value.copy(size);
 const prior=renderer.getRenderTarget(),shadow=renderer.shadowMap.needsUpdate;
 // Bake room shadows only once because the room and docked ship are static.
 // Never consume the map's shadow refresh during the two-scene render.
 renderer.shadowMap.needsUpdate=!p.roomShadowReady;renderer.setRenderTarget(p.target);renderer.render(asset.scene,camera);renderer.setRenderTarget(prior);renderer.shadowMap.needsUpdate=shadow;p.roomShadowReady=true;
}
export async function warmPortal(asset,renderer,w,h){
 let p=asset.portal,c=p.camera,first=asset.contract.waypoints[0];c.position.set(...first.position);c.lookAt(...first.target);c.aspect=w/h;c.fov=interiorFov(w,h,first.horizontalFov);c.updateProjectionMatrix();c.updateMatrixWorld(true);
 // Actual GPU render at target resolution allocates textures/framebuffer and
 // room shadows before enabling Hangar, not during its first visible frame.
 await renderer.compileAsync(asset.scene,c);await renderer.compileAsync(p.screenScene,p.screenCamera);renderRoom(asset,renderer,c);
}
export function renderPortal(asset,renderer,mapCamera,w,h){
 let p=asset.portal;if(!p||!p.plane.visible)return;
 let c=p.camera;c.aspect=w/h;c.fov=mapCamera.fov;c.position.set(...roomFromWorld(mapCamera.position.toArray(),p.home,p.height));let dir=mapCamera.getWorldDirection(new T.Vector3);c.lookAt(c.position.x-dir.x,c.position.y+dir.y,c.position.z-dir.z);c.updateProjectionMatrix();c.updateMatrixWorld(true);
 renderRoom(asset,renderer,c);
}
export function renderInteriorFrame(asset,renderer,viewport,w,h){
 let p=asset.portal;renderRoom(asset,renderer,asset.camera);
 renderer.setScissorTest(false);renderer.setViewport(0,0,w,h);renderer.setClearColor(0x10161b,1);renderer.clear(true,true,true);renderer.setViewport(viewport.x,viewport.y,viewport.width,viewport.height);renderer.setScissor(viewport.x,viewport.y,viewport.width,viewport.height);renderer.setScissorTest(true);let auto=renderer.autoClear;renderer.autoClear=false;renderer.render(p.screenScene,p.screenCamera);renderer.autoClear=auto;renderer.setScissorTest(false);renderer.setViewport(0,0,w,h);
}
export function mountHangar(asset,home,height,startPose,now){if(asset.portal){asset.portal.home=home;asset.portal.height=height}return {asset,home,height,startPose,start:now,phase:'approach',switched:false}}
export function updateHangar(state,now,w,h){
 let elapsed=now-state.start,frame=hangarPhase(elapsed),waypoints=state.asset.contract.waypoints,wide=interiorFov(w,h,waypoints[0].horizontalFov),roomPose=frame.phase==='approach'?null:interiorPose(waypoints,frame.progress);
 // Cross at the actual gate, where it fills the view. Since both cameras use
 // the identical coordinate transform, eye position/direction/FOV never jump.
 let inside=!!roomPose&&roomPose.position[2]>=GATE_Z-.18;
 let pose=roomPose?(inside?roomPose:{position:worldFromRoom(roomPose.position,state.home,state.height),target:worldFromRoom(roomPose.target,state.home,state.height),fov:interiorFov(w,h,roomPose.horizontalFov),door:1}):exteriorEntryPose(state.startPose,state.home,state.height,frame.progress,wide,waypoints);
 let viewport=inside?settledViewport(w,h,frame.progress):{x:0,y:0,width:w,height:h};
 if(inside){let c=state.asset.camera;c.aspect=viewport.width/viewport.height;c.fov=interiorFov(viewport.width,viewport.height,pose.horizontalFov??98.9);c.position.set(...pose.position);c.lookAt(...pose.target);c.updateProjectionMatrix();c.updateMatrixWorld(true)}
 if(state.asset.portal)state.asset.portal.plane.visible=!inside&&elapsed>200;
 state.phase=frame.phase;let entered=inside&&!state.switched;if(inside)state.switched=true;return {...frame,inside,entered,pose,viewport,door:inside?1:pose.door};
}
