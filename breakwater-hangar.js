/* Existing Ship Hangar arrival, plus same-origin campaign workshop and optional native fleet view. */
;(function(w,d){
'use strict';
const packageURL=d.currentScript?.src||d.baseURI,active=new WeakMap();
const pins=Object.freeze({
 hull:[.74729,.80182,'Hull','Armour panels & canopy seal','Inspect the armor seams and canopy gasket. Inspection does not repair or modify the ship.'],
 shield:[.88588,.82108,'Shield','Shield emitter housing','Inspect the emitter housing and its service connections. No shield upgrade is applied.'],
 weapons:[.74565,.86896,'Weapons','Starboard wing rail','Inspect the wing rail and its mounting plates. The loadout stays unchanged.'],
 systems:[.88318,.89172,'Systems','Reactor & diagnostic conduits','Inspect the reactor housing, conduits, and diagnostics. The bay does not change ship systems.']
});
let count=0;
function el(tag,attr,content){const n=d.createElement(tag);for(const [k,v] of Object.entries(attr||{}))n.setAttribute(k,v);if(content)n.textContent=content;return n;}
// The campaign route never mounts the old cinematic inspection overlay.  Keep
// the actual bay warm while the map is open; there is only one resident bay.
const bayEntryURL=new URL('walkable-hangar-v12/bay-entry-v16.webp?fixed-bay-v23',packageURL).href;
const bayMod=()=>import(new URL('walkable-hangar-v12/ship-bay-render.mjs?ship-module-2&bay-service-v13&satin-codex-v2&fleet-realism-v1&daytime-service-1&fixed-bay-v23',packageURL).href);
const workshopMod=()=>import(new URL('ship-module-ui.mjs?ship-module-1&overnight-fleet-entitlements-review-1&daytime-service-1&fixed-bay-v23',packageURL).href);
const fixedView={eye:[-5.2,3.5,7.1],aim:[0,1.1,0],roll:0};
const finalClock=556/30;
const bridge=()=>{try{return d.getElementById?.('world')?.contentWindow?.FoundationEconomy}catch{return null}};
const defaultHull=()=>bridge()?.shipWorkshopView?.()?.defaultShip;
const shipName=id=>id.replace(/^fleet-/,'').replaceAll('-',' ').replace('redwing script','Redwing').replace(/\b\w/g,c=>c.toUpperCase());
const nativePortrait=id=>new URL('ember-frontier/assets/fleet/collection-native/'+(id==='redwing-script'?'redwing-codex-v1':id)+'.webp?fleet-ai-material-review-1&fleet-geometry-detail-1&satin-codex-v2&fleet-realism-v1',packageURL).href;
let warm=null,opened=false,evict=0;
function discardWarm(){
 const ref=warm;warm=null;w.clearTimeout(evict);
 if(!ref)return;
 ref.promise.then(b=>b.native.dispose(),()=>{});
}
function getBay(id){
 if(warm)return warm.promise.then(b=>{if(b.native.isUsable())return b;discardWarm();return getBay(id)});
 const canvas=el('canvas',{class:'ship-hangar-live','aria-label':'Native selected ship in the original 3D bay'});
 const ref={canvas,promise:null};warm=ref;
 ref.promise=bayMod().then(async mod=>{
  const native=await mod.openShipBay(canvas,{shipId:id});
  try{
   // Compile against the genuine arrival frame before exposing the canvas.
   // Low pixel ratio keeps this idle warmup inexpensive.
   native.size(Math.max(1,w.innerWidth),Math.max(1,w.innerHeight),.65);
   native.paint(fixedView,performance.now()/1000,{room:'bay',bayDoor:0,clock:0});
   if(!opened&&warm===ref){w.clearTimeout(evict);evict=w.setTimeout(()=>{if(!opened)discardWarm()},180000);}
   return {canvas,native,id};
  }catch(err){native.dispose();throw err;}
 }).catch(err=>{if(warm===ref)warm=null;throw err});
 return ref.promise;
}
// Warm only once the campaign bridge can identify the real default ship.  Do
// not force a second GPU context on save-data or memory-constrained devices.
function scheduleWarm(attempt=0){
 if(opened||warm||!d.getElementById?.('world')||d.querySelector?.('dialog[open]')||d.hidden||w.navigator?.connection?.saveData||(w.navigator?.deviceMemory??8)<3)return;
 const id=defaultHull();
 if(!id){if(attempt<15)w.setTimeout(()=>scheduleWarm(attempt+1),1200);return;}
 void getBay(id).catch(()=>{});
 // Fetch workshop JS in the same warm phase, without mounting UI or touching save.
 void workshopMod().catch(()=>{});
}
if(d.getElementById?.('world')){
 // Wait for first map paint and fonts; the next route uses the existing scene.
 w.addEventListener?.('load',()=>{w.setTimeout(()=>{if(w.requestIdleCallback)w.requestIdleCallback(()=>scheduleWarm(),{timeout:3000});else scheduleWarm();},1200)},{once:true});
 w.addEventListener?.('pagehide',()=>{if(!opened)discardWarm()});
 // The walkthrough/HQ modal has its own renderer: release the warm fixed
 // bay instead of holding two expensive GL contexts on mobile.
 if(typeof MutationObserver==='function'&&d.body){
  const watch=new MutationObserver(()=>{if(!opened&&warm&&d.querySelector('dialog[open][data-demo="walkable-hangar"],dialog[open][id*="hq-hangar"]'))discardWarm()});
  watch.observe(d.body,{childList:true,subtree:true,attributes:true,attributeFilter:['open']});
 }

}
function mountCampaignBay(mount,options){
 opened=true;w.clearTimeout(evict);
 const host=el('section',{class:'vbh vbh--cinematic vbh--campaign','aria-label':'Ship Hangar','data-phase':'arriving'});
 const scene=el('img',{class:'vbh-bay-entry',src:bayEntryURL,alt:'',fetchpriority:'high',width:'512',height:'288',draggable:'false'});
 const back=el('button',{class:'vbh-film__back',type:'button','aria-label':'Back',title:'Back'});
 back.append(el('img',{src:new URL('pilot/art/pilot-back-inactive.webp',packageURL).href,alt:'',width:'44',height:'44'}));
 const controls=el('div',{class:'vbh-film__bottom'});controls.append(back);
 const say=el('p',{class:'vbh-film__visually-hidden','aria-live':'polite'},'Entering the Ship Hangar');
 const fallbackTitle=el('strong',{class:'vbh-bay-name'},shipName(defaultHull()||'redwing-script'));
 host.append(scene,controls,say,fallbackTitle);(d.body||mount).appendChild(host);
 const reduce=w.matchMedia?.('(prefers-reduced-motion: reduce)');
 let disposed=false,workshop=null,bay=null,still=null,stillTitle=null,raf=0,lastPaint=0,nativeStart=null;
 let requested=defaultHull()||'redwing-script',busy=false,installed={},installedFor=requested;
 const finishClock=()=>{nativeStart=performance.now()-finalClock*1000;};
 function showFallback(){
  if(still)return;
  still=el('div',{class:'ship-hangar-live ship-hangar-still','aria-label':'Native ship render; interactive 3D unavailable'});
  const image=el('img',{class:'ship-hangar-still-image',alt:'',draggable:'false'});
  stillTitle=el('p',{class:'ship-hangar-still-title vbh-film__visually-hidden'},'');
  const note=el('p',{class:'ship-hangar-still-note'},'Native rendered ship • interactive 3D unavailable on this device');
  const bench=el('figure',{class:'ship-hangar-bench-reference'});
  const benchImage=el('img',{class:'ship-hangar-bench-image',src:new URL('walkable-hangar-v12/Bay-service-v13-bench.jpg',packageURL).href,alt:'Codex v13 Ship Hangar diagnostic bench reference'});
  bench.append(benchImage,el('figcaption',{},'V13 diagnostic bench • recorded Redwing reference'));
  still.append(stillTitle,image,note,bench);host.append(still);
  still.updateShip=id=>{stillTitle.textContent=shipName(id);image.alt=shipName(id)+' native rendered ship';image.src=nativePortrait(id)};
  host.dataset.phase='fallback';
 }
 function failNative(err){
  console.error('Ship Hangar native scene unavailable:',err);
  if(disposed)return;
  w.cancelAnimationFrame?.(raf);raf=0;
  bay?.canvas.remove();bay=null;discardWarm();
  showFallback();still.updateShip(requested);host.dataset.inspectedShip=requested;workshop?.updatePoints?.(null);
  say.textContent='Native rendered ship: interactive bay unavailable.';
 }
 function render(t){
  if(disposed||!bay)return;
  if(!bay.native.isUsable()){failNative(Error('Native room graphics context was lost'));return;}

  if(t-lastPaint>=32&&!d.hidden){
   if(reduce?.matches)finishClock();
   if(nativeStart===null)nativeStart=t;
   bay.native.size(host.clientWidth,host.clientHeight,Math.min(1.25,w.devicePixelRatio||1));
   const clock=reduce?.matches?finalClock:Math.max(0,Math.min(finalClock,(t-nativeStart)/1000));
   try{bay.native.paint(fixedView,t/1000,{room:'bay',bayDoor:0,clock});}catch(err){failNative(err);return;}
   if(!busy){const p=bay.native.projected?.()||{};workshop?.updatePoints?.(clock>=finalClock&&!Object.keys(p).length?null:p);}
   host.dataset.phase=clock>=finalClock?'docked':'arriving';
   lastPaint=t;
  }
  raf=w.requestAnimationFrame(render);
 }
 async function inspectShip(id){
  const prior=requested;requested=id;fallbackTitle.textContent=shipName(id);
  if(disposed||busy)return;
  busy=true;workshop?.updatePoints?.({});
  if(prior!==id&&bay)finishClock();
  try{
   const first=!bay&&!still;
   if(first){
    const b=await getBay(id);
    if(disposed)return;
    bay=b;
    // WebGL canvas is not visible until its genuine bay frame has rendered.
    host.append(b.canvas);b.canvas.classList.add('vbh-bay-native');
   }
   if(still){still.updateShip(requested);host.dataset.inspectedShip=requested;workshop?.updatePoints?.(null);return;}
   const show=requested,changed=bay.id!==show;
   if(changed){
    // Keep the existing canvas and original hull visible until the new native
    // mesh is ready, then immediately replace it at the final turntable pose.
    await bay.native.setShip(show);bay.id=show;
   }
   if(disposed)return;
   if(first){
    if(reduce?.matches||id!==requested)finishClock();else nativeStart=performance.now();
    bay.native.size(host.clientWidth,host.clientHeight,Math.min(1.25,w.devicePixelRatio||1));
    bay.native.paint(fixedView,performance.now()/1000,{room:'bay',bayDoor:0,clock:reduce?.matches||id!==requested?finalClock:0});
    bay.canvas.classList.add('vbh-bay-ready');scene.hidden=true;
    raf=w.requestAnimationFrame(render);
   }else if(changed||prior!==show)finishClock();
   host.dataset.inspectedShip=show;
   bay.native.setInstalled?.(installedFor===show?installed:{});
   say.textContent=shipName(show)+' ready.';
  }catch(err){
   failNative(err);
  }finally{
   busy=false;
   if(!disposed&&host.dataset.inspectedShip!==requested)void inspectShip(requested);
  }
 }
 function close(){
  if(disposed)return;
  disposed=true;opened=false;w.cancelAnimationFrame?.(raf);workshop?.dispose();
  // Keep a single real, already-decoded bay for a quick return. No animation
  // runs while closed, and the renderer is released after a short idle period.
  bay?.canvas.remove();host.remove();active.delete(mount);
  evict=w.setTimeout(()=>{if(!opened)discardWarm()},90000);
 }
 back.addEventListener('click',()=>{if(typeof options.onBack==='function')options.onBack();else mount.dispatchEvent(new CustomEvent('vice:hangar-back',{bubbles:true,cancelable:true}));});
 active.set(mount,close);
 void inspectShip(requested);
 void workshopMod().then(async m=>{
  if(disposed)return;
  workshop=await m.mountShipWorkshop(host,{initial:requested,onSelect:id=>{void inspectShip(id)},onInstalled:(value,id)=>{installed=value;installedFor=id;if(bay?.id===id)bay.native.setInstalled?.(value)}});
  if(disposed){workshop.dispose();return}
  fallbackTitle.hidden=true;
  workshop.updatePoints(still?null:bay?.native.projected?.()||{});
 }).catch(err=>console.error('Ship workshop unavailable:',err));
 return close;
}
w.viceMountBreakwaterHangar=function(mount,options={}){
 if(!mount?.appendChild)throw new TypeError('A Ship Hangar container is required.');
 active.get(mount)?.();
 if(d.getElementById?.('world'))return mountCampaignBay(mount,options);
 const base=new URL(options.assetBase||'hangar-assets/airlock/',packageURL),src=n=>new URL(n,base).href;
 const q=w.matchMedia?.('(prefers-reduced-motion: reduce)');
 const id='bw-hangar-'+(++count);
 const host=el('section',{class:'vbh vbh--cinematic','aria-label':'Ship Hangar','data-phase':'loading'});
 const stage=el('div',{class:'vbh-film__stage'});
 const scene=el('div',{class:'vbh-film__scene'});
 const poster=el('img',{class:'vbh-film__poster',src:src('poster.webp?rev=redwing-review-v1-native'),alt:'',fetchpriority:'high',width:'1080',height:'1440'});
 // Both phases share one already-activated video; restarting only the tail
 // keeps Safari from having to autoplay a newly visible second element.
 const LOOP_FROM=257/30;
 const film=el('video',{src:src('arrival-turntable.mp4?rev=redwing-review-v1-native'),preload:'auto',muted:'',playsinline:'',disablepictureinpicture:'','aria-hidden':'true'});
 film.muted=true;film.defaultMuted=true;film.playsInline=true;
 const controls=el('div',{class:'vbh-film__bottom'});
 const back=el('button',{class:'vbh-film__back',type:'button','aria-label':'Back',title:'Back'});
 back.append(el('img',{src:new URL('pilot/art/pilot-back-inactive.webp',packageURL).href,alt:'',width:'44',height:'44'}));
 const resume=el('button',{type:'button',class:'vbh-film__resume',hidden:''},'Play landing');
 const keys=el('div',{class:'vbh-film__keys',role:'group','aria-label':'Inspect Redwing at the service machine',hidden:''});
 const details=el('dialog',{class:'vbh-film__detail','aria-labelledby':id+'-heading'});
 const form=el('form',{method:'dialog'});
 const close=el('button',{type:'submit',class:'vbh-film__close','aria-label':'Close inspection'},'×');
 const heading=el('h2',{id:id+'-heading'});
 const text=el('p'), subsystem=el('div',{class:'vbh-film__eyebrow'},'REDWING / BAY 04');
 const say=el('p',{class:'vbh-film__visually-hidden','aria-live':'polite'},'Opening the Ship Hangar');
 form.append(close,subsystem,heading,text);details.append(form);
 for(const [key,[x,y,label]] of Object.entries(pins)){
   const b=el('button',{type:'button','data-station':key,'aria-label':'Inspect '+label});
   b.style.setProperty('--x',String(x*100)+'%');b.style.setProperty('--y',String(y*100)+'%');keys.append(b);
 }
 controls.append(back);scene.append(poster,film,keys);
 stage.append(scene);host.append(stage,controls,resume,details,say);(d.body||mount).appendChild(host);
 const dispose=[],timers=new Set();
 function listen(h,n,f){if(!h?.addEventListener)return;h.addEventListener(n,f);dispose.push(()=>h.removeEventListener(n,f));}
 function delayed(f,ms){const t=w.setTimeout(()=>{timers.delete(t);if(!disposed)f();},ms);timers.add(t);}
 let disposed=false,phase='loading',generation=0,visible=false,lastKey,pending=false,animated=false,liveImage=null;
 function state(p,message){
  phase=p;host.dataset.phase=p;say.textContent=message;
  keys.hidden=!['docked','reduced'].includes(p);
 }
 function display(v){visible=v;film.classList.toggle('visible',v);poster.hidden=v;resume.hidden=true;}
 function dockedStill(){poster.src=src('settled.webp?rev=redwing-review-v1-native');display(false);}
 function offerPlay(text){resume.textContent=text;resume.hidden=false;}
 function dropImage(){
  animated=false;liveImage?.remove();liveImage=null;
 }
 function drawAnimatedTail(){
  if(disposed||!animated)return;
  const next=el('img',{class:'vbh-film__animated',alt:'',width:'600',height:'800'});
  listen(next,'load',()=>{
   if(disposed||!animated){next.remove();return;}
   liveImage?.remove();liveImage=next;scene.append(next);
   state('docked','Redwing docked. Inspect the four keys on the service machine.');
  });
  listen(next,'error',()=>{if(!disposed){dropImage();dockedStill();state('docked','Redwing docked. Inspection is available.');offerPlay('Retry animation');}});
  // Mount before assigning the source so iPhone Safari starts from the first frame.
  next.setAttribute('hidden','');scene.append(next);
  listen(next,'load',()=>next.hidden=false);
  next.src=src('turntable-ios.webp?rev=redwing-review-v1-native');
 }
 function animatedFallback(fromDocked=false){
  if(disposed||animated||phase==='reduced')return;
  animated=true;++generation;pending=false;film.pause();display(false);
  if(fromDocked){dockedStill();drawAnimatedTail();return;}
  state('arriving','Redwing is arriving');
  const next=el('img',{class:'vbh-film__animated',alt:'',width:'600',height:'800',hidden:''});
  liveImage=next;
  listen(next,'load',()=>{
   if(disposed||!animated||liveImage!==next){next.remove();return;}
   next.hidden=false;resume.hidden=true;
   delayed(drawAnimatedTail,Math.round(LOOP_FROM*1000));
  });
  listen(next,'error',()=>{
   if(!disposed){dropImage();dockedStill();state('docked','Redwing docked. Inspection is available.');offerPlay('Retry animation');}
  });
  scene.append(next);next.src=src('arrival-ios.webp?rev=redwing-review-v1-native');
 }
 function checkDocked(){
  if(phase==='arriving'&&film.currentTime>=LOOP_FROM)
   state('docked','Redwing docked. Inspect the four keys on the service machine.');
 }
 function videoFrame(fn){
  let done=false;
  const checked=()=>{if(!done&&film.readyState>=2&&!film.paused){done=true;fn();}};
  if(film.requestVideoFrameCallback){const c=film.requestVideoFrameCallback(checked);dispose.push(()=>film.cancelVideoFrameCallback?.(c));delayed(checked,260);}
  else w.requestAnimationFrame(checked);
 }
 async function play(){
  if(disposed||pending||animated||phase==='reduced')return;
  const g=++generation;pending=true;resume.hidden=true;
  if(phase==='loading')state('arriving','Redwing is arriving');
  const before=film.currentTime||0;
  // Give the 1080p native film time to buffer on a cold mobile connection.
  // A sharp still remains visible; only genuine stalls/errors use the smaller fallback.
  delayed(()=>{if(g===generation&&(!visible||film.currentTime<=before+.03))animatedFallback(phase==='docked');},6500);
  try{await film.play();if(!disposed&&g===generation){videoFrame(()=>{if(g===generation&&!disposed){display(true);checkDocked();}});}}
  catch{if(!disposed&&g===generation)animatedFallback(phase==='docked');}
  finally{if(g===generation)pending=false;}
 }
 listen(back,'click',()=>{if(typeof options.onBack==='function')options.onBack();else mount.dispatchEvent(new CustomEvent('vice:hangar-back',{bubbles:true,cancelable:true}));});
 listen(film,'timeupdate',checkDocked);
 listen(film,'ended',()=>{
  if(disposed||animated||phase==='reduced')return;
  checkDocked();pending=false;
  // Seek to the turntable section only. There is no arrival replay on a loop.
  film.currentTime=LOOP_FROM;void play();
 });
 listen(film,'error',()=>{if(!disposed&&!animated)animatedFallback(phase==='docked');});
 listen(resume,'click',()=>{
  if(phase==='reduced'){state('loading','Opening Ship Hangar');void play();return;}
  if(film.error){
   film.load();
   // A failed first load has never shown a frame, so retry it from entry.
   state('loading','Opening the Ship Hangar');
  }
  void play();
 });
 listen(d,'visibilitychange',()=>{
  if(d.hidden){film.pause();++generation;pending=false;return;}
  if(!animated&&(phase==='arriving'||phase==='docked')&&resume.hidden&&!film.error)void play();
 });
 listen(q,'change',event=>{
  if(!event.matches)return;++generation;pending=false;film.pause();dropImage();dockedStill();state('reduced','Redwing docked. Reduced motion is on.');offerPlay('Play animation');
 });
 function nearest(e,key){
  if(e.detail===0)return key;
  const r=scene.getBoundingClientRect();const x=e.clientX-r.left,y=e.clientY-r.top;
  const dist=k=>Math.hypot(pins[k][0]*r.width-x,pins[k][1]*r.height-y);
  return Object.keys(pins).reduce((a,b)=>dist(a)<=dist(b)?a:b,key);
 }
 listen(keys,'click',e=>{
  const b=e.target.closest('[data-station]');if(!b||!['reduced','docked'].includes(phase))return;
  const [, ,label,name,copy]=pins[nearest(e,b.dataset.station)];lastKey=b;heading.textContent=label;text.replaceChildren(el('strong',{},name+'. '),d.createTextNode(copy));
  if(!details.open)details.showModal();
 });
 listen(details,'keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();if(details.open)details.close();}});
 listen(details,'close',()=>{if(!disposed)lastKey?.focus();});
 if((q?.matches&&!options.startedByTap)||options.autoplay===false){dockedStill();state('reduced','Redwing docked.');if(options.autoplay!==false)offerPlay('Play animation');}
 else void play();
 function clean(){
  if(disposed)return;disposed=true;++generation;for(const t of timers)w.clearTimeout(t);timers.clear();for(const f of dispose.reverse())f();
  if(details.open)details.close();
  dropImage();film.pause();film.removeAttribute('src');try{film.load();}catch{}
  host.remove();active.delete(mount);
 }
 active.set(mount,clean);return clean;
};
})(window,document);
