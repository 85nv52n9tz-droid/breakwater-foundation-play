import {cosmeticBonusCopy} from '../cosmetic-bonuses.mjs?rev=sidegrades-1';
import {makeNativePreview} from './cosmetics-native.mjs?rev=3-district-assembly-detail-2&codex-hangar-v1&cosmetic-realism-v1';
export function mountCosmetics({manifest,current,availability,equip,onOpen=()=>{},onClose=()=>{},onBack=()=>{},previewFactory=makeNativePreview}) {
 const dlg=document.createElement('dialog');
 dlg.id='cosmetics-cabinet'; dlg.setAttribute('aria-label','Cosmetics');
 dlg.innerHTML='<div class="cosmetics-head"><div><small>BREAKWATER / APPEARANCE</small><h2>Cosmetics</h2></div><div class="cosmetics-head-actions"><button aria-label="Back">‹</button><button aria-label="Close">×</button></div></div><div class="cosmetics-nav" role="group" aria-label="Cosmetic type"></div><div class="cosmetics-nav" role="group" aria-label="Category"></div><div class="cosmetics-body"></div>';
 document.body.append(dlg);
 const [types,tabs]=dlg.querySelectorAll('.cosmetics-nav'),body=dlg.querySelector('.cosmetics-body');
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 const media=(type,id,ext)=>'assets/cosmetics-motion/'+type+'-'+encodeURIComponent(id)+'.'+ext+(type==='district'?'?rev=district-native-detail-2&cosmetic-realism-v1':'?rev=codex-hangar-v1&cosmetic-realism-v1');
 const names={standard:'Standard',seasonal:'Seasonal',vip:'VIP',special:'Special'};
 let type='hangar',group='standard',selected=null,opener,nativePreview,listOffset=0,returnCard=null;
 const discardPreview=()=>{nativePreview?.dispose();nativePreview=null;};
 const close=()=>{if(dlg.open)dlg.close();};
 const resetList=()=>{listOffset=0;returnCard=null;};
 const [headBack,headClose]=dlg.querySelectorAll('.cosmetics-head button');
 headClose.onclick=close;
 headBack.onclick=()=>{if(selected){selected=null;render(true);}else {close();onBack();}};
 dlg.addEventListener('click',e=>{if(e.target===dlg)close();});
 dlg.addEventListener('close',()=>{discardPreview();body.replaceChildren();onClose();opener?.focus?.({preventScroll:true});});
 const make=(tag,label)=>{const e=document.createElement(tag);e.textContent=label;return e;};
 const button=(label,click,pressed)=>{const b=make('button',label);b.type='button';if(pressed!==undefined)b.setAttribute('aria-pressed',String(pressed));b.onclick=click;return b;};
 const category=(id,d)=>id==='Aegis'?'vip':id==='ashglass'||id==='Crownline'||id==='breakwater'?'special':d?.group==='seasonal'?'seasonal':'standard';
 const title=(id,d)=>id==='breakwater'?'Breakwater':id==='ashglass'&&type==='hangar'?'Ashglass Vault':type==='district'?d.title:id;
 function render(focus=false){
  const data={...manifest(),breakwater:{title:'Breakwater'}};
  const ids=Object.keys(data).filter(id=>id==='breakwater'||data[id]?.[type]);
  types.hidden=tabs.hidden=!!selected;
  types.replaceChildren(...['hangar','district'].map(k=>button(k==='hangar'?'Hangars':'Districts',()=>{type=k;group='standard';resetList();render();},type===k)));
  tabs.replaceChildren(...Object.entries(names).map(([k,v])=>button(v,()=>{group=k;resetList();render();},group===k)));
  discardPreview();body.replaceChildren();body.dataset.view=selected?'detail':'list';
  if(selected){
   const id=selected,d=data[id],status=availability(type,id), name=title(id,d);
   nativePreview=previewFactory({type,id,name,meta:d?.hangar,thumb:media(type,id,'png'),motion});
   const h=make('h3',name), label=make('p',status||
     (type==='district'?'Equip this district and its matching Hangar?':'Equip this Hangar?'));
   label.setAttribute('aria-live','polite');
   const effects=make('small','When equipped: '+cosmeticBonusCopy(type,id));
   effects.className='cosmetics-bonus';
   const controls=make('div',''); controls.className='cosmetics-confirm';
   const back=button('Back',()=>{selected=null;render(true);});
   const confirm=button('Equip',async()=>{
    confirm.disabled=true;
    const issue=availability(type,id);
    if(issue){label.textContent=issue;return;}
    // Hand off to the existing guarded map assembly; no save writes in this menu.
    const pending=equip(type,id);
    close();
    if(!await pending){
     opener=document.activeElement;
     dlg.showModal();onOpen();render(true);
     dlg.querySelector('.cosmetics-body p').textContent=availability(type,id)||'Couldn’t equip this appearance. Try again.';
    }
   });
   confirm.disabled=!!status;
   controls.append(back,confirm);
   controls.append(nativePreview.toggle);
   body.append(h,nativePreview.art,label,controls,effects);body.scrollTop=0;
   if(focus)back.focus({preventScroll:true});return;
  }
  const where=make('p',type==='hangar'?'Current district: '+(data[current().district]?.title??current().district):'Explore district appearances');
  const grid=make('div','');grid.className='cosmetics-grid';
  for(const id of ids.filter(id=>category(id,data[id])===group)){
   const d=data[id],name=title(id,d),img=make('img','');img.alt='';img.src=media(type,id,'png');img.loading='lazy';img.decoding='async';
   const card=button('',()=>{listOffset=grid.scrollTop||0;returnCard=id;selected=id;render(true);});card.dataset.skin=id;
   const label=make('small',id===current()[type]?'Equipped':id==='Aegis'&&availability(type,id)==='Requires VIP 10'?'VIP 10':'');
   card.append(img,make('strong',name),label,make('small',cosmeticBonusCopy(type,id)));grid.append(card);
  }
  body.append(where,grid);body.scrollTop=0;grid.scrollTop=listOffset;if(focus){
   const previouslySelected=Array.from(grid.children).find(card=>card.dataset.skin===returnCard);
   (previouslySelected??grid.querySelector('button'))?.focus({preventScroll:true});
  }
 }
 return kind=>{if(kind==='close'){close();return true;}if(!['hangar','district'].includes(kind)||!manifest())return false;
  opener=document.activeElement;type=kind;group='standard';selected=null;resetList();render();
  if(!dlg.open){dlg.showModal();onOpen();}return true;
 };
}
