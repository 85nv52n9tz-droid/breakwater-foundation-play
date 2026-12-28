import {connectSiege,storeKey} from './signal-siege-foundation.mjs';
const previewHost='breakwater-foundation-01.publicturtle16.chatgpt.site';
const practiceKey='breakwater-foundation:signal-siege-private-rehearsal-20-v1';
const fixedTime=Date.UTC(2026,11,20,12);
export function privatePracticeAllowance(location){
 if(location?.protocol!=='https:'||location.hostname!==previewHost)return 0;
 const requested=new URLSearchParams(location.search).get('siege-practice');
 return requested==='50'?50:requested==='20'?20:0;
}
export const isPrivateSiegePractice=location=>privatePracticeAllowance(location)>0;
export function connectPractice({storage,random=Math.random,allowance=20}={}){
 let buffer=null;
 const sandbox={
  getItem(key){
   if(key!==storeKey)return null;
   try{return storage?.getItem(practiceKey)??buffer;}catch{return buffer;}
  },
  setItem(key,val){
   if(key!==storeKey)return;
   buffer=val;
   try{storage?.setItem(practiceKey,val);}catch{}
  }
 };
 function read(){try{return JSON.parse(sandbox.getItem(storeKey));}catch{return null;}}
 const trial=connectSiege({storage:sandbox,now:()=>fixedTime,scheduleEpoch:fixedTime-3600000,random});
 trial.view();
 const ledger=read();
 const requested=allowance===50?50:20;
 const previous=ledger.practiceSeeded?(ledger.practiceAllowance===50?50:20):0;
 if(requested>previous){
  ledger.signalSiege.event.charges+=requested-previous;
  ledger.signalSiege.event.earnedCharges=0;
  ledger.practiceSeeded=true;
  ledger.practiceAllowance=requested;
  sandbox.setItem(storeKey,JSON.stringify(ledger));
 }
 return {
  view:()=>({...trial.view(),practice:true,missions:[],carry:[],milestones:[]}),
  attack:()=>{
   const shot=trial.attack();
   return shot&&{...shot,hits:shot.hits.map(hit=>({...hit,reward:{}}))};
  },
  record:()=>false,payouts:()=>[],mission:()=>false,milestone:()=>false,settle:()=>false
 };
}
