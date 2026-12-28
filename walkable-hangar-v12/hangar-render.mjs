import {applySatinHull} from './satin-hull-finish.mjs?rev=realism-v1';
import {loadNativeHull} from './native-hull-runtime.mjs?satin-codex-v2&fleet-realism-v1';
import {retrofit,activity,ballast,apronMaterials} from "./activity.mjs?v=23";
import {stableWalkaroundDetail,recessMonitorBacks} from './walkaround-detail.mjs?v=23';
import {matchContinuousFloor} from './continuous-floor.mjs?v=23';
import {Renderer,Color,GLTFLoader,MeshoptDecoder,Camera,Vector,Mixer,Hemisphere,Point,Sun,Tone,SoftShadow} from './approved-hq-render-library.mjs?rev=portal-1';
import {removeFixedStand} from './remove-fixed-stand.mjs?rev=1';
import {openOriginalConnection} from './original-portal.mjs?rev=1';
import {serviceDeck,suit} from './passage-art.mjs?rev=pilot-body-2';
import {stair,poseFrame,BAY_OFFSET,HQ_THRESHOLD} from './passage.mjs?rev=continuous-2';
const pos=([x,y,z])=>new Vector(x,z,-y);
export async function openHangar(canvas,{shipId="redwing-script",motionEnabled=()=>!matchMedia("(prefers-reduced-motion: reduce)").matches}={}){
 const context=canvas.getContext('webgl2',{antialias:true,alpha:false});
 if(!context)throw Error('WebGL2 not available');
 const three=new Renderer({canvas,context,antialias:true,alpha:false});
 three.setPixelRatio(1);three.toneMapping=Tone;
 const file=new URL('../hq-hangar/hq.glb?rev=codex-v16',import.meta.url);
 const loader=new GLTFLoader();loader.setMeshoptDecoder(MeshoptDecoder);
 const [asset,bayAsset,hqKit,bayKit,flight,workshopUpgrade,apronUpgrade,plant,service,]=await Promise.all([
  loader.loadAsync(file.href),loader.loadAsync(new URL('./bay-shell.glb',import.meta.url).href),

  loader.loadAsync(new URL("./HQ-mobile.glb?rev=codex-v16",import.meta.url).href),loader.loadAsync(new URL("./Bay-mobile.glb",import.meta.url).href),
  fetch(new URL('./ship-flight.json',import.meta.url)).then(r=>{if(!r.ok)throw Error('Ship Hangar arrival poses unavailable');return r.json()}),
  loader.loadAsync(new URL('../hq-hangar/HQ-service.glb?rev=codex-v16',import.meta.url).href),loader.loadAsync(new URL('./Bay-service-v13.glb',import.meta.url).href),loader.loadAsync(new URL("./HQ-near.glb?rev=codex-v16&desk=curved-v1",import.meta.url).href),loader.loadAsync(new URL("./Bay-near.glb?rev=codex-v16",import.meta.url).href)
 ]);
 const scene=asset.scene,mixer=new Mixer(scene),bay=bayAsset.scene;
 recessMonitorBacks(plant.scene);
 const stableDetail=stableWalkaroundDetail(plant.scene,service.scene);
 const leaves=openOriginalConnection(scene);
 if(!leaves.every(Boolean))throw Error('Original HQ portal door leaves unavailable');
 const restX=leaves.map(o=>o.position.x);
 const keys=Object.entries(flight.motion).map(([n,a])=>[bay.getObjectByName(n),a]);
 if(!keys.every(([o,a])=>o&&a.length>=557))throw Error('Bay native motion groups missing');
 // Same Y-up/+Z pivot, texture/material tables, and exterior dimensions as
 // Codex's inspected ship. The lighter geometry attaches to the authored route.
 const flightRoot=bay.getObjectByName('RW_Flight'),oldHull=flightRoot?.getObjectByName('Redwing_Closeup');
 oldHull?.removeFromParent();
 let currentShip=null,currentShipId=null,selection=0;
 async function setShip(id){
  if(!/^(redwing-script|fleet-(aster|atlas|bison|caldera|cicada|glacier|mako|narwhal|orchid|scorpion|seraph|sundial|tern|vesper|wraith)|kestrel|ashglass-sablewing)$/.test(id))throw Error('Unknown hull');
  if(id===currentShipId)return true;
  const epoch=++selection;
  const {scene:hull}=id==='redwing-script'?await loader.loadAsync(new URL('./redwing-walk-v1.glb?rev=realism-v1',import.meta.url).href):await loadNativeHull(loader,id);
  if(id==='redwing-script')applySatinHull(hull);
  if(epoch!==selection){hull.traverse(o=>{if(o.isMesh){o.geometry?.dispose();for(const m of [o.material].flat())m?.dispose()}});return false;}
  if(id==='redwing-script'&&!hull.getObjectByName('Redwing_Closeup'))throw Error('Missing approved craft');
  if(currentShip){currentShip.removeFromParent();currentShip.traverse(o=>{if(o.isMesh){o.geometry?.dispose();for(const m of [o.material].flat())m?.dispose()}});}
  currentShip=hull;currentShipId=id;hull.position.y=-.1519;
  hull.traverse(o=>{
   if(!o.isMesh)return;
   o.castShadow=false;o.receiveShadow=true;
   for(const m of [o.material].flat()){
    m.clippingPlanes=[edge];m.clipShadows=true;
    for(const t of Object.values(m))if(t?.isTexture)three.initTexture(t);
   }
  });
  flightRoot.add(hull);return true;
 }
 removeFixedStand(bay);
 retrofit(bay,bayKit.scene,apronUpgrade.scene);apronMaterials(bay,service.scene);const flicker=ballast(plant.scene,{motionEnabled});const animate=activity(plant.scene,service.scene,{continuous:true,motionEnabled});
 scene.traverse(o=>{if(/^Keybed.*fittings/.test(o.name))o.visible=false});
 const seal=hqKit.scene.children.find(o=>o.name.startsWith('Pressure'));
 if(seal)leaves[0].add(seal);
 for(const [i,name] of ["LeftLiner","RightLiner"].entries()){
  const liner=hqKit.scene.children.find(o=>o.name.startsWith(name));
  if(!liner)throw Error("Missing pocket liner");
  leaves[i].add(liner);
 }
 for(const o of [...scene.children])if(o.name.startsWith("station_"))o.removeFromParent();
 for(const kit of [hqKit,workshopUpgrade])for(const o of [...kit.scene.children])if(/^(Power|Station|Near|Service|Input|Field|Command)/.test(o.name))o.removeFromParent();
 hqKit.scene.add(plant.scene);bayKit.scene.add(service.scene);
 hqKit.scene.add(workshopUpgrade.scene);bayKit.scene.add(apronUpgrade.scene);scene.add(hqKit.scene);

 matchContinuousFloor(scene,bay,plant.scene);
 const race=bayKit.scene.children.find(o=>o.name.startsWith("Carousel"));
 race.position.z=-.2;
 bay.getObjectByName("Deck_Rotation").add(race);
 bay.add(bayKit.scene);
 const motes=pressureDust(scene);
 bay.position.z=-BAY_OFFSET;scene.add(bay);serviceDeck(bay,stair);
 // The pre-existing bay apron extends into the HQ volume when the two source
 // sets are aligned. Clip this overlap at the shared physical threshold.
 three.localClippingEnabled=true;
 const edge={normal:new Vector(0,0,-1),constant:-HQ_THRESHOLD};
 const clipped=new Set();
 bay.traverse(o=>{
  if(o.isMesh)for(const m of Array.isArray(o.material)?o.material:[o.material]){
   if(m&&!clipped.has(m)){m.clippingPlanes=[edge];m.clipShadows=true;clipped.add(m);}
  }
 });
 scene.background=new Color(0x26303b);
 scene.environment=workshopLight();scene.environmentIntensity=.82;
 for(const clip of asset.animations)mixer.clipAction(clip).play();
 // This is exactly the active production review-view light rig, adapted only to the player's camera.
 scene.add(new Hemisphere(14742015,9732725,.62));
 for(const [x,y,z,power,col] of [[0,-13,6.7,23,10734335],[0,-7,7,72,16769999],[0,1,7,50,13100799],[0,6,7,70,14872319],[-3,2,4,18,9953279],[3,2,4,16,16763801]]){
  const o=new Point(col,power,16);o.position.copy(pos([x,y,z]));scene.add(o);
 }
 scene.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
 const sun=new Sun(14544639,1.18);sun.position.set(-1.9,7.43,2.3);sun.castShadow=true;
 // Shared authored room geometry stays lit before and after crossing.
 Object.assign(sun.shadow.camera,{left:-14,right:14,top:18,bottom:-23,near:.1,far:45});
 sun.shadow.camera.updateProjectionMatrix();const res=innerWidth<600?1024:2048;sun.shadow.mapSize.set(res,res);
 sun.shadow.normalBias=.014;sun.shadow.bias=-.0003;scene.add(sun);
 three.shadowMap.enabled=true;three.shadowMap.type=SoftShadow;three.shadowMap.autoUpdate=false;three.shadowMap.needsUpdate=true;
 const camera=new Camera(74,1,.055,57);
 const body=suit();scene.add(body.mesh);localLights(bay);
 // Do not invalidate the static architectural shadow atlas as moving machinery or the player pass through.
 for(const root of [flightRoot,body.mesh,...leaves,...stableDetail.moving,scene.getObjectByName("Extractor_•_impeller")])root?.traverse(o=>{if(o.isMesh)o.castShadow=false;});
 function localLights(s){
  for(const [x,y,z,c,l] of [[0,7,6,0xffdbab,90],[-3,6,2,0xf5b789,41],
   [4,6,-6,0xa3bdcf,68],[0,7,-18,0xa8c0cf,100],[-5,4,-1,0xa7c9ca,26]]){
   const a=new Point(c,l,18);a.position.set(x,y,z-BAY_OFFSET);scene.add(a);
  }
 }
 function drawFlight(seconds){
  const f=poseFrame(seconds),i=Math.floor(f),w=f-i,j=i===556?257:i+1;
  for(const [o,a] of keys){
   const v=a[i],b=a[j];o.position.set(...v.slice(0,3)).lerp(pos([b[0],-b[2],b[1]]),w);
   const q=o.quaternion.clone().set(...b.slice(3,7));o.quaternion.set(...v.slice(3,7)).slerp(q,w);
   o.scale.set(...v.slice(7,10));o.updateMatrix();
  }
 }

 // Load the selected hull before opening the first doorway, not during the visit.
 await setShip(shipId);
 stableDetail(0);
 // Upload maps for both spaces and compile the shared sightline before
 // enabling movement. Do not advance the ship clock or render into the canvas.
 const textures=new Set();
 scene.traverse(o=>{
  if(!o.isMesh)return;
  for(const m of [o.material].flat())for(const t of Object.values(m))
   if(t?.isTexture)textures.add(t);
 });
 for(const texture of textures)three.initTexture(texture);
 if(three.compileAsync)await three.compileAsync(scene,camera);
 else three.compile(scene,camera);
 // Hidden canvas warm-up uploads vertex buffers, both sets of textures and
 // the shared static shadow atlas (a shader compile alone does not upload them).
 three.setSize(320,320,false);
 for(const [eye,aim] of [[[0,1.65,7.04],[0,1.65,-5]],[[0,1.65,-BAY_OFFSET+8.9],[0,1.65,-BAY_OFFSET-6]]]){
  camera.position.set(...eye);camera.lookAt(...aim);camera.updateMatrixWorld();three.render(scene,camera);
 }
 let width=0,height=0,pr=1;
 return {
  setShip,loadShip:()=>setShip(shipId),stats:()=>({...three.info.render,...three.info.memory}),scene,animations:asset.animations.length,triangles:0,
  size(w,h,p){
   if(w===width&&h===height&&p===pr)return;
   width=w;height=h;pr=p;
   camera.aspect=w/h;camera.updateProjectionMatrix();three.setPixelRatio(pr);three.setSize(w,h,false);
  },
  screenPoint(at,inBay=false){
   const o=pos(at);if(inBay)o.z-=BAY_OFFSET;o.project(camera);
   return o.z<1&&o.z>-1?[(o.x+1)*width*.5,(1-o.y)*height*.5]:null;
  },
  paint(view,t,p,feet,activity){
   if(context.isContextLost())return;
   const inBay=p?.room==='bay',offset=inBay?-BAY_OFFSET:0;
   camera.position.set(view.eye[0],view.eye[1],view.eye[2]+offset);
   camera.lookAt(view.aim[0],view.aim[1],view.aim[2]+offset);
   if(view.roll)camera.rotateZ(view.roll);camera.updateMatrixWorld();
   if(feet){body.update(feet,activity||0);body.mesh.position.z+=offset;}
   const d=inBay?p.bayDoor:p?.door??0;
   leaves[0].position.x=restX[0]-2.55*d;leaves[1].position.x=restX[1]+2.55*d;
   const worldY=-camera.position.z;
   animate(t,camera.position.x,worldY,inBay);flicker(t,inBay);
   stableDetail(t);
   // The single scene stays loaded; cull the unused bay only behind the
   // closed airlock, open well before the first sightline. No station swaps
   // geometry or enters the shadow atlas on approach.
   bay.visible=inBay||d>0||worldY>3;
   hqKit.scene.visible=!inBay||d>0||worldY<BAY_OFFSET-5.5;

   flightRoot.visible=(p?.clock??0)>0; // parked beyond closed outer shutters until arrival starts
   if(flightRoot.visible)drawFlight(p?.clock??0);
   mixer.setTime((t%8)+1/30);
   motes(t,d);three.render(scene,camera);
  }
 };
}

import {Mesh,Steel,DoorGeometry,DoorAttribute} from './approved-hq-render-library.mjs?rev=portal-1';
function pressureDust(scene){
 const g=new DoorGeometry(),a=new DoorAttribute(new Float32Array(120*9),3);
 g.setAttribute('position',a);
 const cloud=new Mesh(g,new Steel({color:0xb9a384,transparent:true,depthWrite:false,side:2}));
 cloud.frustumCulled=false;scene.add(cloud);
 let prev=0,pulse=0;
 return (t,d)=>{
  pulse=Math.min(1,pulse*.94+Math.max(0,d-prev)*3);prev=d;
  cloud.visible=pulse>.015;if(!cloud.visible)return;
  cloud.material.opacity=pulse*.22;
  for(let i=0;i<120;i++){
   const k=(i*.618+t*.55)%1,x=(i%2?1:-1)*(.12+d*2.35-k*.37),
    y=.03+k*k*(.28+.21*Math.sin(i)),z=-8.44+Math.sin(i*37)*(k+.32),r=.013+.028*k;
   a.setXYZ(3*i,x-r,y,z);a.setXYZ(3*i+1,x+r,y,z);a.setXYZ(3*i+2,x,y+r,z+.015);
  }
  a.needsUpdate=true;
 };
}

import {DataTexture} from './approved-hq-render-library.mjs?rev=portal-1';
// Long overhead fixtures, cool clerestory and warm floor bounce in linear space.
function workshopLight(){
 const data=new Float32Array(256*128*4);
 for(let y=0;y<128;y++)for(let x=0;x<256;x++){
  const h=y/127,a=x/256*Math.PI*2;
  const slot=(h>.65&&h<.86&&Math.abs(Math.sin(a*3))<.25)?3.3:0;
  const strip=h>.42&&h<.55&&Math.cos(a*4)>.73?.64:0;
  const l=.075+h*.22+slot+strip;
  data.set([l*(1.1-h*.19),l,l*(.79+h*.45),1],(y*256+x)*4);
 }
 const map=new DataTexture(data,256,128,1023,1015);
 map.mapping=303;map.needsUpdate=true;return map;
}
