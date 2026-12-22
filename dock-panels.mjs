import {model,dockKey,order,titles} from './dock-panels-core.mjs';
import {key as labKey,restore} from './virus-training.mjs?v=1';
import ops,{refreshOps} from './dock-ops.mjs?v=2';
import packets from './dock-packets.mjs?v=supply-emblems-4-premium';
import nano from './dock-nano.mjs?v=strain-native-idle-v2';
import {mountSignalSiege} from './dock-events.mjs?v=ring-1-practice-1-deck-2-pulse-2-practice-topup-1-top-art-1-calm-pulse-3-smoke-seat-1-claim-stays-1-claim-badges-1';
import champ from './dock-champ.mjs';
import alliance from './dock-alliance.mjs';
const renderers={ops,packets,nano,champ,alliance};
export {dockKey,order,titles};
export function mountDockPanels(world,pages){
 let timer=0,active='',oldHTML='';
 const showEvents=mountSignalSiege(pages.get('events'),world);
 function snapshot(){
  let map,lab;
  try{map=world.contentWindow.FoundationDockStatus?.();}catch{}
  try{lab=restore(localStorage.getItem(labKey));}catch{}
  return model({map,lab});
 }
 function update(){
  const root=pages.get(active);if(!root||!renderers[active])return;
  const html=renderers[active](snapshot()); if(html===oldHTML)return;
  // Refresh live timers without replacing the control which has keyboard focus.
  const probe=document.createElement('template');probe.innerHTML=html;
  const stack=root.querySelector('.dock-screen-stack');
  if(!stack)root.innerHTML=html;
  else if(active==='ops'){const next=probe.content.querySelector('.dock-screen-stack');if(next)refreshOps(stack,next);}
  else if(!stack.contains(document.activeElement)){
   const next=probe.content.querySelector('.dock-screen-stack');
   if(next&&stack.innerHTML!==next.innerHTML)stack.replaceWith(next);
  }else return;
  oldHTML=html;
 }
 return name=>{
  if(active===name)return;
  clearInterval(timer);timer=0;
  active=order.includes(name)?name:'';oldHTML='';
  showEvents(active==='events');
  if(active&&active!=='events'){update();if(['ops','packets','nano','champ'].includes(active))timer=setInterval(update,750);}
 };
}
