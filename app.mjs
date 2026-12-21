import {dockKey,mountDockPanels,order} from './dock-panels.mjs?v=4';
import {mountResearch} from "./research-menu.mjs?v=siege-record-1";
import {mountVirusLab} from "./virus-menu.mjs?v=siege-payout-strain-2";
const game = document.querySelector('#game');
const pages = new Map(['map','command','viruses','research','hangar','vip',...order].map(id=>[id,document.getElementById(id)]));
const world=document.querySelector('#world');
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
function show(focusHeading) {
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
    mountCleanup=window.viceMountBreakwaterHangar(pages.get('hangar'),{onBack:()=>{ location.hash=hangarFrom; },autoplay:true,posterFile:'redwing-docked-foundation-sky.jpg',mediaFile:'redwing-arrival-foundation-floor-stability.mp4'});
  }
  if(name==='viruses')lab.refresh();
  if(name==='research')research.refresh();
  if(focusHeading&&document.documentElement.dataset.inputMode!=='pointer')(name==='map'?mapKey:pages.get(name)).focus({preventScroll:true});
}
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
