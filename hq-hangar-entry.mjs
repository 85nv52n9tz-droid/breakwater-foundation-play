/* Owner-only live HQ artwork, with packaged fallback motion and original gameplay controls. */
export const HQ_HANGAR_INSTALLED=true;
export const HQ_HANGAR_PATH='./hq-hangar/';
export const HQ_POSTER='idle-room-entry-v3.webp';
export const HQ_LOOP='idle-room-native-v3.webp';
export const HQ_HANGAR_EVENT='breakwater-hq-hangar-ready';
// Positions correspond to the exact 800×1740 approved room artwork.
export const HQ_STATION_HOTSPOTS=Object.freeze([
 {id:'signal',name:'Signal Data',box:[18,37.5,20,12.2]},
 {id:'salvage',name:'AI Salvage',box:[63,37.5,23,12.5]},
 {id:'cells',name:'Energy Cells',box:[4,50,29,15]},
 {id:'payload',name:'Virus Payload',box:[68,51,28,15]},
 {id:'hq',name:'HQ Control',box:[35,45.5,30,11.5]},
]);
export function hqRoomRect(width,height,fit='contain'){
 const scale=(fit==='cover'?Math.max:Math.min)(width/800,height/1740);
 return {left:(width-800*scale)/2,top:(height-1740*scale)/2,width:800*scale,height:1740*scale};
}
export function verifyScene(win){
 const page=new URL(HQ_HANGAR_PATH,win.location.href);
 return page.origin===win.location.origin&&['http:','https:'].includes(page.protocol)?page.href:null;
}
export async function createHQHangarEntry(doc,win,{installed=HQ_HANGAR_INSTALLED,verify=verifyScene}={}){
 if(!installed)return null;
 const world=doc.getElementById('world'),game=doc.getElementById('game');
 if(!world||!game||win.FoundationHQHangar)return null;
 const sceneURL=await verify(win);
 if(!sceneURL||win.FoundationHQHangar)return null;
 const dialog=doc.createElement('dialog');dialog.id='foundation-hq-hangar';dialog.tabIndex=-1;dialog.setAttribute('aria-labelledby','hq-hangar-title');
 const rail=doc.createElement('header');rail.className='hq-hangar-rail';
 const back=doc.createElement('button');back.type='button';back.className='hq-hangar-back';back.setAttribute('aria-label','Back to map');back.title='Back to map';
 const backArt=doc.createElement('img');backArt.src='pilot/art/pilot-back-inactive.webp';backArt.alt='';backArt.width=44;backArt.height=44;back.append(backArt);
 const title=doc.createElement('strong');title.id='hq-hangar-title';title.className='hq-hangar-title';title.textContent='HQ Hangar';rail.append(back,title);dialog.append(rail);
 doc.body.append(dialog);
 let previous=null,room=null,nativeRoom=null,nativeCanvas=null,nativeAbort=null;
 const stationButtons=new Map();
 const applyStations=boxes=>{for(const item of HQ_STATION_HOTSPOTS){const [x,y,w,h]=boxes?.[item.id]??item.box;stationButtons.get(item.id)?.setAttribute('style','left:'+x+'%;top:'+y+'%;width:'+w+'%;height:'+h+'%');}};
 const panel=doc.createElement('section');panel.className='hq-hangar-movie-panel';
 panel.setAttribute('aria-label','HQ Hangar interior');
 const poster=doc.createElement('img');poster.className='hq-hangar-movie hq-hangar-poster';poster.alt='';poster.draggable=false;
 poster.fetchPriority='low';
 poster.addEventListener('error',()=>{poster.src=new URL('hero.jpg',sceneURL).href;},{once:true});
 poster.src=new URL(HQ_POSTER,sceneURL).href;
 panel.append(poster);dialog.append(panel);
 const stations=doc.createElement('div');stations.className='hq-station-hotspots';stations.setAttribute('aria-label','HQ upgrade stations');dialog.append(stations);
 for(const item of HQ_STATION_HOTSPOTS){
  const b=doc.createElement('button');b.type='button';b.dataset.station=item.id;b.className='hq-station-hit';b.setAttribute('aria-label','Upgrade '+item.name);
  const [x,y,w,h]=item.box;b.setAttribute('style','left:'+x+'%;top:'+y+'%;width:'+w+'%;height:'+h+'%');
  const label=doc.createElement('span');label.className='hq-station-label';label.textContent=item.name;
  const lvl=doc.createElement('small');lvl.className='hq-station-level';lvl.dataset.stationLevel=item.id;lvl.textContent='Lv '+(item.id==='hq'?1:0);
  b.append(label,lvl);stations.append(b);stationButtons.set(item.id,b);b.addEventListener('click',()=>win.FoundationEconomyPanel?.open(item.id));
 }
 const wallet=doc.createElement('div');wallet.id='hq-resource-balances';wallet.className='eq-hq-wallet';wallet.setAttribute('aria-label','Frontier resource balances');wallet.textContent='Connecting supplies…';dialog.append(wallet);
 function align(){
  if(!dialog.open||!panel.getBoundingClientRect)return;
  const r=panel.getBoundingClientRect(),fit=win.getComputedStyle?.(poster).objectFit??'contain',out=hqRoomRect(r.width,r.height,fit);
  stations.setAttribute('style','left:'+out.left+'px;top:'+out.top+'px;width:'+out.width+'px;height:'+out.height+'px');
 }
 win.addEventListener('resize',align);if(win.ResizeObserver){const observer=new win.ResizeObserver(align);observer.observe(panel);}
 function open(){
  if(game.dataset.screen!=='map')return false;
  if(dialog.open)return true;
  try{previous=world.contentDocument?.activeElement??null;}catch{previous=null;}
  // Keep the poster beneath a normal mounted animated image. Never wait for
  // decode, a preference check, or hidden-element playback before it can paint.
  const next=doc.createElement('img');next.className='hq-hangar-movie hq-hangar-loop';next.alt='';next.draggable=false;
  next.addEventListener('error',()=>{if(room===next){next.remove();room=null;}},{once:true});
  room?.remove();room=next;
  panel.append(next);
  dialog.showModal();align();win.requestAnimationFrame?.(align);win.FoundationEconomyPanel?.refresh?.();
  next.src=new URL(HQ_LOOP,sceneURL).href;
  // Load additive Codex geometry after the fallback can render immediately.
  // Reuse the original image-space projection; no review buttons or mock state.
  if(typeof win.requestAnimationFrame==='function'&&typeof win.AbortController==='function'){
   const canvas=doc.createElement('canvas');
   if(typeof canvas.getContext==='function'){
    canvas.className='hq-hangar-movie hq-hangar-native';canvas.setAttribute('aria-hidden','true');
    const abort=new win.AbortController();nativeAbort=abort;
    const fallback=()=>{if(nativeAbort===abort){nativeCanvas?.remove();nativeCanvas=null;nativeRoom=null;applyStations(null);if(room===next)next.hidden=false;}};
    import('./hq-hangar/service-room-v13.mjs?codex-v16&curved-desk-v1').then(({createNativeHQRoom})=>createNativeHQRoom(canvas,{win,signal:abort.signal,onUnavailable:fallback})).then(value=>{
     if(!dialog.open||nativeAbort!==abort||abort.signal.aborted){value.dispose();return;}
     nativeRoom=value;nativeCanvas=canvas;panel.append(canvas);next.hidden=true;applyStations(value.stationBoxes);
    }).catch(fallback);
   }
  }
  dialog.focus?.({preventScroll:true});
  return true;
 }
 back.addEventListener('click',()=>dialog.close());
 dialog.addEventListener('close',()=>{
  if(dialog.open)return;
  nativeAbort?.abort();nativeAbort=null;nativeRoom?.dispose();nativeRoom=null;nativeCanvas?.remove();nativeCanvas=null;
  room?.remove();room=null;applyStations(null);
  if(game.dataset.screen==='map'){try{if(previous?.isConnected&&previous!==world.contentDocument.body)previous.focus({preventScroll:true});else world.focus({preventScroll:true});}catch{world.focus({preventScroll:true});}}
  previous=null;
 });
 const bridge=Object.freeze({open});
 Object.defineProperty(win,'FoundationHQHangar',{value:bridge,writable:false,configurable:false});
 const notify=()=>{try{if(world.contentWindow?.location.origin===win.location.origin)world.contentWindow.dispatchEvent(new world.contentWindow.Event(HQ_HANGAR_EVENT));}catch{}};
 world.addEventListener('load',notify);notify();return bridge;
}
if(typeof document!=='undefined')void createHQHangarEntry(document,window);
