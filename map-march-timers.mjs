export function marchDisplayTime(ms){
 const whole=Math.max(0,Math.ceil(ms/1000)),seconds=whole%60,minutes=Math.floor(whole/60);
 if(!minutes)return seconds+'s';
 return minutes+'m '+String(seconds).padStart(2,'0')+'s';
}
export function shortMarchDestination(name){
 return String(name??'').trim().split(/\s+/).slice(0,3).join(' ');
}
function setText(node,value){if(node.textContent!==value)node.textContent=value;}
export function layoutMapMarchTimers({panel,list,read,focus,doc=document}){
 const rows=new Map();
 function render(data){
  const clean=Array.isArray(data)?data.filter(r=>r&&Number.isInteger(r.slot)&&r.slot>=0&&r.slot<4):[];
  for(const [slot,nodes] of rows){
   if(clean.some(row=>row.slot===slot))continue;
   nodes.item.remove();rows.delete(slot);
  }
  let index=0;
  for(const r of clean){
   let node=rows.get(r.slot);
   if(!node){
    const item=doc.createElement('li'),button=doc.createElement('button'),dest=doc.createElement('strong');
    button.type='button';button.className='map-march-focus';
    const status=doc.createElement('small'),phase=doc.createElement('span'),time=doc.createElement('time');
    dest.className='map-march-destination';status.className='map-march-stage';
    time.className='map-march-time';status.append(phase,time);button.append(dest,status);item.append(button);
    node={item,button,dest,phase,time};rows.set(r.slot,node);
    const slot=r.slot;
    button.addEventListener('click',()=>{
     if(rows.get(slot)!==node||!node.token)return;
     focus?.(slot,node.token);
    });
   }
   node.token=r.focusToken;
   const label='Focus '+(r.name||'March '+(r.slot+1))+' · '+r.phase;
   if(node.button.ariaLabel!==label)node.button.ariaLabel=label;
   const sec=Math.max(0,Math.ceil((Number(r.timeMs)||0)/1000));
   const duration='PT'+sec+'S';
   setText(node.dest,shortMarchDestination(r.destination));setText(node.phase,r.phase);
   node.item.dataset.phaseTone=r.phase==='Gathering'?'gather':r.phase==='Attacking'?'attack':'neutral';
   node.dest.hidden=r.phase==='Coming to dock';
   setText(node.time,marchDisplayTime(sec*1000));
   if(node.time.dateTime!==duration)node.time.dateTime=duration;
   if(list.children[index]!==node.item)list.insertBefore(node.item,list.children[index]??null);
   index++;
  }
  panel.hidden=!rows.size;
 }
 function refresh(){try{render(read());}catch{render(null);}}
 return {render,refresh};
}
if(typeof document!=='undefined'){
 const panel=document.querySelector('#map-march-timers'),list=panel?.querySelector('ul'),map=document.querySelector('#map'),world=document.querySelector('#world');
 if(panel&&list&&map&&world){
  const hud=layoutMapMarchTimers({panel,list,read:()=>world.contentWindow?.FoundationMapMarchStatus?.(),
   focus:(slot,token)=>{
    if(document.hidden||map.hidden)return;
    try{
     const child=world.contentWindow;
     if(child?.location.origin===location.origin)child.FoundationFocusMapMarch?.(slot,token);
    }catch{} // Navigation or an inaccessible frame cannot focus a march.
   }});
  const refresh=()=>{if(!document.hidden&&!map.hidden)hud.refresh();};
  world.addEventListener('load',refresh);
  document.addEventListener('visibilitychange',refresh);
  window.addEventListener('hashchange',refresh);
  // No animation loop while another screen or a different browser tab is open.
  let timer=0;
  function align(){
   refresh();clearInterval(timer);timer=!document.hidden&&!map.hidden?setInterval(refresh,400):0;
  }
  new MutationObserver(align).observe(map,{attributes:true,attributeFilter:['hidden']});
  document.addEventListener('visibilitychange',align);
  align();
 }
}
