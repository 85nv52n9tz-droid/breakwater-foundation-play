export const HQ_HANGAR_EVENT='breakwater-hq-hangar-ready';
export function currentHQHangarBridge(win){
 try{
  if(win.parent!==win&&win.parent.location.origin===win.location.origin&&typeof win.parent.FoundationHQHangar?.open==='function')return win.parent.FoundationHQHangar;
 }catch{}
 return null;
}
export function houseHit(box,x,y){
 if(!box||!(box.width>0&&box.height>0)||!Number.isFinite(x)||!Number.isFinite(y))return false;
 const nx=(x-box.left)/box.width,ny=(y-box.top)/box.height;
 return nx>.19&&nx<.81&&ny>.16&&ny<.85;
}
export function openHQHangar(win){
 try{return currentHQHangarBridge(win)?.open()===true;}catch{return false;}
}
export function paintHQHangarKey(win,key){
 if(!key||key.dataset.hqHangar==='true'||!currentHQHangarBridge(win))return false;
 key.dataset.hqHangar='true';key.title='HQ Hangar';key.setAttribute('aria-label','Open HQ Hangar');
 const icon=key.querySelector('img');if(icon)icon.src='assets/map-controls/hq-hangar.webp?rev=relief-2';
 return true;
}

export function openShipHangar(win){
 try{
  if(win.parent!==win&&win.parent.location.origin===win.location.origin&&typeof win.parent.FoundationShipHangar?.open==='function')return win.parent.FoundationShipHangar.open();
 }catch{}
 return false;
}
if(typeof document!=='undefined'){
 document.getElementById('ship-hangar-shortcut')?.addEventListener('click',()=>openShipHangar(window));
}
