import {mountSector3} from './sector3-ui.mjs?rev=review-v21';
import {note,panel,tray,link,escapeText as e} from './dock-panels-core.mjs';
import {connectSiege,eventSupplies,tracked,storeKey} from './signal-siege-foundation.mjs?v=claim-badges-1';
import {isPrivateSiegePractice,privatePracticeAllowance,connectPractice} from './siege-private-practice.mjs?v=topup-1';
const asset='assets/signal-siege/';
const supplies=reward=>eventSupplies.flatMap(k=>reward?.[k]?[reward[k]+' '+k]:[]).join(' · ');
const utc=ms=>new Intl.DateTimeFormat('en-GB',{weekday:'short',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',timeZone:'UTC',timeZoneName:'short'}).format(ms);
const phaseLabel={active:'Active',claim:'Rewards open',closed:'Next operation'};
const taskReadout=(m,day='')=>m.progress+' / '+m.goal+' · Tier '+m.tier+(day?' · Day '+day:'');
const taskLabel=m=>m.claimed?'Done':m.ready?'Claim +'+m.charges:'+'+m.tierCharges+' charge'+(m.tierCharges===1?'':'s');
export function siegeClaims(v){
 if(!v||v.practice||v.fault||v.phase==='closed')return [];
 const tasks=v.phase==='active'?[...v.carry,...v.missions].filter(m=>tracked.has(m.id)&&m.ready&&!m.claimed)
  .map(m=>({cmd:'task',id:m.id,day:String(m.day??'')})):[];
 const milestones=v.milestones.filter(m=>m.ready&&!m.claimed).map(m=>({cmd:'reward',id:m.id}));
 const settle=v.phase==='claim'&&v.settlement.earned>0?[{cmd:'settle'}]:[];
 return [...tasks,...milestones,...settle];
}
function claimBadge(el,label,count){
 if(!el)return;
 const data=count?String(count):'';
 if(el.dataset.siegeClaims!==data)el.dataset.siegeClaims=data;
 const accessible=label+(count?' · '+count+' Signal Siege reward'+(count===1?'':'s')+' ready to claim':'');
 if(el.getAttribute('aria-label')!==accessible)el.setAttribute('aria-label',accessible);
}
const taskMarkup=(m,day='')=>'<li><div><b>'+e(m.label)+'</b><small data-siege-task-progress>'+taskReadout(m,day)+'</small></div><button type="button" data-siege="task" data-id="'+e(m.id)+'" data-day="'+e(day)+'" '+(m.ready?'':'disabled')+'>'+taskLabel(m)+'</button></li>';
export function siegeTargetPose(index){
 const ring=Math.floor(index/4),dir=index%4,r=[17,30,43][ring],d=[[0,-r],[r,0],[0,r],[-r,0]][dir];
 return {ring,dir,x:50+d[0],y:50+d[1],flight:[255,365,480][ring],calmFlight:[385,510,635][ring]};
}
const ringModels=[[0,3,4,0],[1,5,6,1],[2,7,8,2]];
export const siegeTargetModel=(ring,dir)=>ringModels[ring]?.[dir]??0;
function arena(v){
 return '<div class="siege-arena" role="group" aria-label="Four relay lanes, three targets per lane"><img class="siege-deck" data-deck-image data-art="'+asset+'arena-deck-v2.webp" width="700" height="700" alt="" aria-hidden="true" hidden><svg class="siege-tracks" viewBox="0 0 100 100" aria-hidden="true"><path d="M50 5v90M5 50h90"/><circle cx="50" cy="50" r="17"/><circle cx="50" cy="50" r="30"/><circle cx="50" cy="50" r="43"/></svg>'+v.targets.map((t,i)=>{
    const {ring,dir,x,y,flight,calmFlight}=siegeTargetPose(i);
    const aria=t.name+', '+t.hp+' of '+t.maxHp+' health';
    return '<div class="siege-target" style="--x:'+x+'%;--y:'+y+'%" data-target="'+e(t.id)+'" data-ring="'+ring+'" data-dir="'+dir+'" data-hp="'+t.hp+'" role="img" aria-label="'+e(aria)+'"><img src="'+asset+'enemy-'+i+'.webp" data-art="'+asset+'arena-target-top-v1-'+siegeTargetModel(ring,dir)+'.webp" alt="" width="44" height="36"><i aria-hidden="true"><span style="width:'+Math.round(100*t.hp/t.maxHp)+'%"></span></i><b class="siege-damage" aria-hidden="true"></b><span class="siege-disabled-fx" aria-hidden="true"><span></span><em></em><small></small></span><span class="siege-rebuild-fx" aria-hidden="true"></span><span class="siege-socket-fx" aria-hidden="true"></span></div>'+
      '<span class="siege-bolt" aria-hidden="true" data-bolt="'+e(t.id)+'" style="--x:'+x+'%;--y:'+y+'%;--mx:'+(25+x*.5)+'%;--my:'+(25+y*.5)+'%;--flight:'+flight+'ms;--calm-flight:'+calmFlight+'ms;--bearing:'+[-90,0,90,180][dir]+'deg"></span>';
 }).join('')+'<img class="siege-core" src="'+asset+'reactor-core-v15.webp" data-art="'+asset+'arena-core.webp" alt="" width="82" height="82"><div class="siege-wave" aria-hidden="true"><i></i><b></b></div></div>';
}
const optionalArt=new Map();
function installArenaArt(arena){
 for(const img of arena?.querySelectorAll('[data-art]')??[]){
  const file=img.dataset.art;
  if(!optionalArt.has(file)){
   const probe=new Image();
   optionalArt.set(file,new Promise(ok=>{probe.onload=()=>ok(true);probe.onerror=()=>ok(false);probe.src=file;}));
  }
  optionalArt.get(file).then(result=>{
   if(!result||!img.isConnected)return;
   if(img.hasAttribute('data-deck-image'))img.addEventListener('load',()=>{
    if(!img.isConnected)return;
    img.hidden=false;arena.dataset.deck='ready';
   },{once:true});
   img.src=file;
  });
 }
}
const featureArt='<div class="siege-feature-art" aria-hidden="true"><img src="'+asset+'signal-siege-card.webp" width="599" height="420" alt=""><svg viewBox="0 0 599 420" aria-hidden="true"><defs><radialGradient id="siege-card-coil"><stop offset="0" stop-color="#8dfff1" stop-opacity=".82"/><stop offset="1" stop-color="#43e0f3" stop-opacity="0"/></radialGradient><radialGradient id="siege-card-relay"><stop offset="0" stop-color="#ffbb61" stop-opacity=".95"/><stop offset="1" stop-color="#d8451d" stop-opacity="0"/></radialGradient></defs><ellipse class="siege-card-coil" cx="300" cy="203" rx="40" ry="27" fill="url(#siege-card-coil)"/><path class="siege-card-ripple" pathLength="100" d="M303 91C370 83 427 95 467 120C511 145 510 195 479 234C448 274 387 303 303 311C230 308 160 290 115 252C66 209 87 163 133 135C177 107 236 92 303 91Z"/><g fill="url(#siege-card-relay)"><ellipse style="--flash:-.25s" cx="300" cy="35" rx="17" ry="25"/><ellipse style="--flash:.50s" cx="489" cy="91" rx="21" ry="28"/><ellipse style="--flash:1.2s" cx="523" cy="232" rx="23" ry="28"/><ellipse style="--flash:1.9s" cx="294" cy="309" rx="24" ry="31"/><ellipse style="--flash:2.55s" cx="73" cy="230" rx="23" ry="29"/><ellipse style="--flash:3.25s" cx="107" cy="104" rx="22" ry="29"/></g></svg></div>';
function board(v,open,status,includeHero=true){
 const deadline=v.phase==='active'?v.end:v.phase==='claim'?v.claimEnd:v.nextStart;
 const modeLabel=v.practice?'Practice · no rewards':phaseLabel[v.phase];
 const hero=includeHero?'<article class="siege-feature'+(open?' siege-feature-open':' siege-feature-board')+'"><div class="siege-feature-copy"><small>'+modeLabel+'</small><h2 id="siege-title">'+e(v.edition?.name??v.edition?.title??'Signal Siege')+'</h2><p>Fire a pulse through a ring of hostile relays.</p><time datetime="'+new Date(deadline).toISOString()+'">'+(v.phase==='active'?'Ends ':v.phase==='claim'?'Claim by ':'Opens ')+e(utc(deadline))+'</time></div>'+featureArt+'<button class="siege-press" type="button" data-siege="open" aria-expanded="'+open+'">'+(open?'Back to events':v.phase==='claim'?'View rewards':'Open '+e(v.edition?.name??'Signal Siege'))+'</button></article>':'';
 if(!open)return hero+tray('On the Frontier',note('Campaign objectives and sorties are always available.')+link('ops','Open Operations'))+'<div data-sector3></div>'+tray('Competition & rankings',link('champ','City rankings and career','champ')+link('alliance','Alliance-only events','alliance').replace('href="#alliance"','href="#alliance" data-alliance-tab="events"'));
 const current=v.missions.filter(m=>tracked.has(m.id));
 const carry=v.carry.filter(m=>tracked.has(m.id));
 const taskList=carry.map(m=>taskMarkup(m,m.day)).join('')+current.map(m=>taskMarkup(m)).join('');
 const prizes=v.milestones.map(m=>'<li><div><b>'+m.attacks+' pulses</b><small>'+e(supplies(m.reward))+'</small></div><button type="button" data-siege="reward" data-id="'+e(m.id)+'" '+(m.ready?'':'disabled')+'>'+(m.claimed?'Claimed':m.ready?'Claim':'Locked')+'</button></li>').join('');
 const run='<article class="siege-run"><div class="siege-telemetry"><span>Wave <b data-siege-value="wave">'+v.wave+'</b></span><span>Charges <b data-siege-value="charges">'+v.charges+'</b></span><span>Pulses <b data-siege-value="spent">'+v.spent+'</b></span></div>'+arena(v)+'<button class="siege-press" type="button" data-siege="pulse" '+(v.phase==='active'&&v.charges&&!v.fault?'':'disabled')+'>Fire Pulse</button><p class="siege-message" role="status">'+e(status||(v.fault?'Event progress cannot be saved right now.':v.phase==='active'?'Complete objectives to earn pulse charges.':'The pulse array is offline.'))+'</p></article>';
 if(v.practice)return hero+run+tray('Practice only',note('These pulses do not use your event charges or award rewards.')+'<a class="siege-press" href="#events" data-siege="exit-practice">Return to normal event</a>');
 const settlement=v.phase==='claim'&&v.settlement.earned?'<p data-siege-settle-copy>Convert '+v.settlement.earned+' unused charges to Lab supplies.</p><button type="button" class="siege-press" data-siege="settle">Collect supplies</button>':'';
 return hero+run+(v.phase==='active'?tray('Earn charges','<ul class="siege-ledger">'+taskList+'</ul><div class="siege-shortcuts">'+link('nano','Virus Lab','viruses')+link('hq','Research','research')+link('map','Frontier map','map')+'</div>'):'')+tray('Lab supply rewards',settlement+'<ul class="siege-ledger">'+prizes+'</ul>');
}
export default function render(){return panel('events',tray('Signal Siege',note('Opening the event board…')));}
export function mountSignalSiege(root,world,{connect=connectSiege}={}){
 const updateWeekly=mountSector3(root,world);
 const normalGame=connect({hq:()=>{try{return world.contentWindow.FoundationDockStatus?.().hq||1;}catch{return 1;}}});
 const practice=isPrivateSiegePractice(window.location);
 let practiceStorage; if(practice)try{practiceStorage=window.sessionStorage;}catch{}
 const game=practice?connectPractice({storage:practiceStorage,allowance:privatePracticeAllowance(window.location)}):normalGame;
 const dock=document.querySelector?.('[data-key="events"]');
 const entry=()=>root.querySelector('[data-siege="open"]');
 function badges(view){
  const actual=practice?view:(view??normalGame.readClaims?.());
  const count=practice?0:siegeClaims(actual).length;
  claimBadge(dock,'Events',count);
  if(active)claimBadge(entry(),open?'Back to events':actual?.phase==='claim'?'View rewards':'Open '+(actual?.edition?.name??'Signal Siege'),open?0:count);
 }
 window.FoundationSignalSiege=Object.freeze({record(...args){
  const result=normalGame.record(...args);if(result)badges();return result;
 },payouts:normalGame.payouts});
 let active=false,open=practice,anim=false,tick=0,status='',headReady=false,phaseKey='',pendingSummary='';
 const jobs=new Set();
 const later=(fn,ms)=>{const id=setTimeout(()=>{jobs.delete(id);if(active&&open)fn();},ms);jobs.add(id);};
 const clearShot=()=>{for(const id of jobs)clearTimeout(id);jobs.clear();anim=false;};
 function updateTarget(node,target){
  if(!node||!target)return;
  node.dataset.hp=target.hp;
  node.setAttribute('aria-label',target.name+', '+target.hp+' of '+target.maxHp+' health');
  node.querySelector('i span').style.width=Math.round(100*target.hp/target.maxHp)+'%';
 }
 const phaseToken=v=>[v.phase,v.start,v.end,v.claimEnd,v.nextStart].join('/');
 function patchRun(view,{targets=true,enabled=true}={}){
  const run=root.querySelector('.siege-run');if(!run)return;
  for(const k of ['wave','charges','spent'])run.querySelector('[data-siege-value="'+k+'"]').textContent=view[k];
  if(targets)for(const t of view.targets)updateTarget(run.querySelector('[data-target="'+t.id+'"]'),t);
  const key=run.querySelector('[data-siege="pulse"]'),canFire=view.phase==='active'&&view.charges>0&&!view.fault&&view.targets.some(t=>t.hp>0);
  key.disabled=enabled&&!canFire&&document.activeElement!==key;key.setAttribute('aria-disabled',String(!enabled||!canFire));
  run.querySelector('.siege-message').textContent=status||(view.fault?'Event progress cannot be saved right now.':view.practice?(view.charges?'Practice pulses do not spend normal charges.':'Practice pulses used up. Return to the normal event.'):view.phase==='active'?'Complete objectives to earn pulse charges.':'The pulse array is offline.');
  for(const reward of view.milestones){
   const b=root.querySelector('[data-siege="reward"][data-id="'+reward.id+'"]');
   if(b)setClaimButton(b,reward.ready,reward.claimed?'Claimed':reward.ready?'Claim':'Locked');
  }
 }

 function setClaimButton(button,ready,label){
  // A focused keyboard/AT control remains in place and focusable after it
  // becomes unavailable, but cannot trigger a second claim.
  button.disabled=!ready&&document.activeElement!==button;
  button.setAttribute('aria-disabled',String(!ready));
  if(button.textContent!==label)button.textContent=label;
 }
 function patchClaims(view,key,scrollTop,top){
  patchRun(view,{targets:false});
  const current=new Map(view.missions.map(m=>['/'+m.id,m]));
  for(const m of view.carry)current.set(m.day+'/'+m.id,m);
  for(const button of root.querySelectorAll('[data-siege="task"]')){
   const {id,day}=button.dataset;
   const entry=current.get((day||'')+'/'+id);
   if(entry){
    const readout=button.parentElement?.querySelector('[data-siege-task-progress]');
    if(readout)readout.textContent=taskReadout(entry,day);
    setClaimButton(button,entry.ready,taskLabel(entry));
   }else if(day){
    // Claimed carryover rows disappear from the engine view. Leave their
    // visual footprint until leaving the page so the next row never jumps.
    setClaimButton(button,false,'Done');
   }
  }
  if(view.phase==='claim'&&!view.settlement.earned){
   const settle=key.dataset.siege==='settle'?key:root.querySelector('[data-siege="settle"]');
   if(settle){
    const copy=root.querySelector('[data-siege-settle-copy]');
    if(copy)copy.textContent='Unused charges converted to Lab supplies.';
    setClaimButton(settle,false,'Collected');
   }
  }
  // In-place edits normally preserve scroll. Also compensate if a previous
  // label wraps or the browser moves its own scroll anchor.
  const now=key.getBoundingClientRect?.().top;
  if(Number.isFinite(top)&&Number.isFinite(now)&&Number.isFinite(root.scrollTop)){
   const anchored=Math.max(0,root.scrollTop+now-top);
   if(root.scrollTop!==anchored)root.scrollTop=anchored;
  }else if(Number.isFinite(scrollTop)&&root.scrollTop!==scrollTop)root.scrollTop=scrollTop;
 }

 function moveToFirstClaim(view){
  const first=siegeClaims(view)[0];
  if(!first)return false;
  const button=Array.from(root.querySelectorAll('[data-siege]')).find(el=>
   el.dataset.siege===first.cmd&&!el.disabled&&el.getAttribute('aria-disabled')!=='true'&&
   (!first.id||el.dataset.id===first.id)&&(first.cmd!=='task'||(el.dataset.day||'')===first.day));
  if(!button)return false;
  for(const old of root.querySelectorAll('[data-siege-claim-focus]'))old.removeAttribute?.('data-siege-claim-focus');
  button.setAttribute('data-siege-claim-focus','');
  button.focus({preventScroll:true});
  button.scrollIntoView?.({block:'center',inline:'nearest',behavior:'instant'});
  return true;
 }
 function paint(focus,preferClaim=false){
  if(!active)return;
  const view=game.view();
  if(!headReady){root.innerHTML=panel('events','');headReady=true;}
  const stack=root.querySelector('.dock-screen-stack');
  phaseKey=phaseToken(view);
  const hero=stack.querySelector('.siege-feature'),body=stack.querySelector('.siege-panel-body');
  if(hero&&body&&hero.dataset.phase===phaseToken(view)){
   hero.classList.toggle('siege-feature-open',open);hero.classList.toggle('siege-feature-board',!open);
   const action=hero.querySelector('[data-siege="open"]');
   action.setAttribute('aria-expanded',String(open));action.textContent=open?'Back to events':view.phase==='claim'?'View rewards':'Open '+(view.edition?.name??'Signal Siege');
   body.innerHTML=board(view,open,status,false);
  }else{
   const initial=board(view,open,status);
   const split=initial.indexOf('</article>')+10;
   stack.innerHTML=initial.slice(0,split)+'<div class="siege-panel-body">'+initial.slice(split)+'</div>';
   const feature=stack.querySelector('.siege-feature');if(feature)feature.dataset.phase=phaseToken(view);
  }
  installArenaArt(stack.querySelector('.siege-arena'));
  if(!open&&!practice)updateWeekly();
  badges(view);
  if(preferClaim&&moveToFirstClaim(view))return;
  if(focus){const b=Array.from(stack.querySelectorAll('[data-siege]')).find(el=>el.dataset.siege===focus&&!el.disabled);(b||root).focus({preventScroll:true});}
 }
 root.addEventListener('click',ev=>{
  if(ev.target.closest?.('[data-alliance-tab]')&&typeof window.FoundationAllianceOpen==='function'){ev.preventDefault();window.FoundationAllianceOpen('events');return;}
  const key=ev.target.closest('[data-siege]');
  if(!key||key.disabled||key.getAttribute('aria-disabled')==='true'||!active)return;
  const cmd=key.dataset.siege,focus=ev.detail===0?cmd:null;
  if(cmd==='exit-practice'&&practice){
   ev.preventDefault();const clean=new URL(window.location.href);clean.searchParams.delete('siege-practice');clean.hash='events';window.location.assign(clean.href);return;
  }
  if(cmd==='open'){if(anim){clearShot();pendingSummary='';}open=!open;status='';paint(focus,open&&!practice);return;}
  if(!open||anim)return;
  if(cmd==='pulse'){
   const ring=root.querySelector('.siege-arena');
   const before=game.view();
   if(before.fault||before.phase!=='active'||before.charges<1||!before.targets.some(t=>t.hp>0)){patchRun(before);return;}
   const result=game.attack();if(!result){patchRun(game.view());return;}
   anim=true;
   const reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
   const next=game.view(),count=result.hits.length;
   const loot=result.hits.reduce((out,h)=>{for(const k of eventSupplies)out[k]=(out[k]||0)+(h.reward?.[k]||0);return out;},{});
   const summary=count+' hit'+(count===1?'':'s')+' · '+result.hits.filter(h=>h.killed).length+' disabled'+(result.refreshed?' · next wave incoming':'')+(supplies(loot)?' · Lab: '+supplies(loot):'');
   pendingSummary=summary;
   const finish=()=>{
    for(const el of ring.querySelectorAll('.siege-target'))el.classList.remove('struck','destroyed','retiring','rebuild-wait','socket-warm','materializing','gauge-in');
    for(const el of ring.querySelectorAll('.siege-bolt'))el.classList.remove('launched','wide');
    ring.classList.remove('firing','rearming','calm-shot');ring.setAttribute('aria-busy','false');anim=false;status=summary;pendingSummary='';patchRun(game.view());
   };
   status='Pulse transmitting…';
   patchRun({...next,wave:result.refreshed?result.wave-1:result.wave},{targets:false,enabled:false});
   // An explicit Fire Pulse is always represented. Reduced Motion uses restrained
   // lane travel and quiet dissolves, not the screen flash, core scaling or fragments.
   ring.classList.add('firing');if(reduce)ring.classList.add('calm-shot');ring.setAttribute('aria-busy','true');
   for(const id of result.missed??[])ring.querySelector('[data-bolt="'+id+'"]')?.classList.add('launched','wide');
   for(const hit of result.hits){
    const t=ring.querySelector('[data-target="'+hit.id+'"]'),b=ring.querySelector('[data-bolt="'+hit.id+'"]');
    b?.classList.add('launched');
    if(!t)continue;
    const damaged=result.damagedTargets.find(x=>x.id===hit.id);
    later(()=>{
     updateTarget(t,damaged);t.classList.add(hit.killed?'destroyed':'struck');
     t.querySelector('.siege-damage').textContent='−'+hit.damage;
    },siegeTargetPose(Number(hit.id.slice(7)))[reduce?'calmFlight':'flight']);
   }
   if(result.refreshed){
    // The engine has already saved the wave. Stage in-place presentation with no
    // common blank frame: the outer ring powers down first as the core warms the inner sockets.
    const resetStart=reduce?1140:1010,shutdown=reduce?65:82,boot=reduce?90:105,seat=reduce?205:305;
    later(()=>{
     ring.classList.remove('firing');ring.classList.add('rearming');
     status='Cycling relay sockets…';
     patchRun({...next,wave:result.wave-1},{targets:false,enabled:false});
    },resetStart);
    later(()=>patchRun(next,{targets:false,enabled:false}),resetStart+290);
    for(const relay of next.targets){
     const t=ring.querySelector('[data-target="'+relay.id+'"]');
     if(!t)continue;
     const {ring:order,dir}=siegeTargetPose(Number(relay.id.slice(7)));
     const down=resetStart+(2-order)*shutdown+dir*14;
     const warm=resetStart+278+order*boot+dir*20;
     later(()=>{
      t.classList.remove('struck','destroyed');t.classList.add('retiring');
     },down);
     later(()=>{
      t.classList.remove('retiring');t.classList.add('rebuild-wait','socket-warm');
     },warm);
     later(()=>{
      t.classList.remove('rebuild-wait');t.classList.add('materializing');
     },warm+112);
     later(()=>{
      updateTarget(t,relay);t.classList.add('gauge-in');
     },warm+112+seat);
    }
    later(finish,resetStart+278+2*boot+60+112+seat+170);
   }else later(finish,reduce?1190:1070);
   return;
  }
  const oldScroll=root.scrollTop,oldTop=key.getBoundingClientRect?.().top;
  let result=null;
  if(cmd==='task'){result=game.mission(key.dataset.id,key.dataset.day||undefined);if(result)status='+'+result+' pulse charge'+(result===1?'':'s')+'.';}
  if(cmd==='reward'){result=game.milestone(key.dataset.id);if(result)status='Sent to Virus Lab: '+supplies(result)+'.';}
  if(cmd==='settle'){result=game.settle();if(result)status='Sent to Virus Lab: '+supplies(result.reward)+'.';}
  if(result){key.removeAttribute?.('data-siege-claim-focus');const view=game.view();patchClaims(view,key,oldScroll,oldTop);badges(view);}
 });
 const syncBadges=()=>{
  if(document.hidden)return;
  const view=normalGame.readClaims?.();
  badges(view);
  // If the board is already open, reflect external claims without recreating it.
  if(!practice&&view&&active&&open&&!anim&&phaseToken(view)===phaseKey)patchClaims(view,{dataset:{}},root.scrollTop);
 };
 dock?.addEventListener('click',e=>{
  if(practice||e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
  if(open){if(pendingSummary){status=pendingSummary;pendingSummary='';}clearShot();open=false;if(active){paint();root.scrollTop=0;}}
 });
 window.addEventListener?.('storage',e=>{if(e.key===storeKey||e.key===null)syncBadges();});
 window.addEventListener?.('pageshow',syncBadges);
 document.addEventListener?.('visibilitychange',syncBadges);
 if(dock){syncBadges();setInterval(syncBadges,30000);}
 return enabled=>{
  if(active===enabled)return;
  active=enabled;if(!enabled&&pendingSummary){status=pendingSummary;pendingSummary='';}clearShot();clearInterval(tick);
  if(active){paint();tick=setInterval(()=>{if(anim)return;const v=game.view();if(phaseToken(v)!==phaseKey){if(!root.contains(document.activeElement))paint();}else if(open)patchRun(v);else if(!practice)updateWeekly();},15000);}
  else badges();
 };
}
