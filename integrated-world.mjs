const root=document.querySelector('#game'),world=document.querySelector('#world'),solo=document.querySelector('#solo-two-world'),newBtn=document.querySelector('#new-map'),ordersBtn=document.querySelector('#field-orders'),wallet=document.querySelector('#live-map-wallet');
const viewKeys=['Signal data','AI salvage','Cells','Titanium Alloy','Prism Cores'];
let mode='solo';
const getApi=()=>{try{return world.contentWindow}catch{return null}};
function setMode(next){
 mode=next==='field'?'field':'solo';root.dataset.mapView=mode;
 newBtn.setAttribute('aria-pressed',String(mode==='solo'));ordersBtn.setAttribute('aria-pressed',String(mode==='field'));
 if(mode==='solo'&&!solo.getAttribute('src'))solo.src='solo-two/?embedded=1&release-hotfix-2';
 sync();
}
function sync(){
 const onMap=root.dataset.screen==='map';world.inert=!onMap||mode!=='field';solo.inert=!onMap||mode!=='solo';
 world.setAttribute('aria-hidden',String(!onMap||mode!=='field'));solo.setAttribute('aria-hidden',String(!onMap||mode!=='solo'));
 try{const b=getApi()?.FoundationEconomy;const v=b?.wallet?.();if(v&&typeof v==='object'){const f=n=>Intl.NumberFormat('en-GB',{notation:'compact',maximumFractionDigits:1}).format(Number(n)||0);const names=['SIG','SAL','CEL','ALY','PRI'];wallet.textContent='HQ '+(b.rank?.()??'—')+' · '+viewKeys.map((k,i)=>names[i]+' '+f(v[k])).join(' · ');wallet.title=viewKeys.map(k=>k+': '+(v[k]??0)).join(' · ');}}catch{}
}
function field(){setMode('field');if(location.hash!=='#map')location.hash='map';return true}
const getSite=id=>typeof id==='string'?getApi()?.FoundationFieldSites?.().find(x=>x.id===id)??null:null;
const hasSite=id=>!!getSite(id);
function openSite(id){
 if(!hasSite(id))return false;
 field();
 // Native engine owns selection/confirmation, gates, dispatch, resources and save.
 return getApi().FoundationSelectFieldSite(id)===true;
}
window.BreakwaterMapShell=Object.freeze({field,getSite,hasSite,openSite,world(){setMode('solo');if(location.hash!=='#map')location.hash='map';}});
newBtn.onclick=()=>window.BreakwaterMapShell.world();ordersBtn.onclick=field;
document.querySelector('.dock [data-key=map]')?.addEventListener('click',()=>setMode('solo'));
document.querySelector('#ops')?.addEventListener('click',e=>{if(e.target.closest('a[href="#map"]'))setMode('field')});
new MutationObserver(sync).observe(root,{attributes:true,attributeFilter:['data-screen']});
world.addEventListener('load',sync);window.addEventListener('hashchange',()=>queueMicrotask(sync));setInterval(sync,1000);setMode('solo');
