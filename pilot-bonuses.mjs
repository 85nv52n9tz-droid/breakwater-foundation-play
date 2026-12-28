// Authoritative Flight Division abilities. The unimplemented dossier language is
// kept for preview, but never emitted as a gameplay modifier.
export const PILOT_STORAGE_KEY='breakwater:active-pilot:v1';
const def=(name,gate,ship,bonuses,paired,future=[])=>Object.freeze({name,gate:Object.freeze(gate),ship,bonuses:Object.freeze(bonuses),paired:Object.freeze(paired),future:Object.freeze(future)});
export const PILOTS=Object.freeze({
 breaker:def('Rafe Vale',{hq:1},'redwing-script',{'packet-pressure':14,'first-capture-loot':6},{'packet-pressure':2}),
 salvager:def('Mara Venn',{hq:3},'fleet-aster',{'cargo-compression':28,'relay-handoff':12},{'cargo-compression':3}),
 'ghost-runner':def('Juno Kade',{hq:5},'kestrel',{'lane-signal':32},{'lane-signal':4},['+15% reinforcement travel speed']),
 seer:def('Iris Sato',{hq:7},'fleet-tern',{},{'lane-signal':5},['+15 pp gear discovery odds','3 s shorter scan cooldown']),
 architect:def('Elian Rook',{hq:10},'fleet-atlas',{'lab-calibration':40,'assembly-tools':15,'hq-production':20},{'capacitor-bank':6}),
 warden:def('Dax Mercer',{vip:3},'fleet-bison',{'packet-pressure':10},{'packet-pressure':2,'capacitor-bank':3},['Prevents loss of 2 payload bots']),
 forger:def('Niko Calder',{vip:6},'fleet-caldera',{'material-planning':15},{'capacitor-bank':6,'cargo-compression':3},['25% equipment discount']),
 custodian:def('Tariq Knox',{vip:10},'kestrel',{},{'capacitor-bank':8,'lane-signal':4},['+30% reinforcement power','+30 s garrison time']),
 broker:def('Vera Sloane',{event:true},'redwing-script',{},{'packet-pressure':6,'cargo-compression':5},['+35% victory credits','+18% assault loot']),
 medic:def('Leah Serrin',{event:true},'ashglass-sablewing',{},{'capacitor-bank':9,'recovery-mesh':6},['+50% supply rewards from special-event chests','25% lower Prism Core costs in special events'])
});
const known=id=>typeof id==='string'&&Object.hasOwn(PILOTS,id);
export function pilotGate(id,{hq=0,vip=0}={}){
 if(!known(id))return {ok:false,reason:'Unknown pilot.'};
 const gate=PILOTS[id].gate;
 if(gate.event)return {ok:false,reason:'Event appointment not unlocked.'}; // no verified event ownership feed
 if(gate.hq&&(!Number.isSafeInteger(hq)||hq<gate.hq))return {ok:false,reason:'Requires HQ '+gate.hq+'.'};
 if(gate.vip&&(!Number.isSafeInteger(vip)||vip<gate.vip))return {ok:false,reason:'Requires VIP '+gate.vip+'.'};
 return {ok:true};
}
export function readPilotAccount(win){
 try{
  const host=win.parent;if(!host||host===win||host.location.origin!==win.location.origin)return {hq:0,vip:0};
  const world=host.document.getElementById('world')?.contentWindow;
  if(!world||world.location.origin!==win.location.origin)return {hq:0,vip:0};
  const safe=n=>{const value=typeof n==='number'||(/^\d+$/.test(n??'')&&typeof n==='string')?Number(n):0;return Number.isSafeInteger(value)&&value>=0?value:0;};
  return {hq:safe(world.FoundationEconomy?.rank?.()),vip:Math.max(safe(world.FoundationEconomy?.weeklyView?.()?.vip?.rank),safe(world.VICE_PROFILE?.vip??host.VICE_PROFILE?.vip))};
 }catch{return {hq:0,vip:0};}
}
function local(storage){return storage??globalThis.localStorage;}
export function readAppointedPilot(storage){
 try{
  const raw=JSON.parse(local(storage)?.getItem(PILOT_STORAGE_KEY)??'null');
  return known(raw?.id)?raw.id:null;
 }catch{return null;}
}
export function appointPilot(id,{storage,hq,vip}={}){
 const check=pilotGate(id,{hq,vip});if(!check.ok)return check;
 try{
  const target=local(storage);
  if(!target)throw Error('No storage');
  target.setItem(PILOT_STORAGE_KEY,JSON.stringify({id}));
  if(readAppointedPilot(target)!==id)throw Error('Write not retained');
  return {ok:true,id,name:PILOTS[id].name};
 }catch{return {ok:false,reason:'Could not save appointment on this device.'};}
}
export function pilotBonusSource({storage,hq,vip,shipId}={}){
 const id=readAppointedPilot(storage);
 if(!id||!pilotGate(id,{hq,vip}).ok)return null;
 const p=PILOTS[id],bonuses={...p.bonuses},result={id,name:p.name,bonuses};
 if(shipId===p.ship){
  for(const [key,pct] of Object.entries(p.paired))bonuses[key]=(bonuses[key]??0)+pct;
  result.paired=true;
 }
 return result;
}
