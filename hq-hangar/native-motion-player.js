(() => {
 const film=document.getElementById('hq-film'), status=document.getElementById('hq-status');
 if(!film)return;
 const views=['hero','cells','signal','hq','salvage','payload','wide'];
 const titles=['HQ Hangar room','Cell Charger','Signal Array','HQ Command','Payload Workshop','Salvage Fabricator','Wide view'];
 const prefs=matchMedia('(prefers-reduced-motion: reduce)');
 let view=0,seq=0,blob=null,controller=null,begun=false;
 film.muted=true;film.defaultMuted=true;
 if(prefs.matches){film.autoplay=false;film.pause();}
 film.addEventListener('playing',()=>{begun=true;status.textContent=titles[view]+' playing';});
 function attempt(){if(!prefs.matches||begun)film.play().catch(()=>{status.textContent='Tap Play on the video to start the animation.';});}
 function move(to){
  view=(to+views.length)%views.length;seq++;controller?.abort();if(blob){URL.revokeObjectURL(blob);blob=null;}
  film.poster=views[view]+'.jpg';film.src=views[view]+'.mp4';film.setAttribute('aria-label',titles[view]+' animation');
  for(const b of document.querySelectorAll('[data-view]'))b.setAttribute('aria-pressed',String(Number(b.dataset.view)===view));
  status.textContent=titles[view];attempt();
 }
 film.addEventListener('error',async()=>{
  if(blob)return;const step=seq;controller?.abort();controller=new AbortController;
  try{
   const result=await fetch(views[view]+'.mp4',{signal:controller.signal});
   if(!result.ok)throw new Error('Video unavailable');
   const payload=await result.blob();if(step!==seq)return;
   blob=URL.createObjectURL(payload);film.src=blob;attempt();
  }catch{if(step===seq)status.textContent='The animation did not load. Close and reopen the Hangar to retry.';}
 });
 for(const b of document.querySelectorAll('nav button'))b.addEventListener('click',()=>{
  if(b.hasAttribute('data-advance'))move(view+Number(b.dataset.advance));else move(Number(b.dataset.view));
 });
 addEventListener('pagehide',()=>{controller?.abort();if(blob)URL.revokeObjectURL(blob);});
 if(!prefs.matches)attempt();
})();
