// One bonus snapshot per action. Sources reflect saved appointments and the
// completed cosmetic equip, not previews; ship-specific choices require its HQ gate.
import {bonusesFromLevels,readResearchBonuses,RESEARCH_STORAGE_KEY} from './research-bonuses.mjs?v=active-1';
import {pilotBonusSource} from './pilot-bonuses.mjs?v=active-1&offline-hq-1';
import {cosmeticBonusSource,equippedAppearanceBonusSources} from './cosmetic-bonuses.mjs?v=sidegrades-1';
const shipHQ={'redwing-script':1,'redwing-codex-v1':1,'fleet-cicada':2,'fleet-aster':3,kestrel:4,'fleet-glacier':5,'fleet-tern':7,'fleet-sundial':9,'fleet-atlas':10};
const inactive=new Set(['emergency-recall','shared-grid','mutual-aid','relay-network','alliance-storage','coalition-logistics','bastion-pact']);
const shipNameAliases={'redwing-codex-v1':'redwing-script'};
const source=(kind,data)=>({kind,id:data?.id??null,name:data?.name??'None',bonuses:{...data?.bonuses},...(data?.paired?{paired:true}:{})});
function readLevels(storage){
 try{return JSON.parse((storage??globalThis.localStorage)?.getItem(RESEARCH_STORAGE_KEY)??'null')?.levels??{}}catch{return {}}
}
export function actionBonusSnapshot({storage,levels,hq=1,vip=0,shipId}={}){
 const ranks=levels??readLevels(storage);
 const research=Object.fromEntries(Object.entries(levels?bonusesFromLevels(ranks):readResearchBonuses(storage)).filter(([k])=>!inactive.has(k)));
 const sources=[{kind:'research',id:'collected',name:'Completed research',bonuses:Object.fromEntries(Object.entries(research).filter(([,n])=>n>0)),ranks:{...ranks}}];
 const [district,hangar]=equippedAppearanceBonusSources(storage,vip);
 sources.push(source('hangar',hangar),source('district',district));
 const actual=shipNameAliases[shipId]??shipId,ship=cosmeticBonusSource('ship',actual);
 if(shipId)sources.push(source('ship',ship&&hq>=(shipHQ[ship.id]??Infinity)?ship:{id:shipId,name:ship?.name??shipId,bonuses:{}}));
 const pilot=pilotBonusSource({storage,hq,vip,shipId:actual});sources.push(source('pilot',pilot));
 const totals={...research};
 for(const b of sources.slice(1))for(const [k,v] of Object.entries(b.bonuses))if(Number.isFinite(v)&&v>0)totals[k]=(totals[k]??0)+v;
 return {totals,sources};
}
export const combatKeys=['packet-pressure','nova-array','hard-shell','counterpulse','capacitor-bank','hull-reserve'];
export const citadelClass=id=>({cauter:1,driftgate:1,'rivet-ward':2,'northwest-shards':3,'north-watch':4,'basalt-shear':5,'frostteeth-vault':6,'fallow-array':7,coalglass:8,'runoff-lock':9,'southwest-guard':10})[id]??null;
// A minimum collected combat-research foundation prevents a cosmetic or HQ
// unlock alone from bypassing the campaign. The full equipped score determines
// readiness once that foundation is met. Underpowered sorties may launch, but
// cannot accumulate resistance damage solely by repeatedly retreating.
const baseNeed=[0,0,0,9,14,18,21,25,29,34,39];
export function combatReadiness(snapshot,classNumber,cycle=0,heart=true){
 if(!classNumber||classNumber<1||classNumber>10)return {ready:true,required:0,researchRequired:0,score:0,researchScore:0};
 const research=snapshot?.sources?.find(s=>s.kind==='research')?.bonuses??{},total=snapshot?.totals??{};
 const keys=heart?combatKeys:combatKeys.filter(k=>k!=='nova-array');
 const scoreOf=o=>keys.reduce((a,k)=>a+(Number(o[k])||0),0);
 const score=scoreOf(total),researchScore=scoreOf(research);
 const required=Math.max(0,Math.ceil((baseNeed[classNumber]+cycle*(3+Math.floor(classNumber/3)))*(heart?1:.80)));
 const researchRequired=required===0?0:Math.ceil(required*.65);
 return {ready:score>=required&&researchScore>=researchRequired,score,researchScore,required,researchRequired,classNumber,cycle:cycle+1};
}
