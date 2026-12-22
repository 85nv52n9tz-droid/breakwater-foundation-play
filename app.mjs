import {bindCommandTray} from './command-tray.mjs?v=direct-dock-1';
import {dockKey,mountDockPanels,order} from './dock-panels.mjs?v=virus-native-idle-v2-siege-ring-1-practice-1-deck-2-pulse-2-practice-topup-1-top-art-1-calm-pulse-3-smoke-seat-1-claim-stays-1-supply-emblems-4-premium-claim-badges-1';
import {mountResearch} from "./research-menu.mjs?v=siege-record-1-cast-research-1-centered-4-hangar-match-1";
import {mountVirusLab} from "./virus-menu.mjs?v=siege-payout-native-idle-clock-clean-2-center-1-native-cast-1";
const game = document.querySelector('#game');
const pages = new Map(['map','command','viruses','research','hangar','vip',...order].map(id=>[id,document.getElementById(id)]));
const world=document.querySelector('#world');
bindCommandTray(pages.get('command'),location);
const keys = [...document.querySelectorAll('[data-key]')];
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
const showDock=mountDockPanels(world,pages);
function show(focusHeading,startedByTap=false) {
  const id=location.hash.slice(1);
  const name=pages.has(id)?id:'map';
  const last=current;
  if(last==='hangar'&&name!=='hangar'&&mountCleanup){mountCleanup();mountCleanup=null;}
  current=name;
  showDock(name);
  game.dataset.screen=name;
  world.inert=name!=='map';
  if(name==='map')world.removeAttribute('aria-hidden');else world.setAttribute('aria-hidden','true');
  for (const [id,page] of pages) page.hidden=id!==name;
  for(const k of keys) {
    const active=k.dataset.key===(name==='vip'?'map':dockKey(name));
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
    location.hash=game.dataset.screen==='hangar'?hangarFrom:['viruses','research'].includes(game.dataset.screen)?'command':'map';
  }
});
show(false);
