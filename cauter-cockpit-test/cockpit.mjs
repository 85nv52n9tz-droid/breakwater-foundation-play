import {flight,clamp,direction,pulseControl} from './flight.mjs?rev=long-departure-1';
import {pose,recordedPose,projection,renderScene} from './scene.mjs?rev=bank-1';
import {pulseOverlay} from './pulse-art.mjs';
const $=s=>document.querySelector(s),root=$('#cockpit'),world=$('#world'),fx=$('#effects'),fallback=$('#fallback'),poster=$('#outside'),stick=$('#stick'),grip=$('#grip'),target=$('#scope'),panel=$('#complete');
const q=matchMedia('(prefers-reduced-motion: reduce)');world.width=fx.width=540;world.height=fx.height=960;
const c=fx.getContext('2d');let instance=flight(0),renderer=null,ready=false,pausedByRequest=false,pointer=null,lastTick=null,lastUi='',loop=0,gripArt=null,priorResult='',signal='';
let reduceCamera=q.matches,videoAttempt=0,mediaTime=-1,mediaStall=0,retryNeeded=false;
let previousMode='',departureSince=null,departureDuration=0;
let aimPoint=[0,-.55,19.78],shootFrom=[.516,.71],resetBearing=0,held=null,rate=1,keyHeld=null;
const input=pulseControl();
const data=new URL('./hardware.json?rev=twin-bank-1',import.meta.url);
const units=(k,v)=>root.style.setProperty(k,String(v*100)+'%');
function xy(prefix,p){if(!Array.isArray(p)||p.length!==2||p.some(x=>typeof x!=='number'))return;units('--'+prefix+'-x',p[0]);units('--'+prefix+'-y',p[1]);}
const instrument={
 shield:['#shield-dial',[73,827,35]],hull:['#hull-dial',[138,865,32]],blue:['#blue-dial',[220,841,31]],red:['#red-dial',[322,841,31]],orbit:['#clock-dial',[272,808,14]]
};
const controlImg=$('#native-control');
let geo=[205,811,378,958];
function locate(){
 for(const [key,[selector,[x,y,r]]] of Object.entries(instrument)){
  const e=$(selector);e.style.left=x/540*100+'%';e.style.top=y/960*100+'%';e.style.width=r*2/540*100+'%';
 }
 const [x,y,X,Y]=geo;
 Object.assign(controlImg.style,{left:x/540*100+'%',top:y/960*100+'%',width:(X-x)/540*100+'%',height:(Y-y)/960*100+'%'});
}
locate();
let artReady=false;
function gripFrame(tag){
 if(!artReady)return;
 const url='./control-'+tag+'.webp?rev=twin-bank-1';
 if(!controlImg.src.endsWith(url.slice(1)))controlImg.src=url;
}
async function hardware(){
 const pre=new Image();
 pre.addEventListener('load',()=>{artReady=true;controlImg.hidden=false;controlImg.src='./control-N.webp?rev=twin-bank-1';
  for(const d of ['L','R','U','D'])for(let k=1;k<=4;k++)(new Image()).src='./control-'+d+k+'.webp?rev=twin-bank-1';
 });
 pre.src='./control-N.webp?rev=twin-bank-1';
 try{const r=await fetch(data);if(!r.ok)return;const h=await r.json();const p=h.anchors||h;
  if(Array.isArray(h.stickRegion)&&h.stickRegion.length===4)geo=h.stickRegion;
  if(h.dials)for(const d of h.dials){const key={Shield:'shield',Hull:'hull','Blue cells':'blue','Red cells':'red',Orbit:'orbit'}[d.name];if(key)instrument[key][1]=[d.x,d.y,d.r];}
  locate();
  if(Array.isArray(h.targetWorld)&&h.targetWorld.length===3)aimPoint=h.targetWorld;
  if(Array.isArray(h.shootFrom)&&h.shootFrom.length===2)shootFrom=h.shootFrom;
 }catch{}
}
hardware();
function cleared(){held=null;keyHeld=null;input.reset();stick.style.removeProperty('--gx');stick.style.removeProperty('--gy');gripFrame('N');}
function drawGrip(dx,dy){
 const length=Math.hypot(dx,dy),r=Math.min(23,stick.clientWidth*.28),f=length>r?r/length:1;
 stick.style.setProperty('--gx',dx*f+'px');stick.style.setProperty('--gy',dy*f+'px');
 const key=direction(dx,dy)||(Math.abs(dy)>3&&Math.abs(dy)>.88*Math.abs(dx)?(dy<0?'fast':'slow'):Math.abs(dx)>3?(dx<0?'light':'heavy'):null);
 gripFrame(key?({light:'L',heavy:'R',fast:'U',slow:'D'}[key]+Math.max(1,Math.min(4,Math.ceil(length/6)))):'N');
}
const value=(id,selector,v,max,postfix='')=>{const e=$(selector);$('#'+id).textContent=v+postfix;e.style.setProperty('--needle',(-112+224*v/max)+'deg');};
function label(s){
 const wait=s.ammo?Math.ceil(s.heavyWait*10)/10:0;const k=[s.mode,Math.ceil(s.remaining),s.hp,s.shield,s.hull,s.ammo,wait,s.label].join('|');if(k===lastUi)return;lastUi=k;
 root.dataset.mode=s.mode;$('#status').textContent=s.label;
 $('#hp').value=s.hp;$('#heart-number').textContent=s.hp+'%';
 value('elapsed','#clock-dial',Math.ceil(s.remaining),16,'s');
 value('shield-number','#shield-dial',s.shield,100);value('hull-number','#hull-dial',s.hull,100);value('ammo-number','#red-dial',s.ammo,3);
 const red=$('#red-dial'),heavy=!s.ammo?'SPENT':wait>0?wait.toFixed(1)+'s':'READY';
 $('#heavy-state').textContent=heavy;red.dataset.status=!s.ammo?'spent':wait?'cooling':'ready';
 if(wait>0)red.style.setProperty('--needle',String(112-224*clamp(wait/1.5))+'deg');
 $('#blue-dial').style.setProperty('--needle','112deg');
 $('#red-dial').setAttribute('aria-label',s.ammo+' heavy charges; '+(!s.ammo?'spent':wait?'ready in '+wait+' seconds':'ready'));$('#shield-dial').setAttribute('aria-label','Redwing shield '+s.shield+' percent');$('#hull-dial').setAttribute('aria-label','Redwing hull '+s.hull+' percent');
 $('#skip').hidden=s.mode!=='ready';
 if(s.mode==='done'&&priorResult!==s.result){priorResult=s.result;$('#card-title').textContent=s.result;$('#result').textContent='Trial only. No game progress changed.';panel.hidden=false;fallback.pause();$('#replay').focus({preventScroll:true});}
}
function projectile(s,where){
 const W=fx.width,H=fx.height,from=[shootFrom[0]*W,shootFrom[1]*H],at=[clamp(where[0])*W,clamp(where[1])*H];
 const result=pulseOverlay(c,s.shots,s.time,from,at,{reduced:q.matches});
 root.dataset.pulse=result.tone;
 root.style.setProperty('--pulse-glass',result.glass.toFixed(3));
}
function statusError(msg){signal=msg;$('#status').textContent=msg;}
const playButton=$('#play');
function offerOrbit(text){playButton.textContent=text;playButton.hidden=false;}
function checkVideo(){
 if(document.hidden||renderer||panel.hidden===false||reduceCamera||retryNeeded)return;
 retryNeeded=true;ready=false;offerOrbit('Resume orbit');statusError('Orbit paused · tap to resume');
}
async function activateVideo(){
 const attempt=++videoAttempt;
 // Kick the muted inline video synchronously on tap; Safari may deny autoplay inside an iframe.
 if(!fallback.getAttribute('src')){fallback.muted=true;fallback.defaultMuted=true;fallback.playsInline=true;fallback.src='./orbit.mp4';}
 else if(fallback.error)fallback.load();
 retryNeeded=false;mediaTime=-1;mediaStall=0;
 const watchdog=setTimeout(()=>{if(attempt===videoAttempt&&!ready)checkVideo();},1800);
 try{await fallback.play();if(attempt!==videoAttempt)return;
  fallback.classList.add('ready');playButton.hidden=true;ready=true;lastTick=null;
 }catch{if(attempt===videoAttempt)checkVideo();}
 finally{clearTimeout(watchdog);}
}
async function start(){
 if(reduceCamera){root.dataset.renderer='reduced';ready=true;offerOrbit('Start orbit');statusError('Reduced motion · tap Start orbit to fly');return;}
 playButton.hidden=true;ready=false;
 try{renderer=renderScene(world);const r=await fetch('./world.f32.gz');if(!r.ok)throw Error('Fixed world unavailable');let mesh=await r.arrayBuffer();
 const sig=new Uint8Array(mesh,0,Math.min(mesh.byteLength,2));if(sig[0]===31&&sig[1]===139)mesh=await new Response(new Blob([mesh]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
 renderer.load(mesh);instance.setNativeDeparture(true);renderer.paint(pose(0));world.classList.add('ready');root.dataset.renderer='webgl2';ready=true;lastTick=null;}
 catch(e){instance.setNativeDeparture(false);renderer=null;root.dataset.renderer='video';console.info('Cauter: using native-motion fallback:',e?.message||String(e));await activateVideo();}
}
world.addEventListener('webglcontextlost',e=>{e.preventDefault();instance.setNativeDeparture(false);renderer=null;world.classList.remove('ready');if(!reduceCamera){root.dataset.renderer='video';ready=false;activateVideo();}});
playButton.addEventListener('click',()=>{
 if(reduceCamera){reduceCamera=false;instance.action('restart');rate=1;lastUi='';lastTick=null;cleared();start();}
 else activateVideo();
});
fallback.addEventListener('error',checkVideo);
function display(t){
 loop=requestAnimationFrame(display);
 if(!ready||document.hidden||pausedByRequest)return;
 if(reduceCamera&&instance.snap().mode==='ready')return;
 if(lastTick!==null&&t-lastTick<32.7)return;
 const dt=lastTick===null?0:Math.min(.125,(t-lastTick)/1000);lastTick=t;
 const goal=held==='fast'?1.78:held==='slow'?.56:1;
 rate+=(goal-rate)*Math.min(1,dt*8);root.dataset.orbitRate=rate.toFixed(2);
 if(fallback.classList.contains('ready')){
  if(Math.abs(fallback.playbackRate-rate)>.025)fallback.playbackRate=rate;
  const now=fallback.currentTime;mediaStall=Math.abs(now-mediaTime)<.001&&!fallback.ended?mediaStall+dt:0;mediaTime=now;
  if(mediaStall>1.35){checkVideo();return;}
 }
 // On the fallback, the clip's real media clock is authoritative. No repeat lap.
 const fallbackBearing=fallback.classList.contains('ready')&&Number.isFinite(fallback.duration)&&fallback.duration>0?clamp(fallback.currentTime/fallback.duration):null;
 const s=instance.advance(dt,rate,fallbackBearing??undefined,input.axis()==='light');
 if(s.mode==='returning'){
  if(previousMode!=='returning'||departureSince===null){departureSince=s.time;departureDuration=Math.max(dt,s.end-s.time);}
 }else{departureSince=null;departureDuration=0;}
 previousMode=s.mode;
 const depart=departureSince===null?0:clamp((s.time-departureSince)/departureDuration);
 // The shot target is reprojected from its fixed world position on every bearing.
 const state=fallbackBearing!==null?recordedPose(fallbackBearing,0):pose(reduceCamera?resetBearing:s.phase,depart,rate,departureDuration);
 if(renderer&&s.mode!=='done')renderer.paint(state);
 const raw=projection(state.vp,aimPoint),hit=[clamp(raw[0],.06,.94),clamp(raw[1],.18,.72)];
 target.style.left=hit[0]*100+'%';target.style.top=hit[1]*100+'%';projectile(s,hit);label(s);
}
loop=requestAnimationFrame(display);start();
document.addEventListener('visibilitychange',()=>{lastTick=null;if(document.hidden){fallback.pause();pointer=null;cleared();}else if(fallback.classList.contains('ready')&&panel.hidden&&!reduceCamera){ready=false;activateVideo();}});
function command(action){if(!ready)return false;const ok=instance.action(action);label(instance.snap());return ok;}
function eventEnd(e){if(pointer?.id!==e.pointerId)return;pointer=null;cleared();}
stick.addEventListener('pointerdown',e=>{if(pointer||e.button!==0||!ready)return;e.preventDefault();
 pointer={id:e.pointerId,x:e.clientX,y:e.clientY};stick.setPointerCapture(e.pointerId);cleared();});
stick.addEventListener('pointermove',e=>{if(pointer?.id!==e.pointerId)return;const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y;
 drawGrip(dx,dy);const axis=direction(dx,dy);held=['fast','slow'].includes(axis)?axis:null;const d=input.update(axis);if(d)command(d);});
stick.addEventListener('pointerup',eventEnd);stick.addEventListener('pointercancel',eventEnd);stick.addEventListener('lostpointercapture',eventEnd);
stick.addEventListener('click',e=>{e.preventDefault();if(e.detail===0){statusError('Use arrow keys or open alternate controls');$('#keys button').focus();}});
document.addEventListener('keydown',e=>{
 const k={ArrowLeft:'light',ArrowRight:'heavy',ArrowUp:'fast',ArrowDown:'slow'}[e.key];if(!k||!panel.hidden||e.altKey||e.ctrlKey||e.metaKey)return;
 e.preventDefault();if(e.repeat)return;keyHeld=e.key;drawGrip(k==='light'?-24:k==='heavy'?24:0,k==='fast'?-24:k==='slow'?24:0);held=['fast','slow'].includes(k)?k:null;const d=input.update(k);if(d)command(d);});
document.addEventListener('keyup',e=>{if(keyHeld===e.key)cleared();});
window.addEventListener('blur',()=>{pointer=null;cleared();});
$('#keys').addEventListener('click',e=>{const b=e.target.closest('[data-command]');if(b)command(b.dataset.command);});
$('#skip').addEventListener('click',()=>command('normal'));
$('#replay').addEventListener('click',()=>{
 instance.action('restart');rate=1;lastTick=null;priorResult='';lastUi='';panel.hidden=true;cleared();if(fallback.classList.contains('ready')){fallback.currentTime=0;fallback.playbackRate=1;ready=false;activateVideo();}else if(reduceCamera)offerOrbit('Start orbit');
 label(instance.snap());stick.focus({preventScroll:true});
});
