/* Self-contained Foundation rules. Names, tiers, costs and base timing are sourced
   from VICE, but no legacy save, dispatch, resource key, or economy is read. */
export const labs = [
  { name:'Glass Worm', bay:'Glass Nursery', part:'nano-cartridge', role:'Assault', stats:[15,9,44], cost:[12,8,0],
    perk:'Swarm Bloom · +15% attack when Glass Worms make up at least half a squad.',
    tiers:[['Glass Worm',1],['Jade Spine',3],['Verdant Cascade',5]] },
  { name:'Bastion Trojan', bay:'Bastion Foundry', part:'hull-module', role:'Garrison', stats:[19,30,73], cost:[16,8,1],
    perk:'Emergency Shell · Absorbs one squad loss for every four Bastion Trojans deployed.',
    tiers:[['Bastion Trojan',5],['Amber Carapace',7],['Obsidian Bastion',9]] },
  { name:'Relay Rootkit', bay:'Relay Spire', part:'relay-module', role:'Infiltration', stats:[27,15,116], cost:[25,18,2],
    perk:'Phase Pierce · +18% attack for Relay Rootkits against network firewalls.',
    tiers:[['Relay Rootkit',10],['Violet Phase',10],['Crown of Null',10]] }
];
export const supplies = ['Parts','Data','Cells'];
export const marks = ['I','II','III'];
export const key = 'breakwater-foundation:virus-labs-v1';
const int=(n,max)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
export const initial=()=>({balance:[75,20,4],stock:[[4,0,0],[0,0,0],[0,0,0]],job:null});
export function restore(value){
  try {
    const s=JSON.parse(value);
    if(s?.balance?.length!==3||!s.balance.every(n=>int(n,1000000))||s?.stock?.length!==3||
      !s.stock.every(a=>a?.length===3&&a.every(n=>int(n,100000))))return initial();
    const j=s.job;
    if(j!==null&&(!j||j.lab!==0||j.tier!==0||!int(j.qty,5)||j.qty===0||!int(j.start,8e15)||
       !int(j.end,8e15)||j.end-j.start!==duration(0,j.qty,0)))return initial();
    return s;
  }catch{return initial()}
}
export const duration=(i,q,t)=>Math.round((42+q*(23+labs[i].tiers[0][1]*2))*[1,1.31,1.68][t]*1000*(1+.57*.22));
export function quote(state,i,t,q){
  const lab=labs[i],tier=lab?.tiers[t];
  if(!tier||!Number.isInteger(q)||q<1||q>5)return null;
  const cost=lab.cost.map(n=>Math.ceil(n*q*[1,1.38,1.85][t]));
  const locked=tier[1]>1;
  return {cost,time:duration(i,q,t),locked,affordable:cost.every((n,k)=>state.balance[k]>=n),
   enabled:!locked&&!state.job&&cost.every((n,k)=>state.balance[k]>=n)};
}
export function start(state,lab,tier,qty,now){
  const q=quote(state,lab,tier,qty);
  if(!q?.enabled)return false;
  state.balance=state.balance.map((x,i)=>x-q.cost[i]);
  state.job={lab,tier,qty,start:now,end:now+q.time};
  return true;
}
export function collect(state,now){
  if(!state.job||now<state.job.end)return 0;
  const {lab,tier,qty}=state.job;
  state.stock[lab][tier]+=qty; state.job=null; return qty;
}
