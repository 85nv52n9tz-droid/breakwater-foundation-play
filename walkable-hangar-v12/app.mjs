import {newPassage,passage,across,hqCorridorAllowed,bayMove,baySelect,BAY_GATES,bayCanInspect} from './passage.mjs?rev=continuous-v23';
import {VISIT,initial,move,glance,view,select,wrap,clamp,gait,allowed} from './room.mjs?rev=hq-ship-bay-continuous3&approved-ai-satin-1&codex-hangars-v16';
import {INSPECTIONS} from './inspection.mjs?rev=hq-ship-bay-continuous3&approved-ai-satin-1&codex-v16';
import {openLiveTerminal,STATION_IDS} from './live-controls.mjs?v=23';

const $=s=>document.getElementById(s);
const root=$('walkaround'),look=$('look'),gate=$('gate'),thumb=$('thumb'),bearing=$('bearing'),foot=$('foot'),boundary=$('boundary'),aim=$('aim');
const enter=$('enter'),play=$('recorded'),intro=$('intro'),notice=$('load'),video=$('video'),replay=$('replay'),help=$('pause'),reset=$('home'),inspect=$('inspect');
const detail=$('detail'),stationTitle=$('stationTitle'),stationType=$('stationType'),stationCopy=$('stationCopy'),screens=$('screenKeys'),screenCopy=$('screenCopy'),resume=$('resume'),back=$('back');
const mockKeys=$('mockKeys'),mockOutput=$('mockOutput');
const reduced=matchMedia('(prefers-reduced-motion: reduce)'), keys=new Set();
const ambient=()=>!reduced.matches||$('allow-ambient').checked;
$('motion-option').hidden=!reduced.matches;
$('allow-ambient').addEventListener('change',()=>{dirty=true});
const known=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyQ','KeyE','Escape']);
let engine,state,frame,last=0,total=0,active=false,starting=false,started=false,unavailable=false,isReplay=false,selected=null,orientation=null;
const passageState=newPassage();let bayWarm=false,terminalDispose=null;
function mapWindow(){try{return window.parent.document.getElementById('world')?.contentWindow??null;}catch{return null;}}
function campaignBridge(){try{return mapWindow()?.FoundationEconomy??null;}catch{return null;}}
function marchBridge(){try{return mapWindow()?.FoundationMarchWorkshop??null;}catch{return null;}}
function stationUpgrade(kind){try{return window.parent.FoundationEconomyPanel?.open(kind)??false;}catch{return false;}}
function closeTerminal(){terminalDispose?.();terminalDispose=null;}

let walkId=null,lookId=null,lx=0,ly=0,tx=0,ty=0,bob=0,blocked=false,wake=0,lastRender=0,dirty=true,lookStroke=0;
function clean(){
 keys.clear();walkId=lookId=null;tx=ty=0;thumb.style.removeProperty('--mx');thumb.style.removeProperty('--my');
}
function chrome(show){
 help.hidden=thumb.hidden=foot.hidden=bearing.hidden=aim.hidden=!show;
 if(!show){inspect.hidden=true;boundary.textContent=''}
}
function gateOpen(){
 active=false;gate.hidden=false;detail.hidden=true;closeTerminal();clean();chrome(false);
 if(started&&!unavailable)enter.textContent='Keep walking';
}
function gateClose(){
 gate.hidden=true;detail.hidden=true;closeTerminal();look.inert=false;chrome(true);selected=null;orientation=null;active=true;dirty=true;
 look.focus({preventScroll:true});
}
function exitReplay(){
 replay.hidden=true;isReplay=false;video.pause();video.removeAttribute('src');video.load();
}
function supportFail(err){
 starting=false;unavailable=true;delete root.dataset.active;root.dataset.renderer='recorded';gateOpen();enter.hidden=true;
 play.textContent='Play earlier HQ reference recording';intro.textContent='This browser cannot open the walkable V16 3D room. An earlier HQ reference recording is still available.';
 const ship=campaignBridge()?.shipWorkshopView?.()?.defaultShip??'redwing-script';
 if(ship!=='redwing-script'&&!$('fallback-ship')){
  const figure=document.createElement('figure');figure.id='fallback-ship';figure.style.cssText='margin:5px 0 10px;display:grid;place-items:center;gap:4px';
  const image=document.createElement('img');image.src='../ember-frontier/assets/fleet/collection-native/'+(ship==='redwing-script'?'redwing-codex-v1':ship)+'.webp?fleet-ai-material-review-1&fleet-geometry-detail-1&satin-codex-v2&fleet-realism-v1';image.alt='Selected ship native rendered still';image.style.cssText='max-width:100%;max-height:130px;object-fit:contain';
  const label=document.createElement('figcaption');label.textContent=ship.replace(/^fleet-/,'').replaceAll('-',' ').replace(/\b\w/g,c=>c.toUpperCase())+' · selected ship (native still)';
  figure.append(image,label);intro.after(figure);play.textContent='Watch earlier reference HQ recording';
 }
 notice.textContent='';console.info('HQ Hangar 3D unavailable:',err?.message||err);
}
// Optional review overlay. Only the measured preview keeps a frame history.
const metered=new URLSearchParams(location.search).has('timings');
let meter,submitted=0,began=0,scale=1,trend=0;
if(metered){
 meter=document.createElement('output');
 meter.style.cssText='position:fixed;bottom:3px;left:50%;transform:translateX(-50%);z-index:500;background:#081418db;color:#b9f2e4;padding:4px 8px;font:12px monospace;white-space:nowrap;pointer-events:none';
 document.body.append(meter);window.frameHistory=[];
}
function measure(t){
 const delta=t-submitted;
 if(metered){
  const sample={ms:submitted?delta:0,at:performance.now()-began,room:passageState.room,x:state.x,y:state.y,door:passageState.door,clock:passageState.clock,...engine.stats(),width:$('scene').width,height:$('scene').height};
  const history=window.frameHistory;history.push(sample);if(history.length>3600)history.shift();
  meter.textContent=sample.room.toUpperCase()+'  '+Math.round(sample.ms)+' ms  '+sample.calls+' draws  '+Math.round(sample.triangles/1000)+'k tri  '+sample.width+'×'+sample.height;
 }
 if(submitted&&active&&!document.hidden){
  trend=delta>46?Math.max(0,trend)+1:delta<36?Math.min(0,trend)-1:0;
  if(trend>8||trend< -95){
   const next=clamp(scale+(trend>0?-.1:.05),.50,1);
   trend=0;if(next!==scale){scale=next;resize()}
  }
 }
 submitted=t;
}
function resize(){
 if(!engine||!started)return;
 const h=look.clientHeight||1,w=look.clientWidth||1,ratio=scale*Math.min(1.15,devicePixelRatio||1,860/h,900/w);
 engine.size(w,h,ratio);dirty=true;
}
new ResizeObserver(resize).observe(look);
async function start(){
 if(starting||unavailable)return;
 if(started){gateClose();return;}
 began=performance.now();starting=true;enter.disabled=true;notice.textContent='Preparing the HQ and Ship Hangar…';
 try{
  const {openHangar}=await import('./hangar-render.mjs?rev=hq-ship-bay-continuous3&approved-ai-satin-1&satin-codex-v2&fleet-realism-v1&codex-hangars-v16&curved-desk-v1&walkaround-v23');
  const canvas=$('scene');engine=await openHangar(canvas,{shipId:campaignBridge()?.shipWorkshopView?.()?.defaultShip??"redwing-script",motionEnabled:ambient});bayWarm=true;
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();supportFail(Error('Graphics context lost'));},{once:true});
  state=initial();starting=false;started=true;enter.disabled=false;notice.textContent='';
  root.dataset.renderer='native';root.dataset.active='';root.dataset.animations=String(engine.animations);resize();
  if(!isReplay)gateClose();last=performance.now();frame=requestAnimationFrame(tick);
 }catch(e){supportFail(e);}
}
function crossing(next){
 const bay=next==='bay';
 state.y=across(state.y,next);
 root.dataset.space=next;$('location-name').textContent=bay?'Ship Hangar':'HQ Hangar';
 closeTerminal();
 selected=null;orientation=null;dirty=true;
}
function motion(f,r,dt){
 if(passageState.room==='bay')return bayMove(state,f,r,dt,passageState.bayDoor);
 return move(state,f,r,dt,(x,y)=>hqCorridorAllowed(x,y,passageState.door)??allowed(x,y));
}
function resetPlace(){
 state=initial();if(passageState.room==='bay'){state.y=-8.79;state.gz=0;}
 bob=0;clean();dirty=true;look.focus();
}
function inspectionCard(id){
 closeTerminal();
 const note=detail.querySelector('.inspect-note');note.textContent='PREVIEW ONLY · NO GAME CHANGES';
 const card=INSPECTIONS[id];
 mockKeys.replaceChildren();
 mockOutput.replaceChildren();mockOutput.hidden=true;
 screenCopy.textContent=card.intro;
 terminalDispose=openLiveTerminal({id,host:mockKeys,api:campaignBridge(),fleet:marchBridge(),upgrade:stationUpgrade,caption:screenCopy,notice:note,onShip:id=>engine.setShip(id).catch(console.warn)});
 if(terminalDispose)return;
 for(const item of card.actions){
  const b=document.createElement('button');b.type='button';b.textContent=item.name;
  b.setAttribute('aria-pressed','false');
  b.addEventListener('click',()=>{
   const title=document.createElement('strong');title.textContent=item.label;
   mockOutput.replaceChildren(title,document.createTextNode(item.text));mockOutput.hidden=false;
   for(const k of mockKeys.children)k.setAttribute('aria-pressed',String(k===b));
  });
  mockKeys.append(b);
 }
}
function inspectActive(screenIndex=1){
 const x=selected;if(!x||!active)return;
 active=false;clean();chrome(false);look.inert=true;
 detail.hidden=false;resume.textContent=passageState.room==='bay'?'Back to ship bay':'Return to workshop';stationType.textContent=x.type;stationTitle.textContent=x.name;stationCopy.textContent=x.screens?
 'Three separate displays. Select one for live fleet, stations or HQ status.':x.caption;
 stationType.style.color=x.color;screens.replaceChildren();screens.hidden=!x.screens;
 detail.scrollTop=0;detail.dataset.station=x.id;
 if(x.screens){
  const choose=(st,b,lookAt=true)=>{
   for(const q of screens.children)q.setAttribute('aria-pressed',String(q===b));
   inspectionCard(st.name.toLowerCase());detail.dataset.screen=st.name.toLowerCase();
   if(lookAt){
    const hor=Math.hypot(st.at[0]-state.x,st.at[1]-state.y);
    orientation={a:Math.atan2(st.at[1]-state.y,st.at[0]-state.x),p:Math.atan2(st.at[2]-(VISIT.eye+state.gz),hor)};dirty=true;
   }
  };
  const i0=Number.isInteger(screenIndex)?screenIndex:1;
  x.screens.forEach((st,i)=>{
   const b=document.createElement('button');b.type='button';b.textContent=st.name;b.setAttribute('aria-pressed','false');
   b.addEventListener('click',()=>choose(st,b));screens.append(b);
   if(i===i0)choose(st,b,screenIndex!==1);
  });
  screens.children[i0]?.focus({preventScroll:true});
 }else{
  delete detail.dataset.screen;inspectionCard(x.id);mockKeys.querySelector('button')?.focus({preventScroll:true});
  const kind=STATION_IDS[x.id];if(kind&&campaignBridge())stationUpgrade(kind);
 }
}
function recalcLabel(){
 const target=passageState.room==='bay'?baySelect(state):select(state);
 if(target===selected&&!inspect.hidden)return;
 selected=target;inspect.hidden=!target;
 if(target)inspect.textContent=(STATION_IDS[target.id]&&campaignBridge()?'Upgrade ':'Inspect ')+target.name;
}
function tick(t){
 if(unavailable||!engine)return;
 const elapsed=clamp((t-last)*.001,0,3),dt=Math.min(.075,elapsed);last=t;
 if(!document.hidden&&!isReplay){
  let walked=0;
  if(active){
   const a=keys.has('KeyW')||keys.has('ArrowUp'),d=keys.has('KeyS')||keys.has('ArrowDown');
   const f=(a?1:0)-(d?1:0)-ty,side=(keys.has('KeyD')?1:0)-(keys.has('KeyA')?1:0)+tx;
   const turn=(keys.has('ArrowLeft')||keys.has('KeyQ')?1:0)-(keys.has('ArrowRight')?1:0);
   if(turn){glance(state,turn*dt*1.52,0);dirty=true;}
   if(Math.hypot(f,side)>.035){
    const len=motion(f,side,dt);walked=len;wake=t;dirty=true;
    const b=dt>.003&&len<.00065;
    if(b!==blocked)blocked=b;
   }else{
    if(blocked)blocked=false;
    if(t-wake<470){motion(0,0,dt);dirty=true;}
   }
   const dirs=['E','NE','N','NW','W','SW','S','SE'];
   const b0=bearing.querySelector('span'),dir=dirs[Math.round(state.yaw*4/Math.PI+8)%8];if(b0.textContent!==dir)b0.textContent=dir;
   const change=passage(passageState,state,dt,bayWarm,elapsed);
   if(change)crossing(change);
   const atAirlock=passageState.room==='hq'&&state.y>5.75&&Math.abs(state.x)<2.3;
   const hint=passageState.room==='bay'&&!passageState.sealed?'Step forward to clear the airlock'
    :atAirlock&&passageState.door>.05?'Walk through the open airlock'
    :blocked?'Passage ends here':'';
   if(boundary.textContent!==hint)boundary.textContent=hint;
   recalcLabel();
  }else if(orientation){
   const k=reduced.matches?1:1-Math.exp(-dt*13);const y=wrap(orientation.a-state.yaw),p=orientation.p-state.pitch;
   glance(state,y*k,p*k);dirty=true;
   if(Math.abs(y)+Math.abs(p)<.005||k===1)orientation=null;
  }
  if(!active&&passageState.cycling)passageState.clock+=elapsed;
  const amp=gait(bob,walked,dt,reduced.matches);
  if(amp!==bob){bob=amp;dirty=true;}
  if(ambient())total+=elapsed;
  const bayMotion=passageState.cycling;
  if(t-lastRender>30 && (dirty||bayMotion||ambient())){
   engine.paint(view(state,!reduced.matches,bob),total,passageState,state,bob);measure(t);dirty=false;lastRender=t;
  }
 }
 frame=requestAnimationFrame(tick);
}
function thumbInput(e){
 const b=thumb.getBoundingClientRect(),dx=e.clientX-b.x-b.width/2,dy=e.clientY-b.y-b.height/2,r=b.width*.28,l=Math.hypot(dx,dy);
 const a=clamp((l-3)/Math.max(1,r-3),0,1);
 tx=l?dx/l*a:0;ty=l?dy/l*a:0;
 thumb.style.setProperty('--mx',tx*r+'px');thumb.style.setProperty('--my',ty*r+'px');
}
thumb.addEventListener('pointerdown',e=>{if(!active||walkId!==null)return;e.preventDefault();walkId=e.pointerId;thumb.setPointerCapture(walkId);thumbInput(e)});
thumb.addEventListener('pointermove',e=>{if(e.pointerId===walkId)thumbInput(e)});
for(const n of ['pointerup','pointercancel','lostpointercapture'])thumb.addEventListener(n,e=>{if(e.pointerId===walkId){walkId=null;tx=ty=0;thumb.style.removeProperty('--mx');thumb.style.removeProperty('--my')}});
look.addEventListener('pointerdown',e=>{if(!active||lookId!==null||e.button!==0)return;e.preventDefault();lookId=e.pointerId;lookStroke=0;look.setPointerCapture(lookId);lx=e.clientX;ly=e.clientY});
look.addEventListener('pointermove',e=>{if(lookId!==e.pointerId||!active)return;lookStroke+=Math.hypot(e.clientX-lx,e.clientY-ly);glance(state,-(e.clientX-lx)*.0063,-(e.clientY-ly)*.0063);lx=e.clientX;ly=e.clientY;dirty=true});
look.addEventListener('pointerup',e=>{
 if(e.pointerId!==lookId||lookStroke>8||!selected)return;
 const r=look.getBoundingClientRect(),distance=at=>{
  const pos=engine.screenPoint(at,passageState.room==='bay');
  return pos?Math.hypot(e.clientX-r.left-pos[0],e.clientY-r.top-pos[1]):Infinity;
 };
 if(passageState.room==='bay'){
  let best=null,d=42;
  for(const bench of BAY_GATES.filter(n=>bayCanInspect(state,n))){const near=distance(bench.at);if(near<d){best=bench;d=near;}}
  if(best){selected=best;inspectActive();}
  return;
 }
 if(selected.screens){
  let hit=-1,best=34;
  selected.screens.forEach((st,i)=>{const d=distance(st.at);if(d<best){best=d;hit=i}});
  if(hit>=0)inspectActive(hit);
 }else if(distance(selected.at)<90)inspectActive();
});
for(const n of ['pointerup','pointercancel','lostpointercapture'])look.addEventListener(n,e=>{if(e.pointerId===lookId)lookId=null});
window.addEventListener('keydown',e=>{
 if(active&&known.has(e.code)){
  e.preventDefault();
  if(e.code==='Escape'){gateOpen();enter.focus();}
  else if(e.code==='KeyE'){if(!e.repeat)inspectActive();}
  else keys.add(e.code);
 }else if(!detail.hidden&&e.code==='Escape'){gateClose();e.preventDefault();}
 else if(!detail.hidden&&e.code==='Tab'){
  const buttons=[...detail.querySelectorAll('button')].filter(b=>!b.closest('[hidden]'));
  if(!buttons.length)return;
  if(e.shiftKey&&document.activeElement===buttons[0]){buttons.at(-1).focus();e.preventDefault();}
  else if(!e.shiftKey&&document.activeElement===buttons.at(-1)){buttons[0].focus();e.preventDefault();}
 }
});
window.addEventListener('keyup',e=>keys.delete(e.code));
reduced.addEventListener?.('change',()=>{if(reduced.matches)bob=0;$('motion-option').hidden=!reduced.matches;dirty=true});
document.addEventListener('selectstart',e=>e.preventDefault());
look.addEventListener('contextmenu',e=>e.preventDefault());
window.addEventListener('blur',clean);document.addEventListener('visibilitychange',()=>{if(document.hidden){clean();video.pause();}else dirty=true});
enter.addEventListener('click',start);help.addEventListener('click',()=>{gateOpen();enter.focus()});
reset.addEventListener('click',resetPlace);
inspect.addEventListener('click',inspectActive);resume.addEventListener('click',()=>{orientation=null;gateClose()});
play.addEventListener('click',()=>{gateOpen();replay.hidden=false;isReplay=true;video.src='../hq-hangar/hero.mp4';video.play().catch(()=>{});});
$('replay-back').addEventListener('click',()=>{exitReplay();(unavailable?play:enter).focus()});
back.addEventListener('click',()=>{
 if(window.parent!==window){
  try{if(window.parent.location.origin===location.origin){window.parent.postMessage({type:'hq-workshop-walkaround-back'},location.origin);return;}}catch{}
 }
 if(isReplay){exitReplay();gateOpen();return;}
 if(!detail.hidden){gateClose();return;}
 if(active){gateOpen();enter.focus();return;}
 if(started){resetPlace();gateOpen();}
});

const toMap=$('return-map');
toMap.addEventListener('click',e=>{
 clean();
 if(window.parent!==window){try{if(window.parent.location.origin===location.origin){e.preventDefault();window.parent.postMessage({type:'hq-workshop-walkaround-back'},location.origin);return;}}catch{}}
});
window.addEventListener('pageshow',e=>{
 if(!e.persisted)return;
 Object.assign(passageState,newPassage());resetPlace();
 root.dataset.space='hq';$('location-name').textContent='HQ Hangar';
 gateOpen();
});
