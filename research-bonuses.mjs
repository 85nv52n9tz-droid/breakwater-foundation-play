// Collected research ranks are the shared, authoritative bonus source.
// Values within a tech's ranks are cumulative; different Roman tiers add.
import {branches} from './research-data.mjs?v=roman-5';
export const RESEARCH_STORAGE_KEY='breakwater-foundation:research-review-v5';
const byId=Object.fromEntries(branches.flatMap(b=>b.nodes.map(n=>[n.id,n])));
export const families=Object.freeze([...new Set(Object.values(byId).map(n=>n.family))]);
export function bonusesFromLevels(levels={}){
 const totals=Object.fromEntries(families.map(key=>[key,0]));
 if(!levels||typeof levels!=='object')return totals;
 for(const [id,rank] of Object.entries(levels)){
  const n=byId[id];if(!n||!Number.isInteger(rank)||rank<1||rank>n.maxRank)continue;
  totals[n.family]+=n.ranks[rank-1];
 }
 return totals;
}
export function readResearchBonuses(storage){
 try{
  const source=storage??globalThis.localStorage,parsed=JSON.parse(source?.getItem(RESEARCH_STORAGE_KEY)??'null');
  return bonusesFromLevels(parsed?.levels);
 }catch{return bonusesFromLevels();}
}
export const pct=(bonuses,key)=>Math.max(0,Math.min(100,Number(bonuses?.[key])||0));
export const reduceBy=(n,p)=>Math.max(0,Math.ceil(n*(1-Math.min(95,Math.max(0,p))/100)-1e-9));
export const increaseBy=(n,p)=>Math.max(0,Math.round(n*(1+Math.max(0,p)/100)));
