import {migrateFleetEntitlements,fleetEntitlement} from './fleet-entitlements.mjs';
import {readInventory as readCauterInventory} from '../cauter-visit/salvage.mjs';
import {sector2View as sector2Model,sector2Action as sector2Reduce} from './sector2-engine.mjs?rev=review-v21';
import {sector3View,recordSector3,claimSector3,earnSector3Vip,sector3VipRank} from '../sector3-model.mjs';
import {sector4View,sector4Action} from './sector4-engine.mjs';
import {allianceView,allianceAction} from '../alliance-engine.mjs?v=world-v2';
import {shipWorkshopView,shipWorkshopAction,shipWorkshopBonuses,recordWorkshopGather,importCauterFinds} from './ship-module-engine.mjs?overnight-fleet-entitlements-review-1&daytime-batch-v20';
import {ensureDaily,dailyView as dailyModel,recordDailyActivity,recordDailyGather,claimDaily,DAY_MS} from '../daily-missions.mjs';
import {RESEARCH_STORAGE_KEY} from '../research-bonuses.mjs';
import {branches as researchBranches} from '../research-data.mjs?v=roman-5';
import * as Off from './offline-production.mjs?v=2';
import * as V from './campaign-virus.mjs';
import {economyKey as legacyVirusKey,economyQuote,economyPromotionQuote,economyRush,collect,economyResourceKeys} from '../virus-training.mjs?rev=payload-station-1&daytime-batch-v20';
import {createHQWave,queueHQWave,applyHQWave} from './hq-retaliation.mjs';
import {relayGuardProfile,relayGuardState,relayGuardAttempt,relayGuardReadiness} from './relay-guard.mjs';
import {makeMissionMail,mailId,mailVitals} from './mission-mail.mjs?v=1-research-facility';
import {actionBonusSnapshot,combatReadiness,citadelClass} from '../action-bonuses.mjs?rev=1&offline-hq-1';
import {STARTER_SHIP_MODULES,currentCycle,cycleLoot,cycleFactors,receiptId,moduleForClear,moduleCatalogue,validCycle} from './citadel-progression.mjs?v=1&daytime-batch-v20';
import * as Econ from './economy.mjs?rev=research-live-1';
import {REPAIR_SUPPLY_RECEIPT,FIELD_REPAIR_RECEIPT} from './private-repair-supplies.mjs?v=2';
import {newShip,shipReady,canLaunch,takeFire,siegeProfile,strikePlan,repairTicks,repairQuote,REPAIR_RESOURCE,applyStrikeFire,strikeDamageAt} from './ship-combat.mjs?rev=research-live-1';
export const SALVAGE_SIGNAL_BONUS=4;
const AI_SALVAGE='AI salvage',CELLS='Cells';
const frontierSupplies=new Set([REPAIR_RESOURCE,AI_SALVAGE,CELLS]);
// Authored site tier and required unlock are properties of the map, never of the player.
const siteStep=d=>Math.min(4,Math.max(0,Math.floor((Math.max(d?.tier??1,d?.minHQ??1)-2)/2)));
export const salvageSignalBonus=(kind,d)=>kind&&kind!==REPAIR_RESOURCE?SALVAGE_SIGNAL_BONUS+siteStep(d):0;
export const gatherHaul=(kind,amount,d,nudge=0)=>frontierSupplies.has(kind)?amount+2*siteStep(d)+nudge:amount;
export function gatherQuote(d,targetId,bonus){
 const site=d?.gather?.[targetId];
 if(!site)return null;
 const {kind,amount:siteAmount,yieldNudge=0}=site;
 const rank=siteStep(d),variation=yieldNudge,multiplier=bonus?.multiplier??1;
 const focus=kind===REPAIR_RESOURCE||kind==='Survey data'?REPAIR_RESOURCE:
  kind===CELLS||kind==='Coolant'?CELLS:AI_SALVAGE;
 const baseSupplies={
  [REPAIR_RESOURCE]:SALVAGE_SIGNAL_BONUS+rank,
  [AI_SALVAGE]:2+rank+(variation===1?1:0),
  [CELLS]:1+rank+(variation===2?1:0)
 };
 if(focus===REPAIR_RESOURCE)baseSupplies[focus]=kind===REPAIR_RESOURCE?
  Math.max(baseSupplies[focus],gatherHaul(kind,siteAmount,d,variation)):
  3+Math.floor(siteAmount/2)+2*rank+variation;
 else if(focus===AI_SALVAGE)baseSupplies[focus]=3+Math.floor(siteAmount/3)+2*rank+variation;
 else baseSupplies[focus]=3+Math.floor(siteAmount/3)+2*rank+variation;
 const supplies={...baseSupplies,[focus]:baseSupplies[focus]*multiplier};
 // Siege still counts the original committed work value, not the sum of
 // new supply balances or a Prism drop; preserve existing mission pacing.
 const siegeGatherCredit=gatherHaul(kind,siteAmount,d,variation)*multiplier;
 // Work is priced from the regular parcel, not the bonus copies.
 const units=Object.values(baseSupplies).reduce((sum,amount)=>sum+amount,0);
 const workMs=Math.round((14500+Math.max(0,units-10)*450)*(bonus?.workFactor??1));
 return {focus,baseSupplies,supplies,multiplier,siegeGatherCredit,signalGain:supplies[REPAIR_RESOURCE],workMs};
}
// Ordered existing Heart contact milestones; the actual combat profile, not displayed tier or player HQ.
const supplyMilestones=[45,60,75,90,120,145,175,205];
const supplyStep=d=>{
 const seconds=siegeProfile(d,d.heartId).total/1000;
 return supplyMilestones.filter(threshold=>seconds>=threshold).length;
};
export function defeatSupplies(d,heart,firstClear=false){
 const step=supplyStep(d);
 return {
  [REPAIR_RESOURCE]:heart?12+2*step:4+step,
  [AI_SALVAGE]:heart?(firstClear?32+3*step:8+2*step):3+step,
  [CELLS]:heart?3+step:1+Math.floor(step/2)
 };
}
// Deterministic site mix. Variation redistributes the pack; it cannot flatten
// the increasing total between two authored combat difficulties.
const packMix=[[-2,0,2],[-1,2,-1],[0,-2,2],[1,0,-1],[2,1,-3],[0,2,-2]];
export function firstDefeatSupplies(d,targetId){
 if(!d||d.type!=='ai'||d.future)return null;
 const heart=targetId===d.heartId,slot=d.supportIds?.indexOf(targetId)??-1;
 if(!heart&&slot<0)return null;
 const step=supplyStep(d);
 const bias=Array.from(d.id).reduce((n,c)=>(n*7+c.charCodeAt(0))%packMix.length,0);
 const [s,a,c]=packMix[(bias+(heart?d.supportIds?.length??0:slot))%packMix.length];
 return {[REPAIR_RESOURCE]:heart?34+9*step+2*s:14+4*step+s,
  [AI_SALVAGE]:heart?25+9*step+2*a:10+3*step+a,
  [CELLS]:heart?12+4*step+2*c:4+2*step+c};
}
export function createProgression(config,{storage=null,now=Date.now,random=Math.random}={}){
 const key=config.storageKey??'vice-emp-preview-v1', districts=new Map(config.districts.map(d=>[d.id,d])), modules=new Map(config.modules.map(d=>[d.id,d])), starter=new Set(config.starterIds);
 const economyEnabled=config.economy===true,cycleEnabled=economyEnabled&&config.citadelCycles===true;
 const mailEnabled=economyEnabled&&config.mailEnabled===true,virusEnabled=economyEnabled&&config.virusCombat===true,dailyEnabled=mailEnabled&&config.dailyMissions===true;
 const dailyResearchNodes=new Map(researchBranches.filter(b=>b.id!=='alliance').flatMap(b=>b.nodes.filter(n=>!n.future&&n.family!=='emergency-recall').map(n=>[n.id,n])));
 const offlineEnabled=economyEnabled&&config.offlineRecovery===true;
 let stagingMail=false;
 const frontierSupplies=new Set([REPAIR_RESOURCE,AI_SALVAGE,CELLS,...(economyEnabled?['Titanium Alloy','Prism Cores']:[])]);
 const ok=(x={})=>({ok:true,...x}),deny=(reason,x={})=>({ok:false,reason,...x}),copy=x=>JSON.parse(JSON.stringify(x));
 const fresh=()=>({v:1,hq:1,...(virusEnabled?{virusTraining:V.initVirusTraining(null),virusCombat:V.initVirusState()}:{}),owned:[],fragments:{},equipped:{},objectives:[],sites:{},resources:economyEnabled?Econ.makeWallet():{},...(economyEnabled?{economy:Econ.makeEconomy()}:{}),firstDefeats:{},citadelClears:{},citadelReceipts:{},shipModules:{},corePaid:{},...(mailEnabled?{mail:{}}:{}),discovered:[...starter],runs:{},seq:0});
 const combatEnabled=config.shipCombat===true;
 const actionBonuses=(shipId)=>{
  if(!economyEnabled)return {totals:{},sources:[]};
  const rank=dailyEnabled?sector3VipRank(state):1;
  const base=actionBonusSnapshot({storage,hq:state.hq,vip:Math.max(rank,Number(config.vipRank?.()??globalThis.VICE_PROFILE?.vip??0)),shipId});
  const snap=dailyEnabled?shipWorkshopBonuses(state,shipId,base):base;
  const n=Math.max(0,rank-1);if(!n)return snap;
  const bonuses={'lane-signal':Math.min(5,n),'cargo-compression':n,'hq-production':n,'recovery-ledger':Math.min(5,n)};
  const totals={...snap.totals};for(const [k,v] of Object.entries(bonuses))totals[k]=(totals[k]??0)+v;
  return {...snap,totals,sources:[...snap.sources,{kind:'vip',id:'earned-vip',name:'Earned VIP '+rank,bonuses}]};
 };
 const research=()=>actionBonuses().totals;
 function snapshotRepair(v){
  if(!economyEnabled)return;
  const r=actionBonuses(v.nameId).totals;v.repairResearch=Object.fromEntries(['recovery-mesh','reserve-firewall'].map(k=>[k,r[k]??0]));
 }
 let saveBase=null,saveBaseKnown=false,campaignStale=false;
 let state=fresh();
 const fleetRank=()=>Math.max(dailyEnabled?sector3VipRank(state):0,Number(config.vipRank?.()??globalThis.VICE_PROFILE?.vip??0)||0);
 const shipEntitlement=id=>config.fleetEntitlementGate===true?fleetEntitlement(state,id,{rank:fleetRank(),storage}):{id,unlocked:true,reason:'Legacy configuration'};
 const facilityDistrict=config.districts.find(d=>d.researchFacility),facilityId=facilityDistrict?.researchFacility;
 const isFacility=(districtId,targetId)=>facilityDistrict?.id===districtId&&facilityId===targetId;
 try{saveBase=storage?.getItem(key)??null;saveBaseKnown=true;const saved=JSON.parse(saveBase??'null');if(saved?.v===1){
  state={...fresh(),...saved,runs:{}};
  const jobs=JSON.parse(storage?.getItem('vice-blackout-orders-v1')??'[]');
  if(Array.isArray(jobs))for(const j of jobs){
   const r=saved.runs?.[j?.missionId];
   if(r&&r.shipId===j.ship&&r.combatId==='march-'+j.slot&&!j.resolved)state.runs[j.missionId]=r;
  }
 }}catch{}
 // Existing research progress remains usable; only fresh players unlock repeat lab supply through capture.
 if(virusEnabled&&facilityId&&!state.researchFacility){
  let legacy=false;
  try{const old=JSON.parse(saveBase??'null'),res=JSON.parse(storage?.getItem(RESEARCH_STORAGE_KEY)??'null');
   legacy=!!old&&(old.hq>1||old.owned?.length>0||old.objectives?.length>0||!!res?.job||!!res?.lab||Object.keys(res?.levels??{}).length>0);
  }catch{}
  state.researchFacility={scouted:false,captured:false,legacy};
 }
 function facilityView(){const f=state.researchFacility;return facilityId&&f?{siteId:facilityId,...copy(f),remaining:V.groupsCount(state.virusCombat?.sites?.[facilityDistrict.id]?.nodes?.[facilityId]?.groups??[{n:8}]),supplyUnlocked:!!(f.captured||f.legacy)}:null;}
 // Migration: legacy stock and training timer become part of the same campaign save.
 // The old separate key is never modified by live combat or training after migration.
 if(virusEnabled){
  let old=null;try{old=JSON.parse(saveBase??'null')}catch{}
  if(!old?.virusTraining){let legacy=null;try{legacy=storage?.getItem(legacyVirusKey)}catch{}state.virusTraining=V.initVirusTraining(legacy);}
  if(!old?.virusCombat)state.virusCombat=V.initVirusState();
  state.virusCombat={...V.initVirusState(),...state.virusCombat};
  if(!Array.isArray(state.virusTraining.wounds))state.virusTraining.wounds=V.zero();
  // A launch which lost its old visual ticket must not consume surviving payload twice.
  for(const [id,r] of Object.entries(old?.runs??{}))if(r.virus&&!state.runs[id]){
   const ret=state.virusCombat.returns[r.combatId];
   if(!ret)V.returnVirus(state.virusTraining,r.virus.player);
   delete state.virusCombat.flights[r.combatId];
  }
  let orders=[];try{orders=JSON.parse(storage?.getItem('vice-blackout-orders-v1')??'[]')??[]}catch{}
  for(const [id,r] of Object.entries(state.virusCombat.returns)){
   const flight=state.virusCombat.flights[id];
   if(!Array.isArray(orders)||!orders.some(o=>o?.resolved&&o.missionId===flight?.missionId&&'march-'+o.slot===id)){
    V.returnVirus(state.virusTraining,r.groups);delete state.virusCombat.returns[id];delete state.virusCombat.flights[id];
   }
  }
 }
 if(mailEnabled&&(!state.mail||typeof state.mail!=='object'||Array.isArray(state.mail)))state.mail={};
 if(mailEnabled&&!Object.hasOwn(state.mail,'report-system-stat-update-v1'))state.mail['report-system-stat-update-v1']={id:'report-system-stat-update-v1',type:'system',title:'Command update: Active stats & Mail',at:now(),read:false,starred:false,rev:0,claimStatus:'none',system:{kind:'update',body:'Combat research and equipped appearance bonuses now affect supported gameplay. Report rewards must be claimed. Citadel Class, cycle and threat are separate stats.'},rewards:{base:{},bonus:{},module:null}};
 // Existing in-progress targets keep their original contact curve until cleared.
 // All untouched targets and later rebuilds use the consistent class curve.
 if(config.researchCombatGate===true&&state.combatBalanceVersion!==1){
  state.legacyBalanceTargets={};
  for(const [id,n] of Object.entries(state.shipCombat?.damage??{}))if(n>0)state.legacyBalanceTargets[id]=true;
  for(const r of Object.values(state.runs??{}))if(r.strike)state.legacyBalanceTargets[r.targetId]=true;
  state.combatBalanceVersion=1;
 }
 const profileDistrict=(d,id)=>config.researchCombatGate===true&&!state.legacyBalanceTargets?.[id]?{...d,researchCombatBalance:true}:d;
 let resetting=false;
 const combatDistricts=[...districts.values()].filter(d=>d.type==='ai'&&!d.future);
 function recordedDefeats(source){
  const known=Object.create(null);
  for(const d of combatDistricts){
   const authored=[d.heartId,...(d.supportIds??[])].filter(Boolean),raw=source.sites?.[d.id];
   // A past successful Heart requires every authored support to be off.
   const cleared=raw?.cleared===true||(Array.isArray(source.objectives)&&source.objectives.includes(d.objectiveId??d.id));
   for(const id of authored){
    const mark=Object.hasOwn(source.firstDefeats??{},id)?source.firstDefeats[id]:null;
    if(mark==='paid'||mark==='history'||(mailEnabled&&mark==='pending'))known[id]=mark;
    else if(cleared||(Array.isArray(raw?.disabled)&&raw.disabled.includes(id)))known[id]='history';
   }
  }
  return known;
 }
 
 if(economyEnabled){
  if(state.economy?.version!==2){state=fresh();}
  else {state.resources={...Econ.makeWallet(),...state.resources}; state.economy.stations={...Econ.makeEconomy().stations,...state.economy.stations};}
 }
 if(config.fleetEntitlementGate===true)migrateFleetEntitlements(state,storage,fleetRank());
 if(dailyEnabled){ensureDaily(state,now());if(!state.dailyResearchSeen||typeof state.dailyResearchSeen!=='object'||Array.isArray(state.dailyResearchSeen)){state.dailyResearchSeen=copy(actionBonuses().sources[0]?.ranks??{});}}
 state.firstDefeats=recordedDefeats(state);
 if(cycleEnabled){
  state.citadelClears=Object.fromEntries(combatDistricts.map(d=>[d.id,currentCycle(state.citadelClears,d.id,state.sites?.[d.id]?.cleared===true||state.objectives.includes(d.objectiveId??d.id))]));
  state.citadelReceipts=state.citadelReceipts&&typeof state.citadelReceipts==='object'?state.citadelReceipts:{};
  state.shipModules=state.shipModules&&typeof state.shipModules==='object'?state.shipModules:{};
 }
 let baseFrontier=Object.fromEntries([...frontierSupplies].map(k=>[k,state.resources[k]??0]));
 let baseSignal=baseFrontier[REPAIR_RESOURCE];
 function persistedCampaign(){
  try{const saved=JSON.parse(storage?.getItem(key)??'null');return saved?.v===1?saved:null;}catch{return null;}
 }
 function mergeFirstDefeats(){
  if(resetting)return;
  const persisted=persistedCampaign();if(!persisted)return;
  const incoming=recordedDefeats(persisted);
  const newPaid=Object.entries(incoming).some(([id,mark])=>mark==='paid'&&state.firstDefeats[id]!=='paid');
  // Reconcile the live saved frontier balance only when another already
  // committed completion is seen. Keep local changes since this tab's save.
  if(newPaid){
   for(const k of frontierSupplies){
    const amount=persisted.resources?.[k];
    if(!Number.isSafeInteger(amount)||amount<0)continue;
    state.resources[k]=Math.max(0,amount+(state.resources[k]??0)-baseFrontier[k]);baseFrontier[k]=amount;
   }
   baseSignal=baseFrontier[REPAIR_RESOURCE];
   for(const receipt of [REPAIR_SUPPLY_RECEIPT,FIELD_REPAIR_RECEIPT])if(persisted[receipt]===true)state[receipt]=true;
  }
  for(const [id,mark] of Object.entries(incoming))if(!state.firstDefeats[id]||mark==='paid')state.firstDefeats[id]=mark;
 }
 function firstDefeat(districtId,targetId){
  const supplies=economyEnabled?Econ.economyFirstDefeat(districts.get(districtId),targetId,state.hq):firstDefeatSupplies(districts.get(districtId),targetId);if(!supplies)return null;
  const persisted=persistedCampaign(),mark=state.firstDefeats[targetId]??(persisted?recordedDefeats(persisted)[targetId]:null);
  return {supplies,status:mark??'available'};
 }
 function mergeRepairReceipt(){
  if(resetting)return;
  const persisted=persistedCampaign();
  if(!persisted)return;
  const newOne=persisted[REPAIR_SUPPLY_RECEIPT]===true&&!state[REPAIR_SUPPLY_RECEIPT];
  const newField=persisted[FIELD_REPAIR_RECEIPT]===true&&!state[FIELD_REPAIR_RECEIPT];
  if(!newOne&&!newField)return;
  for(const k of newField?frontierSupplies:[REPAIR_RESOURCE]){
   const amount=persisted.resources?.[k];
   if(!Number.isSafeInteger(amount)||amount<0)return;
  }
  for(const k of newField?frontierSupplies:[REPAIR_RESOURCE]){
   const amount=persisted.resources[k];
   state.resources[k]=Math.max(0,amount+(state.resources[k]??0)-baseFrontier[k]);baseFrontier[k]=amount;
  }
  baseSignal=baseFrontier[REPAIR_RESOURCE];
  if(newOne)state[REPAIR_SUPPLY_RECEIPT]=true;
  if(newField)state[FIELD_REPAIR_RECEIPT]=true;
 }
 function mergeCitadelReceipts(){
  if(!cycleEnabled||resetting)return;
  const p=persistedCampaign();if(!p)return;
  const incoming=p.citadelReceipts??{},newly=Object.keys(incoming).some(k=>!Object.hasOwn(state.citadelReceipts,k));
  if(newly){
   for(const k of frontierSupplies){const amount=p.resources?.[k];if(Number.isSafeInteger(amount)&&amount>=0){state.resources[k]=Math.max(0,amount+(state.resources[k]??0)-baseFrontier[k]);baseFrontier[k]=amount;}}
   baseSignal=baseFrontier[REPAIR_RESOURCE];
  }
  for(const d of combatDistricts){
   const local=cycleFor(d.id),remote=currentCycle(p.citadelClears,d.id,p.sites?.[d.id]?.cleared===true||p.objectives?.includes(d.objectiveId??d.id));
   if(newly&&p.sites?.[d.id]){
    const r=p.sites[d.id],l=state.sites[d.id]??{};
    if(remote>local)state.sites[d.id]=copy(r);
    else if(remote===local&&!(l.offlineUntil>now())&&!(r.offlineUntil>now())&&Object.values(incoming).some(x=>x.source===d.id&&!Object.hasOwn(state.citadelReceipts,x.id)))state.sites[d.id]={...l,disabled:[...new Set([...((l.offlineUntil&&l.offlineUntil<=now())?[]:l.disabled??[]),...((r.offlineUntil&&r.offlineUntil<=now())?[]:r.disabled??[])])]};
   }
   state.citadelClears[d.id]=Math.max(local,remote);
  }
  for(const [k,v] of Object.entries(incoming))if(!Object.hasOwn(state.citadelReceipts,k))state.citadelReceipts[k]=v;
  for(const [k,v] of Object.entries(p.shipModules??{}))if(!Object.hasOwn(state.shipModules,k))state.shipModules[k]=v;
 }
 function staleCampaign(){
  if(!mailEnabled||!storage?.getItem||stagingMail)return false;
  if(campaignStale)return true;
  try{
   const current=storage.getItem(key)??null;
   if(!saveBaseKnown||current!==saveBase){campaignStale=true;try{config.onCampaignConflict?.();}catch{}return true;}
  }catch{}
  return false;
 }
 const saveError=()=>campaignStale?'campaign-changed':'reward-save-unavailable';
 const save=()=>{if(stagingMail)return true;if(staleCampaign())return false;try{
  mergeFirstDefeats();mergeRepairReceipt();mergeCitadelReceipts();mergeMissionMail();
  if(config.fleetEntitlementGate===true)migrateFleetEntitlements(state,storage,fleetRank());
  const payload=JSON.stringify(state);
  if(staleCampaign())return false;
  if(!mailEnabled||!storage?.getItem){storage?.setItem(key,payload);}
  else if(payload!==saveBase){
   storage?.setItem(key,payload);
   if((storage.getItem(key)??null)!==payload){campaignStale=true;try{config.onCampaignConflict?.();}catch{}return false;}
   saveBase=payload;
  }
  baseFrontier=Object.fromEntries([...frontierSupplies].map(k=>[k,state.resources[k]??0]));baseSignal=baseFrontier[REPAIR_RESOURCE];
  return true;
 }catch{return false;}};

 function dailyRecord(id,n,at=now()){if(dailyEnabled)recordSector3(state,id,n,at);return dailyEnabled&&recordDailyActivity(state,id,n,at);}
 function dailyView(){
  if(!dailyEnabled||staleCampaign())return null;const before=state.dailyMissions,ensured=ensureDaily(state,now());
  if(ensured.changed&&!save()){state.dailyMissions=before;return null;}return dailyModel(ensured.daily,now());
 }
 function dailyClaim(request){
  if(!dailyEnabled)return deny('daily-unavailable');
  return mutateMail(()=>{const {daily}=ensureDaily(state,now());const r=claimDaily(daily,request,now());
   if(!r.ok)return r;if(!Econ.credit(state.resources,r.rewards))return deny('daily-reward-unavailable');
   if(daily.receipts['chest:325'])earnSector3Vip(state,'daily:'+daily.day,10,now());return ok({...r,view:dailyModel(daily,now())});});
 }
 function weeklyView(){if(!dailyEnabled||staleCampaign())return null;return sector3View(copy(state),now());}
 function weeklyClaim(request){if(!dailyEnabled)return deny('weekly-unavailable');return mutateMail(()=>{const r=claimSector3(state,request,now());if(!r.ok)return r;if(!Econ.credit(state.resources,r.rewards))return deny('weekly-reward-unavailable');return ok({...r,view:sector3View(state,now())});});}
 const liveView=fn=>()=>dailyEnabled&&!staleCampaign()?fn(copy(state),now()):null;
 const liveAction=fn=>request=>dailyEnabled?mutateMail(()=>fn(state,now(),request)):deny('activity-unavailable');
 const sector2ViewBridge=liveView((s,t)=>sector2Model(s,config,t));
 const sector2ActionBridge=liveAction((s,t,r)=>sector2Reduce(s,config,t,r));
 const sector4ViewBridge=liveView(sector4View),sector4ActionBridge=liveAction(sector4Action);
 const allianceViewBridge=liveView((s,t)=>allianceView(s,config,t)),allianceActionBridge=liveAction((s,t,r)=>allianceAction(s,config,t,r));
 const shipWorkshopViewBridge=liveView((s,t)=>shipWorkshopView(s,{...config,entitlementStorage:storage,vipRank:()=>Math.max(sector3VipRank(s),Number(config.vipRank?.()??globalThis.VICE_PROFILE?.vip??0))},t)),shipWorkshopActionBridge=liveAction((s,t,r)=>r?.action==='import-cauter'?importCauterFinds(s,readCauterInventory(storage),t):shipWorkshopAction(s,{...config,entitlementStorage:storage,vipRank:()=>Math.max(sector3VipRank(s),Number(config.vipRank?.()??globalThis.VICE_PROFILE?.vip??0))},t,r));
 function offlineView(){
  if(!offlineEnabled||!state.offlineRecovery)return null;
  return copy({...Off.report(state.offlineRecovery),hq:state.hq,levels:state.economy.stations,currentRates:Off.fullHaul(state.economy.stations,research()['hq-production'])});
 }
 function offlineActivity(action='active'){
  if(!offlineEnabled||!['active','away'].includes(action))return deny('offline-unavailable');
  if(staleCampaign())return deny('campaign-changed');
  const before=copy(state),priorFrontier={...baseFrontier},priorSignal=baseSignal;
  const result=Off.reduceRecovery(state,{action,now:now(),stations:state.economy.stations,bonus:research()['hq-production']});
  if(!result.changed)return ok({reason:result.reason,report:offlineView()});
  state=result.state;
  if(!save()){state=before;baseFrontier=priorFrontier;baseSignal=priorSignal;return deny(saveError());}
  return ok({reason:result.reason,report:offlineView()});
 }
 function offlineClaim(){
  if(!offlineEnabled)return deny('offline-unavailable');
  // Same authoritative campaign lock and stale-save fence as Mail/Daily claims.
  return mutateMail(()=>{
   const result=Off.reduceRecovery(state,{action:'collect',now:now(),stations:state.economy.stations,bonus:research()['hq-production']});
   if(!result.receipt)return deny(result.reason);
   state=result.state;return ok({receipt:copy(result.receipt)});
  });
 }
 function virusCapacity(shipId){return V.maxPayload(100+5*(state.economy?.stations?.payload??0),actionBonuses(shipId).totals);}
 function virusView(){
  if(!virusEnabled)return null;
  waveImpact();
  const v=state.virusTraining,all=V.addReserved(v,state.runs,state.virusCombat.returns),capacity=virusCapacity();
  return copy({...v,capacity,reserve:{capacity,used:V.totalGrid(all.stock),queued:v.job?.qty??0,free:Math.max(0,capacity-V.totalGrid(all.stock)-(v.job?.qty??0))},missions:Object.fromEntries(Object.entries(state.runs).filter(([,r])=>r.virus).map(([id,r])=>[id,r.virus])),returns:state.virusCombat.returns});
 }
 function virusQuote(lab,tier,qty,mode='train'){
  if(!virusEnabled)return null;
  return (mode==='promotion'?economyPromotionQuote:economyQuote)(V.addReserved(state.virusTraining,state.runs,state.virusCombat.returns),lab,tier,qty,state.resources,state.hq,{homeStock:state.virusTraining.stock,stationCapacity:100+5*(state.economy?.stations?.payload??0),payloadStationLevel:state.economy?.stations?.payload??0,bonuses:research()});
 }
 function atomicVirus(fn){
  if(!virusEnabled||staleCampaign())return deny('campaign-changed');
  const before=copy(state),r=fn();
  if(!r.ok){state=before;return r;}
  if(!save()){state=before;return deny(saveError());}
  return r;
 }
 function virusTrain(lab,tier,qty,mode='train'){
  waveImpact();
  return atomicVirus(()=>{if(!['train','promotion'].includes(mode))return deny('training-unavailable');const q=virusQuote(lab,tier,qty,mode);if(!q?.enabled)return deny('training-unavailable');
   const cost=Object.fromEntries(economyResourceKeys.map((k,i)=>[k,q.cost[i]]));
   if(!Econ.debit(state.resources,cost))return deny('training-unavailable');
   const t=now(),job={lab,tier,qty,...(qty>5?{batchLimit:10}:{}),start:t,end:t+q.time,trainingReduction:q.trainingReduction,rushedMs:0,...(q.stationTrainingReduction?{stationTrainingReduction:q.stationTrainingReduction}:{}),...(q.stationCostReduction?{stationCostReduction:q.stationCostReduction}:{})};if(mode==='promotion'){const v=state.virusTraining,from=tier-1,stock=v.stock[lab][from],wound=v.wounds[lab][from]*qty/stock;v.stock[lab][from]-=qty;v.wounds[lab][from]=Math.max(0,v.wounds[lab][from]-wound);job.kind='promotion';job.promotionWound=V.promotionWound(lab,from,tier,wound);}state.virusTraining.job=job;return ok({job:copy(job),cost});});
 }
 function virusCollect(){
  waveImpact();
  return atomicVirus(()=>{const j=copy(state.virusTraining.job),qty=collect(state.virusTraining,now());if(qty&&j?.kind!=='promotion')dailyRecord('train',qty);return qty?ok({qty,job:j}):deny('training-not-ready');});
 }
 function virusRush(cores){
  waveImpact();
  return atomicVirus(()=>{const q=economyRush(state.virusTraining,now(),cores,cost=>Econ.debit(state.resources,cost));return q?ok(q):deny('training-unavailable');});
 }
 function garrison(districtId){
  const d=districts.get(districtId),cls=citadelClass(districtId);
  if(virusEnabled&&d?.researchFacility){return V.ensureGarrison(state.virusCombat,{id:d.id,supportIds:[d.researchFacility]},1,0,{hq:1,cleared:false,disabled:state.researchFacility?.captured?[d.researchFacility]:[]});}
  if(!virusEnabled||d?.type!=='ai'||!cls)return null;
  const a=status(districtId),cycle=cycleFor(districtId);
  // Offline old cycle remains visible until its actual reboot deadline.
  if(a.offline&&state.virusCombat.sites[districtId])return state.virusCombat.sites[districtId];
  return V.ensureGarrison(state.virusCombat,d,cls,cycle,{hq:state.hq,cleared:a.cleared,disabled:a.disabled,
   legacyDamage:id=>Math.min(1,(state.shipCombat?.damage?.[id]??0)/siegeProfile(profileDistrict(d,id),id,cycle).total)});
 }
 function garrisonPreview(districtId,targetId){
  const g=garrison(districtId);return g?V.garrisonInfo(g,targetId??districts.get(districtId)?.heartId):null;
 }
 function rescoutRequired(id){const s=garrison(id);return !!s?.stale;}
 function adaptViruses(){
  if(!virusEnabled)return null;
  for(const d of combatDistricts)if(state.sites[d.id]?.cleared||state.objectives.includes(d.objectiveId??d.id))garrison(d.id);
  const notice=V.adaptHQ(state.virusCombat,state.hq,id=>status(id).cleared);
  if(notice&&mailEnabled){
   const id='report-ai-adaptation-hq-'+notice.hq;
   state.mail[id]={id,type:'system',title:'AI adaptation detected · HQ '+notice.hq,at:now(),read:false,starred:false,rev:0,claimStatus:'none',system:{kind:'adaptation',body:'Previously cleared Citadels can upgrade their virus technology. Rescout each affected district before another attack. Partial siege casualties remain permanent.',affected:notice.affected,hq:notice.hq},rewards:{base:{},bonus:{},module:null}};
  }
  return notice;
 }
 function updateReturnAt(combatId,returnAt){
  if(!virusEnabled||staleCampaign()||!Number.isFinite(returnAt))return false;
  const f=state.virusCombat.flights[combatId];if(!f)return false;
  const before=copy(state),v=Math.max(now(),Math.round(returnAt));f.returnAt=v;
  if(state.virusCombat.returns[combatId])state.virusCombat.returns[combatId].returnAt=v;
  if(!save()){state=before;return false;}return true;
 }
 function pendingWaves(){return virusEnabled?Object.values(state.virusCombat.retaliation?.pending??{}).map(copy):[];}
 function releaseReturns(until,only){
  let changed=false;
  for(const [id,r] of Object.entries(state.virusCombat.returns))if((!only&&r.returnAt<=until)||id===only){V.returnVirus(state.virusTraining,r.groups);delete state.virusCombat.returns[id];changed=true;}
  return changed;
 }
 function waveImpact(){
  if(!virusEnabled||staleCampaign())return [];
  const fleet=config.homeFleet?.()??[];if(fleet.some(x=>!x?.shipId))return [];
  const before=copy(state),t=now(),due=pendingWaves().filter(w=>w.impactAt<=t).sort((a,b)=>a.impactAt-b.impactAt||a.id.localeCompare(b.id)),reports=[];
  for(const w of due){
   // On resume, let a persisted unresolved sortie actually finish first if
   // it was due to have docked before the historical wave arrived.
   if(Object.values(state.runs).some(r=>state.virusCombat.flights[r.combatId]?.returnAt<=w.impactAt))break;
   releaseReturns(w.impactAt);
   for(const x of fleet){if(!x?.id||state.shipCombat?.ships[x.id])continue;state.shipCombat.ships[x.id]={...newShip(),nameId:x.shipId};}
   const defense=Math.round((research()['hard-shell']??0)*.25+(research()['counterpulse']??0)*.25);
   const adapter={reserve:state.virusTraining.stock,ships:state.shipCombat?.ships??{},retaliation:state.virusCombat.retaliation};
   const r=applyHQWave(adapter,w.id,{now:t,defensePct:defense,quoteRepair:({shipId,before,after})=>{const b=actionBonuses(adapter.ships[shipId]?.nameId).totals,a=Econ.repairEconomyQuote(before,state.resources,b),z=Econ.repairEconomyQuote(after,state.resources,b);return {seconds:Math.max(0,z.seconds-a.seconds),costs:Object.fromEntries(Econ.KEYS.map(k=>[k,Math.max(0,z.costs[k]-a.costs[k])]))};},quoteRetrain:({lost,totalLost})=>{const empty=V.initVirusTraining(null),costs=Object.fromEntries(Econ.KEYS.map(k=>[k,0]));let ms=0;for(let f=0;f<3;f++)for(let tier=0;tier<3;tier++){let n=lost[f][tier];while(n>0){const q=economyQuote({...empty,stock:V.zero(),job:null},f,tier,Math.min(n,5),state.resources,state.hq,{bonuses:research()});if(!q)break;ms+=q.time;q.cost.forEach((v,i)=>costs[economyResourceKeys[i]]+=v);n-=5;}}return {units:totalLost,costs,seconds:ms/1000};},dockedAt:(_ship,at,id)=>{const f=state.virusCombat.flights[id];return !f||f.launchAt>at||f.returnAt<=at;}});
   if(!r.applied)continue;
   for(let f=0;f<3;f++)for(let i=0;i<3;i++){const n=adapter.reserve[f][i];state.virusTraining.wounds[f][i]*=n?r.state.reserve[f][i]/n:0;}
   state.virusTraining.stock=r.state.reserve;state.virusCombat.retaliation=r.state.retaliation;
   for(const hit of r.report.ships){
    const ship=r.state.ships[hit.id],old=state.shipCombat.ships[hit.id];ship.repairAt=Math.max(w.impactAt,old.repairAt??0);snapshotRepair(ship);
   }
   if(state.shipCombat)state.shipCombat.ships=r.state.ships;
   const report={...r.report,id:'report-'+r.report.id,type:'wave',title:'Citadel return wave',districtId:w.sourceId,districtName:districts.get(w.sourceId)?.name??w.sourceId,targetClass:w.classNumber,at:w.impactAt,read:false,starred:false,rev:0,claimStatus:'none',rewards:{base:{},bonus:{},module:null}};
   if(mailEnabled)state.mail[report.id]=report;reports.push(copy(report));
  }
  if(reports.length&&!save()){state=before;return [];}
  return reports;
 }
 function initCombat(){
  if(!combatEnabled)return;
  if(!state.shipCombat){state.shipCombat={ships:{},damage:{}};if(!economyEnabled)state.resources[REPAIR_RESOURCE]=(state.resources[REPAIR_RESOURCE]??0)+120;}
  for(const v of Object.values(state.shipCombat.ships))if(!shipReady(v)&&!v.repairAt&&!Object.values(state.runs).some(r=>state.shipCombat.ships[r.combatId]===v)){v.repairAt=now();snapshotRepair(v);}
  save();
 }
 initCombat();
 const shipState=id=>state.shipCombat?.ships[id]??newShip();
 function dock(id,at=now()){
  if(staleCampaign())return;
  if(virusEnabled){waveImpact();const b=copy(state);releaseReturns(at,id);delete state.virusCombat.flights[id];if(!save()){state=b;return;}}
  const v=state.shipCombat?.ships[id];
  if(v&&!shipReady(v)&&!v.repairAt){v.repairAt=at;snapshotRepair(v);save();}
 }
 function repair(){
  if(staleCampaign()||!combatEnabled)return false;
  if(virusEnabled)waveImpact();
  mergeRepairReceipt();
  let changed=false;const back=dailyEnabled?{ships:copy(state.shipCombat.ships),resources:copy(state.resources),daily:copy(state.dailyMissions),sector3:state.sector3?copy(state.sector3):undefined,base:{...baseFrontier},signal:baseSignal}:null;
  for(const [id,v] of Object.entries(state.shipCombat.ships)){
   if(Object.values(state.runs).some(r=>r.combatId===id)||virusEnabled&&state.virusCombat.flights[id]?.returnAt>now())continue;
   const old=v.repairAt,vitals=v.shield+v.hull,budget=Math.max(0,state.resources[REPAIR_RESOURCE]??0),spent=economyEnabled?Econ.repairEconomyTicks(v,now(),state.resources,{bonuses:v.repairResearch}):repairTicks(v,now(),budget);
   if(spent&&!economyEnabled)state.resources[REPAIR_RESOURCE]-=spent;
   if(shipReady(v)&&v.repairResearch){delete v.repairResearch;changed=true;}
   if(spent>0)dailyRecord('repair',Math.max(0,v.shield+v.hull-vitals));
   changed||=spent>0||v.repairAt!==old;
  }
  if(changed&&!save()&&back){state.shipCombat.ships=back.ships;state.resources=back.resources;state.dailyMissions=back.daily;if(back.sector3)state.sector3=back.sector3;else delete state.sector3;baseFrontier=back.base;baseSignal=back.signal;return false;}return changed;
 }
 const repairRows=()=>Object.entries(state.shipCombat?.ships??{}).filter(([,v])=>v.repairAt&&!shipReady(v)).map(([id,v])=>({id,...v,...(economyEnabled?Econ.repairEconomyQuote(v,state.resources,v.repairResearch):{...repairQuote(v),paused:!(state.resources[REPAIR_RESOURCE]>0)})}));
 function cycleFor(id){const d=districts.get(id);return cycleEnabled?currentCycle(state.citadelClears,id,state.sites?.[id]?.cleared===true||state.objectives.includes(d?.objectiveId??id)):0;}
 function attackPlan(districtId,id,ship,bonuses,shipId){
  const d=districts.get(districtId);
  if(!combatEnabled||(!isFacility(districtId,id)&&d?.type!=='ai'))return null;
  const snap=bonuses?.totals?bonuses:actionBonuses(shipId??shipState(ship).nameId);
  const real=virusEnabled&&garrisonPreview(districtId,id);
  const plan=strikePlan(isFacility(districtId,id)?{id:'cauter',tier:1,supportIds:[id]}:profileDistrict(d,id),id,real?0:state.shipCombat.damage[id]??0,shipState(ship),real?0:cycleFor(districtId),snap.totals);
  if(isFacility(districtId,id)){plan.ms=22500;plan.left=22500;plan.profile={...plan.profile,total:22500,fire:Math.min(plan.profile.fire,16)};}
  if(real){plan.damageLeft=Math.round(plan.profile.total*real.integrity);plan.left=Math.max(1,Math.round(plan.left*real.integrity));plan.virusCombat=true;plan.garrison=real;}
  if(config.researchCombatGate===true&&!isFacility(districtId,id)){
   const readiness=combatReadiness(snap,citadelClass(districtId),cycleFor(districtId),id===d.heartId);
   plan.readiness=readiness;
   if(!readiness.ready&&!real){plan.underpowered=true;plan.ms=Math.min(plan.ms,id===d.heartId?6000:3000);plan.capped=true;}
  }
  return plan;
 }
 // Read-only visual hook: fractions reflect actual cumulative siege damage.
 function heartIntegrity(districtId,targetId){
  const d=districts.get(districtId);
  if(!combatEnabled||d?.type!=='ai'||d.heartId!==targetId)return null;
  if(status(districtId).offline)return 0;
  if(virusEnabled){const g=garrisonPreview(districtId,targetId);if(g)return g.integrity;}
  const total=siegeProfile(profileDistrict(d,targetId),targetId,cycleFor(districtId)).total, damage=state.shipCombat?.damage?.[targetId]??0;
  return total>0?Math.min(1,Math.max(0,(total-damage)/total)):null;
 }
 // Saved deadline is authoritative; no extra visual state enters storage.
 function heartReboot(districtId,targetId){
  const d=districts.get(districtId);
  if(!combatEnabled||d?.type!=='ai'||d.heartId!==targetId)return null;
  const end=state.sites[districtId]?.offlineUntil;
  if(!Number.isFinite(end)||end<=0)return null;
  return {end,duration:d.rebootMs??90000};
 }
 function exchange(id,ms){
  const r=state.runs[id];
  if(!r?.strike)return;
  const {shipId,combatId,targetId,strike}=r;
  const end=ms>=strike.ms?strike.ms:Math.max(0,Math.floor(ms/1000)*1000);
  if(end<=r.applied||staleCampaign())return;
  const v=state.shipCombat.ships[combatId]??newShip();
  if(applyStrikeFire(v,strike,r.applied,end)){v.nameId=shipId;state.shipCombat.ships[combatId]=v;}
  if(r.virus){const g=garrison(r.districtId);V.advanceVirus(r.virus,g,targetId,end);const info=V.garrisonInfo(g,targetId);state.shipCombat.damage[targetId]=Math.round(strike.profile.total*(1-info.integrity));}
  else if(!strike.underpowered)state.shipCombat.damage[targetId]=Math.min(strike.profile.total,(state.shipCombat.damage[targetId]??0)+strikeDamageAt(strike,end)-strikeDamageAt(strike,r.applied));
  r.applied=end;save();
 }
 const finishObjective=id=>{if(id&&!state.objectives.includes(id))state.objectives.push(id);};
 const status=id=>{
  const a=state.sites[id]??{},stamp=now(),until=a.offlineUntil??0,offline=until>stamp;
  const expiry=Math.min(until,a.boostUntil??until),boostActive=offline&&expiry>stamp;
  return {cleared:!!a.cleared,offline,offlineUntil:offline?until:0,disabled:until&&!offline?[]:[...(a.disabled??[])],boostActive,boostUntil:boostActive?expiry:0,nextBoostAt:a.nextBoostAt??0,bonusSites:boostActive?[...(a.bonusSites??[])]:[]};
 };
 function gate(id,shipId){
  const d=districts.get(id);if(!d||d.future)return deny('uncharted-sector');
  if(!starter.has(id)&&state.hq<(d.minHQ??1))return deny('hq-locked',{minHQ:d.minHQ});
  if(d.practice&&!state.owned.includes(config.starterModule)&&!status(id).cleared)return deny('starter-emp-required');
  const missing=(d.requires??[]).filter(x=>!state.objectives.includes(x));
  if(missing.length)return deny('prior-objective',{missing});
  if(d.requiresSurvey&&!state.discovered.includes(d.requiresSurvey)&&!state.discovered.includes(id)&&!state.owned.includes(d.recovery?.id))return deny('prior-survey',{districtId:d.requiresSurvey});
  // Protection follows the campaign's recovered modules, never a cosmetic skin or a slot.
  const routeModule=d.routeModule??(d.type==='ai'?d.moduleId:null);
  if(routeModule&&!state.owned.includes(routeModule))return deny('emp-protection',{moduleId:routeModule});
  return ok();
 }
 function access(id,{shipId,action,targetId}){
  if(staleCampaign())return deny('campaign-changed');
  const g=gate(id,shipId);if(!g.ok)return g;const d=districts.get(id);
  if(isFacility(id,targetId)&&virusEnabled){
   const f=state.researchFacility;
   if(action==='scout')return f.captured?deny('already-charted'):ok();
   if(action==='attack')return !f.scouted?deny('research-scout-required'):f.captured?deny('support-offline'):ok();
   if(action==='gather'&&!f.captured)return deny('research-capture-required');
  }
  if(action==='scout'){
   if(virusEnabled&&d.type==='ai'&&rescoutRequired(id)){if(status(id).offline)return deny('fortress-offline',{until:status(id).offlineUntil});return Object.values(state.runs).some(r=>r.districtId===id&&r.action==='attack')?deny('destination-busy'):ok();}
   return starter.has(id)||state.discovered.includes(id)?deny('already-charted'):ok();
  }
  if(action==='gather'){
   if(economyEnabled&&state.hq<Econ.gatherUnlock(d))return deny('hq-locked',{minHQ:Econ.gatherUnlock(d)});
   if(d.reusableRelay&&targetId===d.recovery?.site&&state.hq>=(d.recovery.minHQ??1)&&!state.owned.includes(d.recovery.id))return deny('wrong-action');
   return d.gather?.[targetId]?ok():deny('wrong-action');
  }
  if(action==='recover'){
   if(!d.recovery?.id||d.recovery.site!==targetId)return deny('wrong-action');
   if(state.hq<(d.recovery.minHQ??1))return deny('hq-locked',{minHQ:d.recovery.minHQ});
   if(d.recovery.entryModule&&!state.owned.includes(d.recovery.entryModule))return deny('emp-protection',{moduleId:d.recovery.entryModule});
   if(state.owned.includes(d.recovery.id))return deny('module-already-recovered');
   return ok();
  }
  if(action!=='attack'||d.type!=='ai')return deny('wrong-action');
  const a=status(id),support=d.supportIds??[];if(a.offline)return deny('fortress-offline',{until:a.offlineUntil});
  if(virusEnabled&&rescoutRequired(id))return deny('citadel-rescout');
  if(virusEnabled&&Object.values(state.runs).some(r=>r.districtId===id&&r.action==='scout'))return deny('destination-busy');
  if(cycleEnabled&&!virusEnabled&&cycleFor(id)>0&&(targetId===d.heartId||support.includes(targetId))){
   const profile=siegeProfile(d,targetId,cycleFor(id)),cadence=targetId===d.heartId?5000:3000;
   // A later ship-power system can supply a larger survivable contact budget.
   const capacity=config.citadelContactCapacity?.(shipId)??19500;
   if(Math.round(cadence*profile.fire/300)>=capacity)return deny('citadel-strength-required',{cycle:cycleFor(id)+1});
  }
  if(targetId===d.heartId){
   const missing=support.filter(k=>!a.disabled.includes(k));
   return missing.length?deny('supports-online',{missing}):ok();
  }
  return support.includes(targetId)?a.disabled.includes(targetId)?deny('support-offline'):ok():deny('wrong-action');
 }
 function discover(ids,commit=true){
  if(staleCampaign())return;
  const seen=new Set(state.discovered);let changed=false;
  for(const id of ids)if(districts.has(id)&&!seen.has(id)){seen.add(id);changed=true;}
  if(changed){state.discovered=[...seen];if(commit)save();}
 }
 const targetAssigned=(districtId,targetId)=>Object.values(state.runs).some(r=>r.districtId===districtId&&r.targetId===targetId);
 const busy=id=>Object.values(state.runs).some(x=>x.shipId===id);
 function gatherBonus(districtId,targetId){
  const d=districts.get(districtId);
  if(d?.reusableRelay&&targetId===d.recovery?.site&&state.hq>=(d.recovery.minHQ??1)&&!state.owned.includes(d.recovery.id))return null;
  const links=(config.gatherBoosts??[]).filter(r=>r.sourceDistrict===districtId&&r.targetId===targetId);
  let best=null;
  for(const r of links){
   const heart=status(r.heartDistrict);
   if(heart.boostActive&&(!r.bonusChance||heart.bonusSites.includes(targetId))){
    const score=r.multiplier*10+(1-(r.workFactor??1))*2+(r.coreChance??0);
    if(!best||score>best.score)best={...r,until:heart.boostUntil,score};
   }
  }
  return best;
 }
 // Ordinary salvage can fund repairs even when the fleet cannot fight.
 const shipReadyFor=(id,action)=>action==='gather'||canLaunch(shipState(id));
 function dispatch({districtId,shipId,combatId=shipId,action,targetId,durationMs,committedGatherBonus,reportSite,virusSelection,returnMs}){
  if(staleCampaign())return deny('campaign-changed');
  if(virusEnabled)waveImpact();
  if(config.fleetEntitlementGate===true&&!shipEntitlement(shipId).unlocked)return deny('ship-not-unlocked');
  if(!shipId||busy(shipId)||virusEnabled&&state.virusCombat.flights[combatId]?.returnAt>now())return deny('ship-on-mission');
  if(combatEnabled&&!shipReady(shipState(combatId))&&shipState(combatId).nameId&&shipState(combatId).nameId!==shipId)return deny('skin-locked');
  if(combatEnabled&&!shipReadyFor(combatId,action))return deny('ship-repairing');
  if(targetAssigned(districtId,targetId))return deny('destination-busy');
  const a=access(districtId,{shipId,action,targetId});if(!a.ok)return a;
  const dispatchBefore=mailEnabled?copy(state):null;
  const t=now(),id='mission-'+(++state.seq),duration=Math.max(0,durationMs??config.durationMs[action]??0);
  const bonusSnapshot=actionBonuses(shipId),bonuses=bonusSnapshot.totals;
  const strike=action==='attack'?attackPlan(districtId,targetId,combatId,bonusSnapshot,shipId):null;
  const real=virusEnabled&&action==='attack'&&strike&&garrison(districtId);
  if(real&&!V.selectPayload(state.virusTraining,virusSelection,state.hq,virusCapacity(shipId))){state=dispatchBefore??state;return deny('virus-payload-required',{stock:copy(state.virusTraining.stock),capacity:virusCapacity(shipId)});}
  const virus=real?V.launchVirus(state.virusTraining,real,targetId,virusSelection,bonuses,strike.ms):null;
  if(virusEnabled){
   state.virusCombat.flights[combatId]={missionId:id,launchAt:t,returnAt:t+Math.max(duration,returnMs??duration)};
   if(combatEnabled&&!state.shipCombat.ships[combatId])state.shipCombat.ships[combatId]={...newShip(),nameId:shipId};
  }
  const vital=state.shipCombat?.ships[combatId];if(vital){vital.repairAt=0;delete vital.repairResearch;}
  state.runs[id]={districtId,shipId,combatId,action,targetId,...(virus?{virus}:{}),...(mailEnabled?{mailToken:globalThis.crypto?.randomUUID?.()??id+'-'+t,reportSite:reportSite??null,mailBefore:{ship:mailVitals(shipState(combatId)),damage:state.shipCombat?.damage?.[targetId]??0,...(virus?{actualIntegrity:V.garrisonInfo(real,targetId).integrity}: {})}}:{}),...(economyEnabled?{bonusSnapshot}:{}),readyAt:t+duration,...(cycleEnabled&&action==='attack'?{citadelCycle:cycleFor(districtId)}:{}),bonus:action==='gather'?(committedGatherBonus===undefined?gatherBonus(districtId,targetId):committedGatherBonus):null,...(strike?{strike,applied:0}:{}),...(economyEnabled&&action==='attack'&&bonuses['recovery-ledger']?{repeatLootPct:bonuses['recovery-ledger']}:{}) ,...(economyEnabled&&action==='gather'?{economyQuote:Econ.economyGather(districts.get(districtId),targetId,committedGatherBonus===undefined?gatherBonus(districtId,targetId):committedGatherBonus,state.economy.stations,state.hq,bonuses)}:{})};if(!save()&&dispatchBefore){state=dispatchBefore;return deny(saveError());}return ok({id,run:copy(state.runs[id])});
 }
 function settleMission(id){
  const r=state.runs[id];if(!r)return deny('unknown-mission');
  if(now()<r.readyAt)return deny('mission-not-ready',{remainingMs:r.readyAt-now()});
  const before=cycleEnabled&&r.action==='attack'?copy(state):null;
  // Finish the actual remaining contact even when an accelerated/reloaded caller didn't draw every pulse.
  if(r.virus){const g=garrison(r.districtId);V.advanceVirus(r.virus,g,r.targetId,r.strike.ms);const info=V.garrisonInfo(g,r.targetId);state.shipCombat.damage[r.targetId]=Math.round(r.strike.profile.total*(1-info.integrity));}
  delete state.runs[id];const {districtId,shipId,action,targetId}=r,d=districts.get(districtId);
  const cycle=cycleEnabled&&action==='attack'?(Number.isInteger(r.citadelCycle)?r.citadelCycle:cycleFor(districtId)):0;
  if(cycleEnabled&&action==='attack'){
   mergeCitadelReceipts();
   const claim=receiptId(districtId,targetId,cycle);
   if(cycle!==cycleFor(districtId)||Object.hasOwn(state.citadelReceipts,claim)){save();return deny('citadel-cycle-claimed');}
  }
  const a=access(districtId,{shipId,action,targetId});
  if(!a.ok&&!(r.virus&&a.reason==='citadel-rescout')){if(r.virus)V.returnVirus(state.virusTraining,r.virus.player);save();return a;}
  let actualBattle=null;
  if(r.virus){
   const g=garrison(districtId),node=g.nodes[targetId];
   actualBattle=V.battleVirusInfo(r.virus,g,targetId);
   const returnAt=state.virusCombat.flights[r.combatId]?.returnAt??now();
   state.virusCombat.returns[r.combatId]={returnAt,groups:copy(r.virus.player)};
   if(returnAt<=now())releaseReturns(now());
   if(V.groupsCount(node.groups)>0){save();return ok({type:'combat-partial',remaining:Math.round(r.strike.profile.total*actualBattle.garrison.integrity),contactRemaining:null,capped:r.strike.capped,virusBattle:actualBattle});}
   node.shutdown=true;
  }
  if(r.strike&&!r.virus){
   const remaining=r.strike.profile.total-(state.shipCombat.damage[targetId]??0);
   if(r.strike.underpowered){save();return ok({type:'combat-defeat',remaining,readiness:r.strike.readiness,capped:true});}
   if(remaining>0){save();return ok({type:'combat-partial',remaining,contactRemaining:Math.ceil(remaining*100/(100+(r.strike.powerPct??0))),capped:r.strike.capped});}
   delete state.shipCombat.damage[targetId];if(state.legacyBalanceTargets)delete state.legacyBalanceTargets[targetId];
  }
  if(r.virus){delete state.shipCombat.damage[targetId];if(state.legacyBalanceTargets)delete state.legacyBalanceTargets[targetId];}
  let outcome={type:action};
  if(action==='scout'&&isFacility(districtId,targetId)&&virusEnabled){
   state.researchFacility.scouted=true;outcome={...outcome,actualGarrison:garrisonPreview(districtId,targetId),researchFacility:true};
  }
  if(action==='scout'&&virusEnabled&&d.type==='ai'){const g=garrison(districtId);if(g){const adapted=g.stale;V.rescout(g,state.hq);outcome={...outcome,adapted,actualGarrison:garrisonPreview(districtId,d.heartId)};}}
  if(action==='gather'){
   const quote=economyEnabled?{...(r.economyQuote??Econ.economyGather(d,targetId,r.bonus,state.economy.stations,state.hq,actionBonuses(r.shipId).totals)),siegeGatherCredit:gatherQuote(d,targetId,r.bonus).siegeGatherCredit}:gatherQuote(d,targetId,r.bonus);
   if(!mailEnabled)for(const [kind,amount] of Object.entries(quote.supplies))state.resources[kind]=(state.resources[kind]??0)+amount;
   let prismCores=0;
   if(!economyEnabled&&r.bonus?.coreChance&&state.corePaid[r.bonus.heartDistrict]!==r.bonus.until&&random()<r.bonus.coreChance){
    state.corePaid[r.bonus.heartDistrict]=r.bonus.until;
    state.resources['Prism Cores']=(state.resources['Prism Cores']??0)+1;prismCores=1;
   }
   outcome={type:action,...quote,bonus:r.bonus,prismCores,signalTotal:state.resources[REPAIR_RESOURCE]??0};
  }else if(action==='recover'){
   const id=d.recovery.id,m=modules.get(id),fragmentsBefore=state.fragments[id]??0,profile=relayGuardProfile(d,m),readiness=relayGuardReadiness(profile,r.bonusSnapshot);
   if(economyEnabled&&config.researchCombatGate===true&&profile&&combatEnabled){
    const residual=relayGuardState(profile,{fragments:fragmentsBefore}).total;
    const vital=state.shipCombat.ships[r.combatId]??newShip();vital.nameId=r.shipId;
    takeFire(vital,Math.max(100,Math.round(residual*(readiness.ready?7:11))),r.bonusSnapshot?.totals);state.shipCombat.ships[r.combatId]=vital;
    if(!readiness.ready){const guard=relayGuardState(profile,{fragments:fragmentsBefore});outcome={type:'recovery-defeat',moduleId:id,obtained:false,fragments:fragmentsBefore,fragmentsRequired:profile.fragmentsRequired,readiness,guard:{...profile,before:guard.units,after:guard.units,totalBefore:guard.total,totalAfter:guard.total,neutralized:0,progressBefore:guard.progress,progressAfter:guard.progress,virusDeployment:false}};discover([districtId],false);save();return ok(outcome);}
   }
   const natural=!m.fragmentsOnly&&(d.recovery.first===true||random()<(m.dropChance??.25)),misses=(state.fragments[id]??0)+(natural?0:1),cap=m.fragmentsRequired??4,obtained=natural||misses>=cap;
   state.fragments[id]=obtained?0:misses;
   if(obtained){state.owned.push(id);finishObjective(d.objectiveId??d.id);}
   outcome={type:'recovery',moduleId:id,first:d.recovery.first===true,obtained,crafted:obtained&&!natural,fragmentsEarned:natural?0:1,fragments:obtained?0:misses,fragmentsRequired:cap,guard:relayGuardAttempt(d,m,{fragmentsBefore,fragmentsAfter:obtained?0:misses,obtained}),readiness};
  }else if(action==='attack'&&isFacility(districtId,targetId)&&actualBattle){
   state.researchFacility.captured=true;
   outcome={type:'research-facility-captured',researchFacility:true,researchReward:[35,25,3],virusBattle:actualBattle};
  }else if(action==='attack'){
   mergeFirstDefeats();
   const z=status(districtId);
   const heart=targetId===d.heartId,firstClear=heart&&!z.cleared&&(!cycleEnabled||cycle===0);
   const base=economyEnabled?Econ.economyDefeat(d,heart,state.hq,state.firstDefeats[targetId]?{'recovery-ledger':r.repeatLootPct}:{}) :defeatSupplies(d,heart,firstClear),supplies=cycleEnabled?cycleLoot(base,cycle):base;
   if(actualBattle){const tech=V.rewardTechFactor(garrison(districtId));if(tech>1)for(const k of Econ.KEYS)supplies[k]=Math.round((supplies[k]??0)*tech);}
   if(economyEnabled&&heart&&firstClear){const boost=Math.max(0,Math.min(100,r.bonusSnapshot?.totals?.['first-capture-loot']??0));if(boost)for(const k of Econ.KEYS)supplies[k]=Math.round((supplies[k]??0)*(100+boost)/100);}
   // This is after all success/access/partial checks and in the same saved update
   // as deleting the consumed mission and taking its target offline.
   if(!mailEnabled)for(const [kind,amount] of Object.entries(supplies))state.resources[kind]=(state.resources[kind]??0)+amount;
   if(heart){
    const kind=AI_SALVAGE,amount=supplies[kind];
    if(firstClear)finishObjective(d.objectiveId??districtId);
    const t=now(),down=d.rebootMs??90000,canBoost=t>=z.nextBoostAt;
    const window=Math.min(down,d.boostWindowMs??down),cooldown=Math.max(window,d.boostCooldownMs??down);
    const bonusSites=canBoost?(config.gatherBoosts??[]).filter(b=>b.heartDistrict===districtId&&b.bonusChance&&random()<b.bonusChance).map(b=>b.targetId):[];
    state.sites[districtId]={offlineUntil:t+down,disabled:z.disabled,cleared:true,bonusSites,
      boostUntil:canBoost?t+window:0,nextBoostAt:canBoost?t+cooldown:z.nextBoostAt};
    const saved=state.sites[districtId];
    if(cycleEnabled)state.citadelClears[districtId]=cycle+1;
    if(virusEnabled&&actualBattle){
     const cls=citadelClass(districtId),wave=createHQWave({sourceId:districtId,classNumber:cls,cycle:Math.min(60,cycle+1),aiTech:V.techIndex(actualBattle.garrison.tech),shutdownAt:t,impactAt:t+down+150000+(config.waveFlightMs?.(d)??22000),triggerId:receiptId(districtId,targetId,cycle)});
     if(wave){const q=queueHQWave({retaliation:state.virusCombat.retaliation},wave);if(q.queued)state.virusCombat.retaliation=q.state.retaliation;}
    }
    outcome={type:'heart-offline',firstClear,kind,amount,supplies,offlineUntil:saved.offlineUntil,boostUntil:saved.boostUntil,nextBoostAt:saved.nextBoostAt};
   }else{
    const disabled=[...z.disabled,targetId];
    state.sites[districtId]={offlineUntil:0,disabled,cleared:z.cleared,boostUntil:0,nextBoostAt:z.nextBoostAt};
    outcome={type:'support-offline',supplies,supportsRemaining:d.supportIds.filter(v=>!disabled.includes(v)).length};
   }
  }
  if(outcome.type==='heart-offline'||outcome.type==='support-offline'){
   const bonus=economyEnabled?Econ.economyFirstDefeat(d,targetId,state.hq):firstDefeatSupplies(d,targetId);
   if(bonus&&!state.firstDefeats[targetId]){
    if(!mailEnabled)for(const [kind,amount] of Object.entries(bonus))state.resources[kind]=(state.resources[kind]??0)+amount;
    state.firstDefeats[targetId]=mailEnabled?'pending':'paid';outcome.firstDefeatBonus=bonus;
   }
  }
  if(cycleEnabled&&['heart-offline','support-offline'].includes(outcome.type)){
   const claim=receiptId(districtId,targetId,cycle);
   const m=outcome.type==='heart-offline'?moduleForClear(districtId,cycle+1,mailEnabled?{...state.shipModules,...Object.fromEntries(Object.values(state.citadelReceipts).filter(r=>r.item).map(r=>[r.item,true]))}:state.shipModules):null;
   if(m){if(!mailEnabled)state.shipModules[m.id]={earnedAt:now(),clear:cycle+1,receipt:claim};outcome.shipModule=m;}
   state.citadelReceipts[claim]={id:claim,source:districtId,target:targetId,tier:cycle+1,at:now(),materials:{...outcome.supplies},firstBonus:outcome.firstDefeatBonus??null,item:m?.id??null};
   outcome.citadelTier=cycle+1;
  }
  if(actualBattle)outcome.virusBattle=actualBattle;
  discover([districtId],false);
  const persisted=save();
  if(!persisted&&before&&['heart-offline','support-offline'].includes(outcome.type)){state=before;delete state.runs[id];return deny('reward-save-unavailable');}
  if(!persisted&&outcome.firstDefeatBonus){
   for(const [kind,amount] of Object.entries(outcome.firstDefeatBonus))state.resources[kind]-=amount;
   delete outcome.firstDefeatBonus;
   // Do not report a payout that failed to persist.
   state.firstDefeats[targetId]='history';
  }
  return ok(outcome);
 }
 function mergeMissionMail(){
  if(!mailEnabled||resetting)return;
  const p=persistedCampaign();if(!p?.mail)return;
  let claimed=false;
  for(const [id,incoming] of Object.entries(p.mail)){
   if(!id.startsWith('report-')||incoming?.id!==id)continue;
   const local=state.mail[id],remoteClaim=incoming.claimStatus==='claimed',localClaim=local?.claimStatus==='claimed';
   if(remoteClaim&&!localClaim)claimed=true;
   if(!local||(remoteClaim&&!localClaim)||(remoteClaim===localClaim&&(incoming.rev??0)>(local.rev??0)))state.mail[id]=copy(incoming);
  }
  if(claimed){
   for(const k of frontierSupplies){const n=p.resources?.[k];if(Number.isSafeInteger(n)&&n>=0){state.resources[k]=Math.max(0,n+(state.resources[k]??0)-baseFrontier[k]);baseFrontier[k]=n;}}
   baseSignal=baseFrontier[REPAIR_RESOURCE];
   for(const [k,v] of Object.entries(p.shipModules??{}))if(!Object.hasOwn(state.shipModules,k))state.shipModules[k]=copy(v);
  }
 }
 function finish(id){
  if(staleCampaign())return deny('campaign-changed');
  const r=state.runs[id];
  if(!mailEnabled||!r||!['attack','gather','scout','recover'].includes(r.action))return settleMission(id);
  if(now()<r.readyAt)return deny('mission-not-ready',{remainingMs:r.readyAt-now()});
  mergeMissionMail();if(Object.hasOwn(state.mail,mailId(r,id)))return deny('mission-already-reported');
  if(!storage?.setItem)return deny('reward-save-unavailable');
  const before=copy(state),priorFrontier={...baseFrontier},priorSignal=baseSignal;
  const cycle=r.citadelCycle??cycleFor(r.districtId),d=districts.get(r.districtId);let outcome;
  stagingMail=true;
  try{outcome=settleMission(id);}catch{state=before;baseFrontier=priorFrontier;baseSignal=priorSignal;return deny('reward-save-unavailable');}finally{stagingMail=false;}
  if(outcome.ok){
   const destroyed=['heart-offline','support-offline'].includes(outcome.type);
   const endDamage=destroyed?r.strike?.profile.total:state.shipCombat?.damage?.[r.targetId]??0;
   const report=makeMissionMail({r,id,d,outcome,at:now(),cycle,endDamage,shipAfter:combatEnabled?mailVitals(shipState(r.combatId)):null,scoutTotal:r.action==='scout'&&d?.heartId?siegeProfile(profileDistrict(d,d.heartId),d.heartId,cycle).total:null,scoutDamage:state.shipCombat?.damage?.[d?.heartId]??0,scoutRelay:r.action==='scout'&&d?.recovery?relayGuardPreview(d.id,r.shipId,r.bonusSnapshot):null});
   state.mail[report.id]=report;
   if(r.action==='attack'&&['combat-partial','combat-defeat','heart-offline','support-offline','research-facility-captured'].includes(outcome.type))dailyRecord('attack',1);
   if(r.action==='scout'&&outcome.type==='scout'){dailyRecord('scout',1);state.discoveryTimes??={};state.discoveryTimes[r.districtId]??=now();}
   if(r.action==='gather'&&outcome.type==='gather'){state.discoveryTimes??={};state.discoveryTimes[r.districtId]??=now();}
   outcome={...outcome,mailId:report.id,pendingClaim:report.claimStatus==='pending'};
  }
  if(!save()){state=before;baseFrontier=priorFrontier;baseSignal=priorSignal;return deny(saveError());}
  return outcome;
 }
 function mailView(){
  if(!mailEnabled)return [];
  if(virusEnabled)waveImpact();
  mergeMissionMail();return Object.values(state.mail).filter(r=>!r.deleted).sort((a,b)=>b.at-a.at||a.id.localeCompare(b.id)).map(copy);
 }
 function mutateMail(update){
  if(!mailEnabled||!storage?.setItem)return deny('mail-unavailable');
  const apply=()=>{
   if(staleCampaign())return deny('campaign-changed');
   if(!persistedCampaign())return deny('reward-save-unavailable');
   mergeMissionMail();const before=copy(state),oldBase={...baseFrontier},oldSignal=baseSignal;
   let result;try{result=update();}catch{state=before;baseFrontier=oldBase;baseSignal=oldSignal;return deny('campaign-transaction-unavailable');}
   if(!result?.ok||!save()){state=before;baseFrontier=oldBase;baseSignal=oldSignal;return result?.ok?deny(saveError()):result??deny('campaign-transaction-unavailable');}
   return result;
  };
  return globalThis.navigator?.locks?.request?globalThis.navigator.locks.request('foundation-mail:'+key,apply):apply();
 }
 function lookupMail(id){return typeof id==='string'&&Object.hasOwn(state.mail,id)&&!state.mail[id].deleted?state.mail[id]:null;}
 function touchReport(r){r.rev=(r.rev??0)+1;}
 function grantReport(r){
  const reward={};
  for(const part of [r.rewards?.base,r.rewards?.bonus])for(const [k,n] of Object.entries(part??{})){
   if(!frontierSupplies.has(k)||!Number.isSafeInteger(n)||n<0)return false;
   reward[k]=(reward[k]??0)+n;if(!Number.isSafeInteger((state.resources[k]??0)+reward[k]))return false;
  }
  const module=r.rewards?.module,expected=STARTER_SHIP_MODULES[r.districtId],receipt=module?Object.values(state.citadelReceipts).find(v=>v.source===r.districtId&&v.target===r.targetId&&v.item===module.id):null;
  if(module&&(!receipt||expected?.id!==module.id))return false;
  if(!Econ.credit(state.resources,reward))return false;
  if(dailyEnabled&&r.type==='gather'&&r.outcome==='gather'){recordDailyGather(state,reward,now());recordSector3(state,'gather',1,now());const part=recordWorkshopGather(state,r,now());if(part)r.workshopPart=part;}
  if(r.type==='battle'&&r.rewards?.bonus&&Object.keys(r.rewards.bonus).length&&state.firstDefeats[r.targetId]==='pending'){if(dailyEnabled&&r.outcome==='heart-offline')earnSector3Vip(state,'heart:'+r.targetId,25,now());state.firstDefeats[r.targetId]='paid';}
  if(module&&!Object.hasOwn(state.shipModules,module.id))state.shipModules[module.id]={earnedAt:now(),clear:receipt.tier,receipt:receipt.id};
  r.claimStatus='claimed';r.claimedAt=now();r.read=true;touchReport(r);return true;
 }
 function recordResearchMail(id,rank,name,family,collectedAt=now()){
  const ranks=actionBonuses().sources[0]?.ranks??{},n=dailyResearchNodes.get(id);
  if(!mailEnabled||typeof id!=='string'||!Number.isSafeInteger(rank)||rank<1||ranks[id]<rank||!Object.hasOwn(ranks,id))return deny('invalid-research');
  const key='report-research-'+id+'-'+rank;
  return mutateMail(()=>{if(!Object.hasOwn(state.mail,key)){
   state.mail[key]={id:key,type:'system',title:'Research complete',at:now(),read:false,starred:false,rev:0,claimStatus:'none',system:{kind:'research',researchFamily:family,body:String(name)+' · rank '+rank+' collected.'},rewards:{base:{},bonus:{},module:null}};
   if(dailyEnabled&&n&&rank<=n.maxRank&&rank>(state.dailyResearchSeen[id]??0)){
    state.dailyResearchSeen[id]=rank;
    // Persist an outbox's old report if it was retried after midnight, but
    // do not add yesterday's research to today's independent tally.
    if(Number.isSafeInteger(collectedAt)&&collectedAt<=now()&&Math.floor(collectedAt/DAY_MS)===Math.floor(now()/DAY_MS))dailyRecord('research',1);
   }
  }return ok({id:key});});
 }

 const claimMail=id=>mutateMail(()=>{const r=lookupMail(id);if(!r)return deny('unknown-mail');if(r.claimStatus!=='pending')return deny(r.claimStatus==='claimed'?'already-claimed':'no-rewards');return grantReport(r)?ok({id}):deny('reward-unavailable');});
 const claimAllMail=()=>mutateMail(()=>{
  const ids=[];for(const r of Object.values(state.mail).filter(r=>!r.deleted)){
   if(r.claimStatus==='pending'){if(!grantReport(r))return deny('reward-unavailable');ids.push(r.id);}
   else if(!r.read){r.read=true;touchReport(r);}
  }return ok({ids});
 });
 const markMailRead=id=>mutateMail(()=>{const r=lookupMail(id);if(!r)return deny('unknown-mail');if(!r.read){r.read=true;touchReport(r);}return ok({id});});
 const toggleMailStar=id=>mutateMail(()=>{const r=lookupMail(id);if(!r)return deny('unknown-mail');r.starred=!r.starred;touchReport(r);return ok({id,starred:r.starred});});
 const deleteReadMail=()=>mutateMail(()=>{const ids=[];for(const r of Object.values(state.mail))if(!r.deleted&&r.read&&!r.starred&&r.claimStatus!=='pending'){r.deleted=true;touchReport(r);ids.push(r.id);}return ok({ids});});
 function blockedFields(shipId){
  // A cleared corridor stays open. Re-entering the protected fight still needs its module.
  return [...districts.values()].filter(d=>d.field&&!starter.has(d.id)&&!status(d.id).cleared&&!gate(d.id,shipId).ok).map(d=>({...d.field,id:d.id}));
 }
 function canPromoteHQ(){
  if(economyEnabled)return buildView().options.hq.enabled;
  return state.hq<(config.maxHQ??30)&&!!config.canAdvanceHQ?.(state);
 }
 function promoteHQ(){
  if(economyEnabled)return beginBuild('hq');
  if(Object.keys(state.runs).length)return deny('ship-on-mission');
  if(!canPromoteHQ())return deny('hq-objective-required');
  ++state.hq;save();return ok({hq:state.hq});
 }
 function settleBuild(){if(staleCampaign()||!economyEnabled)return null;if(!state.economy.job||state.economy.job.end>now())return null;const before=dailyEnabled?copy(state):null;if(dailyEnabled)ensureDaily(state,now());const r=Econ.settleBuild(state,now());if(r){if(virusEnabled&&r.kind==='hq')r.adaptation=adaptViruses();dailyRecord('build',1);if(!save()&&before){state=before;return null;}}return r;}
 function buildView(){if(!economyEnabled)return null;settleBuild();return Econ.buildView(state,config,now(),research());}
 function beginBuild(kind){if(staleCampaign())return deny('campaign-changed');if(!economyEnabled)return deny('economy-unavailable');settleBuild();const r=Econ.beginBuild(state,config,kind,now(),research());if(r.ok)save();return r;}
 function rushBuild(cores){if(staleCampaign())return deny('campaign-changed');if(!economyEnabled)return deny('economy-unavailable');settleBuild();const r=Econ.rushBuild(state,cores,now());if(r.ok)save();return r;}
 function spendResources(cost){if(staleCampaign()||!economyEnabled||!Econ.debit(state.resources,cost))return false;save();return true;}
 function creditResources(cost){if(staleCampaign()||!economyEnabled||!Econ.credit(state.resources,cost))return false;save();return true;}
 function rushRepair(id,cores){if(staleCampaign())return deny('campaign-changed');if(!economyEnabled)return deny('economy-unavailable');
   repair();const v=state.shipCombat?.ships[id];if(!v||!v.repairAt||Object.values(state.runs).some(r=>r.combatId===id))return deny('No active repair');
   const q=Econ.repairEconomyQuote(v,state.resources,v.repairResearch);if(q.paused||!Econ.canAfford(state.resources,q.costs))return deny('Repair supplies insufficient');
   const before=dailyEnabled?copy(state):null,vitals=v.shield+v.hull;const rush=Econ.rushQuote(now()+q.seconds*1000,now(),cores);if(!rush||!Econ.debit(state.resources,{[Econ.PRISM]:rush.cores}))return deny('Not enough Prism Cores');
   Econ.repairEconomyTicks(v,now(),state.resources,{rushMs:rush.ms,bonuses:v.repairResearch});dailyRecord('repair',Math.max(0,v.shield+v.hull-vitals));if(shipReady(v))delete v.repairResearch;if(!save()&&before){state=before;return deny(saveError());}return ok(rush);
 }
 function rushMission(id,requestedMs){if(staleCampaign())return deny('campaign-changed');if(!economyEnabled)return deny('economy-unavailable');
   const r=state.runs[id];if(!r||r.strike||!['gather','recover','scout'].includes(r.action))return deny('No eligible player mission');
   const ms=Math.floor(Math.min(Math.max(0,r.readyAt-now()),requestedMs,180000));if(!Number.isSafeInteger(ms)||ms<=0||!Econ.debit(state.resources,{[Econ.PRISM]:1}))return deny('No eligible timer or insufficient Prism Cores');
   r.readyAt-=ms;save();return ok({ms,cores:1,readyAt:r.readyAt});
 }
 function relayGuardPreview(districtId,shipId,snapshot){const d=districts.get(districtId),m=d?.recovery&&modules.get(d.recovery.id),profile=relayGuardProfile(d,m);if(!profile)return null;return {...profile,...relayGuardState(profile,{fragments:state.fragments[profile.moduleId]??0,obtained:state.owned.includes(profile.moduleId)}),readiness:relayGuardReadiness(profile,snapshot??actionBonuses(shipId))};}
 function quoteGather(d,id,bonus,shipId){const q=economyEnabled?Econ.economyGather(d,id,bonus,state.economy.stations,state.hq,actionBonuses(shipId).totals):gatherQuote(d,id,bonus);return q&&economyEnabled?{...q,siegeGatherCredit:gatherQuote(d,id,bonus).siegeGatherCredit}:q;}
 function citadelPreview(districtId,targetId,shipId){
  const d=districts.get(districtId);if(!cycleEnabled||d?.type!=='ai'||d.future||targetId!==d.heartId&&!d.supportIds?.includes(targetId))return null;
  const cycle=cycleFor(districtId),heart=targetId===d.heartId,m=heart?STARTER_SHIP_MODULES[districtId]:null,f=cycleFactors(cycle),snap=actionBonuses(shipId);
  const materials=cycleLoot(Econ.economyDefeat(d,heart,state.hq,state.firstDefeats[targetId]?snap.totals:{}),cycle);
  if(heart&&cycle===0&&!status(districtId).cleared){const boost=snap.totals['first-capture-loot']??0;if(boost)for(const k of Econ.KEYS)materials[k]=Math.round(materials[k]*(100+boost)/100);}
  const real=virusEnabled?garrisonPreview(districtId,targetId):null;
  if(real){const tech=V.rewardTechFactor(garrison(districtId));if(tech>1)for(const k of Econ.KEYS)materials[k]=Math.round((materials[k]??0)*tech);}
  return {tier:cycle+1,clears:cycle,defense:real?100:Math.round(f.defense*100),retaliation:real?100:Math.round(f.retaliation*100),garrison:real,materials,module:m?{...m,found:Object.hasOwn(state.shipModules,m.id),clears:Math.min(cycle,2),required:2}:null};
 }
 if(virusEnabled){adaptViruses();save();}
 if(dailyEnabled)save();
 return {shipEntitlement,weeklyView,weeklyClaim,sector2View:sector2ViewBridge,sector2Action:sector2ActionBridge,sector4View:sector4ViewBridge,sector4Action:sector4ActionBridge,allianceView:allianceViewBridge,allianceAction:allianceActionBridge,shipWorkshopView:shipWorkshopViewBridge,shipWorkshopAction:shipWorkshopActionBridge,virusReadyJob:()=>copy(state.virusTraining?.job??null),facilityView,dailyView,dailyClaim,offlineView,offlineActivity,offlineClaim,virusView,virusQuote,virusTrain,virusCollect,virusRush,virusCapacity,garrisonPreview,rescoutRequired,waveImpact,pendingWaves,updateReturnAt,campaignWritable:()=>!staleCampaign(),actionBonuses,relayGuardPreview,recordResearchMail,mailView,claimMail,claimAllMail,markMailRead,toggleMailStar,deleteReadMail,citadelPreview,shipInventory:()=>moduleCatalogue(state.shipModules),rushMission,buildView,beginBuild,settleBuild,rushBuild,wallet:()=>copy(state.resources),spendResources,creditResources,rushRepair,quoteGather,rankGate:()=>economyEnabled?Econ.rankGate(state,config):canPromoteHQ(),rank:()=>state.hq,canPromoteHQ,promoteHQ,snapshot:()=>copy(state),owns:id=>state.owned.includes(id),siteStatus:status,gatherBonus,firstDefeat,gate,access,targetAssigned,dispatch,finish,discover,blockedFields,
   setHQ:n=>{if(economyEnabled)return state.hq;state.hq=Math.min(config.maxHQ??30,Math.max(1,Math.floor(n)||1));save();return state.hq;},
   cancel:id=>{if(staleCampaign())return;const r=state.runs[id];if(virusEnabled&&r){if(r.virus)V.returnVirus(state.virusTraining,r.virus.player);delete state.virusCombat.flights[r.combatId];}delete state.runs[id];save();},shipState,attackPlan,heartIntegrity,heartReboot,exchange,repair,repairRows,dock,shipReady:shipReadyFor,skinLocked:id=>!shipReady(shipState(id)),reset:()=>{if(staleCampaign())return;mergeRepairReceipt();const receipts=[REPAIR_SUPPLY_RECEIPT,FIELD_REPAIR_RECEIPT].filter(k=>state[k]);const daily=dailyEnabled?state.dailyMissions:null,seen=dailyEnabled?state.dailyResearchSeen:null,weekly=dailyEnabled?state.sector3:null,finds=state.shipWorkshop?.cauterReceipts,entitlements=state.fleetEntitlements;state=fresh();if(entitlements)state.fleetEntitlements=entitlements;if(weekly)state.sector3=weekly;if(finds)state.shipWorkshop={cauterReceipts:finds};if(facilityId)state.researchFacility={scouted:false,captured:false,legacy:false};if(dailyEnabled){state.dailyMissions=daily;state.dailyResearchSeen=seen;ensureDaily(state,now());}for(const k of receipts)state[k]=true;resetting=true;try{initCombat();save();}finally{resetting=false;}}};
}
