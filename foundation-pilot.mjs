const entry=document.getElementById('pilot-entry'),shell=document.getElementById('pilot-shell'),world=document.getElementById('world');
if(entry&&shell){
 let frame=null,route=0;
 function openPilot(){
  if(shell.open)return;
  frame??=Object.assign(document.createElement('iframe'),{title:'Pilot dossiers',src:'./pilot/?rev=foundation-pilot-latch-2'});
  if(!frame.isConnected)shell.replaceChildren(frame);
  shell.showModal();
  syncInput(frame.contentDocument);frame.addEventListener('load',()=>syncInput(frame.contentDocument),{once:true});
  frame.focus({preventScroll:true});
 }
 function syncInput(doc){if(doc&&document.documentElement.dataset.inputMode)doc.documentElement.dataset.inputMode=document.documentElement.dataset.inputMode;}
 function showCosmetics(kind,input){
  const w=world?.contentWindow;
  if(w){if(input)w.document.documentElement.dataset.inputMode=input;else syncInput(w.document);w.dispatchEvent(new w.CustomEvent('foundation-cosmetics',{detail:kind}));}
 }
 entry.addEventListener('click',openPilot);
 shell.addEventListener('close',()=>{if(!entry.hidden&&document.documentElement.dataset.inputMode!=='pointer')entry.focus({preventScroll:true});});
 window.addEventListener('message',e=>{
  if(e.origin!==location.origin)return;
  if(e.source===world?.contentWindow){
   if(e.data?.type==='foundation-cosmetics-open'){entry.hidden=true;return;}
   if(e.data?.type==='foundation-cosmetics-close'){entry.hidden=false;return;}
   if(e.data?.type==='foundation-cosmetics-back'){entry.hidden=false;openPilot();return;}
   return;
  }
  if(e.source!==frame?.contentWindow||!shell.open)return;
  if(e.data?.type==='vice-pilot-return'){shell.close();return;}
  const kind=e.data?.kind;
  if(e.data?.type!=='vice-pilot-cosmetic'||!['hangar','district','march'].includes(kind))return;
  const serial=++route,input=frame.contentDocument?.documentElement.dataset.inputMode;
  if(input)document.documentElement.dataset.inputMode=input;
  shell.close();
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
   if(serial!==route)return;
   if(kind!=='march'){showCosmetics(kind,input);return;}
   // Explicitly dismiss an older district/hangar view before opening Fleet Skins.
   showCosmetics('close',input);
   const map=world?.contentDocument,control=map?.getElementById('fleet-handle');
   if(!control||control.disabled)return;
   if(control.getAttribute('aria-expanded')!=='true')control.click();
   const skins=map.getElementById('fleet-skins');
   if(skins?.getAttribute('aria-pressed')!=='true')skins?.click();
   if(input!=='pointer')skins?.focus({preventScroll:true});
  }));
 });
 entry.disabled=false;
}
