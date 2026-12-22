const GAP=6;
export function objectiveInset(consoleBox,objectiveBox,visible){
 if(!visible||!objectiveBox||!consoleBox||objectiveBox.height<=0||
  objectiveBox.bottom<=consoleBox.top||objectiveBox.top>=consoleBox.bottom)return 0;
 return Math.ceil(Math.max(0,consoleBox.bottom-objectiveBox.top+GAP));
}
export function watchFleetObjective(doc,win){
 const consoleNode=doc.getElementById('fleet-console'),objective=doc.getElementById('empPanel'),dock=doc.getElementById('map-dock');
 if(!consoleNode||!objective||!dock)return null;
 let previous=-1;
 const measure=()=>{
  const visible=consoleNode.dataset.open==='true'&&!objective.hidden&&
   win.getComputedStyle(objective).visibility==='visible';
  const inset=visible?objectiveInset(consoleNode.getBoundingClientRect(),objective.getBoundingClientRect(),true):0;
  if(inset===previous)return;
  previous=inset;
  if(inset)consoleNode.style.setProperty('--fleet-objective-inset',inset+'px');
  else consoleNode.style.removeProperty('--fleet-objective-inset');
 };
 const schedule=measure;
 const resize=typeof win.ResizeObserver==='function'?new win.ResizeObserver(schedule):null;
 for(const node of [consoleNode,objective,dock])resize?.observe(node);
 const mutation=new win.MutationObserver(schedule);
 mutation.observe(consoleNode,{attributes:true,attributeFilter:['data-open']});
 mutation.observe(objective,{subtree:true,attributes:true,attributeFilter:['hidden','class','style','open'],childList:true,characterData:true});
 win.addEventListener('resize',schedule,{passive:true});
 win.visualViewport?.addEventListener('resize',schedule,{passive:true});
 win.visualViewport?.addEventListener('scroll',schedule,{passive:true});
 measure();return {measure};
}
if(typeof document!=='undefined')watchFleetObjective(document,window);
