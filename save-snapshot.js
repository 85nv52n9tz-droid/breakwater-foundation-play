/* Browser-local rollback copy, never uploaded. Preserve keys used by existing game. */
(()=>{try{
 const s=window.localStorage,k='breakwater-live-preconsolidation-backup-v1';
 if(s.getItem(k)!==null)return;
 const keys=Array.from({length:s.length},(_,i)=>s.key(i)).filter(k=>/^(vice-|breakwater-|foundation-)/i.test(k)&&k!=='breakwater-live-preconsolidation-backup-v1');
 const entries=Object.fromEntries(keys.map(k=>[k,s.getItem(k)]));
 if(keys.length)s.setItem(k,JSON.stringify({createdAt:Date.now(),entries}));
}catch{/* quota, private mode and denied storage must never block startup */}})();
