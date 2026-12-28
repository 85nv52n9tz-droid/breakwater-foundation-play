const el=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!=null)n.textContent=txt;return n;};
const effectNames={hull:'hull protection',shield:'shield capacity',drive:'cruise speed',systems:'assault output'};
const partNames={lens:'Relay lens',coupler:'Shield coupler',recorder:'Flight recorder'};
const slots=['hull','shield','drive','systems'];
const fallbackPoints={hull:{x:.43,y:.40},shield:{x:.28,y:.48},drive:{x:.68,y:.50},systems:{x:.54,y:.58}};
const permutations=a=>a.length===1?[a]:a.flatMap((x,i)=>permutations(a.filter((_,j)=>i!==j)).map(t=>[x,...t]));
const orders=permutations(slots);
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
const overlap=(a,b,gap)=>Math.abs(a.x-b.x)<(a.w+b.w)/2+gap&&Math.abs(a.y-b.y)<(a.h+b.h)/2+gap;
// Layout the four labels against actual projected anchors, not fixed ship
// coordinates. Preserve already-clear positions; otherwise choose the nearest
// non-overlapping placement inside the usable area, with a connector below.
export function layoutShipHotspots(points,metrics,bounds,gap=7){
 const entries={};
 for(const s of slots){
  const m=metrics[s],p=points?.[s]??fallbackPoints[s],rawX=p.x*bounds.width,rawY=p.y*bounds.height;
  const w=m.width,h=m.height,minX=bounds.left+w/2,maxX=bounds.right-w/2,minY=bounds.top+h/2,maxY=bounds.bottom-h/2;
  entries[s]={w,h,minX,maxX,minY,maxY,x:clamp(rawX,minX,maxX),y:clamp(rawY,minY,maxY),rawX,rawY};
 }
 const original=Object.fromEntries(slots.map(s=>[s,{...entries[s]}]));
 if(slots.every((s,i)=>slots.slice(i+1).every(t=>!overlap(original[s],original[t],gap))))return original;
 let best=null,bestCost=Infinity;
 for(const order of orders){
  const placed={},placedList=[];let cost=0;
  for(const s of order){
   const q=entries[s],xs=[q.x,q.minX,q.maxX],ys=[q.y,q.minY,q.maxY];
   for(const p of placedList){
    const dx=(q.w+p.w)/2+gap,dy=(q.h+p.h)/2+gap;
    xs.push(clamp(p.x-dx,q.minX,q.maxX),clamp(p.x+dx,q.minX,q.maxX));
    ys.push(clamp(p.y-dy,q.minY,q.maxY),clamp(p.y+dy,q.minY,q.maxY));
   }
   let winner=null,score=Infinity;
   for(const x of xs)for(const y of ys){
    const p={...q,x,y};if(placedList.some(t=>overlap(t,p,gap)))continue;
    const c=(x-q.x)**2+(y-q.y)**2;if(c<score){winner=p;score=c;}
   }
   if(!winner){cost=Infinity;break;}
   cost+=score;placed[s]=winner;placedList.push(winner);
  }
  if(cost<bestCost){bestCost=cost;best=placed;}
 }
 if(best)return best;
 // Tiny display safety net: four labelled touch targets in a two-by-two
 // bracket; the connector still shows which physical anchor each belongs to.
 const cx=(bounds.left+bounds.right)/2,cy=(bounds.top+bounds.bottom)/2;
 const sx=(bounds.right-bounds.left)/4,sy=(bounds.bottom-bounds.top)/4;
 const ordered=[...slots].sort((a,b)=>entries[a].y-entries[b].y);
 for(let row=0;row<2;row++){
  ordered.slice(row*2,row*2+2).sort((a,b)=>entries[a].x-entries[b].x).forEach((s,i)=>{const q=entries[s];original[s]={...q,x:clamp(cx+(i?1:-1)*sx,q.minX,q.maxX),y:clamp(cy+(row?1:-1)*sy,q.minY,q.maxY)}});
 }
 return original;
}
export async function mountShipWorkshop(host,{onSelect=()=>{},onInstalled=()=>{},initial=null,bridge=()=>document.getElementById('world')?.contentWindow?.FoundationEconomy}={}){
 const style=el('link');style.rel='stylesheet';style.href=new URL('./ship-module-ui.css?daytime-service-1&fixed-bay-v23',import.meta.url);document.head.append(style);
 let selected=initial,closed=false,working=false,activeSlot=null,pending=null,current=null,points={},lastLayout='',lastProjection='';
 const top=el('div','ship-workshop-top'),title=el('strong','ship-workshop-name',bridge()?.shipWorkshopView?.()?.ships?.find(s=>s.id===initial)?.name||'SHIP HANGAR'),switcher=el('select','ship-workshop-swap');switcher.setAttribute('aria-label','Swap unlocked ship');
 const def=el('button','ship-workshop-default','Set default');def.type='button';top.append(title,switcher,def);
 const pins=el('div','ship-workshop-pins'),tray=el('section','ship-workshop-tray'),label=el('strong',null,'READY MODULES'),items=el('div','ship-workshop-items'),status=el('p','ship-service-status');status.setAttribute('aria-live','polite');tray.append(label,items,status);
 const popup=el('section','ship-workshop-popup');popup.hidden=true;popup.setAttribute('aria-label','Module fabrication');
 pins.style.visibility='hidden';
 const pinButtons={},leaders={};
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.classList.add('ship-workshop-leaders');svg.setAttribute('aria-hidden','true');
 for(const s of slots){
  const b=el('button','ship-workshop-pin',s);b.type='button';b.dataset.slot=s;b.setAttribute('aria-label','Inspect '+s+' module');b.onclick=()=>chooseSlot(s);pins.append(b);pinButtons[s]=b;
  const line=document.createElementNS('http://www.w3.org/2000/svg','line');line.setAttribute('visibility','hidden');svg.append(line);leaders[s]=line;
 }
 pins.append(svg);host.append(top,pins,tray,popup);
 function chooseSlot(s){
  if(!current||working)return;
  if(pending?.ship===selected&&pending.slot===s){void install(s);return;}
  pending=null;activeSlot=s;render();
 }
 function install(s){
  const v=current;if(!v||v.ship.away||!pending||pending.ship!==selected||pending.slot!==s)return;
  const built=v.view.built[selected]?.[s]??0,fitted=v.view.installed[selected]?.[s]??0;
  if(built<=fitted)return;pending=null;activeSlot=null;return act({action:'equip',ship:selected,recipe:s},true);
 }
 async function act(request,animate=false){
  if(working||closed)return;working=true;
  try{const r=await bridge()?.shipWorkshopAction(request);status.textContent=r?.ok?(animate?'Installed Mk '+r.grade+'.':'Saved.'):r?.reason??'Campaign unavailable';if(r?.ok&&animate){const b=pinButtons[request.recipe];b?.classList?.add('installed-pulse');if(b)setTimeout(()=>b.classList?.remove('installed-pulse'),800);}}
  catch{status.textContent='Could not save; refresh the campaign.'}
  finally{working=false;render();}
 }
 switcher.onchange=()=>{selected=switcher.value;activeSlot=null;pending=null;updatePoints({});onSelect(selected);render();};
 def.onclick=()=>act({action:'default',ship:selected});
 function updatePoints(value,force=false){
  points=value;
  const signature=value===null?'fallback':JSON.stringify(value);if(!force&&signature===lastProjection)return;lastProjection=signature;
  const hidden=value&&Object.keys(value).length===0;
  pins.style.visibility=hidden?'hidden':'visible';
  if(hidden){lastLayout='';return;}
  const rect=host.getBoundingClientRect(),topRect=top.getBoundingClientRect(),trayRect=tray.getBoundingClientRect();
  const metrics=Object.fromEntries(slots.map(s=>[s,{width:pinButtons[s].offsetWidth||92,height:pinButtons[s].offsetHeight||44}]));
  const bounds={width:rect.width,height:rect.height,left:10,right:rect.width-10,top:Math.max(66,topRect.bottom-rect.top+10),bottom:Math.min(rect.height-75,trayRect.top-rect.top-10)};
  if(bounds.bottom<=bounds.top)return;
  // Native projection is stable at the docked pose. Reflow only when a label,
  // viewport or projected anchor actually changes.
  const key=JSON.stringify([bounds,metrics,value]);if(key===lastLayout)return;lastLayout=key;
  const result=layoutShipHotspots(value,metrics,bounds);
  svg.setAttribute('viewBox','0 0 '+rect.width+' '+rect.height);
  for(const s of slots){
   const b=pinButtons[s],p=result[s],line=leaders[s];b.style.left=p.x+'px';b.style.top=p.y+'px';b.dataset.projected=String(!!value?.[s]);b.style.visibility='visible';
   if(value?.[s]&&Math.hypot(p.x-p.rawX,p.y-p.rawY)>8){
    line.setAttribute('x1',p.rawX);line.setAttribute('y1',p.rawY);line.setAttribute('x2',p.x);line.setAttribute('y2',p.y);line.setAttribute('visibility','visible');
   }else line.setAttribute('visibility','hidden');
  }
 }
 function render(){
  if(closed)return;
  const view=bridge()?.shipWorkshopView?.();if(!view){status.textContent='Connecting to campaign…';return;}
  const unlocked=view.ships.filter(s=>s.unlocked);if(!unlocked.some(s=>s.id===selected))selected=view.defaultShip;
  const ship=unlocked.find(s=>s.id===selected);if(!ship)return;current={view,ship};title.textContent=ship.name;
  const opts=unlocked.map(s=>{const o=el('option',null,s.name+(s.id===view.defaultShip?' · Default':''));o.value=s.id;o.selected=s.id===selected;return o;});switcher.replaceChildren(...opts);switcher.value=selected;
  def.disabled=selected===view.defaultShip;def.textContent=def.disabled?'Default':'Set default';
  const built=view.built[selected]??{},installed=view.installed[selected]??{},quotes=view.quotes[selected]??[];
  onInstalled(installed,selected);
  for(const q of quotes){const b=pinButtons[q.id];b.textContent=q.slot+' '+(installed[q.id]?'Mk '+installed[q.id]:'＋');b.dataset.fitted=String(installed[q.id]??0);b.disabled=ship.away;b.setAttribute('aria-label',q.name+(installed[q.id]?' fitted Mark '+installed[q.id]:' empty')+'; inspect or fabricate');}
  const cards=[];
  if(view.job){const j=view.job,b=el('button','ship-tray-job',j.remainingMs<=0?'Collect '+j.recipe+' Mk '+j.level:j.recipe+' Mk '+j.level+' · '+Math.ceil(j.remainingMs/60000)+'m');b.disabled=j.remainingMs>0;b.onclick=()=>act({action:'collect'});cards.push(b);}
  for(const q of quotes)if((built[q.id]??0)>(installed[q.id]??0)){
   const b=el('button','ship-tray-item',q.name+' Mk '+built[q.id]);b.type='button';b.disabled=ship.away;b.dataset.active=String(pending?.slot===q.id);
   b.onclick=()=>{pending={ship:selected,slot:q.id};activeSlot=null;status.textContent='Tap the matching '+q.slot+' hotspot to install.';render();};
   b.onpointerdown=ev=>{if(ship.away||ev.button>0)return;pending={ship:selected,slot:q.id};b.setPointerCapture?.(ev.pointerId);};
   b.onpointerup=ev=>{const target=document.elementFromPoint?.(ev.clientX,ev.clientY)?.closest?.('.ship-workshop-pin');if(target?.dataset.slot===q.id){ev.preventDefault();void install(q.id);}else if(target){pending=null;status.textContent='Choose the matching module location.';render();}};
   cards.push(b);
  }
  if(!cards.length)cards.push(el('small',null,'Tap a module location on the ship to fabricate.'));
  items.replaceChildren(...cards);updatePoints(points,true);
  popup.hidden=!activeSlot;
  if(activeSlot){
   const q=quotes.find(q=>q.id===activeSlot);if(!q){activeSlot=null;popup.hidden=true;return;}
   const children=[el('strong',null,q.name),el('p',null,'Fitted '+(installed[q.id]?'Mk '+installed[q.id]:'none')+' · +'+((installed[q.id]??0)*2)+'% '+effectNames[q.id])];
   const close=el('button',null,'Close');close.onclick=()=>{activeSlot=null;render();};const cost=el('p',null,'Next Mk '+q.level+' · '+Object.entries(q.cost).map(([k,n])=>k+' '+n).join(' · ')+' · '+q.partCount+' '+partNames[q.part]+' (have '+(view.parts[q.part]??0)+')');
   const b=el('button',null,q.enabled?'Fabricate Mk '+q.level+' · '+q.durationMs/60000+'m':q.why);b.disabled=!q.enabled||ship.away||(built[q.id]??0)>(installed[q.id]??0);if((built[q.id]??0)>(installed[q.id]??0))b.textContent='Install ready module first';b.onclick=()=>{activeSlot=null;void act({action:'build',ship:selected,recipe:q.id});};popup.replaceChildren(...children,cost,b,close);
  }
 }
 const resize=typeof ResizeObserver==='function'?new ResizeObserver(()=>updatePoints(points,true)):null;resize?.observe(host);resize?.observe(top);resize?.observe(tray);for(const b of Object.values(pinButtons))resize?.observe(b);
 const poll=setInterval(()=>{if(!working&&document.activeElement?.tagName!=='SELECT'&&!pending)render()},1000);
 const start=async()=>{for(let i=0;i<50&&!closed;i++){const v=bridge()?.shipWorkshopView?.();if(v){try{await bridge()?.shipWorkshopAction?.({action:'import-cauter'});}catch{}if(selected!==v.defaultShip){selected=v.defaultShip;onSelect(selected);}render();return;}await new Promise(r=>setTimeout(r,200));}};void start();
 return {updatePoints,setInstalled:()=>render(),dispose(){closed=true;clearInterval(poll);resize?.disconnect();top.remove();pins.remove();tray.remove();popup.remove();style.remove()}};
}
