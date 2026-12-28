import {note,tray,rows,escapeText as e} from './dock-panels-core.mjs';
const format=n=>Number(n).toLocaleString('en-GB');
const utc=n=>new Date(n).toLocaleString('en-GB',{weekday:'short',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',timeZone:'UTC'})+' UTC';
const reward=o=>Object.entries(o).map(([k,v])=>format(v)+' '+e(k)).join(' · ');
const btn=(kind,w,extra,ready,label)=>'<button type="button" class="siege-press" data-weekly="'+kind+'" data-week="'+w+'" '+extra+' '+(ready?'':'disabled')+'>'+e(label)+'</button>';
function weekly(w,prior=false){
 const heading=prior?'Previous week · final claims':'Weekly Circuit';
 const tasks=prior?'':w.goals.map(g=>'<li><div><b>'+e(g.title)+'</b><small>'+format(g.progress)+' / '+g.targets.at(-1)+' · '+g.points+'/'+g.max+' pts</small></div></li>').join('');
 const caches=w.caches.map(c=>'<li><div><b>'+c.threshold+' pts</b><small>'+format(c.amount)+' '+e(c.resource)+'</small></div>'+btn('cache',w.week,'data-threshold="'+c.threshold+'"',c.ready,c.claimed?'Claimed':c.ready?'Claim':'Locked')+'</li>').join('');
 return tray(heading,note(prior?'Claim window closes '+utc(w.ends+86400000):'Independent UTC week · resets '+utc(w.ends))+'<p><b>'+w.points+' pts</b> / 400 final cache</p>'+(tasks?'<ul class="siege-ledger">'+tasks+'</ul>':'')+'<ul class="siege-ledger">'+caches+'</ul>');
}
export function sector3Markup(v,section='board'){
 if(!v)return tray('Weekly Circuit',note('Connecting to the Frontier activity ledger…'));
 const nav=(name,label)=>'<button type="button" class="siege-press" data-weekly="view" data-view="'+name+'">'+e(label)+'</button>';
 if(section==='weekly')return '<div data-weekly-view="weekly">'+nav('board','Back to events')+weekly(v)+(v.prior?weekly(v.prior,true):'')+'</div>';
 const operations=[v,...(v.prior?[v.prior]:[])].flatMap(w=>w.ops.filter(o=>w===v||o.ready).map(o=>({week:w.week,op:o,previous:w!==v})));
 const status=o=>o.claimed?'Claimed':o.ready?'Reward ready':o.phase==='upcoming'?'Upcoming':o.phase==='ended'?'Ended':'In progress';
 const objective=o=>o.kind==='research'?'Complete '+o.goal+' research projects in the listed UTC window. Starting a project does not count; collect the completed research. At HQ10, successful recon sorties also count.':o.kind==='scout'?'Complete '+o.goal+' reconnaissance sorties on the campaign map during the listed UTC window.':'Complete and claim '+o.goal+' supply hauls on the campaign map during the listed UTC window.';
 const route=o=>o.kind==='research'?'research':'map';
 const side=operations.map(({week,op:o,previous})=>'<li><div><b>'+e(o.title)+'</b><small>'+e(status(o))+' · '+(previous?'Previous week · ':'')+o.progress+' / '+o.goal+'<br>'+utc(o.start)+' – '+utc(o.end)+'<br>'+reward(o.reward)+'</small></div><button type="button" class="siege-press" data-weekly="details" data-week="'+week+'" data-id="'+e(o.id)+'">View details</button>'+btn('side',week,'data-id="'+e(o.id)+'"',o.ready,o.claimed?'Claimed':o.ready?'Claim':'Locked')+'</li>').join('');
 if(section.startsWith('side:')){
  const [,week,id]=section.split(':');const entry=operations.find(x=>String(x.week)===week&&x.op.id===id);
  if(entry){const o=entry.op;return '<div data-weekly-view="side-detail">'+nav('side','Back to side operations')+tray(o.title,note(objective(o))+rows([['Status',status(o)],['Progress',o.progress+' / '+o.goal],['Starts',utc(o.start)],['Ends',utc(o.end)],['Reward',reward(o.reward)]])+(o.phase==='active'&&!o.ready&&!o.claimed?'<a href="#'+route(o)+'" class="dock-screen-link">'+(route(o)==='research'?'Open Research':'Open campaign map')+'</a>':'')+(route(o)==='research'&&o.phase==='active'&&!o.ready&&!o.claimed?'<a href="#map" class="dock-screen-link">HQ10 alternative: recon sorties</a>':'')+btn('side',entry.week,'data-id="'+e(o.id)+'"',o.ready,o.claimed?'Claimed':o.ready?'Claim reward':o.phase==='upcoming'?'Awaiting start':o.phase==='ended'?'Reward not earned':'Complete objective first'))+'</div>';}
  section='side';
 }
 if(section==='side')return '<div data-weekly-view="side">'+nav('board','Back to events')+tray('Side operations',note('Only gameplay completed during the UTC window counts. No extra charges or entries. Tap View details for each objective and where to complete it.')+'<ul class="siege-ledger side-operation-ledger">'+side+'</ul>')+'</div>';
 const active=v.ops.filter(o=>o.phase==='active').length,ready=[v,...(v.prior?[v.prior]:[])].flatMap(w=>w.ops).filter(o=>o.ready).length;
 return '<div class="weekly-entry"><h2>Weekly Circuit</h2>'+note(v.points+' / 400 pts · Resets '+utc(v.ends))+nav('weekly','Open Weekly Circuit')+'</div><div class="weekly-entry"><h2>Side operations</h2>'+note(active+' active · '+ready+' rewards ready · UTC schedule')+nav('side','Open Side Operations')+'</div>'+tray('Earned progression',rows([['VIP rank',v.vip.rank],['VIP points',v.vip.points],['Weekly Circuit best',v.career.best]])+'<a class="dock-screen-link" href="#vip">VIP Lounge</a>');
}
export function mountSector3(root,world){
 let pending=false,status='',section='board';
 const bridge=()=>{try{return world.contentWindow.FoundationEconomy;}catch{return null;}};
 const paint=()=>{const target=root.querySelector('[data-sector3]');if(!target||pending)return;const view=bridge()?.weeklyView?.();const html=sector3Markup(view,section)+'<p role="status">'+e(status)+'</p>';if(target.innerHTML!==html&&!target.contains(document.activeElement))target.innerHTML=html;};
 root.addEventListener('click',async ev=>{const key=ev.target.closest('[data-weekly]');if(!key||key.disabled||pending)return;
  if(key.dataset.weekly==='view'||key.dataset.weekly==='details'){
   if(key.dataset.weekly==='details'){
    const week=Number(key.dataset.week),id=key.dataset.id;
    if(!Number.isSafeInteger(week)||!['survey','research','recovery'].includes(id))return;
    section='side:'+week+':'+id;
   }else{
    if(!['board','weekly','side'].includes(key.dataset.view))return;
    section=key.dataset.view;
   }
   status='';
   const target=root.querySelector('[data-sector3]');if(target){target.innerHTML=sector3Markup(bridge()?.weeklyView?.(),section);root.scrollTop=0;target.querySelector?.('button')?.focus({preventScroll:true});}return;
  }
  const request={kind:key.dataset.weekly,week:Number(key.dataset.week),threshold:Number(key.dataset.threshold),id:key.dataset.id};pending=true;key.disabled=true;
  try{const r=await bridge()?.weeklyClaim?.(request);status=r?.ok?'Credited to Frontier wallet.':r?.reason??'Ledger unavailable.';}catch{status='Claim could not complete.';}finally{pending=false;const target=root.querySelector('[data-sector3]');if(target)target.innerHTML=sector3Markup(bridge()?.weeklyView?.(),section)+'<p role="status">'+e(status)+'</p>';}
 });
 return paint;
}
