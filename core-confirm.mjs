let pending=false;
const art=new URL('./assets/dock-supplies/v4/frontier-prism-cores.webp',import.meta.url).href;
export function confirmCore(cores,action,{note='Only the timer changes. All other costs still apply.'}={}){
 if(pending||!Number.isSafeInteger(cores)||cores<1)return Promise.resolve(false);
 return new Promise(resolve=>{
  pending=true;
  const box=document.createElement('dialog');box.className='core-confirm';box.setAttribute('aria-label','Confirm Prism Core spend');
  const el=(tag,cls,text)=>{const n=document.createElement(tag);n.className=cls;if(text)n.textContent=text;return n;};
  const eyebrow=el('small','core-kicker','PRISM CORE · SPEED-UP'),title=el('h2','core-title',action),image=el('img','core-art');image.src=art;image.alt='Prism Core';
  const amount=el('strong','core-count',cores+' Prism Core'+(cores===1?'':'s')),description=el('p','core-note',note),actions=el('div','core-actions');
  const cancel=el('button','core-cancel','Cancel'),spend=el('button','core-spend','Spend '+cores+' Core'+(cores===1?'':'s'));cancel.type=spend.type='button';cancel.autofocus=true;
  let settled=false;const done=yes=>{if(settled)return;settled=true;pending=false;box.close();box.remove();resolve(yes)};
  cancel.onclick=()=>done(false);spend.onclick=()=>done(true);box.addEventListener('cancel',e=>{e.preventDefault();done(false)});box.addEventListener('close',()=>done(false));
  actions.append(cancel,spend);box.append(eyebrow,title,image,amount,description,actions);document.body.append(box);
  try{box.showModal();cancel.focus({preventScroll:true})}catch{done(false)}
 });
}
