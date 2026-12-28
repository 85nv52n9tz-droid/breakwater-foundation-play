import {applySatinHull} from './satin-hull-finish.mjs?rev=realism-v1';
import {retrofit,activity,apronMaterials} from './activity.mjs';
import {levels} from './lod.mjs';
import {loadNativeHull} from './native-hull-runtime.mjs?satin-codex-v2&fleet-realism-v1';
// The fixed-camera Ship Hangar route only needs the original ship bay and its
// authored motion. The immersive HQ/portal/suit remain in hangar-render.mjs.
import {Renderer,Color,GLTFLoader,MeshoptDecoder,Camera,Vector,Hemisphere,Point,Sun,Tone,SoftShadow,Group,Mesh,Box,Steel} from './approved-hq-render-library.mjs?rev=portal-1';
import {removeFixedStand} from './remove-fixed-stand.mjs?rev=1';
import {poseFrame,stair} from './passage.mjs?rev=continuous-2';
import {serviceDeck} from './passage-art.mjs?rev=pilot-body-2';
const valid=id=>/^(redwing-script|fleet-(aster|atlas|bison|caldera|cicada|glacier|mako|narwhal|orchid|scorpion|seraph|sundial|tern|vesper|wraith)|kestrel|ashglass-sablewing)$/.test(id);
// Pure actual-hull anchor extraction is also used by offline geometry QA.
export function nativeModuleAnchors(model){
  model.updateWorldMatrix(true,true);const vertices=[],low=[Infinity,Infinity,Infinity],high=[-Infinity,-Infinity,-Infinity];
  model.traverse(o=>{const p=o.geometry?.attributes?.position;if(!o.isMesh||!p)return;
   const step=Math.max(1,Math.floor(p.count/1500));for(let i=0;i<p.count;i+=step){const v=model.worldToLocal(new Vector(p.getX(i),p.getY(i),p.getZ(i)).applyMatrix4(o.matrixWorld));vertices.push(v);for(const [k,key] of ['x','y','z'].entries()){low[k]=Math.min(low[k],v[key]);high[k]=Math.max(high[k],v[key]);}}
  });
  if(!vertices.length)return {};
  // Each location is chosen on the actual native hull surface, not static screen coordinates.
  const target={hull:[.78,.75,.63],shield:[.19,.66,.50],drive:[.70,.60,.13],systems:[.45,.88,.86]};
  const anchors={};for(const [key,t] of Object.entries(target)){
   const q=new Vector(...t.map((x,i)=>low[i]+x*(high[i]-low[i])));
   let min=Infinity,best=null;for(const v of vertices){const d=v.distanceToSquared(q);if(d<min){min=d;best=v;}}
   anchors[key]=best.clone();
  }
  return anchors;
}
export function projectNativeModuleAnchors(model,anchors,camera){
 const points={};model.updateWorldMatrix(true,true);
 for(const [key,v] of Object.entries(anchors)){const q=model.localToWorld(v.clone()).project(camera);if(q.z>-1&&q.z<1&&Math.abs(q.x)<=1&&Math.abs(q.y)<=1)points[key]={x:(q.x+1)/2,y:(1-q.y)/2};}
 return points;
}
export async function openShipBay(canvas,{shipId='redwing-script'}={}){
 const context=canvas.getContext('webgl2',{antialias:true,alpha:false});
 if(!context)throw Error('WebGL2 not available');
 const three=new Renderer({canvas,context,antialias:true,alpha:false});three.toneMapping=Tone;three.shadowMap.enabled=true;three.shadowMap.type=SoftShadow;
 try{
 const loader=new GLTFLoader();loader.setMeshoptDecoder(MeshoptDecoder);
 const load=async path=>{try{return await loader.loadAsync(new URL(path,import.meta.url).href)}catch(e){throw Error('Failed to load '+path+': '+(e?.message??String(e)))}};
 const getHull=next=>next==='redwing-script'?load('./redwing-walk-v1.glb?rev=realism-v1'):loadNativeHull(loader,next);
 const [asset,kit,apronUpgrade,service,far,flight,firstHull]=await Promise.all([load('./bay-shell.glb'),load('./Bay-mobile.glb'),load('./Bay-service-v13.glb'),load('./Bay-near.glb?rev=codex-v16'),load('./Bay-far.glb?rev=codex-v16'),fetch(new URL('./ship-flight.json',import.meta.url)).then(r=>{if(!r.ok)throw Error('Arrival poses unavailable');return r.json()}),getHull(shipId)]);
 const bay=asset.scene,flightRoot=bay.getObjectByName('RW_Flight'),oldHull=flightRoot?.getObjectByName('Redwing_Closeup');
 if(!flightRoot)throw Error('Original bay flight attachment unavailable');
 removeFixedStand(bay);oldHull?.removeFromParent();retrofit(bay,kit.scene,apronUpgrade.scene);apronMaterials(bay,service.scene);const animate=activity(kit.scene,service.scene),detail=levels(service.scene,far.scene,false);kit.scene.add(service.scene);kit.scene.add(apronUpgrade.scene);bay.add(kit.scene);
 const race=kit.scene.children.find(o=>o.name.startsWith('Carousel')),deck=bay.getObjectByName('Deck_Rotation');
 if(race&&deck){race.position.z=-.2;deck.add(race);}
 serviceDeck(bay,stair);
 bay.background=new Color(0x26303b);bay.add(new Hemisphere(14742015,9732725,.9));
 for(const [x,y,z,c,l] of [[0,7,6,0xffdbab,90],[-3,6,2,0xf5b789,41],[4,6,-6,0xa3bdcf,68],[0,7,-18,0xa8c0cf,100],[-5,4,-1,0xa7c9ca,26]]){const a=new Point(c,l,18);a.position.set(x,y,z);bay.add(a);}
 const sun=new Sun(14544639,1.65);sun.position.set(-1.9,7.43,2.3);sun.castShadow=true;Object.assign(sun.shadow.camera,{left:-9,right:9,top:11,bottom:-11,near:.1,far:32});sun.shadow.camera.updateProjectionMatrix();sun.shadow.mapSize.set(1024,1024);sun.shadow.normalBias=.014;sun.shadow.bias=-.0003;bay.add(sun);
 bay.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
 const motion=Object.entries(flight.motion).map(([name,a])=>[bay.getObjectByName(name),a]);if(!motion.every(([o,a])=>o&&a.length>=557))throw Error('Bay native motion groups unavailable');
 let active=null,id=null,epoch=0,closed=false, anchors={},installed={},markers={},fitting={},lastPoints=null;
 function bindAnchors(model){
  anchors=nativeModuleAnchors(model);
  // Keep the native hull geometry a small gap above its original deck contact.
  model.position.y=-.1519+.145;markers={};fitting={};
  for(const [key,v] of Object.entries(anchors)){
   const g=new Group();g.position.copy(v);g.position.y+=.045;const material=new Steel({color:0x9aa6a3,metalness:.74,roughness:.42});const m=new Mesh(new Box(.15,.085,.21),material);g.add(m);
   const led=new Mesh(new Box(.11,.021,.05),new Steel({color:0x75e3ad,emissive:0x287851}));led.position.y=.055;g.add(led);
   const lid=new Mesh(new Box(.16,.021,.22),new Steel({color:0x697a7d,metalness:.78,roughness:.52}));lid.position.set(0,.064,0);g.add(lid);g.userData.serviceLid=lid;g.userData.serviceGrade=0;
   model.add(g);markers[key]=g;g.visible=false;
  }
 }
 function setInstalled(value={},initial=false){installed={...value};for(const [key,m] of Object.entries(markers)){const mark=Math.min(3,Math.max(0,installed[key]??0)),prev=m.userData.serviceGrade;
  m.visible=mark>0;m.scale.setScalar(1+(mark-1)*.15);if(!initial&&mark>prev&&!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches)fitting[key]=performance.now();m.userData.serviceGrade=mark;
 }}
 function animateFit(){for(const [key,start] of Object.entries(fitting)){const m=markers[key],lid=m?.userData.serviceLid;if(!lid)continue;const t=Math.min(1,(performance.now()-start)/850),phase=Math.sin(t*Math.PI);lid.position.y=.064+phase*.22;lid.rotation.x=-phase*.65;if(t>=1)delete fitting[key];}}

 function projected(){return lastPoints;}

 function disposeHull(h){if(!h)return;h.removeFromParent();h.traverse(o=>{if(o.isMesh){o.geometry?.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material])m?.dispose();}});}
 async function setShip(next,prepared=null){
  if(!valid(next))throw Error('Unknown hull');const stamp=++epoch;if(id===next)return true;
  const data=prepared??await getHull(next),model=data.scene;if(next==='redwing-script')applySatinHull(model);
  if(closed||epoch!==stamp){disposeHull(model);return false;}
  disposeHull(active);active=model;id=next;flightRoot.add(model);model.position.y=-.1519;bindAnchors(model);setInstalled(installed,true);
  model.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});return true;
 }
 await setShip(shipId,firstHull);
 const camera=new Camera(64,1,.055,60);let width=0,height=0,ratio=0;
 return {setShip,setInstalled,projected,isUsable(){return !closed&&!context.isContextLost()},size(w,h,p){
  if(w===width&&h===height&&p===ratio)return;width=w;height=h;ratio=p;
  camera.aspect=w/Math.max(1,h);camera.updateProjectionMatrix();three.setPixelRatio(p);three.setSize(w,h,false);
 },paint(view,t,p){if(context.isContextLost()||closed)return;
  const f=(p?.clock??0)>=556/30?556:poseFrame(p?.clock??0),i=Math.floor(f),w=f-i,j=i===556?257:i+1;
  for(const [o,a] of motion){const v=a[i],z=a[j];o.position.set(...v.slice(0,3)).lerp(new Vector(...z.slice(0,3)),w);o.quaternion.set(...v.slice(3,7)).slerp(o.quaternion.clone().set(...z.slice(3,7)),w);o.scale.set(...v.slice(7,10));o.updateMatrix();}
  detail(view.eye[0],-view.eye[2],t);animate(t,view.eye[0],-view.eye[2],true);camera.position.set(...view.eye);camera.lookAt(...view.aim);camera.updateMatrixWorld();animateFit();three.render(bay,camera);
  lastPoints=active&&(p?.clock??0)>=556/30?projectNativeModuleAnchors(active,anchors,camera):{};

 },dispose(){
  if(closed)return;closed=true;++epoch;disposeHull(active);active=null;
  const geometries=new Set(),materials=new Set(),textures=new Set();
  for(const scene of [bay,far.scene])scene.traverse(o=>{if(o.geometry)geometries.add(o.geometry);if(o.material)for(const m of Array.isArray(o.material)?o.material:[o.material])materials.add(m);});
  for(const m of materials)for(const v of Object.values(m))if(v?.isTexture)textures.add(v);
  for(const a of geometries)a.dispose();for(const a of materials)a.dispose();for(const a of textures)a.dispose();three.dispose();three.forceContextLoss?.();
 }};
 }catch(err){three.dispose();three.forceContextLoss?.();throw err;}
}
