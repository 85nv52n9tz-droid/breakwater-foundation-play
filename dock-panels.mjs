import {items as salvageItems,readInventory as readFieldSalvage} from './cauter-visit/salvage.mjs';
import {model,dockKey,order,titles} from './dock-panels-core.mjs?v=locker-1&daytime-batch-v20';
import {economyKey as labKey,economyRestore as restore} from './virus-training.mjs?v=1&daytime-batch-v20';
import ops,{refreshOps} from './dock-ops.mjs?v=3-daily&roadmap-v19&daytime-batch-v20';
import packets from './dock-packets.mjs?v=field-locker-1&roadmap-v19';
import nano from './dock-nano.mjs?v=strain-native-idle-v2&roadmap-v19&review-v21';
import {mountSignalSiege} from './dock-events.mjs?v=ring-1-practice-1-deck-2-pulse-2-practice-topup-1-top-art-1-calm-pulse-3-smoke-seat-1-claim-stays-1-claim-badges-1&roadmap-v19&review-v21';
import champ from './dock-champ.mjs';
import {mountAlliance} from './dock-alliance.mjs?codex-hangar-v1&alliance-world-v2&alliance-native-v3&cosmetic-realism-v1';
import {mountSector2} from './sector2-ui.mjs?rev=review-v21';
import {bindSector4} from './sector4-ui.mjs';
const renderers={ops,packets,nano,champ};
export {dockKey,order,titles};
export function mountDockPanels(world,pages){
 let timer=0,active='',oldHTML='',packetTab='supplies',importing=false,lastAttempt='';
 const showEvents=mountSignalSiege(pages.get('events'),world);
 const showAlliance=mountAlliance(pages.get('alliance'),world);
 function snapshot(){
  let map,lab;
  try{map=world.contentWindow.FoundationDockStatus?.();}catch{}
  try{lab=world.contentWindow.FoundationEconomy?.virusView?.()??restore(localStorage.getItem(labKey));}catch{}
  let fieldSalvage=[];try{const held=readFieldSalvage(localStorage);fieldSalvage=salvageItems.filter(item=>held.includes(item.id));}catch{}
  let daily=null;try{if(active==='ops')daily=world.contentWindow.FoundationEconomy?.dailyView?.();}catch{}
  let sector2=null,sector4=null,weekly=null,workshop=null;
  try{const bridge=world.contentWindow.FoundationEconomy;
   if(active==='nano')sector2=bridge?.sector2View?.();
   if(active==='packets'){
    sector4=bridge?.sector4View?.();workshop=bridge?.shipWorkshopView?.();
    // The marker archive is migration input only; the Field Locker uses one shared workshop.
    if(workshop&&bridge?.shipWorkshopAction){
     const pending=fieldSalvage.filter(x=>!Object.hasOwn(workshop.cauterReceipts??{},x.id));
     const key=JSON.stringify([pending.map(x=>x.id),workshop.parts]);
     if(pending.length&&!importing&&key!==lastAttempt){
      importing=true;lastAttempt=key;
      Promise.resolve(bridge.shipWorkshopAction({action:'import-cauter'})).then(r=>{if(!r?.ok)return;}).catch(()=>{}).finally(()=>{importing=false;if(active==='packets'){oldHTML='';update(true);}});
     }
    }
   }
   if(active==='champ')weekly=bridge?.weeklyView?.();
  }catch{}
  return {...model({map,lab,fieldSalvage:workshop?[]:fieldSalvage}),daily,sector2,sector4,weekly,workshop};
 }
 function update(force=false){
  const root=pages.get(active);if(!root||!renderers[active])return;
  const html=renderers[active](snapshot(),{tab:packetTab}); if(html===oldHTML)return;
  // Refresh live timers without replacing the control which has keyboard focus.
  const probe=document.createElement('template');probe.innerHTML=html;
  const stack=root.querySelector('.dock-screen-stack');
  if(!stack)root.innerHTML=html;
  else if(active==='ops'){const next=probe.content.querySelector('.dock-screen-stack');if(next)refreshOps(stack,next);}
  else if(force||!stack.contains(document.activeElement)){
   const next=probe.content.querySelector('.dock-screen-stack');
   if(next&&stack.innerHTML!==next.innerHTML){
    const scroll=root.scrollTop,focused=document.activeElement;
    const match=active==='nano'&&focused&&stack.contains(focused)?Object.entries(focused.dataset??{}):[];
    stack.replaceWith(next);
    if(match.length){const control=[...next.querySelectorAll('button,select')].find(node=>match.every(([k,v])=>node.dataset[k]===v));control?.focus({preventScroll:true});}
    root.scrollTop=scroll;
   }
  }else return;
  oldHTML=html;
 }
mountSector2(pages.get('nano'),world,()=>{oldHTML='';update(true);});
 const packetRoot=pages.get('packets');bindSector4(packetRoot,world,()=>{oldHTML='';update(true);});packetRoot?.addEventListener?.('click',e=>{const b=e.target.closest?.('[data-packet-tab]');if(!b||!['supplies','locker','refinery'].includes(b.dataset.packetTab))return;packetTab=b.dataset.packetTab;oldHTML='';update(true);packetRoot.querySelector('[data-packet-tab="'+packetTab+'"]')?.focus({preventScroll:true});});
 if(typeof document!=='undefined')document.addEventListener('click',e=>{
  const a=e.target.closest?.('[data-field-locker]');if(!a||e.defaultPrevented)return;
  packetTab='locker';if(active==='packets'){e.preventDefault();oldHTML='';update(true);}
 });
 return name=>{
  if(active===name)return;
  clearInterval(timer);timer=0;
  active=order.includes(name)?name:'';oldHTML='';lastAttempt='';
  showEvents(active==='events');showAlliance(active==='alliance');
  if(active&&!['events','alliance'].includes(active)){update();if(['ops','packets','nano','champ'].includes(active))timer=setInterval(update,750);}
 };
}
