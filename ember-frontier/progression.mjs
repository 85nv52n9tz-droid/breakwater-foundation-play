import {REPAIR_SUPPLY_RECEIPT,FIELD_REPAIR_RECEIPT} from './private-repair-supplies.mjs?v=2';
import {newShip,shipReady,canLaunch,takeFire,siegeProfile,strikePlan,repairTicks,repairQuote,REPAIR_RESOURCE,applyStrikeFire} from './ship-combat.mjs?rev=tail-chase-1-node-retaliation-1-hq10-1';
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
 const ok=(x={})=>({ok:true,...x}),deny=(reason,x={})=>({ok:false,reason,...x}),copy=x=>JSON.parse(JSON.stringify(x));
 const fresh=()=>({v:1,hq:1,owned:[],fragments:{},equipped:{},objectives:[],sites:{},resources:{},firstDefeats:{},corePaid:{},discovered:[...starter],runs:{},seq:0});
 const combatEnabled=config.shipCombat===true;
 let state=fresh();
 try{const saved=JSON.parse(storage?.getItem(key)??'null');if(saved?.v===1){
  state={...fresh(),...saved,runs:{}};
  const jobs=JSON.parse(storage?.getItem('vice-blackout-orders-v1')??'[]');
  if(Array.isArray(jobs))for(const j of jobs){
   const r=saved.runs?.[j?.missionId];
   if(r&&r.shipId===j.ship&&r.combatId==='march-'+j.slot&&!j.resolved)state.runs[j.missionId]=r;
  }
 }}catch{}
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
    if(mark==='paid'||mark==='history')known[id]=mark;
    else if(cleared||(Array.isArray(raw?.disabled)&&raw.disabled.includes(id)))known[id]='history';
   }
  }
  return known;
 }
 state.firstDefeats=recordedDefeats(state);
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
  const supplies=firstDefeatSupplies(districts.get(districtId),targetId);if(!supplies)return null;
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
 const save=()=>{try{
  mergeFirstDefeats();mergeRepairReceipt();storage?.setItem(key,JSON.stringify(state));
  baseFrontier=Object.fromEntries([...frontierSupplies].map(k=>[k,state.resources[k]??0]));baseSignal=baseFrontier[REPAIR_RESOURCE];
  return true;
 }catch{return false;}};

 function initCombat(){
  if(!combatEnabled)return;
  if(!state.shipCombat){state.shipCombat={ships:{},damage:{}};state.resources[REPAIR_RESOURCE]=(state.resources[REPAIR_RESOURCE]??0)+120;}
  for(const v of Object.values(state.shipCombat.ships))if(!shipReady(v)&&!v.repairAt)v.repairAt=now();
  save();
 }
 initCombat();
 const shipState=id=>state.shipCombat?.ships[id]??newShip();
 function dock(id,at=now()){
  const v=state.shipCombat?.ships[id];
  if(v&&!shipReady(v)&&!v.repairAt){v.repairAt=at;save();}
 }
 function repair(){
  if(!combatEnabled)return false;
  mergeRepairReceipt();
  let changed=false;
  for(const [id,v] of Object.entries(state.shipCombat.ships)){
   if(Object.values(state.runs).some(r=>r.combatId===id))continue;
   const old=v.repairAt,budget=Math.max(0,state.resources[REPAIR_RESOURCE]??0),spent=repairTicks(v,now(),budget);
   if(spent)state.resources[REPAIR_RESOURCE]-=spent;
   changed||=spent>0||v.repairAt!==old;
  }
  if(changed)save();return changed;
 }
 const repairRows=()=>Object.entries(state.shipCombat?.ships??{}).filter(([,v])=>v.repairAt&&!shipReady(v)).map(([id,v])=>({id,...v,...repairQuote(v),paused:!(state.resources[REPAIR_RESOURCE]>0)}));
 function attackPlan(districtId,id,ship){
  const d=districts.get(districtId);
  return combatEnabled&&d?.type==='ai'?strikePlan(d,id,state.shipCombat.damage[id]??0,shipState(ship)):null;
 }
 // Read-only visual hook: fractions reflect actual cumulative siege damage.
 function heartIntegrity(districtId,targetId){
  const d=districts.get(districtId);
  if(!combatEnabled||d?.type!=='ai'||d.heartId!==targetId)return null;
  if(status(districtId).offline)return 0;
  const total=siegeProfile(d,targetId).total, damage=state.shipCombat?.damage?.[targetId]??0;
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
  if(end<=r.applied)return;
  const v=state.shipCombat.ships[combatId]??newShip();
  if(applyStrikeFire(v,strike,r.applied,end)){v.nameId=shipId;state.shipCombat.ships[combatId]=v;}
  state.shipCombat.damage[targetId]=Math.min(strike.profile.total,(state.shipCombat.damage[targetId]??0)+end-r.applied);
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
  const g=gate(id,shipId);if(!g.ok)return g;const d=districts.get(id);
  if(action==='scout')return starter.has(id)||state.discovered.includes(id)?deny('already-charted'):ok();
  if(action==='gather'){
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
  if(targetId===d.heartId){
   const missing=support.filter(k=>!a.disabled.includes(k));
   return missing.length?deny('supports-online',{missing}):ok();
  }
  return support.includes(targetId)?a.disabled.includes(targetId)?deny('support-offline'):ok():deny('wrong-action');
 }
 function discover(ids,commit=true){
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
 function dispatch({districtId,shipId,combatId=shipId,action,targetId,durationMs,committedGatherBonus}){
  if(!shipId||busy(shipId))return deny('ship-on-mission');
  if(combatEnabled&&!shipReady(shipState(combatId))&&shipState(combatId).nameId&&shipState(combatId).nameId!==shipId)return deny('skin-locked');
  if(combatEnabled&&!shipReadyFor(combatId,action))return deny('ship-repairing');
  if(targetAssigned(districtId,targetId))return deny('destination-busy');
  const a=access(districtId,{shipId,action,targetId});if(!a.ok)return a;
  const t=now(),id='mission-'+(++state.seq),duration=Math.max(0,durationMs??config.durationMs[action]??0);
  const strike=action==='attack'?attackPlan(districtId,targetId,combatId):null;
  if(state.shipCombat?.ships[combatId])state.shipCombat.ships[combatId].repairAt=0;
  state.runs[id]={districtId,shipId,combatId,action,targetId,readyAt:t+duration,bonus:action==='gather'?(committedGatherBonus===undefined?gatherBonus(districtId,targetId):committedGatherBonus):null,...(strike?{strike,applied:0}:{})};save();return ok({id,run:copy(state.runs[id])});
 }
 function finish(id){
  const r=state.runs[id];if(!r)return deny('unknown-mission');
  if(now()<r.readyAt)return deny('mission-not-ready',{remainingMs:r.readyAt-now()});
  delete state.runs[id];const {districtId,shipId,action,targetId}=r,d=districts.get(districtId);
  const a=access(districtId,{shipId,action,targetId});if(!a.ok){save();return a;}
  if(r.strike){
   const remaining=r.strike.profile.total-(state.shipCombat.damage[targetId]??0);
   if(remaining>0){save();return ok({type:'combat-partial',remaining,capped:r.strike.capped});}
   delete state.shipCombat.damage[targetId];
  }
  let outcome={type:action};
  if(action==='gather'){
   const quote=gatherQuote(d,targetId,r.bonus);
   for(const [kind,amount] of Object.entries(quote.supplies))state.resources[kind]=(state.resources[kind]??0)+amount;
   let prismCores=0;
   if(r.bonus?.coreChance&&state.corePaid[r.bonus.heartDistrict]!==r.bonus.until&&random()<r.bonus.coreChance){
    state.corePaid[r.bonus.heartDistrict]=r.bonus.until;
    state.resources['Prism Cores']=(state.resources['Prism Cores']??0)+1;prismCores=1;
   }
   outcome={type:action,...quote,bonus:r.bonus,prismCores,signalTotal:state.resources[REPAIR_RESOURCE]??0};
  }else if(action==='recover'){
   const id=d.recovery.id,m=modules.get(id),natural=!m.fragmentsOnly&&(d.recovery.first===true||random()<(m.dropChance??.25)),misses=(state.fragments[id]??0)+(natural?0:1),cap=m.fragmentsRequired??4,obtained=natural||misses>=cap;
   state.fragments[id]=obtained?0:misses;
   if(obtained){state.owned.push(id);finishObjective(d.objectiveId??d.id);}
   outcome={type:'recovery',moduleId:id,first:d.recovery.first===true,obtained,crafted:obtained&&!natural,fragments:obtained?0:misses,fragmentsRequired:cap};
  }else if(action==='attack'){
   mergeFirstDefeats();
   const z=status(districtId);
   const heart=targetId===d.heartId,firstClear=heart&&!z.cleared;
   const supplies=defeatSupplies(d,heart,firstClear);
   // This is after all success/access/partial checks and in the same saved update
   // as deleting the consumed mission and taking its target offline.
   for(const [kind,amount] of Object.entries(supplies))state.resources[kind]=(state.resources[kind]??0)+amount;
   if(heart){
    const kind=AI_SALVAGE,amount=supplies[kind];
    if(firstClear)finishObjective(d.objectiveId??districtId);
    const t=now(),down=d.rebootMs??90000,canBoost=t>=z.nextBoostAt;
    const window=Math.min(down,d.boostWindowMs??down),cooldown=Math.max(window,d.boostCooldownMs??down);
    const bonusSites=canBoost?(config.gatherBoosts??[]).filter(b=>b.heartDistrict===districtId&&b.bonusChance&&random()<b.bonusChance).map(b=>b.targetId):[];
    state.sites[districtId]={offlineUntil:t+down,disabled:z.disabled,cleared:true,bonusSites,
      boostUntil:canBoost?t+window:0,nextBoostAt:canBoost?t+cooldown:z.nextBoostAt};
    const saved=state.sites[districtId];
    outcome={type:'heart-offline',firstClear,kind,amount,supplies,offlineUntil:saved.offlineUntil,boostUntil:saved.boostUntil,nextBoostAt:saved.nextBoostAt};
   }else{
    const disabled=[...z.disabled,targetId];
    state.sites[districtId]={offlineUntil:0,disabled,cleared:z.cleared,boostUntil:0,nextBoostAt:z.nextBoostAt};
    outcome={type:'support-offline',supplies,supportsRemaining:d.supportIds.filter(v=>!disabled.includes(v)).length};
   }
  }
  if(outcome.type==='heart-offline'||outcome.type==='support-offline'){
   const bonus=firstDefeatSupplies(d,targetId);
   if(bonus&&!state.firstDefeats[targetId]){
    for(const [kind,amount] of Object.entries(bonus))state.resources[kind]=(state.resources[kind]??0)+amount;
    state.firstDefeats[targetId]='paid';outcome.firstDefeatBonus=bonus;
   }
  }
  discover([districtId],false);
  if(!save()&&outcome.firstDefeatBonus){
   for(const [kind,amount] of Object.entries(outcome.firstDefeatBonus))state.resources[kind]-=amount;
   delete outcome.firstDefeatBonus;
   // Do not report a payout that failed to persist.
   state.firstDefeats[targetId]='history';
  }
  return ok(outcome);
 }
 function blockedFields(shipId){
  // A cleared corridor stays open. Re-entering the protected fight still needs its module.
  return [...districts.values()].filter(d=>d.field&&!starter.has(d.id)&&!status(d.id).cleared&&!gate(d.id,shipId).ok).map(d=>({...d.field,id:d.id}));
 }
 function canPromoteHQ(){
  return state.hq<(config.maxHQ??30)&&!!config.canAdvanceHQ?.(state);
 }
 function promoteHQ(){
  if(Object.keys(state.runs).length)return deny('ship-on-mission');
  if(!canPromoteHQ())return deny('hq-objective-required');
  ++state.hq;save();return ok({hq:state.hq});
 }
 return {rank:()=>state.hq,canPromoteHQ,promoteHQ,snapshot:()=>copy(state),owns:id=>state.owned.includes(id),siteStatus:status,gatherBonus,firstDefeat,gate,access,targetAssigned,dispatch,finish,discover,blockedFields,
   setHQ:n=>{state.hq=Math.min(config.maxHQ??30,Math.max(1,Math.floor(n)||1));save();return state.hq;},
   cancel:id=>{delete state.runs[id];save();},shipState,attackPlan,heartIntegrity,heartReboot,exchange,repair,repairRows,dock,shipReady:shipReadyFor,skinLocked:id=>!shipReady(shipState(id)),reset:()=>{mergeRepairReceipt();const receipts=[REPAIR_SUPPLY_RECEIPT,FIELD_REPAIR_RECEIPT].filter(k=>state[k]);state=fresh();for(const k of receipts)state[k]=true;resetting=true;try{initCombat();save();}finally{resetting=false;}}};
}
