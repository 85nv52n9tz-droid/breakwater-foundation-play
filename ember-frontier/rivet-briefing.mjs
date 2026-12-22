export const RIVET_BRIEFING_KEY='vice-frontier-rivet-briefing-seen-v1';
export function shouldBriefRivet({zone,hq,first,charted,outcome,storage}){
 if(zone!=='rivet-ward'||hq<2||!first||!charted||!outcome?.ok||outcome.type!=='scout')return false;
 try{return storage?.getItem(RIVET_BRIEFING_KEY)!=='1';}catch{return true;}
}
export function rivetReviewEnabled(...locations){
 return locations.some(location=>{
  try{return new URL(location).searchParams.get('rivet-briefing')==='1';}catch{return false;}
 });
}
export function createRivetBriefing({document=globalThis.document,storage}={}){
 let dialog,video,sound,playing,status,restore,caption,captionIndex=-1,autoReturn=false;
 const script=[
  [0.25,"Sergeant, drone feed's in. That's Rivet Ward, level two."],
  [4.21,'Take out the Power Node and Signal Uplink first.'],
  [7.81,"Then hit the Heart. When that green strip goes dark, it's offline."],
  [12.58,'Good luck, Sergeant. Godspeed.']
 ];
 function sync(){
  const index=script.findLastIndex(([time])=>video.currentTime>=time);
  if(index!==captionIndex){captionIndex=index;caption.textContent=script[index]?.[1]??'';}
 }
 function fallback(){video.hidden=true;caption.hidden=true;sound.hidden=true;playing.hidden=true;status.textContent='Video unavailable. The full scouting report is below.';}
 function build(){
  dialog=document.createElement('dialog');dialog.className='rivet-briefing';
  dialog.setAttribute('aria-labelledby','rivet-briefing-title');
  dialog.innerHTML=`<div class="rivet-briefing__inner">
   <header><small>SCOUT TRANSMISSION · HQ 2</small><h2 id="rivet-briefing-title">Rivet Ward Control Deck</h2></header>
   <div class="rivet-briefing__screen"><video playsinline muted preload="none" poster="./story-media/rivet-briefing.webp" aria-label="Drone footage of Rivet Ward" src="./story-media/rivet-briefing.mp4?rev=field-officer-2"></video><p class="rivet-briefing__caption" aria-hidden="true"></p></div>
   <p class="rivet-briefing__status" role="status"></p>
   <ol aria-label="Scout report"><li>Disable the <strong>Power Node</strong> and <strong>Signal Uplink</strong>.</li><li>Then attack the <strong>Heart</strong>. The green strip shows integrity; when it goes dark, the Heart is offline.</li></ol>
   <footer><button type="button" data-play>Pause</button><button type="button" data-audio>Sound off</button><button type="button" data-return autofocus>Return to map</button></footer>
  </div>`;
  document.body.append(dialog);
  video=dialog.querySelector('video');playing=dialog.querySelector('[data-play]');sound=dialog.querySelector('[data-audio]');status=dialog.querySelector('[role=status]');caption=dialog.querySelector('.rivet-briefing__caption');
  video.defaultMuted=true;video.muted=true;
  const play=()=>Promise.resolve(video.play()).catch(()=>{if(!video.error)playing.textContent='Play';});
  playing.addEventListener('click',()=>{if(video.paused){if(video.ended)video.currentTime=0;play();}else video.pause();});
  sound.addEventListener('click',()=>{video.muted=!video.muted;sound.textContent=video.muted?'Sound off':'Sound on';sound.setAttribute('aria-pressed',String(!video.muted));if(video.paused&&!video.ended)play();});
  dialog.querySelector('[data-return]').addEventListener('click',()=>dialog.close());
  video.addEventListener('timeupdate',sync);video.addEventListener('seeked',sync);
  video.addEventListener('ended',()=>{if(autoReturn&&dialog.open)dialog.close();});
  for(const type of ['pause','play','ended'])video.addEventListener(type,()=>{playing.textContent=video.ended?'Replay':video.paused?'Play':'Pause';});
  video.addEventListener('error',fallback);
  dialog.addEventListener('close',()=>{video.pause();if(restore?.isConnected)restore.focus({preventScroll:true});});
  return play;
 }
 let play;
 function open({earned=false}={}){
  if(dialog?.open)return false;
  if(!dialog)play=build();
  restore=document.activeElement===document.body?document.querySelector('#land'):document.activeElement;
  // At high contrast, short indoor heights, or no video, the report remains operable.
  autoReturn=earned;dialog.showModal();
  if(earned)try{storage?.setItem(RIVET_BRIEFING_KEY,'1');}catch{}
  video.muted=earned;sound.textContent=earned?'Sound off':'Sound on';sound.setAttribute('aria-pressed',String(!earned));
  try{video.currentTime=0;}catch{}
  sync();
  if(video.error)fallback();
  else play();
  return true;
 }
 function installReview(){
  const button=document.createElement('button');
  button.type='button';button.className='rivet-briefing__review';button.textContent='Review Rivet Ward briefing';
  document.body.append(button);
  button.addEventListener('click',()=>open());
 }
 return {open,installReview};
}
