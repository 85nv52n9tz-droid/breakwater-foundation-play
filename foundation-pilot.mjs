const entry=document.getElementById('pilot-entry'),shell=document.getElementById('pilot-shell'),world=document.getElementById('world');
if(entry&&shell){
 let frame=null,route=0,state='cold',timer=0,observation,scheduled=false,openRequested=false;
 const landing=Object.assign(document.createElement('div'),{className:'pilot-landing'});
 const heading=Object.assign(document.createElement('h2'),{textContent:'Flight Division'});
 const back=Object.assign(document.createElement('button'),{type:'button',textContent:'Back'});
 const retry=Object.assign(document.createElement('button'),{type:'button',textContent:'Retry Flight Division',hidden:true});
 const notice=Object.assign(document.createElement('p'),{role:'status',hidden:true});
 landing.append(back,heading,retry,notice);shell.append(landing);
 back.addEventListener('click',()=>shell.close());
 retry.addEventListener('click',()=>warm(true));
 function reveal(next){
  state=next;landing.hidden=next==='ready';retry.hidden=next!=='failed';notice.hidden=next!=='failed';
  notice.textContent=next==='failed'?'The roster couldn’t open. You can retry or go back.':'';
  if(frame)frame.hidden=next!=='ready';
 }
 function fail(candidate){
  if(candidate!==frame||state!=='pending')return;
  clearTimeout(timer);reveal('failed');candidate.remove();frame=null;
  if(openRequested)showPilot();
  else if(shell.open)retry.focus({preventScroll:true});
 }
 function warm(force=false){
  if(state==='pending'||state==='ready'||(state==='failed'&&!force))return;
  retry.hidden=true;frame=Object.assign(document.createElement('iframe'),{title:'Pilot dossiers',hidden:true});
  const candidate=frame;reveal('pending');
  frame.addEventListener('error',()=>fail(candidate),{once:true});
  frame.addEventListener('load',()=>syncInput(candidate.contentDocument),{once:true});
  frame.src='./pilot/?rev=flight-division-direct-2-final-brass-v4-crisp-1-native-labels-1-touch-1-appointment-1';shell.append(frame);
  timer=setTimeout(()=>fail(candidate),15000);
 }
 function showPilot(){
  openRequested=false;entry.removeAttribute('aria-busy');
  if(shell.open)return;
  shell.showModal();
  if(state==='ready'){syncInput(frame.contentDocument);frame.focus({preventScroll:true});}
  else retry.focus({preventScroll:true});
 }
 function openPilot(){
  if(shell.open||openRequested)return;
  ++route;
  if(state==='ready'||state==='failed'){showPilot();return;}
  openRequested=true;entry.setAttribute('aria-busy','true');
  warm();
 }
 function cancelPendingPilot(){
  if(!openRequested)return;
  openRequested=false;entry.removeAttribute('aria-busy');
 }
 function backgroundWarm(){
  if(scheduled||state!=='cold'||world?.contentDocument?.body?.dataset.ready!=='true')return;
  observation?.disconnect();
  // Unknown, reduced-data and slow connections use only targeted user intent.
  const network=navigator.connection;
  if(!network||network.saveData||network.effectiveType!=='4g')return;
  scheduled=true;
  const go=()=>{scheduled=false;if(!document.hidden&&!entry.hidden&&document.getElementById('game')?.dataset.screen==='map')warm();};
  if(typeof requestIdleCallback==='function')requestIdleCallback(go);
  else setTimeout(go,220);
 }
 function observeMap(){
  const body=world?.contentDocument?.body;
  if(!body)return;
  observation?.disconnect();
  if(body.dataset.ready==='true'){backgroundWarm();return;}
  observation=new MutationObserver(backgroundWarm);observation.observe(body,{attributes:true,attributeFilter:['data-ready']});
 }
 world?.addEventListener('load',observeMap);observeMap();
 function syncInput(doc){if(doc&&document.documentElement.dataset.inputMode)doc.documentElement.dataset.inputMode=document.documentElement.dataset.inputMode;}
 function showCosmetics(kind,input){
  const w=world?.contentWindow;
  if(w){if(input)w.document.documentElement.dataset.inputMode=input;else syncInput(w.document);w.dispatchEvent(new w.CustomEvent('foundation-cosmetics',{detail:kind}));}
 }
 entry.addEventListener('click',openPilot);
 entry.addEventListener('pointerdown',()=>warm(),{passive:true});
 entry.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')warm();},{passive:true});
 entry.addEventListener('focus',()=>{if(document.documentElement.dataset.inputMode!=='pointer')warm();});

 shell.addEventListener('close',()=>{if(!shell.open&&!entry.hidden&&document.documentElement.dataset.inputMode!=='pointer')entry.focus({preventScroll:true});});
 window.addEventListener('message',e=>{
  if(e.origin!==location.origin)return;
  if(e.source===world?.contentWindow){
   if(e.data?.type==='foundation-cosmetics-open'){cancelPendingPilot();entry.hidden=true;return;}
   if(e.data?.type==='foundation-cosmetics-close'){entry.hidden=false;return;}
   if(e.data?.type==='foundation-cosmetics-back'){entry.hidden=false;openPilot();return;}
   return;
  }
  if(e.source!==frame?.contentWindow)return;
  if(e.data?.type==='vice-pilot-ready'&&state==='pending'){
   clearTimeout(timer);reveal('ready');syncInput(frame.contentDocument);
   if(openRequested&&document.getElementById('game')?.dataset.screen==='map'&&!entry.hidden)showPilot();
   else cancelPendingPilot();
   return;
  }
  if(e.data?.type==='vice-pilot-unavailable'){fail(frame);return;}
  if(!shell.open||state!=='ready')return;
  if(e.data?.type==='vice-pilot-return'){shell.close();return;}
  const kind=e.data?.kind;
  if(e.data?.type!=='vice-pilot-cosmetic'||!['hangar','district','march'].includes(kind))return;
  const serial=++route,input=frame.contentDocument?.documentElement.dataset.inputMode;
  if(input)document.documentElement.dataset.inputMode=input;
  shell.close();
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
   if(serial!==route)return;
   window.BreakwaterMapShell?.field();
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
 document.addEventListener('keydown',e=>{if(e.key==='Escape')cancelPendingPilot();});
 entry.disabled=false;
}
