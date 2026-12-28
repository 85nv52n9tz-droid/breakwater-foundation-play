// Independent UTC activity ledger. Pure state changes; the campaign owns
// persistence, all credited action hooks and the atomic reward transaction.
export const DAY_MS=86_400_000;
export const DAILY_TARGET=325;
export const DAILY_TASKS=Object.freeze([
 {id:'login',title:'Daily login',targets:[1],points:[25],route:null,art:'daily/daily-map-emblem.webp'},
 {id:'signal',title:'Gather Signal Data',targets:[150,400,900],points:[10,15,25],scale:true,route:'map',art:'dock-supplies/v4/frontier-signal-data.webp'},
 {id:'salvage',title:'Gather AI Salvage',targets:[150,400,900],points:[10,15,25],scale:true,route:'map',art:'dock-supplies/v4/frontier-ai-salvage.webp'},
 {id:'cells',title:'Gather Energy Cells',targets:[80,200,450],points:[10,15,25],scale:true,route:'map',art:'dock-supplies/v4/frontier-cells.webp'},
 {id:'alloy',title:'Gather Titanium Alloy',targets:[30,80,180],points:[10,15,25],scale:true,route:'map',art:'research/roman-icons/alloy-recycling.webp'},
 {id:'train',title:'Train viruses',targets:[5,15,30],points:[10,15,25],route:'viruses',art:'lab/glass-worm-mechanical-v3-t1.webp'},
 {id:'attack',title:'Complete attack sorties',targets:[1,3,6],points:[15,20,25],route:'map',art:'mail/battle.webp'},
 {id:'repair',title:'Restore ship hull or shield',targets:[10,25,50],points:[10,15,20],route:'map',art:'research/roman-icons/recovery-mesh.webp',unit:'%'},
 {id:'scout',title:'Complete scouting sorties',targets:[1,3],points:[15,15],route:'map',art:'research/roman-icons/route-mapping.webp'},
 {id:'build',title:'Complete building upgrades',targets:[1,3],points:[20,25],route:'hq-hangar',art:'research/roman-icons/assembly-tools.webp'},
 {id:'research',title:'Complete research',targets:[1,3],points:[20,25],route:'research',art:'research/roman-icons/lab-calibration.webp'}
]);
export const DAILY_CHESTS=Object.freeze([
 {threshold:40,resource:'Signal data',label:'Signal Data',base:100,art:'dock-supplies/v4/frontier-signal-data.webp'},
 {threshold:80,resource:'AI salvage',label:'AI Salvage',base:100,art:'dock-supplies/v4/frontier-ai-salvage.webp'},
 {threshold:160,resource:'Cells',label:'Energy Cells',base:50,art:'dock-supplies/v4/frontier-cells.webp'},
 {threshold:270,resource:'Titanium Alloy',label:'Titanium Alloy',base:20,art:'research/roman-icons/alloy-recycling.webp'},
 {threshold:325,resource:'Prism Cores',label:'Prism Cores',base:1,art:'dock-supplies/v4/frontier-prism-cores.webp'}
]);
const byId=new Map(DAILY_TASKS.map(t=>[t.id,t]));
const dayAt=ms=>Math.floor(ms/DAY_MS);
const bandAt=hq=>hq>=10?10:hq>=5?5:1;
const scale=band=>band===10?20:band===5?5:1;
const targets=(t,band)=>t.targets.map(n=>n*(t.scale?scale(band):1));
const safeCount=(n,max)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
const ticks=(t,n)=>t.id==='repair'?n*100:n;
const points=d=>DAILY_TASKS.reduce((sum,t)=>sum+t.points.slice(0,d.claimed[t.id]).reduce((a,b)=>a+b,0),0);
const rewardFor=(ch,band)=>ch.resource==='Prism Cores'?band===10?3:band===5?2:1:ch.base*scale(band);
const ok=extra=>({ok:true,...extra}),deny=reason=>({ok:false,reason});
const newDay=(day,hq)=>({v:1,day,band:bandAt(hq),counts:Object.fromEntries(DAILY_TASKS.map(t=>[t.id,t.id==='login'?1:0])),claimed:Object.fromEntries(DAILY_TASKS.map(t=>[t.id,0])),chests:{},receipts:{}});
// Validate saved data conservatively. A same-day malformed receipt ledger must
// never silently reset and create a second payout; fail closed until rollover.
function valid(d){
 if(!d||d.v!==1||!Number.isSafeInteger(d.day)||![1,5,10].includes(d.band)||!d.counts||!d.claimed||!d.chests||!d.receipts)return false;
 for(const t of DAILY_TASKS){
  const ts=targets(t,d.band),c=d.claimed[t.id];if(!safeCount(d.counts[t.id],ticks(t,ts.at(-1)))||!safeCount(c,ts.length))return false;
  if(c&&d.counts[t.id]<ticks(t,ts[c-1]))return false;
  for(let i=0;i<c;i++)if(d.receipts['tier:'+t.id+':'+i]?.points!==t.points[i])return false;
 }
 const p=points(d);
 for(const c of DAILY_CHESTS)if(Object.hasOwn(d.chests,c.threshold)){
  if(p<c.threshold||d.chests[c.threshold]!==true||d.receipts['chest:'+c.threshold]?.reward?.[c.resource]!==rewardFor(c,d.band))return false;
 }
 return true;
}
export function ensureDaily(state,now,hq=state.hq){
 const day=dayAt(now),old=state.dailyMissions;
 if(!Number.isSafeInteger(day))return {changed:false,daily:null};
 if(!old||Number.isSafeInteger(old.day)&&old.day<day){state.dailyMissions=newDay(day,hq);return {changed:true,daily:state.dailyMissions};}
 // No backwards-clock reward resets.
 if(!valid(old))return {changed:false,daily:null};
 return {changed:false,daily:old};
}
export function recordDailyActivity(state,id,count,now,hq=state.hq){
 const t=byId.get(id);if(!t||!Number.isSafeInteger(count)||count<=0)return false;
 const {daily}=ensureDaily(state,now,hq);if(!daily)return false;
 const cap=ticks(t,targets(t,daily.band).at(-1)),before=daily.counts[id];
 daily.counts[id]=Math.min(cap,before+count);return daily.counts[id]!==before;
}
export function recordDailyGather(state,reward,now){
 let changed=false;for(const [id,key] of [['signal','Signal data'],['salvage','AI salvage'],['cells','Cells'],['alloy','Titanium Alloy']])if(recordDailyActivity(state,id,reward[key],now))changed=true;return changed;
}
function taskView(d,t){
 const ts=targets(t,d.band),tier=d.claimed[t.id],done=tier>=ts.length,index=Math.min(tier,ts.length-1),goal=ts[index],raw=d.counts[t.id],total=t.id==='repair'?raw/100:raw;
 return {id:t.id,title:t.title,route:t.route,art:t.art,unit:t.unit??'',tier,tiers:ts.length,targets:ts,points:t.points[index],total,goal,progress:Math.min(total,goal),ready:!done&&total>=goal,done,readyTiers:ts.slice(tier).filter(n=>raw>=ticks(t,n)).length};
}
export function dailyView(d,now){
 if(!valid(d))return null;
 const tally=points(d),tasks=DAILY_TASKS.map(t=>taskView(d,t)),chests=DAILY_CHESTS.map(c=>({...c,amount:rewardFor(c,d.band),collected:!!d.chests[c.threshold],ready:tally>=c.threshold&&!d.chests[c.threshold]}));
 const readyTasks=tasks.filter(t=>t.ready).length,readyTiers=tasks.reduce((a,t)=>a+t.readyTiers,0),readyChests=chests.filter(c=>c.ready).length;
 return {day:d.day,band:d.band,resetAt:(d.day+1)*DAY_MS,remainingMs:Math.max(0,(d.day+1)*DAY_MS-now),points:tally,target:DAILY_TARGET,totalAvailable:DAILY_TASKS.reduce((a,t)=>a+t.points.reduce((b,c)=>b+c,0),0),tasks,chests,readyTasks,readyTiers,readyChests,claimCount:readyTiers+readyChests};
}
function claimTier(d,id,tier,now){
 const t=byId.get(id);if(!t||!Number.isSafeInteger(tier)||tier!==d.claimed[id]||tier>=t.targets.length)return deny('daily-tier-changed');
 if(d.counts[id]<ticks(t,targets(t,d.band)[tier]))return deny('daily-task-not-ready');
 const receipt={id:'daily:'+d.day+':tier:'+id+':'+tier,kind:'tier',task:id,tier,points:t.points[tier],at:now};
 d.claimed[id]++;d.receipts['tier:'+id+':'+tier]=receipt;
 return ok({receipt,points:receipt.points,rewards:{}});
}
function claimChest(d,id,now){
 const c=DAILY_CHESTS.find(ch=>ch.threshold===id);if(!c)return deny('daily-invalid-chest');
 if(d.chests[id])return deny('daily-chest-collected');if(points(d)<id)return deny('daily-chest-not-ready');
 const reward={[c.resource]:rewardFor(c,d.band)},receipt={id:'daily:'+d.day+':chest:'+id,kind:'chest',threshold:id,at:now,reward};
 d.chests[id]=true;d.receipts['chest:'+id]=receipt;return ok({receipt,points:0,rewards:reward});
}
export function claimDaily(d,request,now){
 if(!valid(d))return deny('daily-save-unavailable');
 if(request?.day!==d.day)return deny('daily-reset');
 if(request.kind==='tier')return claimTier(d,request.id,request.tier,now);
 if(request.kind==='chest')return claimChest(d,request.threshold,now);
 if(request.kind!=='all')return deny('daily-invalid-claim');
 const receipts=[],rewards={};let gained=0;
 for(const t of DAILY_TASKS)while(taskView(d,t).ready){const r=claimTier(d,t.id,d.claimed[t.id],now);if(!r.ok)return r;receipts.push(r.receipt);gained+=r.points;}
 for(const ch of DAILY_CHESTS)if(points(d)>=ch.threshold&&!d.chests[ch.threshold]){
  const r=claimChest(d,ch.threshold,now);if(!r.ok)return r;receipts.push(r.receipt);for(const [k,n] of Object.entries(r.rewards))rewards[k]=(rewards[k]??0)+n;
 }
 return receipts.length?ok({receipts,points:gained,rewards}):deny('daily-nothing-ready');
}
