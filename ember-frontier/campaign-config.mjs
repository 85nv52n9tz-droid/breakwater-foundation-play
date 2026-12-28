import {EXTENDED,OSSUARY,OSSUARY_MODULE,EXTENSION_MODULES,WEST_STATIC_MODULE,canAdvanceFrontierHQ} from './frontier-chapter.mjs?rev=hq10-1-runoff-fragments-1&daytime-batch-v20';
export const starters=['driftgate','cauter','morrow','siltstep','south-recovery','low-sundial'];
export const firstGroup=['rivet-ward','northwest-shards','north-watch'];
export const secondGroup=['basalt-shear','frostteeth-vault','fallow-array'];
export const starterEMP={id:'breakwater-protection',name:'EMP Module · Breakwater',dropChance:1,fragmentsRequired:1};
export const practice=['driftgate','cauter'];
export const lateHeart='coalglass',lateGather='ossuary-yard',lateCore='ossuary-yard-cell-store';
const localSurveys={'kiln-verge':{hq:2,requires:['quartz-switch']},'northwest-vault':{hq:3,requires:['west-static']},'brass-verge':{hq:3,requires:['west-static']}};
export const moduleSpecs=[
 {id:'quartz-protection',name:'EMP Module · Quartz',scope:firstGroup,dropChance:.25,fragmentsRequired:4},
 {id:'west-static-protection',name:'EMP Module · West Static',scope:secondGroup,dropChance:.25,fragmentsRequired:4}
];
export const timing={scout:1350,gather:14500,recover:24000,attack:14500};
const gatherBase={beacon:10500,tower:11500,station:13000,relay:16500,coolant:14800,parts:19200,salvage:20500,cells:17900,bunker:20000,backup:17800,power:17500,uplink:14500,shield:18000};
export function workTime(action,b,d){
 if(action==='recover')return d?.recovery?.first?10500:timing.recover;
 if(action==='gather')return (gatherBase[b.role]??timing.gather)+Math.max(0,(d.gather[b.id].amount-8))*430+Math.max(0,(d.tier??1)-1)*550;
 if(action==='attack'){
  const lv=Math.max(0,(b.lvl??d.tier??1)-1);
  return b.role==='heart'?25000+lv*2600:timing.attack+lv*1250+(b.role==='shield'?3300:b.role==='uplink'?-1300:0);
 }
 return timing[action]??0;
}
const resources={coolant:'Coolant',parts:'Parts',salvage:'Salvage',cells:'Cells',beacon:'Survey data',relay:'Signal data',station:'Signal data',tower:'Survey data',bunker:'Salvage',backup:'Parts',power:'Cells',uplink:'Signal data',shield:'Parts'};
// Tiny stable difference for repeating the same building art at another site.
const siteYieldNudge=id=>Array.from(id).reduce((code,ch)=>Math.imul(code,31)+ch.charCodeAt(0)|0,17)>>>0;
export function campaignConfig(sites,placements){
 const district=sites.filter(d=>d.id!=='hq').map(d=>{
  const bs=placements.filter(b=>b.zone===d.id),heart=bs.find(b=>b.role==='heart'),first=firstGroup.includes(d.id),second=secondGroup.includes(d.id),begin=starters.includes(d.id);
  const white=d.faction==='reclaimed'||d.id==='west-static';
  const recovery=EXTENDED[d.id]?.recovery??(d.id===OSSUARY?{id:OSSUARY_MODULE.id,site:'ossuary-yard-relay',first:true,minHQ:9,entryModule:WEST_STATIC_MODULE}:d.id==='siltstep'?{id:starterEMP.id,site:bs.find(b=>b.role==='relay')?.id,first:true}:d.id==='quartz-switch'?{id:moduleSpecs[0].id,site:bs.find(b=>b.role==='relay')?.id}:d.id==='west-static'?{id:moduleSpecs[1].id,site:bs[0]?.id}:null);
  const late=d.id===lateHeart||d.id===lateGather, side=localSurveys[d.id];
  const reusableRelay=d.id==='quartz-switch'||d.id===OSSUARY;
  const extension=EXTENDED[d.id];
  const adjacent=d.id==='south-glass'||d.id==='west-front'||d.id==='static-runoff'||d.id==='southeast-cache';
  const gatherSites=bs.filter(b=>!heart&&(b.id!==recovery?.site||reusableRelay));
  // Morrow's visual ordering changed to seat both buildings on their pads; preserve original reward ordering.
  if(d.id==='morrow')gatherSites.sort((a,b)=> Number(a.id!=='wash-beacon')-Number(b.id!=='wash-beacon'));
  const gather=Object.fromEntries(gatherSites.map((b,i)=>[b.id,{kind:resources[b.role]??'Materials',amount:8+3*i,yieldNudge:siteYieldNudge(b.id)%3}]));
  return {...d,...(d.id==='morrow'&&bs.some(b=>b.facility)?{researchFacility:'wash-beacon'}:{}),type:heart?'ai':white?'white':'beige',future:!(begin||first||second||recovery||adjacent||late||side||extension),minHQ:extension?extension.hq:side?side.hq:late?8:begin||!heart&&!white?1:second||d.id==='west-static'||adjacent?3:2,
   requires:extension?extension.requires:side?side.requires:late?secondGroup:d.id==='west-static'?firstGroup:second?['west-static']:first?['quartz-switch']:[],
   ...(heart?{heartId:heart.id,supportIds:bs.filter(b=>b.role!=='heart').map(b=>b.id),field:{x:d.u,y:d.v,r:Math.max(26,Math.min(36,d.width*.76))},rebootMs:60000+Math.max(0,(d.tier??1)-1)*25000,boostWindowMs:40000+Math.max(0,(d.tier??1)-1)*12000,boostCooldownMs:150000+Math.max(0,(d.tier??1)-1)*25000,bonusRadius:(d.tier??1)<=3?125:145,moduleId:extension?extension.moduleId:first?moduleSpecs[0].id:second||d.id===lateHeart?moduleSpecs[1].id:null}:{}),
   practice:practice.includes(d.id),requiresSurvey:extension?.survey??(d.id==='west-static'?'west-front':null),reusableRelay,recovery,gather};
 });
 const gathering=district.filter(d=>!d.future&&!EXTENDED[d.id]&&d.type!=='ai'),sources=new Map(placements.map(p=>[p.id,p]));
 const offers=[], fixed=[];
 const intended={
  driftgate:'wash-condensers',                    // Below Driftgate, toward Morrow.
  cauter:'siltstep-atlas-parts',                  // Below Cauter.
  'rivet-ward':'west-front-atlas-relay',          // Directly below Rivet.
  'northwest-shards':'quartz-switch-survey',      // Southeast of Flint Shards.
  [lateHeart]:lateCore
 };
 for(const d of district.filter(d=>d.type==='ai'&&!d.future&&!EXTENDED[d.id])){
  const h=sources.get(d.heartId)??d,candidates=[];
  for(const g of gathering)for(const targetId of Object.keys(g.gather)){
   const p=sources.get(targetId);if(!p)continue;
   const distance=Math.hypot(p.u-h.u,p.v-h.v);
   if(distance>d.bonusRadius)continue;
   candidates.push({heartDistrict:d.id,heartName:d.name,sourceDistrict:g.id,targetId,distance,multiplier:2,
    ...(d.id===lateHeart?{workFactor:.70}:{}),
    ...(d.id===lateHeart&&targetId===lateCore?{coreChance:.25}:{}),
   });
  }
  const designated=intended[d.id];
  const guaranteed=candidates.find(c=>c.targetId===designated);
  if(guaranteed)fixed.push(guaranteed);
  offers.push(...candidates);
 }
 const boosts=[], claimedHearts=new Set(),claimedSites=new Set();
 function claim(next){
  if(claimedHearts.has(next.heartDistrict)||claimedSites.has(next.targetId))return;
  boosts.push(next);claimedHearts.add(next.heartDistrict);claimedSites.add(next.targetId);
 }
 fixed.forEach(claim);
 offers.sort((a,b)=>a.distance-b.distance||a.heartDistrict.localeCompare(b.heartDistrict)||a.targetId.localeCompare(b.targetId)).forEach(claim);
 // Optional Rivet surge uses a spare site after all permanent links are assigned.
 const surge=offers.find(x=>x.heartDistrict==='rivet-ward'&&x.targetId==='hollow-reclaimed-switch'&&!claimedSites.has(x.targetId));
 if(surge)boosts.push({...surge,bonusChance:.25});
 return {storageKey:'vice-clifftops-emp-test-v1',starterIds:starters,maxHQ:10,canAdvanceHQ:canAdvanceFrontierHQ,durationMs:timing,districts:district,modules:[...moduleSpecs,starterEMP,...EXTENSION_MODULES],starterModule:starterEMP.id,
  gatherBoosts:boosts};
}
