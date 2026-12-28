// Host the exact same-origin v12 walkthrough without navigating/reloading the map.
export function bindHangarWalkthrough(doc=document,key=doc.getElementById('hangar-walkthrough')){
 if(!key)return null;
 let host=doc,session=null;
 try{host=doc.defaultView.parent.document;}catch{}
 const resolve=path=>new URL(path,doc.baseURI).href;
 function close(){
  if(!session)return false;
  const {dialog,frame,style,controller}=session;session=null;
  controller.abort();dialog.close();frame.remove();dialog.remove();style?.remove();
  key.focus({preventScroll:true});return true;
 }
 function open(){
  if(session)return true;
  const url=resolve(key.getAttribute('href'));
  if(new URL(url).origin!==new URL(doc.baseURI).origin)return false;
  const dialog=host.createElement('dialog');
  if(typeof dialog.showModal!=='function')return false;
  const frame=host.createElement('iframe'),fallback=host.createElement('button');
  const style=host===doc?null:host.createElement('link'),controller=new AbortController(),signal=controller.signal;
  if(style){style.rel='stylesheet';style.href=resolve('./cauter-visit.css?rev=same-origin-v12-1');host.head.append(style);}
  dialog.className='cauter-visit';dialog.dataset.demo='walkable-hangar';
  dialog.setAttribute('aria-label','HQ and Ship Hangar walkthrough');
  frame.title='HQ and Ship Hangar walkthrough';frame.src=url;frame.setAttribute('allow','autoplay');
  fallback.className='walkable-hangar-fallback';fallback.type='button';fallback.hidden=true;fallback.textContent='Back to map';
  dialog.append(frame,fallback);session={dialog,frame,style,controller};
  fallback.addEventListener('click',close,{signal});
  dialog.addEventListener('cancel',e=>{e.preventDefault();close();},{signal});
  host.defaultView.addEventListener('message',e=>{
   if(e.source===frame.contentWindow&&e.origin===new URL(doc.baseURI).origin&&e.data?.type==='hq-workshop-walkaround-back')close();
  },{signal});
  frame.addEventListener('load',()=>{
   try{fallback.hidden=!!frame.contentDocument?.getElementById('walkaround')&&!!frame.contentDocument?.getElementById('back');}catch{fallback.hidden=false;}
  },{signal});
  frame.addEventListener('error',()=>{fallback.hidden=false;},{signal});
  host.body.append(dialog);
  try{dialog.showModal();frame.focus({preventScroll:true});return true;}catch{close();return false;}
 }
 key.addEventListener('click',e=>{if(open())e.preventDefault();});
 return {open,close};
}
if(typeof document!=='undefined')bindHangarWalkthrough();
