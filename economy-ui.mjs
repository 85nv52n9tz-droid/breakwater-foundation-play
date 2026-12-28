import {confirmCore} from './core-confirm.mjs?v=1';
import {mountOfflineRecovery} from './offline-recovery-ui.mjs?v=2';
import {payloadStationBenefits} from './virus-training.mjs?rev=payload-station-1&daytime-batch-v20';
import {KEYS,PRISM,LABELS,STATIONS} from './ember-frontier/economy.mjs';
const names=['Signal Data','AI Salvage','Energy Cells','Titanium Alloy','Prism Cores'];
const shorts=['Signal','Salvage','Energy','Alloy','Prism'];
const keys=[...KEYS,PRISM];
const art=['frontier-signal-data','frontier-ai-salvage','frontier-cells',null,'frontier-prism-cores'];
const seconds=ms=>{const s=Math.ceil(Math.max(0,ms)/1000),h=Math.floor(s/3600),m=Math.floor(s/60)%60;return h?h+'h '+String(m).padStart(2,'0')+'m':m+'m '+String(s%60).padStart(2,'0')+'s';};
const num=n=>Math.round(n??0).toLocaleString('en-GB');
const icon=i=>art[i]?'<img src="./assets/dock-supplies/v4/'+art[i]+'.webp" alt="">':'<span class="eq-alloy" aria-hidden="true">◆</span>';
const benefits={signal:'+5% Signal Data yield per level',salvage:'+5% AI Salvage / +3% Alloy per level',cells:'+5% Energy Cells yield per level',payload:'+5 indicated payload capacity per level',hq:'Unlocks the next campaign level'};
const bridge=()=>{try{return document.getElementById('world')?.contentWindow?.FoundationEconomy??window.FoundationEconomy;}catch{return null;}};
const elt=(tag,cls,content)=>{const e=document.createElement(tag);e.className=cls;e.innerHTML=content;return e;};
function balances(w,compact=false){return keys.map((k,i)=>'<span class="eq-resource" title="'+names[i]+'">'+icon(i)+'<span><small>'+(compact?shorts[i]:names[i])+'</small><strong>'+num(w?.[k])+'</strong></span></span>').join('');}
const costHTML=cost=>cost?KEYS.map((k,i)=>'<span title="'+names[i]+'">'+icon(i)+' '+num(cost[k])+'</span>').join(''):'';
function button(label,classes,attr='',disabled=false){return '<button type="button" class="'+classes+'" '+attr+(disabled?' disabled':'')+'>'+label+'</button>';}
let dialog,body,signature='',cache='',launchNotice='',selected=null;
mountOfflineRecovery({bridge});
function render(){
 const api=bridge(),v=api?.view();if(!v)return;
 const b=balances(v.resources,true),wallet=document.getElementById('hq-resource-balances');
 if(wallet&&b!==cache){cache=b;wallet.innerHTML=b;wallet.setAttribute('aria-label','HQ resources: '+keys.map((k,i)=>names[i]+' '+num(v.resources[k])).join(', '));}
 for(const label of document.querySelectorAll('[data-station-level]')){const k=label.dataset.stationLevel,rank=k==='hq'?v.hq:v.stations[k];const txt='Lv '+rank+(v.job?.kind===k?' · Upgrading':'');if(label.textContent!==txt)label.textContent=txt;const button=label.closest('button');if(button)button.dataset.active=String(v.job?.kind===k)}

 if(!dialog?.open)return;
 const j=v.job,core=v.resources[PRISM]??0,production=api.offlineView?.(),payload=payloadStationBenefits(v.stations.payload);
 const sig=JSON.stringify([selected,v.hq,v.stations,v.resources,v.options,j?.kind,j?.target,j?.start,j?.end,Math.ceil((j?.remainingMs??0)/180000),production?.currentRates]);
 if(sig!==signature){
  signature=sig;
  const balance=balances(v.resources);
  const cards=[selected].filter(k=>k&&v.options[k]).map(k=>{
   const q=v.options[k],rank=k==='hq'?v.hq:v.stations[k],active=j?.kind===k;
   let status=active?'Construction active':q.why||'Ready to build';
   if(active)status='Queued · upgrade to level '+j.target;
   const price=q.cost&&q.target<=10&&!(k!=='hq'&&q.target>v.hq)?'<div class="eq-cost">'+costHTML(q.cost)+'</div>':'';
   return '<article class="eq-station" data-type="'+k+'"><div class="eq-station-title"><strong>'+LABELS[k]+'</strong><b>Lv '+rank+'</b></div>'+
    '<p>'+benefits[k]+(k==='payload'?' · '+v.payloadCapacity:'')+'</p>'+
    (k==='payload'?'<p class="of-station-rate">'+(payload.trainingTimePct?'−'+payload.trainingTimePct+'% training time':'Training time bonus unlocks at Lv 5')+' · '+(payload.trainingCostPct?'−'+payload.trainingCostPct+'% training supplies':'Training supply discount unlocks at Lv 10')+'</p>':({signal:'Signal data',salvage:'AI salvage',cells:'Cells'}[k]&&production?'<p class="of-station-rate">+'+num(production.currentRates?.[{signal:'Signal data',salvage:'AI salvage',cells:'Cells'}[k]])+' per 4h production · credited automatically while active</p>':''))+
    (price||'')+
    '<div class="eq-action"><small>'+status+(q.durationMs&&q.target<=10?' · '+seconds(q.durationMs):'')+'</small>'+
    (q.enabled?button('Upgrade → '+q.target,'eq-build','data-build="'+k+'"'):button(active?'Building':q.target<=10?'Upgrade':'Max','eq-build','',true))+'</div></article>';
  }).join('');
  const jobHTML=j?'<section class="eq-queue"><div><strong>'+LABELS[j.kind]+' → '+j.target+'</strong><b data-eq-clock>'+seconds(j.remainingMs)+'</b></div><progress max="1" value="'+Math.max(0,1-j.remainingMs/Math.max(1,j.end-j.start))+'"></progress><div class="eq-rush">'+button('−3 min · 1 Core','eq-speed','data-rush="1"',core<1)+button('Finish · '+(j.rush?.cores??0)+' Core'+(j.rush?.cores===1?'':'s'),'eq-speed','data-rush="finish"',core<(j.rush?.cores??Infinity))+'</div><small>Prism skips construction time only. Upgrade costs already paid.</small></section>':
   '<section class="eq-queue eq-empty"><strong>Construction queue available</strong><small>One job at a time. You can continue normal flights while building.</small></section>';
  const picture={signal:'signal',salvage:'salvage',cells:'cells',payload:'payload',hq:'hq'}[selected];
  body.innerHTML='<header class="eq-summary"><div><small>HQ '+v.hq+' · STATION UPGRADE</small><h2>'+LABELS[selected]+'</h2></div><button type="button" class="eq-close" aria-label="Close HQ stations">×</button></header>'+
   '<img class="eq-station-picture" src="hq-hangar/'+picture+'.jpg" alt=""><div class="eq-balances">'+balance+'</div>'+jobHTML+'<section class="eq-grid">'+cards+'</section>'+
   '<p class="eq-note">All stations must match HQ level before your next HQ upgrade. One construction slot; timers persist across visits. Campaign gates and combat remain unchanged.</p><p class="eq-notice" role="status">'+launchNotice+'</p>';
 }else if(j){
  const clock=body.querySelector('[data-eq-clock]');if(clock)clock.textContent=seconds(j.remainingMs);
  const p=body.querySelector('progress');if(p)p.value=Math.max(0,1-j.remainingMs/Math.max(1,j.end-j.start));
 }
}
function mount(){
 if(dialog)return;
 dialog=elt('dialog','eq-dialog','<div class="eq-body"></div>');dialog.setAttribute('aria-label','HQ economy and station upgrades');body=dialog.firstElementChild;document.body.append(dialog);
 dialog.addEventListener('click',async e=>{
  const b=e.target.closest('button');if(!b||b.disabled)return;
  if(b.matches('.eq-close'))return dialog.close();
  const api=bridge();if(!api)return;
  if(b.dataset.build){const r=api.begin(b.dataset.build);launchNotice=r?.ok?'Construction started. Continue playing while it builds.':r?.reason??'Upgrade unavailable';}
  if(b.dataset.rush){const v=api.view(),cores=b.dataset.rush==='finish'?v.job?.rush?.cores:1;
   if(!cores||!await confirmCore(cores,b.dataset.rush==='finish'?'Finish construction':'Shorten construction',{note:'Prism skips time only. Upgrade materials are already paid.'}))return;
   const job=api.view()?.job;if(!job||job.start!==v.job?.start||job.kind!==v.job?.kind||job.target!==v.job?.target){signature='';render();return;}
   const r=api.rush(cores);launchNotice=r?.ok?'Timer shortened.':r?.reason??'Speed-up unavailable';}
  signature='';render();
 });
}
function open(kind){
 mount();if(!bridge())return false;
 // General 'HQ Stations' map shortcut opens the HQ instead of a combined wallet.
 if(![...STATIONS,'hq'].includes(kind))return window.FoundationHQHangar?.open()??false;
 selected=kind;signature='';launchNotice='';if(!dialog.open)dialog.showModal();render();return true;
}
mount();
window.FoundationEconomyPanel=Object.freeze({open,refresh:render});
setInterval(render,600);
render();
