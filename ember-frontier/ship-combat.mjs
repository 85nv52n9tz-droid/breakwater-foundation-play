export const PASS_MS=30000,VOLLEY_MS=10000,NODE_VOLLEY_MS=3000,HEART_VOLLEY_MS=5000,TAIL_DELAY_MS=1000,SHOT_MS=840,RETREAT_HULL=500,LAUNCH_SHIELD=1000,REPAIR_RESOURCE='Signal data';
const ranks={cauter:[30,22],driftgate:[45,32],'rivet-ward':[60,42],'northwest-shards':[75,52],'north-watch':[90,63],'basalt-shear':[120,77],'fallow-array':[145,91],'frostteeth-vault':[175,108],coalglass:[205,124],'runoff-lock':[225,132],'southwest-guard':[245,142]};
export const newShip=()=>({shield:10000,hull:10000,repairAt:0});
export const shipReady=s=>s.hull===10000&&s.shield===10000;
export const canLaunch=s=>s.shield>=LAUNCH_SHIELD;
export function siegeProfile(d,id){
 const [seconds,fire]=ranks[d.id]??[30+15*(d.tier??1),30+12*(d.tier??1)],heart=id===d.heartId;
 return {total:1000*(heart?seconds:Math.max(12,Math.round(seconds*.31))),fire:heart?fire:Math.round(fire*.73)};
}
// Same damage rate as the existing contact curve, distributed over 3s volleys.
const nodeFireAt=(ms,fire)=>Math.round(Math.floor(Math.max(0,ms)/NODE_VOLLEY_MS)*NODE_VOLLEY_MS*fire/300);
export function strikePlan(d,id,progress,s){
 const profile=siegeProfile(d,id),left=Math.max(0,profile.total-progress),cap=Math.min(PASS_MS,left);
 const hp=s.shield+Math.max(0,s.hull-RETREAT_HULL);
 const recall=Math.max(VOLLEY_MS,Math.ceil(hp*300/profile.fire/VOLLEY_MS)*VOLLEY_MS);
 const node=id!==d.heartId&&d.supportIds?.includes(id);
 if(node){
  // Retreat on a real scheduled hit, or on completion if contact ends first.
  let ms=cap;
  for(let at=NODE_VOLLEY_MS;at<=cap;at+=NODE_VOLLEY_MS){
   if(nodeFireAt(at,profile.fire)>=hp){ms=at;break;}
  }
  return {profile,left,ms,capped:ms<cap,volleyMs:NODE_VOLLEY_MS,tailDamage:0};
 }
 const volleyMs=id===d.heartId?HEART_VOLLEY_MS:VOLLEY_MS;
 const tailDamage=id===d.heartId?Math.max(1,Math.round(HEART_VOLLEY_MS*profile.fire/1200)):0;
 let ms=Math.min(cap,recall);
 if(tailDamage){
  const vitals={shield:s.shield,hull:s.hull};
  let prev=0;
  for(let t=volleyMs;t<=ms;t+=volleyMs){
   const front=Math.round(t*profile.fire/300);
   takeFire(vitals,front-prev);prev=front;
   if(vitals.hull<=RETREAT_HULL){ms=t;break;}
   if(t+TAIL_DELAY_MS<=ms){
    takeTailFire(vitals,tailDamage);
    if(vitals.hull<=RETREAT_HULL){ms=t+TAIL_DELAY_MS;break;}
   }
  }
 }
 return {profile,left,ms,capped:ms<cap,volleyMs,tailDamage};
}
export const isTailHit=(t,strike)=>Boolean(strike.tailDamage&&t>=strike.volleyMs+TAIL_DELAY_MS&&(t-TAIL_DELAY_MS)%strike.volleyMs===0);
export function takeTailFire(s,n){s.hull=Math.max(RETREAT_HULL,s.hull-n);}
export function applyStrikeFire(v,strike,from,to){
 const cadence=strike.volleyMs??VOLLEY_MS;
 if(cadence===NODE_VOLLEY_MS){
  const stop=Math.min(strike.ms,to);
  if(stop<=from)return false;
  // Keep proportional damage through the stopping instant, without
  // spawning an unscheduled projectile for a fractional final interval.
  const fire=strike.profile.fire;
  const damage=(stop===strike.ms?Math.round(stop*fire/300):nodeFireAt(stop,fire))-nodeFireAt(from,fire);
  if(damage<=0)return false;
  takeFire(v,damage);return true;
 }
 const at=x=>Math.round((x===strike.ms&&!isTailHit(x,strike)?x:Math.floor(x/cadence)*cadence)*strike.profile.fire/300);
 let cursor=from,did=false;
 for(let t=1+Math.floor(from/1000);t<=Math.ceil(to/1000);t++){
  const until=Math.min(to,t*1000),front=at(until)-at(cursor);
  if(front>0){takeFire(v,front);did=true;}
  if(isTailHit(until,strike)){takeTailFire(v,strike.tailDamage);did=true;}
  cursor=until;
 }
 return did;
}

export function takeFire(s,n){const absorbed=Math.min(n,s.shield);s.shield-=absorbed;s.hull=Math.max(RETREAT_HULL,s.hull-(n-absorbed));}
export function repairQuote(s){const shield=Math.ceil((10000-s.shield)/500),hull=Math.ceil((10000-s.hull)/250);return {cost:shield+hull,seconds:shield+2*hull};}
export function repairTicks(s,now,budget){
 if(!s.repairAt||shipReady(s))return 0;
 let spent=0;
 for(;spent<budget&&!shipReady(s);spent++){
  const shield=s.shield<10000,delay=shield?1000:2000;
  if(now-s.repairAt<delay)break;
  s.repairAt+=delay;const k=shield?'shield':'hull';s[k]=Math.min(10000,s[k]+(shield?500:250));
 }
 if(shipReady(s))s.repairAt=0;else if(spent>=budget)s.repairAt=now;
 return spent;
}
export function volleyAt(age,limit,cadence=VOLLEY_MS,visualMs=SHOT_MS){
 if(age<0||limit<=0)return null;
 const next=Math.min(limit,Math.ceil((age+1)/cadence)*cadence);
 const last=age>=limit?limit:(Math.floor(age/cadence)*cadence||-Infinity);
 if(age-last<400)return {impact:age-last};
 const span=Math.min(visualMs,next-Math.max(0,(Math.ceil(next/cadence)-1)*cadence));
 return span>0&&age<next&&age>=next-span?{progress:1-(next-age)/span}:null;
}

// Keep the original support projectile/impact graphics; stop scheduling at
// the last complete 3-second beat. Its already-landed impact may fade out.
export function nodeVolleyAt(age,limit){
 return volleyAt(age,Math.floor(limit/NODE_VOLLEY_MS)*NODE_VOLLEY_MS,NODE_VOLLEY_MS);
}
