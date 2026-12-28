import {confirmCore} from './core-confirm.mjs?v=1';
import {syncCommandReadyLabel} from './training-ready.mjs?v=1';
import {rushQuote,PRISM} from './ember-frontier/economy.mjs';
const sharedEconomy=()=>document.getElementById?.('world')?.contentWindow?.FoundationEconomy;
import {branches} from './research-data.mjs?v=roman-5';
import {key,nodes,stockNames,initial,restore,quote,begin,collect,rankOffer,researchTimeOffer,labOffer,startLab,collectLab,claimFacilitySupplies,readyResearchBranch} from './research-engine.mjs?v=active-buffs-1-research-facility';
const dom=(tag,cls,txt)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(txt!==undefined)el.textContent=txt;return el};
const clock=ms=>{const n=Math.ceil(Math.max(0,ms)/1000);const d=Math.floor(n/86400),h=Math.floor(n%86400/3600),m=Math.floor(n%3600/60);return [d?d+'d':'',h?h+'h':'',m?m+'m':'',!d&&!h?n%60+'s':''].filter(Boolean).join(' ')||'0s'};
const suffix='assets/research/';
export function mountResearch(root){
 if(!root)return;
 let selected=null,choice=null,inspectedRank=1,state=initial(),canSave=true,announcement='';
 try{state=restore(localStorage.getItem(key))}catch{canSave=false}
 const store=()=>{try{localStorage.setItem(key,JSON.stringify(state));canSave=true;return true}catch{canSave=false;return false}};
 let flushing=false;
 async function flushResearchMail(){
  if(flushing||!canSave||!Array.isArray(state.dailyMailOutbox)||!state.dailyMailOutbox.length)return;
  const api=sharedEconomy();if(!api?.recordResearchMail)return;flushing=true;
  try{for(const item of [...state.dailyMailOutbox]){
   const n=nodes[item.id];if(!n||!Number.isSafeInteger(item.rank)||!Number.isSafeInteger(item.at))continue;
   const r=await api.recordResearchMail(item.id,item.rank,n.name,n.family,item.at);if(!r?.ok)break;
   const live=restore(localStorage.getItem(key));live.dailyMailOutbox=(live.dailyMailOutbox??[]).filter(x=>!(x.id===item.id&&x.rank===item.rank&&x.at===item.at));
   localStorage.setItem(key,JSON.stringify(live));state=live;
  }}catch{}finally{flushing=false;}
 }
 const top=dom('div','res-top'),back=dom('a','res-back','Command'),wallet=dom('div','res-stock');
 back.href='#command';top.append(back,wallet);root.append(top);
 const frontier=dom('section','res-frontier'),subtitle=dom('p','res-preview-note','RESEARCH · Completed ranks apply to supported systems. Alliance research opens the shared Alliance command; unavailable mechanics are marked future.');root.append(frontier,subtitle);
 const picker=dom('div','res-picker'),tree=dom('div','res-tree'),detail=dom('article','res-detail'),job=dom('div','res-job'),notice=dom('p','res-notice');
 notice.setAttribute('role','status');root.append(picker,tree,detail,notice,job);
 const lab=dom('details','res-lab'),labTitle=dom('summary',null,'Research supply operation'),labText=dom('p'),labButton=dom('button','res-action'),labRush=dom('button','res-action'),labClaim=dom('button','res-action','Claim first capture supplies'),labTrack=dom('button','res-action','Open map');lab.append(labTitle,labText,labClaim,labTrack,labButton,labRush);root.insertBefore(lab,picker);
 const resources=stockNames.map(name=>{const slot=dom('span',null,name),out=dom('b');slot.append(out);wallet.append(slot);return out});
 const taskLabel=dom('p','res-task-label'),progress=dom('progress'),collectButton=dom('button','res-action');
 progress.max=100;progress.setAttribute('aria-label','Research progress');collectButton.type='button';const partialButton=dom('button','res-action','−3 minutes · 1 Core');partialButton.type='button';partialButton.hidden=true;const rushButton=dom('button','res-action');rushButton.type='button';rushButton.hidden=true;job.append(taskLabel,progress,collectButton,partialButton,rushButton);
 const caption=dom('p','res-indicator','Separate lab supplies · 4 personal technology trees · Alliance command shortcut');picker.append(caption);
 const choose=(b,focus=true)=>{if(b.id==='alliance'){if(window.FoundationAllianceOpen)window.FoundationAllianceOpen('research');else location.hash='alliance';return}selected=b;choice=null;announcement='';render();root.scrollTop=0;if(focus)tree.querySelector('button')?.focus({preventScroll:true})};
 for(const [i,b] of branches.entries()){
  const button=dom('button','res-branch'),copy=dom('span','res-branch-label'),art=dom('img','res-branch-emblem');
  const title=dom('img','res-branch-title-render'),fallback=dom('span','res-branch-title-fallback',b.name);
  title.alt='';title.setAttribute('aria-hidden','true');title.width=608;title.height=84;
  title.onload=()=>copy.setAttribute('data-title-ready','');
  title.onerror=()=>copy.removeAttribute('data-title-ready');
  copy.append(fallback,title);if(['economy','alliance'].includes(b.id))title.src=suffix+'lettering/'+b.id+'-hangar-match-v5.webp';
  button.type='button';art.src=suffix+b.art+'.webp';art.alt='';art.width=108;art.height=72;button.dataset.branch=b.id;
  const rank=dom('small','res-branch-rank',['I','II','III','IV','V'][i]);
  rank.setAttribute('aria-hidden','true');button.append(rank,copy,art);
  picker.append(button);button.onclick=()=>choose(b);
 }
 const treeTop=dom('div','res-tree-top'),branchBack=dom('button','res-back','Branches'),branchName=dom('h2'),board=dom('div','res-board');
 branchBack.type='button';treeTop.append(branchBack,branchName);const tabs=dom('div','res-tabs');for(const b of branches){const t=dom('button','res-tab',b.name.replace('Map & Logistics','Logistics').replace('Fleet Engineering','Engineering'));t.type='button';t.dataset.branch=b.id;t.onclick=()=>choose(b);tabs.append(t)}tree.append(treeTop,tabs,board);let drawn=null,cells=[];
 branchBack.onclick=()=>{selected=null;choice=null;announcement='';render();root.scrollTop=0;picker.querySelector('button')?.focus({preventScroll:true})};
 const wires=(branch)=>{
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('aria-hidden','true');
  const height=(1+Math.max(...branch.nodes.map(n=>n.row)))*128;
  svg.setAttribute('viewBox','0 0 300 '+height);svg.setAttribute('preserveAspectRatio','none');
  for(const child of branch.nodes)for(const p of child.parents){
   const parent=branch.nodes[p];
   // Earlier-tier rank requirements remain in the upgrade popup and engine.
   // Drawing their long edges across later rows makes the tree look duplicated.
   if(parent.tier!==child.tier || child.row-parent.row!==1) continue;
   const x=parent.col*100+50,y=parent.row*128+119,x2=child.col*100+50,y2=child.row*128+9,m=(y+y2)/2;
   const path=document.createElementNS('http://www.w3.org/2000/svg','path');
   path.setAttribute('d','M'+x+' '+y+' V'+m+' H'+x2+' V'+y2);
   svg.append(path);
  }
  return svg;
 };
 function draw(){
  drawn=selected; branchName.textContent=selected.name; board.dataset.branch=selected.id;
  board.replaceChildren(wires(selected));
  for(const t of tabs.children)t.setAttribute('aria-pressed',String(t.dataset.branch===selected.id));
  const groups=Object.groupBy?Object.groupBy(selected.nodes.filter(n=>n.tier),n=>n.tier):selected.nodes.filter(n=>n.tier).reduce((m,n)=>((m[n.tier]??=[]).push(n),m),{});
  for(const [tier,ns] of Object.entries(groups)){const label=dom('div','res-tier','TIER '+['I','II','III'][tier-1]+' · HQ '+Math.min(...ns.map(n=>n.hq))+'–'+Math.max(...ns.map(n=>n.hq)));label.style.gridRow=ns[0].row;label.style.gridColumn='1 / -1';board.append(label)}
 
  cells=selected.nodes.map(n=>{
   const cell=dom('button','res-node'),m=dom('small');
   cell.type='button';cell.style.gridColumn=n.col+1;cell.style.gridRow=n.row+1;
   const plate=dom('span','res-hex'),art=dom('img','res-node-art');art.src=suffix+'roman-icons/'+n.family+'.webp';art.alt='';art.width=144;art.height=144;plate.append(art,m);
   const label=dom('b',null,n.name.replace(/ (III|II|I)$/,'')),roman=dom('span','res-roman',['I','II','III'][n.tier-1]),hqLabel=dom('span','res-hq-label','HQ '+n.hq);label.append(roman);cell.append(plate,label,hqLabel);board.append(cell);
   cell.onclick=()=>{choice=n;inspectedRank=Math.min(n.maxRank,(state.levels[n.id]||0)+1);announcement='';render();detail.querySelector('button')?.focus({preventScroll:true})};
   return {n,cell,m};
  });
 }
 const detailArt=dom('img','res-detail-art');detailArt.alt='';detailArt.width=100;detailArt.height=100;const title=dom('h3'),desc=dom('p'),tags=dom('p','res-quote'),gate=dom('p','res-gate'),action=dom('button','res-action','Start research');
 const ranks=dom('div','res-ranks'),prereq=dom('p','res-gate'),allRanks=dom('p','res-quote');const close=dom('button','res-close','Close');close.type='button';close.onclick=()=>{choice=null;render()};action.type='button';detail.append(close,detailArt,title,ranks,desc,tags,allRanks,prereq,gate,action);
 function render(){
  resources.forEach((r,i)=>{r.textContent=state.stock[i]});
  const api=sharedEconomy(),hq=api?.rank?.()??1,w=api?.wallet?.()??{};
  const frontierText=api?'HQ '+hq+' · '+(w[PRISM]??0).toLocaleString()+' Prism Cores':'Connecting to HQ…';
  if(frontier.textContent!==frontierText)frontier.textContent=frontierText;
  const supply=labOffer(state.lab?.hq??hq),labReady=state.lab&&Date.now()>=state.lab.end;
  labTitle.textContent='Research supply operation'+(state.lab?(labReady?' · Ready':' · '+clock(state.lab.end-Date.now())):'');labText.textContent=state.lab?(labReady?'Supply shipment ready':'Operation running · '+clock(state.lab.end-Date.now())):supply.reward.map((n,i)=>n+' '+stockNames[i]).join(' · ')+' · '+clock(supply.time*1000);
  labButton.textContent=state.lab?(labReady?'Collect supplies':'Operation running'):'Start lab operation';labButton.disabled=!!state.lab&&!labReady;
  const facility=api?.facilityView?.();
  labClaim.hidden=!facility?.captured||state.facilityCaptureClaimed===true;
  labTrack.hidden=!facility||facility.captured;
  if(facility){labTitle.textContent='Morrow research facility'+(state.lab?(labReady?' · Ready':' · '+clock(state.lab.end-Date.now())):'');
   if(!facility.supplyUnlocked&&!state.lab){labText.textContent='Scout and reclaim Morrow Research Facility to unlock repeat supply operations.';labButton.disabled=true;labButton.textContent='Facility occupied';}
   else if(!state.lab)labButton.textContent='Start facility supply operation';
  }
  const lq=state.lab&&rushQuote(state.lab.end,Date.now());labRush.hidden=!lq;labRush.disabled=!lq||(w[PRISM]??0)<lq.cores;labRush.textContent=lq?'Finish operation · '+lq.cores+' Cores':'';
 
  const active=state.job,now=Date.now();job.hidden=!active;
  if(active){
   progress.value=active.end<=active.start?100:100*Math.max(0,Math.min(1,(now-active.start)/(active.end-active.start)));
   const ready=now>=active.end;
   taskLabel.textContent=nodes[active.id].name+(ready?' · Complete':' · '+clock(active.end-now));
   collectButton.textContent='Collect';collectButton.disabled=!ready;
   const q=rushQuote(active.end,now);partialButton.hidden=ready||!q||q.cores<=1;partialButton.disabled=(sharedEconomy()?.wallet?.()?.[PRISM]??0)<1;rushButton.hidden=ready||!q;rushButton.disabled=!q||(sharedEconomy()?.wallet?.()?.[PRISM]??0)<q.cores;rushButton.textContent=q?'Finish · '+q.cores+' Prism Core'+(q.cores===1?'':'s'):'';
  }
  picker.hidden=!!selected;tree.hidden=!selected;detail.hidden=!choice;
  if(selected){
   if(drawn!==selected)draw();
   for(const {n,cell,m} of cells){
    const q=quote(state,n.id,sharedEconomy()?.rank?.()??1); cell.setAttribute('aria-pressed',String(choice?.id===n.id));
    m.textContent=q.rank===n.maxRank?'MAX':(q.rank||0)+'/'+n.maxRank;cell.dataset.upgrading=String(state.job?.id===n.id);cell.setAttribute('aria-label',n.name+' '+m.textContent+' · HQ '+n.hq+(state.job?.id===n.id?' · Upgrading':''));cell.dataset.open=String(q.requires<=hq&&nodes[n.id].dependencies.every(p=>(state.levels[p.id]||0)>=p.rank)||!!q.rank);cell.dataset.future=String(!!n.future||selected.id==='alliance'||n.family==='emergency-recall');
   }
  }
  if(choice){
   const q=quote(state,choice.id,sharedEconomy()?.rank?.()??1);
   title.textContent=choice.name;if(detailArt.dataset.family!==choice.family){detailArt.dataset.family=choice.family;detailArt.src=suffix+'roman-icons/'+choice.family+'.webp'}
   const offer=researchTimeOffer(state,choice.id,inspectedRank,sharedEconomy()?.rank?.()??1),node=nodes[choice.id];desc.textContent=offer.effect+(choice.future||node.branch==='alliance'||node.family==='emergency-recall'?' · Future system':' · Applied on collection');
   if(ranks.dataset.node!==choice.id||Number(ranks.dataset.rank)!==inspectedRank){ranks.dataset.node=choice.id;ranks.dataset.rank=inspectedRank;ranks.replaceChildren(...choice.ranks.map((v,i)=>{const b=dom('button','res-rank-button','R'+(i+1));b.type='button';b.setAttribute('aria-pressed',String(i+1===inspectedRank));b.onclick=()=>{inspectedRank=i+1;render()};return b}))}
   tags.textContent='Rank '+inspectedRank+' · HQ '+offer.requires+' · '+offer.cost.map((n,i)=>n+' '+stockNames[i]).join(' · ')+' · '+clock(offer.time*1000)+(offer.researchTimePct?' ('+offer.researchTimePct+'% faster)':'')+' · '+Math.ceil(offer.time/180)+' Core'+(Math.ceil(offer.time/180)===1?'':'s');
   const familyNodes=Object.values(nodes).filter(n=>n.branch===node.branch&&n.family&&n.family===node.family);
   const familyTotal=familyNodes.reduce((sum,n)=>sum+(n.ranks[(state.levels[n.id]||0)-1]||0),0),familyMax=familyNodes.reduce((sum,n)=>sum+n.ranks.at(-1),0);
   allRanks.textContent='Rank values: '+choice.ranks.join(' / ')+' · current '+q.rank+'/'+choice.maxRank+(familyNodes.length?' · Family total: '+familyTotal+'% / '+familyMax+'% max':'');
   prereq.textContent=node.dependencies.length?'Needs '+node.dependencies.map(p=>nodes[p.id].name+' R'+p.rank).join(' • '):'No prerequisite research';
   gate.textContent=q.why;action.disabled=!q.enabled||inspectedRank!==q.rank+1;action.textContent=q.rank===choice.maxRank?'Maximum rank':inspectedRank!==q.rank+1?'View only · next is R'+(q.rank+1):'Start rank '+(q.rank+1);
 
  }
  updateBadges(now);
  const msg=announcement||(!canSave?'Storage unavailable. Research will not save after closing.':'');
  if(notice.textContent!==msg)notice.textContent=msg;
 }
 labTrack.onclick=()=>{location.hash='#map';};
 labClaim.onclick=()=>{
  const claim=()=>{try{state=restore(localStorage.getItem(key));const captured=sharedEconomy()?.facilityView?.()?.captured===true;
   const reward=claimFacilitySupplies(state,captured);if(!reward)return;
   if(!store()){state=restore(localStorage.getItem(key));return;}
   announcement='First capture supplies collected.';render();}catch{}};
  if(globalThis.navigator?.locks?.request)void navigator.locks.request('foundation-research-facility-claim',claim);else claim();
 };
 labButton.onclick=()=>{if(state.lab){if(collectLab(state,Date.now())){store();announcement='Research supplies collected.'}}else if((!sharedEconomy()?.facilityView?.()||sharedEconomy()?.facilityView?.()?.supplyUnlocked)&&startLab(state,sharedEconomy()?.rank?.()??1,Date.now())){store();announcement='Lab operation started.'}render()};
 labRush.onclick=async()=>{const api=sharedEconomy(),job=state.lab,q=job&&rushQuote(job.end,Date.now());if(!q||!api||!await confirmCore(q.cores,'Finish lab supply operation'))return;if(!state.lab||state.lab.start!==job.start||state.lab.end!==job.end)return render();const current=rushQuote(state.lab.end,Date.now(),q.cores);if(!current||!api.spend({[PRISM]:current.cores}))return;state.lab.end-=current.ms;state.lab.rushedMs=(state.lab.rushedMs??0)+current.ms;store();render()};
 action.onclick=()=>{if(choice&&inspectedRank===(state.levels[choice.id]||0)+1&&begin(state,choice.id,Date.now(),sharedEconomy()?.rank?.()??1)){store();choice=null;announcement='Research started.';render()}};
 const rushResearch=async cores=>{const api=sharedEconomy(),job=state.job,offer=job&&rushQuote(job.end,Date.now(),cores);if(!offer||!api||!await confirmCore(offer.cores,'Shorten research'))return;
   if(!state.job||state.job.start!==job.start||state.job.end!==job.end||state.job.id!==job.id)return render();const q=rushQuote(state.job.end,Date.now(),offer.cores);if(!q)return render();
   if(!api.spend({[PRISM]:q.cores})){announcement='Not enough Prism Cores';return render();}
   state.job.end-=q.ms;state.job.rushedMs=(state.job.rushedMs??0)+q.ms;store();announcement='Research timer shortened.';render();};
 rushButton.onclick=()=>rushResearch(Infinity);partialButton.onclick=()=>rushResearch(1);
 collectButton.onclick=()=>{const at=Date.now(),result=collect(state,at);if(result){state.dailyMailOutbox=Array.isArray(state.dailyMailOutbox)?state.dailyMailOutbox:[];state.dailyMailOutbox.push({id:result.id,rank:result.rank,at});if(store())void flushResearchMail();announcement=nodes[result.id].name+' rank '+result.rank+' recorded.';render()}};
 function updateBadges(now=Date.now()){
  const branch=readyResearchBranch(state,now),ready=!!branch;
  for(const link of document.querySelectorAll('[data-key="hq"],[data-command="research"]')){
   if(link.dataset.researchReady!==String(ready)){
    link.dataset.researchReady=String(ready);
    if(link.dataset.key==='hq'){syncCommandReadyLabel(link);continue;}
    if(ready){link.dataset.researchPriorLabel=link.getAttribute('aria-label')??'';link.setAttribute('aria-label',(link.dataset.researchPriorLabel||'Research')+' · Research complete')}
    else if(link.dataset.researchPriorLabel!==undefined){const previous=link.dataset.researchPriorLabel;if(previous)link.setAttribute('aria-label',previous);else link.removeAttribute('aria-label');delete link.dataset.researchPriorLabel}
   }
  }
  for(const item of root.querySelectorAll('.res-branch, .res-tab'))item.dataset.researchReady=String(!!branch&&item.dataset.branch===branch);
 }
 window.addEventListener('storage',e=>{if(e.key===key){state=restore(e.newValue);render()}});
 setInterval(()=>{if(!root.hidden)render();else updateBadges()},1000);
 setInterval(flushResearchMail,5000);void flushResearchMail();
 render();return {refresh:render};
}
