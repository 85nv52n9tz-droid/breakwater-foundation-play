// Report-only EMP recovery guard estimates. The campaign's actual fragment or
// EMP result is the source of truth; this module never rolls RNG or changes it.
import {allocation,VIRUS_TYPES} from './garrison-profile.mjs';
const whole=(value,fallback=0)=>Number.isSafeInteger(value)&&value>=0?value:fallback;
const clamp=(x,lo,hi)=>Math.min(hi,Math.max(lo,x));

export function relayGuardProfile(district,module){
 const recovery=district?.recovery;
 if(district?.future||!recovery?.id||!recovery.site||module?.id!==recovery.id)return null;
 const hqRequired=clamp(Math.max(whole(district.minHQ,1),whole(recovery.minHQ,1)),1,30);
 const guaranteed=module.fragmentsOnly!==true&&(recovery.first===true||module.dropChance===1);
 const fragmentsRequired=guaranteed?1:clamp(whole(module.fragmentsRequired,4),1,64);
 const classNumber=clamp(hqRequired,1,10);
 const available=Math.round(7*hqRequired**1.7)+2*fragmentsRequired;
 return {moduleId:recovery.id,siteId:recovery.site,hqRequired,classNumber,fragmentsRequired,guaranteed,available};
}

export function relayGuardState(profile,{fragments=0,obtained=false}={}){
 if(!profile)return null;
 const {fragmentsRequired,available,classNumber}=profile;
 // A completed EMP clears the guard even when it dropped early or its fragment
 // counter was reset to zero. Unowned relays retain guards at all valid counts.
 const progress=obtained===true?fragmentsRequired:clamp(whole(fragments),0,fragmentsRequired-1);
 const total=Math.ceil(available*(fragmentsRequired-progress)/fragmentsRequired);
 const counts=allocation(total);
 return {total,progress,units:VIRUS_TYPES.map((name,i)=>({name,tier:classNumber,count:counts[i]}))};
}

export function relayGuardAttempt(district,module,{fragmentsBefore=0,fragmentsAfter,obtained=false}={}){
 const profile=relayGuardProfile(district,module);if(!profile)return null;
 if(obtained!==true&&!Number.isSafeInteger(fragmentsAfter))return null;
 const before=relayGuardState(profile,{fragments:fragmentsBefore});
 const after=relayGuardState(profile,{fragments:fragmentsAfter,obtained:obtained===true});
 if(after.progress<=before.progress)return null; // No completed, advancing recovery.
 return {...profile,before:before.units,after:after.units,totalBefore:before.total,totalAfter:after.total,
  neutralized:before.total-after.total,progressBefore:before.progress,progressAfter:after.progress,virusDeployment:false};
}

export function relayGuardReadiness(profile,snapshot){
 if(!profile)return {ready:true,required:0,researchRequired:0,score:0,researchScore:0};
 const keys=['packet-pressure','hard-shell','counterpulse','capacitor-bank','hull-reserve'];
 const raw=snapshot?.sources?.find(x=>x.kind==='research')?.bonuses??{},active=snapshot?.totals??{};
 const required=Math.max(0,(profile.hqRequired-1)*3),researchRequired=Math.ceil(required*.6);
 const total=b=>keys.reduce((n,k)=>n+(Number(b[k])||0),0);
 const score=total(active),researchScore=total(raw);
 return {ready:score>=required&&researchScore>=researchRequired,required,researchRequired,score,researchScore};
}
