import {WALK,initial,step,glance,pose,clamp,deck} from './walk.mjs?rev=gait-2';
import {renderScene,renderCompat,walkCamera,projection} from './scene.mjs?rev=salvage-models-2';
import {salvageMesh} from './salvage-mesh.mjs';

import {items,ship,readInventory,collect,within} from './salvage.mjs';
const $=s=>document.getElementById(s);
const root=$('walkaround'),look=$('look'),gate=$('gate'),thumb=$('thumb'),bearing=$('bearing'),foot=$('foot'),boundary=$('boundary');
const enter=$('enter'),play=$('recorded'),intro=$('intro'),notice=$('load'),video=$('video'),replay=$('replay'),help=$('pause'),reset=$('home');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let canvas=$('scene'),engine,state,hm,active=false,starting=false,started=false,unavailable=false,isReplay=false,needsPaint=true;
const inv=$('inventory'),inspect=$('inspect'),panel=$('salvage-panel'),take=$('salvage-take'),panelClose=$('salvage-close'),hud=$('salvage-hud'),markers=$('salvage-markers'),departure=$('departure');
let authorized=false;
function sceneMarkers(){
 const local=readInventory(localStorage);
 try{const view=window.parent.document.getElementById('world')?.contentWindow?.FoundationEconomy?.shipWorkshopView?.();return [...new Set([...local,...Object.keys(view?.cauterReceipts??{}).filter(id=>items.some(i=>i.id===id))])]}catch{return local}
}
let held=sceneMarkers(),target=null,inspectItem=null,leaving=0;
const tags=[...items,ship].map(item=>{const el=document.createElement('span');el.className='salvage-marker';el.textContent=item.name;el.hidden=true;markers.append(el);return [item,el];});
function candidates(){return [...items.filter(i=>!held.includes(i.id)),ship];}
function refreshHud(cam){
 target=candidates().filter(i=>within(state,i)).sort((a,b)=>Math.hypot(a.x-state.x,a.y-state.y)-Math.hypot(b.x-state.x,b.y-state.y))[0];
 inspect.hidden=!target;inspect.textContent=target===ship?'Board Redwing':target?'Inspect '+target.name:'Inspect';
 for(const [i,el] of tags){
  const [x,y,z,w]=projection(cam.vp,[i.x,i.y,deck(hm,i.x,i.y)+(i===ship?2.2:.8)]);
  el.hidden=held.includes(i.id)||w<=0||z>1||x<.06||x>.94||y<.13||y>.76;
  if(!el.hidden){el.style.left=(x*100)+'%';el.style.top=(y*100)+'%';}
 }
}
function openPanel(item){
 if(!active)return;
 inspectItem=item;active=false;clean();panel.hidden=false;markers.hidden=true;
 $('salvage-title').textContent=item?.name??'Recovered site markers';
 $('salvage-copy').textContent=item?.hint??(held.length+' / '+items.length+' recovered at this site. Spendable components are in the shared Field Locker.');
 take.hidden=!item;take.textContent=item===ship?'Depart for map':'Collect';
 (item?take:panelClose).focus();
}
function closePanel(){panel.hidden=true;markers.hidden=false;active=true;needsPaint=true;look.focus({preventScroll:true});}
function leave(){
 panel.hidden=true;hud.hidden=true;thumb.hidden=foot.hidden=bearing.hidden=help.hidden=true;markers.hidden=true;
 departure.hidden=false;leaving=performance.now();
}
take.addEventListener('click',()=>{
 if(!inspectItem||!within(state,inspectItem))return;
 if(inspectItem===ship){leave();return;}
 if(collect(localStorage,inspectItem.id)){held=sceneMarkers();const p=pose(state,false);engine.paint(hideCollected(walkCamera(p.eye,p.aim,canvas.width/canvas.height)));$('salvage-copy').textContent=inspectItem.name+' secured. It is sent to the shared Field Locker.';take.hidden=true;panelClose.focus();
 try{const bridge=window.parent.document.getElementById('world')?.contentWindow?.FoundationEconomy;
  Promise.resolve(bridge?.shipWorkshopAction?.({action:'import-cauter'})).then(r=>{if(r?.pending?.length)$('salvage-copy').textContent='Find secured; workshop capacity is full. Clear a slot to transfer it.';}).catch(()=>{});
 }catch{}
 }
 else $('salvage-copy').textContent='Inventory could not be saved. Try again before departing.';
});
inv.addEventListener('click',()=>openPanel(null));
inspect.addEventListener('click',()=>{if(target&&within(state,target))openPanel(target)});
panelClose.addEventListener('click',closePanel);
let itemRanges=[];
const hideCollected=cam=>{cam.hideRanges=itemRanges.filter(r=>held.includes(r.id));return cam;};
let prev=0,bob=0,draws=0,walkId=null,lookId=null,lx=0,ly=0,tx=0,ty=0,blocked=false,walkSince=0;
const keys=new Set(),recognized=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyQ','KeyE','Escape']);
function clean(){
 keys.clear();walkId=lookId=null;tx=ty=0;thumb.style.removeProperty('--mx');thumb.style.removeProperty('--my');
}
function clearReplay(){
 video.pause();video.removeAttribute('src');video.load();replay.hidden=true;isReplay=false;
}
function gateOpen(){
 active=false;hud.hidden=markers.hidden=true;gate.hidden=false;clean();help.hidden=true;thumb.hidden=foot.hidden=bearing.hidden=true;
 if(started&&!unavailable)enter.textContent='Keep walking';
}
function gateClose(){
 gate.hidden=true;help.hidden=thumb.hidden=foot.hidden=bearing.hidden=false;
 active=true;hud.hidden=markers.hidden=false;needsPaint=true;try{look.focus({preventScroll:true})}catch{}
}
function freshCanvas(){
 const old=canvas;canvas=document.createElement('canvas');canvas.id='scene';canvas.setAttribute('aria-label','First-person view of a fictional Citadel');old.replaceWith(canvas);
}
function reject(e){
 starting=false;unavailable=true;delete root.dataset.active;root.dataset.renderer='recorded';clean();gateOpen();
 enter.hidden=true;play.textContent='Play recorded visit';intro.textContent='Live 3D is unavailable in this browser. You can still watch the same site from ground level.';
 notice.textContent='';if(e)console.info('Walkaround 3D unavailable:',e?.message||e);
}
function resize(){
 const w=look.clientWidth||1,h=look.clientHeight||1,dpr=Math.min(1.60,window.devicePixelRatio||1,920/w,1020/h);
 const W=Math.max(2,Math.floor(w*dpr)),H=Math.max(2,Math.floor(h*dpr));
 if(canvas.width!==W || canvas.height!==H){canvas.width=W;canvas.height=H;needsPaint=true;}
}
let ro=new ResizeObserver(resize);ro.observe(look);
function wireLost(){
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();reject(Error('Graphics context lost'))},{once:true});
}
async function unpack(){
 const response=await fetch(new URL('./world.f32.gz?rev=cauter-environment-1&ai-building-finish-1',import.meta.url));
 if(!response.ok)throw Error('Site geometry did not load');
 const received=await response.arrayBuffer();
 // These bytes may already be transparently unwrapped by a host's content-encoding rule.
 if(received.byteLength===29293968)return received;
 const magic=new Uint8Array(received,0,2);
 if(magic[0]!==31||magic[1]!==139||!('DecompressionStream' in globalThis))
  throw Error('Compressed 3D data not supported');
 const b=await new Response(new Blob([received]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
 if(b.byteLength!==29293968)throw Error('Incomplete detail-pass site geometry');
 return b;
}
async function start(){
 if(!authorized||starting||unavailable)return;
 if(started){gateClose();return;}
 starting=true;enter.disabled=true;notice.textContent='Loading the 3D site…';
 try{
  try{engine=renderScene(canvas)}
  catch(e){freshCanvas();engine=renderCompat(canvas);console.info('Using compatibility 3D',e?.message||e);}
  const [b,r]=await Promise.all([unpack(),fetch(new URL('./deck.json',import.meta.url))]);
  if(!r.ok)throw Error('Deck height map did not load');
  hm=await r.json();if(!Array.isArray(hm?.data)||hm.data.length!==hm.w*hm.h)throw Error('Deck height data incomplete');
  const response=await fetch(new URL('./redwing.f32.gz?rev=approved-ai-satin-1',import.meta.url));
  if(!response.ok)throw Error('Redwing geometry did not load');
  const raw=new Uint8Array(await response.arrayBuffer());
  const wing=new Uint8Array(raw[0]===31&&raw[1]===139?await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():raw);
  let offset=b.byteLength+wing.length;const chunks=[];
  itemRanges=items.map(item=>{
   const mesh=salvageMesh(item,deck(hm,item.x,item.y));chunks.push([offset,new Uint8Array(mesh.buffer)]);
   const result={id:item.id,first:offset/44,count:mesh.length/11};offset+=mesh.byteLength;return result;
  });
  const whole=new Uint8Array(offset);
  whole.set(new Uint8Array(b));whole.set(wing,b.byteLength);
  for(const [at,chunk] of chunks)whole.set(chunk,at);
  engine.load(whole.buffer);
  state=initial(hm);resize();
  wireLost();
  root.dataset.renderer=engine.kind;root.dataset.active='';active=started=true;starting=false;
  notice.textContent='';enter.disabled=false;if(isReplay)gateOpen();else gateClose();prev=performance.now();requestAnimationFrame(tick);
 }catch(e){reject(e);}
}
function tick(time){
 if(!started||unavailable)return;
 const dt=clamp((time-prev)*.001,0,.075);prev=time;
 if(leaving){
  const t=clamp((time-leaving)/3600,0,1), eased=t*t*(3-2*t), e=[ship.x-1-eased*49,ship.y-eased*18,deck(hm,ship.x,ship.y)+1.55+eased*19];
  if(!reduced.matches||t===0)engine.paint(hideCollected(walkCamera(e,[e[0]-23,e[1]-8,e[2]+1.5-5*t],canvas.width/canvas.height,64)));
  if(t>=1||reduced.matches&&time-leaving>700){parent.postMessage({type:'cauter-salvage-return'},location.origin);if(window===parent)location.href='../#map';return;}
 }
 if(active){
  let moved=0;
  const a=keys.has('KeyW')||keys.has('ArrowUp'),d=keys.has('KeyS')||keys.has('ArrowDown');
  const f=(a?1:0)-(d?1:0)-ty,side=(keys.has('KeyD')?1:0)-(keys.has('KeyA')?1:0)+tx;
  const turn=(keys.has('ArrowLeft')||keys.has('KeyQ')?1:0)-(keys.has('ArrowRight')||keys.has('KeyE')?1:0);
  if(turn){glance(state,turn*dt*1.48,0);needsPaint=true;}
  if(Math.hypot(f,side)>.035){
   const dist=step(state,f,side,dt,hm);moved=dist;walkSince=time;needsPaint=true;
   const nowBlocked=(dt>.002 && dist<.00065);
   if(nowBlocked!==blocked){blocked=nowBlocked;boundary.textContent=blocked?'End of this walkway':'';}
  } else {
   if(blocked){boundary.textContent='';blocked=false;}
   if(time-walkSince<440){step(state,0,0,dt,hm);needsPaint=true;}
  }
  const intensity=dt>0?clamp(moved/dt/WALK.speed,0,1):0;
  const nextBob=bob+(intensity-bob)*(1-Math.exp(-dt*(intensity>bob?11:8)));
  if(Math.abs(nextBob-bob)>.0001||bob!==0&&nextBob<.002){bob=nextBob<.002?0:nextBob;needsPaint=true;}
  if(needsPaint&&canvas.width>1){
   const p=pose(state,!reduced.matches,bob);const cam=walkCamera(p.eye,p.aim,canvas.width/canvas.height);engine.paint(hideCollected(cam));refreshHud(cam);
   needsPaint=false;draws++;
   // Heading updates only on change. Screen reader focus is not interrupted.
   const dirs=['E','NE','N','NW','W','SW','S','SE'];const i=Math.round(state.yaw*4/Math.PI+8)%8;
   const e=bearing.querySelector('span');if(e.textContent!==dirs[i])e.textContent=dirs[i];
  }
 }
 requestAnimationFrame(tick);
}
function onThumb(e){
 const r=thumb.getBoundingClientRect(),dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2),rad=r.width*.28,dist=Math.hypot(dx,dy);
 const amp=clamp((dist-3)/Math.max(1,rad-3),0,1);
 tx=dist?dx/dist*amp:0;ty=dist?dy/dist*amp:0;
 thumb.style.setProperty('--mx',tx*rad+'px');thumb.style.setProperty('--my',ty*rad+'px');
}
thumb.addEventListener('pointerdown',e=>{if(!active||walkId!==null)return;e.preventDefault();walkId=e.pointerId;thumb.setPointerCapture(walkId);onThumb(e);});
thumb.addEventListener('pointermove',e=>{if(e.pointerId===walkId)onThumb(e)});
for(const n of ['pointerup','pointercancel','lostpointercapture'])thumb.addEventListener(n,e=>{if(e.pointerId===walkId){walkId=null;tx=ty=0;thumb.style.removeProperty('--mx');thumb.style.removeProperty('--my');}});
look.addEventListener('pointerdown',e=>{
 if(!active||lookId!==null||e.button!==0)return;e.preventDefault();lookId=e.pointerId;look.setPointerCapture(lookId);lx=e.clientX;ly=e.clientY;
});
look.addEventListener('pointermove',e=>{
 if(lookId!==e.pointerId||!active)return;
 glance(state,-(e.clientX-lx)*.0060,-(e.clientY-ly)*.0060);lx=e.clientX;ly=e.clientY;needsPaint=true;
});
for(const n of ['pointerup','pointercancel','lostpointercapture'])look.addEventListener(n,e=>{if(e.pointerId===lookId)lookId=null});
window.addEventListener('keydown',e=>{if(active&&recognized.has(e.code)){e.preventDefault();if(e.code==='Escape'){gateOpen();enter.focus();}else keys.add(e.code);}});
window.addEventListener('keyup',e=>keys.delete(e.code));
window.addEventListener('blur',clean);document.addEventListener('visibilitychange',()=>{if(document.hidden)clean()});
enter.addEventListener('click',start);help.addEventListener('click',()=>{gateOpen();enter.focus()});
reset.addEventListener('click',()=>{if(!state)return;state=initial(hm);bob=0;clean();needsPaint=true;look.focus()});
play.addEventListener('click',()=>{gateOpen();replay.hidden=false;isReplay=true;video.src='./ground-visit.mp4';video.play().catch(()=>{});});
$('back').addEventListener('click',()=>{clearReplay();(unavailable?play:enter).focus()});

// Only the same-origin map that owns the cleared-site check may open the salvage loop.
const allowLaunch=event=>{
 if(event.origin!==location.origin||event.data?.type!=='cauter-salvage-authorize'||window===parent)return;
 const mapFrame=parent.document.querySelector('#world');
 const issuer=mapFrame?.contentWindow??parent;
 if(event.source!==issuer)return;
 authorized=true;enter.disabled=false;play.disabled=false;notice.textContent='';
 window.removeEventListener('message',allowLaunch);
};
enter.disabled=true;play.disabled=true;
notice.textContent='Open Visit from the map after defeating Cauter.';
window.addEventListener('message',allowLaunch);
