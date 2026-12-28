// Read-only presentation adapter: only completed scouts and currently visible sites.
export function discoveredSites(sites,states,visible,supportVisible,homeId){
 const done=new Map(Object.entries(states).filter(([,s])=>s.phase==='revealed').map(([key,s])=>[s.target.id,{key,state:s}]));
 return sites.filter(s=>s.id===homeId||visible(s)&&(done.has(s.id)||supportVisible(s))).map(s=>({...s,reportKey:done.get(s.id)?.key??null}));
}
export function mountSurvey({button,panel,select,summary,record,inspect,report,close,getSites,getReport,getView,setView,focus,isBusy,project}){
 let active=false,current=null,saved=null,lastSignature='';
 function refresh(){if(!active)return;if(isBusy()){hide(true);return}const list=getSites(),sig=list.map(s=>s.id).join('|');if(sig!==lastSignature){lastSignature=sig;const prev=current?.id;select.replaceChildren(...list.map(s=>{let o=document.createElement('option');o.value=s.id;o.textContent=s.name||s.label||s.id.replaceAll('-',' ');return o}));current=list.find(s=>s.id===prev)||list[0]||null;if(current)select.value=current.id;update()}else if(current&&!list.some(s=>s.id===current.id)){current=null;update()}}
 function update(){const name=current?.name||current?.label||current?.id?.replaceAll('-',' ');summary.textContent=current?name+' · '+(current.role==='hq'?'Home district':current.role==='heart'?'AI stronghold':current.role==='gather'?'Human gathering site':'Discovered infrastructure'):'No discovered sites';inspect.disabled=!current;report.disabled=!current||!getReport(current);record.hidden=true;inspect.textContent=saved?'Restore View':'Inspect View'}
 function hide(restore){if(restore&&saved){if(!isBusy())setView(saved);saved=null}active=false;panel.hidden=true;button.setAttribute('aria-pressed','false');record.hidden=true}
 function open(){if(isBusy())return;active=true;lastSignature='';panel.hidden=false;button.setAttribute('aria-pressed','true');refresh()}
 button.onclick=()=>active?hide(true):open();close.onclick=()=>hide(true);
 select.onchange=()=>{if(saved){setView(saved);saved=null}current=getSites().find(s=>s.id===select.value)||null;update()};
 inspect.onclick=()=>{if(!current||isBusy())return;if(saved){setView(saved);saved=null}else{saved=getView();focus(current)}inspect.textContent=saved?'Restore View':'Inspect View'};
 report.onclick=()=>{if(!current||isBusy())return;const line=getReport(current);if(line){record.textContent=line;record.hidden=!record.hidden}};
 function tap(x,y){if(!active||isBusy())return;let list=getSites().map(s=>({s,p:project(s)})).filter(q=>q.p[2]<=1).map(q=>({...q,d:Math.hypot(q.p[0]-x,q.p[1]-y)})).sort((a,b)=>a.d-b.d);if(list[0]?.d<=35){if(saved){setView(saved);saved=null}current=list[0].s;select.value=current.id;update()}}
 return {refresh,tap,close:()=>hide(true)}
}
