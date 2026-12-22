import './signal-siege-engine.js?v=foundation1';
export const storeKey='breakwater-foundation:signal-siege-v1';
export const eventSupplies=['parts','data','cells'];
export const tracked=new Set(['research','training','gather','recon','assault','campaign']);
const clamp=n=>Number.isSafeInteger(n)&&n>0?Math.min(n,1000000):0;
export function foundationReward(reward){
 return Object.fromEntries(eventSupplies.filter(k=>clamp(reward[k])).map(k=>[k,Math.max(1,Math.round(reward[k]/40))]));
}
const read=(storage)=>{try{
  const s=JSON.parse(storage.getItem(storeKey));return s?.version===1&&Array.isArray(s.payouts)&&Array.isArray(s.archive)?s:null;
}catch{return null;}};
export function connectSiege({storage=localStorage,now=Date.now,hq=()=>1,scheduleEpoch=Date.UTC(2026,11,20),random=Math.random}={}){
 let save=read(storage)??{version:1,payouts:[],archive:[]}, pending=[], fault=false;
 function write(){
   if(pending.length){ const reward={};for(const r of pending)for(const k of eventSupplies)reward[k]=(reward[k]||0)+(r[k]||0);pending=[];
     const serial=1+(save.serial||0);save.serial=serial;
     save.payouts.push({id:serial,reward});
   }
   try{storage.setItem(storeKey,JSON.stringify(save));return true;}catch{fault=true;return false;}
 }
 function reload(){const next=read(storage);if(next)save=next; pending=[];}
 const event=globalThis.ViceSignalSiege.create({player:()=>save,now,hq,random,scheduleEpoch,fixedEdition:'ember',haulGoal:level=>level>=6?32:20,
   rewardTransform:foundationReward,grant:r=>{if(Object.values(r).some(Boolean))pending.push(r);},persist:write,
   deliverMilestoneMail:({id,start,reward})=>{
     const key=start+':'+id;
     if(!save.archive.includes(key)){save.archive.push(key);if(Object.values(reward).some(Boolean))pending.push(reward);}
     return true;
   }});
 function action(method,...args){
   reload();if(fault)return false;
   const result=event[method](...args);
   if(fault){reload();return false;}
   return result;
 }
 // Background badge reads can normalize a detached copy, never the player's save.
 function readClaims(){
   if(fault)return null;
   const snapshot=read(storage);
   if(!snapshot)return null;
   const raw=JSON.stringify(snapshot);
   return connectSiege({storage:{getItem:()=>raw,setItem(){}},now,hq,scheduleEpoch,random}).view();
 }
 return {view:()=>{reload();return {...event.view(),fault};},readClaims,
   record:(kind,qty,at,id)=>tracked.has(kind==='gather-haul'?'gather':kind)&&action('record',kind,qty,at,id),
   attack:()=>action('attack'),mission:(id,day)=>tracked.has(id)&&action('claimMission',id,day),
   milestone:id=>action('claimMilestone',id),
   settle:()=>action('redeemLeftovers','supplies'),
   payouts:()=>read(storage)?.payouts??[]};
}
// The event payout history is read-only here. The Virus Lab stores the last
// receipt alongside its balance, so re-entering the Lab cannot pay twice.
export function receiveLabSupplies(state,payouts){
 let cursor=Number.isSafeInteger(state.siegeReceipt)?state.siegeReceipt:0;
 let next=[...state.balance];
 for(const row of payouts){
   if(!Number.isSafeInteger(row?.id)||row.id<=cursor)continue;
   for(const [i,k] of eventSupplies.entries())next[i]=Math.min(1000000,next[i]+clamp(row.reward?.[k]));
   cursor=row.id;
 }
 if(cursor===(state.siegeReceipt||0))return false;
 state.balance=next;state.siegeReceipt=cursor;return true;
}
