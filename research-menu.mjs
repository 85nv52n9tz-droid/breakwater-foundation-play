import {branches} from './research-data.mjs?v=1';
import {key,nodes,stockNames,initial,restore,quote,begin,collect} from './research-engine.mjs?v=1';
const dom=(tag,cls,txt)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(txt!==undefined)el.textContent=txt;return el};
const clock=ms=>{const n=Math.ceil(Math.max(0,ms)/1000);return Math.floor(n/60)+':'+String(n%60).padStart(2,'0')};
const suffix='assets/research/';
export function mountResearch(root){
 if(!root)return;
 let selected=null,choice=null,state=initial(),canSave=true,announcement='';
 try{state=restore(localStorage.getItem(key))}catch{canSave=false}
 const store=()=>{try{localStorage.setItem(key,JSON.stringify(state))}catch{canSave=false}};
 const top=dom('div','res-top'),back=dom('a','res-back','Command'),wallet=dom('div','res-stock');
 back.href='#command';top.append(back,wallet);root.append(top);
 const picker=dom('div','res-picker'),tree=dom('div','res-tree'),detail=dom('article','res-detail'),job=dom('div','res-job'),notice=dom('p','res-notice');
 notice.setAttribute('role','status');root.append(job,picker,tree,detail,notice);
 const resources=stockNames.map(name=>{const slot=dom('span',null,name),out=dom('b');slot.append(out);wallet.append(slot);return out});
 const taskLabel=dom('p','res-task-label'),progress=dom('progress'),collectButton=dom('button','res-action');
 progress.max=100;progress.setAttribute('aria-label','Research progress');collectButton.type='button';job.append(taskLabel,progress,collectButton);
 const caption=dom('p','res-indicator','Local research supplies');picker.append(caption);
 const choose=(b,focus=true)=>{selected=b;choice=null;announcement='';render();root.scrollTop=0;if(focus)tree.querySelector('button')?.focus({preventScroll:true})};
 for(const [i,b] of branches.entries()){
  const button=dom('button','res-branch'),copy=dom('span','res-branch-label'),art=dom('img','res-branch-emblem');
  const title=dom('img','res-branch-title-render'),fallback=dom('span','res-branch-title-fallback',b.name);
  title.alt='';title.setAttribute('aria-hidden','true');title.width=608;title.height=84;
  title.onload=()=>copy.setAttribute('data-title-ready','');
  title.onerror=()=>copy.removeAttribute('data-title-ready');
  copy.append(fallback,title);title.src=suffix+'lettering/'+b.id+'-hangar-match-v5.webp';
  button.type='button';art.src=suffix+b.art+'.webp';art.alt='';art.width=108;art.height=72;button.dataset.branch=b.id;
  const rank=dom('small','res-branch-rank',['I','II','III','IV','V'][i]);
  rank.setAttribute('aria-hidden','true');button.append(rank,copy,art);
  picker.append(button);button.onclick=()=>choose(b);
 }
 const treeTop=dom('div','res-tree-top'),branchBack=dom('button','res-back','Branches'),branchName=dom('h2'),board=dom('div','res-board');
 branchBack.type='button';treeTop.append(branchBack,branchName);tree.append(treeTop,board);let drawn=null,cells=[];
 branchBack.onclick=()=>{selected=null;choice=null;announcement='';render();root.scrollTop=0;picker.querySelector('button')?.focus({preventScroll:true})};
 const wires=(branch)=>{
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('aria-hidden','true');
  const height=(1+Math.max(...branch.nodes.map(n=>n.row)))*90;
  svg.setAttribute('viewBox','0 0 300 '+height);svg.setAttribute('preserveAspectRatio','none');
  for(const child of branch.nodes)for(const p of child.parents){
   const parent=branch.nodes[p],x=parent.col*100+50,y=parent.row*90+68,x2=child.col*100+50,y2=child.row*90+20,m=(y+y2)/2;
   const path=document.createElementNS('http://www.w3.org/2000/svg','path');
   path.setAttribute('d','M'+x+' '+y+' V'+m+' H'+x2+' V'+y2);
   svg.append(path);
  }
  return svg;
 };
 function draw(){
  drawn=selected; branchName.textContent=selected.name; board.dataset.branch=selected.id;
  board.replaceChildren(wires(selected));
  cells=selected.nodes.map(n=>{
   const cell=dom('button','res-node'),m=dom('small');
   cell.type='button';cell.style.gridColumn=n.col+1;cell.style.gridRow=n.row+1;
   cell.append(dom('b',null,n.name),m);board.append(cell);
   cell.onclick=()=>{choice=n;announcement='';render();detail.scrollIntoView({block:'nearest'})};
   return {n,cell,m};
  });
 }
 const title=dom('h3'),desc=dom('p'),tags=dom('p','res-quote'),gate=dom('p','res-gate'),action=dom('button','res-action','Start research');
 action.type='button';detail.append(title,desc,tags,gate,action);
 function render(){
  resources.forEach((r,i)=>{r.textContent=state.stock[i]});
  const active=state.job,now=Date.now();job.hidden=!active;
  if(active){
   progress.value=100*Math.max(0,Math.min(1,(now-active.start)/(active.end-active.start)));
   const ready=now>=active.end;
   taskLabel.textContent=nodes[active.id].name+(ready?' · Complete':' · '+clock(active.end-now));
   collectButton.textContent='Collect';collectButton.disabled=!ready;
  }
  picker.hidden=!!selected;tree.hidden=!selected;detail.hidden=!choice;
  if(selected){
   if(drawn!==selected)draw();
   for(const {n,cell,m} of cells){
    const q=quote(state,n.id); cell.setAttribute('aria-pressed',String(choice?.id===n.id));
    m.textContent=q.rank?'Rank '+q.rank:n.hq===1?'HQ 1':'HQ '+n.hq;cell.dataset.open=String(n.hq===1||!!q.rank);
   }
  }
  if(choice){
   const q=quote(state,choice.id);
   title.textContent=choice.name;desc.textContent=choice.desc;
   tags.textContent=q.cost.map((n,i)=>n+' '+stockNames[i].toLowerCase()).join(' · ')+' · '+clock(q.time*1000);
   gate.textContent=q.why;action.disabled=!q.enabled;action.textContent='Research rank '+(q.rank+1);
  }
  const msg=announcement||(!canSave?'Storage unavailable. Research will not save after closing.':'');
  if(notice.textContent!==msg)notice.textContent=msg;
 }
 action.onclick=()=>{if(choice&&begin(state,choice.id,Date.now())){store();announcement='Research started.';render();job.scrollIntoView({block:'nearest'})}};
 collectButton.onclick=()=>{const j=state.job,result=collect(state,Date.now());if(result){store();if(canSave)window.FoundationSignalSiege?.record('research',1,j.end,j.id+':'+j.start);announcement=nodes[result.id].name+' rank '+result.rank+' recorded.';render()}};
 window.addEventListener('storage',e=>{if(e.key===key){state=restore(e.newValue);render()}});
 setInterval(()=>{if(!root.hidden&&state.job)render()},1000);
 render();return {refresh:render};
}
