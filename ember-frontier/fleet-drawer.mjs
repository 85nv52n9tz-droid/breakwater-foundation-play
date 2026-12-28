import {confirmCore} from '../core-confirm.mjs?v=1';
import {proposal} from './fleet-catalog-proposal.mjs?rev=foundation-catalog-1';
import {openFleetInspection} from './fleet-inspection.mjs?rev=orbit-v21&daytime-batch-v20&fleet-realism-v1';
const percent=v=>v===10000?100:Math.min(99,Math.max(0,Math.floor(v/100)));
const categories=[['common','Standard'],['hq','Pilots'],['vip','VIP'],['event','Event']];
const missions={attack:'Attack',recover:'Recover',gather:'Gather',scout:'Scout'};
export function createFleetDrawer({snapshot,select,changeSkin,follow,canOpen,rushRepair,speedMission}){
 const get=id=>document.querySelector('#'+id),handle=get('fleet-handle'),indicator=get('fleet-indicator'),panel=get('fleet-drawer'),content=get('fleet-content'),outside=get('fleet-outside');
 const tabs=['skins','healing','flight'].map(id=>[id,get('fleet-'+id)]);
 const make=(tag,value,cls)=>{const e=document.createElement(tag);if(value!=null)e.textContent=value;if(cls)e.className=cls;return e;};
 let view='healing',category='common',open=false,signature='';const lastGauge=new Map();
 const title=(shops,id)=>shops.get(id)?.name?.split(' · ')[0]||id||'Unassigned';
 const thumb=(shops,id)=>{const n=make('span',null,'fleet-ship-thumbnail'),asset=shops.get(id)?.url;n.setAttribute('aria-hidden','true');if(asset)n.style.backgroundImage=`url("assets/fleet/${asset}?fleet-ai-material-review-1&fleet-geometry-detail-1&satin-codex-v2&fleet-realism-v1")`;return n;};
 const portrait=(id,eager,shops)=>{
  const img=make('img',null,'fleet-card-portrait');
  img.alt='';img.setAttribute('aria-hidden','true');img.draggable=false;
  img.decoding='async';img.loading=eager?'eager':'lazy';img.width=368;img.height=241;
  if(id){
   const source='assets/fleet/collection-native/'+encodeURIComponent(id==='redwing-script'?'redwing-codex-v1':id)+'.webp?fleet-ai-material-review-1&fleet-geometry-detail-1&satin-codex-v2&fleet-realism-v1';
   let retry=false;
   img.addEventListener('error',()=>{
    if(!retry){retry=true;img.src=source+'&retry=1';}
    else img.style.visibility='hidden'; // names/controls remain; no broken-image glyph
   });
   img.src=source;
  }
  return img;
 };
 function inspectCard(card,portraitElement,id,name,source,state){
  const trigger=make('button',null,'fleet-inspect-trigger');trigger.type='button';trigger.setAttribute('aria-label','Inspect '+name+' in 3D');trigger.append(portraitElement);
  const inspect=()=>openFleetInspection({id,name,source,state,portrait:portraitElement,opener:trigger});
  trigger.addEventListener('click',e=>{e.stopPropagation();inspect();});
  card.addEventListener('click',e=>{if(!e.target.closest('button'))inspect();});
  return trigger;
 }
 function setOpen(next){
  open=next;panel.hidden=!open;outside.hidden=!open;get('fleet-console').dataset.open=String(open);
  handle.setAttribute('aria-expanded',String(open));handle.setAttribute('aria-label',open?'Close fleet menu':'Open fleet menu');
  if(open)update();else{lastGauge.clear();signature='';}return true;
 }
 function update(){
  const {ready,launchPending,skins,reserved=skins,plans,selected,shops,rows,locked,canLaunch,canEquip,entitlement=id=>({unlocked:shops.has(id),reason:null}),cores=0,missionRush}=snapshot();
  handle.disabled=!ready;
  const active=String(rows.some(row=>!row.paused&&row.cost>0));
  if(indicator.dataset.active!==active)indicator.dataset.active=active;
  if(!open)return;
  const sig=JSON.stringify([view,category,launchPending,skins.map((_,n)=>[...shops.keys()].filter(id=>canEquip(n,id))),[...shops.keys()],skins,selected,plans.map((p,n)=>p?[p.target.name,p.uiPhase,p.task,p.ship,Math.ceil((missionRush?.(n)?.ms??0)/1000)]:null),cores,rows.map(({repairAt,...r})=>r),skins.map((_,n)=>locked(n))]);
  if(sig===signature)return;
  signature=sig;const focused=content.contains?.(document.activeElement)?document.activeElement?.id:null,cards=[];
  if(view==='skins'){
   const picker=make('div',null,'fleet-slot-grid');
   const showSkins=skins;
   showSkins.forEach((id,n)=>{
    const b=make('button',null,'fleet-slot-choice');b.type='button';b.id='fleet-slot-'+n;b.setAttribute('aria-pressed',String(n===selected));b.disabled=!!launchPending;
    const state=plans[n]?'In flight':locked(n)?'Skin locked':'Ready';
    b.dataset.state=plans[n]?'flight':locked(n)?'locked':'ready';
    const slotLabel='March '+(n+1)+' · '+(id?title(shops,id)+' · '+state:'Empty berth');
    b.setAttribute('aria-label',slotLabel);b.title=slotLabel;
    if(id)b.append(portrait(id,true,shops));
    else{const icon=make('img',null,'fleet-proposal-empty-slot');icon.src='./assets/fleet-ui/empty-berth.svg';icon.alt='';icon.setAttribute('aria-hidden','true');b.append(icon);}
    b.addEventListener('click',()=>{select(n,false);});picker.append(b);
   });cards.push(picker);
   const body=make('div',null,'fleet-row fleet-skin-picker'),label=make('strong','Collection');
   const groups=make('div',null,'fleet-collection-groups');groups.setAttribute('role','group');groups.setAttribute('aria-label','Skin categories');
   for(const [key,name] of categories){
    const button=make('button',name,'fleet-collection-group');button.type='button';button.id='fleet-category-'+key;
    button.setAttribute('aria-pressed',String(category===key));button.setAttribute('aria-controls','fleet-skin-options');
    button.addEventListener('click',()=>{category=key;update();});
    groups.append(button);
   }
   {
    const currentRows=proposal.concat([...shops].filter(([id])=>!proposal.some(row=>row[0]===id)).map(([id])=>[id,title(shops,id),'common','Current Foundation skin']));
    const stateFor=id=>showSkins.includes(id)?'Equipped':(reserved.includes(id)||plans.some(p=>p?.ship===id))?'Assigned':shops.has(id)&&entitlement(id).unlocked?'Available':'Locked';
    const equipButton=(id,name)=>{
     const swap=showSkins.includes(id)&&showSkins[selected]!==id;if(stateFor(id)!=='Available'&&!swap)return null;
     const button=make('button',swap?'Swap':'Equip','fleet-catalog-equip');button.id='fleet-option-'+id;button.type='button';
     button.disabled=!canEquip(selected,id);button.setAttribute('aria-label',(swap?'Swap ':'Equip ')+name+' to march '+(selected+1));
     button.addEventListener('click',()=>{if(button.disabled)return;changeSkin(selected,id);update();get('fleet-slot-'+selected)?.focus({preventScroll:true});});
     return button;
    };
    const choices=make('div',null,'fleet-skin-options fleet-proposal-grid');choices.id='fleet-skin-options';
    choices.setAttribute('role','list');choices.setAttribute('aria-label',categories.find(([k])=>k===category)?.[1]+' ship collection');
    if(category==='vip'){
     choices.classList.add('fleet-vip-detail');
     const vipGroup=(name)=>{const group=make('section',null,'fleet-vip-section');if(name)group.append(make('h3',name));choices.append(group);return group;};
     choices.removeAttribute('role');
     const direct=vipGroup();
     const rewards=vipGroup('VIP pilot rewards');
     for(const [id,name,,source,,planned,shipClass] of proposal.filter(row=>row[2]==='vip')){
      const catalog=make('article',null,'fleet-vip-card'), header=make('div',null,'fleet-vip-header'), copy=make('div',null,'fleet-vip-title');
      catalog.dataset.skin=id;const state=stateFor(id);catalog.dataset.catalogState=state;
      copy.append(make('strong',name),make('small',entitlement(id).unlocked?entitlement(id).reason??source:shipClass?source:'VIP','fleet-proposal-source'));
      copy.append(make('small',state,'fleet-vip-status'));
      header.append(inspectCard(catalog,portrait(id,false,shops),id,name,source,state),copy);catalog.append(header);
      const equip=equipButton(id,name);
      if(shipClass){
       catalog.append(make('small','Pilot: '+shipClass,'fleet-proposal-class-bonus'));
       if(equip)catalog.append(equip);rewards.append(catalog);
      }else{
       const button=make('button','Buy · Coming soon','fleet-vip-access');button.type='button';button.disabled=true;
       catalog.append(button);if(equip)catalog.append(equip);direct.append(catalog);
      }
     }
    }else for(const row of currentRows.filter(entry=>entry[2]===category)){
     const [id,name,,source,,,shipClass]=row,state=stateFor(id);
     const card=make('article',null,'fleet-proposal-card');card.dataset.skin=id;card.dataset.catalogState=state;card.dataset.locked=String(state==='Locked');
     card.setAttribute('role','listitem');card.setAttribute('aria-label',name+' · '+source+(shipClass?' · Pilot: '+shipClass:'')+' · '+state);
     const top=make('div',null,'fleet-proposal-art');top.append(inspectCard(card,portrait(id,false,shops),id,name,source,state),make('span',state,'fleet-proposal-badge'));
     card.append(top,make('strong',name),make('small',entitlement(id).unlocked?entitlement(id).reason??source:source,'fleet-proposal-source'));
     if(shipClass)card.append(make('small','Pilot: '+shipClass,'fleet-proposal-class-bonus'));
     const equip=equipButton(id,name);if(equip)card.append(equip);
     choices.append(card);
    }
    const blocked=launchPending?'Preparing a march.':plans[selected]?'Selected march is in flight.':locked(selected)?'Selected march must finish shield and hull repairs.':'';
    body.append(label,groups);
    if(blocked)body.append(make('small',blocked,'fleet-catalog-blocked'));
    body.append(choices);cards.push(body);
   }
  }else if(view==='healing'){
   if(!rows.length)cards.push(make('p','No ships need dock repairs.','fleet-empty'));
   for(const r of rows){
    const body=make('div',null,'fleet-row'),n=Number(r.id.split('-').at(-1)),line=make('div',null,'fleet-row-title');
    line.append(make('strong',title(shops,r.nameId)),make('small',Number.isFinite(n)?'M'+(n+1):'DOCKED'));body.append(line);
    const status=make('div',null,'fleet-repair-status');
    for(const [label,v] of [['Shield',r.shield],['Hull',r.hull]]){
     const meter=make('div',null,'fleet-health'),bar=make('i',null,'sight-tube'),lens=make('span',null,'sight-lens'),fill=make('span',null,'sight-fill');
     const key=r.id+label,before=lastGauge.get(key)??v;lastGauge.set(key,v);
     bar.style.setProperty('--fill',v/100+'%');bar.style.setProperty('--from-fill',before/100+'%');
     bar.dataset.part=label.toLowerCase();fill.dataset.rising=String(v>before);lens.append(fill);bar.append(lens);
     meter.append(make('span',label),make('b',percent(v)+'%'),bar);status.append(meter);
    }
    const costs=make('div',null,'fleet-repair-cost'),cost=make('span',r.costs?Object.entries(r.costs).map(([k,n])=>n+' '+k.replace('Signal data','SD').replace('AI salvage','AS').replace('Titanium Alloy','Alloy')).join(' · '):r.cost+' Signal Data'),eta=make('span',r.paused?'Paused':r.seconds>=60?`${Math.floor(r.seconds/60)}m ${r.seconds%60}s`:`${r.seconds}s`);
    cost.title='Remaining repair cost';eta.title=r.paused?'Waiting for repair supplies':'Remaining repair time';costs.append(cost,eta);body.append(status,costs);
    if(r.paused||!canLaunch(n))body.append(make('small',r.paused?'Waiting for repair supplies':'Attack requires 10% shield'));
    if(rushRepair&&r.seconds>0){const rush=make('button','Finish repair · 1 Core','fleet-follow');rush.disabled=cores<1||r.paused;rush.type='button';rush.addEventListener('click',async()=>{if(await confirmCore(1,'Finish ship repair',{note:'All repair resources are still required.'})){const out=rushRepair(r.id);if(!out?.ok){const notice=make('p',out?.reason??'Repair cannot be rushed.','fleet-caption');body.append(notice);}update();}});body.append(rush);}
    cards.push(body);
   }
  }else{
   if(!plans.some(Boolean))cards.push(make('p','All marches are home.','fleet-empty'));
   plans.forEach((p,n)=>{
    if(!p)return;const row=make('div',null,'fleet-row fleet-flight-row'),line=make('div',null,'fleet-row-title');
    row.append(thumb(shops,p.ship));line.append(make('strong',title(shops,p.ship)),make('small','M'+(n+1)));row.append(line,make('b',(missions[p.task]??'Flight')+' · '+p.target.name));
    const detail=make('div',null,'fleet-row-title'),btn=make('button',null,'fleet-follow');btn.type='button';btn.id='fleet-follow-'+n;
    const target=make('span',null,'fleet-follow-reticle');target.setAttribute('aria-hidden','true');btn.append(target,make('span','Follow','fleet-raised'));
    btn.addEventListener('click',()=>{follow(n);setOpen(false);handle.focus({preventScroll:true});});detail.append(make('small',p.uiPhase??'Preparing'),btn);row.append(detail);
    const q=missionRush?.(n);if(q&&speedMission){const speed=make('button','−'+Math.ceil(q.ms/1000)+'s work · 1 Core','fleet-follow');speed.type='button';speed.disabled=cores<1;speed.addEventListener('click',async()=>{await speedMission(n);update();});row.append(speed);}
    cards.push(row);
   });
  }
  content.replaceChildren(...cards);if(focused)get(focused)?.focus({preventScroll:true});
 }
 for(const [id,btn] of tabs)btn.addEventListener('click',()=>{if(view!==id)lastGauge.clear();view=id;for(const [key,b] of tabs)b.setAttribute('aria-pressed',String(key===view));update();});
 handle.addEventListener('click',()=>{if(open||canOpen())setOpen(!open);});
 outside.addEventListener('click',()=>{if(open){setOpen(false);handle.focus({preventScroll:true});}});
 return {update,close(){if(!open)return false;setOpen(false);handle.focus({preventScroll:true});return true;}};
}
