import {retainedFrames} from './vip-family-frame.mjs?v=4';
// Rendered physical crests and legacy rank names, with no attachment to the old VICE wallet or save.
export const vipRanks=Object.freeze([
 ['Copper Signal','#d9af84'],['Silver Current','#a1cbff'],['Jade Regent','#a9dca5'],
 ['Violet Vector','#d599df'],['Ember Vanguard','#ffad8e'],['Azure Aegis','#82d2e7'],
 ['Rose Sovereign','#edaaac'],['Eclipse Prime','#c7d7ff'],['Solar Ascendant','#ffcd74'],['Prismatic Crown','#f7c57d']
].map((v,i)=>{
 const prefix='assets/vip-lounge/numeral-v5-rank-'+String(i+1).padStart(2,'0');
 return Object.freeze({rank:i+1,name:v[0],ink:v[1],asset:prefix+'.webp',thumbnail:prefix+'-thumb.webp'});
}));
export const vipMapCrest='assets/vip-lounge/family-v4-map.webp';
export const privileges=Object.freeze(['Assault loot','Mining yield','HQ production','March speed']);
function crestFrame(rank){
 const [s,x,y]=retainedFrames[rank]??[1,0,0];
 return [['--vip-crest-scale',s],['--vip-crest-x',x+'%'],['--vip-crest-y',y+'%']];
}
const backArt='pilot/art/pilot-back-inactive.webp';
export function renderVip(){
 return `<div class="vip-head">
  <a class="back-key" href="#map" aria-label="Back to map"><img src="${backArt}" width="44" height="44" alt=""></a>
  <div><small>BREAKWATER</small><h1>VIP Lounge</h1></div>
  <img class="vip-head-crest" src="${vipMapCrest}" width="39" height="39" alt="">
 </div>
 <div class="vip-stack">
  <section class="vip-well vip-rank-area" aria-label="VIP rank gallery">
   <div class="vip-hero">
    <div class="vip-stage" aria-hidden="true"><div class="vip-halo"></div><div data-vip-crest class="vip-crest-slot"></div></div>
    <div class="vip-title" aria-live="polite" aria-atomic="true"><small data-vip-level>VIP 1</small><h2 data-vip-name>${vipRanks[0].name}</h2></div>
   </div>
   <div class="vip-rank-select" role="group" aria-label="Browse VIP ranks">
    ${vipRanks.map(row=>`<button type="button" data-vip-select="${row.rank}" aria-label="VIP ${row.rank}: ${row.name}" aria-pressed="${row.rank===1}"><img src="${row.thumbnail}" width="48" height="48" alt="" decoding="async"></button>`).join('')}
   </div>
  </section>
  <section class="vip-well vip-status"><h2>VIP status</h2><p data-earned-vip>VIP progression is not available while the campaign ledger loads.</p>
<p><small>Earn 10 points from a completed Daily Circuit, 40 from the Weekly Circuit and 25 from each new Heart shutdown reward. No paid advancement.</small></p></section>
  <section class="vip-well vip-privileges"><h2>Rank privileges</h2><ul>${privileges.map(name=>'<li>'+name+'</li>').join('')}</ul><small data-vip-privilege-note>Earned rank does not increase combat damage. Progress is based on real activity receipts.</small></section>
  <section class="vip-well vip-fleet"><h2>VIP March Skins</h2>
    <a class="vip-fleet-link" href="#map" data-vip-fleet><img src="${vipMapCrest}" width="29" height="29" alt=""><span>Browse in Fleet Control</span><b aria-hidden="true">›</b></a>
    <p role="status" data-vip-message></p>
  </section>
 </div>`;
}
export function openVipFleet({doc,world,location,frame}){
 let child,controls,skins;
 try{
  child=world?.contentDocument;
  controls=child?.getElementById('fleet-handle');
  skins=child?.getElementById('fleet-skins');
 }catch{return false;}
 if(!controls||controls.disabled||!skins)return false;
 const input=doc.documentElement.dataset.inputMode;
 location.hash='map';
 frame(()=>frame(()=>{
  // Ignore a newer navigation rather than opening a drawer under a different page.
  if(location.hash!=='#map'||world.contentDocument!==child)return;
  try{
   if(input)child.documentElement.dataset.inputMode=input;
   const childWindow=world.contentWindow;
   if(childWindow?.CustomEvent)childWindow.dispatchEvent(new childWindow.CustomEvent('foundation-cosmetics',{detail:'close'}));
   if(controls.getAttribute('aria-expanded')!=='true')controls.click();
   if(controls.getAttribute('aria-expanded')!=='true')return;
   if(skins.getAttribute('aria-pressed')!=='true')skins.click();
   const category=child.getElementById('fleet-category-vip');
   if(category?.getAttribute('aria-pressed')!=='true')category?.click();
   if(input!=='pointer')category?.focus({preventScroll:true});
  }catch{/* Navigation back to the map already happened. */}
 }));
 return true;
}
export function mountVip(doc=globalThis.document){
 const root=doc?.getElementById('vip');
 if(!root)return;
 root.innerHTML=renderVip();
 // The taller Fleet drawer reaches under the portrait. Keep this map-only
 // shortcut off the drawer rather than stealing its top-left touch area.
 const world=doc.getElementById('world'),entry=doc.getElementById('vip-entry');
 let observer;
 const earnedRank=()=>{try{return world?.contentWindow?.FoundationEconomy?.weeklyView?.()?.vip?.rank??1;}catch{return 1;}};
 const syncRank=()=>{try{const v=world?.contentWindow?.FoundationEconomy?.weeklyView?.()?.vip,p=root.querySelector('[data-earned-vip]');if(v&&p){p.textContent='Rank '+v.rank+' · '+v.points+' points'+(v.next===null?' · Maximum rank':' / '+v.next+' next rank');const n=Math.max(0,v.rank-1),cap=Math.min(5,n);const labels=['Repeat assault loot +'+cap+'%','Mining yield +'+n+'%','HQ production +'+n+'%','March speed +'+cap+'%'];for(const [i,el] of Array.from(root.querySelectorAll('.vip-privileges li')).entries())el.textContent=labels[i];}}catch{}};
 world?.addEventListener('load',syncRank);
 if(world&&typeof MutationObserver==='function'){const visible=new MutationObserver(()=>{if(!root.hidden)syncRank();});visible.observe(root,{attributes:true,attributeFilter:['hidden']});}
 syncRank();
 const bindFleetVisibility=()=>{
  observer?.disconnect();
  try{
   const cabinet=world?.contentDocument?.getElementById('fleet-console');
   if(!cabinet||!entry)return;
   const sync=()=>{entry.hidden=cabinet.dataset.open==='true';};
   observer=new MutationObserver(sync);
   observer.observe(cabinet,{attributes:true,attributeFilter:['data-open']});
   sync();
  }catch{/* The standalone gallery can still be browsed. */}
 };
 world?.addEventListener('load',bindFleetVisibility);
 bindFleetVisibility();
 const hero=root.querySelector('.vip-hero'),slot=root.querySelector('[data-vip-crest]'),level=root.querySelector('[data-vip-level]'),name=root.querySelector('[data-vip-name]');
 let shown=0, requested=0, pending=null;
 const setRank=rank=>{
  const row=vipRanks[rank-1];if(!row||rank===requested)return;
  pending?.cancel();
  pending=null;
  requested=rank;
  if(rank===shown)return;
  const image=doc.createElement('img');
  image.width=150;image.height=150;image.alt='';image.decoding='async';
  // Keep source and treatment together on a detached element. Never restyle
  // the currently visible image or swap an undecoded src into it.
  for(const [k,v] of crestFrame(rank))image.style.setProperty(k,v);
  let cancelled=false;
  const job={cancel(){
   cancelled=true;image.removeAttribute('src');
  }};
  pending=job;
  const fail=()=>{
   if(pending!==job)return;
   pending=null;requested=shown;
  };
  const show=async()=>{
   if(cancelled||pending!==job)return;
   try{if(image.decode)await image.decode();}catch{fail();return;}
   if(cancelled||pending!==job)return;
   if(!image.naturalWidth){fail();return;}
   slot.replaceChildren(image);
   hero.style.setProperty('--vip-ink',row.ink);
   level.textContent='VIP '+row.rank;name.textContent=row.name;
   for(const button of root.querySelectorAll('[data-vip-select]'))button.setAttribute('aria-pressed',String(Number(button.dataset.vipSelect)===row.rank));
   shown=rank;pending=null;
  };
  image.addEventListener('load',show,{once:true});
  image.addEventListener('error',fail,{once:true});
  image.src=row.asset;
 };
 // Load just the default hero upon entering VIP. Lightweight rank labels and
 // thumbnails are independent. No prefetch of other full-size assets.
 if(root.hidden&&typeof MutationObserver==='function'){
  const start=new MutationObserver(()=>{
   if(!root.hidden){start.disconnect();if(!requested)setRank(earnedRank());}
  });
  start.observe(root,{attributes:true,attributeFilter:['hidden']});
 }else setRank(earnedRank());
 root.addEventListener('click',event=>{
  const rank=event.target.closest('[data-vip-select]');
  if(rank){setRank(Number(rank.dataset.vipSelect));return;}
  if(!event.target.closest('[data-vip-fleet]'))return;
  event.preventDefault();
  const successful=openVipFleet({doc,world:doc.getElementById('world'),location:globalThis.location,frame:fn=>globalThis.requestAnimationFrame(fn)});
  if(!successful)root.querySelector('[data-vip-message]').textContent='The map is still loading. Try again when it’s ready.';
 });
}
mountVip();
