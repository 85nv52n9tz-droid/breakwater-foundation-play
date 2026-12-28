// Proposed design-only Citadel roster. Does not modify the game.
// cycle is completed shutdown count (0 before first clear); displayed rebuild cycle is cycle+1.
export const CLASSES=Object.freeze([
 {class:1,names:['Cauter','Driftgate'],base:24,attack:5,defense:2,health:3},
 {class:2,names:['Rivet Ward'],base:60,attack:7,defense:4,health:5},
 {class:3,names:['Flint Shards'],base:100,attack:9,defense:5,health:7},
 {class:4,names:['Charred Watch'],base:160,attack:11,defense:6,health:9},
 {class:5,names:['Basalt Shear'],base:240,attack:13,defense:7,health:11},
 {class:6,names:['Frostteeth Vault'],base:330,attack:15,defense:8,health:13},
 {class:7,names:['Fallow Array'],base:450,attack:17,defense:9,health:15},
 {class:8,names:['Coalglass'],base:600,attack:19,defense:10,health:17},
 {class:9,names:['Morrow Runoff'],base:780,attack:21,defense:11,health:19},
 {class:10,names:['Gloam Engine'],base:1000,attack:24,defense:12,health:21},
]);
export const VIRUS_TYPES=Object.freeze(['Shard Wraith','Obsidian Sentinel','Null Relay']);
const pattern=[0,1,0,2,0,1,0,2,0,1];
const factor={heart:1,power:.30,uplink:.30,shield:.30,backup:.30,bunker:.30,tower:.30,station:.30};
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
export function allocation(n){
 if(!Number.isSafeInteger(n)||n<0)throw new Error('Invalid garrison count');
 const cycles=Math.floor(n/10),counts=[cycles*5,cycles*3,cycles*2];
 for(const type of pattern.slice(0,n%10))counts[type]++;
 return counts;
}
export function garrisonProfile(classNumber,cycle=0,role='heart'){
 const b=CLASSES[classNumber-1];
 if(!b||!Number.isSafeInteger(cycle)||cycle<0||cycle>60||!Object.hasOwn(factor,role))throw new Error('Invalid Citadel');
 const size=Math.round(b.base*factor[role]*1.22**cycle);
 const base=allocation(size);
 // Existing engine already multiplies output: split integrity modifier into
 // defense/health components for readable reports, NEVER apply these twice.
 const combined={attack:1.16**cycle,defense:1.22**(cycle/2),health:1.22**(cycle/2)};
 const effective=Object.fromEntries(Object.entries(combined).map(([k,m])=>[k,Math.round(((1+b[k]/100)*m-1)*1000)/10]));
 return {classNumber,cycle:cycle+1,threat:classNumber+cycle,role,size,research:{base:{attack:b.attack,defense:b.defense,health:b.health},effective},lootFactor:1.10**cycle,units:VIRUS_TYPES.map((name,i)=>({name,tier:classNumber,count:base[i]}))};
}
export function remaining(profile,totalDamageUnits,damageSoFar){
 if(!Number.isFinite(totalDamageUnits)||totalDamageUnits<=0||!Number.isFinite(damageSoFar))throw new Error('Invalid siege integrity');
 const fraction=clamp((totalDamageUnits-damageSoFar)/totalDamageUnits,0,1);
 const count=Math.max(0,Math.ceil(profile.size*fraction-1e-8));
 const parts=allocation(count);
 return profile.units.map((u,i)=>({...u,count:parts[i]}));
}
