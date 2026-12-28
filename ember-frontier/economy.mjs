// Foundation economy test V2 — all timers in epoch milliseconds.
// This module owns new economy-only rules; existing campaign and damage remain in progression.
export const KEYS=['Signal data','AI salvage','Cells','Titanium Alloy'];
export const PRISM='Prism Cores';
const pct=(bonuses,k)=>Math.max(0,Math.min(95,Math.floor(+bonuses?.[k]||0)));
const up=(b,k)=>(100+pct(b,k))/100,down=(b,k)=>(100-pct(b,k))/100;
const resourceResearch=['harvest-protocol','deep-salvage','isotope-separation','alloy-recycling'];
export const STATIONS=['signal','salvage','cells','payload'];
export const LABELS={signal:'Signal Data',salvage:'AI Salvage',cells:'Energy Cells',payload:'Virus Payload',hq:'HQ'};
export const START=[550,550,275,110];
export const STATION_MIN=[0,1,2,4,7,12,18,27,36,48];
export const HQ_MIN=[0,0,6,12,24,42,72,108,162,216,288];
export const PRISM_MS=180000;
export const entries=values=>Object.fromEntries(KEYS.map((k,i)=>[k,values[i]??0]));
export const values=record=>KEYS.map(k=>record?.[k]??0);
export const makeWallet=()=>({...entries(START),[PRISM]:0});
export const makeEconomy=()=>({version:2,stations:Object.fromEntries(STATIONS.map(k=>[k,0])),job:null});
export const priceFor=(kind,hq)=>{
 if(!Number.isInteger(hq)||hq<1||hq>10||kind==='hq'&&hq>=10)return null;
 if(hq===1)return entries(kind==='hq'?[600,600,300,120]:[100,100,50,20]);
 const multiple=kind==='hq'?10:5,base=kind==='hq'?[1000,1000,500,200]:[200,200,100,40],pow=kind==='hq'?hq-1:hq-2;
 return entries(base.map(n=>Math.round(n*1.55**pow/multiple)*multiple));
};
// Validate all affected balances before committing any wallet mutation.
const validLedger=value=>!!value&&typeof value==='object'&&!Array.isArray(value);
const safeAmount=value=>Number.isSafeInteger(value)&&value>=0;
const currentBalance=(wallet,key)=>Object.hasOwn(wallet,key)?wallet[key]:0;
const validDelta=(key,value)=>[...KEYS,PRISM].includes(key)&&safeAmount(value);
export const canAfford=(wallet,cost)=>validLedger(wallet)&&validLedger(cost)&&Object.entries(cost).every(([k,n])=>validDelta(k,n)&&safeAmount(currentBalance(wallet,k))&&currentBalance(wallet,k)>=n);
export function debit(wallet,cost){
 if(!canAfford(wallet,cost))return false;
 for(const [k,n] of Object.entries(cost))wallet[k]=currentBalance(wallet,k)-n;
 return true;
}
export function credit(wallet,cost){
 if(!validLedger(wallet)||!validLedger(cost))return false;
 const changes=[];
 for(const [k,n] of Object.entries(cost)){
  if(!validDelta(k,n))return false;
  const balance=currentBalance(wallet,k);if(!safeAmount(balance))return false;
  const next=balance+n;if(!safeAmount(next))return false;
  changes.push([k,next]);
 }
 for(const [k,next] of changes)wallet[k]=next;
 return true;
}
export const rankGate=(state,config)=>state.hq<(config.maxHQ??10)&&!!config.canAdvanceHQ?.(state);
export function buildQuote(state,config,kind,bonuses){
 const hq=state.hq,e=state.economy,target=kind==='hq'?hq+1:(e.stations[kind]??0)+1;
 if(![...STATIONS,'hq'].includes(kind))return null;
 const listed=priceFor(kind,hq),cost=listed?entries(values(listed).map(n=>Math.ceil(n*down(bonuses,'material-planning')-1e-9))):null;
 const durationMs=Math.round(60000*(kind==='hq'?HQ_MIN[target]:STATION_MIN[target]??0)*down(bonuses,'assembly-tools'));
 const why=kind==='hq'&&hq>=10?'HQ 10 maximum':
  kind!=='hq'&&target>hq?'Station is at HQ level':
  e.job?'Construction queue occupied':
  kind==='hq'&&STATIONS.some(k=>e.stations[k]<hq)?'Upgrade all four stations first':
  kind==='hq'&&!rankGate(state,config)?'Complete the campaign milestone first':
  !canAfford(state.resources,cost)?'Not enough resources':'';
 return {kind,target,cost,durationMs,why,enabled:!why};
}
export function settleBuild(state,now){
 const j=state.economy.job;if(!j||j.end>now)return null;
 if(j.kind==='hq')state.hq=j.target;
 else state.economy.stations[j.kind]=j.target;
 state.economy.job=null;return {...j,hq:state.hq};
}
export function beginBuild(state,config,kind,now,bonuses){
 const q=buildQuote(state,config,kind,bonuses);
 if(!q?.enabled)return {ok:false,reason:q?.why??'Unknown station'};
 debit(state.resources,q.cost);
 const job={kind,target:q.target,start:now,end:now+q.durationMs,cost:q.cost};
 state.economy.job=job;return {ok:true,job:{...job}};
}
export function rushQuote(end,now,requested=Infinity){
 const remaining=Math.max(0,end-now);
 if(!Number.isFinite(remaining)||remaining<=0)return null;
 const cores=Math.min(Math.ceil(remaining/PRISM_MS),requested===Infinity?Infinity:Math.floor(requested));
 return cores>0?{cores,ms:Math.min(remaining,cores*PRISM_MS),remainingMs:Math.max(0,remaining-cores*PRISM_MS)}:null;
}
export function rushBuild(state,cores,now){
 const job=state.economy.job,q=job&&rushQuote(job.end,now,cores);
 if(!q||!debit(state.resources,{[PRISM]:q.cores}))return {ok:false,reason:'Insufficient Prism Cores or no active timer'};
 job.end-=q.ms;const completed=settleBuild(state,now);
 return {ok:true,...q,completed,job:state.economy.job};
}
export function buildView(state,config,now,bonuses){
 const job=state.economy.job,stationLevels={...state.economy.stations};
 return {hq:state.hq,stations:stationLevels,job:job?{...job,remainingMs:Math.max(0,job.end-now),rush:rushQuote(job.end,now)}:null,
 rankGate:rankGate(state,config),resources:{...state.resources},options:Object.fromEntries([...STATIONS,'hq'].map(k=>[k,buildQuote(state,config,k,bonuses)])),
 payloadCapacity:100+5*stationLevels.payload};
}
// A fixed authored economic tier (not the player's own rank). Starter relay stays
// Tier 1; optional higher-tier fields are chartable, but gathering unlocks at that tier.
export const economicTier=d=>Math.min(10,Math.max(1,d?.id==='siltstep'?1:Math.max(d?.tier??1,d?.minHQ??1)));
export const gatherUnlock=d=>economicTier(d);
export function baseHaul(d,hq=10){
 const scale=1.5**(economicTier(d,hq)-1);
 return [125,125,60,25].map(n=>Math.round(n*scale));
}
export const gatherDuration=(d,hq=10)=>Math.round(1000*[0,30,38,45,52,60,75,90,100,110,120][economicTier(d,hq)]);
const roleFocus=kind=>['Signal data','Survey data'].includes(kind)?0:['Cells','Coolant'].includes(kind)?2:['Parts','Materials'].includes(kind)?3:1;
export function economyGather(d,targetId,bonus,stations={},hq=10,bonuses){
 const site=d?.gather?.[targetId];if(!site)return null;
 const idx=roleFocus(site.kind),focus=KEYS[idx],nudge=(site.yieldNudge??0)-1,variation=1+nudge*.07;
 // Focus has +30% yield, other resources -8%; every site gives each material.
 const bas=baseHaul(d,hq).map((n,i)=>Math.max(1,Math.round(n*variation*(i===idx?1.3:.92)*(1+.05*(stations[STATIONS[i===3?1:i]]??0)*(i===3?.6:1))*(1+(pct(bonuses,resourceResearch[i])+pct(bonuses,'cargo-compression'))/100))));
 const multiplier=bonus?.multiplier??1,baseSupplies=entries(bas),supplies={...baseSupplies,[focus]:bas[idx]*multiplier};
 const workMs=Math.max(1000,Math.round(gatherDuration(d,hq)*(bonus?.workFactor??1)*down(bonuses,'relay-handoff')));
 return {focus,baseSupplies,supplies,multiplier,signalGain:supplies[KEYS[0]],workMs};
}
export function economyDefeat(d,heart,hq=10,bonuses){
 const repeat=heart?.85+(economicTier(d,hq)-1)*.035:.25;
 return entries(baseHaul(d,hq).map(n=>Math.max(1,Math.round(n*repeat*up(bonuses,'recovery-ledger')))));
}
export function economyFirstDefeat(d,id,hq=10){
 if(d?.type!=='ai'||d.future||id!==d.heartId&&!d.supportIds?.includes(id))return null;
 const heart=id===d.heartId,base=baseHaul(d,hq),regular=Object.values(economyDefeat(d,heart,hq));
 const total=heart?2.5:.6;
 const result=entries(base.map((n,i)=>Math.max(0,Math.round(n*total)-regular[i])));
 if(heart)result[PRISM]=Math.min(6,2+Math.floor((economicTier(d,hq)-1)/2));
 return result;
}
export const shieldTick=entries([4,2,2,1]),hullTick=entries([3,6,2,1]);
const repairBalance=(count,n,b)=>Math.ceil(count*n*down(b,'reserve-firewall')-1e-9);
const repairTickCost=(base,count,b)=>entries(values(base).map(n=>repairBalance(count,n,b)-repairBalance(count-1,n,b)));
export function repairEconomyQuote(s,resources,bonuses){
 const shields=Math.ceil((10000-s.shield)/500),hulls=Math.ceil((10000-s.hull)/250);
 const cost=entries(KEYS.map(k=>repairBalance(shields,shieldTick[k],bonuses)+repairBalance(hulls,hullTick[k],bonuses)));
 const next=shields?repairTickCost(shieldTick,shields,bonuses):hulls?repairTickCost(hullTick,hulls,bonuses):{};
 return {cost:cost[KEYS[0]],costs:cost,seconds:Math.round((shields+2*hulls)*1000*down(bonuses,'recovery-mesh'))/1000,paused:!canAfford(resources,next)};
}
export function repairEconomyTicks(s,now,resources,{rushMs=0,bonuses}={}){
 if(!s.repairAt||(s.shield===10000&&s.hull===10000))return 0;
 let ticks=0;
 for(;;){
  const shield=s.shield<10000;if(!shield&&s.hull>=10000){s.repairAt=0;break;}
  const count=Math.ceil((10000-(shield?s.shield:s.hull))/(shield?500:250));
  const cost=repairTickCost(shield?shieldTick:hullTick,count,bonuses),delay=Math.round((shield?1000:2000)*down(bonuses,'recovery-mesh'));
  if(!canAfford(resources,cost)){s.repairAt=now;break;}
  if(now-s.repairAt+rushMs<delay)break;
  debit(resources,cost);s.repairAt+=delay;const k=shield?'shield':'hull';s[k]=Math.min(10000,s[k]+(shield?500:250));ticks++;
 }
 if(s.repairAt>now)s.repairAt=now;
 return ticks;
}
