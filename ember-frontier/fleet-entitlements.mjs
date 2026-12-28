// Explicit, permanent local ship entitlements. The old assigned-ship save is
// consumed only during migration; current assignments never grant ownership.
import {proposal} from './fleet-catalog-proposal.mjs';
export const STARTER_FLEET=Object.freeze(['redwing-script','fleet-aster','kestrel']);
export const FLEET_ENTITLEMENT_VERSION=1;
export const canonicalShip=id=>id==='redwing-codex-v1'?'redwing-script':id;
const catalog=new Map(proposal.map(row=>[row[0],row]));
const known=id=>catalog.has(canonicalShip(id));
const read=(storage,key)=>{try{return JSON.parse(storage?.getItem(key)??'null');}catch{return null;}};
const asArray=x=>Array.isArray(x)?x:[];
const validIds=xs=>[...new Set(xs.map(canonicalShip).filter(known))];
const progressionGrants=(state,rank)=>proposal.filter(([, ,type,,level])=>((type==='common'||type==='hq')&&Number.isInteger(level)&&state.hq>=level)||(type==='vip'&&Number.isInteger(level)&&level>0&&rank>=level)).map(([id])=>id);
const earnedIds=state=>validIds([...asArray(state.ownedShips),...asArray(state.earnedShips),...asArray(state.shipWorkshop?.earnedShips)]);
export function migrateFleetEntitlements(state,storage,rank=0){
 if(state.fleetEntitlements?.v!==FLEET_ENTITLEMENT_VERSION){
  const assigned=read(storage,'vice-blackout-march-skins-v1'),
    combat=Object.values(state.shipCombat?.ships??{}).map(v=>v?.nameId),
    runs=Object.values(state.runs??{}).map(r=>r?.shipId),
    workshop=state.shipWorkshop??{};
  // Preserve evidence of use/equipment from the old installation, as well as
  // an old explicitly saved default or paid-for module on that ship.
  state.fleetEntitlements={v:FLEET_ENTITLEMENT_VERSION,legacy:validIds([...asArray(assigned),...combat,...runs,workshop.defaultShip,...Object.keys(workshop.built??{}),...Object.keys(workshop.installed??{})]),granted:validIds(STARTER_FLEET)};
 }
 const f=state.fleetEntitlements;
 f.legacy=validIds(asArray(f.legacy));
 f.granted=validIds([...STARTER_FLEET,...asArray(f.granted),...progressionGrants(state,rank),...earnedIds(state)]);
 return f;
}
export function fleetEntitlement(state,id,{rank=0,storage=null}={}){
 id=canonicalShip(id);
 const row=catalog.get(id);if(!row)return {id,unlocked:false,reason:'Unknown ship'};
 const f=state.fleetEntitlements;
 if(STARTER_FLEET.includes(id))return {id,unlocked:true,source:'starter',reason:'Starter fleet'};
 if(asArray(f?.legacy).includes(id))return {id,unlocked:true,source:'legacy',reason:'Previously owned'};
 if(asArray(f?.granted).includes(id)||earnedIds(state).includes(id)||progressionGrants(state,rank).includes(id))return {id,unlocked:true,source:'earned',reason:'Unlocked'};
 // Existing Ashglass appearance explicitly unlocks a special fourth berth.
 // This is a current-use entitlement, not an event ownership grant.
 if(id==='ashglass-sablewing'&&read(storage,'vice-blackout-appearance-v15')?.district==='ashglass')return {id,unlocked:true,source:'special',reason:'Ashglass district berth'};
 return {id,unlocked:false,reason:row[3]};
}
