// One planned replacement or two-slot exchange; both destination and source
// must be docked and fully repaired. The caller owns persistence and view sync.
export function planFleetAssignment({skins,slots,count,slot,shipId,ready=true,launchPending=false,canUse=()=>true,healthy=()=>true,special=()=>false}={}){
 const no=reason=>({ok:false,reason});
 if(!Array.isArray(skins)||!Array.isArray(slots)||!Number.isInteger(count)||count<1||count>skins.length||!Number.isInteger(slot)||slot<0||slot>=count||typeof shipId!=='string'||!shipId)return no('invalid-slot');
 if(!ready||launchPending)return no('fleet-busy');
 if(!canUse(shipId))return no('ship-locked');
 if(special(slot,shipId))return no('special-berth');
 if(slots[slot]||!healthy(slot))return no('destination-not-ready');
 const source=skins.indexOf(shipId);
 if(source===slot)return {ok:true,kind:'unchanged',source,slot,before:skins.slice(),next:skins.slice()};
 if(source>=count)return no('reserved-berth');
 if(slots.some((p,i)=>i!==slot&&p?.ship===shipId))return no('ship-away');
 const next=skins.slice();
 if(source>=0){
  if(slots[source]||!healthy(source))return no('source-not-ready');
  const displaced=skins[slot];
  if(!displaced||!canUse(displaced)||special(source,displaced))return no('special-berth');
  next[source]=displaced;next[slot]=shipId;
  return {ok:true,kind:'swap',source,slot,before:skins.slice(),next};
 }
 next[slot]=shipId;return {ok:true,kind:'replace',source:-1,slot,before:skins.slice(),next};
}
export function applyFleetAssignment(plan,skins,persist){
 if(!plan?.ok||!Array.isArray(skins)||skins.length!==plan.next.length||typeof persist!=='function'||!Array.isArray(plan.before)||skins.some((id,i)=>id!==plan.before[i]))return false;
 if(plan.kind==='unchanged')return true;
 // Write the entire assignment once before altering in-memory slots. If a
 // mobile browser rejects the write, leave both old slots intact.
 try{if(persist(plan.next.slice())===false)return false;}catch{return false;}
 for(let i=0;i<skins.length;i++)skins[i]=plan.next[i];return true;
}
