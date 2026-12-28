import './campaign-save-slots.mjs';
import {installVictoryCutscenes} from './victory-cutscenes.mjs';
installVictoryCutscenes();
const root=document.querySelector('#game'),engine=document.querySelector('#world'),coast=document.querySelector('#solo-two-world'),wallet=document.querySelector('#live-map-wallet'),objective=document.querySelector('#live-objective');
const getApi=()=>{try{return engine.contentWindow}catch{return null}};
const coastApi=()=>{try{return coast.contentWindow}catch{return null}};
let lastLabel='',forceUntil=0,lastGuideRefresh=0;const researchGuide=document.querySelector('#campaign-research-guide');
function sync(){
 const onMap=root.dataset.screen==='map',api=getApi(),open=!!api?.FoundationCoastDialog?.()||performance.now()<forceUntil;
 root.dataset.mapView='solo';root.dataset.fieldOverlay=String(onMap&&open);
 engine.inert=!onMap||!open;engine.setAttribute('aria-hidden',String(!onMap||!open));
 coast.inert=!onMap||open;coast.setAttribute('aria-hidden',String(!onMap||open));
 try{const b=api?.FoundationEconomy;const v=b?.wallet?.();if(v&&typeof v==='object'){const f=n=>Intl.NumberFormat('en-GB',{notation:'compact',maximumFractionDigits:1}).format(Number(n)||0);wallet.textContent='HQ '+(b.rank?.()??'—')+' · '+['Signal data','AI salvage','Cells','Titanium Alloy','Prism Cores'].map((k,i)=>['SIG','SAL','CEL','ALY','PRI'][i]+' '+f(v[k])).join(' · ');}
 const label=api?.FoundationDockStatus?.()?.objective||'Connecting HQ…';if(label!==lastLabel){lastLabel=label;objective.textContent=label;}objective.disabled=!api?.FoundationCoastTrack;
 if(performance.now()-lastGuideRefresh>1500){lastGuideRefresh=performance.now();const reports=api?.FoundationCoastStatus?.()?.reports??[];const recent=reports.find(r=>r.type==='recovery'||r.type==='battle');if(researchGuide)researchGuide.hidden=recent?.outcome!=='recovery-defeat';}

 }catch{}
}
function field(){if(location.hash!=='#map')location.hash='map';forceUntil=performance.now()+500;sync();return true}
function getSite(id){return getApi()?.FoundationCoastSite?.(id)??null}
function openSite(id){if(!getSite(id))return false;field();const ok=getApi().FoundationSelectFieldSite(id)===true;sync();return ok}
function trackObjective(){field();const ok=getApi()?.FoundationCoastTrack?.()===true;sync();if(ok){const select=getApi()?.FoundationCoastSelection?.();const fieldSites=coastApi()?.reachField?.manifest?.sites??[];const site=fieldSites.find(s=>s.id===select?.id)||fieldSites.find(s=>s.zone===select?.zone&&s.role==='heart')||fieldSites.find(s=>s.zone===select?.zone);if(site)coastApi()?.coastFocusSite?.(site.id);}return ok}
window.BreakwaterMapShell=Object.freeze({field,getSite,hasSite:id=>!!getSite(id),openSite,trackObjective,getObjective:()=>lastLabel,getFlights:()=>getApi()?.FoundationCoastFlights?.()||[],getStatus:()=>getApi()?.FoundationCoastStatus?.()||null,focusMarch:slot=>coastApi()?.coastFocusMarch?.(slot)??false,world(){if(location.hash!=='#map')location.hash='map';sync();}});
objective.onclick=trackObjective;
new MutationObserver(sync).observe(root,{attributes:true,attributeFilter:['data-screen']});engine.addEventListener('load',sync);window.addEventListener('hashchange',()=>queueMicrotask(sync));setInterval(sync,125);
coast.src='solo-two/?coast-live=3';sync();
