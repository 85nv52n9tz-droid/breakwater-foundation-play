import {formatSurgeEta} from './grid-surge.mjs?rev=13';
const live=new Set(['offline','primed','incoming']);
export function shortHeartName(name){
 const words=String(name||'').trim().split(/\s+/).filter(Boolean);
 return words.slice(0,2).join(' ')||'Grid Heart';
}
export function surgeTimerRows(surges){
 return surges.filter(s=>live.has(s.phase)&&Number.isFinite(s.seconds)).map(s=>({
  key:s.id+':'+s.start, name:shortHeartName(s.name), phase:s.phase, seconds:Math.max(0,s.seconds),
  text:(s.phase==='incoming'?'HQ in ':'Launch in ')+formatSurgeEta(s.seconds)
 })).sort((a,b)=>a.seconds-b.seconds||(a.phase==='incoming'?-1:0)-(b.phase==='incoming'?-1:0)||a.name.localeCompare(b.name)||a.key.localeCompare(b.key));
}
// Insert only on first presentation or on reappearance. Updating a clock
// never moves it ahead of an alert the player is already reading.
export function showMapAlert(rail,node,visible){
 if(visible&&node.hidden)rail.append(node);
 node.hidden=!visible;
}
export function makeSurgeTimerList(rail,doc=document){
 const cache=new Map();
 let before='';
 return frames=>{
  const rows=surgeTimerRows(frames);
  const signature=JSON.stringify(rows);
  if(signature===before)return rows.length;
  before=signature;
  const keep=new Set(rows.map(r=>r.key));
  for(const [key,entry] of cache)if(!keep.has(key)){entry.row.remove();cache.delete(key);}
  for(const r of rows){
   let entry=cache.get(r.key);
   if(!entry){
    const row=doc.createElement('aside'),name=doc.createElement('span'),eta=doc.createElement('span');
    row.className='surge-timer-card';row.setAttribute('aria-live','off');
    name.className='surge-heart';eta.className='clock-text';row.append(name,eta);entry={row,name,eta};cache.set(r.key,entry);
    rail.append(row);
   }
   entry.row.dataset.phase=r.phase;
   if(entry.name.textContent!==r.name){entry.name.textContent=r.name;entry.name.title=r.name;}
   if(entry.eta.textContent!==r.text)entry.eta.textContent=r.text;
  }
  return rows.length;
 };
}
