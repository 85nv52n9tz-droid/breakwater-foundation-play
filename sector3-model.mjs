// Persistent UTC weekly activity ledger; campaign owns the atomic transaction.
export const DAY=86400000,WEEK=7*DAY,EPOCH=Date.UTC(2026,11,21);
export const VIP_THRESHOLDS=[0,100,250,450,700,1000,1400,1900,2500,3200];
export const EDITIONS=['Signal Siege','Frostline Lockdown','Jade Relay Siege','Violet Blacksite'];
export const GOALS=[
 ['scout','Recon sorties',[2,5,10],[15,25,40]],['gather','Supply hauls claimed',[3,8,16],[15,30,45]],
 ['attack','Attack sorties',[2,5,12],[20,30,45]],['research','Research completions',[1,3,6],[20,30,45]],
 ['repair','Hull and shield restored (%)',[25,75,150],[15,25,35]],['train','Viruses trained',[20,60,120],[15,25,35]],
 ['build','Construction completions',[1,3,5],[20,30,40]],['repeat','Frontier operations',[8,16,32],[15,25,35]]
];
export const CACHES=[[60,'Signal data',200],[120,'AI salvage',200],[200,'Cells',100],[300,'Titanium Alloy',50],[400,'Prism Cores',2]];
const OPS=[['survey','Relay Survey','scout',4,0,2,'Signal data',180],['research','Research Drive','research',2,2,4,'AI salvage',180],['recovery','Recovery Convoy','gather',6,4,7,'Cells',120]];
const weekAt=now=>Math.floor((now-EPOCH)/WEEK),startAt=week=>EPOCH+week*WEEK;
const finiteInt=(n,a=0,b=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(n)&&n>=a&&n<=b;
const band=hq=>hq>=10?10:hq>=5?5:1,scale=b=>b===10?20:b===5?5:1;
const blank=(week,hq)=>({week,band:band(hq),counts:Object.fromEntries(GOALS.map(([id])=>[id,0])),caches:{},side:Object.fromEntries(OPS.map(([id])=>[id,0])),sideClaims:{}});
const seed=(week,hq,now)=>({version:1,clock:now,current:blank(week,hq),prior:null,vip:0,vipReceipts:{},career:Object.fromEntries(GOALS.map(([id])=>[id,0])),weeks:0,best:0});
const tick=(id,n)=>id==='repair'?n*100:n;
const validOperationReceipts=r=>r===undefined||(!!r&&!Array.isArray(r)&&typeof r==='object'&&Object.keys(r).length<=512&&Object.entries(r).every(([k,v])=>k.startsWith('sector2:')&&k.length<=180&&v===true));
function validWeek(w){return !!w&&finiteInt(w.week,-10000)&&[1,5,10].includes(w.band)&&!!w.caches&&!!w.sideClaims&&validOperationReceipts(w.operationReceipts)&&GOALS.every(([id,,targets])=>finiteInt(w.counts?.[id],0,tick(id,targets.at(-1))))&&OPS.every(([id,,,goal])=>finiteInt(w.side?.[id],0,goal))&&Object.keys(w.caches).every(k=>CACHES.some(([p])=>String(p)===k)&&w.caches[k]===true&&points(w)>=Number(k))&&Object.keys(w.sideClaims).every(k=>OPS.some(([id,,,goal])=>id===k&&w.side[id]>=goal)&&w.sideClaims[k]===true);}
function valid(s){return !!s&&s.version===1&&finiteInt(s.clock)&&validWeek(s.current)&&(s.prior===null||validWeek(s.prior)&&s.prior.week===s.current.week-1)&&finiteInt(s.vip)&&s.vipReceipts&&!Array.isArray(s.vipReceipts)&&Object.values(s.vipReceipts).every(n=>finiteInt(n,1,40))&&Object.values(s.vipReceipts).reduce((a,n)=>a+n,0)===s.vip&&GOALS.every(([id])=>finiteInt(s.career?.[id]))&&finiteInt(s.best)&&finiteInt(s.weeks);}
export function ensureSector3(state,now){
 if(!finiteInt(now))return null;let s=state.sector3;
 if(!s){s=state.sector3=seed(weekAt(now),state.hq,now);}else if(!valid(s))return null;
 const effective=Math.max(now,s.clock);s.clock=effective;const w=weekAt(effective);
 if(w>s.current.week){s.best=Math.max(s.best,points(s.current));if(points(s.current)>=400)s.weeks++;s.prior=w===s.current.week+1?s.current:null;s.current=blank(w,state.hq);}
 if(effective>=startAt(w)+DAY)s.prior=null;return s;
}
const goals=w=>GOALS.map(([id,title,targets,tiers])=>{const n=id==='repair'?w.counts[id]/100:w.counts[id];return {id,title,progress:n,targets,points:targets.reduce((a,t,i)=>a+(n>=t?tiers[i]:0),0),max:tiers.reduce((a,b)=>a+b,0)}});
const points=w=>goals(w).reduce((a,g)=>a+g.points,0);
export function recordSector3(state,id,n,now){
 if(!GOALS.some(row=>row[0]===id)||!finiteInt(n,1))return false;
 const s=ensureSector3(state,now);if(!s)return false;const w=s.current;
 const add=(key,delta)=>{const max=tick(key,GOALS.find(x=>x[0]===key)[2].at(-1));w.counts[key]=Math.min(max,w.counts[key]+delta);s.career[key]=Math.min(Number.MAX_SAFE_INTEGER,s.career[key]+delta);};
 add(id,n);if(['scout','gather','attack'].includes(id))add('repeat',n);
 const day=Math.floor((s.clock-startAt(w.week))/DAY);
 for(const [key,,kind,goal,from,to] of OPS)if(day>=from&&day<to&&(id===kind||key==='research'&&state.hq>=10&&id==='scout'))w.side[key]=Math.min(goal,w.side[key]+n);
 s.best=Math.max(s.best,points(w));return true;
}
// A scored Sector 2 completion counts only in the canonical weekly Frontier
// operations goal. The receipt lives in the same campaign transaction as the
// originating reward, including across intentional campaign reset or reload.
// No historical backfill: older claims predate explicit completion receipts.
export function recordSector3Operation(state,key,now){
 if(typeof key!=='string'||!key.startsWith('sector2:')||key.length>180)return false;
 const s=ensureSector3(state,now);if(!s)return false;const w=s.current;
 if(Object.hasOwn(w.operationReceipts??{},key))return false;
 if(Object.keys(w.operationReceipts??{}).length>=512)return false;
 if(!recordSector3(state,'repeat',1,now))return false;
 w.operationReceipts??={};w.operationReceipts[key]=true;return true;
}
export function earnSector3Vip(state,key,n,now){
 const s=ensureSector3(state,now);if(!s||typeof key!=='string'||!finiteInt(n,1,40)||Object.hasOwn(s.vipReceipts,key))return false;
 s.vipReceipts[key]=n;s.vip=Math.min(Number.MAX_SAFE_INTEGER,s.vip+n);return true;
}
export function sector3VipRank(state){const p=valid(state.sector3)?state.sector3.vip:0;return VIP_THRESHOLDS.reduce((rank,t,i)=>p>=t?i+1:rank,1);}
function weekView(w,now){
 const p=points(w),day=Math.floor((now-startAt(w.week))/DAY);return {week:w.week,start:startAt(w.week),ends:startAt(w.week)+WEEK,points:p,goals:goals(w),
 caches:CACHES.map(([threshold,resource,base])=>({threshold,resource,amount:resource==='Prism Cores'?base:base*scale(w.band),claimed:!!w.caches[threshold],ready:p>=threshold&&!w.caches[threshold]})),
 ops:OPS.map(([id,title,kind,goal,from,to,resource,base])=>({id,title,kind,goal,progress:w.side[id],start:startAt(w.week)+from*DAY,end:startAt(w.week)+to*DAY,phase:day<from?'upcoming':day>=to?'ended':'active',claimed:!!w.sideClaims[id],ready:w.side[id]>=goal&&!w.sideClaims[id],reward:{[resource]:base*scale(w.band)}}))};
}
export function sector3View(state,now){
 const s=ensureSector3(state,now);if(!s)return null;return {...weekView(s.current,s.clock),prior:s.prior?weekView(s.prior,s.clock):null,edition:EDITIONS[((s.current.week%4)+4)%4],vip:{points:s.vip,rank:sector3VipRank(state),next:VIP_THRESHOLDS[sector3VipRank(state)]??null},career:{...s.career,weeks:s.weeks,best:s.best},clock:s.clock};
}
export function claimSector3(state,request,now){
 const s=ensureSector3(state,now),deny=reason=>({ok:false,reason});if(!s)return deny('weekly-save-unavailable');
 const w=[s.current,s.prior].find(x=>x?.week===request?.week);if(!w)return deny('weekly-reset');
 const view=weekView(w,s.clock);
 if(request.kind==='cache'){
  const c=view.caches.find(x=>x.threshold===request.threshold);if(!c?.ready)return deny('weekly-cache-unavailable');w.caches[c.threshold]=true;
  if(c.threshold===400)earnSector3Vip(state,'weekly:'+w.week,40,s.clock);
  return {ok:true,rewards:{[c.resource]:c.amount},receipt:'weekly:'+w.week+':'+c.threshold};
 }
 if(request.kind==='side'){
  const o=view.ops.find(x=>x.id===request.id);if(!o?.ready)return deny('side-operation-unavailable');w.sideClaims[o.id]=true;
  return {ok:true,rewards:o.reward,receipt:'side:'+w.week+':'+o.id};
 }
 return deny('unknown-weekly-claim');
}
