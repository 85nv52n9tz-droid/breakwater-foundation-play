import {branches} from './research-data.mjs?v=1';
export const key='breakwater-foundation:research-v1';
export const stockNames=['Parts','Data','Cells'];
export const nodes=Object.fromEntries(branches.flatMap(b=>b.nodes.map(n=>[n.id,{...n,dependencies:n.parents.map(i=>b.nodes[i].id)}])));
export const initial=()=>({stock:[150,100,10],levels:{},job:null});
const whole=(n,max)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
const cap=n=>Math.min(5,Math.floor((20-n.hq)/2)+1);
const rank=(s,id)=>s.levels[id]||0;
const need=(n,r)=>n.hq+2*r;
const seconds=(n,r)=>Math.min(54000,Math.round((15+6.5*n.hq*n.hq)*2.4**r*(1+.5*(.26+Math.min(.8,r*.16)))));
const price=(n,r)=>n.cost.map(v=>Math.ceil(v*1.75**r));
export function restore(value){
 try{
  const s=JSON.parse(value);
  if(!Array.isArray(s?.stock)||s.stock.length!==3||!s.stock.every(n=>whole(n,1e6))||!s.levels||
     Object.entries(s.levels).some(([id,r])=>!Object.hasOwn(nodes,id)||!whole(r,cap(nodes[id]))))return initial();
  if(s.job!==null){
   const j=s.job;
   if(!j||!Object.hasOwn(nodes,j.id)||!whole(j.start,8e15)||!whole(j.end,8e15)||j.end-j.start!==seconds(nodes[j.id],rank(s,j.id))*1000)return initial();
  }
  return s;
 }catch{return initial()}
}
export function quote(s,id,hq=1){
 if(!Object.hasOwn(nodes,id))return null;
 const n=nodes[id],r=rank(s,id),cost=price(n,r),requires=need(n,r),missing=n.dependencies.filter(p=>!rank(s,p));
 const why=r>=cap(n)?'Maximum rank reached':requires>hq?'Requires HQ '+requires:
  missing.length?'Complete '+missing.map(p=>nodes[p].name).join(', ')+' first':
   s.job?'Research queue occupied':!cost.every((x,i)=>x<=s.stock[i])?'Not enough research supplies':'';
 return {rank:r,cost,requires,time:seconds(n,r),why,enabled:!why};
}
export function begin(s,id,now,hq=1){
 const q=quote(s,id,hq);
 if(!q?.enabled)return false;
 s.stock=s.stock.map((n,i)=>n-q.cost[i]);
 s.job={id,start:now,end:now+q.time*1000};
 return true;
}
export function collect(s,now){
 if(!s.job||s.job.end>now)return null;
 const {id}=s.job; s.levels[id]=rank(s,id)+1;s.job=null;
 return {id,rank:s.levels[id]};
}
