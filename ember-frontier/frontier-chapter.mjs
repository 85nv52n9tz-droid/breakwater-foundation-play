// The two earned westward promotions open only a four-shelf authored route.
export const WEST_STATIC_MODULE='west-static-protection';
export const OSSUARY='ossuary-yard',RUNOFF_RELAY='southwest-run',RUNOFF='runoff-lock',RELIQUARY='southwest-pillar',GLOAM='southwest-guard';
export const OSSUARY_MODULE={id:'ossuary-protection',name:'EMP Module · Ossuary',scope:[],dropChance:1,fragmentsRequired:1};
export const RUNOFF_MODULE={id:'runoff-protection',name:'EMP Module · Runoff',scope:[RUNOFF],fragmentsOnly:true,fragmentsRequired:6};
export const RELIQUARY_MODULE={id:'reliquary-protection',name:'EMP Module · Reliquary',scope:[GLOAM],dropChance:1,fragmentsRequired:1};
export const EXTENSION_MODULES=[OSSUARY_MODULE,RUNOFF_MODULE,RELIQUARY_MODULE];
export const EXTENDED={
 [RUNOFF_RELAY]:{hq:9,requires:['coalglass'],recovery:{id:RUNOFF_MODULE.id,site:'southwest-run-survey',minHQ:9}},
 [RUNOFF]:{hq:9,requires:[RUNOFF_RELAY],survey:RUNOFF_RELAY,moduleId:RUNOFF_MODULE.id},
 [RELIQUARY]:{hq:10,requires:[RUNOFF],recovery:{id:RELIQUARY_MODULE.id,site:'southwest-pillar-survey',first:true,minHQ:10}},
 [GLOAM]:{hq:10,requires:[RELIQUARY],survey:RELIQUARY,moduleId:RELIQUARY_MODULE.id}
};
const all=(s,items)=>items.every(id=>s.objectives.includes(id));
// A real ship workshop milestone turns HQ7 into preparation for Coalglass.
export function fallowPreparationComplete(s){
 const w=s.shipWorkshop??{};
 return Object.entries(w.installed??{}).some(([ship,slots])=>['hull','shield','drive','systems'].some(slot=>(slots?.[slot]??0)>=2&&(w.built?.[ship]?.[slot]??0)>=2));
}
export function canAdvanceFrontierHQ(s){
 const owns=id=>s.owned.includes(id);
 switch(s.hq){
  case 1: return owns('breakwater-protection')&&all(s,['driftgate','cauter']);
  case 2: return all(s,['rivet-ward','northwest-shards','north-watch']);
  case 3: return owns(WEST_STATIC_MODULE);
  case 4: return all(s,['basalt-shear']);
  case 5: return all(s,['basalt-shear','frostteeth-vault']);
  case 6: return all(s,['basalt-shear','frostteeth-vault','fallow-array']);
  case 7: return all(s,['basalt-shear','frostteeth-vault','fallow-array'])&&fallowPreparationComplete(s);
  case 8: return all(s,['coalglass']);
  case 9: return all(s,[RUNOFF]);
  default: return false;
 }
}
export function nextWesternObjective(s,known){
 if(s.hq<9)return {upgrade:9,label:'Coalglass cleared · promote to HQ 9 for the western frontier'};
 if(!s.owned.includes(RUNOFF_MODULE.id))
  return {relay:RUNOFF_RELAY,label:known(RUNOFF_RELAY)?`HQ 9 · recover Runoff EMP fragments (${s.fragments?.[RUNOFF_MODULE.id]??0}/${RUNOFF_MODULE.fragmentsRequired}) at Morrow Runoff Relay`:'HQ 9 · scout west to Morrow Runoff Relay'};
 if(!s.objectives.includes(RUNOFF))
  return {group:[RUNOFF],label:known(RUNOFF)?'HQ 9 · disable the Runoff Lock Heart':'HQ 9 · scout Runoff Lock with Runoff EMP'};
 if(s.hq<10)return {upgrade:10,label:'Runoff Lock cleared · promote to HQ 10'};
 if(!s.owned.includes(RELIQUARY_MODULE.id))
  return {relay:RELIQUARY,label:known(RELIQUARY)?'HQ 10 · recover EMP from Reliquary Pillars Relay':'HQ 10 · scout farther west to Reliquary Pillars'};
 if(!s.objectives.includes(GLOAM))
  return {group:[GLOAM],label:known(GLOAM)?'HQ 10 · disable Gloam Engine Citadel':'HQ 10 · scout Gloam with Reliquary EMP'};
 return {label:'HQ 10 · Gloam secured. The western frontier is charted.'};
}
