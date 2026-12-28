// Owner-only preview relief, not a general grant or a game progression action.
const OWNER_ORIGIN='https://breakwater-foundation-01.publicturtle16.chatgpt.site';
export const REPAIR_SUPPLY_RECEIPT='privateFoundationRepairSupplies1';
export const FIELD_REPAIR_RECEIPT='privateFoundationRepairSupplies2';
const grants=Object.freeze({
 '?repair-supplies=1':{receipt:REPAIR_SUPPLY_RECEIPT,amounts:{'Signal data':120}},
 '?repair-supplies=field-relief-3k':{receipt:FIELD_REPAIR_RECEIPT,amounts:{'Signal data':3000,'AI salvage':300,Cells:150}}
});
function grantFor(frameHref,ownerHref){
 try{
  const frame=new URL(frameHref),owner=new URL(ownerHref);
  return frame.origin===OWNER_ORIGIN&&owner.origin===OWNER_ORIGIN&&owner.pathname==='/'&&owner.hash==='#map'?grants[owner.search]:null;
 }catch{return null;}
}
export function privateRepairSupplyLink(frameHref,ownerHref){return !!grantFor(frameHref,ownerHref);}
export function claimPrivateRepairSupplies(storage,key,frameHref,ownerHref){
 const grant=grantFor(frameHref,ownerHref);if(!storage||!grant)return false;
 try{
  const state=JSON.parse(storage.getItem(key)||'null');
  if(state?.v!==1||!state.resources||typeof state.resources!=='object'||Array.isArray(state.resources)||state[grant.receipt])return false;
  for(const [name,delta] of Object.entries(grant.amounts)){
   const value=state.resources[name]??0;
   if(!Number.isSafeInteger(value)||value<0||value>Number.MAX_SAFE_INTEGER-delta)return false;
   state.resources[name]=value+delta;
  }
  state[grant.receipt]=true;
  storage.setItem(key,JSON.stringify(state));
  const verified=JSON.parse(storage.getItem(key)||'null');
  return verified?.[grant.receipt]===true&&Object.keys(grant.amounts).every(k=>verified.resources?.[k]===state.resources[k]);
 }catch{return false;}
}
