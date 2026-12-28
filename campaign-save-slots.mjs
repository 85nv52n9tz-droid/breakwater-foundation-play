const BACKUP='breakwater:campaign-archive:v1',MIGRATION='breakwater-v103-v2-migrated-v1';
const archiveKey=k=>k==='breakwater-ember22-fresh-start'||k==='breakwater:ember22-pre-reset-archive'||k==='breakwater-compact21-fresh-start'||k==='breakwater:compact21-pre-reset-archive'||k===BACKUP||k==='breakwater-live-preconsolidation-backup-v1'||k===MIGRATION;
export function campaignKeys(storage){return Array.from({length:storage.length},(_,i)=>storage.key(i)).filter(k=>typeof k==='string'&&/^(vice|breakwater|foundation)[-:]/i.test(k)&&!archiveKey(k));}
export function collectCampaign(storage){return Object.fromEntries(campaignKeys(storage).map(k=>[k,storage.getItem(k)]));}
export function archiveCampaign(storage){try{return JSON.parse(storage.getItem(BACKUP)??'null')}catch{return null}}
export function swapCampaign(storage,restore=false){
 const now=collectCampaign(storage),previous=archiveCampaign(storage);if(restore&&!previous?.entries)return {ok:false,reason:'No archived campaign'};
 const replacement=restore?previous.entries:{};
 const payload=JSON.stringify({createdAt:Date.now(),entries:now});
 try{storage.setItem(BACKUP,payload);if(storage.getItem(BACKUP)!==payload)throw Error('backup failed');}
 catch{return {ok:false,reason:'Not enough storage to safely back up your campaign. Nothing changed.'}}
 try{for(const k of Object.keys(now))storage.removeItem(k);for(const [k,v] of Object.entries(replacement))storage.setItem(k,v);storage.setItem(MIGRATION,JSON.stringify({v:1,source:'campaign-slot',at:Date.now()}));}
 catch{try{for(const k of campaignKeys(storage))storage.removeItem(k);for(const [k,v] of Object.entries(now))storage.setItem(k,v);if(previous)storage.setItem(BACKUP,JSON.stringify(previous));}catch{}return {ok:false,reason:'Storage operation failed; previous campaign archived.'}}
 return {ok:true};
}
if(typeof window!=='undefined'){
 window.BreakwaterCampaignSlots=Object.freeze({
 hasArchive:()=>!!archiveCampaign(localStorage)?.entries,
 choose(restore=false){
  const d=document.createElement('dialog');d.style.cssText='color:#f1e2ba;background:#192b2b;border:1px solid #b8a66f;border-radius:10px;padding:20px;max-width:320px;width:90vw;text-align:left';
  const title=document.createElement('h2');title.textContent=restore?'Restore previous campaign?':'Start a new campaign?';const p=document.createElement('p');p.textContent=restore?'Your current campaign will become the archive. Your previous save will become active.':'Start at HQ 1. Your current progress will be archived on this device so you can restore it from Account.'+(archiveCampaign(localStorage)?.entries?' This replaces your previously archived campaign.':'');
  const status=document.createElement('p');status.setAttribute('role','status');const no=document.createElement('button'),yes=document.createElement('button');no.textContent='Cancel';yes.textContent=restore?'Restore campaign':'Start campaign';for(const b of [yes,no])b.style.cssText='padding:12px;margin:5px;color:#f1e2ba;background:#253f39;border:1px solid #a28a52;border-radius:5px';
  no.onclick=()=>{d.close();d.remove()};
  yes.onclick=()=>{yes.disabled=true;const r=swapCampaign(localStorage,restore);if(!r.ok){status.textContent=r.reason;yes.disabled=false;return;}location.replace(location.pathname+'#map');location.reload();};
  d.append(title,p,status,no,yes);document.body.append(d);d.showModal();return true;
 }});
}
