import {createGridSurges} from './grid-surge.mjs?rev=13';
import {WAVE_MS,waveReached,drawBlackoutPulse} from './blackout-pulse.mjs?rev=38';
import {createProgression} from './progression.mjs?rev=43-heart-reboot-1-tail-chase-1';
import {PASS_MS} from './ship-combat.mjs';
import {createBlackout} from './blackout.mjs?rev=21';
import {campaignConfig,starters,firstGroup,secondGroup,moduleSpecs,starterEMP,lateHeart,practice,timing,workTime} from './campaign-config.mjs?rev=41';
export function createCampaign({atlas,placements,home,choose,chooseScout,dirty,activeShip,activeHull=activeShip,isBusy,hasFlights=isBusy,enableCombat=true,readPlayerHQ=()=>null,onTestHQChange=()=>{}}){
 const $=s=>document.querySelector(s),byId=new Map(placements.map(b=>[b.id,b]));
 const cfg=campaignConfig(atlas.sites,placements), districts=new Map(cfg.districts.map(d=>[d.id,d]));
 const storage=(()=>{try{return window.localStorage;}catch{return null;}})();
 const get=k=>{try{return JSON.parse(storage?.getItem(k)??'null');}catch{return null;}};
 const hqTest=$('#emp-test-hq'),hqLevel=$('#emp-test-hq-level');
 function refreshTestHQ(){
  if(!hqTest)return;
  const hq=engine.snapshot().hq,max=hq>=cfg.maxHQ,busy=hasFlights();
  const label=`HQ ${hq}`;
  if(hqLevel?.textContent!==label)hqLevel.textContent=label;
  hqTest.disabled=max||busy;
  hqTest.title=max?'Highest map test HQ':busy?'Available when all ships are home':'Raise HQ by one level';
 }
 const fogKey='vice-clifftops-emp-fog-v1';
 const savedFog=get(fogKey);
 const engine=createProgression({...cfg,shipCombat:enableCombat},{storage});
 const surges=createGridSurges({storage,home});
 const trails=new WeakMap(),pulses=new Map();
 let westernDebrief=null;
 const potential=cfg.districts.filter(d=>!d.future&&placements.some(b=>b.zone===d.id));
 const surveyQueue=new Set(Array.isArray(savedFog?.surveyQueue)?savedFog.surveyQueue.filter(id=>potential.some(d=>d.id===id)):[]);
 let saveTimer,selected=null,message='',scoutTarget=null,fieldCache=[],viewKnown=new Set(engine.snapshot().discovered);
 const init=[{x:home.u,y:home.v,r:38}];
 for(const id of starters){const d=districts.get(id);init.push({x:d.u,y:d.v,r:34});}
 const fog=createBlackout({bounds:atlas.bounds,initial:init,saved:savedFog,onChange:()=>{if(!saveTimer)saveTimer=setTimeout(saveFog,650);}});
 function saveFog(){clearTimeout(saveTimer);saveTimer=null;if(fog.bridgeNarrowGaps())dirty();try{storage?.setItem(fogKey,JSON.stringify({...fog.exportState(),surveyQueue:[...surveyQueue]}));}catch{}}
 if(savedFog&&fog.bridgeNarrowGaps())saveFog();
 addEventListener('pagehide',saveFog);
 const known=d=>!!d&&viewKnown.has(d.id??d);
 const see=b=>!!b&&(b===home||known(districts.get(b.zone))&&fog.isSeen(b.u,b.v));
 const moduleName=id=>cfg.modules.find(m=>m.id===id)?.name??'EMP module';
 const reason=a=>({
  'starter-emp-required':'Gather at Siltstep Protection Relay first to get your starter EMP module',
  'hq-locked':`Travel unavailable · HQ ${a.minHQ} required`,
  'uncharted-sector':'Travel unavailable · sector not yet available',
  'prior-objective':'Clear the previous EMP objective first',
  'prior-survey':'Scout Hollow Supply Fields before heading to Old Static Exchange',
  'survey-returning':'Wait for the scout to dock and file its report',
  'emp-protection':`Equip ${moduleName(a.moduleId)} on this ship`,
  'supports-online':`Disable ${a.missing?.length??0} support buildings first`,
  'support-offline':'Support is offline',
  'retaliation-charging':'Powering up to attack · Cannot disable',
  'fortress-offline':`Heart is offline · ${Math.max(1,Math.ceil(((a.until??0)-Date.now())/1000))}s to reboot`,
  'module-already-recovered':'EMP module recovered · equip it on your ship',
  'already-charted':'Shelf already charted · choose one of its buildings',
  'wrong-action':'No mission at this site',
  'skin-locked':'Both shield and hull must be full to change skins',
  'ship-repairing':'Too little shield · wait until 10% to launch',
  'ship-on-mission':'Your ship is already deployed',
  'destination-busy':'A march is already working at this site'
 })[a.reason]??'Travel unavailable';
 function action(b){
  if(!b)return null;const d=districts.get(b.zone);
  if(b.scout)return 'scout';
  if(d?.recovery?.site===b.id&&(!d.reusableRelay||!engine.owns(d.recovery.id)))return 'recover';
  if(d?.type==='ai')return 'attack';
  if(d?.gather?.[b.id])return 'gather';
  return null;
 }
 function usable(b){
  if(!b)return {ok:false,reason:'wrong-action'};
  if(activeHull()&&!engine.shipReady(activeHull()))return {ok:false,reason:'ship-repairing'};
  if(westernDebrief&&b.zone==='west-static'&&(westernDebrief.zone==='west-front'||!b.scout&&action(b)==='recover'))return {ok:false,reason:'survey-returning'};
  if(b.scout)return engine.access(b.zone,{shipId:activeShip(),action:'scout',targetId:b.id});
  if(!see(b))return {ok:false,reason:'uncharted-sector'};
  if(districts.get(b.zone)?.supportIds?.includes(b.id)&&surges.locksSupport(b.zone))return {ok:false,reason:'retaliation-charging'};
  return engine.access(b.zone,{shipId:activeShip(),action:action(b),targetId:b.id});
 }
 function primaryMission(){
  const s=engine.snapshot();
  if(!s.owned.includes(starterEMP.id))return {relay:'siltstep',label:'Gather at Siltstep Relay · guaranteed EMP'};
  if(s.hq===1){
   const group=practice.filter(id=>!s.objectives.includes(id));
   if(group.length)return {group,label:'Practise on nearby AI · disable supports first'};
   return {relay:'quartz-switch',label:'Practice complete · Quartz opens at HQ 2'};
  }
  if(!s.owned.includes(moduleSpecs[0].id))return {relay:'quartz-switch',label:known(districts.get('quartz-switch'))?'Recover the Quartz EMP module':'Scout northwest · white relay'};
  const more=firstGroup.filter(id=>!s.objectives.includes(id));
  if(more.length)return {group:more,module:moduleSpecs[0].id,label:`Clear the first EMP group · ${3-more.length}/3`};
  if(!s.owned.includes(moduleSpecs[1].id)){
   if(westernDebrief)return {label:westernDebrief.zone==='west-front'?'Hollow Supply Fields charted · scout returning':'Old Static Exchange charted · scout returning'};
   if(!known('west-front')&&!known('west-static'))return {relay:'west-front',label:'Scout Hollow Supply Fields · western approach'};
   return {relay:'west-static',label:known('west-static')?'Recover the West Static EMP module':'Scout Old Static Exchange · western relay'};
  }
  const next=secondGroup.filter(id=>!s.objectives.includes(id));
  if(next.length)return {group:next,module:moduleSpecs[1].id,label:`Clear the second EMP group · ${3-next.length}/3`};
  if(s.hq<8)return {group:[lateHeart],label:'Frontier objectives complete · Coalglass opens at HQ 8'};
  if(!s.objectives.includes(lateHeart))return {group:[lateHeart],label:'HQ 8 · suppress the Coalglass Heart'};
  return {label:'Coalglass cleared · scout Ossuary Yard for Prism Core drops'};
 }
 function mission(){
  const main=primaryMission();
  if(westernDebrief)return main;
  const next=[...surveyQueue].map(id=>districts.get(id)).find(d=>d&&!known(d)&&engine.gate(d.id,activeShip()).ok);
  if(!next||next.id===main.relay||next.id===main.group?.[0])return main;
  return {recon:next.id,label:'Scout '+next.name+' · exposed along your route'};
 }
 function scoutThis(d,label='Scout '+d.name){
  scoutTarget={id:'scout-'+d.id,role:'beacon',zone:d.id,name:label,u:d.u,v:d.v,scout:true,flightPoint:[d.u,d.v],orbitLimit:0};
  chooseScout(scoutTarget,{tracked:true});
 }
 function queueExposed(){
  // Only deliberate map-ready shelf centres count; passing a single edge tile does not.
  let added=false;
  for(const d of potential)if(!known(d)&&fog.isSeen(d.u,d.v)&&!surveyQueue.has(d.id)){
   surveyQueue.add(d.id);added=true;
  }
  if(added){saveFog();refresh();}
 }
 function aim(){
  const m=mission();
  if(m.recon){const d=districts.get(m.recon);scoutThis(d);return;}
  if(m.relay){
   const d=districts.get(m.relay),g=engine.gate(d.id,activeShip());
   if(!g.ok){say(reason(g));return;}
   if(known(d)){const b=byId.get(d.recovery?.site);if(b)choose(b,{tracked:true});return;}
   scoutTarget={id:'scout-'+d.id,role:'beacon',zone:d.id,name:m.label,u:d.u,v:d.v,scout:true,flightPoint:[d.u,d.v],orbitLimit:0};
   chooseScout(scoutTarget,{tracked:true});return;
  }
  if(m.group){
   const first=districts.get(m.group[0]),g=engine.gate(first.id,activeShip());
   if(!g.ok){say(reason(g));return;}
   const d=m.group.map(id=>districts.get(id)).find(d=>known(d));
   if(d){
    const offline=engine.siteStatus(d.id).disabled;
    choose(byId.get(d.supportIds.find(id=>!offline.includes(id))??d.heartId),{tracked:true});return;
   }
   scoutTarget={id:'scout-'+first.id,role:'beacon',zone:first.id,name:'Scout '+first.name,u:first.u,v:first.v,scout:true,flightPoint:[first.u,first.v],orbitLimit:0};
   chooseScout(scoutTarget,{tracked:true});
  }
 }
 function relayOptions(s){
  const el=$('#emp-equip'),id=s.equipped[activeShip()]??'';
  const sig=s.owned.join(',');
  if(el.dataset.owned!==sig){
   el.replaceChildren(new Option('No EMP module',''),...s.owned.map(x=>new Option(moduleName(x),x)));el.dataset.owned=sig;
  }
  el.value=id;el.disabled=isBusy()||!s.owned.length;$('#emp-chip').textContent=id?'EMP protected':'EMP not equipped';
 }
 function say(s){message=s;refresh();}
 function syncPlayerHQ(update=true){
  if(hasFlights())return false;
  let rank;
  try {rank=readPlayerHQ();}catch{return false;}
  if(typeof rank!=='number'||!Number.isFinite(rank)||rank<1)return false;
  // Read only: VICE rank gates Ember regions, not quest flags, payouts or progress.
  rank=Math.min(cfg.maxHQ,Math.floor(rank));
  if(rank<=engine.snapshot().hq)return false;
  engine.setHQ(rank);
  if(update){refresh();dirty();}
  return true;
 }
 function refresh(){
  syncPlayerHQ(false);
  const s=engine.snapshot(),m=mission();
  $('#emp-objective').textContent=m.label;

  $('#emp-mission').disabled=isBusy()||(!m.relay&&!m.group&&!m.recon);
  $('#emp-stock').textContent=Object.entries(s.resources).map(([k,v])=>k+' '+v).join(' · ')||'No resources recovered';
  $('#emp-log').textContent=message;$('#emp-log').hidden=!message;
  relayOptions(s);refreshTestHQ();
  const survey=$('#emp-survey'),sites=cfg.districts.filter(d=>!d.future&&d.type!=='ai'&&!d.recovery&&!known(d)&&engine.gate(d.id,activeShip()).ok);
  const signature=sites.map(d=>d.id).join(',');
  if(survey.dataset.sites!==signature){
   survey.replaceChildren(new Option('Choose a neutral shelf…',''),...sites.map(d=>new Option(d.name,d.id)));survey.dataset.sites=signature;
  }
  survey.disabled=isBusy()||!sites.length;
  fieldCache=engine.blockedFields(activeShip());
 }
 function offline(b){
  const a=engine.siteStatus(b.zone);return a.offline||a.disabled.includes(b.id);
 }
 function fogged(x,y){return !fog.isSeen(x,y);}
 function bonus(b){return b?engine.gatherBonus(b.zone,b.id):null;}
 function darkDistricts(){return cfg.districts.filter(d=>d.type==='ai'&&known(d)&&engine.siteStatus(d.id).offline).map(d=>d.id);}
 function startBlackoutPulse(id,t,eligible){
  const d=districts.get(id),heart=byId.get(d?.heartId);if(!d||!heart)return;
  const arms=eligible.map(link=>byId.get(link.targetId)).filter(Boolean).filter(b=>see(b)&&action(b)==='gather')
   .map(b=>({bearing:Math.atan2(b.v-heart.v,b.u-heart.u),reach:Math.hypot(b.u-heart.u,b.v-heart.v)+2}));
  pulses.set(id,{u:heart.u,v:heart.v,radius:Math.max(21,...arms.map(a=>a.reach)),arms,started:t});
 }
 function drawPulses(ctx,view,t,reduced){
  for(const [id,pulse] of pulses){
   if(t-pulse.started>=WAVE_MS){pulses.delete(id);continue;}
   drawBlackoutPulse(ctx,pulse,view,t,reduced);
  }
 }
 function drawBonuses(ctx,view,t){
  if(view.scale<.62)return;
  const drawn=new Set();
  for(const link of cfg.gatherBoosts??[]){
   if(drawn.has(link.targetId))continue;drawn.add(link.targetId);
   const b=byId.get(link.targetId),boost=bonus(b);
   if(!see(b)||!boost||!waveReached(pulses.get(boost.heartDistrict),b,t))continue;
   const x=(b.u-view.center[0])*view.scale+view.w/2,y=(b.v-view.center[1])*view.scale+view.h/2+12;
   if(x<0||y<0||x>view.w||y>view.h)continue;
   ctx.save();ctx.font='800 11px system-ui';ctx.textAlign='center';ctx.lineWidth=3.5;ctx.strokeStyle='#101819';ctx.fillStyle='#e4cc85';
   const badge=boost.coreChance?'2× · CORE DROP':'2×';ctx.strokeText(badge,x,y);ctx.fillText(badge,x,y);ctx.restore();
  }
 }
 function draw(ctx,view){
  for(const f of fieldCache){
   const d=districts.get(f.id);if(!known(d))continue;
   fog.drawField(ctx,{...f,selected:selected?.zone===f.id},view);
   if(view.scale<.52)continue;
   const x=(f.x-view.center[0])*view.scale+view.w/2,y=(f.y-view.center[1])*view.scale+view.h/2;
   ctx.save();ctx.font='700 10px system-ui';ctx.textAlign='center';ctx.fillStyle='#e8aa99';ctx.strokeStyle='#10181b';ctx.lineWidth=2.8;
   ctx.strokeText('EMP',x,y-f.r*view.scale-5);ctx.fillText('EMP',x,y-f.r*view.scale-5);ctx.restore();
  }
  fog.draw(ctx,view);
 }
 function reveal(id){
  const d=districts.get(id);if(!d)return;
  fog.reveal(d.u,d.v,33);engine.discover([id]);viewKnown.add(id);if(surveyQueue.delete(id))saveFog();dirty();
 }
 function tick(plan,s,t,replay){
  if(!plan||!s)return;
  if(s.done&&westernDebrief?.plan===plan){
   const zone=westernDebrief.zone;westernDebrief=null;
   say(zone==='west-front'?'Scout docked · Track now leads to Old Static Exchange.':'Scout docked · recover the West Static EMP at the relay.');
  }
  const trail=trails.get(plan)??{last:null,time:t};trails.set(plan,trail);
  let {last,time:lastTrace}=trail;
  const radius=plan.task==='scout'?20:14;
  const extend=pose=>{
   if(!pose?.visible||pose.inside){last=null;return false;}
   const p=pose.p,changed=last?fog.trace(last[0],last[1],p[0],p[1],radius):fog.reveal(p[0],p[1],radius);
   last=p;return changed;
  };
  if(!last||t-lastTrace>=38||s.done){
   let changed=false;
   // Recover the flown curve after a skipped frame, never draw a straight shortcut.
   if(replay&&last&&t-lastTrace>90){
    const end=Math.min(t,plan.epoch+(plan.wallTotal??plan.total)),steps=Math.ceil((end-lastTrace)/70);
    for(let i=1;i<steps;i++)changed=extend(replay(lastTrace+(end-lastTrace)*i/steps))||changed;
   }
   if(extend(s)||changed)dirty();
   trail.last=last;trail.time=t;
   if(s.done){trails.delete(plan);if(saveTimer)saveFog();queueExposed();}
  }
  if(plan.task==='scout'&&s.phase==='At destination'&&!plan.revealed){
   plan.revealed=true;const d=districts.get(plan.target.zone);if(d)fog.reveal(d.u,d.v,33);dirty();
  }
  const contactEnd=plan.epoch+(plan.contactMs==null?plan.ts?.[4]:plan.ts[3]+plan.contactMs);
  if(plan.missionId&&!plan.resolved&&plan.contactMs!=null)engine.exchange(plan.missionId,t-plan.epoch-plan.ts[3]);
  if(plan.missionId&&!plan.resolved&&(t>=contactEnd||s.done)){
   const o=engine.finish(plan.missionId);if(!o.ok&&o.reason==='mission-not-ready')return;
   plan.resolved=true;
   if(!o.ok){say(reason(o));return;}
   if(o.type==='scout'){
    const zone=plan.target.zone;reveal(zone);
    if(!s.done&&(zone==='west-front'||zone==='west-static')&&!engine.snapshot().owned.includes(moduleSpecs[1].id)&&!(zone==='west-front'&&known('west-static'))){
     westernDebrief={zone,plan};say('Shelf charted. Its buildings are visible while your scout returns.');
    }else say('Shelf charted. You can now select its buildings.');
   }
   if(o.type==='gather')say(`Recovered ${o.amount} ${o.kind.toLowerCase()}${o.bonus?' · double haul':''}${o.prismCores?' · +1 Prism Core':''}.`);
   if(o.type==='recovery')say(o.first?'Starter EMP recovered. Driftgate and Cauter practice attacks are open.':o.obtained?`${moduleName(o.moduleId)} ${o.crafted?'assembled from fragments':'recovered'}. Equip it for the next sector.`:`No module this run. Recovered fragment ${o.fragments}/${o.fragmentsRequired}.`);
   if(o.type==='combat-partial')say((o.capped?'Emergency retreat. ':'Pass complete. ')+Math.ceil(o.remaining/1000)+'s of attack left here. Damage carries over.');
   if(o.type==='support-offline')say(o.supportsRemaining?`Support offline. ${o.supportsRemaining} left before the Heart.`:'All supports offline. The Heart is exposed.');
   if(o.type==='heart-offline'){reveal(plan.target.zone);surges.strike({id:plan.target.zone,name:districts.get(plan.target.zone)?.name??plan.target.name,u:plan.target.u,v:plan.target.v,height:plan.target.height},o.offlineUntil);const boosts=cfg.gatherBoosts.filter(b=>b.heartDistrict===plan.target.zone&&o.boostUntil>Date.now()&&(!b.bonusChance||engine.siteStatus(plan.target.zone).bonusSites.includes(b.targetId)));startBlackoutPulse(plan.target.zone,t,boosts);const boost=boosts[0];say(boost?`${boost.heartName} offline · ${boosts.map(b=>byId.get(b.targetId)?.name??'linked site').join(' and ')} · 2× hauls${plan.target.zone===lateHeart?' and chance of a Prism Core':''}.`:o.firstClear?'Heart offline. Salvage secured and the corridor stays open.':o.nextBoostAt>Date.now()?'Heart offline. Double gathering is still recharging.':'Heart offline again. Repeat salvage secured.');dirty();}
   refresh();return o;
  }
 }
 function targetFor(b,fields){
  const a=[b.u,b.v-10.5];if(b.scout)return b;
  const feasible=p=>!fields.some(d=>window.EmpRoutes.inside(p,d,3));
  if(feasible(a))return b;
  const points=Array.from({length:18},(_,i)=>[b.u+17*Math.cos(i*Math.PI/9),b.v+17*Math.sin(i*Math.PI/9)]);
  const p=points.find(feasible);return p?{...b,flightPoint:p}:null;
 }
 function describe(b){
  const d=districts.get(b?.zone),a=usable(b),mode=action(b);
  if(!a.ok){
   if(a.reason==='fortress-offline'){
    const state=engine.siteStatus(b.zone),secs=t=>Math.max(0,Math.ceil((t-Date.now())/1000));
    return `Heart reboots in ${secs(state.offlineUntil)}s${state.boostActive?` · 2× gather for ${secs(state.boostUntil)}s`:` · normal gathering${secs(state.nextBoostAt)?` · 2× recharges in ${secs(state.nextBoostAt)}s`:''}`}`;
   }
   return reason(a);
  }
  if(mode==='recover')return d.recovery.first?'Starter relay · your first gather guarantees EMP protection':'Signal Recovery · download flight data for a chance at an EMP module';
  if(mode==='scout')return 'Recon flight · reveal a narrow corridor and scout the destination';
  if(mode==='attack'){
   if(b.id!==d.heartId)return 'Disable this support to expose the Heart';
   const link=cfg.gatherBoosts.find(x=>x.heartDistrict===d.id);
   return link?`Heart exposed · shut it down to double hauls at ${byId.get(link.targetId)?.name??'its linked site'}`:'Heart exposed · disable it to secure the corridor';
  }
  const boost=bonus(b),kind=d.gather[b.id].kind.toLowerCase();
  if(boost)return `Double ${kind}${boost.workFactor?' · 30% faster':''}${boost.coreChance?' · chance of a Prism Core':''} · dispatch in ${Math.max(1,Math.ceil((boost.until-Date.now())/1000))}s`;
  const link=cfg.gatherBoosts.find(x=>x.targetId===b.id);
  if(link){
   const state=engine.siteStatus(link.heartDistrict),remaining=Math.ceil((state.nextBoostAt-Date.now())/1000);
   if(remaining>0&&!state.boostActive)return `Gather ${kind} at normal rate · 2× recharges in ${remaining}s`;
   return `Gather ${kind} · ${link.bonusChance?'chance of double hauls during':'double hauls during'} a ${link.heartName} blackout`;
  }
  return `Gather ${kind} · shelf already known`;
 }

 hqTest?.addEventListener('click',()=>{
  if(hasFlights()||engine.snapshot().hq>=cfg.maxHQ)return;
  engine.setHQ(engine.snapshot().hq+1);
  refresh();onTestHQChange();dirty();
 });
 $('#emp-equip').addEventListener('change',e=>{const o=engine.equip(activeShip(),e.target.value||null);say(o.ok?'Selected ship loadout updated.':reason(o));dirty();});
 $('#emp-mission').addEventListener('click',aim);
 $('#emp-survey').addEventListener('change',e=>{
  const d=districts.get(e.target.value);e.target.value='';
  if(!d||d.future||known(d)||d.recovery||d.type==='ai'||isBusy())return;
  const gate=engine.gate(d.id,activeShip());if(!gate.ok){say(reason(gate));return;}
  chooseScout({id:'scout-'+d.id,role:'beacon',zone:d.id,name:'Scout '+d.name,u:d.u,v:d.v,scout:true,flightPoint:[d.u,d.v],orbitLimit:0});
  $('#emp-settings').open=false;
 });
 refresh();
 return {cancel:engine.cancel,syncPlayerHQ,refreshTestHQ,see,known,draw,gridSurges:surges.frames,surgePreview:b=>b?.role==='heart'&&usable(b).ok?{id:b.zone,name:districts.get(b.zone)?.name??b.name,tier:surges.nextTier(b.zone),phase:'warning'}:null,drawPulses,drawBonuses,darkDistricts,bonus,offline,heartIntegrity:b=>b?.role==='heart'&&see(b)?engine.heartIntegrity(b.zone,b.id):null,heartReboot:b=>b?.role==='heart'&&see(b)?engine.heartReboot(b.zone,b.id):null,fogged,fields:()=>fieldCache,timing,shipState:engine.shipState,repair:engine.repair,repairRows:engine.repairRows,dock:engine.dock,shipReady:engine.shipReady,skinLocked:engine.skinLocked,attackPlan:b=>action(b)==='attack'?engine.attackPlan(b.zone,b.id,activeHull()):null,duration:b=>enableCombat&&action(b)==='attack'?PASS_MS:Math.round(workTime(action(b),b,districts.get(b.zone))*(action(b)==='gather'?(bonus(b)?.workFactor??1):1)),refresh,usable,reason,describe,action,targetFor,tick,select:b=>{selected=b;refresh();},say,
   button(b){const a=usable(b);return a.ok?({scout:'Scout shelf',recover:districts.get(b?.zone)?.recovery?.first?'Gather relay':'Recover signal',gather:bonus(b)?'Gather 2×':'Gather',attack:b?.role==='heart'?'Attack Heart':'Disable support'})[action(b)]??'Dispatch':'Unavailable';},
   reserve(b,ms){const permitted=usable(b);if(!permitted.ok){say(reason(permitted));return permitted;}const r=engine.dispatch({districtId:b.zone,shipId:activeShip(),combatId:activeHull(),action:action(b),targetId:b.id,durationMs:ms});if(!r.ok)say(reason(r));return r;},
   blockedClick(){say('Travel unavailable. Scout the highlighted mission or raise your HQ first.');},
   status:()=>engine.snapshot()};
}
