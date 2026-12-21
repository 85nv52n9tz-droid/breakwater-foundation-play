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
export function makeSurgeTimerList(root,doc=document){
 const list=root.querySelector('.surge-timer-list'),cache=new Map();
 let before='',order='';
 return frames=>{
  const rows=surgeTimerRows(frames);
  const signature=JSON.stringify(rows);
  if(signature===before)return rows.length;
  before=signature;root.hidden=!rows.length;
  root.dataset.scroll=String(rows.length>4);
  root.setAttribute('aria-label',rows.length===1?'One active Heart surge':rows.length+' active Heart surges');
  root.style.setProperty('--surge-timer-size',String(Math.min(rows.length,4)));
  const keep=new Set(rows.map(r=>r.key));
  for(const key of cache.keys())if(!keep.has(key))cache.delete(key);
  for(const r of rows){
   let entry=cache.get(r.key);
   if(!entry){
    const row=doc.createElement('li'),name=doc.createElement('span'),eta=doc.createElement('span');
    name.className='surge-heart';eta.className='clock-text';row.append(name,eta);entry={row,name,eta};cache.set(r.key,entry);
   }
   entry.row.dataset.phase=r.phase;
   if(entry.name.textContent!==r.name){entry.name.textContent=r.name;entry.name.title=r.name;}
   if(entry.eta.textContent!==r.text)entry.eta.textContent=r.text;
  }
  const keys=JSON.stringify(rows.map(r=>r.key));
  if(keys!==order){list.replaceChildren(...rows.map(r=>cache.get(r.key).row));order=keys;}
  return rows.length;
 };
}
