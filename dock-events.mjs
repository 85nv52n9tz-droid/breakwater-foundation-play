import {note,panel,tray,link,escapeText as e} from './dock-panels-core.mjs';
import {connectSiege,eventSupplies,tracked} from './signal-siege-foundation.mjs';
const asset='assets/signal-siege/';
const supplies=reward=>eventSupplies.flatMap(k=>reward?.[k]?[reward[k]+' '+k]:[]).join(' · ');
const utc=ms=>new Intl.DateTimeFormat('en-GB',{weekday:'short',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',timeZone:'UTC',timeZoneName:'short'}).format(ms);
const phaseLabel={active:'Active',claim:'Rewards open',closed:'Next operation'};
const taskMarkup=(m,day='')=>'<li><div><b>'+e(m.label)+'</b><small>'+m.progress+' / '+m.goal+' · Tier '+m.tier+(day?' · Day '+day:'')+'</small></div><button type="button" data-siege="task" data-id="'+e(m.id)+'" data-day="'+e(day)+'" '+(m.ready?'':'disabled')+'>'+(m.claimed?'Done':m.ready?'Claim +'+m.charges:'+'+m.tierCharges+' charge'+(m.tierCharges===1?'':'s'))+'</button></li>';
function arena(v){
 return '<div class="siege-arena" aria-label="Pulse target ring">'+v.targets.map((t,i)=>{
    const a=(i/12)*Math.PI*2-Math.PI*.5;
    return '<div class="siege-target" style="--x:'+((.5+.385*Math.cos(a))*100).toFixed(2)+'%;--y:'+((.5+.377*Math.sin(a))*100).toFixed(2)+'%" data-target="'+e(t.id)+'" data-hp="'+t.hp+'" role="img" aria-label="'+e(t.name)+', '+t.hp+' of '+t.maxHp+' health"><img src="'+asset+'enemy-'+i+'.webp" alt="" width="44" height="36"><i aria-hidden="true"><span style="width:'+Math.round(100*t.hp/t.maxHp)+'%"></span></i><b class="siege-damage" aria-hidden="true"></b></div>';
 }).join('')+'<img class="siege-core" src="'+asset+'reactor-core-v15.webp" alt="" width="82" height="82"><div class="siege-wave" aria-hidden="true"></div></div>';
}
const featureArt='<div class="siege-feature-art" aria-hidden="true"><img src="'+asset+'signal-siege-card.webp" width="599" height="420" alt=""><svg viewBox="0 0 599 420" aria-hidden="true"><defs><radialGradient id="siege-card-coil"><stop offset="0" stop-color="#8dfff1" stop-opacity=".82"/><stop offset="1" stop-color="#43e0f3" stop-opacity="0"/></radialGradient><radialGradient id="siege-card-relay"><stop offset="0" stop-color="#ffbb61" stop-opacity=".95"/><stop offset="1" stop-color="#d8451d" stop-opacity="0"/></radialGradient></defs><ellipse class="siege-card-coil" cx="300" cy="203" rx="40" ry="27" fill="url(#siege-card-coil)"/><path class="siege-card-ripple" pathLength="100" d="M303 91C370 83 427 95 467 120C511 145 510 195 479 234C448 274 387 303 303 311C230 308 160 290 115 252C66 209 87 163 133 135C177 107 236 92 303 91Z"/><g fill="url(#siege-card-relay)"><ellipse style="--flash:-.25s" cx="300" cy="35" rx="17" ry="25"/><ellipse style="--flash:.50s" cx="489" cy="91" rx="21" ry="28"/><ellipse style="--flash:1.2s" cx="523" cy="232" rx="23" ry="28"/><ellipse style="--flash:1.9s" cx="294" cy="309" rx="24" ry="31"/><ellipse style="--flash:2.55s" cx="73" cy="230" rx="23" ry="29"/><ellipse style="--flash:3.25s" cx="107" cy="104" rx="22" ry="29"/></g></svg></div>';
function board(v,open,status){
 const deadline=v.phase==='active'?v.end:v.phase==='claim'?v.claimEnd:v.nextStart;
 const hero='<article class="siege-feature'+(open?' siege-feature-open':' siege-feature-board')+'"><div class="siege-feature-copy"><small>'+phaseLabel[v.phase]+'</small><h2 id="siege-title">Signal Siege</h2><p>Fire a pulse through a ring of hostile relays.</p><time datetime="'+new Date(deadline).toISOString()+'">'+(v.phase==='active'?'Ends ':v.phase==='claim'?'Claim by ':'Opens ')+e(utc(deadline))+'</time></div>'+featureArt+'<button class="siege-press" type="button" data-siege="open" aria-expanded="'+open+'">'+(open?'Back to events':v.phase==='claim'?'View rewards':'Open Signal Siege')+'</button></article>';
 if(!open)return hero+tray('On the Frontier',note('Campaign objectives and sorties are always available.')+link('ops','Open Operations'));
 const current=v.missions.filter(m=>tracked.has(m.id));
 const carry=v.carry.filter(m=>tracked.has(m.id));
 const taskList=carry.map(m=>taskMarkup(m,m.day)).join('')+current.map(m=>taskMarkup(m)).join('');
 const prizes=v.milestones.map(m=>'<li><div><b>'+m.attacks+' pulses</b><small>'+e(supplies(m.reward))+'</small></div><button type="button" data-siege="reward" data-id="'+e(m.id)+'" '+(m.ready?'':'disabled')+'>'+(m.claimed?'Claimed':m.ready?'Claim':'Locked')+'</button></li>').join('');
 const run='<article class="siege-run"><div class="siege-telemetry"><span>Wave <b>'+v.wave+'</b></span><span>Charges <b>'+v.charges+'</b></span><span>Pulses <b>'+v.spent+'</b></span></div>'+arena(v)+'<button class="siege-press" type="button" data-siege="pulse" '+(v.phase==='active'&&v.charges&&!v.fault?'':'disabled')+'>Fire Pulse</button><p class="siege-message" role="status">'+e(status||(v.fault?'Event progress cannot be saved right now.':v.phase==='active'?'Complete objectives to earn pulse charges.':'The pulse array is offline.'))+'</p></article>';
 const settlement=v.phase==='claim'&&v.settlement.earned?'<p>Convert '+v.settlement.earned+' unused charges to Lab supplies.</p><button type="button" class="siege-press" data-siege="settle">Collect supplies</button>':'';
 return hero+run+(v.phase==='active'?tray('Earn charges','<ul class="siege-ledger">'+taskList+'</ul><div class="siege-shortcuts">'+link('nano','Virus Lab','viruses')+link('hq','Research','research')+link('map','Frontier map','map')+'</div>'):'')+tray('Lab supply rewards',settlement+'<ul class="siege-ledger">'+prizes+'</ul>');
}
export default function render(){return panel('events',tray('Signal Siege',note('Opening the event board…')));}
export function mountSignalSiege(root,world){
 const game=connectSiege({hq:()=>{try{return world.contentWindow.FoundationDockStatus?.().hq||1;}catch{return 1;}}});
 window.FoundationSignalSiege=Object.freeze({record:game.record,payouts:game.payouts});
 let active=false,open=false,anim=0,tick=0,status='',headReady=false;
 function paint(focus){
  if(!active)return;
  const view=game.view();
  if(!headReady){root.innerHTML=panel('events','');headReady=true;}
  const stack=root.querySelector('.dock-screen-stack');
  stack.innerHTML=board(view,open,status);
  if(focus){const b=Array.from(stack.querySelectorAll('[data-siege]')).find(el=>el.dataset.siege===focus&&!el.disabled);(b||root).focus({preventScroll:true});}
 }
 root.addEventListener('click',ev=>{
  const key=ev.target.closest('[data-siege]');
  if(!key||key.disabled||anim||!active)return;
  const cmd=key.dataset.siege,focus=ev.detail===0?cmd:null;
  if(cmd==='open'){open=!open;status='';paint(focus);return;}
  if(!open)return;
  if(cmd==='pulse'){
   const result=game.attack();if(!result){paint(focus);return;}
   key.disabled=true;
   const ring=root.querySelector('.siege-arena');ring.classList.remove('firing');void ring.offsetWidth;ring.classList.add('firing');
   for(const hit of result.hits){
    const t=ring.querySelector('[data-target="'+hit.id+'"]');t?.classList.add(hit.killed?'destroyed':'struck');
    if(t)t.querySelector('.siege-damage').textContent='−'+hit.damage;
   }
   status=result.hits.length+' hit'+(result.hits.length===1?'':'s')+' · '+result.hits.filter(h=>h.killed).length+' disabled'+(result.refreshed?' · next wave incoming':'');
   const loot=result.hits.reduce((out,h)=>{for(const k of eventSupplies)out[k]=(out[k]||0)+(h.reward?.[k]||0);return out;},{});
   if(supplies(loot))status+=' · Lab: '+supplies(loot);
   anim=setTimeout(()=>{anim=0;paint(focus);},window.matchMedia('(prefers-reduced-motion: reduce)').matches?30:800);
   return;
  }
  let result=null;
  if(cmd==='task'){result=game.mission(key.dataset.id,key.dataset.day||undefined);if(result)status='+'+result+' pulse charge'+(result===1?'':'s')+'.';}
  if(cmd==='reward'){result=game.milestone(key.dataset.id);if(result)status='Sent to Virus Lab: '+supplies(result)+'.';}
  if(cmd==='settle'){result=game.settle();if(result)status='Sent to Virus Lab: '+supplies(result.reward)+'.';}
  if(result)paint(focus);
 });
 return enabled=>{
  if(active===enabled)return;
  active=enabled;clearTimeout(anim);anim=0;clearInterval(tick);
  if(active){paint();tick=setInterval(()=>{if(!anim&&!root.contains(document.activeElement))paint();},60000);}
 };
}
