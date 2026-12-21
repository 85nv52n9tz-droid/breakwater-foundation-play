import {newShip,shipReady,canLaunch,takeFire,siegeProfile,strikePlan,repairTicks,repairQuote,REPAIR_RESOURCE,applyStrikeFire} from './ship-combat.mjs?rev=tail-chase-1';
export function createProgression(config,{storage=null,now=Date.now,random=Math.random}={}){
 const key=config.storageKey??'vice-emp-preview-v1', districts=new Map(config.districts.map(d=>[d.id,d])), modules=new Map(config.modules.map(d=>[d.id,d])), starter=new Set(config.starterIds);
 const ok=(x={})=>({ok:true,...x}),deny=(reason,x={})=>({ok:false,reason,...x}),copy=x=>JSON.parse(JSON.stringify(x));
 const fresh=()=>({v:1,hq:1,owned:[],fragments:{},equipped:{},objectives:[],sites:{},resources:{},corePaid:{},discovered:[...starter],runs:{},seq:0});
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
 const save=()=>{try{storage?.setItem(key,JSON.stringify(state));}catch{}};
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
  if(d.type==='ai'&&d.moduleId&&state.equipped[shipId]!==d.moduleId)return deny('emp-protection',{moduleId:d.moduleId});
  return ok();
 }
 function access(id,{shipId,action,targetId}){
  const g=gate(id,shipId);if(!g.ok)return g;const d=districts.get(id);
  if(action==='scout')return starter.has(id)||state.discovered.includes(id)?deny('already-charted'):ok();
  if(action==='gather'){
   if(d.reusableRelay&&targetId===d.recovery?.site&&!state.owned.includes(d.recovery.id))return deny('wrong-action');
   return d.gather?.[targetId]?ok():deny('wrong-action');
  }
  if(action==='recover'){
   if(!d.recovery?.id||d.recovery.site!==targetId)return deny('wrong-action');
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
 function discover(ids){
  const seen=new Set(state.discovered);let changed=false;
  for(const id of ids)if(districts.has(id)&&!seen.has(id)){seen.add(id);changed=true;}
  if(changed){state.discovered=[...seen];save();}
 }
 const busy=id=>Object.values(state.runs).some(x=>x.shipId===id);
 function equip(shipId,moduleId=null){
  if(!shipId||busy(shipId))return deny('ship-on-mission');
  if(moduleId&&!state.owned.includes(moduleId))return deny('module-not-owned');
  if(moduleId)state.equipped[shipId]=moduleId;else delete state.equipped[shipId];
  save();return ok();
 }
 function gatherBonus(districtId,targetId){
  const d=districts.get(districtId);
  if(d?.reusableRelay&&targetId===d.recovery?.site&&!state.owned.includes(d.recovery.id))return null;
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
 function dispatch({districtId,shipId,combatId=shipId,action,targetId,durationMs}){
  if(!shipId||busy(shipId))return deny('ship-on-mission');
  if(combatEnabled&&!shipReady(shipState(combatId))&&shipState(combatId).nameId&&shipState(combatId).nameId!==shipId)return deny('skin-locked');
  if(combatEnabled&&!canLaunch(shipState(combatId)))return deny('ship-repairing');
  if(Object.values(state.runs).some(r=>r.districtId===districtId&&r.targetId===targetId))return deny('destination-busy');
  const a=access(districtId,{shipId,action,targetId});if(!a.ok)return a;
  const t=now(),id='mission-'+(++state.seq),duration=Math.max(0,durationMs??config.durationMs[action]??0);
  const strike=action==='attack'?attackPlan(districtId,targetId,combatId):null;
  if(state.shipCombat?.ships[combatId])state.shipCombat.ships[combatId].repairAt=0;
  state.runs[id]={districtId,shipId,combatId,action,targetId,readyAt:t+duration,bonus:action==='gather'?gatherBonus(districtId,targetId):null,...(strike?{strike,applied:0}:{})};save();return ok({id,run:copy(state.runs[id])});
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
   const {kind,amount:baseAmount}=d.gather[targetId],amount=baseAmount*(r.bonus?.multiplier??1);
   state.resources[kind]=(state.resources[kind]??0)+amount;
   let prismCores=0;
   if(r.bonus?.coreChance&&state.corePaid[r.bonus.heartDistrict]!==r.bonus.until&&random()<r.bonus.coreChance){
    state.corePaid[r.bonus.heartDistrict]=r.bonus.until;
    state.resources['Prism Cores']=(state.resources['Prism Cores']??0)+1;prismCores=1;
   }
   outcome={type:action,kind,amount,baseAmount,bonus:r.bonus,prismCores};
  }else if(action==='recover'){
   const id=d.recovery.id,m=modules.get(id),natural=d.recovery.first===true||random()<(m.dropChance??.25),misses=(state.fragments[id]??0)+(natural?0:1),cap=m.fragmentsRequired??4,obtained=natural||misses>=cap;
   state.fragments[id]=obtained?0:misses;
   if(obtained){state.owned.push(id);finishObjective(d.objectiveId??d.id);}
   outcome={type:'recovery',moduleId:id,first:d.recovery.first===true,obtained,crafted:obtained&&!natural,fragments:obtained?0:misses,fragmentsRequired:cap};
  }else if(action==='attack'){
   const z=status(districtId);
   if(targetId===d.heartId){
    const firstClear=!z.cleared,kind='AI salvage',amount=firstClear?32:8;
    state.resources[kind]=(state.resources[kind]??0)+amount;
    if(firstClear)finishObjective(d.objectiveId??districtId);
    const t=now(),down=d.rebootMs??90000,canBoost=t>=z.nextBoostAt;
    const window=Math.min(down,d.boostWindowMs??down),cooldown=Math.max(window,d.boostCooldownMs??down);
    const bonusSites=canBoost?(config.gatherBoosts??[]).filter(b=>b.heartDistrict===districtId&&b.bonusChance&&random()<b.bonusChance).map(b=>b.targetId):[];
    state.sites[districtId]={offlineUntil:t+down,disabled:z.disabled,cleared:true,bonusSites,
      boostUntil:canBoost?t+window:0,nextBoostAt:canBoost?t+cooldown:z.nextBoostAt};
    const saved=state.sites[districtId];
    outcome={type:'heart-offline',firstClear,kind,amount,offlineUntil:saved.offlineUntil,boostUntil:saved.boostUntil,nextBoostAt:saved.nextBoostAt};
   }else{
    const disabled=[...z.disabled,targetId];
    state.sites[districtId]={offlineUntil:0,disabled,cleared:z.cleared,boostUntil:0,nextBoostAt:z.nextBoostAt};
    outcome={type:'support-offline',supportsRemaining:d.supportIds.filter(v=>!disabled.includes(v)).length};
   }
  }
  discover([districtId]);save();return ok(outcome);
 }
 function blockedFields(shipId){
  // A cleared corridor stays open. Re-entering the protected fight still needs its module.
  return [...districts.values()].filter(d=>d.field&&!starter.has(d.id)&&!status(d.id).cleared&&!gate(d.id,shipId).ok).map(d=>({...d.field,id:d.id}));
 }
 return {snapshot:()=>copy(state),owns:id=>state.owned.includes(id),siteStatus:status,gatherBonus,gate,access,equip,dispatch,finish,discover,blockedFields,
   setHQ:n=>{state.hq=Math.min(config.maxHQ??30,Math.max(1,Math.floor(n)||1));save();return state.hq;},
   cancel:id=>{delete state.runs[id];save();},shipState,attackPlan,heartIntegrity,heartReboot,exchange,repair,repairRows,dock,shipReady:id=>canLaunch(shipState(id)),skinLocked:id=>!shipReady(shipState(id)),reset:()=>{state=fresh();initCombat();save();}};
}
