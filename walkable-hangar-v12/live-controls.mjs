// Walk-around terminals are small views of the live campaign, not a new save,
// fleet, economy, or fabrication queue. Only an explicit user button can act.
export const STATION_IDS=Object.freeze({charger:'cells',payload:'payload',relay:'signal',fab:'salvage'});
export const BENCH_MARCH=Object.freeze({shield:0,hull:1,drive:2});
const titles={cells:'Energy Cells',payload:'Virus Payload',signal:'Signal Data',salvage:'AI Salvage'};
const partTitles={lens:'Relay lens',coupler:'Shield coupler',recorder:'Flight recorder'};
const remaining=ms=>Math.ceil(Math.max(0,ms)/60000)+'m';
const grade=n=>n?'Mk '+n:'None';
const nfmt=n=>Math.round(n??0).toLocaleString('en-GB');
export const marchModel=(economy,fleet,slot)=>{
 const berth=fleet?.marches?.find(m=>m.slot===slot);if(!berth||!economy)return null;
 const id=berth.ship,ship=economy.ships.find(s=>s.id===id);if(!ship)return null;
 return {berth,ship,candidates:berth.candidates??[],job:economy.job?.ship===id?economy.job:null,occupied:economy.job,
  modules:(economy.quotes[id]??[]).map(q=>({...q,fitted:economy.installed[id]?.[q.id]??0,ready:economy.built[id]?.[q.id]??0,have:economy.parts[q.part]??0}))};
};
export function statusRows(economy,fleet,screen,workshop){
 if(!economy)return [];
 if(screen==='frontier')return (fleet?.marches??[]).slice(0,3).map(m=>['March '+(m.slot+1),m.name+' · '+m.status+(m.hull!=null?' · Hull '+m.hull+'% / Shield '+m.shield+'%':'')]);
 if(screen==='systems')return Object.entries(economy.stations).map(([id,level])=>[titles[id]??id,'Level '+level+(economy.job?.kind===id?' · Upgrading':'')]);
 const job=economy.job;
 return [['HQ','Level '+economy.hq],['Construction',job?(titles[job.kind]??'HQ')+' · '+remaining(job.remainingMs):'Ready'],['Fabrication',workshop?.job?remaining(workshop.job.remainingMs)+' · '+workshop.job.recipe:'Ready'],['Next HQ',economy.options?.hq?.why||'Ready to upgrade'],...Object.entries(economy.resources??{}).map(([k,v])=>[k,nfmt(v)])];
}
function element(doc,tag,text='',cls=''){const e=doc.createElement(tag);e.textContent=text;if(cls)e.className=cls;return e;}
export function openLiveTerminal({host,doc=document,id,api,fleet,upgrade,onShip=()=>{},caption,notice}){
 if(!api?.view||!api?.shipWorkshopView)return null;
 const el=(tag,text,cls)=>element(doc,tag,text,cls);
 let disposed=false,working=false,signature='',timer,selectedChoice=null;
 const section=el('section','','live-terminal'),readout=el('div','','live-terminal-readout'),message=el('p','','live-terminal-message');
 message.setAttribute('role','status');section.append(readout,message);host.replaceChildren(section);
 const btn=(label,action,disabled=false)=>{const b=el('button',label,'metal small');b.type='button';b.disabled=disabled;b.addEventListener('click',action);return b;};
 const row=(a,b)=>{const d=el('div','','live-terminal-row');d.append(el('strong',a),el('span',b));return d;};
 function refresh(force=false){
  if(disposed||working)return;
  const view=api.view(),workshop=api.shipWorkshopView(),marches=fleet?.view?.();
  if(!view||!workshop){readout.replaceChildren(el('p','Connecting to the campaign…'));return;}
  const station=STATION_IDS[id],slot=BENCH_MARCH[id];
  if(station){
   caption.textContent='Live station status. Open the existing HQ station upgrade menu to begin or speed up construction.';
   readout.replaceChildren(row(titles[station],'Level '+view.stations[station]),row('Next upgrade',view.options[station]?.why||'Ready to build'),btn('Open '+titles[station]+' upgrade',()=>upgrade(station)));
   return;
  }
  if(slot!=null){
   const data=marchModel(workshop,marches,slot);
   caption.textContent='March '+(slot+1)+' · live ship service. Assignment and modules use your existing fleet inventory.';
   if(!data){readout.replaceChildren(el('p','March data not available yet.'));return;}
   const {berth,ship,candidates,modules,job,occupied}=data;
   const sig=JSON.stringify([berth,modules,job&&Math.ceil(job.remainingMs/1000),occupied?.ship,candidates]);
   if(!force&&sig===signature)return;signature=sig;
   const art=el('img','','terminal-ship');art.src='../ember-frontier/assets/fleet/collection-native/'+encodeURIComponent(ship.id==='redwing-script'?'redwing-codex-v1':ship.id)+'.webp?satin-codex-v2&fleet-realism-v1';art.alt=ship.name;art.draggable=false;
   const picker=el('select','','live-terminal-picker');picker.setAttribute('aria-label','Change March '+(slot+1)+' ship');
   const current=el('option',ship.name+' · Assigned');current.value=ship.id;picker.append(current);
   for(const c of candidates.filter(c=>c.id!==ship.id)){const opt=el('option',c.name+(c.allowed?'':' · '+(c.reason||'Unavailable')));opt.value=c.id;opt.disabled=!c.allowed;picker.append(opt);}
   picker.value=candidates.some(c=>c.id===selectedChoice&&c.allowed)?selectedChoice:ship.id;
   const assign=btn('Assign to March '+(slot+1),()=>run(async()=>{
    // Recheck canonical current slot and assignment guard at click time.
    const r=fleet.assign(slot,picker.value);if(!r?.ok)return r;selectedChoice=null;onShip(picker.value);return r;
   }),picker.value===ship.id||!fleet?.assign);
   picker.onchange=()=>{selectedChoice=picker.value;assign.disabled=picker.value===ship.id;};
   const children=[art,row(ship.name,berth.status),row('Hull / Shield',ship.hull==null?'Awaiting readout':ship.hull+'% / '+ship.shield+'%'),picker,assign];
   const currentShipAction=request=>{
    const current=fleet?.view?.()?.marches?.find(m=>m.slot===slot);
    if(current?.ship!==ship.id)return {ok:false,reason:'March assignment changed. Review the updated terminal.'};
    return api.shipWorkshopAction(request);
   };
   if(job){children.push(row('Fabricating '+job.recipe+' Mk '+job.level,job.remainingMs>0?remaining(job.remainingMs):'Complete'));children.push(btn('Collect module',()=>run(()=>{
    const currentJob=api.shipWorkshopView()?.job;
    return currentJob?.ship===ship.id&&currentJob.remainingMs<=0?currentShipAction({action:'collect'}):{ok:false,reason:'Module not ready'};
   }),job.remainingMs>0));}
   else if(occupied)children.push(row('Fabricator','Occupied by another ship'));
   for(const module of modules){
    const card=el('article','','terminal-module');card.append(row(module.name,'Fitted '+grade(module.fitted)));
    if(module.ready>module.fitted)card.append(btn('Install '+grade(module.ready),()=>run(()=>currentShipAction({action:'equip',ship:ship.id,recipe:module.id})),ship.away||berth.status==='In flight'));
    else{
     const price=Object.entries(module.cost??{}).map(([k,v])=>k+' '+v).join(' · ');
     card.append(el('small',module.enabled?'Next '+grade(module.level)+' · '+remaining(module.durationMs)+' · '+module.partCount+' '+partTitles[module.part]+' (have '+module.have+') · '+price:module.why));
     card.append(btn('Fabricate '+grade(module.level),()=>run(()=>currentShipAction({action:'build',ship:ship.id,recipe:module.id})),!module.enabled||ship.away||berth.status==='In flight'));
    }children.push(card);
   }
   readout.replaceChildren(...children);return;
  }
  caption.textContent=id==='frontier'?'Live ships assigned to the three march stations.':id==='systems'?'Live station levels and construction status.':'Command centre: HQ progression, timers and current resources.';
  const rows=statusRows(view,marches,id,workshop),sig=JSON.stringify(rows);
  if(!force&&sig===signature)return;signature=sig;
  const children=rows.map(([a,b])=>row(a,b));
  if(id==='systems')for(const k of Object.keys(view.stations))children.push(btn('Upgrade '+titles[k],()=>upgrade(k)));
  if(id==='diagnostics')children.push(btn('Open HQ upgrade menu',()=>upgrade('hq')));
  if(!children.length)children.push(el('p','The live campaign connection is not ready.'));
  readout.replaceChildren(...children);
 }
 async function run(fn){
  if(working||disposed)return;
  working=true;for(const b of section.querySelectorAll('button,select'))b.disabled=true;
  try{const r=await fn();message.textContent=r?.ok?'Saved to your fleet.':r?.reason??'Action unavailable';}
  catch{message.textContent='Could not complete the action. Return to the campaign and retry.';}
  finally{working=false;signature='';refresh(true);}
 }
 notice.textContent='LIVE CAMPAIGN · EXISTING SAVE';
 refresh(true);
 timer=setInterval(()=>{if(!host.contains(doc.activeElement)||doc.activeElement?.tagName!=='SELECT')refresh();},1000);
 return ()=>{disposed=true;clearInterval(timer);section.remove();};
}
