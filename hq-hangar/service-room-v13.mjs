import {activity,ballast} from '../walkable-hangar-v12/activity.mjs';
import {levels} from '../walkable-hangar-v12/lod.mjs';
// Fixed native HQ camera. This is artwork only; existing five hotspot buttons
// and economy panel remain the authoritative gameplay controls.
import {Renderer,Color,GLTFLoader,MeshoptDecoder,Camera,Vector,Mixer,Hemisphere,Point,Sun,Tone,SoftShadow} from '../walkable-hangar-v12/approved-hq-render-library.mjs?rev=portal-1';
import {openOriginalConnection} from '../walkable-hangar-v12/original-portal.mjs?rev=1';
const pos=([x,y,z])=>new Vector(x,z,-y);
const loadPath=p=>new URL(p,import.meta.url).href;
const disposeScene=scene=>{const g=new Set(),m=new Set(),textures=new Set();scene?.traverse?.(o=>{if(o.isMesh){if(o.geometry)g.add(o.geometry);for(const mat of Array.isArray(o.material)?o.material:[o.material])if(mat){m.add(mat);for(const val of Object.values(mat))if(val?.isTexture)textures.add(val)}}});for(const t of textures)t.dispose();for(const mat of m)mat.dispose();for(const geometry of g)geometry.dispose();};
export async function createNativeHQRoom(canvas,{win=window,signal,onUnavailable=()=>{}}={}){
 const ctx=canvas.getContext('webgl2',{antialias:true,alpha:false});
 if(!ctx)throw Error('WebGL2 unavailable');
 const three=new Renderer({canvas,context:ctx,antialias:true,alpha:false});let scene,mixer,raf=0,last=-Infinity,disposed=false;
 const destroy=()=>{if(disposed)return;disposed=true;win.cancelAnimationFrame?.(raf);disposeScene(scene);three.dispose();three.forceContextLoss?.();canvas.removeEventListener?.('webglcontextlost',lost);};
 const lost=e=>{e?.preventDefault?.();if(!disposed){onUnavailable();destroy();}};
 canvas.addEventListener('webglcontextlost',lost);signal?.addEventListener('abort',destroy,{once:true});
 try{
  three.setPixelRatio(1);three.toneMapping=Tone;
  const loader=new GLTFLoader();loader.setMeshoptDecoder(MeshoptDecoder);
  const [asset,kit,upgrade,plant,far]=await Promise.all([loader.loadAsync(loadPath('./hq.glb?rev=codex-v16')),loader.loadAsync(loadPath('../walkable-hangar-v12/HQ-mobile.glb?rev=codex-v16')),loader.loadAsync(loadPath('./HQ-service.glb?rev=codex-v16')),loader.loadAsync(loadPath('../walkable-hangar-v12/HQ-near.glb?rev=codex-v16&desk=curved-v1')),loader.loadAsync(loadPath('../walkable-hangar-v12/HQ-far.glb?rev=codex-v16&desk=curved-v1'))]);
  scene=asset.scene;
  if(disposed||signal?.aborted){disposeScene(asset.scene);disposeScene(kit.scene);disposeScene(upgrade.scene);disposeScene(plant.scene);disposeScene(far.scene);throw Error('Room closed');}
  const leaves=openOriginalConnection(scene);
  if(!leaves.every(Boolean))throw Error('HQ original doorway unavailable');
  scene.traverse(o=>{if(/^Keybed.*fittings/.test(o.name))o.visible=false});
  const seal=kit.scene.children.find(o=>o.name.startsWith('Pressure'));if(seal)leaves[0].add(seal);
  for(const [i,name] of ['LeftLiner','RightLiner'].entries()){const liner=kit.scene.children.find(o=>o.name.startsWith(name));if(!liner)throw Error('HQ doorway liner unavailable');leaves[i].add(liner);}
  for(const o of [...scene.children])if(o.name.startsWith('station_'))o.removeFromParent();
  for(const part of [kit,upgrade])for(const o of [...part.scene.children])if(/^(Power|Station|Near|Service|Input|Field|Command)/.test(o.name))o.removeFromParent();
  const detail=levels(plant.scene,far.scene,false),animate=activity(plant.scene,kit.scene),flicker=ballast(plant.scene);
  kit.scene.add(plant.scene);kit.scene.add(upgrade.scene);scene.add(kit.scene);
  scene.background=new Color(0x101a1e);
  mixer=new Mixer(scene);for(const clip of asset.animations)mixer.clipAction(clip).play();
  scene.add(new Hemisphere(14742015,9732725,.9));
  for(const [x,y,z,power,col] of [[0,-13,6.7,23,10734335],[0,-7,7,72,16769999],[0,1,7,50,13100799],[0,6,7,70,14872319],[-3,2,4,18,9953279],[3,2,4,16,16763801]]){
   const o=new Point(col,power,16);o.position.copy(pos([x,y,z]));scene.add(o);
  }
  scene.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
  const sun=new Sun(14544639,1.65);sun.position.set(-1.9,7.43,2.3);sun.castShadow=true;Object.assign(sun.shadow.camera,{left:-9,right:9,top:11,bottom:-11,near:.1,far:15});sun.shadow.camera.updateProjectionMatrix();sun.shadow.mapSize.set(1024,1024);sun.shadow.normalBias=.014;sun.shadow.bias=-.0003;scene.add(sun);
  three.shadowMap.enabled=true;three.shadowMap.type=SoftShadow;three.shadowMap.autoUpdate=false;three.shadowMap.needsUpdate=true;
  // Original hero camera and exact 800:1740 hotspot artwork aspect ratio.
  const camera=new Camera(85,800/1740,.055,55);camera.position.copy(pos([0,-16.7,8.04]));camera.lookAt(pos([0,1,1.36]));
  // Limit pixel cost and keep original aspect; CSS contain/cover matches hotspots.
  const w=560,h=1218;three.setSize(w,h,false);
  mixer.setTime(1/30);three.render(scene,camera);
  const frame=t=>{if(disposed)return;if(!win.document?.hidden&&t-last>=31){last=t;try{detail(0,0,t*.001);animate(t*.001,0,0,false);flicker(t*.001,false);mixer.setTime((t*.001%8)+1/30);three.render(scene,camera)}catch{onUnavailable();destroy();return;}}raf=win.requestAnimationFrame(frame)};
  raf=win.requestAnimationFrame(frame);
  const stationBoxes=Object.fromEntries([['signal',[-5.58,4.15,1.68]],['salvage',[5.58,4.15,1.69]],['cells',[-5.58,-3.85,1.3]],['payload',[5.58,-3.85,1.38]],['hq',[0,1.16,1.921]]].map(([id,point])=>{const v=pos(point).project(camera);return [id,[Math.max(1,Math.min(76,(v.x+1)*50-11)),Math.max(3,Math.min(80,(1-v.y)*50-6)),22,12]]}));
  return {stationBoxes,dispose:destroy,stats:()=>({...three.info.render,...three.info.memory})};
 }catch(e){destroy();throw e}
}
