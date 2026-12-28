import {citadelClass} from '../action-bonuses.mjs';
export const RIVET_BRIEFING_KEY='vice-frontier-rivet-briefing-seen-v1';
export const RECON_STANDBY_MS=1600;
export const RECON_FILMS=Object.freeze(Object.fromEntries([
 ['rivet-ward',2,'Rivet Ward'],
 ['northwest-shards',3,'Flint Shard Foundry'],
 ['north-watch',4,'Charred Watch Citadel'],
 ['basalt-shear',5,'Basalt Shear Foundry'],
 ['frostteeth-vault',6,'Frostteeth High Vault'],
 ['fallow-array',7,'Fallow Array Control Deck'],
 ['coalglass',8,'Coalglass Chain Engine House'],
 ['runoff-lock',9,'Runoff Lock Yard'],
 ['southwest-guard',10,'Gloam Engine Citadel']
].map(([id,n,title])=>[id,Object.freeze({id,n,title,src:'./story-media/recon-'+String(n).padStart(2,'0')+'-terminal.mp4'})])));
export const reconFilm=zone=>Object.hasOwn(RECON_FILMS,zone)?RECON_FILMS[zone]:null;
export const reconSeenKey=n=>n===2?RIVET_BRIEFING_KEY:'vice-frontier-recon-class-'+n+'-seen-v1';
export function reportBriefingId(report){
 if(report?.type!=='scout'||report.scout?.relayGuard)return null;
 // Derive from the archived scout's own district. Older reports stored a replay
 // value only for Rivet; the other actual Citadel scout records remain replayable.
 return reconFilm(report.districtId??report.scout?.replay)?.id??null;
}
export function shouldBriefRecon({zone,hq,first,charted,outcome,storage}){
 const film=reconFilm(zone);
 if(!film||citadelClass(zone)!==film.n||hq<2||!first||!charted||!outcome?.ok||outcome.type!=='scout')return false;
 try{return storage?.getItem(reconSeenKey(film.n))!=='1';}catch{return true;}
}
export function shouldBriefRivet(args){return args.zone==='rivet-ward'&&shouldBriefRecon(args);}
export function markReconSeen(zone,storage){const f=reconFilm(zone);if(f)try{storage?.setItem(reconSeenKey(f.n),'1');}catch{}}
export function rivetReviewEnabled(...locations){
 return locations.some(location=>{try{return new URL(location).searchParams.get('rivet-briefing')==='1';}catch{return false;}});
}
export function createRivetBriefing({document=globalThis.document,storage,onIdle=()=>{}}={}){
 let dialog,video,sound,playing,status,restore,heading,expand,notice,stage,autoReturn=false,timer=null,serial=0;
 const resetNotice=()=>{if(timer!==null)clearTimeout(timer);timer=null;notice?.remove();notice=null;};
 const notifyIdle=()=>queueMicrotask(onIdle);
 function showAudio(){sound.textContent=video.muted?'Sound off':'Sound on';sound.setAttribute('aria-pressed',String(!video.muted));}
 function play(){const own=serial;return Promise.resolve(video.play()).catch(async()=>{
  if(own!==serial||!dialog?.open)return;
  if(!video.muted){video.muted=true;showAudio();try{await video.play();return;}catch{}}
  if(!video.error){playing.textContent='Play';status.textContent='Tap Play to start this briefing.';}
 });}
 function fallback(){if(!dialog?.open)return;video.hidden=true;stage.hidden=true;playing.hidden=true;sound.hidden=true;expand.hidden=true;status.textContent='Video unavailable. Return to the map or read the archived Scout report in Mail.';}
 function build(){
  dialog=document.createElement('dialog');dialog.className='rivet-briefing recon-briefing';dialog.setAttribute('aria-labelledby','rivet-briefing-title');
  dialog.innerHTML=`<div class="recon-briefing__inner">
    <h2 id="rivet-briefing-title" class="recon-briefing__title"></h2>
    <div class="recon-briefing__screen"><video playsinline webkit-playsinline preload="auto"></video></div>
    <p class="recon-briefing__status" role="status"></p>
    <footer><button type="button" data-play>Pause</button><button type="button" data-audio>Sound off</button><button type="button" data-return autofocus>Return to map</button><button type="button" data-expand>Expand</button></footer>
  </div>`;
  document.body.append(dialog);
  video=dialog.querySelector('video');stage=dialog.querySelector('.recon-briefing__screen');heading=dialog.querySelector('h2');playing=dialog.querySelector('[data-play]');sound=dialog.querySelector('[data-audio]');status=dialog.querySelector('[role=status]');expand=dialog.querySelector('[data-expand]');
  playing.addEventListener('click',()=>{if(video.paused){if(video.ended)video.currentTime=0;status.textContent='';play();}else video.pause();});
  sound.addEventListener('click',()=>{video.muted=!video.muted;showAudio();if(video.paused&&!video.ended)play();});
  expand.addEventListener('click',()=>{try{if(video.requestFullscreen)Promise.resolve(video.requestFullscreen()).catch(()=>{});else video.webkitEnterFullscreen?.();}catch{}});
  dialog.querySelector('[data-return]').addEventListener('click',()=>dialog.close());
  video.addEventListener('ended',()=>{if(autoReturn&&dialog.open)dialog.close();});
  for(const type of ['pause','play','ended'])video.addEventListener(type,()=>{playing.textContent=video.ended?'Replay':video.paused?'Play':'Pause';});
  video.addEventListener('play',()=>{status.textContent='';});
  video.addEventListener('error',fallback);
  dialog.addEventListener('close',()=>{serial++;resetNotice();video.pause();if(restore?.isConnected)restore.focus({preventScroll:true});notifyIdle();});
 }
 function show(film,earned){
  resetNotice();
  autoReturn=earned;
  if(!dialog)build();
  restore=document.activeElement===document.body?document.querySelector('#land'):document.activeElement;
  heading.textContent=film.title+' · Recon briefing';video.setAttribute('aria-label','Drone footage of '+film.title);
  video.hidden=false;stage.hidden=false;playing.hidden=false;sound.hidden=false;expand.hidden=false;status.textContent='';
  video.muted=false;showAudio();if(video.getAttribute('src')!==film.src)video.src=film.src;
  dialog.showModal();
  if(earned)markReconSeen(film.id,storage);
  play();
 }
 function open({earned=false,zone='rivet-ward'}={}){
  const film=reconFilm(zone);if(!film||notice||dialog?.open)return false;
  if(earned){
   serial++;if(!dialog)build();
   // Begin buffering the selected local portrait film while the text fades in.
   if(video.getAttribute('src')!==film.src)video.src=film.src;
   notice=document.createElement('div');notice.className='recon-incoming';notice.setAttribute('role','status');
   notice.innerHTML='<div class="recon-incoming__text"><strong>INCOMING TRANSMISSION</strong><small>STANDBY <span aria-hidden="true">▌</span></small></div>';
   document.body.append(notice);
   timer=setTimeout(()=>{try{show(film,true);}catch{resetNotice();notifyIdle();}},RECON_STANDBY_MS);
  }else show(film,false);
  return true;
 }
 function installReview(){
  const button=document.createElement('button');button.type='button';button.className='rivet-briefing__review';button.textContent='Review Rivet Ward briefing';document.body.append(button);button.addEventListener('click',()=>open());
 }
 return {open,installReview};
}
