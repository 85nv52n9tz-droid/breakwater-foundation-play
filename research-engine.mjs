import {branches} from './research-data.mjs?v=roman-5';
import {pct,reduceBy,RESEARCH_STORAGE_KEY} from './research-bonuses.mjs';
import {actionBonusSnapshot} from './action-bonuses.mjs';
export const key=RESEARCH_STORAGE_KEY;
export const stockNames=['Parts','Data','Research Cells'];
export const nodes=Object.fromEntries(branches.flatMap(b=>b.nodes.map(n=>[n.id,{...n,weight:b.weight,branch:b.id,dependencies:n.requirements.map(p=>({id:b.nodes[p.index].id,rank:p.rank}))}])));
const bases=[0,1,3,6,12,20,30,45,65,90,120,150,180,210,240,300,330,360,400,440,480], timeRanks=[1,1.8,3.5,5,7], costRanks=[1,1.7,2.7,4,5.5];
export const initial=()=>({stock:[150,100,10],levels:{},job:null,lab:null});
const whole=(n,max)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
const rank=(s,id)=>s.levels[id]||0;
export const need=(n,r)=>Math.min(20,n.hq+Math.floor(r/2));
export function rankOffer(id,level){
 const n=nodes[id],r=level-1;
 if(!n||!Number.isInteger(r)||r<0||r>=n.maxRank)return null;
 const time=Math.ceil(bases[n.hq]*timeRanks[r]*n.weight)*60;
 const cost=[25,18,2].map(x=>Math.ceil(x*1.2**(n.hq-1)*costRanks[r]*n.weight-1e-9));
 const val=n.ranks[r],effect=n.effect.endsWith('%')?n.effect.replace('%',val+'%'):n.effect+' '+val;
 const extra=(id==='fleet-command'||id==='repair-dispatch')&&level===2?' · queued dispatch unlocked (future)':'';
 return {level,cost,time,requires:need(n,r),effect:effect+extra};
}
export function researchTimeOffer(s,id,level,hq=1){
 const o=rankOffer(id,level);if(!o)return null;
 const researchTimePct=pct(actionBonusSnapshot({levels:s?.levels??{},hq,vip:Number(globalThis.VICE_PROFILE?.vip??0)}).totals,'lab-calibration');
 return {...o,baseTime:o.time,time:Math.max(1,reduceBy(o.time,researchTimePct)),researchTimePct};
}
export function restore(value){
 try{
  const s=JSON.parse(value);
  if(!Array.isArray(s?.stock)||s.stock.length!==3||!s.stock.every(n=>whole(n,1e7))||!s.levels||
     Object.entries(s.levels).some(([id,r])=>!Object.hasOwn(nodes,id)||!whole(r,nodes[id].maxRank)))return initial();
  if(s.job!==null){
   const j=s.job,o=j&&rankOffer(j.id,rank(s,j.id)+1);
   const discount=j.researchTimePct??0,duration=o&&Math.max(1,reduceBy(o.time,discount))*1000;
   if(!o||!whole(discount,95)||!whole(j.start,8e15)||!whole(j.end,8e15)||!whole(j.rushedMs??0,duration)||j.end-j.start!==duration-(j.rushedMs??0))return initial();
  }
  if(s.lab!==null){const j=s.lab,o=j&&labOffer(j.hq);if(!o||!whole(j.start,8e15)||!whole(j.end,8e15)||j.end-j.start!==o.time*1000-(j.rushedMs??0)||!whole(j.rushedMs??0,o.time*1000))return initial();}
  return s;
 }catch{return initial()}
}
export function quote(s,id,hq=1){
 if(!Object.hasOwn(nodes,id))return null;
 const n=nodes[id],r=rank(s,id),o=researchTimeOffer(s,id,Math.min(n.maxRank,r+1),hq),missing=n.dependencies.filter(p=>rank(s,p.id)<p.rank);
 const why=r>=n.maxRank?'Maximum rank reached':o.requires>hq?'Requires HQ '+o.requires:
  missing.length?'Complete '+missing.map(p=>nodes[p.id].name+' rank '+p.rank).join(', ')+' first':
   s.job?'Research queue occupied':!o.cost.every((x,i)=>x<=s.stock[i])?'Not enough research supplies':'';
 return {...o,rank:r,why,enabled:!why};
}
export function begin(s,id,now,hq=1){
 const q=quote(s,id,hq);
 if(!q?.enabled)return false;
 s.stock=s.stock.map((n,i)=>n-q.cost[i]);s.job={id,start:now,end:now+q.time*1000,...(q.researchTimePct?{researchTimePct:q.researchTimePct}:{})};return true;
}
export function collect(s,now){
 if(!s.job||s.job.end>now)return null;
 const {id}=s.job;s.levels[id]=rank(s,id)+1;s.job=null;return {id,rank:s.levels[id]};
}
// Repeatable demonstration supply operation; independent lab inventory.
export function labOffer(hq){if(!whole(hq,20)||hq<1)return null;return {time:(5+Math.floor((hq-1)*1.5))*60,reward:[35,25,3].map(v=>Math.ceil(v*1.2**(hq-1)))}}
export function claimFacilitySupplies(s,captured){
 if(!captured||s.facilityCaptureClaimed===true)return null;
 const reward=labOffer(1).reward;s.stock=s.stock.map((n,i)=>Math.min(1e7,n+reward[i]));s.facilityCaptureClaimed=true;return reward;
}
export function startLab(s,hq,now){const o=labOffer(hq);if(s.lab||!o)return false;s.lab={hq,start:now,end:now+o.time*1000};return true;}
export function collectLab(s,now){if(!s.lab||s.lab.end>now)return null;const reward=labOffer(s.lab.hq).reward;s.stock=s.stock.map((n,i)=>Math.min(1e7,n+reward[i]));s.lab=null;return reward;}

export function readyResearchBranch(s,now){return s.job&&s.job.end<=now?nodes[s.job.id]?.branch??null:null;}
