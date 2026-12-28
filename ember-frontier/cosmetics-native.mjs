import {createBoundedDistrictFrames} from './bounded-frame-loader.mjs?rev=district-native-detail-2&cosmetic-realism-v1';
const earthRoot='assets/earth/', hangarRoot='assets/ashglass/', stillRoot='assets/cosmetics-native/';
const earthMeta=earthRoot+'earth-sharp-v6.json';
// Use the exact native map assembly phase length, then its authored idle frames.
export const DISTRICT_BUILD_MS=4480;
export const districtFrame=ms=>ms<DISTRICT_BUILD_MS
 ? Math.min(47,Math.floor(Math.max(0,ms)*48/DISTRICT_BUILD_MS))
 : 48+Math.floor(Math.max(0,ms-DISTRICT_BUILD_MS)*12/1000)%40;
export const globeFrame=(ms,k)=>Math.floor((Math.max(0,ms)*1.69%k.idleDurationMs)*k.idleFrames/k.idleDurationMs);
const ease=f=>(f=Math.min(1,Math.max(0,f)),f*f*(3-2*f));
// Maps open/close with a flight event; 1s open / 600ms closed are inspection-only holds.
export function doorFrame(ms,count){
 const t=Math.max(0,ms)%2900;
 let door=t<700?ease(t/700):t<1700?1:t<2300?1-ease((t-1700)/600):0;
 return Math.round(door*(count-1));
}
const loadImage=url=>new Promise((resolve,reject)=>{
 const img=new Image();img.decoding='async';img.onload=()=>resolve(img);img.onerror=()=>reject(Error('Preview artwork could not load'));img.src=/(?:-(?:hq|doors)-sharp|closed|aligned|open|earth-poster-v6)-finish-v2\.webp$/.test(url)?url+'?rev=codex-hangar-v1&cosmetic-realism-v1':url;
});
const safe=s=>encodeURIComponent(s);
const src=(root,name)=>root+safe(name);
function geometry(img){return [img.naturalWidth||img.width,img.naturalHeight||img.height];}
function make(tag,cn){const el=document.createElement(tag);if(cn)el.className=cn;return el;}
export function makeNativePreview({type,id,name,meta,thumb,motion}){
 const art=make('figure','cosmetics-native-preview');
 const still=make('img','cosmetics-native-still');still.alt=name;still.hidden=true;
 const canvas=make('canvas','cosmetics-native-canvas');canvas.hidden=true;canvas.setAttribute('aria-label',name);canvas.setAttribute('role','img');
 const ctx=canvas.getContext('2d');art.append(still,canvas);
 let live=true,animate=false,serial=0,raf=0,starter=null,mode='idle',prepareJob,posterJob,cache=null,restoreSource=null;
 const aborter=typeof AbortController==='function'?new AbortController():null;
 const json=async url=>{const r=await fetch(url,aborter?{signal:aborter.signal}:undefined);if(!r.ok)throw Error('Preview layout unavailable');return r.json();};
 const setStill=(img)=>{if(!live)return;restoreSource=img.src;still.src=img.src;delete art.dataset.fallback;
  art.dataset.nativeStill=geometry(img).join('x');if(canvas.hidden)still.hidden=false;};
 const fallback=()=>{if(!live||restoreSource||!thumb)return;art.dataset.fallback='true';still.src=thumb;if(canvas.hidden)still.hidden=false;};
 async function poster(){
  const m=type==='hangar'?(id==='breakwater'?await (starter??=json(earthMeta)):meta):null;
  if(!live)throw Error('Preview closed');
  if(type==='hangar'&&!m?.poster)throw Error('Missing native poster');
  const img=await loadImage(type==='district'?(src(stillRoot,id+'.webp')+'?rev=district-native-detail-2&cosmetic-realism-v1'):src(id==='breakwater'?earthRoot:hangarRoot,m.poster));
  setStill(img);return img;
 }
 const nativePoster=()=>posterJob??=poster().catch(error=>{posterJob=null;fallback();throw error;});
 const showCanvas=()=>{still.hidden=true;canvas.hidden=false;};
 function paintImage(img){
  const [w,h]=geometry(img);if(!w||!h)return false;
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
  ctx.clearRect(0,0,w,h);ctx.drawImage(img,0,0);showCanvas();return true;
 }
 async function build(){
  if(type==='district'){
   if(!live)return null;
   const deck=cache=createBoundedDistrictFrames({packLimit:1,framesPerPack:8,parallel:2});
   await deck.prepare(id);
   if(!live){deck.close();return null;}
   deck.request(id,0);
   let last=-1;
   return ms=>{
    const request=districtFrame(ms),row=deck.request(id,request);
    if(row&&(row.index!==last||canvas.hidden)){if(paintImage(row.img))last=row.index;art.dataset.nativeFrame=String(row.index);}
   };
  }
  const isEarth=id==='breakwater';
  const k=isEarth?await (starter??=json(earthMeta)):meta;
  if(!k)return null;
  const root=isEarth?earthRoot:hangarRoot;
  const p=await nativePoster();
  if(!live)return null;
  if(isEarth){
   const g=k.globe;
   const [doors,...sheets]=await Promise.all([k.doorSheet,...g.sheets].map(n=>loadImage(src(root,n))));
   let last='';
   return ms=>{
    const part=globeFrame(ms,k),slot=doorFrame(ms,k.doorSteps),key=part+':'+slot;
    if(key===last&&!canvas.hidden)return;last=key;
    paintImage(p);
    const ph=part%g.perSheet;
    ctx.clearRect(g.x,g.y,g.w,g.h);
    ctx.drawImage(sheets[Math.floor(part/g.perSheet)],(ph%g.columns)*g.w,Math.floor(ph/g.columns)*g.h,g.w,g.h,g.x,g.y,g.w,g.h);
    if(slot){const d=k.patch;
     ctx.clearRect(d.x,d.y,d.w,d.h);ctx.drawImage(doors,slot*d.w,0,d.w,d.h,d.x,d.y,d.w,d.h);
    }
    art.dataset.nativeFrame=key;
   };
  }
  const atlas=await loadImage(src(root,k.atlas));
  let last=-1;
  return ms=>{
   const i=doorFrame(ms,k.frames);if(i===last&&!canvas.hidden)return;last=i;
   paintImage(p);
   if(i){
    const patch=k.patch,j=i-(k.atlasFirstFrame??0),cols=k.columns??k.frames;
    if(patch)ctx.drawImage(atlas,j%cols*patch.w,Math.floor(j/cols)*patch.h,patch.w,patch.h,patch.x,patch.y,patch.w,patch.h);
    else {ctx.clearRect(0,0,k.width,k.height);
     ctx.drawImage(atlas,j%cols*k.width,Math.floor(j/cols)*k.height,k.width,k.height,0,0,k.width,k.height);
    }
   }
   art.dataset.nativeFrame=String(i);
  };
 }
 const toggle=make('button');toggle.type='button';
 function label(){
  const labels={idle:'Play animation',loading:'Loading animation…',playing:'Pause animation',failure:'Retry animation'};
  toggle.textContent=labels[mode];toggle.setAttribute('aria-pressed',String(mode==='playing'));
  toggle.setAttribute('aria-busy',String(mode==='loading'));
 }
 function stop(next='idle'){
  animate=false;mode=next;serial++;cancelAnimationFrame(raf);canvas.hidden=true;still.hidden=!(restoreSource||art.dataset.fallback);
  if(restoreSource&&still.getAttribute('src')!==restoreSource)still.src=restoreSource;label();
 }
 async function play(){
  if(!live||animate)return;
  if(!ctx){stop('failure');return;}
  animate=true;mode='loading';const seq=++serial;label();
  const job=prepareJob??=build();
  try{
   const draw=await job;if(!draw)throw Error('No animation');
   if(!live||seq!==serial){if(!live)cache?.close();return;}
   let elapsed=0,previous=null;
   const tick=t=>{
    if(!live||!animate||seq!==serial||!art.isConnected)return;
    if(!document.hidden){
     if(previous!==null&&mode==='playing')elapsed+=Math.min(t-previous,110);
     previous=t;draw(elapsed);
     if(mode==='loading'&&!canvas.hidden){mode='playing';label();}
    }else previous=null;
    raf=requestAnimationFrame(tick);
   };
   raf=requestAnimationFrame(tick);
  }catch{
   if(prepareJob===job){prepareJob=null;cache?.close();cache=null;}
   if(live&&seq===serial)stop('failure');
  }
 }
 const motionChange=()=>{if(motion.matches)stop();};
 motion.addEventListener?.('change',motionChange);
 toggle.onclick=()=>{if(animate)stop();else void play();};label();
 void nativePoster().catch(()=>{});
 if(!motion.matches)void play();
 return {art,toggle,dispose(){live=false;aborter?.abort();stop();cache?.close();motion.removeEventListener?.('change',motionChange);}};
}
