/* Mounted only by the existing #hangar route. No save, fleet or HQ APIs are called. */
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
w.viceMountBreakwaterHangar=function(mount,options={}){
 if(!mount?.appendChild)throw new TypeError('A Ship Hangar container is required.');
 active.get(mount)?.();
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
  delayed(()=>{if(g===generation&&(!visible||film.currentTime<=before+.03))animatedFallback(phase==='docked');},1500);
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
