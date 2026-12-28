// Preview only. Adapter MUST execute read + reduction + atomic commit on the
// authoritative campaign record under the same origin-wide exclusive lock as
// all other wallet writes. Never run a standalone localStorage read/modify/write.
export const CAP_MS=4*60*60*1000;
export const HEARTBEAT_MS=15*1000;
export const FALLBACK_AWAY_MS=60*1000;
export const KEYS=['Signal data','AI salvage','Cells'];
const EPOCH_LIMIT=8.64e15;
const keyMap=(cb)=>Object.fromEntries(KEYS.map(k=>[k,cb(k)]));
const goodTime=n=>Number.isSafeInteger(n)&&n>=0&&n<=EPOCH_LIMIT;
const level=n=>Number.isInteger(n)&&n>=0&&n<=10?n:0;
export const snapshotStations=s=>({signal:level(s?.signal),salvage:level(s?.salvage),cells:level(s?.cells)});
const productionPct=n=>Number.isFinite(n)?Math.max(0,Math.min(90,Math.floor(n))):0;
const scaled=(base,l,pct)=>l?Math.round(base*1.5**(l-1)*(100+productionPct(pct))/100):0;
export const fullHaul=(s={},bonus=0)=>({'Signal data':scaled(125,level(s.signal),bonus),'AI salvage':scaled(125,level(s.salvage),bonus),'Cells':scaled(60,level(s.cells),bonus)});
const validNow=(n,trustedNow)=>goodTime(n)&&(trustedNow===undefined||goodTime(trustedNow)&&n<=trustedNow);
const empty=(fractions=keyMap(()=>0))=>({creditedMs:0,rawMs:0,awayMs:0,numerators:fractions,lastReturn:null});
const fraction=n=>Number.isSafeInteger(n)&&n>=0&&n<CAP_MS;
const amounts=n=>keyMap(k=>Math.floor((n?.[k]??0)/CAP_MS));
const remainders=n=>keyMap(k=>(n?.[k]??0)%CAP_MS);
export function initialRecovery(now,stations,bonus=0,mode='active'){
 if(!goodTime(now))throw new RangeError('invalid initial time');
 return {v:2,anchor:now,stationLevels:snapshotStations(stations),productionPct:productionPct(bonus),mode,pending:empty(),activeRemainder:keyMap(()=>0),serial:0};
}
const validRecovery=s=>[1,2].includes(s?.v)&&goodTime(s.anchor)&&Number.isSafeInteger(s.serial)&&s.serial>=0&&['active','away'].includes(s.mode)&&s.pending&&goodTime(s.pending.creditedMs)&&s.pending.creditedMs<=CAP_MS&&goodTime(s.pending.rawMs)&&KEYS.every(k=>Number.isSafeInteger(s.pending.numerators?.[k])&&s.pending.numerators[k]>=0&&s.pending.numerators[k]<=CAP_MS*(fullHaul({signal:10,cells:10,salvage:10},90)[k]+1)&&(s.v===1||fraction(s.activeRemainder?.[k])));
export const pendingAmounts=s=>amounts(s?.pending?.numerators);
export const report=s=>{const rewards=pendingAmounts(s),p=s?.pending??empty(),last=p.lastReturn??{},showAt=last.absenceMs>=FALLBACK_AWAY_MS?last.at:undefined;return {...last,at:showAt,creditedMs:p.creditedMs,rawMs:p.rawMs,awayMs:p.awayMs??0,rewards,capReached:p.creditedMs===CAP_MS,claimable:Object.values(rewards).some(n=>n>0)}};
const unchanged=(state,reason)=>({state,changed:false,reason,receipt:null});
function credit(wallet,rewards){
 if(KEYS.some(k=>!Number.isSafeInteger(wallet[k]??0)||(wallet[k]??0)<0||!Number.isSafeInteger((wallet[k]??0)+rewards[k])))return null;
 return {...wallet,...keyMap(k=>(wallet[k]??0)+rewards[k])};
}
/** Visible heartbeat gaps are paid directly into the wallet, with durable
 * integer fractions. Explicit away or a missing heartbeat (>=60s) goes into
 * a separate unclaimed offline bank, capped at four hours. An isolated long
 * time jump is never classified as active. Legacy v1 combined income with a
 * real return remains claimable; a never-away combined bank is active income.
 * This migration occurs in the same durable wallet transaction exactly once.
 * Server clock authority is necessary to resist deliberate clock tampering.
 */
export function reduceRecovery(record,{action,now,stations,bonus=0,trustedNow}){
 if(!['active','away','collect'].includes(action)||!validNow(now,trustedNow))return unchanged(record,'invalid-action-or-time');
 let wallet=record?.resources;
 if(!wallet||typeof wallet!=='object')return unchanged(record,'wallet-required');
 let old=record.offlineRecovery;
 if(!validRecovery(old)){
  return {state:{...record,offlineRecovery:initialRecovery(now,stations,bonus,action==='away'?'away':'active')},changed:true,reason:'initialized',receipt:null};
 }
 if(now<old.anchor)return unchanged(record,'clock-rollback');
 let migrated=false;
 if(old.v===1){
  migrated=true;
  const receivedOffline=old.pending.lastReturn||old.pending.awayMs>0||old.mode==='away';
  if(receivedOffline)old={...old,v:2,activeRemainder:keyMap(()=>0)};
  else {
   const add=amounts(old.pending.numerators),nextWallet=credit(wallet,add);
   if(!nextWallet)return unchanged(record,'invalid-wallet');
   wallet=nextWallet;old={...old,v:2,activeRemainder:remainders(old.pending.numerators),pending:empty()};
  }
 }
 if(action==='away'&&old.mode==='away'&&!migrated)return unchanged(record,'already-away');
 const elapsed=now-old.anchor;
 const offlineInterval=old.mode==='away'||elapsed>=FALLBACK_AWAY_MS;
 const isReturn=action==='active'&&offlineInterval&&elapsed>0;
 const haul=fullHaul(old.stationLevels,old.productionPct);
 const producing=Object.values(haul).some(n=>n>0);
 let pending=old.pending,activeRemainder=old.activeRemainder;
 if(elapsed>0){
  if(offlineInterval){
   const room=Math.max(0,CAP_MS-pending.creditedMs),earnedMs=producing?Math.min(room,elapsed):0;
   pending={...pending,rawMs:Math.min(EPOCH_LIMIT,pending.rawMs+(producing?elapsed:0)),awayMs:Math.min(EPOCH_LIMIT,(pending.awayMs??0)+elapsed),creditedMs:pending.creditedMs+earnedMs,numerators:keyMap(k=>pending.numerators[k]+earnedMs*haul[k])};
   // No automatic popup for sub-minute visits. Small offline fractions remain
   // claimable via the existing reminder and aggregate across real absences.
   if(isReturn)pending.lastReturn={absenceMs:elapsed,creditedThisReturnMs:earnedMs,at:now,stations:old.stationLevels,productionPct:productionPct(old.productionPct),capLimited:producing&&elapsed>earnedMs};
  }else{
   const accrued=keyMap(k=>activeRemainder[k]+elapsed*haul[k]),nextWallet=credit(wallet,amounts(accrued));
   if(!nextWallet)return unchanged(record,'invalid-wallet');
   wallet=nextWallet;activeRemainder=remainders(accrued);
  }
 }
 let next={...old,anchor:now,mode:action==='away'?'away':action==='active'?'active':old.mode,stationLevels:snapshotStations(stations),productionPct:productionPct(bonus),pending,activeRemainder};
 if(action==='collect'){
  const rewards=amounts(pending.numerators);
  if(!Object.values(rewards).some(n=>n>0))return unchanged(record,'nothing-to-collect');
  const resources=credit(wallet,rewards);if(!resources)return unchanged(record,'invalid-wallet');
  const receipt={id:'offline-production-'+(old.serial+1),at:now,rewards};
  next={...next,pending:empty(remainders(pending.numerators)),serial:old.serial+1,lastClaim:receipt};
  return {state:{...record,resources,offlineRecovery:next},changed:true,reason:'collected',receipt};
 }
 return {state:{...record,resources:wallet,offlineRecovery:next},changed:true,reason:isReturn?'returned':migrated?'migrated':action,receipt:null};
}
/**
 * Inject the actual campaign save's exclusive transaction + stale revision
 * guard (save() success required). The adapter has to read fresh state after
 * acquiring the shared lock and only publish receipts after commit success.
 * A mutex around only the offline key cannot protect a shared campaign wallet.
 */
export function createRecoveryController({exclusiveTransaction,getNow=Date.now,getStations,getBonus, trustedNow}){
 if(typeof exclusiveTransaction!=='function')throw new TypeError('authoritative atomic transaction required');
 return {
  act(action){return exclusiveTransaction(record=>reduceRecovery(record,{action,now:getNow(),stations:getStations?.(record)??record.economy?.stations,bonus:getBonus?.(record)??0,trustedNow:trustedNow?.()}))},
 };
}
