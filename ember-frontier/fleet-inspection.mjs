// Read-only mesh inspection. Both March Skins and Fleet Control use this popup.
// One bounded native renderer is reused on quick reopen; no gameplay/save callbacks.
import {createFleetLive} from './fleet-gl/fleet-live.mjs?rev=inspection-orbit-v21&daytime-batch-v20&fleet-realism-v1';
import {proposal} from './fleet-catalog-proposal.mjs';
const allowed=new Set(proposal.map(row=>row[0]));
const TAU=2*Math.PI, wrap=(x,n)=>((x%n)+n)%n;
export const INITIAL_ORBIT={heading:0,elevation:56};
export function dragOrbit(orbit,dx,dy){
 return {heading:wrap(orbit.heading+dx*.015,TAU),elevation:wrap(orbit.elevation+dy*.42,360)};
}
let current=null,pool=null;
function acquire(){
 if(pool){clearTimeout(pool.timer);return pool;}
 const canvas=document.createElement('canvas');
 canvas.width=canvas.height=640;canvas.hidden=true;
 const renderer=createFleetLive(canvas,{inspection:true});
 if(!renderer)return {canvas,renderer:null};
 const entry={canvas,renderer,timer:null};
 pool=entry;
 // A cached context may also be lost while no dialog is attached.
 canvas.addEventListener('webglcontextlost',()=>release(entry,true));
 return entry;
}
function release(entry,broken=false){
 if(!entry?.renderer||pool!==entry)return;
 clearTimeout(entry.timer);
 if(broken){pool=null;entry.renderer.dispose();return;}
 // Keep only this one WebGL context alive during a browsing burst. Its native
 // mesh cache is itself bounded to five ships. Return memory when idle.
 entry.timer=setTimeout(()=>{if(pool===entry){pool=null;entry.renderer.dispose();}},45000);
 entry.timer?.unref?.();
}
export function openFleetInspection({id,name,source,state,portrait,opener}){
 if(!allowed.has(id))return false;
 current?.close();
 if(!document.querySelector('link[data-fleet-inspection]')){
  const sheet=document.createElement('link');sheet.rel='stylesheet';sheet.href=new URL('./fleet-inspection.css?rev=orbit-v21',import.meta.url);sheet.dataset.fleetInspection='true';document.head.append(sheet);
 }
 const box=document.createElement('dialog');
 box.className='fleet-inspection-dialog';box.setAttribute('aria-label','Inspect '+name);
 const mk=(tag,text,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e;};
 const title=mk('h2',name),info=mk('p',source+' · '+state,'fleet-inspection-info');
 const close=mk('button','×','fleet-inspection-close');close.type='button';close.setAttribute('aria-label','Close ship inspection');close.autofocus=true;
 const stage=mk('div',null,'fleet-inspection-stage');
 const still=portrait.cloneNode(true);still.className='fleet-inspection-still';still.alt=name+' rendered portrait';still.removeAttribute('aria-hidden');still.loading='eager';still.draggable=false;
 stage.append(still);
 const status=mk('p','Preparing 3D view…','fleet-inspection-status');status.setAttribute('role','status');
 box.append(title,close,info,stage,status);
 const motion=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
 let entry=null,canvas=null,raf=0,alive=true,from=0,drag=null,orbit={...INITIAL_ORBIT},resumeAt=0,paused=false,ready=false;
 const listeners=[];
 const listen=(node,type,fn)=>{node.addEventListener(type,fn);listeners.push([node,type,fn]);};
 const render=()=>entry?.renderer?.draw(id,orbit.heading,0,0,orbit.elevation);
 const stop=()=>{if(!alive)return;alive=false;cancelAnimationFrame(raf);for(const [n,k,f] of listeners)n.removeEventListener?.(k,f);if(canvas)canvas.remove();release(entry);if(current?.box===box)current=null;box.remove();if(opener?.isConnected)opener.focus({preventScroll:true});};
 close.onclick=()=>{box.close();stop();};box.addEventListener('close',stop);
 box.addEventListener('click',e=>{if(e.target===box){box.close();stop();}});
 current={box,close:()=>{box.close();stop();}};document.body.append(box);box.showModal();close.focus({preventScroll:true});
 function fallback(){if(!alive)return;cancelAnimationFrame(raf);ready=false;still.hidden=false;if(canvas){canvas.hidden=true;canvas.tabIndex=-1;}release(entry,true);status.textContent='Rendered portrait — native 3D is unavailable on this device.';}
 const setHint=()=>{if(!ready)return;status.textContent=motion?.matches?'Use your finger to rotate and view · Reduced motion':'Use your finger to rotate and view';};
 function frame(t){
  if(!alive||!ready)return;
  if(!paused&&!motion?.matches&&!drag&&!document.hidden&&t>=resumeAt){
   if(!from||t-from>=32){
    if(from)orbit.heading=wrap(orbit.heading+(Math.min(100,t-from)/1000)*Math.PI/7,TAU);
    from=t;if(!render()){fallback();return;}
   }
  }else from=0;
  raf=requestAnimationFrame(frame);
 }
 function move(dx,dy){orbit=dragOrbit(orbit,dx,dy);from=0;if(!render())fallback();}
 function gesturePause(){resumeAt=performance.now()+1600;from=0;}
 try{
  entry=acquire();canvas=entry.canvas;canvas.hidden=true;canvas.tabIndex=-1;
  canvas.setAttribute('aria-label','Native 3D model of '+name+'. Use arrow keys to rotate; Space pauses or resumes automatic rotation.');
  canvas.setAttribute('aria-keyshortcuts','ArrowLeft ArrowRight ArrowUp ArrowDown Space');
  stage.append(canvas);
  if(!entry.renderer){fallback();return true;}
  listen(canvas,'pointerdown',e=>{if(!ready||drag||e.button>0)return;e.preventDefault?.();paused=false;drag={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture?.(e.pointerId);gesturePause();});
  listen(canvas,'pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;e.preventDefault?.();move(e.clientX-drag.x,e.clientY-drag.y);drag.x=e.clientX;drag.y=e.clientY;});
  for(const type of ['pointerup','pointercancel','lostpointercapture'])listen(canvas,type,e=>{if(!drag||drag.id!==e.pointerId)return;drag=null;gesturePause();});
  listen(canvas,'keydown',e=>{
   if(!ready)return;
   const steps={ArrowLeft:[-18,0],ArrowRight:[18,0],ArrowUp:[0,-22],ArrowDown:[0,22]};
   if(steps[e.key]){e.preventDefault();gesturePause();move(...steps[e.key]);}
   else if(e.key===' '||e.key==='Spacebar'){e.preventDefault();paused=!paused;from=0;status.textContent=paused?'Rotation paused · use your finger to rotate and view':'Use your finger to rotate and view';}
  });
  listen(canvas,'webglcontextlost',fallback);
  if(motion?.addEventListener)listen(motion,'change',()=>{from=0;setHint();});
  entry.renderer.prepare(id).then(ok=>{
   if(!alive)return;
   if(!ok||!render()){fallback();return;}
   // Reveal only after the CURRENT requested hull has drawn, so cached prior
   // hulls and loading frames can never flash in the new inspection.
   ready=true;canvas.tabIndex=0;canvas.hidden=false;still.hidden=true;setHint();raf=requestAnimationFrame(frame);
  }).catch(fallback);
 }catch{fallback();}
 return true;
}
