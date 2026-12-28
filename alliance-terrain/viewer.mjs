import {sites,reveal,labelVisible,focusSpan,canonicalMode,updateCanonicalState,showBuilding} from './sites.mjs';
import {MapCamera,TileCamera} from './camera.mjs';
import {terrainField} from './terrain-detail.mjs';
import {createNativeRenderer} from './native.mjs';
import {createTileRenderer} from './tiles.mjs';
const $=id=>document.getElementById(id),map=$('map'),mode=$('mode'),loading=$('loading'),angle=$('pitch'),scale=$('scale');
let flight=0;
const params=new URLSearchParams(location.search);
let parentOrigin=null;
try{const ref=new URL(document.referrer);if(canonicalMode&&window.parent!==window&&params.get('parentOrigin')===ref.origin)parentOrigin=ref.origin}catch{}
let currentHQ=sites[0],lastPointer=null;
window.addEventListener('message',e=>{
 if(!canonicalMode||!parentOrigin||e.origin!==parentOrigin||e.source!==window.parent)return;
 if(e.data?.type==='breakwater-alliance-state-v1'&&updateCanonicalState(e.data.sites)){
  currentHQ=sites.find(s=>s.id===e.data.hqId)||sites[0];$('bridgeState').textContent='Canonical locations · live read-only ownership';invalidate();
 }
});
if(canonicalMode){document.querySelector('h1').textContent='Coastal Alliance · Territory';$('focus').textContent='Alliance region';$('inspect').textContent='Focus alliance HQ';$('bridgeState').hidden=false;
 $('bridgeState').textContent=parentOrigin?'Waiting for Alliance Command…':'Canonical locations · no live ownership';
 if(parentOrigin)window.parent.postMessage({type:'breakwater-alliance-ready-v1'},parentOrigin)
}
let canvas=$('terrain'),renderer,camera,meta,buffer,spec,field,localTiles,frame=0,dirty=false,fallback=false,touch=new Map(),movingUntil=0,settle=0;
const tier=['Overview','Regional detail','Sector detail','District detail','Placement-scale terrain','Ground detail'];
function movement(){movingUntil=performance.now()+130;clearTimeout(settle);settle=setTimeout(()=>invalidate(),150);invalidate()}
function invalidate(){
 dirty=true;if(!frame)frame=requestAnimationFrame(()=>{
  frame=0;if(!dirty||!renderer)return;dirty=false;
  const r=renderer.render({moving:performance.now()<movingUntil}),z=camera.zoom,span=camera.w/camera.scale;
  scale.textContent=span>1000?(span/1000).toFixed(1)+'k units across':Math.round(span)+' units across';
  $('region').textContent=tier[Math.min(5,Math.floor(Math.log2(z)))];
  if(!fallback){mode.textContent='Native 3D · '+(camera.top?'overhead angle':camera.pitch.toFixed(0)+'° camera')+(r.refining?' · refining':'');drawLabels(span)}
  $('zoomOut').disabled=z<=1.0001;$('zoomIn').disabled=z>=camera.max-.001;loading.hidden=true
 })
}
function drawLabels(span){let el=$('siteLabels');el.replaceChildren();if(!labelVisible(span)&&!canonicalMode)return;for(const s of sites){if(!reveal(s,span))continue;let p=camera.project(s.x,s.z,field.height(s.x,s.z));if(p[2]<=0||p[0]<20||p[0]>camera.w-20||p[1]<100||p[1]>camera.h-45)continue;
 if(canonicalMode&&!showBuilding(s)){const marker=document.createElement('i');marker.className='vacant-marker';marker.style.left=p[0]+'px';marker.style.top=p[1]+'px';el.append(marker)}if(!labelVisible(span))continue;
 const d=document.createElement('span');d.textContent=s.label;d.style.left=p[0]+'px';d.style.top=(p[1]+s.w*camera.scale*.46+7)+'px';d.className=s.kind;el.append(d)}}
function flyTo(site,span){if(!camera)return;const id=++flight,from={x:camera.x,z:camera.z,y:camera.y??0,zoom:camera.zoom},to={x:site.x,z:site.z,y:field.height(site.x,site.z),zoom:focusSpan(camera,span)},start=performance.now();
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;function tick(now){if(id!==flight)return;let t=reduce?1:Math.min(1,(now-start)/650),a=t*t*(3-2*t);
 camera.x=from.x+(to.x-from.x)*a;camera.z=from.z+(to.z-from.z)*a;camera.zoom=Math.exp(Math.log(from.zoom)+(Math.log(to.zoom)-Math.log(from.zoom))*a);if(!fallback){camera.yTarget=from.y+(to.y-from.y)*a;camera.pitchOffset=0}
 movement();if(t<1)requestAnimationFrame(tick)}requestAnimationFrame(tick)}
function resize(){if(!camera)return;const rect=map.getBoundingClientRect(),dpr=Math.min(window.devicePixelRatio||1,fallback?1.35:1.65);camera.resize(rect.width,rect.height);canvas.width=Math.max(1,Math.round(rect.width*dpr));canvas.height=Math.max(1,Math.round(rect.height*dpr));camera.bound();invalidate()}
function point(e){const r=canvas.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top}}
function pair(){const a=[...touch.values()];return a.length>=2?{x:(a[0].x+a[1].x)/2,y:(a[0].y+a[1].y)/2,d:Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y)}:null}
function bind(){
 touch.clear();canvas.addEventListener('pointerdown',e=>{flight++;lastPointer=touch.size===0?point(e):null;canvas.setPointerCapture(e.pointerId);touch.set(e.pointerId,point(e));e.preventDefault()});
 canvas.addEventListener('pointermove',e=>{if(!camera||!touch.has(e.pointerId))return;
  const old=pair(),p=touch.get(e.pointerId),n=point(e);if(lastPointer&&Math.hypot(lastPointer.x-n.x,lastPointer.y-n.y)>8)lastPointer=null;touch.set(e.pointerId,n);const next=pair();
  if(old&&next&&old.d>2)camera.zoomAt(next.d/old.d,next.x,next.y,old.x,old.y);else if(touch.size===1)camera.pan(n.x-p.x,n.y-p.y);movement();e.preventDefault()
 });
 canvas.addEventListener('pointerup',e=>{if(lastPointer&&touch.size===1&&camera&&canonicalMode&&parentOrigin){
 const p=point(e),span=camera.w/camera.scale;let best=null,bestD=Infinity;
 for(const s of sites){if(!reveal(s,span))continue;let q=camera.project(s.x,s.z,field.height(s.x,s.z));if(q[2]!=null&&q[2]<=0)continue;let d=Math.hypot(p.x-q[0],p.y-q[1]);if(d<Math.max(22,s.w*camera.scale*.75)&&d<bestD){best=s;bestD=d}}
 if(best)window.parent.postMessage({type:'breakwater-alliance-select-v1',siteId:best.id},parentOrigin)
 }lastPointer=null;touch.delete(e.pointerId);movement()});
 for(const ev of ['pointercancel','lostpointercapture'])canvas.addEventListener(ev,e=>{touch.delete(e.pointerId);lastPointer=null;movement()});
 canvas.addEventListener('wheel',e=>{if(!camera)return;flight++;let p=point(e);camera.zoomAt(Math.exp(-e.deltaY*.0018),p.x,p.y);movement();e.preventDefault()},{passive:false});
 canvas.addEventListener('keydown',e=>{if(!camera)return;const a={ArrowLeft:[70,0],ArrowRight:[-70,0],ArrowUp:[0,70],ArrowDown:[0,-70]}[e.key];if(a)camera.pan(...a);else if(e.key==='+'||e.key==='=')camera.zoomAt(1.5);else if(e.key==='-')camera.zoomAt(1/1.5);else if(e.key==='Home')camera.fit();else return;invalidate();e.preventDefault()});
 canvas.addEventListener('contextmenu',e=>e.preventDefault())
}
async function image(url){let img=new Image();img.src=url;await img.decode();return img}
function switchFallback(){
 if(fallback)return;fallback=true;let old=camera;const prev=canvas;
 canvas=document.createElement('canvas');canvas.id='terrain';canvas.tabIndex=0;canvas.setAttribute('aria-label','Detailed geographic Alliance terrain with grounded site sprites; pan and pinch to reveal local areas');prev.replaceWith(canvas);
 camera=new TileCamera(meta);camera.resize(old?.w||390,old?.h||844);camera.x=old?.x||meta.width/2;camera.z=old?.z||meta.depth/2;
 camera.zoom=old?.zoom<=1.005||!old?1:Math.min(camera.max,Math.max(1,old.scale/camera.fitScale));
 bind();$('siteLabels').replaceChildren();angle.disabled=false;angle.title='Tilted tile / overhead view (2.5D)';
 mode.textContent='Geographic tiles · native 3D unavailable';
 renderer=createTileRenderer(canvas,camera,meta,buffer,spec,invalidate,t=>{mode.textContent=t+' · 2.5D fallback'},canonicalMode?[]:localTiles);
 resize()
}
async function boot(){
 try{
  [meta,buffer,spec,localTiles]=await Promise.all([fetch('terrain-meta.json').then(r=>r.json()),fetch('terrain.bin').then(r=>r.arrayBuffer()),fetch('tiles.json').then(r=>r.json()),fetch('local-tiles.json').then(r=>r.json()).catch(()=>[])]);
  field=terrainField(meta,buffer);camera=new MapCamera(meta,field.height);resize();camera.fit();
  if(new URLSearchParams(location.search).has('overhead')||(spec.packedMeshes&&typeof DecompressionStream!=='function')){switchFallback();return}
  const gl=canvas.getContext('webgl',{alpha:false,antialias:true,depth:true,preserveDrawingBuffer:false,powerPreference:'high-performance'})||canvas.getContext('experimental-webgl');
  if(!gl){switchFallback();return}
  try{renderer=createNativeRenderer(gl,canvas,camera,meta,field,await image('bathymetry.png'),invalidate);canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();switchFallback()},{once:true});resize()}
  catch(e){console.warn('Native 3D not available:',e);switchFallback()}
 }catch(e){console.error(e);loading.textContent='Terrain could not load. Refresh to retry.'}
}
bind();new ResizeObserver(resize).observe(map);
$('zoomIn').addEventListener('click',()=>{camera?.zoomAt(1.7);movement()});
$('zoomOut').addEventListener('click',()=>{camera?.zoomAt(1/1.7);movement()});
$('fit').addEventListener('click',()=>{flight++;camera?.fit();invalidate()});
angle.addEventListener('click',()=>{camera?.choosePitch();movement()});
$('focus').addEventListener('click',()=>flyTo(currentHQ,canonicalMode?1200:720));
$('inspect').addEventListener('click',()=>flyTo(currentHQ,102));
boot();
