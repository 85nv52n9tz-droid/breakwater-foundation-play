import {escapeText as e,seconds} from './dock-panels-core.mjs';
const date=t=>new Date(t).toISOString().slice(0,16).replace('T',' ')+' UTC';
const fmt=n=>Number(n??0).toLocaleString('en-GB');
let batch=1;
export function renderSector4(view){
 if(!view?.ok)return '<section class="dock-screen-tray"><h2>Refinery & Meridian Exchange</h2><p class="dock-screen-muted">'+e(view?.reason??'Connecting to supply ledger…')+'</p></section>';
 const job=view.job;
 const cards=lane=>view.recipes.filter(r=>r.lane===lane).map(r=>{
 const why=r.reason|| (batch>r.left?'Daily batch limit':view.wallet[r.input]<r.unitIn*batch?'Insufficient supplies':'');
 return '<article class="s4-card"><h3>'+e(r.label)+'</h3><div class="s4-flow"><span>Spend <b>'+fmt(r.unitIn*batch)+' '+e(r.input)+'</b></span><i>→</i><span>Receive <b>'+fmt(r.unitOut*batch)+' '+e(r.output)+'</b></span></div><small>'+e(why||(lane==='refine'?seconds(r.durationMs*(1+(batch-1)*.75))+' refining · collect on completion':'Immediate • exchange fee included'))+'</small><button type="button" data-s4-action="'+lane+'" data-s4-route="'+r.id+'" '+(why?'disabled':'')+'>'+ (lane==='refine'?'Start refining':'Exchange')+'</button></article>';
 }).join('');
 return '<section class="dock-screen-tray s4"><h2>Industrial supply network</h2><p class="dock-screen-muted">Use surplus supplies to cover shortages. Conversion loses value; gathering remains the efficient source. No Prism Cores or premium purchases.</p><div class="s4-wallet">'+Object.entries(view.wallet).filter(([k])=>k!=='Prism Cores').map(([k,n])=>'<span>'+e(k)+' <b>'+fmt(n)+'</b></span>').join('')+'</div><div class="s4-counts">Batch size '+[1,2,3].map(n=>'<button type="button" data-s4-batch="'+n+'" aria-pressed="'+(batch===n)+'">'+n+'</button>').join('')+'</div><p class="dock-screen-muted">Daily limits reset '+date(view.resetAt)+'</p><h2>Refinery · '+view.refineLeft+'/6 batches left</h2>'+(job?'<article class="s4-card s4-active"><h3>Refining batch ×'+job.batch+'</h3><p>'+fmt(job.amount)+' '+e(job.output)+' · '+seconds(job.remainingMs)+'</p><button type="button" data-s4-action="collect" data-s4-id="'+e(job.id)+'" '+(job.remainingMs?'disabled':'')+'>Collect refined supplies</button></article>':'')+cards('refine')+'<h2>Meridian Exchange · '+view.exchangeLeft+'/4 batches left</h2>'+cards('exchange')+'<h2>Transaction record</h2><ul class="dock-screen-list">'+(view.ledger.length?view.ledger.map(x=>'<li><span>'+e(x.text)+'</span><small>'+date(x.t)+'</small></li>').join(''):'<li>No transactions yet</li>')+'</ul><p id="s4-feedback" aria-live="polite"></p></section>';
}
// The dock owns tab rendering; this only handles actions and never accesses a second wallet.
export function bindSector4(root,world,refresh){
 let busy=false;
 root?.addEventListener('click',async event=>{
  const b=event.target.closest?.('[data-s4-batch],[data-s4-action]');if(!b)return;
  if(b.dataset.s4Batch){batch=Number(b.dataset.s4Batch);refresh();return;}
  if(busy||b.disabled)return;busy=true;b.disabled=true;
  try{
   const bridge=world.contentWindow.FoundationEconomy;
   const r=await bridge.sector4Action({type:b.dataset.s4Action,route:b.dataset.s4Route,id:b.dataset.s4Id,batch});
   refresh();const feedback=root.querySelector('#s4-feedback');if(feedback)feedback.textContent=r?.message??r?.reason??'Transaction failed';
  }catch{refresh();const feedback=root.querySelector('#s4-feedback');if(feedback)feedback.textContent='Supply ledger unavailable';}
  finally{busy=false;}
 });
}
