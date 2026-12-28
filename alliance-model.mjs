/** Alliance World v2. All progress is local to this campaign. AI members/rivals are simulated. */
import * as B from './alliance-base.mjs?v=world-v2';
import {entries} from './ember-frontier/economy.mjs';
export {STORAGE,SITES,APPLICANTS,COMPETITIONS,STUDIES,currentCompetition,day,week,unlocked,beaconCap,covered,newAlliance,canManage,standings} from './alliance-base.mjs?v=world-v2';
const D=86400000, M=60000;
const clone=x=>JSON.parse(JSON.stringify(x));
const bad=reason=>({ok:false,reason}),ok=(state,debit=null,credit=null)=>({ok:true,state,debit,credit});
const by=id=>B.SITES.find(x=>x.id===id);
const week=(n)=>B.week(n),day=(n)=>B.day(n);
const safeInt=(n,min=0,max=1e9)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
const count=(a,key)=>Number(a?.[key])||0;
const member=(a,id='you')=>a?.roster?.find(x=>x.id===id);
const role=(a)=>member(a)?.role;
const leader=a=>role(a)==='Leader';
const manage=a=>['Leader','Officer'].includes(role(a));
const logistics=a=>manage(a)||role(a)==='Quartermaster';
const command=a=>manage(a)||role(a)==='Strategist';
const rank=(a,id)=>Math.max(0,Math.min(3,Number(a?.studies?.[id])||0));
const add=(obj,key,n)=>obj[key]=(obj[key]??0)+n;
const log=(s,at,message)=>{s.log.unshift({at,message});s.log=s.log.slice(0,80);};
const score=(s,at,n)=>add(s.score,week(at),n);
const cost=(q)=>entries([Math.ceil(q),Math.ceil(q),Math.ceil(q*.4),Math.ceil(q*.15)]);
const plus=(k,q)=>entries([0,0,0,0].map((_,i)=>i===k?q:0));
const hqScale=hq=>1.25**Math.max(0,Math.min(10,hq)-3);
const haul=(hq,f)=>entries([125,125,60,25].map(x=>Math.max(0,Math.round(x*1.5**(Math.min(10,hq)-1)*f))));
const rewardLimit=(n)=>Math.max(0,Math.min(40,n));
export const HQ_CAP=h=>Math.min(6,Math.max(1,Math.floor((Number(h)-2)/1.5)+1));
export const HQ_STEPS=[null,null,{fund:120,supplies:75,minutes:12},{fund:220,supplies:110,minutes:24},{fund:360,supplies:155,minutes:45},{fund:520,supplies:220,minutes:80},{fund:740,supplies:320,minutes:120}];
export const RIVALS=[
 {id:'iron',name:'Iron Covenant',behavior:'Industrial strongholds and fortified foundries'},
 {id:'slate',name:'Slate Watch',behavior:'Highland logistics and defensive patrols'},
 {id:'meridian',name:'Meridian Circle',behavior:'Trade routes and signal intelligence'}];
export const OPERATIONS=[
 {id:'survey',name:'Survey Expedition',description:'Scan connected sectors and report access routes.',minutes:3,fee:15,target:54,points:24,credits:6,haul:.035,need:'plot'},
 {id:'convoy',name:'Supply Convoy',description:'Escort material shipments through a secured facility.',minutes:5,fee:22,target:83,points:42,credits:9,haul:.08,need:'facility'},
 {id:'patrol',name:'Security Patrol',description:'Defend a controlled facility from simulated rival scouts.',minutes:4,fee:18,target:90,points:38,credits:8,haul:.045,need:'facility'},
 {id:'logistics',name:'Deep Logistics',description:'Run a long-range allied supply contract through fortified territory.',minutes:8,fee:30,target:115,points:60,credits:12,haul:.11,need:'fortified',hq:3}];
export const SHOP=[
 {id:'signal',name:'Signal packet',costCredits:18,gain:[.12,0,0,0],limit:2,hq:1},
 {id:'salvage',name:'Salvage crate',costCredits:18,gain:[0,.12,0,0],limit:2,hq:1},
 {id:'cells',name:'Cell reserve',costCredits:16,gain:[0,0,.12,0],limit:2,hq:1},
 {id:'alloy',name:'Alloy reserve',costCredits:20,gain:[0,0,0,.15],limit:2,hq:2},
 {id:'mixed',name:'Logistics bundle',costCredits:35,gain:[.10,.10,.10,.10],limit:1,hq:3,study:'trade'}];
const RECRUITS=[
 ...B.APPLICANTS,
 {id:'m7',name:'Cass Renn · AI',role:'Member',power:29,sprite:'Beacon',plot:null},
 {id:'m8',name:'Tavi North · AI',role:'Member',power:31,sprite:'Noel',plot:null},
 {id:'m9',name:'Ari Cress · AI',role:'Member',power:33,sprite:'Titan',plot:null},
 {id:'m10',name:'Lio Vex · AI',role:'Member',power:35,sprite:'Hollow',plot:null},
 {id:'m11',name:'Soren Pike · AI',role:'Member',power:36,sprite:'Zenith',plot:null},
 {id:'m12',name:'Mira Holt · AI',role:'Member',power:34,sprite:'Imperial',plot:null},
 {id:'m13',name:'Juno Vale · AI',role:'Member',power:37,sprite:'Meridian',plot:null},
 {id:'m14',name:'Edda Flint · AI',role:'Member',power:38,sprite:'Aegis',plot:null},
 {id:'m15',name:'Kai Voss · AI',role:'Member',power:39,sprite:'Jade',plot:null}];
const emptyGroup=()=>({level:1,construction:null,facilities:{},operation:null,recruitment:{policy:'approval',minPower:20,rejected:[]},rivals:{},memberStats:{},lastAIDay:null});
const blankExt=()=>({v:2,credits:0,lifetime:0,contrib:{},creditEarned:{},shop:{},operations:{},group:emptyGroup()});
const object=x=>x&&typeof x==='object'&&!Array.isArray(x);
function validExt(e){
 if(!object(e)||e.v!==2||!safeInt(e.credits)||!safeInt(e.lifetime)||!['contrib','creditEarned','shop','operations','group'].every(k=>object(e[k])))return false;
 if(['contrib','creditEarned','shop','operations'].some(k=>Object.values(e[k]).some(n=>!safeInt(n))))return false;
 const g=e.group;if(!safeInt(g.level,1,6)||!object(g.facilities)||!object(g.rivals)||!object(g.memberStats)||!object(g.recruitment)||!Array.isArray(g.recruitment.rejected))return false;
 if(!['open','approval','closed'].includes(g.recruitment.policy)||!safeInt(g.recruitment.minPower,0,100))return false;
 if(g.construction!==null&&(!object(g.construction)||!['hq','facility'].includes(g.construction.kind)||!safeInt(g.construction.end,0,8640000000000000)||!safeInt(g.construction.target,1,6)))return false;
 if(g.operation!==null&&(!object(g.operation)||!OPERATIONS.some(x=>x.id===g.operation.id)||!['active','ready'].includes(g.operation.phase)||!safeInt(g.operation.end,0,8640000000000000)||!object(g.operation.support)||!safeInt(g.operation.start,0,8640000000000000)||!safeInt(g.operation.strength)||!safeInt(g.operation.target)||!safeInt(g.operation.rewardHQ,1,10)))return false;
 return Object.values(g.facilities).every(f=>object(f)&&safeInt(f.level,0,3)&&safeInt(f.integrity,0,100));
}
export const fresh=()=>({...B.fresh(),extension:blankExt()});
export function restore(raw){
 const s=B.restore(raw);if(!s)return null;
 if(s.extension==null){
  s.extension=blankExt();if(s.alliance&&safeInt(s.alliance.level,1,6))s.extension.group.level=s.alliance.level;
  // Grandfather the existing weekly capture payout, without changing prior score/fund.
  // V1 logged capture completion by facility name, not an idempotent per-site key.
  const mark=(id,at)=>{if(by(id)?.kind!=='facility'||!safeInt(at,1,8640000000000000))return;const key=week(at)+':'+id;s.claims['capture:'+key]=true;s.claims['alliance-credit-capture:'+key]=true;};
  for(const row of s.log){if(typeof row?.message!=='string'||!row.message.startsWith('Facility captured: '))continue;const name=row.message.slice('Facility captured: '.length),site=B.SITES.find(x=>x.kind==='facility'&&x.name===name);if(site)mark(site.id,row.at);}
  // Existing held sites may have older capture entries truncated from the short V1 log.
  // Use the persisted last activity week, conservatively, not wall-clock migration time.
  const last=safeInt(s.lastClock,1,8640000000000000)?s.lastClock:Math.max(0,...s.log.map(row=>safeInt(row?.at,1,8640000000000000)?row.at:0));
  for(const id of s.alliance?.facilities??[])mark(id,last);
 }
 if(!validExt(s.extension)||!safeInt(s.lastClock??0,0,8640000000000000)||Object.values(s.score).some(n=>!safeInt(n)))return null;
 // Grandfather v1 research-derived level, all studies and territory. New upgrades use timed HQ construction.
 if(s.alliance){const a=s.alliance;if(!member(a)||a.hqSite&&!by(a.hqSite)||a.beacons.some(id=>by(id)?.kind!=='plot')||a.roster.some(m=>m.plot&&by(m.plot)?.kind!=='plot')||a.rally&&!by(a.rally.site)||a.researchJob&&!B.STUDIES.some(x=>x.id===a.researchJob.id))return null;a.level=s.extension.group.level;for(const id of a.facilities){if(by(id)?.kind!=='facility')return null;s.extension.group.facilities[id]??={level:0,integrity:100};}}
 return s;
}
const prep=s=>{if(!s.extension)s.extension=blankExt();return s.extension;};
function earn(s,at,n,memberId='you'){
 const e=prep(s),d=day(at),w=week(at);add(e.contrib,'w:'+w,n);add(e.contrib,'d:'+d,n);e.lifetime+=n;
 let given=Math.min(n,40-count(e.creditEarned,d));given=rewardLimit(given);add(e.creditEarned,d,given);e.credits+=given;
 const g=e.group;g.memberStats[memberId]??={lifetime:0,weeks:{}};add(g.memberStats[memberId],'lifetime',n);add(g.memberStats[memberId].weeks,w,n);
 return given;
}
function aiContrib(s,at,id,n){const g=prep(s).group;g.memberStats[id]??={lifetime:0,weeks:{}};add(g.memberStats[id],'lifetime',n);add(g.memberStats[id].weeks,week(at),n);}
const perms=m=>({manage:['Leader','Officer'].includes(m?.role),logistics:['Leader','Officer','Quartermaster'].includes(m?.role),command:['Leader','Officer','Strategist'].includes(m?.role),leader:m?.role==='Leader'});
const blankFacility=()=>({level:0,integrity:100});
function facility(g,id){return g.facilities[id]??blankFacility();}
export function facilityEffects(s){
 const a=s?.alliance,g=s?.extension?.group;if(!a||!g)return {signal:0,refinery:0,salvage:0,relay:0,shipyard:0,fortress:0,energy:0};
 const out={signal:0,refinery:0,salvage:0,relay:0,shipyard:0,fortress:0,energy:0};
 for(const id of a.facilities){const site=by(id),f=facility(g,id);if(!B.covered(a,id)||f.integrity<40)continue;const k=site?.type??'relay';if(k in out)out[k]+=4+3*f.level;}
 for(const k of Object.keys(out))out[k]=Math.min(20,out[k]);return out;
}
function rivalFor(site){return RIVALS.find(x=>x.name===site?.rival)?.id??null}
function stance(g,id,now){const r=g.rivals[id];if(!r||r.until&&r.until<=now)return {stance:'neutral',until:null};return r;}
function season(now){const anchor=Date.UTC(2026,11,21);const index=Math.floor((Date.parse(week(now))-anchor)/(28*D));return {id:'season-'+index,starts:anchor+index*28*D,ends:anchor+(index+1)*28*D}}
function seasonStandings(s,z,now){const days=Math.max(0,Math.min(27,Math.floor((now-z.starts)/D)));return [{name:s.alliance?.name||'Independent',score:seasonScore(s,z),own:true,simulated:false},...RIVALS.map((r,i)=>({name:r.name+' · AI',score:[90,64,50][i]+days*[36,32,29][i],simulated:true}))].sort((a,b)=>b.score-a.score);}
function seasonScore(s,z){return Object.entries(s.score).filter(([w])=>Date.parse(w)>=z.starts&&Date.parse(w)<z.ends).reduce((n,[,p])=>n+Math.max(0,Number(p)||0),0)}
function syncApplicants(a,g){
 if(g.recruitment.policy==='closed')return;
 const cap=Math.min(16,6+2*g.level),existing=new Set([...a.roster,...a.applications].map(x=>x.id));
 const pool=RECRUITS.filter(x=>!existing.has(x.id)&&!g.recruitment.rejected.includes(x.id)&&x.power>=g.recruitment.minPower&&Number(x.id.slice(1))<=5+2*g.level);
 const free=Math.max(0,Math.min(4,cap-a.roster.length)-a.applications.length);
 for(const x of pool.slice(0,free))a.applications.push(clone(x));
}
function settleCore(s,now){
 const e=prep(s),g=e.group,a=s.alliance;if(!a)return false;
 now=Math.max(s.lastClock||0,now);a.level=g.level;
 const beforeRally=a.rally?.phase,beforeResearch=a.researchJob&&{...a.researchJob},changedBase=B.settle(s,now);let changed=changedBase;a.level=g.level;
 if(beforeResearch&&!a.researchJob){const receipt='alliance-study:'+week(beforeResearch.end)+':'+beforeResearch.id+':'+beforeResearch.rank;if(!s.claims[receipt]){s.claims[receipt]=true;score(s,beforeResearch.end,12+8*beforeResearch.rank);earn(s,beforeResearch.end,3);}}
 for(const id of a.facilities)if(!g.facilities[id]){g.facilities[id]=blankFacility();changed=true;}
 if(beforeRally==='march'&&a.rally?.phase==='resolved'&&a.rally.won){const id=a.rally.site,receipt='alliance-credit-capture:'+week(a.rally.end)+':'+id;if(!s.claims[receipt]){s.claims[receipt]=true;earn(s,a.rally.end,8);for(const id of Object.keys(a.rally.support))aiContrib(s,a.rally.end,id,6);}}
 if(g.construction&&g.construction.end<=now){const j=g.construction;g.construction=null;if(j.kind==='hq'){g.level=j.target;a.level=g.level;const receipt='alliance-hq:'+week(j.end)+':'+j.target;if(!s.claims[receipt]){s.claims[receipt]=true;score(s,j.end,30);earn(s,j.end,4);}log(s,j.end,'Alliance HQ upgraded to '+g.level);syncApplicants(a,g);}else if(a.facilities.includes(j.site)){const f=facility(g,j.site);f.level=j.target;f.integrity=100;g.facilities[j.site]=f;const receipt='alliance-fortify:'+week(j.end)+':'+j.site+':'+j.target;if(!s.claims[receipt]){s.claims[receipt]=true;score(s,j.end,20);earn(s,j.end,3);}log(s,j.end,'Facility fortified: '+by(j.site)?.name+' · Lv '+j.target);}changed=true;}
 const op=g.operation;if(op?.phase==='active'&&op.end<=now){op.phase='ready';op.result=op.strength+Object.values(op.support).reduce((n,p)=>n+p,0);op.won=op.result>=op.target;const f=g.facilities[op.site];if(!op.won&&f&&op.id==='patrol')f.integrity=Math.max(40,f.integrity-15);
 log(s,op.end,(op.won?'Operation secured: ':'Operation withdrew: ')+OPERATIONS.find(x=>x.id===op.id)?.name);changed=true;}
 if(changed)s.lastClock=now;return changed;
}
export function settle(s,now){if(!s||!validExt(prep(s)))return false;return settleCore(s,Math.max(0,Math.floor(Number(now)||0)));}
function hqQuote(s,hq){const e=prep(s),g=e.group,a=s.alliance,target=g.level+1,r=HQ_STEPS[target];const durationMs=r?Math.round(r.minutes*M*(1-.06*rank(a,'engineering'))):0;const supplies=r?cost(r.supplies*hqScale(hq)):null;
 const reason=!a?'Join an alliance':!manage(a)?'Leadership required':!a.hqSite?'Place the alliance HQ first':!r||target>HQ_CAP(hq)?'Increase player HQ to unlock this tier':g.construction?'Construction queue occupied':a.fund<r.fund?'Insufficient alliance fund':'';
 return {enabled:!reason,cost:supplies,fund:r?.fund??0,durationMs,target,reason};}
function researchQuote(s,id,hq){const a=s.alliance,g=prep(s).group,r=B.STUDIES.find(x=>x.id===id);if(!r)return null;const current=rank(a,id),target=current+1,costFund=r.cost*target,fx=facilityEffects(s),durationMs=Math.round(target*(r.hq>=3?5:r.hq>=2?3:2)*M*(1-Math.min(.25,fx.energy/100)));
 const reason=!a?'Join an alliance':!manage(a)?'Leadership required':!a.hqSite&&r.hq>1?'Place the alliance HQ first':g.level<r.hq?'Alliance HQ '+r.hq+' required':target>3?'Maximum rank':a.researchJob?'Research queue occupied':a.fund<costFund?'Insufficient alliance fund':'';
 return {id,name:r.name,description:r.description,rank:current,maxRank:3,target,cost:costFund,durationMs,hq:r.hq,enabled:!reason,reason};}
function fortQuote(s,id,hq){const a=s.alliance,g=prep(s).group,f=facility(g,id),target=f.level+1,fund=60*target,fee=cost((40+25*target)*hqScale(hq));let reason=!a?'Join an alliance':!logistics(a)?'Leadership or quartermaster required':!a.facilities.includes(id)?'Capture this facility first':!B.covered(a,id)?'Restore supply coverage':target>3?'Maximum fortification':target>g.level?'Upgrade alliance HQ':g.construction?'Construction queue occupied':a.fund<fund?'Insufficient alliance fund':'';
 return {enabled:!reason,cost:fee,fund,target,durationMs:Math.round((8+target*7)*M*(1-.06*rank(a,'engineering'))),reason};}
function maintenanceQuote(s,id,hq){const a=s.alliance,g=prep(s).group,f=facility(g,id),fee=cost(Math.max(8,Math.ceil((100-f.integrity)*.5*(1-.12*rank(a,'recovery'))))*hqScale(hq));const reason=!a?'Join an alliance':!logistics(a)?'Leadership or quartermaster required':!a.facilities.includes(id)||!B.covered(a,id)?'Secured facility and supply required':f.integrity===100?'Facility fully maintained':'';
 return {enabled:!reason,cost:fee,reason};}
function opChoices(s,r){const a=s.alliance,g=prep(s).group;if(!a?.hqSite)return [];
 return B.SITES.filter(x=>B.covered(a,x.id)&&(r.need==='plot'?x.kind==='plot'||x.kind==='hq':a.facilities.includes(x.id)&&facility(g,x.id).integrity>=40&&(r.need!=='fortified'||facility(g,x.id).level>0))).map(x=>x.id);}
function opQuote(s,r,hq,site=null,now){const a=s.alliance,e=prep(s),g=e.group,choices=opChoices(s,r),d=day(now),fee=cost(r.fee*hqScale(hq)),used=count(e.operations,d),specific=count(e.operations,d+':'+r.id);let reason=!a?.hqSite?'Place the alliance HQ first':g.level<(r.hq??1)?'Alliance HQ '+r.hq+' required':g.operation?'Operation queue occupied':used>=2?'Daily operation limit reached':specific?'This operation already launched today':!choices.length?'No eligible connected site':site&&!choices.includes(site)?'Site not connected or secured':'';
 return {...r,durationMs:r.minutes*M,cost:fee,enabled:!reason,reason,siteChoices:choices};}
function shopQuote(s,r,hq,now){const e=prep(s),g=e.group,a=s.alliance,w=week(now),bought=count(e.shop,w+':'+r.id),left=Math.max(0,r.limit-bought);const gain=entries([125,125,60,25].map((v,i)=>Math.round(v*1.5**(Math.min(10,hq)-1)*r.gain[i])));const reason=!a?'Join an alliance':g.level<r.hq?'Alliance HQ '+r.hq+' required':r.study&&!rank(a,r.study)?'Research Territory Trade':left<=0?'Weekly stock sold out':e.credits<r.costCredits?'Insufficient earned credits':'';
 return {id:r.id,name:r.name,costCredits:r.costCredits,gain,bought,left,enabled:!reason,reason};}
export function extensionView(s,hq,now){
 const e=prep(s),g=e.group,a=s.alliance,w=week(now),z=season(now),sz=seasonScore(s,z),fx=facilityEffects(s);
 return {level:g.level,maxLevel:Math.max(g.level,HQ_CAP(hq)),beaconLimit:B.beaconCap(hq,g.level),territoryRadius:17+g.level-1,economyQuotes:{place:cost(90*hqScale(hq)),beacon:cost((45+(a?.beacons?.length??0)*15)*hqScale(hq)),move:cost(10*hqScale(hq)),donate:cost(25*hqScale(hq)),rally:cost(35*hqScale(hq)),competition:cost(20*hqScale(hq))},hqUpgrade:hqQuote(s,hq),construction:g.construction,credits:e.credits,contribution:{today:count(e.contrib,'d:'+day(now)),week:count(e.contrib,'w:'+w),lifetime:e.lifetime,dailyCreditsLeft:Math.max(0,40-count(e.creditEarned,day(now)))},members:(a?.roster??[]).map(m=>({...m,contribution:count(g.memberStats[m.id]?.weeks,w),lifetime:count(g.memberStats[m.id],'lifetime'),permissions:perms(m),simulated:m.id!=='you'})),research:B.STUDIES.map(r=>researchQuote(s,r.id,hq)),researchJob:a?.researchJob??null,facilities:(a?.facilities??[]).map(id=>{const f=facility(g,id),s0=by(id);return {site:id,name:s0?.name,kind:s0?.type??'relay',level:f.level,integrity:f.integrity,covered:B.covered(a,id),benefit:s0?.benefit??'Alliance operations',fortify:fortQuote(s,id,hq),maintenance:maintenanceQuote(s,id,hq)};}),effects:fx,operations:OPERATIONS.map(r=>opQuote(s,r,hq,null,now)),activeOperation:g.operation,shop:SHOP.map(r=>shopQuote(s,r,hq,now)),rivals:RIVALS.map(r=>({...r,...stance(g,r.id,now),simulated:true})),season:{...z,score:sz,standings:seasonStandings(s,z,now),tiers:[250,500,900,1400].map((threshold,i)=>({tier:i+1,threshold,claimed:!!s.claims[z.id+':'+(i+1)],earned:sz>=threshold,credits:[12,20,24,30][i]}))},recruitment:{...g.recruitment,policy:g.recruitment.policy,capacity:Math.min(16,6+2*g.level),applicants:a?.applications??[]},permissions:perms(member(a))};
}
export function perform(state,action,hq,time){
 if(!state||!B.unlocked(hq))return bad('Alliance unlocks at HQ3.');
 if(!action||typeof action!=='object'||!Number.isFinite(time))return bad('Invalid alliance action.');
 const s=restore(JSON.stringify(state));if(!s)return bad('Alliance data unavailable.');
 const now=Math.max(Math.floor(time),s.lastClock||0);settle(s,now);
 const e=s.extension,g=e.group,a=s.alliance,d=day(now),w=week(now);let debit=null,credit=null,msg='';
 const need=()=>bad('Create or join an alliance first.');
 const qreject=q=>bad(q?.reason??'Action unavailable.');
 if(!a&&!['create','join'].includes(action.type))return need();
 if(action.type==='patrol'){action={type:'launch-operation',id:'patrol',site:action.site??opChoices(s,OPERATIONS.find(o=>o.id==='patrol'))[0]};}
 switch(action.type){
 case 'upgrade-hq':{
  const q=hqQuote(s,hq);if(!q.enabled)return qreject(q);
  debit=q.cost;a.fund-=q.fund;g.construction={kind:'hq',target:q.target,site:a.hqSite,start:now,end:now+q.durationMs};msg='HQ upgrade queued to level '+q.target;break;}
 case 'research':{
  const q=researchQuote(s,action.id,hq);if(!q?.enabled)return qreject(q);
  a.fund-=q.cost;a.researchJob={id:q.id,rank:q.target,start:now,end:now+q.durationMs};msg='Research started: '+q.name;break;}
 case 'fortify':case 'build-facility':{
  const q=fortQuote(s,action.site,hq);if(!q.enabled)return qreject(q);
  debit=q.cost;a.fund-=q.fund;g.construction={kind:'facility',site:action.site,target:q.target,start:now,end:now+q.durationMs};msg='Fortifying '+by(action.site).name+' to level '+q.target;break;}
 case 'facility-maintenance':{
  const q=maintenanceQuote(s,action.site,hq);if(!q.enabled)return qreject(q);debit=q.cost;g.facilities[action.site].integrity=100;msg='Facility maintained: '+by(action.site).name;break;}
 case 'remove-beacon':{
  if(!manage(a)||!a.beacons.includes(action.site))return bad('Leadership and existing beacon required.');
  const after={...a,beacons:a.beacons.filter(x=>x!==action.site)};
  const reached=new Set([after.hqSite]);let changed=true;while(changed){changed=false;for(const id of after.beacons)if(!reached.has(id)&&[...reached].some(other=>Math.hypot(by(id).x-by(other).x,(by(id).y-by(other).y)*.9)<=17+g.level-1)){reached.add(id);changed=true;}}if(after.beacons.some(id=>!reached.has(id)))return bad('This beacon supplies another beacon.');
  if(after.facilities.some(id=>!B.covered(after,id))||after.roster.some(m=>m.plot&&!B.covered(after,m.plot)))return bad('Move members or release dependent facilities first.');
  a.beacons=after.beacons;msg='Supply beacon dismantled without refund.';break;}
 case 'release-facility':{
  if(!manage(a)||!a.facilities.includes(action.site)||!action.confirm)return bad('Leadership and confirmed facility release required.');
  if(g.construction?.site===action.site||g.operation?.site===action.site)return bad('Facility has an active job.');
  a.facilities=a.facilities.filter(x=>x!==action.site);delete g.facilities[action.site];msg='Facility released without refund.';break;}
 case 'launch-operation':{
  const r=OPERATIONS.find(o=>o.id===action.id),site=by(action.site);if(!r||!site)return bad('Unknown operation route.');
  const q=opQuote(s,r,hq,site.id,now);if(!q.enabled)return qreject(q);
  debit=q.cost;add(e.operations,d,1);add(e.operations,d+':'+r.id,1);
  const fx=facilityEffects(s),f=facility(g,site.id),sim=stance(g,rivalFor(site),now);
  const local=site.kind==='facility'?f.level*6:0;
  const strength=25+hq*7+g.level*5+local+(r.id==='survey'?rank(a,'intelligence')*8+fx.signal:r.id==='convoy'?rank(a,'logistics')*8+fx.salvage:r.id==='patrol'?rank(a,'defence')*8+fx.fortress:rank(a,'strategy')*9+fx.relay);
  const target=r.target+Math.floor(Math.max(0,(site.power??55)-75)/2)+(sim.stance==='hostile'?12:sim.stance==='truce'?-8:0);
  g.operation={id:r.id,site:site.id,phase:'active',start:now,end:now+q.durationMs,strength:Math.floor(strength),target:Math.max(25,Math.floor(target)),support:{},rewardHQ:hq,launchDay:d};msg='Operation dispatched: '+r.name+' · '+site.name;break;}
 case 'support-operation':{
  const op=g.operation,id=action.member??action.id,m=member(a,id);
  if(!op||op.phase!=='active'||!m||m.id==='you'||op.support[id]||Object.keys(op.support).length>=3)return bad('Choose an available simulated member (maximum 3 support slots).');
  op.support[id]=Math.round(m.power*.6)+rank(a,'coordination')*3+(m.role==='Strategist'?5:0);msg=m.name+' joined '+op.id+' operation.';break;}
 case 'collect-operation':{
  const op=g.operation;if(!op||op.phase!=='ready'||op.id!==action.id)return bad('Operation has not returned.');
  const r=OPERATIONS.find(x=>x.id===op.id),receipt='operation:'+op.launchDay+':'+op.id;if(s.claims[receipt])return bad('Already collected.');
  s.claims[receipt]=true;
  if(op.won){const fx=facilityEffects(s),boost=Math.min(.2,((r.id==='convoy'||r.id==='logistics')?fx.salvage+fx.refinery:0)/100);
   credit=haul(op.rewardHQ??hq,r.haul*(1+boost));a.fund+=Math.round(10+r.credits*2+fx.refinery/2);score(s,op.end,r.points);earn(s,op.end,r.credits);for(const id of Object.keys(op.support))aiContrib(s,op.end,id,4);}
  g.operation=null;msg=op.won?'Operation rewards collected.':'Operation report acknowledged; no rewards.';break;}
 case 'shop-buy':{
  const r=SHOP.find(x=>x.id===action.id),q=r&&shopQuote(s,r,hq,now);
  if(!q?.enabled||action.batch!==undefined&&action.batch!==1)return bad(q?.reason||'Choose one valid shop item.');
  e.credits-=q.costCredits;add(e.shop,w+':'+q.id,1);credit=q.gain;msg='Earned credit exchange: '+q.name;break;}
 case 'recruit-policy':{
  if(!manage(a)||!['open','approval','closed'].includes(action.mode)||!safeInt(action.minPower,0,100))return bad('Leadership and valid recruitment policy required.');
  g.recruitment.policy=action.mode;g.recruitment.minPower=action.minPower;syncApplicants(a,g);msg='Recruitment policy set to '+action.mode+'.';break;}
 case 'recruit':case 'accept':{
  if(!manage(a))return bad('Leadership required.');
  if(g.recruitment.policy==='closed')return bad('Recruitment is closed.');
  if(a.roster.length>=Math.min(16,6+2*g.level))return bad('Roster full; upgrade alliance HQ.');
  const i=a.applications.findIndex(x=>x.id===action.id);
  if(i<0||a.applications[i].power<g.recruitment.minPower)return bad('Applicant unavailable or below minimum power.');
  const [m]=a.applications.splice(i,1);m.role='Member';a.roster.push(m);syncApplicants(a,g);msg='Recruited '+m.name+' (local simulation).';break;}
 case 'reject':{
  if(!manage(a))return bad('Leadership required.');const i=a.applications.findIndex(x=>x.id===action.id);
  if(i<0)return bad('Applicant unavailable.');const [m]=a.applications.splice(i,1);g.recruitment.rejected.push(m.id);syncApplicants(a,g);msg='Declined '+m.name;break;}
 case 'role':case 'set-role':{
  if(action.type==='role')action={...action,role:member(a,action.id)?.role==='Officer'?'Member':'Officer'};
  if(!leader(a)||!['Member','Officer','Quartermaster','Strategist'].includes(action.role))return bad('Leader and valid role required.');
  const m=member(a,action.id);if(!m||m.id==='you'||m.role==='Leader')return bad('Cannot change this member.');
  if(action.role==='Officer'&&a.roster.filter(m=>m.role==='Officer').length>=Math.min(3,g.level+1)&&m.role!=='Officer')return bad('Officer slots full.');
  if(['Quartermaster','Strategist'].includes(action.role)&&a.roster.some(n=>n.id!==m.id&&n.role===action.role))return bad('Specialist slot already appointed.');
  m.role=action.role;msg=m.name+' appointed '+m.role;break;}
 case 'diplomacy':{
  if(!command(a)||!RIVALS.some(x=>x.id===action.rival)||!['neutral','truce','hostile'].includes(action.mode))return bad('Leadership/strategist and valid simulated rival required.');
  const old=stance(g,action.rival,now);if(old.stance===action.mode)return bad('Stance already active.');
  const receipt='diplomacy:'+d+':'+action.rival;if(s.ledger[receipt])return bad('One diplomacy change per rival per UTC day.');
  if(action.mode==='truce'){if(a.fund<25)return bad('Truce requires 25 alliance fund.');a.fund-=25;}
  s.ledger[receipt]=1;g.rivals[action.rival]={stance:action.mode,until:action.mode==='truce'?now+D:null};msg='Simulated rival stance changed to '+action.mode;break;}
 case 'season-claim':{
  const z=season(now),tier=Number(action.tier),threshold=[0,250,500,900,1400][tier],receipt=z.id+':'+tier;
  if(!threshold||seasonScore(s,z)<threshold||s.claims[receipt])return bad('Season milestone not earned or already claimed.');
  s.claims[receipt]=true;e.credits+=[0,12,20,24,30][tier];msg='Season milestone '+tier+' claimed in earned credits.';break;}
 default:{
  const res=B.perform(s,action,hq,now);if(!res.ok)return res;
  const out=res.state,ext=prep(out);
  if(['create','join'].includes(action.type)){ext.group=emptyGroup();out.alliance.level=1;syncApplicants(out.alliance,ext.group);}
  if(action.type==='leave')ext.group=emptyGroup();
  if(out.alliance){out.alliance.level=ext.group.level;
   if(action.type==='donate')earn(out,now,8);
   const fees={place:90,beacon:45+(a?.beacons?.length??0)*15,move:10,donate:25,rally:35,competition:20};if(res.debit&&fees[action.type])res.debit=cost(fees[action.type]*hqScale(hq));
   if(action.type==='help')earn(out,now,4);
   if(action.type==='competition')earn(out,now,5);
   if(action.type==='rally'){const fx=facilityEffects(out);out.alliance.rally.strength+=fx.shipyard+fx.relay;}
   if(action.type==='reinforce')aiContrib(out,now,action.id,2);
   if(action.type==='kick'){ext.group.recruitment.rejected.push(String(action.id));syncApplicants(out.alliance,ext.group);}
  }
  return ok(out,res.debit,res.credit);}
 }
 s.lastClock=now;if(msg)log(s,now,msg);return ok(s,debit,credit);
}
