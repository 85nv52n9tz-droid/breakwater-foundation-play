import {escapeText} from './dock-panels-core.mjs';
import {DAILY_CHESTS} from './daily-missions.mjs';
const esc=escapeText,fmt=n=>Number(n??0).toLocaleString('en-GB',{maximumFractionDigits:1});
const art=path=>'assets/'+path;
const chestArt=state=>art('daily/daily-chest-'+state+'.webp');
const emblem=art('daily/daily-map-emblem.webp');
const rank=n=>['I','II','III'][n]??'✓';
const titleFor=id=>({map:'Map',viruses:'Virus Lab',research:'Research','hq-hangar':'HQ Hangar'})[id]??'Map';
const clock=ms=>{const n=Math.ceil(Math.max(0,ms??0)/1000);return [Math.floor(n/3600),Math.floor(n/60)%60,n%60].map(x=>String(x).padStart(2,'0')).join(':')};
const reasonFor=reason=>({'daily-reset':'A new UTC day has started. Review the new assignments.','daily-tier-changed':'That tier has already been settled.','daily-task-not-ready':'This mission tier is not ready.','daily-chest-collected':'This chest was already collected.','daily-chest-not-ready':'Reach the checkpoint before claiming.','daily-nothing-ready':'No eligible rewards remain.','campaign-changed':'The campaign changed in another tab. Refresh the game to keep playing.','reward-save-unavailable':'Could not save. No rewards were issued; try again.','daily-save-unavailable':'Daily ledger is unavailable. Please refresh.'})[reason]??'Unable to claim. Reload the latest daily state and try again.';
function rewardRow(c,n){return '<div class="reward-row"><span><img src="'+art(c.art)+'" alt="">'+esc(c.label)+'</span><strong>+'+fmt(n)+'</strong></div>';}
function pointsRow(n){return '<div class="reward-row"><span><i class="dm-star">✦</i> Daily Activity</span><strong>+'+fmt(n)+'</strong></div>';}
function taskMarkup(t){const p=t.points,pct=Math.min(100,100*t.progress/t.goal);
 return '<article class="mission '+(t.ready?'ready ':t.done?'completed':'')+'"><img alt="" class="mission-icon" src="'+art(t.art)+'"><h3>'+esc(t.title)+'</h3>'+
  '<div class="tier">'+(t.done?'ALL TIERS CLAIMED':'TIER '+rank(t.tier)+' / '+rank(t.tiers-1))+' <span class="ticks" aria-hidden="true">'+t.targets.map((_,i)=>'<i class="tick '+(i<t.tier?'done':i===t.tier?'current':'')+'"></i>').join('')+'</span></div>'+
  '<button type="button" class="task-btn '+(t.done?'donebutton':t.ready?'gold':'secondary')+'" data-daily-task="'+esc(t.id)+'" data-tier="'+t.tier+'" '+(t.done?'disabled':(!t.ready&&!t.route?'disabled':''))+'>'+ (t.done?'✓ Done':t.ready?'Claim':'Go')+'</button>'+
  '<div class="task-progress"><div><span class="taskcount">'+fmt(t.progress)+' / '+fmt(t.goal)+(t.unit?esc(t.unit):'')+'</span><span class="starval">✦ +'+p+'</span></div><div class="task-bar"><span style="width:'+pct+'%"></span></div></div></article>';
}
function chestMarkup(c){const status=c.collected?'collected':c.ready?'ready':'locked';
 return '<button type="button" data-daily-chest="'+c.threshold+'" class="chest '+status+(c.threshold===325?' final':'')+'" aria-label="Chest '+c.threshold+' points, '+(c.collected?'collected':c.ready?'ready to claim':'locked')+'"><img src="'+chestArt(c.collected?'collected':c.ready?'ready':'closed')+'" alt=""><span class="threshold">'+c.threshold+'</span><span class="state">'+(c.collected?'COLLECTED':c.ready?'CLAIM':'LOCKED')+'</span></button>';
}
export function mountDaily(root,world,{onBack,go}={}){
 if(!root)return {show(){},closeModal(){},modalOpen:()=>false};
 root.innerHTML='<header class="header machine"><button class="back" type="button" data-daily-back aria-label="Back"><img src="pilot/art/pilot-back-inactive.webp" alt=""></button><div><small>OPERATIONS / DAILY</small><h1>Daily Missions</h1></div><img class="emblem" src="'+emblem+'" alt=""></header>'+
 '<div class="reset"><span>DAILY RESET <b>00:00 UTC</b></span><span>REFRESHES IN <b data-daily-time>--:--:--</b></span></div>'+
 '<section class="progress-panel machine"><div class="progress-head"><span class="metal-star">✦</span><div><small>DAILY ACTIVITY</small><h2 data-daily-score>— <small>/ 325</small></h2></div><button type="button" class="rankbtn" data-daily-band title="View daily reward bands">HQ — ▾</button></div>'+
 '<div class="chestline" data-daily-chestline></div><div class="track"><div class="trackfill" data-daily-track></div></div><div class="next"><span data-daily-next>Connecting to campaign…</span><span>Claim chests individually</span></div></section>'+
 '<div class="list-head"><strong>MISSION ASSIGNMENTS</strong><span data-daily-count>—</span></div><div class="missions" data-daily-missions><p class="dm-empty">Connecting to campaign…</p></div>'+
 '<footer class="footer machine"><button class="gold wide" type="button" data-daily-all disabled>Claim All</button><p>Activity points and rewards reset independently each day.</p><p class="dm-notice" data-daily-notice role="status" hidden></p></footer>'+
 '<div class="scrim" data-daily-scrim hidden><section class="modal machine" role="dialog" aria-modal="true" aria-labelledby="dailyModalTitle"><button type="button" class="modalclose" data-daily-close aria-label="Close">×</button><div data-daily-modal></div></section></div>';
 const q=name=>root.querySelector('[data-daily-'+name+']'),scrim=q('scrim'),body=q('modal');let active=false,timer=0,view=null,signature='',busy=false,priorFocus=null;
 const api=()=>{try{return world.contentWindow?.FoundationEconomy}catch{return null}};
 const notice=msg=>{q('notice').textContent=msg;q('notice').hidden=!msg;};
 function modal(html){priorFocus=scrim.hidden?document.activeElement:priorFocus;body.innerHTML=html;scrim.hidden=false;scrim.querySelector('.modalclose')?.focus({preventScroll:true});}
 function closeModal(){if(scrim.hidden)return;scrim.hidden=true;if(priorFocus?.isConnected)priorFocus.focus({preventScroll:true});priorFocus=null;}
 function refresh(force=false){
  const next=api()?.dailyView?.();if(!next){view=null;q('all').disabled=true;q('missions').innerHTML='<p class="dm-empty">Daily ledger unavailable. Refresh to reconnect.</p>';return;}
  if(view&&next.day!==view.day){signature='';closeModal();notice('A new daily cycle has begun.');}
  view=next;
  q('time').textContent=clock(view.remainingMs);
  const sig=JSON.stringify([view.day,view.band,view.points,view.tasks,view.chests]);if(!force&&sig===signature)return;signature=sig;
  q('score').innerHTML=fmt(Math.min(view.points,view.target))+' <small>/ '+view.target+'</small>';
  q('band').textContent='HQ '+view.band+' ▾';
  q('chestline').innerHTML=view.chests.map(chestMarkup).join('');
  q('track').style.width=Math.min(100,view.points/view.target*100)+'%';
  const nextChest=view.chests.find(c=>c.threshold>view.points);q('next').textContent=nextChest?(nextChest.threshold-view.points)+' pts to next chest':'Daily target reached';
  q('count').textContent=view.readyTasks+' claimable';
  const el=q('missions'),top=el.scrollTop;
  const rows=[...view.tasks].sort((a,b)=>(b.ready?2:b.done?0:1)-(a.ready?2:a.done?0:1));
  el.innerHTML=rows.map(taskMarkup).join('');el.scrollTop=top;
  q('all').textContent='Claim All'+(view.claimCount?' · '+view.claimCount+' ready':'');q('all').disabled=busy||!view.claimCount;
 }
 function receipt(title,result,t){const p=result.points??0,rewards=result.rewards??{},rs=DAILY_CHESTS.filter(c=>rewards[c.resource]).map(c=>rewardRow(c,rewards[c.resource])).join('');
  const next=t&&view?.tasks.find(x=>x.id===t.id),message=next?(next.done?'All tiers of this mission have been claimed.':'Next: Tier '+rank(next.tier)+' · '+fmt(next.goal)+' target · +'+next.points+' points.'):(result.receipts?'Eligible mission tiers and unlocked chests were collected.':'Supply credited to your existing resource wallet.');
  modal('<h2 id="dailyModalTitle">'+title+'</h2><img class="hero" src="'+(rs?chestArt('collected'):emblem)+'" alt="">'+(p?pointsRow(p):'')+rs+'<p>'+esc(message)+'</p><footer><button class="gold wide" type="button" data-daily-close>Continue</button></footer>');
 }
 function chestModal(c){if(!c)return;
  modal('<h2 id="dailyModalTitle">'+c.threshold+' point reward</h2><img class="hero" src="'+chestArt(c.collected?'collected':c.ready?'ready':'closed')+'" alt=""><p>'+(c.collected?'Collected today.':c.ready?'Ready to collect.':'Reach '+c.threshold+' daily activity points to unlock this chest.')+'</p>'+rewardRow(c,c.amount)+'<p class="receipt">HQ '+view.band+' reward band · daily reset at 00:00 UTC</p><footer>'+(c.ready?'<button type="button" class="gold wide" data-daily-claim-chest="'+c.threshold+'">Claim Chest</button>':'<button type="button" class="secondary wide" data-daily-close>Close</button>')+'</footer>');
 }
 function rewardBand(){if(!view)return;
  modal('<h2 id="dailyModalTitle">Daily reward bands</h2><p>HQ 1–4 uses base rewards. HQ 5 and HQ 10 increase chest rewards. Your current band is locked for today; HQ15 and HQ20 are future milestones.</p><div class="ladder">'+view.chests.map(c=>'<div><b>'+c.threshold+'</b><img src="'+art(c.art)+'" alt=""><b>'+fmt(c.amount)+'</b></div>').join('')+'</div><p class="receipt">Current reward band: HQ '+view.band+' · next reset at 00:00 UTC.</p><footer><button type="button" class="gold wide" data-daily-close>Back to missions</button></footer>');
 }
 async function claim(request,t){if(busy||!view)return;busy=true;notice('');q('all').disabled=true;for(const b of root.querySelectorAll('[data-daily-claim-chest],[data-daily-task]'))b.disabled=true;
  let result;try{result=await api()?.dailyClaim?.({...request,day:view.day});}catch{}
  busy=false;refresh(true);if(!result?.ok){closeModal();notice(reasonFor(result?.reason));return;}
  receipt(request.kind==='all'?'All ready rewards claimed':request.kind==='chest'?'Supply chest collected':'Assignment claimed',result,t);
 }
 root.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b||b.disabled)return;
  if(b.hasAttribute('data-daily-back')){closeModal();onBack?.();return;}
  if(b.hasAttribute('data-daily-close')){closeModal();return;}
  if(!view||busy)return;
  if(b.hasAttribute('data-daily-band')){rewardBand();return;}
  if(b.hasAttribute('data-daily-all')){void claim({kind:'all'});return;}
  if(b.dataset.dailyClaimChest!==undefined){void claim({kind:'chest',threshold:Number(b.dataset.dailyClaimChest)});return;}
  if(b.dataset.dailyChest!==undefined){chestModal(view.chests.find(c=>c.threshold===Number(b.dataset.dailyChest)));return;}
  if(b.dataset.dailyTask){const t=view.tasks.find(x=>x.id===b.dataset.dailyTask);if(!t||t.done)return;if(t.ready){void claim({kind:'tier',id:t.id,tier:Number(b.dataset.tier)},t);return;}if(t.route){closeModal();go?.(t.route,t);}}
 });
 root.addEventListener('keydown',e=>{if(e.key==='Escape'&&!scrim.hidden){e.preventDefault();e.stopPropagation();closeModal();}});
 return {show(open){if(active===open)return;active=open;clearInterval(timer);timer=0;if(active){signature='';notice('');refresh(true);timer=setInterval(refresh,700);}else{closeModal();}},closeModal,modalOpen:()=>!scrim.hidden};
}
