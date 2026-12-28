import {escapeText as esc,tray,note,rows,seconds} from './dock-panels-core.mjs';
let tab='nano',message='',lab=0,tier=0,target=0,escort='redwing';
const deckTabs=[['nano','Calibration'],['salvage','Expeditions'],['convoy','Convoys'],['trial','Trials']];
const tabButton=([id,n])=>'<button type="button" class="sector2-button sector2-tab" data-sector2="tab" data-s2-tab="'+id+'" aria-pressed="'+String(tab===id)+'" aria-controls="frontier-activity-detail">'+esc(n)+'</button>';
const b=(text,action,fields={},disabled=false)=>'<button class="sector2-button" data-sector2="'+action+'" '+Object.entries(fields).map(([k,v])=>'data-s2-'+k+'="'+esc(v)+'"').join(' ')+(disabled?' disabled':'')+'>'+esc(text)+'</button>';
const select=(id,options,value)=>'<select data-s2-select="'+id+'">'+options.map(([id,name,locked])=>'<option value="'+esc(id)+'" '+(String(value)===String(id)?'selected ':'')+(locked?'disabled':'')+'>'+esc(name)+'</option>').join('')+'</select>';
const cost=o=>Object.entries(o??{}).map(([k,n])=>n+' '+k).join(' · ');
const enough=(v,price)=>Object.entries(price??{}).every(([k,n])=>Number(v.wallet?.[k]??0)>=n);
const runBusy=v=>!!v.run&&!['claimed','failed'].includes(v.run.phase);
const launchBlocked=(v,d,extra='')=>runBusy(v)?'Finish, claim or recall your current activity first.':extra||(!d.paid&&!enough(v,d.cost)?'Not enough supplies.':'');
const names={salvage:'Salvage Expedition',convoy:'Signal Convoy',trial:'Frontier Trial'};
function nano(v){
 const m=v.mastery[lab],j=v.masteryJob,available=v.labInfo[lab]?.tiers[tier],scored=!!v.claims['cal:'+v.day+':'+lab+':'+target],hasUnit=(v.virusStock[lab]?.[tier]??0)>0;
 const requiredXP=[20,45,80][m.rank],requiredHQ=[1,4,7][m.rank],price=Object.fromEntries(['Signal data','AI salvage','Cells','Titanium Alloy'].map((k,i)=>[k,Math.round([30,38,14,6][i]*1.7**m.rank)]));
 const masteryBlocked=m.rank>=3?'':m.xp<requiredXP?'Earn '+(requiredXP-m.xp)+' more mastery XP from scored calibration.':v.hq<requiredHQ?'Unlocks at HQ '+requiredHQ+'.':!enough(v,price)?'Not enough supplies.':'';

 return tray('Role calibration',
  note('Test a strain against a chosen chamber. Each strain/chamber pairing has one scored run per UTC day: this costs one trained virus from your reserve and awards supplies and mastery XP. Match the strain to its preferred chamber for more points and XP. Free practice costs no unit and grants no reward or XP.')+
  select('lab',v.labInfo.map((l,i)=>[i,l.name,l.tiers[0][1]>v.hq]),lab)+select('tier',v.labInfo[lab].tiers.map((s,i)=>[i,s[0]+' · HQ '+s[1],s[1]>v.hq]),tier)+select('target',v.targets.map((s,i)=>[i,s]),target)+
  rows([['Available units',v.virusStock[lab]?.[tier]??0],['Mastery XP',m.xp],['Rank',m.rank],['Prior result',v.lastCal?String(v.lastCal.score)+' / 100'+(v.lastCal.scored?' · scored':' · practice'):'—']])+
  (scored?note('Daily score already claimed; keep practising for free.'):!hasUnit?note('Train a virus of the selected strain and tier to score.'):'' )+b('Run calibration','calibrate',{lab,tier,target},scored||!hasUnit||!available||available[1]>v.hq)+b('Free practice','calibrate',{lab,tier,target,practice:true},!available||available[1]>v.hq)
 )+tray('Mastery research',note('Mastery is an optional, separate calibration progression for each virus strain. Earn XP in scored calibration (20 XP for a matching chamber, 8 otherwise), then research ranks I–III with supplies. Each collected rank adds 4 points to future calibration scores for that strain. It does not improve battle damage, hull, training or other combat bonuses.')+
  (j?rows([['Research',v.labInfo[j.lab].name],['Remaining',seconds(j.end-v.now)]])+b('Collect','mastery-collect',{},v.now<j.end):
  m.rank===3?note('Mastery complete: +12 calibration points.'):rows([['Next rank',m.rank+1],['Mastery XP',m.xp+' / '+requiredXP],['Required HQ',requiredHQ],['Costs',cost(price)],['Duration',[5,15,30][m.rank]+'m'],['Calibration bonus','+'+(4*(m.rank+1))+' points after collection']])+(masteryBlocked?note(masteryBlocked):note('Ready to research this rank.'))+b('Start research','mastery-start',{lab},!!masteryBlocked)));
}
function miniMap(points,active=-1){
 const p=points.filter(x=>Number.isFinite(x.u)&&Number.isFinite(x.v));
 if(!p.length)return '';
 return '<div class="sector2-map"><img src="ember-frontier/clifftops-map.webp" alt="Actual Foundation terrain"><svg viewBox="0 0 1440 1010" aria-label="Charted activity waypoints">'+(active>=0?'<polyline points="'+p.map(x=>(x.u+80)+','+(x.v+50)).join(' ')+'" stroke="#b9d7a6" stroke-width="8" stroke-dasharray="12 9" fill="none"/>':'')+p.map((x,i)=>'<g><circle cx="'+(x.u+80)+'" cy="'+(x.v+50)+'" r="17" fill="'+(i<=active?'#9fd783':'#dca345')+'" stroke="#10181e" stroke-width="6"/><text x="'+(x.u+100)+'" y="'+(x.v+40)+'" font-size="24" fill="#f6e4b7" stroke="#182328" stroke-width="1.5">'+esc(x.name)+'</text></g>').join('')+'</svg></div>'+note('Actual district positions · route overview, not a live march.');
}
function activity(r,v){
 if(!r||r.kind!==tab)return '';
 const timer=r.pending?seconds(r.pending.at-v.now):r.returnAt&&r.phase==='return'?seconds(r.returnAt-v.now):r.deadline?seconds(r.deadline-v.now):'—';
 let result=rows([['Stage',r.phase],['Progress',r.index+'/3'],['Timer',timer],['Mode',r.practice?'Practice':'Scored'],...(r.kind==='convoy'?[['Cargo',r.cargo+'%'],['Security',r.security+'%'],['Scans',r.scans]]:[['Hull',r.hull+'%']]),...(r.kind==='salvage'?[['Recovered',r.found.join(', ')||'—']]:[]),...(r.kind==='trial'?[['Score',r.score??r.points]]:[])]);
 if(r.phase==='choose'){
  result+=note(v.clue??'Select a route through this segment.');
  if(v.choiceDetails)result+=Object.entries(v.choiceDetails).map(([k,o])=>'<div class="sector2-entry">'+b(o.label,'choose',{choice:k},r.kind==='convoy'&&k==='scan'&&!r.scans)+note(o.effect)+'</div>').join('');
  else if(r.kind==='salvage')result+=Object.entries(v.protocolNames).map(([k,n])=>b(n,'choose',{choice:k})).join('')+b('Bypass','choose',{choice:'bypass'});
  else if(r.kind==='convoy')result+=Object.entries(v.choices).map(([k,n])=>b(n.label,'choose',{choice:k},k==='scan'&&!r.scans)).join('');
  else if(r.kind==='trial')result+=['stabilise','decode','break'].map(k=>b(k,'choose',{choice:k})).join('');
 }
 if(r.kind==='salvage'&&['choose','extract'].includes(r.phase)&&r.found.length)result+=b('Extract recovered parts','extract');
 if(r.phase==='complete')result+=b('Claim result','claim');
 if(!['failed','complete','claimed'].includes(r.phase))result+=b('Recall / abandon','recall');
 return tray(names[r.kind]+' · '+r.id,result);
}
export function sector2Panel(data){
 const v=data.sector2;
 if(!v)return '';
 let html='<section class="sector2-wrap"><h2>Frontier activity deck</h2><nav class="sector2-nav">'+deckTabs.map(tabButton).join('')+'</nav>'+note(message||'Progress, rewards and receipts use your campaign save.')+'<div id="frontier-activity-detail" class="sector2-detail">';
 if(tab==='nano')html+=nano(v);
 if(tab==='salvage')html+=tray('Recovered Citadels',miniMap(v.sites.filter(d=>d.eligible))+note('Return to a defeated Citadel to recover module components and supplies. Follow three clues through the wreck, extract intact parts, then claim. One scored salvage per site per UTC day; free practice afterwards. No trained viruses are consumed.')+'<a class="dock-screen-link" href="#map">Open campaign map</a>'+(v.sites.length?v.sites.map(d=>'<div class="sector2-entry"><strong>'+esc(d.name)+'</strong>'+note(d.eligible?(d.paid?'Daily salvage claimed; practice available':'Economic rank '+d.tier+' · '+cost(d.cost)):'Defeat this Citadel to unlock')+(launchBlocked(v,d)?note(launchBlocked(v,d)):'')+b(d.paid?'Practice':'Launch','start',{kind:'salvage',id:d.id},!d.eligible||!!launchBlocked(v,d))+'</div>').join(''):note('No charted Citadels yet. Scout the campaign map to reveal expedition opportunities.')))+tray('Recovered components',note('All earned parts are stored once in your shared Field Locker.')+'<a class="dock-screen-link" href="#packets" data-field-locker>Open Field Locker</a>');
 if(tab==='convoy')html+=tray('Escort and route',miniMap(v.routes.find(a=>a.id&&a.id===v.run?.id)?.waypoints??v.routes.find(a=>a.charted)?.waypoints??[],v.run?.index??0)+note('Escort a supply shipment along three charted waypoints. Protect cargo and security before the countdown expires; read each hazard and select a route. No trained viruses are consumed. One scored haul per route per UTC day; practice is free.')+'<a class="dock-screen-link" href="#map">Chart routes on the map</a>'+select('escort',v.escorts.map(e=>[e.id,e.name+' · HQ '+e.hq,!e.eligible]),escort)+v.routes.map(r=>'<div class="sector2-entry"><strong>'+esc(r.name)+'</strong>'+note(r.eligible?(r.paid?'Practice only today':cost(r.cost)):(r.requirement||'Chart each waypoint and obtain required EMP'))+ (r.charted?(launchBlocked(v,r,!v.escorts.some(e=>e.id===escort&&e.eligible)?'Select an unlocked escort.':'')?note(launchBlocked(v,r,!v.escorts.some(e=>e.id===escort&&e.eligible)?'Select an unlocked escort.':'')):'')+b(r.paid?'Practice':'Launch','start',{kind:'convoy',id:r.id,escort},!r.eligible||!!launchBlocked(v,r)||!v.escorts.some(e=>e.id===escort&&e.eligible)):note('Scout the waypoints to reveal this route. Requires HQ '+r.minHQ+'.'))+'</div>').join(''));
 if(tab==='trial')html+=tray('Weekly Frontier Trials',note('Complete three timed scenario choices. Preserve hull and choose correctly for a higher personal score; three scored attempts each day. Practice is free and does not consume an attempt or trained virus.')+rows([['HQ bracket',[[1,3],[4,6],[7,10]][v.bracket-1].join('–')],['Attempts today',v.attempts+'/3'],['Weekly personal best',v.trial.best]])+v.exercises.map(e=>'<div class="sector2-entry"><strong>'+esc(e.name)+'</strong>'+(!e.eligible?note('Requires HQ '+e.minHQ):runBusy(v)?note('Finish the current activity first.'):v.attempts>=3?note('All three scored attempts used. Practice is still available.'):v.trial.bracket&&v.trial.bracket!==v.bracket?note('Your scoring bracket is locked until next week. Practice is still available.'):'')+b('Start challenge','start',{kind:'trial',id:e.id},!e.eligible||runBusy(v)||v.attempts>=3||!!(v.trial.bracket&&v.trial.bracket!==v.bracket))+b('Practice','start',{kind:'trial',id:e.id,practice:true},!e.eligible||runBusy(v))+'</div>').join('')+rows([['Reward cadence','Weekly UTC · Monday reset']])+['Bronze','Silver','Gold'].map((n,i)=>b('Claim '+n,'trial-cache',{tier:i},v.trial.best<[430,630,830][i]||!!v.claims['trial:'+v.week+':'+i])).join(''));
 html+=activity(v.run,v)+'</div></section>';
 return html;
}
export function mountSector2(root,world,refresh){
 if(!root)return;
 root.addEventListener('change',e=>{const k=e.target.dataset.s2Select;if(!k)return;if(k==='lab'){lab=Number(e.target.value);tier=0;}if(k==='tier')tier=Number(e.target.value);if(k==='target')target=Number(e.target.value);if(k==='escort')escort=e.target.value;refresh();});
 let busy=false;
 root.addEventListener('click',async e=>{const btn=e.target.closest('[data-sector2]');if(!btn||btn.disabled||busy)return;const a=btn.dataset.sector2,values=Object.fromEntries(Object.entries(btn.dataset).filter(([k])=>k.startsWith('s2')).map(([k,v])=>[k.slice(2,3).toLowerCase()+k.slice(3),['lab','tier','target'].includes(k.slice(2,3).toLowerCase()+k.slice(3))?Number(v):v==='true'?true:v]));
 if(a==='tab'){if(!deckTabs.some(([id])=>id===values.tab))return;tab=values.tab;message='';refresh();return;}
 busy=true;btn.disabled=true;try{const r=await world.contentWindow.FoundationEconomy.sector2Action({action:a,...values});message=r.ok?'Action recorded.':r.reason||'Action unavailable.';}catch{message='Campaign bridge unavailable.';}finally{busy=false;refresh();}
 });
}
