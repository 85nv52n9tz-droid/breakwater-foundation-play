/* Self-contained Foundation rules. Names, tiers, costs and base timing are sourced
   from VICE, but no legacy save, dispatch, resource key, or economy is read. */
export const labs = [
  { name:'Glass Worm', bay:'Glass Nursery', part:'nano-cartridge', role:'Assault', stats:[15,9,44], cost:[12,8,0],
    perk:'Swarm Bloom · +15% attack when Glass Worms make up at least half a squad.',
    tiers:[['Glass Worm',1],['Jade Spine',3],['Verdant Cascade',5]] },
  { name:'Bastion Trojan', bay:'Bastion Foundry', part:'hull-module', role:'Garrison', stats:[19,30,73], cost:[16,8,1],
    perk:'Emergency Shell · Absorbs one squad loss for every four Bastion Trojans deployed.',
    tiers:[['Bastion Trojan',5],['Amber Carapace',7],['Obsidian Bastion',9]] },
  { name:'Relay Rootkit', bay:'Relay Spire', part:'relay-module', role:'Infiltration', stats:[27,15,116], cost:[25,18,2],
    perk:'Phase Pierce · +18% attack for Relay Rootkits against network firewalls.',
    tiers:[['Relay Rootkit',10],['Violet Phase',10],['Crown of Null',10]] }
];
export const supplies = ['Parts','Data','Cells'];
export const marks = ['I','II','III'];
export const key = 'breakwater-foundation:virus-labs-v1';
const int=(n,max)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
export const initial=()=>({balance:[75,20,4],stock:[[4,0,0],[0,0,0],[0,0,0]],job:null});
export function restore(value){
  try {
    const s=JSON.parse(value);
    if(s?.balance?.length!==3||!s.balance.every(n=>int(n,1000000))||s?.stock?.length!==3||
      !s.stock.every(a=>a?.length===3&&a.every(n=>int(n,100000))))return initial();
    const j=s.job;
    if(j!==null&&(!j||j.lab!==0||j.tier!==0||!int(j.qty,5)||j.qty===0||!int(j.start,8e15)||
       !int(j.end,8e15)||j.end-j.start!==duration(0,j.qty,0)))return initial();
    return s;
  }catch{return initial()}
}
export const duration=(i,q,t)=>Math.round((42+q*(23+labs[i].tiers[0][1]*2))*[1,1.31,1.68][t]*1000*(1+.57*.22));
export function quote(state,i,t,q){
  const lab=labs[i],tier=lab?.tiers[t];
  if(!tier||!Number.isInteger(q)||q<1||q>5)return null;
  const cost=lab.cost.map(n=>Math.ceil(n*q*[1,1.38,1.85][t]));
  const locked=tier[1]>1;
  return {cost,time:duration(i,q,t),locked,affordable:cost.every((n,k)=>state.balance[k]>=n),
   enabled:!locked&&!state.job&&cost.every((n,k)=>state.balance[k]>=n)};
}
export function start(state,lab,tier,qty,now){
  const q=quote(state,lab,tier,qty);
  if(!q?.enabled)return false;
  state.balance=state.balance.map((x,i)=>x-q.cost[i]);
  state.job={lab,tier,qty,start:now,end:now+q.time};
  return true;
}
export function collect(state,now){
  if(!state.job||now<state.job.end)return 0;
  const {lab,tier,qty}=state.job;
  state.stock[lab][tier]+=qty;
  if(state.job.kind==='promotion'&&state.wounds)state.wounds[lab][tier]+=state.job.promotionWound;
  state.job=null; return qty;
}

// Economy test adapter; the existing training definitions, quantities, stats and
// duration are reused, but the new player wallet pays all four materials.
export const economyKey='breakwater-economy-v2:virus-training';
export const economySupplies=['Signal Data','AI Salvage','Energy Cells','Titanium Alloy'];
export const economyResourceKeys=['Signal data','AI salvage','Cells','Titanium Alloy'];
// Completed research is read by the caller. The current job keeps its start
// bonus so completing research, opening another tab or reloading cannot retime it.
const researchPct=(n,max=90)=>Number.isFinite(n)?Math.max(0,Math.min(max,Math.floor(n))):0;
// Virus Payload progression: preserve capacity; unlock time and then cost perks.
export function payloadStationBenefits(level){
 const n=Number.isSafeInteger(level)?Math.max(0,Math.min(10,level)):0;
 return {trainingTimePct:n>=5?5+2*(n-5):0,trainingCostPct:n>=10?5:0};
}
export function economyDuration(lab,qty,tier,timeReduction=0){
 return Math.max(1000,Math.round(duration(lab,qty,tier)*(100-researchPct(timeReduction))/100));
}
export function economyTrainingCapacity(state,stationCapacity=100,payloadExpansion=0){
 const base=Number.isSafeInteger(stationCapacity)&&stationCapacity>=100&&stationCapacity<=1000?stationCapacity:100;
 const capacity=Math.floor(base*(100+researchPct(payloadExpansion))/100);
 const used=state.stock.reduce((total,row)=>total+row.reduce((sum,n)=>sum+n,0),0);
 const queued=state.job?.qty??0;
 return {base,capacity,used,queued,free:Math.max(0,capacity-used-queued)};
}
export const economyBatchLimit=hq=>hq>=5?10:5;
export function economyRestore(value){
 try{
  const s=JSON.parse(value);
  if(s?.balance?.length!==3||!s.balance.every(n=>int(n,1e6))||s?.stock?.length!==3||!s.stock.every(a=>a?.length===3&&a.every(n=>int(n,1e6))))return initial();
  const j=s.job;
  if(j===null)return s;
  // Do not reset an otherwise valid inventory/wallet if only a timer is invalid.
  if(!j||!Number.isSafeInteger(j.lab)||!Number.isSafeInteger(j.tier)||!labs[j.lab]?.tiers?.[j.tier]||!int(j.qty,j.batchLimit===10?10:5)||j.qty<1||!int(j.start,8e15)||!int(j.end,8e15)||!int(j.trainingReduction??0,90))return {...s,job:null};
  if(j.kind==='promotion'&&(![1,2].includes(j.tier)||!Number.isFinite(j.promotionWound)||j.promotionWound<0))return {...s,job:null};
  const base=economyDuration(j.lab,j.qty,j.tier,j.trainingReduction??0),rushed=j.rushedMs??0;
  if(!int(rushed,base)||j.end-j.start!==base-rushed)return {...s,job:null};
  return s;
 }catch{return initial();}
}
export function economyQuote(s,i,t,q,wallet,hq=1,{stationCapacity=100,bonuses={},payloadStationLevel=0}={}){
 const lab=labs[i],tier=lab?.tiers[t];if(!tier||!Number.isInteger(q)||q<1||q>economyBatchLimit(hq))return null;
 const [parts,data,cells]=lab.cost;const base=[data+4,parts,Math.max(2,cells+2),Math.max(1,Math.ceil(parts/12))];
 const station=payloadStationBenefits(payloadStationLevel);
 const cost=base.map(n=>Math.ceil(n*q*[1,1.38,1.85][t])).map(n=>Math.max(1,Math.ceil(n*(100-station.trainingCostPct)/100))),locked=tier[1]>hq;
 const affordable=cost.every((n,k)=>(wallet?.[economyResourceKeys[k]]??0)>=n);
 const reserve=economyTrainingCapacity(s,stationCapacity,bonuses?.['payload-expansion']),space=q<=reserve.free;
 const trainingReduction=researchPct(researchPct(bonuses?.['trainer-protocol'])+station.trainingTimePct);
 return {cost,time:economyDuration(i,q,t,trainingReduction),batchLimit:economyBatchLimit(hq),trainingReduction,stationTrainingReduction:station.trainingTimePct,stationCostReduction:station.trainingCostPct,locked,affordable,reserve,space,enabled:!locked&&!s.job&&affordable&&space};
}
export function economyStart(s,i,t,q,now,api,options){
 if(!Number.isSafeInteger(now)||now<0||now+1e7>8e15)return false;
 const quote=economyQuote(s,i,t,q,api?.wallet?.(),api?.rank?.()??1,options);
 if(!quote?.enabled||!api.spend(Object.fromEntries(economyResourceKeys.map((k,j)=>[k,quote.cost[j]]))))return false;
 s.job={lab:i,tier:t,qty:q,...(q>5?{batchLimit:10}:{}),start:now,end:now+quote.time,rushedMs:0,trainingReduction:quote.trainingReduction,...(quote.stationTrainingReduction?{stationTrainingReduction:quote.stationTrainingReduction}:{}),...(quote.stationCostReduction?{stationCostReduction:quote.stationCostReduction}:{})};return true;
}
export function economyRush(s,now,cores,spend){
 const j=s.job;if(!j||!Number.isSafeInteger(now)||now<j.start||typeof spend!=='function')return false;
 const remaining=j.end-now;if(remaining<=0)return false;
 const count=Math.min(Math.ceil(remaining/180000),cores===Infinity?Infinity:cores);
 if(!Number.isSafeInteger(count)||count<=0)return false;
 if(!spend({'Prism Cores':count}))return false;
 const ms=Math.min(remaining,count*180000);j.end-=ms;j.rushedMs=(j.rushedMs??0)+ms;
 return {ms,cores:count,end:j.end};
}

// Promotion converts home reserve only, one tier per batch, with continuity of
// reserve occupancy; half the target training materials (rounded up), same timer.
export function economyPromotionQuote(s,i,t,q,wallet,hq=1,options={}){
 if(t<1||t>2||!Number.isInteger(t))return null;
 const base=economyQuote(s,i,t,q,wallet,hq,options);if(!base)return null;
 const cost=base.cost.map(n=>Math.max(1,Math.ceil(n/2)));
 const affordable=cost.every((n,k)=>(wallet?.[economyResourceKeys[k]]??0)>=n);
 const available=options.homeStock?.[i]?.[t-1]??s.stock[i][t-1];
 return {...base,cost,affordable,space:true,available,enabled:!base.locked&&!s.job&&affordable&&available>=q};
}
