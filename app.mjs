import {mountDaily} from './daily-menu.mjs?v=1';
import {mountMail} from './mail-menu.mjs?roadmap-v19&system-entry-1&research-facility-1&virus-gameplay-1&v=save-safety-1-1&recon=terminal-briefings-1&fleet-ai-material-review-1&fleet-geometry-detail-1&satin-codex-v2&fleet-realism-v1';
import {bindCommandTray} from './command-tray.mjs?v=direct-dock-1';
import {dockKey,mountDockPanels,order} from './dock-panels.mjs?daily-1&v=virus-gameplay-1-field-locker-1-virus-native-idle-v2-siege-ring-1-practice-1-deck-2-pulse-2-practice-topup-1-top-art-1-calm-pulse-3-smoke-seat-1-claim-stays-1-supply-emblems-4-premium-claim-badges-1&roadmap-v19&codex-hangar-v1&alliance-world-v2&alliance-native-v3&cosmetic-realism-v1&daytime-batch-v20&gameplay-review-v23';
import {mountResearch} from "./research-menu.mjs?core-confirm-1&virus-ready-1&research-facility-1&daily-1&v=active-buffs-1-tree-clear-1";
import {mountVirusLab} from "./virus-menu.mjs?core-confirm-1&v=virus-ready-1-virus-gameplay-1-active-training-1-siege-payout-native-idle-clock-clean-2-center-1-native-cast-1&offline-hq-1&daytime-batch-v20&gameplay-review-v23";
const game = document.querySelector('#game');
const pages = new Map(['map','command','viruses','research','hangar','vip','mail','daily',...order].map(id=>[id,document.getElementById(id)]));
const world=document.querySelector('#world');
bindCommandTray(pages.get('command'),location);
const keys = [...document.querySelectorAll('[data-key]')];
let dailyFrom='ops';
let current='map',hangarFrom='map',mountCleanup;
const mapKey=keys.find(k=>k.dataset.key==='map');
let mapPointerFromCommand=false;
const clearMapPointer=()=>{delete mapKey.dataset.mapPointerFocus;};
mapKey.addEventListener('click',e=>{
  // Keyboard Enter and assistive-technology activation have no pointer click count.
  if(current!=='command'||e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.detail===0){
    mapPointerFromCommand=false;clearMapPointer();return;
  }
  mapPointerFromCommand=true;
  mapKey.dataset.mapPointerFocus='true';
});
mapKey.addEventListener('blur',clearMapPointer);
document.addEventListener('keydown',()=>{mapPointerFromCommand=false;clearMapPointer();},true);
const research=mountResearch(pages.get('research'));
const lab=mountVirusLab(pages.get('viruses'));
const mail=mountMail(pages.get('mail'),world);
const showDock=mountDockPanels(world,pages);
const daily=mountDaily(pages.get('daily'),world,{onBack:()=>location.hash=dailyFrom,go(route){if(route==='hq-hangar'){location.hash='map';show(false);window.FoundationHQHangar?.open?.();}else location.hash=route;}});
window.FoundationShipHangar=Object.freeze({open(){if(current!=='hangar'){location.hash='hangar';show(false,true);}return true;}});
window.FoundationDailyMissions=Object.freeze({open(from='map'){dailyFrom=from==='ops'?'ops':'map';location.hash='daily';}});
function show(focusHeading,startedByTap=false) {
  const id=location.hash.slice(1);
  const name=pages.has(id)?id:'map';
  const last=current;
  if(last==='hangar'&&name!=='hangar'&&mountCleanup){mountCleanup();mountCleanup=null;}
  if(name==='daily'&&last!=='daily'&&['ops','map'].includes(last))dailyFrom=last;
  current=name;
  game.dataset.screen=name;
  showDock(name);mail.show(name==='mail');daily.show(name==='daily');
  world.inert=name!=='map';
  if(name==='map')world.removeAttribute('aria-hidden');else world.setAttribute('aria-hidden','true');
  for (const [id,page] of pages) page.hidden=id!==name;
  for(const k of keys) {
    const active=k.dataset.key===(name==='mail'?'mail':name==='vip'?'map':dockKey(name));
    const icon=k.querySelector('img');
    if(icon)icon.src='assets/'+k.dataset.key+(active?'-on':'-off')+'.webp';
    if(active)k.setAttribute('aria-current','page');else k.removeAttribute('aria-current');
  }
  if(name==='hangar'&&last!=='hangar'&&typeof window.viceMountBreakwaterHangar==='function'){
    hangarFrom=last==='command'?'command':'map';
    mountCleanup=window.viceMountBreakwaterHangar(pages.get('hangar'),{onBack:()=>{ location.hash=hangarFrom; },autoplay:true,startedByTap,posterFile:'redwing-docked-foundation-sky.jpg',mediaFile:'redwing-arrival-foundation-floor-stability.mp4'});
  }
  if(name==='viruses')lab.refresh();
  if(name==='research')research.refresh();
  if(focusHeading&&document.documentElement.dataset.inputMode!=='pointer')(name==='map'?mapKey:name==='hangar'?(document.querySelector('.vbh--cinematic .vbh-film__back')||pages.get(name)):pages.get(name)).focus({preventScroll:true});
}
// Mount during the actual Hangar click so inline media keeps the user gesture.
game.addEventListener('click',e=>{
  const link=e.target.closest?.('a[href="#hangar"]');
  if(!link||e.defaultPrevented||e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
  e.preventDefault();
  if(current!=='hangar'){location.hash='hangar';show(false,true);}
});
window.addEventListener('hashchange',()=>{
  const fromPointer=current==='command'&&location.hash==='#map'&&mapPointerFromCommand;
  mapPointerFromCommand=false;
  if(!fromPointer)clearMapPointer();
  show(!fromPointer);
});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&game.dataset.screen!=='map'){
    location.hash=game.dataset.screen==='daily'?dailyFrom:game.dataset.screen==='hangar'?hangarFrom:['viruses','research'].includes(game.dataset.screen)?'command':'map';
  }
});
show(false);
