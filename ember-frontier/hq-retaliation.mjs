const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const int=(n,a,b)=>Number.isSafeInteger(n)&&n>=a&&n<=b;
const empty=()=>Array.from({length:3},()=>[0,0,0]);
const count=x=>int(x,0,Number.MAX_SAFE_INTEGER)?x:0;
const rows=a=>empty().map((row,i)=>row.map((_,j)=>count(a?.[i]?.[j])));
const goodMatrix=a=>Array.isArray(a)&&a.length===3&&a.every(r=>Array.isArray(r)&&r.length===3&&r.every(n=>int(n,0,1_000_000_000)));
const copy=x=>JSON.parse(JSON.stringify(x));
const pendingState=s=>({pending:s?.retaliation?.pending??{},receipts:s?.retaliation?.receipts??{},virusCarry:s?.retaliation?.virusCarry??empty()});
const fail=(state,reason)=>({ok:false,applied:false,reason,state});
const waveId=(sourceId,cycle)=>'hq-wave:'+encodeURIComponent(sourceId)+':'+cycle;
const basicRepair=({hull,shield})=>{
 const a=Math.ceil((10000-shield)/500),b=Math.ceil((10000-hull)/250);
 return {seconds:a+2*b,costs:{'Signal data':4*a+3*b,'AI salvage':2*a+6*b,Cells:2*(a+b),'Titanium Alloy':a+b}};
};
export function createHQWave({sourceId,classNumber,cycle=1,aiTech=0,shutdownAt,impactAt,triggerId}={}){
 if(typeof sourceId!=='string'||!sourceId||sourceId.length>120||typeof triggerId!=='string'||!triggerId||triggerId.length>200||!int(classNumber,1,10)||!int(cycle,1,60)||!int(shutdownAt,0,Number.MAX_SAFE_INTEGER)||!int(impactAt,shutdownAt+1,Number.MAX_SAFE_INTEGER))return null;
 const tech=Number.isFinite(aiTech)?clamp(Math.round(aiTech),0,100):0;
 return {id:waveId(sourceId,cycle),sourceId,triggerId,classNumber,cycle,aiTech:tech,shutdownAt,impactAt};
}
export function queueHQWave(state,wave){
 const validated=createHQWave(wave??{});if(!validated||validated.id!==wave?.id)return fail(state,'invalid-wave');
 const ret=pendingState(state);
 if(Object.hasOwn(ret.pending,wave.id)||Object.hasOwn(ret.receipts,wave.id))return {ok:true,queued:false,reason:'duplicate-wave',state};
 return {ok:true,queued:true,wave:validated,state:{...state,retaliation:{...ret,pending:{...ret.pending,[wave.id]:validated}}}};
}
export function hqWaveRates(wave,defensePct=0){
 const defense=Number.isFinite(defensePct)?clamp(Math.round(defensePct),0,40):0;
 const c=wave.classNumber-1,y=wave.cycle-1,t=wave.aiTech;
 const protect=n=>Math.round(n*(100-defense)/100);
 return {shipBps:protect(Math.min(2900,750+145*c+90*y+12*t)),virusBps:protect(Math.min(2000,800+65*c+65*y+25*t)),defensePct:defense};
}
const isDocked=s=>s?.docked===true||(s?.docked==null&&s?.status==='docked');
const vitals=s=>({hull:clamp(count(s.hull),0,10000),shield:clamp(count(s.shield),0,10000)});
function quote(fn,payload,fallback){try{const q=fn?.(copy(payload));if(q&&typeof q==='object')return {...copy(q),previewOnly:true};}catch{}return {...fallback,previewOnly:true};}
export function applyHQWave(state,id,{now,defensePct=0,quoteRepair,quoteRetrain,dockedAt=isDocked}={}){
 const ret=pendingState(state);
 if(Object.hasOwn(ret.receipts,id))return {ok:true,applied:false,reason:'already-applied',state,report:copy(ret.receipts[id])};
 if(!Object.hasOwn(ret.pending,id))return fail(state,'not-scheduled');
 const wave=ret.pending[id],check=createHQWave(wave);
 if(!check||check.id!==id)return fail(state,'invalid-wave');
 if(!int(now,0,Number.MAX_SAFE_INTEGER)||now<wave.impactAt)return fail(state,'before-impact');
 if(!goodMatrix(state.reserve))return fail(state,'invalid-reserve');
 const rates=hqWaveRates(wave,defensePct),before=rows(state.reserve),carry=rows(ret.virusCarry),lost=empty(),after=empty(),shipRows=[],protectedShips=[];
 for(let f=0;f<3;f++)for(let tier=0;tier<3;tier++){
  const n=before[f][tier],weighted=n*rates.virusBps+clamp(carry[f][tier],0,9999);
  lost[f][tier]=n?Math.min(n,Math.floor(weighted/10000)):0;
  after[f][tier]=n-lost[f][tier];carry[f][tier]=after[f][tier]?weighted%10000:0;
 }
 const ships={...state.ships};
 for(const [shipId,ship] of Object.entries(ships)){
  if(dockedAt(ship,wave.impactAt,shipId)!==true){protectedShips.push(shipId);continue;}
  const old=vitals(ship),shieldLost=Math.min(old.shield,rates.shipBps),hullLost=Math.min(old.hull,rates.shipBps-shieldLost);
  const next={hull:old.hull-hullLost,shield:old.shield-shieldLost};
  ships[shipId]={...ship,...next};
  const prior=basicRepair(old),post=basicRepair(next),delta={seconds:post.seconds-prior.seconds,costs:Object.fromEntries(Object.entries(post.costs).map(([k,n])=>[k,n-prior.costs[k]]))};
  shipRows.push({id:shipId,before:old,after:next,shieldLost,hullLost,repairPreview:quote(quoteRepair,{shipId,before:old,after:next,impactAt:wave.impactAt},delta)});
 }
 const totalLost=lost.flat().reduce((a,b)=>a+b,0);
 const report={id,type:'wave',icon:'attack-wave',sourceId:wave.sourceId,classNumber:wave.classNumber,cycle:wave.cycle,aiTech:wave.aiTech,impactAt:wave.impactAt,appliedAt:now,rates,viruses:{before,after:rows(after),lost,totalLost},ships:shipRows,protectedShips,
  retrainPreview:quote(quoteRetrain,{lost,totalLost,impactAt:wave.impactAt},{units:totalLost,costs:null}),walletChanged:false,buildingsChanged:false};
 const pending={...ret.pending};delete pending[id];
 return {ok:true,applied:true,state:{...state,reserve:after,ships,retaliation:{pending,receipts:{...ret.receipts,[id]:copy(report)},virusCarry:carry}},report};
}
export function applyDueHQWaves(state,options={}){
 const due=Object.values(pendingState(state).pending).filter(w=>w.impactAt<=options.now).sort((a,b)=>a.impactAt-b.impactAt||a.id.localeCompare(b.id));
 const reports=[];for(const w of due){const r=applyHQWave(state,w.id,options);if(!r.applied)continue;state=r.state;reports.push(r.report);}return {state,reports};
}
