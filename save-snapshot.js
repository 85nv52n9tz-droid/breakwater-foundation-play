/* Browser-local rollback and schema migration from public Foundation v103.
 * Both legacy source and any genuine V2 campaign stay intact.
 */
(()=>{try{
 const s=window.localStorage,k='breakwater-live-preconsolidation-backup-v1',legacy='vice-clifftops-emp-test-v1',canonical='breakwater-economy-v2-campaign',receipt='breakwater-v103-v2-migrated-v1';
 try{if(s.getItem(k)===null){
  const keys=Array.from({length:s.length},(_,i)=>s.key(i)).filter(k=>/^(vice-|breakwater-|foundation-)/i.test(k)&&k!=='breakwater-live-preconsolidation-backup-v1');
  const entries=Object.fromEntries(keys.map(k=>[k,s.getItem(k)]));
  if(keys.length)s.setItem(k,JSON.stringify({createdAt:Date.now(),entries}));
 }}catch{/* legacy key itself remains the rollback source */}
 if(s.getItem(receipt)!==null)return;
 const old=JSON.parse(s.getItem(legacy)??'null');
 if(!old||old.v!==1||!Number.isInteger(old.hq)||old.hq<1||old.hq>10||!Array.isArray(old.owned)||!Array.isArray(old.objectives)||!Array.isArray(old.discovered)||!old.resources||typeof old.resources!=='object'||Array.isArray(old.resources))return;
 const current=JSON.parse(s.getItem(canonical)??'null');
 const initialWallet={'Signal data':550,'AI salvage':550,Cells:275,'Titanium Alloy':110,'Prism Cores':0};
 // If the preview was opened before this migration patch, allow replacement
 // only of a strict untouched HQ1 runtime generation; any genuine V2 play wins.
 const pristine=current?.v===1&&current.hq===1&&current.seq===0&&Array.isArray(current.owned)&&!current.owned.length&&Array.isArray(current.objectives)&&!current.objectives.length&&!Object.keys(current.runs??{}).length&&Object.keys(current.sites??{}).length===0&&!current.economy?.job&&Object.values(current.economy?.stations??{}).every(v=>v===0)&&Object.entries(initialWallet).every(([key,val])=>current.resources?.[key]===val)&&Object.keys(current.mail??{}).every(key=>key==='report-system-stat-update-v1')&&!current.virusTraining?.job&&!Object.values(current.shipWorkshop?.built??{}).length;
 if(current&&!pristine)return;
 const priorProgress=old.hq>1||old.seq>0||old.owned.length>0||old.objectives.length>0;
 if(!priorProgress)return;
 // Existing ranks grandfather completed station requirements below the old HQ.
 // Preserve every earned resource; only new categories use the published V2 opening value.
 const stations=Object.fromEntries(['signal','salvage','cells','payload'].map(x=>[x,Math.max(0,old.hq-1)]));
 const resources={...initialWallet,...Object.fromEntries(Object.entries(old.resources).filter(([key,v])=>Number.isSafeInteger(v)&&v>=0))};
 const migration={...old,resources,economy:{version:2,stations,job:null},v103Migrated:true};
 // Earlier unpatched V2 startup may have emptied old flight tickets while its
 // canonical save was still pristine. Recover only matching tickets from its
 // browser-local pre-consolidation backup, never overwrite a current ticket.
 const orderKey='vice-blackout-orders-v1';
 let orders=[];try{orders=JSON.parse(s.getItem(orderKey)??'[]')??[]}catch{}
 if(!Array.isArray(orders))orders=[];
 if(!orders.length&&Object.keys(old.runs??{}).length){
  try{const backup=JSON.parse(s.getItem(k)??'null'),tickets=JSON.parse(backup?.entries?.[orderKey]??'[]');
   if(Array.isArray(tickets)){const matching=tickets.filter(j=>j&&!j.resolved&&old.runs?.[j.missionId]?.shipId===j.ship&&old.runs[j.missionId].combatId==='march-'+j.slot);if(matching.length)s.setItem(orderKey,JSON.stringify(matching))}
  }catch{}
 }
 s.setItem(canonical,JSON.stringify(migration));
 s.setItem(receipt,JSON.stringify({v:1,source:legacy,hq:old.hq,migratedAt:Date.now()}));
}catch{/* quota, private mode and denied storage must never block startup */}})();
