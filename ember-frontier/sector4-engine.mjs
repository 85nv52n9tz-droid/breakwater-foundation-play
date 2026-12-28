// Sector 04: one actual Frontier wallet, deliberately lossy conversion routes.
import {KEYS,canAfford,debit,credit} from './economy.mjs';
const [D,S,C,A]=KEYS;
const DAY=86400000;
export const ROUTES=[
 {id:'alloy',lane:'refine',hq:3,label:'Titanium recovery',input:S,output:A,inBase:100,outBase:16,minutes:8},
 {id:'cells',lane:'refine',hq:3,label:'Cell reclamation',input:D,output:C,inBase:100,outBase:38,minutes:6},
 {id:'salvage',lane:'exchange',hq:4,label:'Salvage supply',input:D,output:S,inBase:100,outBase:65},
 {id:'signal',lane:'exchange',hq:4,label:'Signal supply',input:S,output:D,inBase:100,outBase:65},
 {id:'reserve-signal',lane:'exchange',hq:4,label:'Signal buyback',input:C,output:D,inBase:60,outBase:80},
 {id:'reserve-salvage',lane:'exchange',hq:4,label:'Alloy buyback',input:A,output:S,inBase:25,outBase:80}
];
const int=(n)=>Number.isSafeInteger(n)&&n>=0;
const rank=s=>Math.max(1,Math.min(10,Math.floor(Number(s.hq)||1)));
function day(now){return Math.floor(now/DAY);}
function blank(now){return {version:1,day:day(now),refine:0,exchange:0,job:null,seq:0,ledger:[]};}
function normalize(s,now){
 const raw=s.sector4;
 if(raw==null)return blank(now);
 if(raw.version!==1||![raw.day,raw.refine,raw.exchange,raw.seq].every(int)||!Array.isArray(raw.ledger)||raw.ledger.length>15||raw.ledger.some(x=>!x||!int(x.t)||x.t>8640000000000000||typeof x.text!=='string'||x.text.length>250)||raw.refine>6||raw.exchange>4)return null;
 const j=raw.job;
 if(j!==null&&(!j||typeof j.id!=='string'||typeof j.route!=='string'||!ROUTES.some(r=>r.id===j.route&&r.lane==='refine')||![j.start,j.end,j.batch,j.amount].every(int)||j.batch<1||j.batch>3||j.amount<1||j.end<j.start||!KEYS.includes(j.output)))return null;
 const data={...raw,ledger:raw.ledger.slice(),job:j&&{...j}};
 if(day(now)>data.day){data.day=day(now);data.refine=0;data.exchange=0;}
 return data;
}
function quote(s,d,r,b=1){
 const scale=1.5**Math.max(0,rank(s)-3);
 const unitIn=Math.ceil(r.inBase*scale),unitOut=Math.floor(r.outBase*scale);
 const cost={[r.input]:unitIn*b},gain={[r.output]:unitOut*b};
 const left=(r.lane==='refine'?6:4)-d[r.lane];
 const reason=rank(s)<r.hq?'Unlocks at HQ '+r.hq:r.lane==='refine'&&d.job?'Refinery occupied':b>left?'Daily batch limit':!canAfford(s.resources,cost)?'Insufficient supplies':'';
 return {...r,unitIn,unitOut,cost,gain,batch:b,left,durationMs:r.minutes?Math.round(r.minutes*60000*(1+(b-1)*.75)*(1+(rank(s)-3)*.10)):0,enabled:!reason,reason};
}
function addLog(data,t,text){data.ledger=[{t,text},...data.ledger].slice(0,15);}
export function sector4View(state,now=Date.now()){
 const d=normalize(state,now);if(!d)return {ok:false,reason:'Refinery ledger invalid; supply transactions paused.'};
 return {ok:true,hq:rank(state),wallet:{...state.resources},refineLeft:6-d.refine,exchangeLeft:4-d.exchange,job:d.job?{...d.job,remainingMs:Math.max(0,d.job.end-now)}:null,ledger:d.ledger.map(x=>({...x})),resetAt:(Math.max(day(now),d.day)+1)*DAY,recipes:ROUTES.map(r=>quote(state,d,r))};
}
export function sector4Action(state,now,request){
 const bad=reason=>({ok:false,reason});const data=normalize(state,now);
 if(!data)return bad('Refinery ledger invalid; transactions paused.');
 if(!request||typeof request!=='object'||!int(now))return bad('Invalid operation');
 if(request.type==='collect'){
  const j=data.job;if(!j||j.id!==request.id)return bad('No matching active batch');
  if(j.end>now)return bad('Refining is still in progress');
  if(!int(state.resources[j.output])||!int(state.resources[j.output]+j.amount))return bad('Wallet unavailable');
  if(!credit(state.resources,{[j.output]:j.amount}))return bad('Cannot credit output');
  data.job=null;addLog(data,now,'Collected '+j.amount+' '+j.output);state.sector4=data;
  return {ok:true,message:'Refined supplies collected',rewards:{[j.output]:j.amount}};
 }
 const route=ROUTES.find(x=>x.id===request.route);
 if(!route||request.type!==route.lane||!Number.isInteger(request.batch)||request.batch<1||request.batch>3)return bad('Invalid batch');
 const q=quote(state,data,route,request.batch);
 if(!q.enabled)return bad(q.reason);
 if(!int(state.resources[route.output])||!int(state.resources[route.output]+q.gain[route.output]))return bad('Wallet unavailable');
 if(!int(state.resources[route.input])||!debit(state.resources,q.cost))return bad('Insufficient supplies');
 data[route.lane]+=q.batch;data.seq++;
 if(route.lane==='refine'){
  data.job={id:'refinery-'+data.seq,route:route.id,start:now,end:now+q.durationMs,batch:q.batch,output:route.output,amount:q.gain[route.output]};
  addLog(data,now,'Started '+route.label+' ×'+q.batch);state.sector4=data;
  return {ok:true,message:'Refinery batch started',job:{...data.job}};
 }
 if(!credit(state.resources,q.gain)){credit(state.resources,q.cost);return bad('Cannot credit output');}addLog(data,now,'Exchanged '+q.cost[route.input]+' '+route.input+' for '+q.gain[route.output]+' '+route.output);state.sector4=data;
 return {ok:true,message:'Meridian exchange completed',rewards:q.gain};
}
