import {fleetEntitlement} from './fleet-entitlements.mjs';
import {proposal} from './fleet-catalog-proposal.mjs';
import {STARTER_SHIP_MODULES,moduleCatalogue} from './citadel-progression.mjs';
import {entries,canAfford,debit} from './economy.mjs';
export const PARTS=['lens','coupler','recorder'];
export const CAUTER_PARTS=Object.freeze({'relay-lens':'lens','shield-coupler':'coupler','flight-recorder':'recorder'});
export const PART_NAMES={lens:'Relay lens',coupler:'Shield coupler',recorder:'Flight recorder'};
export const MODULE_RECIPES=[
 {id:'hull',name:'Armour lattice',slot:'Hull',key:'hard-shell',part:'coupler',hq:1},
 {id:'shield',name:'Field coupler',slot:'Shield',key:'capacitor-bank',part:'coupler',hq:1},
 {id:'drive',name:'Drive regulator',slot:'Drive',key:'lane-signal',part:'recorder',hq:2},
 {id:'systems',name:'Signal processor',slot:'Systems',key:'packet-pressure',part:'lens',hq:3}
];
const norm=id=>id==='redwing-codex-v1'?'redwing-script':id;
const valid=id=>proposal.some(p=>p[0]===norm(id));
const day=t=>Math.floor(t/86400000);
const copy=o=>JSON.parse(JSON.stringify(o));
const ok=o=>({ok:true,...o});
const no=reason=>({ok:false,reason});
export function ensureShipWorkshop(state){
 let w=state.shipWorkshop;if(!w||typeof w!=='object'||Array.isArray(w))w=state.shipWorkshop={};
 w.parts=w.parts&&typeof w.parts==='object'?w.parts:{};
 for(const k of PARTS)w.parts[k]=Number.isSafeInteger(w.parts[k])?Math.min(20,Math.max(0,w.parts[k])):0;
 w.cauterReceipts=w.cauterReceipts&&typeof w.cauterReceipts==='object'&&!Array.isArray(w.cauterReceipts)?w.cauterReceipts:{};
 w.discoveries=w.discoveries&&typeof w.discoveries==='object'?w.discoveries:{};
 w.firstGatherReceipts=w.firstGatherReceipts&&typeof w.firstGatherReceipts==='object'&&!Array.isArray(w.firstGatherReceipts)?w.firstGatherReceipts:{};
 w.installed=w.installed&&typeof w.installed==='object'?w.installed:{};
 w.built=w.built&&typeof w.built==='object'?w.built:{};
 w.defaultShip=valid(w.defaultShip)?norm(w.defaultShip):'redwing-script';
 if(!w.job||!valid(w.job.ship)||!MODULE_RECIPES.some(x=>x.id===w.job.recipe)||!Number.isFinite(w.job.end))w.job=null;
 return w;
}
// Marker inventory records permanent site collection, not spendable stock.
// Migrate once per authored find; at cap defer receipt so a legitimate item isn't lost.
export function importCauterFinds(state,ids,now=Date.now()){
 const w=ensureShipWorkshop(state),imported=[],pending=[];
 for(const id of new Set(Array.isArray(ids)?ids:[])){
  if(!Object.hasOwn(CAUTER_PARTS,id)||Object.hasOwn(w.cauterReceipts,id))continue;
  const part=CAUTER_PARTS[id];
  if(w.parts[part]>=20){pending.push(id);continue;}
  w.parts[part]++;w.cauterReceipts[id]=now;imported.push(id);
 }
 return {ok:true,imported,pending};
}
export function recordWorkshopGather(state,report,now){
 const w=ensureShipWorkshop(state),zone=report.districtId;
 if(typeof zone!=='string'||!zone||w.discoveries[zone]===day(now))return null;
 // One documented find per district/day, deterministic across refresh.
 const ticket='morrow-first-coupler-v1',first=zone==='morrow'&&!Object.hasOwn(w.discoveries,zone)&&!Object.hasOwn(w.firstGatherReceipts,ticket);
 const n=[...zone].reduce((a,c)=>a+c.charCodeAt(0),0)+day(now),part=first?'coupler':PARTS[n%PARTS.length];
 if(w.parts[part]>=20)return null;
 // The starter reward replaces this district's normal drop: no double award.
 // Any pre-existing district ledger is grandfathered and is never replayed.
 w.discoveries[zone]=day(now);w.parts[part]++;
 if(first)w.firstGatherReceipts[ticket]=now;
 return part;
}
function ships(state,config,now){
 const equipped=(config.homeFleet?.()??[]).map(x=>({...x,shipId:norm(x.shipId)}));
 const rank=Number(config.vipRank?.()??state.vip?.rank??0);
 return proposal.map(([id,name,category,requirement,hq])=>{
  const match=equipped.find(x=>x.shipId===id),v=match&&(state.shipCombat?.ships?.[match.id]??(state.shipCombat?.ships&&{shield:10000,hull:10000}));
  const entitlement=config.fleetEntitlementGate===true?fleetEntitlement(state,id,{rank,storage:config.entitlementStorage}):null;
  const unlocked=entitlement?entitlement.unlocked:id==='redwing-script'||((category==='common'||category==='hq')&&state.hq>=hq)||category==='vip'&&hq>0&&rank>=hq||!!match;
  const away=Object.values(state.runs??{}).some(r=>norm(r.shipId)===id)||!!(match&&state.virusCombat?.flights?.[match.id]?.returnAt>now);
  return {id,name,category,requirement,entitlement:entitlement?.reason??null,unlocked,away,equipped:!!match,shield:v?Math.floor(v.shield/100):null,hull:v?Math.floor(v.hull/100):null};
 });
}
function quote(state,w,ship,r){
 const current=w.built[ship]?.[r.id]??0,level=current+1;
 const blueprint=Object.values(STARTER_SHIP_MODULES).find(m=>m.slot===r.slot);
 const cap=blueprint&&Object.hasOwn(state.shipModules??{},blueprint.id)?3:2;
 const cost=entries([40,50,20,8].map(n=>n*level));
 let why=state.hq<r.hq?'HQ '+r.hq+' required':current>=cap?'Maximum; find Citadel blueprint for Mk III':state.hq<level?'HQ '+level+' required':w.job?'Fabricator occupied':w.parts[r.part]<level?'Find '+level+' '+PART_NAMES[r.part]+' parts':!canAfford(state.resources,cost)?'Not enough resources':'';
 return {...r,current,level,cap,cost,partCount:level,durationMs:(2+level*3)*60000,enabled:!why,why};
}
export function shipWorkshopView(state,config,now){
 const w=ensureShipWorkshop(state),catalog=ships(state,config,now),def=catalog.some(s=>s.id===w.defaultShip&&s.unlocked)?w.defaultShip:'redwing-script';
 return {hq:state.hq,defaultShip:def,ships:catalog,parts:copy(w.parts),cauterReceipts:copy(w.cauterReceipts),job:w.job?{...w.job,remainingMs:Math.max(0,w.job.end-now)}:null,blueprints:moduleCatalogue(state.shipModules),built:copy(w.built),installed:copy(w.installed),quotes:Object.fromEntries(catalog.filter(s=>s.unlocked).map(s=>[s.id,MODULE_RECIPES.map(r=>quote(state,w,s.id,r))]))};
}
export function shipWorkshopAction(state,config,now,request){
 const w=ensureShipWorkshop(state),id=norm(request?.ship),ship=ships(state,config,now).find(s=>s.id===id),r=MODULE_RECIPES.find(x=>x.id===request?.recipe);
 if(request?.action==='collect'){
  const j=w.job;if(!j||j.end>now)return no('Module not ready');
  (w.built[j.ship]??={})[j.recipe]=j.level;w.job=null;return ok({collected:j});
 }
 if(!ship?.unlocked)return no('Ship not unlocked');
 if(request.action==='default'){w.defaultShip=id;return ok({defaultShip:id});}
 if(!r)return no('Unknown module');
 if(ship.away)return no('Ship must return before servicing');
 if(request.action==='build'){
  const q=quote(state,w,id,r);if(!q.enabled)return no(q.why);
  if(!debit(state.resources,q.cost))return no('Insufficient supplies');
  w.parts[r.part]-=q.partCount;w.job={ship:id,recipe:r.id,level:q.level,start:now,end:now+q.durationMs};return ok({job:copy(w.job)});
 }
 if(request.action==='equip'){
  const grade=w.built[id]?.[r.id];if(!grade)return no('Build module first');
  (w.installed[id]??={})[r.id]=grade;return ok({grade});
 }
 if(request.action==='remove'){if(w.installed[id])delete w.installed[id][r.id];return ok({});}
 return no('Unknown workshop action');
}
export function shipWorkshopBonuses(state,id,snapshot){
 if(!id||!snapshot?.totals)return snapshot;
 const w=ensureShipWorkshop(state),built=w.built[norm(id)]??{},fitted=w.installed[norm(id)]??{},bonuses={},equipment=[];
 for(const r of MODULE_RECIPES){let grade=Math.min(3,Math.max(0,Math.floor(fitted[r.id]??0)),Math.max(0,Math.floor(built[r.id]??0)));if(grade){bonuses[r.key]=grade*2;equipment.push({id:r.id,name:r.name+" Mk "+grade,slot:r.slot});}}
 if(!Object.keys(bonuses).length)return snapshot;
 const totals={...snapshot.totals};for(const [k,n] of Object.entries(bonuses))totals[k]=(totals[k]??0)+n;
 return {...snapshot,totals,sources:[...(snapshot.sources??[]),{kind:'module',id:norm(id),name:'Fitted ship modules',bonuses,equipment}]};
}
