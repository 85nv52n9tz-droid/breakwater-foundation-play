export const order=['ops','packets','nano','events','champ','alliance'];
export const titles={ops:'Operations',packets:'Data Units',nano:'Nano Infection',events:'Events',champ:'Championships',alliance:'Alliance'};
export const glyphs={ops:'M2 17 9 10l4 3 8-9 M15 4h6v6 M3 21h18',packets:'M3 7 12 3l9 4-9 4z M3 7v10l9 4 9-4V7 M12 11v10',nano:'M12 2v5m0 10v5M2 12h5m10 0h5 M5 5l4 4m6 6 4 4M5 19l4-4m6-6 4-4 M8 8h8v8H8z',events:'M4 6h16v15H4z M4 10h16M8 3v5m8-5v5 M9 14h6m-3-3v6',champ:'M7 3h10v9a5 5 0 01-10 0z M7 5H3v3a4 4 0 004 4m10-7h4v3a4 4 0 01-4 4m-5 5v4m-5 0h10',alliance:'M3 6 12 3l9 3v6c0 4-4 8-9 10-5-2-9-6-9-10z M8 12l3 3 5-6'};
export const seconds=ms=>{const n=Math.ceil(Math.max(0,Number(ms)||0)/1000);return Math.floor(n/60)+':'+String(n%60).padStart(2,'0');};
const solid=['map','hq','hangar',...order];
export function dockKey(page){return page==='champ'?'events':order.includes(page)?page:page==='map'?'map':'hq';}
export function model({map,lab,fieldSalvage=[],now=Date.now()}={}){
 const safe=n=>Math.max(0,Math.floor(Number(n)||0));
 const units=(lab?.stock??[]).reduce((c,t)=>c+(Array.isArray(t)?t.reduce((a,b)=>a+safe(b),0):0),0);
 const mats=map?.resources??null;
 const assets=mats?['Signal data','AI salvage','Cells','Titanium Alloy','Prism Cores'].map(k=>[k,safe(mats[k])]):null;
 const balance=Array.isArray(lab?.balance)?['Parts','Data','Cells'].map((k,i)=>[k,safe(lab.balance[i])]):null;
 const flights=(map?.flights??[]).filter(row=>row&&typeof row.name==='string').map((r,i)=>({name:r.name,label:String(r.label||'In flight'),time:seconds(r.arrivalAt-now)}));
 return {now,online:!!map,objective:typeof map?.objective==='string'?map.objective:'',assets,balance,units,flights,clears:safe(map?.clears),charted:safe(map?.charted),lab,shipModules:Array.isArray(map?.shipModules)?map.shipModules:[],empModules:Array.isArray(map?.empModules)?map.empModules:[],fieldSalvage:Array.isArray(fieldSalvage)?fieldSalvage:[]};
}
export const escapeText=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function tray(title,body){return '<section class="dock-screen-tray"><h2>'+escapeText(title)+'</h2>'+body+'</section>';}
export const note=text=>'<p class="dock-screen-muted">'+escapeText(text)+'</p>';
export function rows(values){return '<ul class="dock-screen-list">'+values.map(([label,value])=>'<li><span>'+escapeText(label)+'</span><strong>'+escapeText(value)+'</strong></li>').join('')+'</ul>';}
export function link(key,label,route=key){if(!solid.includes(key)||!['map','command','viruses','research','hangar',...order].includes(route))throw Error('Unknown route');
 return '<a class="dock-screen-link" href="#'+route+'"><img src="assets/'+key+'-off.webp" alt=""><span>'+escapeText(label)+'</span></a>';}
export function panel(key,content){
 if(!order.includes(key))throw Error('Unknown dock panel');
 return '<div class="dock-screen-head"><a class="back-key" href="#map" aria-label="Back to map"><img src="pilot/art/pilot-back-inactive.webp" width="44" height="44" alt=""></a><div><small>BREAKWATER / '+String(order.indexOf(key)+4).padStart(2,'0')+'</small><h1>'+titles[key]+'</h1></div><span class="dock-emblem" aria-hidden="true"><img width="66" height="46" src="assets/dock-emblems/'+key+'.webp" alt=""></span></div><div class="dock-screen-stack">'+content+'</div>';
}
