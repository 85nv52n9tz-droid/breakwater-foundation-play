import {garrisonProfile,remaining} from './garrison-profile.mjs';
import {citadelClass,combatReadiness} from '../action-bonuses.mjs';
export const mailId=(r,id)=>'report-'+(r.mailToken??id);
const display=v=>Number.isFinite(v)?Math.max(0,Math.min(100,Math.round(v*10)/10)):null;
export const mailVitals=v=>({shield:display(v?.shield/100),hull:display(v?.hull/100)});
const integrity=(total,damage)=>Number.isFinite(damage)&&total>0?display(100*(total-damage)/total):null;
export function makeMissionMail({r,id,d,outcome,at,cycle=0,endDamage,shipAfter,scoutDamage,scoutTotal,scoutRelay}){
 const type=r.action==='attack'?'battle':r.action;
 const districtName=d?.name??r.districtId,targetName=r.reportSite?.targetName??r.targetId,
  targetRole=r.reportSite?.targetRole??(r.action==='attack'?(r.targetId===d.heartId?'heart':'station'):type),targetClass=citadelClass(r.districtId);
 const report={id:mailId(r,id),type,title:targetName??districtName,at,read:false,starred:false,rev:0,districtId:r.districtId,districtName,targetId:r.targetId,targetName,targetRole,targetClass,shipId:r.shipId,shipName:r.reportSite?.shipName??null,outcome:outcome.type,
  rewards:{base:outcome.supplies??{},bonus:outcome.firstDefeatBonus??{},module:outcome.shipModule??null}};
 if(type==='battle'){
  const total=r.strike?.profile.total,start=r.mailBefore?.damage,finish=endDamage??null;
  const p=targetClass&&total>0?garrisonProfile(targetClass,Math.max(0,Math.min(60,cycle)),targetRole==='heart'?'heart':'station'):null;
  report.battle={contactMs:r.applied??null,targetIntegrity:{before:integrity(total,start),after:integrity(total,finish)},ship:{before:r.mailBefore?.ship??null,after:shipAfter},garrison:p?{classNumber:p.classNumber,cycle:p.cycle,available:p.size,research:p.research,before:Number.isFinite(start)?remaining(p,total,start):null,after:Number.isFinite(finish)?remaining(p,total,finish):null}:null,bonuses:r.bonusSnapshot??null,equipment:r.bonusSnapshot?.sources?.filter(s=>s.kind==='module').flatMap(s=>s.equipment??[])??[],readiness:r.strike?.readiness??null,virusDeployment:false};
  if(r.targetId===d.researchFacility){report.researchFacility=true;if(outcome.researchReward)report.researchReward=outcome.researchReward;}
  if(outcome.virusBattle)report.battle={...report.battle,...outcome.virusBattle,targetIntegrity:{before:display(100*(r.mailBefore?.actualIntegrity??1)),after:display(100*outcome.virusBattle.garrison.integrity)}};
 }
 if(type==='recover')report.recovery={moduleId:outcome.moduleId,obtained:outcome.obtained,crafted:outcome.crafted,fragments:outcome.fragments,fragmentsRequired:outcome.fragmentsRequired,guard:outcome.guard??null,fragmentsEarned:outcome.type==='recovery'?(outcome.fragmentsEarned??(outcome.guard?Math.max(0,outcome.guard.progressAfter-outcome.guard.progressBefore):0)):0,readiness:outcome.readiness??null,ship:{before:r.mailBefore?.ship??null,after:shipAfter}};
 if(type==='gather'){report.gather={workMs:outcome.workMs,multiplier:outcome.multiplier,focus:outcome.focus};report.rewards.base=outcome.baseSupplies??report.rewards.base;report.rewards.bonus=Object.fromEntries(Object.entries(outcome.supplies??{}).map(([k,n])=>[k,n-(report.rewards.base[k]??0)]).filter(([,n])=>n>0));}
 if(type==='scout'){
  const p=targetClass&&scoutTotal>0?garrisonProfile(targetClass,Math.min(60,cycle),'heart'):null;
  const scoutUnits=p?remaining(p,scoutTotal,scoutDamage??0):null;
  const readiness=targetClass?combatReadiness(r.bonusSnapshot,targetClass,cycle,true):null;
  report.scout={districtName,supportCount:d?.supportIds?.length??0,replay:targetClass>=2&&targetClass<=10?r.districtId:null,garrison:p?{classNumber:p.classNumber,cycle:p.cycle,available:p.size,research:p.research,threat:p.threat,before:scoutUnits,after:scoutUnits}:null,readiness:scoutRelay?.readiness??readiness,relayGuard:scoutRelay,relayTargetName:r.reportSite?.relayTargetName??null,challenge:(scoutRelay?.readiness??readiness)?.ready?'Contested':'High'};
  if(outcome.researchFacility){report.scout.body='Human laboratory occupied by AI · fixed guard garrison. Clear the remaining defenders to reclaim it.';report.researchFacility=true;}
  if(outcome.actualGarrison){const g=outcome.actualGarrison;report.scout.garrison={...g,before:g.groups,after:g.groups};report.scout.adapted=!!outcome.adapted;}
 }
 report.claimStatus=Object.keys(report.rewards.base).length||Object.keys(report.rewards.bonus).length||report.rewards.module?'pending':'none';
 return report;
}
