import {chooseVirusPayload,showAIAdaptation} from './virus-deploy-ui.mjs?rev=manual-keyboard-1-ship-picker-1-max-equal-1&daytime-batch-v20';
import {scoutRevealRadius} from './research-logistics.mjs?rev=apply-1';
import {createRivetBriefing,rivetReviewEnabled,shouldBriefRecon,reconFilm,markReconSeen,reportBriefingId} from './rivet-briefing.mjs?rev=terminal-briefings-1';
import {claimPrivateRepairSupplies} from './private-repair-supplies.mjs?v=2';
import {createGridSurges,RETALIATION_CHARGE_MS,surgeFlightMs} from './grid-surge.mjs?rev=14-virus-authoritative-heart-timeline-1';
import {WAVE_MS,waveReached,drawBlackoutPulse} from './blackout-pulse.mjs?rev=38';
import {createProgression,gatherQuote} from './progression.mjs?research-facility-1&virus-ready-1&rev=virus-gameplay-1-save-safety-1-daily-1&offline-hq-2&roadmap-v19&overnight-fleet-entitlements-review-1&alliance-world-v2&daytime-batch-v20&review-v21&release-hotfix-2';
import {nextWesternObjective,OSSUARY,fallowPreparationComplete} from './frontier-chapter.mjs?rev=hq10-1-runoff-fragments-1&daytime-batch-v20';
import {PASS_MS} from './ship-combat.mjs';
import {createBlackout} from './blackout.mjs?rev=21';
import {campaignConfig,starters,firstGroup,secondGroup,moduleSpecs,starterEMP,lateHeart,practice,timing,workTime} from './campaign-config.mjs?rev=frontier-supply-1-hq10-1-runoff-fragments-1&daytime-batch-v20&review-v21';
// Read campaign progression in authored order; Track itself never assigns a march.
export function nextObjectiveTarget(group,{district,known,siteStatus,assigned,usable}){
 for(const id of group){
  const d=district(id);
  if(!d||!known(d))continue;
  const status=siteStatus(id);
  if(status.offline)continue;
  const todo=(d.supportIds??[]).filter(target=>!status.disabled.includes(target));
  // An assigned support is still online. It does not expose the Heart early.
  for(const target of todo.length?todo:[d.heartId]){
   if(target&&!assigned(id,target)&&usable(id,target))return target;
  }
 }
 return null;
}
export function createCampaign({atlas,placements,home,choose,chooseScout,dirty,activeShip,activeHull=activeShip,isBusy,hasFlights=isBusy,trackingBlocked=isBusy,hasReadyMarch=()=>true,mapTargetAssigned=()=>false,enableCombat=true,homeFleet=()=>[],readPlayerHQ=()=>null,onTestHQChange=()=>{}}){
 const $=s=>document.querySelector(s),byId=new Map(placements.map(b=>[b.id,b]));
 const cfg=campaignConfig(atlas.sites,placements), districts=new Map(cfg.districts.map(d=>[d.id,d]));
 const storage=(()=>{try{return window.localStorage;}catch{return null;}})();
 const briefReconPending=[];
 const reconQueued=new Set();
 const rivetBriefing=createRivetBriefing({document,storage,onIdle:showPendingRecon});
 const parentURL=(()=>{try{return window.parent.location.href;}catch{return '';}})();
 if(rivetReviewEnabled(window.location.href,parentURL))rivetBriefing.installReview();
 function showPendingRecon(){
  if(!briefReconPending.length||document.hidden)return;
  try{
   if(window.parent!==window&&window.parent.document.getElementById('game')?.dataset.screen!=='map')return;
   if(rivetBriefing.open({earned:true,zone:briefReconPending[0]}))briefReconPending.shift();
  }catch{/* A presentation issue can never interrupt the completed scout. */}
 }
 document.addEventListener('visibilitychange',showPendingRecon);
 try{window.parent.addEventListener('hashchange',()=>queueMicrotask(showPendingRecon));}catch{}
 const get=k=>{try{return JSON.parse(storage?.getItem(k)??'null');}catch{return null;}};
 const hqLevel=$('#emp-test-hq-level'),hqAdvance=$('#emp-hq-promote');
 function refreshTestHQ(){
  const completed=engine.settleBuild(); const rank=engine.rank(),ready=engine.canPromoteHQ();
  if(completed){showAdaptation(completed.adaptation);say(completed.kind==='hq'?'HQ '+rank+' unlocked':'Station level '+completed.target+' complete');onTestHQChange();dirty();}
  syncWaveVisuals();const waves=engine.waveImpact();if(waves.length){message='AI return wave reached HQ. Damage and virus losses recorded in Mail.';const log=$('#emp-log');if(log){log.textContent=message;log.hidden=false;}dirty();}
 const label='HQ '+rank;
  if(hqLevel?.textContent!==label)hqLevel.textContent=label;
  if(!hqAdvance)return;
  hqAdvance.hidden=false;
  hqAdvance.disabled=false;
  hqAdvance.textContent='HQ Stations';
 }
 const fogKey='vice-clifftops-emp-fog-v1';
 const savedFog=get(fogKey);
 let repairSuppliesReceived=false;
 try{
  repairSuppliesReceived=false; // Preview has no owner-only relief.
 }catch{} // The parent must be readable and on the exact own preview origin.
 const engine=createProgression({...cfg,economy:true,citadelCycles:true,researchCombatGate:true,fleetEntitlementGate:true,mailEnabled:true,virusCombat:true,offlineRecovery:true,dailyMissions:true,homeFleet:()=>homeFleet(),waveFlightMs:d=>{const p=byId.get(d.heartId)??d;return surgeFlightMs({u:p.u,v:p.v,height:p.height},home);},storageKey:'breakwater-economy-v2-campaign',shipCombat:enableCombat,onCampaignConflict:()=>queueMicrotask(()=>say('Breakwater was saved in another tab. Refresh this tab to keep playing.'))},{storage});
 // The map iframe remains loaded while other game screens are visible.
 // Capture the previous station/Pilot snapshot before settling any upgrades.
 engine.offlineActivity(document.hidden?'away':'active');
 function productionVisibility(){engine.offlineActivity(document.hidden?'away':'active');}
 document.addEventListener('visibilitychange',productionVisibility);
 addEventListener('pagehide',()=>engine.offlineActivity('away'));
 addEventListener('pageshow',()=>{if(!document.hidden)engine.offlineActivity('active');});
 setInterval(()=>{if(!document.hidden)engine.offlineActivity('active');},15000);
 const surges=createGridSurges({storage,home});
 function syncWaveVisuals(){
  for(const w of engine.pendingWaves()){
   const d=districts.get(w.sourceId),b=byId.get(d?.heartId);if(b)surges.ensureWave(w,{id:d.id,name:d.name,u:b.u,v:b.v,height:b.height});
  }
 }
 const trails=new WeakMap(),pulses=new Map();
 let westernDebrief=null;
 const potential=cfg.districts.filter(d=>!d.future&&placements.some(b=>b.zone===d.id));
 const surveyQueue=new Set(Array.isArray(savedFog?.surveyQueue)?savedFog.surveyQueue.filter(id=>potential.some(d=>d.id===id)):[]);
 const fieldRelief=repairSuppliesReceived&&window.parent.location.search==='?repair-supplies=field-relief-3k';
 let saveTimer,selected=null,message=fieldRelief?'Repair supplies received · +3,000 Signal data, +300 AI salvage, +150 Cells':repairSuppliesReceived?'Repair supplies received · +120 Signal data':'',scoutTarget=null,fieldCache=[],viewKnown=new Set(engine.snapshot().discovered);
 const init=[{x:home.u,y:home.v,r:38}];
 for(const id of starters){const d=districts.get(id);init.push({x:d.u,y:d.v,r:34});}
 const fog=createBlackout({bounds:atlas.bounds,initial:init,saved:savedFog,onChange:()=>{if(!saveTimer)saveTimer=setTimeout(saveFog,650);}});
 function saveFog(){clearTimeout(saveTimer);saveTimer=null;if(!engine.campaignWritable())return;if(fog.bridgeNarrowGaps())dirty();try{storage?.setItem(fogKey,JSON.stringify({...fog.exportState(),surveyQueue:[...surveyQueue]}));}catch{}}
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
  'prior-survey':a.districtId==='west-front'?'Scout Hollow Supply Fields before heading to Old Static Exchange':'Scout '+(districts.get(a.districtId)?.name??'the approach shelf')+' before continuing',
  'survey-returning':'Wait for the scout to dock and file its report',
  'emp-protection':`Recover ${moduleName(a.moduleId)} first`,
  'supports-online': a.missing?.length===1?'Disable the remaining support node to expose this Heart':a.missing?.length?`Disable all ${a.missing.length} remaining support nodes to expose this Heart`:'Disable the support nodes to expose this Heart',
  'support-offline':'Support is offline',
  'virus-payload-required':'Choose trained viruses for this attack. Train additional units in the Virus Lab.',
  'citadel-rescout':'AI has adapted · scout this Citadel again before attacking.',
  'citadel-strength-required':'Rebuilt defense exceeds this ship’s capacity. Return later with a stronger ship.',
  'citadel-cycle-claimed':'This Citadel cycle was already cleared.',
  'campaign-changed':'Breakwater was saved in another tab. Refresh this tab to keep playing.',
  'reward-save-unavailable':'Reward could not be saved; retry after storage is available.',
  'retaliation-charging':'Powering up to attack · Cannot disable',
  'fortress-offline':`Heart is offline · ${Math.max(1,Math.ceil(((a.until??0)-Date.now())/1000))}s to reboot`,
  'module-already-recovered':'This EMP module already protects your fleet',
  'research-scout-required':'Scout the research facility first',
  'research-capture-required':'Clear the AI guards before gathering here',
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
  if(b.facility){const f=engine.facilityView();if(f&&!f.captured)return f.scouted?'attack':'scout';}
  if(d?.recovery?.site===b.id&&engine.rank()>=(d.recovery.minHQ??1)&&(!d.reusableRelay||!engine.owns(d.recovery.id)))return 'recover';
  if(d?.type==='ai')return engine.rescoutRequired(d.id)?'scout':'attack';
  if(d?.gather?.[b.id])return 'gather';
  return null;
 }
 // Engine jobs and restored outbound/working orders share a destination lock.
 function destinationBusy(b){return !!b&&(engine.targetAssigned(b.zone,b.id)||mapTargetAssigned(b.zone,b.id));}
 function usable(b,selection=null){
  if(!b)return {ok:false,reason:'wrong-action'};
  const hull=selection?.hull??activeHull(),ship=selection?.shipId??activeShip(),mode=action(b);
  if(hull&&!engine.shipReady(hull,mode))return {ok:false,reason:'ship-repairing'};
  if(mode==='gather'&&hull&&engine.skinLocked(hull)&&engine.shipState(hull).nameId&&engine.shipState(hull).nameId!==ship)return {ok:false,reason:'skin-locked'};
  if(westernDebrief&&b.zone==='west-static'&&(westernDebrief.zone==='west-front'||!b.scout&&action(b)==='recover'))return {ok:false,reason:'survey-returning'};
  if(b.scout)return engine.access(b.zone,{shipId:ship,action:'scout',targetId:b.id});
  if(!see(b))return {ok:false,reason:'uncharted-sector'};
  if(districts.get(b.zone)?.supportIds?.includes(b.id)&&surges.locksSupport(b.zone))return {ok:false,reason:'retaliation-charging'};
  return engine.access(b.zone,{shipId:ship,action:mode,targetId:b.id});
 }
 function primaryMission(){
  const s=engine.snapshot(),facility=engine.facilityView();
  if(facility&&!facility.legacy&&!facility.captured&&s.hq===1&&!s.owned.includes(starterEMP.id))return {facility:facility.siteId,label:facility.scouted?'Clear the AI guards · reclaim the research facility':'Scout Morrow Research Facility · recover human technology'};
  if(s.hq<10&&engine.rankGate())return {upgrade:s.hq+1,label:'Frontier milestone complete · upgrade HQ stations'};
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
  if(s.hq===7&&!fallowPreparationComplete(s))return {workshop:true,label:'HQ 7 · Prepare for Coalglass: fit any Mark II ship module'};
  if(s.hq<8)return {group:[lateHeart],label:'Frontier objectives complete · Coalglass opens at HQ 8'};
  if(!s.objectives.includes(lateHeart))return {group:[lateHeart],label:'HQ 8 · suppress the Coalglass Heart'};
  return nextWesternObjective(s,known);
 }
 function mission(){
  const main=primaryMission();
  if(westernDebrief||main.facility||main.workshop||main.upgrade||engine.rank()>=9)return main;
  const next=[...surveyQueue].map(id=>districts.get(id)).find(d=>d&&!known(d)&&engine.gate(d.id,activeShip()).ok);
  if(!next||next.id===main.relay||next.id===main.group?.[0])return main;
  return {recon:next.id,label:'Scout '+next.name+' · exposed along your route'};
 }
 function showAdaptation(n){showAIAdaptation(n,{onRescout:id=>{const d=districts.get(id);if(d)scoutThis(d,'Rescout '+d.name);}});}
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
 function promote(){
  if(window.parent!==window&&window.parent.FoundationEconomyPanel?.open)return window.parent.FoundationEconomyPanel.open();
  window.FoundationEconomyPanel?.open();
 }
 function aim(){
  if(trackingBlocked())return;
  const m=mission();
  if(m.upgrade){promote();return;}
  if(m.workshop){if(window.parent!==window&&window.parent.FoundationShipHangar?.open)return window.parent.FoundationShipHangar.open();say('Open Ship Hangar and fabricate and fit any Mk II module.');return;}
  if(!m.group&&isBusy())return;
  if(m.recon){const d=districts.get(m.recon);scoutThis(d);return;}
  if(m.relay){
   const d=districts.get(m.relay),g=engine.gate(d.id,activeShip());
   if(!g.ok){say(reason(g));return;}
   if(known(d)){const b=byId.get(d.recovery?.site);if(b)choose(b,{tracked:true});return;}
   scoutTarget={id:'scout-'+d.id,role:'beacon',zone:d.id,name:m.label,u:d.u,v:d.v,scout:true,flightPoint:[d.u,d.v],orbitLimit:0};
   chooseScout(scoutTarget,{tracked:true});return;
  }
  if(m.facility){const b=byId.get(m.facility);if(b)choose(b,{tracked:true});return;}
  if(m.group){
   const first=districts.get(m.group[0]),g=engine.gate(first.id,activeShip());
   if(!g.ok){say(reason(g));return;}
   if(!hasReadyMarch()){say('No march ready · wait for a ship to return or repair.');return;}
   const charted=m.group.some(id=>known(districts.get(id)));
   if(charted){
    const id=nextObjectiveTarget(m.group,{
     district:key=>districts.get(key),known,siteStatus:engine.siteStatus,
     assigned:(zone,key)=>engine.targetAssigned(zone,key)||mapTargetAssigned(zone,key),
     usable:(zone,key)=>see(byId.get(key))&&
      !(districts.get(zone)?.supportIds?.includes(key)&&surges.locksSupport(zone))&&
      engine.access(zone,{shipId:activeShip(),action:'attack',targetId:key}).ok
    });
    if(id){choose(byId.get(id),{tracked:true});return;}
    say('No additional objective target ready · wait for the active marches or select another site.');
    return;
   }
   scoutTarget={id:'scout-'+first.id,role:'beacon',zone:first.id,name:'Scout '+first.name,u:first.u,v:first.v,scout:true,flightPoint:[first.u,first.v],orbitLimit:0};
   chooseScout(scoutTarget,{tracked:true});
  }
 }
 function showFleetProtection(s){
  const chip=$('#emp-chip'),n=s.owned.filter(id=>cfg.modules.some(m=>m.id===id)).length;
  const label=n?'Fleet EMP active · '+n+' module'+(n===1?'':'s'):'No EMP module recovered';
  if(chip.textContent!==label)chip.textContent=label;
 }
 const moduleNotice=$('#emp-module-notice');
 const moduleNotices=new Map();
 function showModuleRecovery(id){
  const rail=moduleNotice?.parentElement;
  if(!rail)return;
  // Every completed recovery gets its own line and expiry, in arrival order.
  const notice=moduleNotice.cloneNode(true);
  notice.removeAttribute('id');notice.setAttribute('data-module-notice','');
  notice.querySelector('span').textContent=moduleName(id).replace(/^EMP Module\s*·\s*/,'');
  notice.hidden=false;rail.append(notice);
  moduleNotices.set(notice,setTimeout(()=>{notice.remove();moduleNotices.delete(notice);},4500));
 }
 addEventListener('pagehide',()=>{
  for(const [notice,timer] of moduleNotices){clearTimeout(timer);notice.remove();}
  moduleNotices.clear();
 });
 function say(s){message=s;refresh();}
 function showGatherRecovery(o){
  const rail=$('#map-alert-stack');
  if(!rail)return;
  const notice=document.createElement('aside');
  notice.setAttribute('data-salvage-notice','');
  notice.setAttribute('role','status');
  notice.setAttribute('aria-atomic','true');
  const title=document.createElement('strong'),detail=document.createElement('span');
  title.textContent='Salvage recovered';
  detail.textContent=(o.supplies?Object.entries(o.supplies).map(([kind,amount])=>`+${amount} ${kind}`).join(' · '):`+${o.signalGain} Signal data`)+(o.prismCores?' · +1 Prism Core':'');
  notice.append(title,detail);
  if(o.firstDefeatBonus){
   const bonus=document.createElement('small');
   bonus.textContent='First defeat: '+Object.entries(o.firstDefeatBonus).map(([kind,amount])=>`+${amount} ${kind}`).join(' · ');
   notice.append(bonus);
  }
  if(o.shipModule){const item=document.createElement('small');item.textContent='Starter ship module recovered: '+o.shipModule.name+' · Field Locker';notice.append(item);}
  rail.append(notice);
  moduleNotices.set(notice,setTimeout(()=>{notice.remove();moduleNotices.delete(notice);},4500));
 }
 function syncPlayerHQ(){return false;} // No parent-rank bypass in economy test.
 function refresh(){
  syncPlayerHQ(false);
  const s=engine.snapshot(),m=mission();
  $('#emp-objective').textContent=m.label;

  const track=$('#emp-mission'),trackText=track.querySelector('span');
  if(trackText)trackText.textContent=m.upgrade?'Upgrade':m.workshop?'Ship Hangar':'Track';
  track.disabled=(m.upgrade||m.workshop?trackingBlocked():m.group?trackingBlocked():isBusy())||(!m.relay&&!m.group&&!m.recon&&!m.upgrade&&!m.facility&&!m.workshop);
  $('#emp-stock').textContent=Object.entries(s.resources).map(([k,v])=>k+' '+v).join(' · ')||'No resources recovered';
  $('#emp-log').textContent=message;$('#emp-log').hidden=!message;
  showFleetProtection(s);refreshTestHQ();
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
 function reveal(id,radius=33){
  const d=districts.get(id);if(!d)return;
  fog.reveal(d.u,d.v,radius);engine.discover([id]);viewKnown.add(id);if(surveyQueue.delete(id))saveFog();dirty();
 }
 function tick(plan,s,t,replay){
  if(!plan||!s)return;
  if(s.done&&westernDebrief?.plan===plan){
   const zone=westernDebrief.zone;westernDebrief=null;
   say(zone==='west-front'?'Scout docked · Track now leads to Old Static Exchange.':'Scout docked · recover the West Static EMP at the relay.');
  }
  const trail=trails.get(plan)??{last:null,time:t};trails.set(plan,trail);
  let {last,time:lastTrace}=trail;
  const radius=plan.task==='scout'?scoutRevealRadius(plan.ticket?.opts,20):14;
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
   plan.revealed=true;const d=districts.get(plan.target.zone);if(d)fog.reveal(d.u,d.v,scoutRevealRadius(plan.ticket?.opts,33,true));dirty();
  }
  const contactEnd=plan.epoch+(plan.contactMs==null?plan.ts?.[4]:plan.ts[3]+plan.contactMs);
  if(plan.missionId&&!plan.resolved&&plan.contactMs!=null)engine.exchange(plan.missionId,t-plan.epoch-plan.ts[3]);
  if(plan.missionId&&!plan.resolved&&(t>=contactEnd||s.done)){
   const o=engine.finish(plan.missionId);if(!o.ok&&o.reason==='campaign-changed'){if(message!==reason(o))say(reason(o));return;}if(!o.ok&&['mission-not-ready','reward-save-unavailable'].includes(o.reason))return;
   plan.resolved=true;
   if(!o.ok){say(reason(o));return;}
   if(o.type==='scout'){
    const zone=plan.target.zone,first=!known(zone);reveal(zone,scoutRevealRadius(plan.ticket?.opts,33,true));
    if(shouldBriefRecon({zone,hq:engine.rank(),first,charted:known(zone),outcome:o,storage})&&!reconQueued.has(reconFilm(zone).n)){
     reconQueued.add(reconFilm(zone).n);markReconSeen(zone,storage);briefReconPending.push(zone);showPendingRecon();
    }
    if(!s.done&&(zone==='west-front'||zone==='west-static')&&!engine.snapshot().owned.includes(moduleSpecs[1].id)&&!(zone==='west-front'&&known('west-static'))){
     westernDebrief={zone,plan};say('Shelf charted. Its buildings are visible while your scout returns.');
    }else say(o.adapted?'AI reconnaissance updated. Read the new garrison report in Mail.':'Shelf charted. You can now select its buildings.');
   }
   if(o.type==='research-facility-captured'){say('Research facility reclaimed · claim the first research supplies in Research.');window.dispatchEvent(new CustomEvent('researchFacilityCaptured',{detail:{siteId:plan.target.id,u:plan.target.u,v:plan.target.v}}));dirty();}
   if(o.type==='gather'){
    if(o.pendingClaim)say('Gather complete. Claim supplies in Mail.');else say(`Recovered ${Object.entries(o.supplies).map(([kind,amount])=>amount+' '+kind).join(' · ')}${o.prismCores?' · +1 Prism Core':''}.`);
   }
   if(o.type==='recovery-defeat')say('Relay guard repelled the fleet. Upgrade combat research before trying again.');
   if(o.type==='recovery'){
    if(o.obtained){showModuleRecovery(o.moduleId);message='';}
    else say(cfg.modules.find(m=>m.id===o.moduleId)?.fragmentsOnly?`Runoff EMP fragment recovered · ${o.fragments}/${o.fragmentsRequired}.`:`No module this run. Recovered fragment ${o.fragments}/${o.fragmentsRequired}.`);
   }
   if(o.supplies&&!o.pendingClaim)showGatherRecovery(o);
   if(o.type==='combat-defeat')say('Fleet repelled. Upgrade combat research and equip stronger bonuses before retrying.');
   else if(o.type==='combat-partial')say(o.virusBattle?('Pass complete · '+o.virusBattle.playerLost+' viruses lost, '+o.virusBattle.garrison.remaining+' AI remaining. See Mail.'):((o.capped?'Emergency retreat. ':'Pass complete. ')+Math.ceil((o.contactRemaining??o.remaining)/1000)+'s of attack left here. Damage carries over.'));
   if(o.type==='support-offline')say((o.pendingClaim?'Rewards in Mail. ':'')+(o.supportsRemaining?`Support offline. ${o.supportsRemaining} left before the Heart.`:'All supports offline. The Heart is exposed.'));
   if(o.type==='heart-offline'){reveal(plan.target.zone);if(o.virusBattle)syncWaveVisuals();else surges.strike({id:plan.target.zone,name:districts.get(plan.target.zone)?.name??plan.target.name,u:plan.target.u,v:plan.target.v,height:plan.target.height},o.offlineUntil);const boosts=cfg.gatherBoosts.filter(b=>b.heartDistrict===plan.target.zone&&o.boostUntil>Date.now()&&(!b.bonusChance||engine.siteStatus(plan.target.zone).bonusSites.includes(b.targetId)));startBlackoutPulse(plan.target.zone,t,boosts);const boost=boosts[0];say(boost?`${boost.heartName} offline · ${boosts.map(b=>byId.get(b.targetId)?.name??'linked site').join(' and ')} · 2× hauls${plan.target.zone===lateHeart?'':''}.`:o.firstClear?(o.pendingClaim?'Heart offline. Claim salvage in Mail. Corridor open.':'Heart offline. Salvage secured and the corridor stays open.'):o.nextBoostAt>Date.now()?'Heart offline. Double gathering is still recharging.':(o.pendingClaim?'Heart offline again. Claim repeat salvage in Mail.':'Heart offline again. Repeat salvage secured.'));dirty();}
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
 // Visible card quote uses the same calculation as the actual completed Gather.
 const gatherPlan=b=>{
  if(action(b)!=='gather'||!see(b))return null;
  const district=districts.get(b.zone),committedBonus=bonus(b),quote=engine.quoteGather(district,b.id,committedBonus,activeShip());
  if(!quote)return null;
  // Keep the authored approach/turnaround speed even as contact work changes.
  const travelWorkMs=Math.round(workTime('gather',b,district)*(committedBonus?.workFactor??1));
  return {...quote,travelWorkMs,committedBonus};
 };
 const gatherPreview=b=>gatherPlan(b);
 function firstDefeatPreview(b){
  return b&&action(b)==='attack'&&see(b)?engine.firstDefeat(b.zone,b.id):null;
 }
 function citadelPreview(b){return b&&action(b)==='attack'&&see(b)?engine.citadelPreview(b.zone,b.id,activeShip()):null;}
 function supportHint(b){
  if(!b||b.scout||!see(b)||action(b)!=='attack')return '';
  const d=districts.get(b.zone),status=engine.siteStatus(b.zone);
  if(!d?.supportIds?.includes(b.id)||status.offline||status.disabled.includes(b.id))return '';
  const remaining=d.supportIds.filter(id=>!status.disabled.includes(id)).length,heart=byId.get(d.heartId)?.name;
  return `Disable this support to ${remaining>1?'help ':''}expose ${heart??'the Heart'}.`;
 }
 function heartRetaliation(b){
  if(b?.role!=='heart'||action(b)!=='attack'||!see(b))return null;
  const d=districts.get(b.zone),surge=surges.frames().find(s=>s.id===b.zone&&s.phase!=='impact');
  const rebootMs=d.rebootMs??90000;
  const chargeMs=surge&&Number.isFinite(surge.rebootAt)?surge.start-surge.rebootAt:RETALIATION_CHARGE_MS;
  const flightMs=surge?surge.arrival-surge.start:surgeFlightMs({u:b.u,v:b.v,height:b.height},home);
  const deadline=surge?.phase==='offline'?surge.rebootAt:surge?.phase==='primed'?surge.start:surge?.arrival;
  return {rebootMs,chargeMs,flightMs,phase:surge?.phase??'',leftMs:Number.isFinite(deadline)?Math.max(0,deadline-Date.now()):null};
 }
 function relayRecovery(b){
  if(!b||b.scout||!see(b))return null;
  const d=districts.get(b.zone),r=d?.recovery;
  if(!r||r.site!==b.id||engine.rank()<(r.minHQ??1))return null;
  const m=cfg.modules.find(m=>m.id===r.id),owned=engine.owns(r.id);
  return {owned,first:r.first===true,fragmentsOnly:m?.fragmentsOnly===true,reusable:d.reusableRelay===true&&!!d.gather?.[b.id],
   fragments:owned?0:engine.snapshot().fragments[r.id]??0,limit:m?.fragmentsRequired??4};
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
  if(mode==='recover'){
   const guard=engine.relayGuardPreview(b.zone,activeShip());
   if(guard?.total){return 'Residual AI guard: '+guard.total+' units estimated · '+(guard.readiness.ready?'Clear the guard to recover EMP':'Insufficient combat power; improve research ('+guard.readiness.researchScore+'/'+guard.readiness.researchRequired+')');}
   if(relayRecovery(b)?.fragmentsOnly)return 'Charted west relay · one EMP fragment per completed recovery';
   if(d.recovery.minHQ)return (d.recovery.entryModule?moduleName(d.recovery.entryModule)+' opens this relay · ':'Charted west relay · ')+'guaranteed '+moduleName(d.recovery.id)+' recovery';
   return d.recovery.first?'Starter relay · your first gather guarantees EMP protection':'Signal Recovery · download flight data for a chance at an EMP module';
  }
  if(mode==='scout'&&d?.type==='ai'&&engine.rescoutRequired(d.id))return 'AI adaptation detected · scout updated virus garrison before attacking.';
  if(b.facility){const f=engine.facilityView();if(f&&!f.captured)return f.scouted?f.remaining+' AI viruses remaining · reclaim the research facility permanently.':'Scout this human research facility occupied by AI.';if(f?.captured)return 'Research facility reclaimed · collect research supply operations in the Research menu, or gather normal resources here.';}
  if(mode==='scout')return 'Recon flight · reveal a narrow corridor and scout the destination';
  if(mode==='attack'){
   const g=engine.garrisonPreview(d.id,b.id);if(g)return g.remaining+' AI viruses remaining · select payload to attack.';
   if(b.id!==d.heartId)return 'Disable this support to expose the Heart';
   const link=cfg.gatherBoosts.find(x=>x.heartDistrict===d.id);
   return link?`Heart exposed · shut it down to double hauls at ${byId.get(link.targetId)?.name??'its linked site'}`:'Heart exposed · disable it to secure the corridor';
  }
  const boost=bonus(b),haul=Object.entries(engine.quoteGather(d,b.id,boost,activeShip()).supplies).map(([kind,amount])=>amount+' '+kind).join(' · ');
  if(boost)return `Gather ${haul}${boost.workFactor?' · 30% faster':''}${false?' · chance of a Prism Core':''} · dispatch in ${Math.max(1,Math.ceil((boost.until-Date.now())/1000))}s`;
  const link=cfg.gatherBoosts.find(x=>x.targetId===b.id);
  if(link){
   const state=engine.siteStatus(link.heartDistrict),remaining=Math.ceil((state.nextBoostAt-Date.now())/1000);
   if(remaining>0&&!state.boostActive)return `Gather ${haul} at normal rate · 2× recharges in ${remaining}s`;
   return `Gather ${haul} · ${link.bonusChance?'chance of double hauls during':'double hauls during'} a ${link.heartName} blackout`;
  }
  return `Gather ${haul} · shelf already known`;
 }

 hqAdvance?.addEventListener('click',promote);
 $('#emp-mission').addEventListener('click',aim);
 $('#emp-survey').addEventListener('change',e=>{
  const d=districts.get(e.target.value);e.target.value='';
  if(!d||d.future||known(d)||d.recovery||d.type==='ai'||isBusy())return;
  const gate=engine.gate(d.id,activeShip());if(!gate.ok){say(reason(gate));return;}
  chooseScout({id:'scout-'+d.id,role:'beacon',zone:d.id,name:'Scout '+d.name,u:d.u,v:d.v,scout:true,flightPoint:[d.u,d.v],orbitLimit:0});
  $('#emp-settings').open=false;
 });
 const bridge={
  facilityView:engine.facilityView,virusReadyJob:engine.virusReadyJob,
  offlineView:engine.offlineView,offlineActivity:engine.offlineActivity,offlineClaim:engine.offlineClaim,virusView:engine.virusView,virusQuote:engine.virusQuote,virusTrain:engine.virusTrain,virusCollect:engine.virusCollect,virusRush:engine.virusRush,virusCapacity:engine.virusCapacity,
  dailyView:engine.dailyView,dailyClaim:engine.dailyClaim,
  weeklyView:engine.weeklyView,weeklyClaim:engine.weeklyClaim,
  sector2View:engine.sector2View,sector2Action:engine.sector2Action,
  sector4View:engine.sector4View,sector4Action:engine.sector4Action,
  allianceView:engine.allianceView,allianceAction:engine.allianceAction,
  shipWorkshopView:engine.shipWorkshopView,shipWorkshopAction:engine.shipWorkshopAction,shipEntitlement:engine.shipEntitlement,

  mailView:engine.mailView,claimMail:engine.claimMail,claimAllMail:engine.claimAllMail,markMailRead:engine.markMailRead,toggleMailStar:engine.toggleMailStar,deleteReadMail:engine.deleteReadMail,recordResearchMail:engine.recordResearchMail,
 replayMail(id){const report=engine.mailView().find(m=>m.id===id);const zone=reportBriefingId(report);if(!zone)return {ok:false,reason:'no-footage'};try{if(window.parent!==window){window.parent.BreakwaterMapShell?.field();window.parent.location.hash='map';}}catch{}return {ok:!!rivetBriefing.open({zone})};},
 actionBonuses:engine.actionBonuses,view(){const completed=engine.settleBuild();if(completed){showAdaptation(completed.adaptation);refresh();dirty();onTestHQChange();}return engine.buildView();},wallet:engine.wallet,spend:engine.spendResources,credit:engine.creditResources,rank:engine.rank,
  begin(kind){const r=engine.beginBuild(kind);if(r.ok){refresh();dirty();}return r;},
  rush(cores){const r=engine.rushBuild(cores);if(r.ok){refresh();dirty();onTestHQChange();}return r;},
  rushRepair(id,cores){const r=engine.rushRepair(id,cores);if(r.ok){refresh();dirty();}return r;},
 };
 Object.defineProperty(window,'FoundationEconomy',{value:Object.freeze(bridge),configurable:true});
 refresh();
 return {choosePayload:async (b,ships=[],selectedSlot)=>{const v=engine.virusView();if(!v?.stock.flat().some(Boolean)){say('Train viruses in the Virus Lab before launching a combat sortie.');return null;}return chooseVirusPayload({stock:v.stock,capacity:engine.virusCapacity(activeShip()),siteName:b.name,selectedSlot,ships:ships.map(s=>({...s,capacity:engine.virusCapacity(s.id)}))});},campaignWritable:engine.campaignWritable,updateReturnAt:engine.updateReturnAt,economy:bridge,rushMission:engine.rushMission,rushRepair:bridge.rushRepair,cancel:engine.cancel,syncPlayerHQ,refreshTestHQ,see,known,draw,gridSurges:surges.frames,surgePreview:b=>b?.role==='heart'&&usable(b).ok?{id:b.zone,name:districts.get(b.zone)?.name??b.name,tier:surges.nextTier(b.zone),phase:'warning'}:null,drawPulses,drawBonuses,darkDistricts,bonus,offline,heartIntegrity:b=>b?.role==='heart'&&see(b)?engine.heartIntegrity(b.zone,b.id):null,heartReboot:b=>b?.role==='heart'&&see(b)?engine.heartReboot(b.zone,b.id):null,fogged,fields:()=>fieldCache,timing,shipState:engine.shipState,repair:engine.repair,repairRows:engine.repairRows,dock:engine.dock,shipReady:engine.shipReady,skinLocked:engine.skinLocked,attackPlan:b=>action(b)==='attack'?engine.attackPlan(b.zone,b.id,activeHull(),undefined,activeShip()):null,duration:b=>action(b)==='gather'?(gatherPlan(b)?.workMs??0):enableCombat&&action(b)==='attack'?PASS_MS:Math.round(workTime(action(b),b,districts.get(b.zone))),refresh,usable,reason,destinationBusy,describe,gatherPreview,firstDefeatPreview,citadelPreview,shipInventory:engine.shipInventory,empInventory:()=>cfg.modules.filter(m=>engine.owns(m.id)).map(m=>({id:m.id,name:m.name,art:'sensor-calibration'})),supportHint,heartRetaliation,relayRecovery,action,targetFor,tick,select:b=>{selected=b;refresh();},say,
   button(b){const a=usable(b);return a.ok?(b?.facility?({scout:'Scout facility',attack:'Reclaim facility',gather:'Gather supplies'})[action(b)]:null)??({scout:engine.rescoutRequired(b?.zone)?'Rescout Citadel':'Scout shelf',recover:b?.zone===OSSUARY?'Restore relay':districts.get(b?.zone)?.recovery?.minHQ?'Recover EMP':districts.get(b?.zone)?.recovery?.first?'Gather relay':'Recover signal',gather:bonus(b)?'Gather 2×':'Gather',attack:b?.role==='heart'?'Attack Heart':'Disable support'})[action(b)]??'Dispatch':'Unavailable';},
   reserve(b,ms,gather,virusSelection,returnMs){const permitted=usable(b);if(!permitted.ok){say(reason(permitted));return permitted;}const r=engine.dispatch({districtId:b.zone,shipId:activeShip(),combatId:activeHull(),action:action(b),targetId:b.id,durationMs:ms,virusSelection,returnMs,committedGatherBonus:gather?.committedBonus,reportSite:{targetName:b.name,targetRole:b.role,relayTargetName:byId.get(districts.get(b.zone)?.recovery?.site)?.name??null}});if(!r.ok)say(reason(r));return r;},
   blockedClick(){say('Travel unavailable. Scout the highlighted mission or raise your HQ first.');},
   cleared:id=>engine.siteStatus(id).cleared,status:()=>engine.snapshot()};
}
