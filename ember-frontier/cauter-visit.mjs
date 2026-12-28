export const CAUTER_HEART='cauter-grid-heart';
export const canVisitCauter=(site,visible)=>visible===true&&site?.id===CAUTER_HEART&&site.role==='heart'&&site.zone==='cauter';
const demos={
 visit:{url:'../cauter-visit/?rev=salvage-1&approved-ai-satin-1&ai-building-finish-1',label:'Cauter Grid Heart walkaround'},
 cockpit:{url:'../cauter-cockpit-test/?rev=orbit-resume-2-twin-bank-2-long-departure-1',label:'Cauter Grid Heart cockpit test'},
};

export function createCauterVisit({doc=document,actions,visit,cockpit,selected,cockpitSite=selected,visible,cleared=()=>false,cardOpen,fallbackFocus}){
 let session=null;
 let host=doc;
 // Foundation nests its map iframe above a separate dock. A modal inside that
 // iframe cannot cover the dock. Mount on the same-origin Foundation document.
 try {host=doc.defaultView.parent.document;}catch{}
 const eligible=(site)=>canVisitCauter(site,!!site&&visible(site));
 const resolve=path=>new URL(path,doc.baseURI).href;
 function updateCockpit(){cockpit.hidden=!eligible(cockpitSite());}
 function update(site){
  const available=eligible(site);
  updateCockpit();visit.hidden=!(available&&cleared(site));
  actions.classList.toggle('cauter-demo-actions',!visit.hidden);
 }
 function close(){
  if(!session)return false;
  const {dialog,frame,controller,button,style}=session;session=null;
  controller.abort();dialog.close();frame.remove();dialog.remove();style?.remove();
  const returnTo=!button.hidden&&(button===cockpit?eligible(cockpitSite()):cardOpen()&&eligible(selected()))?button:fallbackFocus;
  returnTo?.focus({preventScroll:true});
  return true;
 }
 function open(kind){
  if(session||!Object.hasOwn(demos,kind))return false;
  if(kind==='cockpit'?!eligible(cockpitSite()):!cardOpen()||!eligible(selected())||!cleared(selected()))return false;
  const demo=demos[kind],button=kind==='visit'?visit:cockpit;
  const dialog=host.createElement('dialog'),frame=host.createElement('iframe'),back=host.createElement('button'),icon=host.createElement('img');
  const controller=new AbortController(),signal=controller.signal;
  const style=host===doc?null:host.createElement('link');
  if(style){style.rel='stylesheet';style.href=resolve('./cauter-visit.css?rev=1');host.head.append(style);}
  session={dialog,frame,controller,button,style};
  dialog.className='cauter-visit';dialog.dataset.demo=kind;
  dialog.setAttribute('aria-label',demo.label);
  frame.title=demo.label;if(kind==='cockpit')frame.setAttribute('allow','autoplay');frame.src=resolve(demo.url);
  back.className='cauter-visit-back';back.type='button';back.setAttribute('aria-label','Back to map');back.autofocus=true;
  icon.src=resolve('../pilot/art/pilot-back-inactive.webp');icon.alt='';icon.draggable=false;
  back.append(icon);dialog.append(frame,back);
  function escape(event){if(event.key==='Escape'){event.preventDefault();event.stopImmediatePropagation();close();}}
  back.addEventListener('click',close,{signal});
  dialog.addEventListener('cancel',event=>{event.preventDefault();close();},{signal});
  host.defaultView.addEventListener('message',event=>{
   if(kind==='visit'&&event.source===frame.contentWindow&&event.origin===host.location.origin&&event.data?.type==='cauter-salvage-return')close();
  },{signal});
  host.addEventListener('keydown',escape,{capture:true,signal});
  frame.addEventListener('load',()=>{
   frame.contentDocument?.addEventListener('keydown',escape,{capture:true,signal});
   if(kind==='visit'&&eligible(selected())&&cleared(selected()))frame.contentWindow?.postMessage({type:'cauter-salvage-authorize'},host.location.origin);
  },{signal});
  host.body.append(dialog);dialog.showModal();back.focus({preventScroll:true});
  return true;
 }
 visit.addEventListener('click',()=>open('visit'));
 cockpit.addEventListener('click',()=>open('cockpit'));
 return {open,close,update,updateCockpit};
}
