import {entries,credit,debit,canAfford,economicTier} from './economy.mjs';
import {labs} from '../virus-training.mjs';
import {recordSector3Operation} from '../sector3-model.mjs';
const DAY=86400000;
const week=t=>new Date(t-(new Date(t).getUTCDay()+6)%7*DAY).toISOString().slice(0,10);
const day=t=>new Date(t).toISOString().slice(0,10);
const bracket=h=>h<4?1:h<7?2:3;
const haul=t=>entries([125,125,60,25].map(n=>Math.round(n*1.5**(Math.min(10,Math.max(1,t))-1))));
const ratio=(t,p)=>entries(Object.values(haul(t)).map(n=>Math.max(1,Math.round(n*p))));
const ok=(x={})=>({ok:true,...x}),no=reason=>({ok:false,reason});
const clone=o=>JSON.parse(JSON.stringify(o));
const fresh=()=>({v:1,clock:0,claims:{},mastery:[{xp:0,rank:0},{xp:0,rank:0},{xp:0,rank:0}],masteryJob:null,run:null,trial:{week:'',bracket:0,attempts:{},best:0}});
const modules=['relay-lens','shield-coupler','flight-recorder'];
const salvageSites=cfg=>cfg.districts.filter(d=>!d.future&&(d.heartId||['cauter','driftgate'].includes(d.id))).map(d=>d.id);
export const calibrationTargets=['Swarm chamber','Stability test','Handshake node'];
const protocols=['decode','isolate','lift'];
const protocolNames={decode:'Decode latch',isolate:'Isolate power',lift:'Lift cover'};
const clues={decode:'The latch hums an encoded pattern.',isolate:'Residual current arcs across the terminals.',lift:'The panel is dead and its physical lock is free.'};
const exercises=[{id:'relay',name:'Relay Calibration',minHQ:1},{id:'heart',name:'Heart Protocol',minHQ:4},{id:'blackglass',name:'Blackglass Mastery',minHQ:7}];
const trialProtocols=['stabilise','decode','break'];
const trialClues={stabilise:'Signal drift detected; hold the frequency steady.',decode:'Encrypted handshake intercepted.',break:'Firewall lattice exposed; interrupt its cycle.'};
const routes=[{id:'local',name:'Local recovery',minHQ:1,stops:['driftgate','morrow'],rating:[9,18,12]},
 {id:'quartz',name:'Quartz chain',minHQ:3,stops:['driftgate','quartz-switch','rivet-ward'],emp:'quartz-protection',rating:[13,24,28]},
 {id:'ossuary',name:'Ossuary freight',minHQ:9,stops:['siltstep','low-sundial','ossuary-yard'],rating:[23,31,37],emp:'ossuary-protection'}];
const escorts=[{id:'redwing',name:'Redwing',hq:1,mitigation:8,speed:1,mult:1},{id:'cicada',name:'Cicada',hq:2,mitigation:4,speed:.8,mult:1},{id:'glacier',name:'Glacier',hq:5,mitigation:14,speed:1.1,mult:1},{id:'atlas',name:'Atlas',hq:10,mitigation:10,speed:1.15,mult:1.12}];
const options={covered:{label:'Covered route',mit:17,ms:9000},direct:{label:'Direct route',mit:0,ms:4500},scan:{label:'Scan & cross',mit:26,ms:7500}};
// Optional balance/design experiment. New runs alone get v2 scenarios;
// persisted in-progress runs retain exact previous timings and rules.
const salvageContext={decode:'Housing is at 0 V and its pins are seated. The indicator repeatedly flashes three short pulses and two long.',isolate:'Meter reads 9–38 V, the shield is warm and both mechanical tabs are free.',lift:'Meter is silent, the indicator is dark and the retaining spring is unloaded. One physical catch remains.'};
const trialContext={stabilise:'Sender identity repeats unchanged; frequency offsets grow every cycle; no foreign link is holding the relay.',decode:'Frequency and voltage are steady; response checksum repeats incorrectly and the request identity changes.',break:'Frequency and identity both pass their checks. A separate simulated lock still holds the exchange open.'};
const salvageChoiceInfo={decode:{label:'Read access pattern',effect:'Logic-latched casing: recover one component. Wrong diagnosis: hull damage, no component.'},isolate:{label:'Ground the actuator',effect:'Residual power: recover one component. Wrong diagnosis: hull damage, no component.'},lift:{label:'Release mechanical catches',effect:'Unpowered physical hold: recover one component. Wrong diagnosis: hull damage, no component.'},bypass:{label:'Bypass',effect:'No component; no hull loss. 2 seconds.'}};
const trialChoiceInfo={stabilise:{label:'Tune the carrier',effect:'Repeated drifting signal: +235 points, −3 hull when correct.'},decode:{label:'Rebuild identity packet',effect:'Incorrect handshake: +235 points, −3 hull when correct.'},break:{label:'Interrupt the linked circuit',effect:'External hold: +235 points, −3 hull when correct.'}};
// A direct, sheltered or interference-dominated leg has different safe choices.
// Added environmental load 14 makes the displayed relative route risks tangible;
// no wallet, reward, scan count, base travel deadline or time/cost rule changes.
const convoyHazards=[
 {name:'Open lane',clue:'The main passage is clear; nearby narrow service lanes have unstable sidewalls.',mit:{covered:6,direct:20,scan:16}},
 {name:'Debris ridge',clue:'Loose panels drift across the open crossing. A sheltered bend runs behind the broken gantry.',mit:{covered:25,direct:4,scan:15}},
 {name:'Interference pocket',clue:'Visibility is good but the beacon signatures fluctuate; both paths have blind patches.',mit:{covered:7,direct:9,scan:27}}
];
const stageHash=r=>[...String(r.id)+'|'+r.started+'|'+r.index+'|context-v2'].reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
const nextExpected=r=>r.kind==='salvage'?protocols[r.ruleVersion===2?stageHash(r)%3:(r.seed+r.index)%3]:r.kind==='trial'?trialProtocols[r.ruleVersion===2?stageHash(r)%3:(r.seed+r.index)%3]:null;
const hazard=r=>r.ruleVersion===2?convoyHazards[(r.seed+r.index)%3]:null;
function exposureFor(r,choice){const e=escorts.find(e=>e.id===r.escort),route=routes.find(x=>x.id===r.id),o=options[choice],h=hazard(r);return Math.max(0,route.rating[r.index]+(h?14:0)-e.mitigation-(h?h.mit[choice]:o.mit)+Math.ceil((100-r.security)/20));}
function choiceDetails(r){if(!r||r.phase!=='choose'||r.ruleVersion!==2)return null;
 if(r.kind==='salvage')return Object.fromEntries(Object.entries(salvageChoiceInfo).map(([k,q])=>[k,{...q,effect:k==='bypass'?q.effect:q.effect+' Incorrect: −'+(16+r.tier*2)+' hull. 4 seconds.'}]));
 if(r.kind==='trial')return Object.fromEntries(Object.entries(trialChoiceInfo).map(([k,q])=>[k,{...q,effect:q.effect+' Otherwise +110 points, −'+(r.tier>=3?25:18)+' hull. 4 seconds.'}]));
 if(r.kind==='convoy')return Object.fromEntries(Object.entries(options).map(([k,o])=>{const exposure=exposureFor(r,k),e=escorts.find(e=>e.id===r.escort);return[k,{label:o.label,effect:'−'+Math.ceil(.8*exposure)+' cargo · −'+exposure+' security · '+Math.round(o.ms*e.speed/100)/10+'s'+(k==='scan'?' · consumes 1 scan':'')}];}));
 return null;
}
const known=(s,id)=>s.discovered?.includes(id)||s.objectives?.includes(id);
const cleared=(s,id)=>!!(s.sites?.[id]?.cleared||s.objectives?.includes(id));
const district=(cfg,id)=>cfg.districts.find(d=>d.id===id);
const eligibleRoute=(s,cfg,r)=>s.hq>=r.minHQ&&r.stops.every(id=>district(cfg,id)&&known(s,id))&&(!r.emp||s.owned?.includes(r.emp));
function trialCycle(x,t){let w=week(t);if(x.trial.week!==w)x.trial={week:w,bracket:0,attempts:{},best:0};}
function get(s){return s.sector2?.v===1?s.sector2:fresh();}
function tNow(s,t){return Math.max(t,get(s).clock||0);}
const paid=(x,key)=>!!x.claims[key];
function settle(x,t){
 const r=x.run;if(!r)return;
 if(r.pending&&r.pending.at<=t){const p=r.pending;r.pending=null;
  if(r.deadline&&p.at>r.deadline){r.phase='failed';return;}
  if(r.kind==='salvage'){if(p.choice!=='bypass'&&p.choice===r.expected)r.found.push(modules[r.index]);else if(p.choice!=='bypass')r.hull=Math.max(0,r.hull-(16+r.tier*2));r.index++;r.phase=r.hull<=0?'failed':r.index===3?'extract':'choose';}
  if(r.kind==='convoy'){r.cargo-=Math.ceil(.8*p.exposure);r.security=Math.max(0,r.security-p.exposure);r.index++;r.phase=r.cargo<35?'failed':r.index===3?'complete':'choose';}
  if(r.kind==='trial'){r.points+=p.choice===r.expected?235:110;r.hull=Math.max(0,r.hull-(p.choice===r.expected?3:r.tier>=3?25:18));r.index++;if(r.index===3){r.score=Math.max(0,Math.min(1000,r.points+2*r.hull+Math.min(100,Math.floor((r.deadline-p.at)/1000)*2)));r.phase='complete';}else r.phase='choose';}
  if(r.phase==='choose')r.expected=nextExpected(r);
 }
 if(r.phase==='return'&&t>=r.returnAt)r.phase='complete';
 if(r.deadline&&t>r.deadline&&['choose','waiting'].includes(r.phase))r.phase='failed';
}
function prepView(s,cfg,t){const x=clone(get(s));trialCycle(x,t);settle(x,t);return {...x,hq:s.hq,fieldParts:clone(s.shipWorkshop?.parts??{}),wallet:clone(s.resources),virusStock:clone(s.virusTraining?.stock??[]),targets:calibrationTargets,labInfo:labs.map(l=>({name:l.name,tiers:l.tiers})),sites:salvageSites(cfg).filter(id=>known(s,id)||cleared(s,id)).map(id=>district(cfg,id)).filter(Boolean).map(d=>({id:d.id,name:d.name,u:d.u,v:d.v,tier:economicTier(d),encounterTier:d.tier??1,eligible:cleared(s,d.id)&&!d.future,paid:paid(x,'salvage:'+day(t)+':'+d.id),cost:ratio(economicTier(d),.10)})),routes:routes.map(r=>{const charted=r.stops.every(id=>known(s,id)||cleared(s,id));return charted?{...r,charted:true,waypoints:r.stops.map(id=>district(cfg,id)).filter(Boolean).map(d=>({id:d.id,name:d.name,u:d.u,v:d.v})),eligible:eligibleRoute(s,cfg,r),requirement:s.hq<r.minHQ?'Requires HQ '+r.minHQ:r.emp&&!s.owned?.includes(r.emp)?'Recover the required route-protection EMP on the campaign map.':'',paid:paid(x,'convoy:'+day(t)+':'+r.id),cost:ratio(r.minHQ,.08)}:{id:null,name:'Uncharted convoy route',charted:false,minHQ:r.minHQ,waypoints:[],eligible:false,paid:false};}),escorts:escorts.map(e=>({...e,eligible:s.hq>=e.hq})),exercises:exercises.map(e=>({...e,eligible:s.hq>=e.minHQ})),day:day(t),week:week(t),bracket:bracket(s.hq),attempts:x.trial.attempts[day(t)]??0,protocolNames,clue:x.run?.kind==='salvage'?(x.run.ruleVersion===2?salvageContext:clues)[x.run.expected]:x.run?.kind==='trial'?(x.run.ruleVersion===2?trialContext:trialClues)[x.run.expected]:x.run?.kind==='convoy'&&x.run.phase==='choose'&&hazard(x.run)?hazard(x.run).name+' · '+hazard(x.run).clue:null,choiceDetails:choiceDetails(x.run),choices:options,now:t};}
export const sector2View=(s,cfg,t)=>prepView(s,cfg,tNow(s,t));
const seed=(id,t)=>[...id+day(t)].reduce((a,c)=>a+c.charCodeAt(0),0)%3;
const masteryCosts=r=>entries([30,38,14,6].map(n=>Math.round(n*1.7**r)));
function mark(x,key,t){x.claims[key]=t;}
export function sector2Action(s,cfg,t,req={}){
 t=tNow(s,t);if(!Number.isFinite(t)||!req||typeof req!=='object'||!s.resources)return no('Sector unavailable');
 const x=clone(get(s));trialCycle(x,t);settle(x,t);x.clock=t;
 // Only current-period receipt keys needed; ongoing runs keep their immutable key.
 for(const [k,v] of Object.entries(x.claims))if(v<t-45*DAY&&k!==x.run?.receipt)delete x.claims[k];
 const finish=()=>{s.sector2=x;return ok({view:prepView(s,cfg,t)});};
 const money=(p)=>credit(s.resources,p);
 const operation=key=>recordSector3Operation(s,'sector2:'+key,t);
 const a=req.action;
 if(a==='calibrate'){
  const l=req.lab,i=req.tier,q=req.target;
  if(![l,i,q].every(n=>Number.isSafeInteger(n)&&n>=0&&n<3)||s.hq<labs[l].tiers[i][1])return no('Tier not unlocked');
  const key='cal:'+day(t)+':'+l+':'+q, scored=!paid(x,key)&&req.practice!==true;
  if(scored){
   const training=s.virusTraining,n=training?.stock?.[l]?.[i];
   if(!(n>0))return no('Train a virus first');
   const match=l===q;if(!money(ratio(Math.min(3,s.hq),match?.08:.03)))return no('Wallet unavailable');
   // As with launchVirus and HQ retaliation, removing units must remove their
   // proportional share of the aggregate wounds. A zero reserve has no wounds.
   if(Array.isArray(training.wounds?.[l]))training.wounds[l][i]=n===1?0:(training.wounds[l][i]??0)*(n-1)/n;
   --training.stock[l][i];x.mastery[l].xp+=match?20:8;mark(x,key,t);operation(key);
  }
  x.lastCal={score:Math.min(100,(l===q?72:45)+8*i+4*x.mastery[l].rank),scored};return finish();
 }
 if(a==='mastery-start'){
  const l=req.lab,m=x.mastery[l];if(!m||x.masteryJob||m.rank>=3||m.xp<[20,45,80][m.rank]||s.hq<[1,4,7][m.rank])return no('Mastery requirements not met');
  const cost=masteryCosts(m.rank);if(!debit(s.resources,cost))return no('Not enough supplies');x.masteryJob={lab:l,end:t+[5,15,30][m.rank]*60000};return finish();
 }
 if(a==='mastery-collect'){const j=x.masteryJob;if(!j||t<j.end)return no('Mastery not ready');if(!money(entries([24,24,12,5].map(n=>Math.round(n*(1+.3*(x.mastery[j.lab].rank+1)))))))return no('Wallet unavailable');++x.mastery[j.lab].rank;x.masteryJob=null;return finish();}
 if(a==='start'){
  if(x.run&&!['claimed','failed'].includes(x.run.phase))return no('Finish or recall the current activity');
  const kind=req.kind,id=req.id;
  if(!['salvage','convoy','trial'].includes(kind))return no('Unknown activity');
  let r={kind,id,index:0,hull:100,phase:'choose',started:t,seed:seed(id,t),ruleVersion:2};
  if(kind==='salvage'){const d=district(cfg,id);if(!salvageSites(cfg).includes(id)||!d||d.future||!cleared(s,id))return no('Clear this Citadel first');
   r.tier=d.tier??1;r.rewardTier=economicTier(d);r.receipt='salvage:'+day(t)+':'+id;r.practice=paid(x,r.receipt)||req.practice===true;r.found=[];r.expected=nextExpected(r);
   if(!r.practice&&!debit(s.resources,ratio(r.rewardTier,.1)))return no('Not enough supplies');
  }
  if(kind==='convoy'){const route=routes.find(q=>q.id===id),e=escorts.find(q=>q.id===req.escort);
   if(!route||!eligibleRoute(s,cfg,route)||!e||e.hq>s.hq)return no('Route or escort locked');
   r.receipt='convoy:'+day(t)+':'+id;r.practice=paid(x,r.receipt)||req.practice===true;r.tier=route.minHQ;r.escort=e.id;r.security=100;r.cargo=100;r.scans=2;r.deadline=t+75000;
   if(!r.practice&&!debit(s.resources,ratio(r.tier,.08)))return no('Not enough supplies');
  }
  if(kind==='trial'){const e=exercises.find(q=>q.id===id);if(!e||s.hq<e.minHQ)return no('Exercise locked');r.tier=bracket(s.hq);r.expected=nextExpected(r);r.points=0;r.deadline=t+60000;r.practice=req.practice===true||(x.trial.attempts[day(t)]??0)>=3||!!(x.trial.bracket&&x.trial.bracket!==r.tier);
   if(!r.practice){x.trial.bracket=r.tier;x.trial.attempts[day(t)]=(x.trial.attempts[day(t)]??0)+1;r.operationReceipt='trial-run:'+day(t)+':'+x.trial.attempts[day(t)];}
  }
  x.run=r;return finish();
 }
 const r=x.run;
 if(a==='recall'){if(!r||['claimed','complete','failed'].includes(r.phase))return no('No active expedition');r.phase='failed';r.pending=null;return finish();}
 if(a==='choose'){
  if(!r||r.phase!=='choose')return no('Wait for the current action');
  const choice=req.choice;
  if(r.kind==='salvage'&&[...protocols,'bypass'].includes(choice))r.pending={choice,at:t+(choice==='bypass'?2000:4000)};
  else if(r.kind==='trial'&&trialProtocols.includes(choice))r.pending={choice,at:t+4000};
  else if(r.kind==='convoy'&&options[choice]){if(choice==='scan'&&r.scans<=0)return no('Scans exhausted');if(choice==='scan')--r.scans;const e=escorts.find(e=>e.id===r.escort),route=routes.find(x=>x.id===r.id),o=options[choice];r.pending={choice,at:t+Math.round(o.ms*e.speed),exposure:exposureFor(r,choice)};}
  else return no('Unknown choice');
  r.phase='waiting';return finish();
 }
 if(a==='extract'){if(!r||r.kind!=='salvage'||!['choose','extract'].includes(r.phase)||!r.found.length)return no('Recover a component first');r.phase='return';r.returnAt=t+4500;return finish();}
 if(a==='claim'){
  if(!r||r.phase!=='complete')return no('Activity not complete');
  if(!r.practice){
   if(r.kind==='trial'){if(x.trial.week===week(r.started)&&x.trial.bracket===r.tier){x.trial.best=Math.max(x.trial.best,r.score);const receipt=r.operationReceipt??'trial-run:'+day(r.started)+':'+Math.max(1,x.trial.attempts[day(r.started)]??1);operation(receipt);}}
   else if(!paid(x,r.receipt)){
    if(r.kind==='salvage'){if(!money(ratio(r.rewardTier??r.tier,r.found.length/3*.42*(.75+.25*r.hull/100))))return no('Wallet unavailable');s.shipWorkshop??={};s.shipWorkshop.parts??={};for(const id of r.found){const part={'relay-lens':'lens','shield-coupler':'coupler','flight-recorder':'recorder'}[id];s.shipWorkshop.parts[part]=Math.min(20,Math.max(0,Number(s.shipWorkshop.parts[part])||0)+1);}}
    if(r.kind==='convoy'&&!money(ratio(r.tier,.6*r.cargo/100*escorts.find(e=>e.id===r.escort).mult)))return no('Wallet unavailable');
    mark(x,r.receipt,t);operation(r.receipt);
   }
  }
  r.phase='claimed';return finish();
 }
 if(a==='trial-cache'){let i=req.tier;if(!Number.isSafeInteger(i)||i<0||i>2||x.trial.best<[430,630,830][i])return no('Milestone not reached');let key='trial:'+week(t)+':'+i;if(paid(x,key))return no('Already claimed');const reward=ratio([2,5,8][Math.max(1,x.trial.bracket)-1],[.12,.18,.25][i]);if(i===2)reward['Prism Cores']=1;if(!money(reward))return no('Wallet unavailable');mark(x,key,t);return finish();}
 return no('Unknown sector action');
}
