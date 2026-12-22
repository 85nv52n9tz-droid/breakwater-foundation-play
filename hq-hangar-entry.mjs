/* Owner-only release of the packaged Codex motion. No scene JavaScript executes in the game. */
export const HQ_HANGAR_INSTALLED=true;
export const HQ_HANGAR_PATH='./hq-hangar/';
export const HQ_POSTER='idle-room-entry-v3.webp';
export const HQ_LOOP='idle-room-native-v3.webp';
export const HQ_HANGAR_EVENT='breakwater-hq-hangar-ready';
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
 let previous=null,room=null;
 const panel=doc.createElement('section');panel.className='hq-hangar-movie-panel';
 panel.setAttribute('aria-label','HQ Hangar interior');
 const poster=doc.createElement('img');poster.className='hq-hangar-movie hq-hangar-poster';poster.alt='';poster.draggable=false;
 poster.fetchPriority='low';
 poster.addEventListener('error',()=>{poster.src=new URL('hero.jpg',sceneURL).href;},{once:true});
 poster.src=new URL(HQ_POSTER,sceneURL).href;
 panel.append(poster);dialog.append(panel);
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
  dialog.showModal();
  next.src=new URL(HQ_LOOP,sceneURL).href;
  dialog.focus?.({preventScroll:true});
  return true;
 }
 back.addEventListener('click',()=>dialog.close());
 dialog.addEventListener('close',()=>{
  if(dialog.open)return;
  room?.remove();room=null;
  if(game.dataset.screen==='map'){try{if(previous?.isConnected&&previous!==world.contentDocument.body)previous.focus({preventScroll:true});else world.focus({preventScroll:true});}catch{world.focus({preventScroll:true});}}
  previous=null;
 });
 const bridge=Object.freeze({open});
 Object.defineProperty(win,'FoundationHQHangar',{value:bridge,writable:false,configurable:false});
 const notify=()=>{try{if(world.contentWindow?.location.origin===win.location.origin)world.contentWindow.dispatchEvent(new world.contentWindow.Event(HQ_HANGAR_EVENT));}catch{}};
 world.addEventListener('load',notify);notify();return bridge;
}
if(typeof document!=='undefined')void createHQHangarEntry(document,window);
