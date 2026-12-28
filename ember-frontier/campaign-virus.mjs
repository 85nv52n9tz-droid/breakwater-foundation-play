// Fictional gameplay: calibrated persistent virus contact rules, authoritative campaign adapter.
import {labs, initial,economyRestore,economyQuote,economyRush,collect,economyResourceKeys} from '../virus-training.mjs?rev=release-v20';
import {garrisonProfile} from './garrison-profile.mjs';
const statBase=[{atk:15,def:9,hp:70},{atk:17,def:18,hp:50},{atk:23,def:9,hp:46}];
const family=['Glass Worm','Bastion Trojan','Relay Rootkit'],enemy=['Shard Wraith','Obsidian Sentinel','Null Relay'];
const tierScale=[1,1.35,1.8],front=[1.65,1,.75];
const adv=(a,b)=>((a+1)%3===b)?1.35:((b+1)%3===a)?.8:1;
const prefer=(a,b)=>((a+1)%3===b)?1.6:((b+1)%3===a)?.8:1;
const nOf=g=>g.n,alive=a=>a.filter(g=>g.n>0),count=a=>a.reduce((n,g)=>n+g.n,0);
const copy=a=>a.map(g=>({...g}));
const create=(f,t,n)=>({f,t,n,wound:0});
function stats(f,t){const s=statBase[f],m=tierScale[t];return {atk:Math.round(s.atk*m),def:Math.round(s.def*m),hp:Math.round(s.hp*m)};}
const ehp=g=>{const s=stats(g.f,g.t);return s.hp*(1+s.def/30);};
export const promotionWound=(family,from,to,wound)=>wound*ehp({f:family,t:to})/ehp({f:family,t:from});
const pct=(b,k)=>Math.max(0,Math.min(95,Number(b?.[k])||0));
const attackFactor=(b,heart)=>(100+pct(b,'packet-pressure')+(heart?pct(b,'nova-array'):0))/100;
const defenseFactor=b=>((100+pct(b,'capacitor-bank'))/(100-pct(b,'counterpulse'))*(100+pct(b,'hull-reserve'))/(100-pct(b,'hard-shell')))**.5;
function allocateWave(a,n){
 const cap=Math.min(n,count(a)),out=a.map(g=>({...g,n:0,wound:0}));
 if(cap===0)return out;
 const weight=a.map(g=>g.n*front[g.f]);const w=weight.reduce((x,y)=>x+y,0);
 const fractions=weight.map((v,i)=>Math.min(a[i].n,cap*v/w));let remaining=cap;
 for(let i=0;i<a.length;i++){out[i].n=Math.floor(fractions[i]);remaining-=out[i].n;}
 while(remaining>0){const i=a.map((g,i)=>[i, fractions[i]-out[i].n]).filter(([i,v])=>out[i].n<a[i].n).sort((x,y)=>y[1]-x[1])[0]?.[0];if(i===undefined)break;out[i].n++;remaining--;}
 return out;
}
function damage(att,def,{atk=1,dur=1,scale=1}={}){
 const totals=def.map(()=>0);
 for(const a of alive(att)){
   const w=def.map(d=>d.n*front[d.f]*prefer(a.f,d.f));const denom=w.reduce((x,y)=>x+y,0);
   if(!denom)continue;
   for(let k=0;k<def.length;k++)totals[k]+=a.n*stats(a.f,a.t).atk*atk*scale*(w[k]/denom)*adv(a.f,def[k].f)/dur;
 }
 return totals;
}
function applyDamage(a,dam){const lost=[];for(let i=0;i<a.length;i++){
 const g=a[i],amount=Math.max(0,dam[i]??0),total=g.wound+amount,unit=ehp(g);const n=Math.min(g.n,Math.floor(total/unit+1e-10));g.n-=n;g.wound=g.n?Math.max(0,total-n*unit):0;lost.push({f:g.f,t:g.t,n});
 }return lost;}
function duelRound(a,b,{abonus={},bbonus={},heart=false,aScale=1,bScale=1,engaged=null}={}){
 const wave=engaged==null?b:allocateWave(b,engaged);
 // Full backline not silently hit: defender wave limits targetable casualties each pulse.
 // Damage allocation is based on wave composition, then capped to the engaged units' health.
 const adm=damage(a,wave,{atk:attackFactor(abonus,heart),dur:defenseFactor(bbonus),scale:aScale});
 const cap=adm.map((v,i)=>Math.min(v,Math.max(0,wave[i].n*ehp(b[i])-b[i].wound)));
 const bdm=damage(wave,a,{atk:attackFactor(bbonus,heart),dur:defenseFactor(abonus),scale:bScale});
 const lostA=applyDamage(a,bdm),lostB=applyDamage(b,cap);
 return {lostA,lostB,wave:count(wave)};
}

export const CLASS_COUNTS=[25,50,80,120,180,250,340,450,600,750];
export const MILESTONES=[3,5,7,9,10];
export const AI_NAMES=enemy, PLAYER_NAMES=family;
export const zero=()=>[[0,0,0],[0,0,0],[0,0,0]];
export const validGrid=a=>Array.isArray(a)&&a.length===3&&a.every(r=>Array.isArray(r)&&r.length===3&&r.every(x=>Number.isSafeInteger(x)&&x>=0));
export const techIndex=h=>MILESTONES.filter(x=>x<=h).length;
const step=(c,h)=>Math.min(5,Math.max(0,techIndex(h)-techIndex(c)));
const size=(cls,cycle,heart)=>Math.round(CLASS_COUNTS[cls-1]*1.22**cycle*(heart?1:.3));
const clone=x=>JSON.parse(JSON.stringify(x));
export const groupsCount=count;
export const groupsInfo=(groups,names=enemy)=>groups.map(g=>({name:names[g.f],family:g.f,tier:g.t+1,count:g.n,wound:g.wound}));
export const totalGrid=a=>a.flat().reduce((a,b)=>a+b,0);
export const initVirusTraining=raw=>({...economyRestore(raw),wounds:zero()});
export const initVirusState=()=>({version:1,sites:{},returns:{},flights:{},notices:{},retaliation:{pending:{},receipts:{},virusCarry:zero()}});
const unlock=hq=>labs.map((lab,f)=>({f,t:lab.tiers.reduce((max,x,t)=>x[1]<=hq?t:max,-1)})).filter(x=>x.t>=0);
function roster(hq,n){
 if(n<=0)return [];
 const a=unlock(hq),weights=a.map(x=>[.5,.3,.2][x.f]),den=weights.reduce((x,y)=>x+y,0);
 const raw=weights.map(w=>n*w/den),ns=raw.map(Math.floor);let rem=n-ns.reduce((x,y)=>x+y,0);
 while(rem--){const k=raw.map((v,i)=>[i,v-ns[i]]).sort((x,y)=>y[1]-x[1])[0][0];ns[k]++;}
 return a.map((g,i)=>create(g.f,g.t,ns[i]));
}
function migrate(groups,hq){
 if(!count(groups))return [];
 const totalWound=groups.reduce((n,g)=>n+g.wound/ehp(g),0),next=roster(hq,count(groups)),live=alive(next);
 for(const g of live)g.wound=totalWound/live.length*ehp(g);
 return next;
}
const supplement=(cls,cycle,heart,tech)=>Math.round(size(cls,cycle,heart)*.03*step(cls,tech));
export function ensureGarrison(vc,d,cls,cycle,{hq,cleared=false,disabled=[],legacyDamage=()=>0}){
 if(!cls)return null;
 let s=vc.sites[d.id];
 const priorTech=s?.tech??cls;
 if(!s||s.cycle!==cycle){
  const tech=Math.max(cls,priorTech);
  s={classNumber:cls,cycle,tech,stale:cleared&&techIndex(hq)>techIndex(tech),nodes:{},contested:false};
  for(const id of [d.heartId,...(d.supportIds??[])].filter(Boolean)){
   const heart=id===d.heartId,extra=supplement(cls,cycle,heart,tech),base=size(cls,cycle,heart)+extra,
    frac=Math.max(0,Math.min(1,legacyDamage(id))),remaining=disabled.includes(id)?0:Math.ceil(base*(1-frac));
   s.nodes[id]={id,heart,initial:base,bonus:extra,groups:roster(tech,remaining),shutdown:disabled.includes(id)};
   if(frac>0||disabled.includes(id))s.contested=true;
  }
  vc.sites[d.id]=s;
 }
 return s;
}
export function adaptHQ(vc,newHQ,cleared){
 const reached=MILESTONES.filter(n=>n<=newHQ&&!vc.notices[n]);
 if(!reached.length)return null;
 const affected=[];
 for(const [id,s] of Object.entries(vc.sites))if(cleared(id)&&techIndex(newHQ)>techIndex(s.tech)){s.stale=true;affected.push(id);}
 for(const n of reached)vc.notices[n]=true;
 return {milestones:reached,affected,hq:newHQ};
}
export function rescout(s,hq){
 if(s?.stale){
  const tech=Math.max(s.classNumber,hq);
  for(const n of Object.values(s.nodes)){
   if(n.shutdown)continue;
   n.groups=migrate(n.groups,tech);
   const wanted=supplement(s.classNumber,s.cycle,n.heart,tech);
   if(!s.contested&&wanted>n.bonus){n.groups=roster(tech,count(n.groups)+wanted-n.bonus);n.initial+=wanted-n.bonus;n.bonus=wanted;}
  }
  s.tech=tech;s.stale=false;
 }
 return s;
}
export const rewardTechFactor=s=>s&&s.cycle?1+.03*step(s.classNumber,s.tech):1;
export function garrisonInfo(s,target){
 const n=s?.nodes?.[target];if(!n)return null;
 const p=garrisonProfile(s.classNumber,0,n.heart?'heart':'station');
 return {actual:true,classNumber:s.classNumber,cycle:s.cycle+1,tech:s.tech,stale:s.stale,available:n.initial,remaining:count(n.groups),research:p.research,threat:s.classNumber+s.cycle,groups:groupsInfo(n.groups),integrity:n.initial?Math.max(0,count(n.groups)/n.initial):0};
}
export function selectPayload(training,selection,hq,capacity){
 if(!validGrid(selection)||totalGrid(selection)<1||totalGrid(selection)>capacity)return false;
 for(let f=0;f<3;f++)for(let t=0;t<3;t++){
  const n=selection[f][t];if(n>training.stock[f][t]||(n&&labs[f].tiers[t][1]>hq))return false;
 }
 return true;
}
export function launchVirus(training,s,target,selection,bonus,contactMs){
 const node=s.nodes[target],player=[];
 if(!Array.isArray(training.wounds)||training.wounds.length!==3)training.wounds=zero();
 for(let f=0;f<3;f++)for(let t=0;t<3;t++){
  const n=selection[f][t];if(!n)continue;
  const w=training.wounds[f][t]*n/training.stock[f][t];training.stock[f][t]-=n;training.wounds[f][t]-=w;player.push({f,t,n,wound:w});
 }
 return {classNumber:s.classNumber,cycle:s.cycle,tech:s.tech,heart:node.heart,elapsedMs:0,contactMs,player,ai:copy(node.groups),startingPlayer:copy(player),startingAI:copy(node.groups),bonuses:clone(bonus??{}),pulses:[]};
}
export function advanceVirus(m,s,target,elapsed){
 const node=s.nodes[target];
 while(m.elapsedMs<m.contactMs&&count(m.player)&&count(m.ai)){
  const dt=Math.min(7500,m.contactMs-m.elapsedMs);if(m.elapsedMs+dt>elapsed)break;
  const fraction=dt/7500,before=[count(m.player),count(m.ai)];
  const base=Math.ceil(before[0]*.23),extension=Math.ceil(Math.max(0,before[1]-size(s.classNumber,0,node.heart))/12),cap=Math.min(before[0],base+extension);
  const citizen=garrisonProfile(s.classNumber,0,node.heart?'heart':'station').research.effective,ab={'packet-pressure':citizen.attack,'hard-shell':citizen.defense,'hull-reserve':citizen.health};
  const r=duelRound(m.player,m.ai,{abonus:m.bonuses,bbonus:ab,heart:node.heart,aScale:1.2*fraction,bScale:([.4,.35,.4,.45,.47,.52,.57,.62,.68,.72][s.classNumber-1])*fraction,engaged:cap});
  m.elapsedMs+=dt;
  m.pulses.push({number:m.pulses.length+1,elapsedMs:m.elapsedMs,before,after:[count(m.player),count(m.ai)],playerLoss:r.lostA,aiLoss:r.lostB,activeAI:r.wave});
 }
 node.groups=copy(m.ai);
 if(m.pulses.length&&(m.ai.some(g=>g.wound>0)||count(m.ai)<count(m.startingAI)))s.contested=true;
 return node;
}
export function returnVirus(training,groups){
 for(const g of groups??[]){training.stock[g.f][g.t]+=g.n;training.wounds[g.f][g.t]+=g.wound;}
}
export function addReserved(training,runs,returns){
 const stock=clone(training.stock);
 for(const r of Object.values(runs))for(const g of r.virus?.player??[])stock[g.f][g.t]+=g.n;
 for(const r of Object.values(returns))for(const g of r.groups??[])stock[g.f][g.t]+=g.n;
 return {...training,stock};
}
export function battleVirusInfo(m,s,target){
 const info=garrisonInfo(s,target),stacks=m.startingPlayer.map(g=>{const left=m.player.find(v=>v.f===g.f&&v.t===g.t)?.n??0;return {name:family[g.f],family:g.f,tier:g.t+1,sent:g.n,remaining:left,lost:g.n-left};});
 return {actual:true,virusDeployment:true,virusStacks:stacks,playerLost:count(m.startingPlayer)-count(m.player),aiLost:count(m.startingAI)-count(m.ai),pulses:clone(m.pulses),garrison:{...info,before:groupsInfo(m.startingAI),after:groupsInfo(m.ai)}};
}
export const maxPayload=(base,bonuses)=>Math.floor(base*(1+pct(bonuses,'payload-expansion')/100));
