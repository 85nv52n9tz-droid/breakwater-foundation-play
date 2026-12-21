import {strainArtwork,glassWormMount} from './strain-artwork.mjs?v=depth-1';
import {receiveLabSupplies} from './signal-siege-foundation.mjs';
import {labs,supplies,marks,key,restore,initial,quote,start,collect} from './virus-training.mjs?v=1';

export function mountVirusLab(root){
  const get=s=>root.querySelector(s);
  const el=(tag,cls,value)=>{const node=document.createElement(tag);if(cls)node.className=cls;if(value)node.textContent=value;return node};
  const fmt=n=>String(n).padStart(2,'0');
  const clock=ms=>{const s=Math.ceil(Math.max(0,ms)/1000);return Math.floor(s/60)+':'+fmt(s%60)};
  let selected=0,tier=0,qty=1,notice='',state=initial(),canSave=true;
  try{state=restore(localStorage.getItem(key));}catch{canSave=false}
  function persist(){try{localStorage.setItem(key,JSON.stringify(state));}catch{canSave=false}}
  const balance=get('.lab-balances'), list=get('.lab-strains'), tiers=get('.lab-tiers'), stats=get('.lab-stats'),
    submit=get('button[type=submit]'),form=get('form'),job=get('.lab-job'),progress=get('progress'),finish=get('[data-collect]'),
    quoteLine=get('.lab-quote'), readout=get('.lab-notice');
  const resourceNodes=supplies.map(label=>{const node=el('span',null,label),n=el('b');node.append(n);balance.append(node);return n});
  const cards=labs.map((lab,i)=>{
    const b=el('button','lab-choice');b.type='button';
    const name=el('strong','lab-choice-name',lab.name),bay=el('small',null,lab.bay+' · HQ '+lab.tiers[0][1]);
    const copy=el('span','lab-choice-copy');copy.append(name,bay);
    const prop=el('img');prop.className='lab-choice-art';prop.src=strainArtwork[i];prop.alt='';prop.width=76;prop.height=70;
    if(i===0){const cradle=el('img');cradle.alt='';cradle.className='lab-choice-cradle';cradle.src=glassWormMount;cradle.width=80;cradle.height=52;b.dataset.strain='glass-worm';b.append(copy,cradle,prop);}
    else b.append(copy,prop);
    list.append(b);
    b.addEventListener('click',()=>{selected=i;tier=0;qty=1;notice='';refresh()});
    return b;
  });
  const tierButtons=marks.map((mark,i)=>{
    const b=el('button','lab-tier');b.type='button';b.append(el('b',null,'Tier '+mark),el('small'));
    tiers.append(b);b.addEventListener('click',()=>{tier=i;qty=1;notice='';refresh()});return b;
  });
  const statNodes=['Attack','Guard','Gather'].map(label=>{const node=el('span',null,label),n=el('b');node.append(n);stats.append(node);return n});
  function refresh(){
    if(receiveLabSupplies(state,window.FoundationSignalSiege?.payouts?.()??[]))persist();
    const lab=labs[selected], variant=lab.tiers[tier], q=quote(state,selected,tier,qty);
    const active=state.job, now=Date.now();
    resourceNodes.forEach((node,i)=>{node.textContent=state.balance[i]});
    cards.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===selected)));
    tierButtons.forEach((b,i)=>{
      b.setAttribute('aria-pressed',String(i===tier));
      b.querySelector('small').textContent=lab.tiers[i][1]===1?'Open':'HQ '+lab.tiers[i][1];
      b.setAttribute('aria-label','Tier '+marks[i]+': '+lab.tiers[i][0]+', '+(lab.tiers[i][1]===1?'open':'requires HQ '+lab.tiers[i][1]));
    });
    get('#lab-strain-title').textContent=variant[0];
    get('#lab-role').textContent=lab.role+' · '+lab.bay;
    get('.lab-stock b').textContent=state.stock[selected][tier];
    get('.lab-perk').textContent=lab.perk;
    stats.hidden=tier>0;
    statNodes.forEach((n,i)=>{n.textContent=lab.stats[i]});
    form.hidden=!!active;job.hidden=!active;
    get('output').textContent=qty;
    for(const b of root.querySelectorAll('[data-change]'))b.disabled=q.locked||qty+Number(b.dataset.change)<1||qty+Number(b.dataset.change)>5;
    submit.disabled=!q.enabled;
    submit.textContent=q.locked?'Locked':('Train '+qty);
    if(active){
      const done=now>=active.end;
      progress.value=100*Math.max(0,Math.min(1,(now-active.start)/(active.end-active.start)));
      finish.disabled=!done;
      finish.textContent=done?'Collect '+active.qty:'Training · '+clock(active.end-now);
      quoteLine.textContent=active.qty+' '+labs[active.lab].tiers[active.tier][0]+(done?' ready to collect':' in the queue');
    }else quoteLine.textContent=q.locked?'Unlocks at HQ '+variant[1]+'.':q.cost.map((n,i)=>n?n+' '+supplies[i].toLowerCase():'').filter(Boolean).join(' · ')+' · '+clock(q.time)+(q.affordable?'':' · Not enough lab supplies');
    const msg=notice||(!canSave?'Storage is unavailable. Training won’t save after closing this page.':'');
    if(readout.textContent!==msg)readout.textContent=msg;
  }
  form.addEventListener('click',e=>{const change=Number(e.target.closest('[data-change]')?.dataset.change);if(change){qty=Math.max(1,Math.min(5,qty+change));notice='';refresh()}});
  form.addEventListener('submit',e=>{e.preventDefault();if(start(state,selected,tier,qty,Date.now())){persist();notice='Batch queued.';refresh();}});
  finish.addEventListener('click',()=>{const j=state.job,n=collect(state,Date.now());if(n){persist();if(canSave)window.FoundationSignalSiege?.record('training',n,j.end,'lab:'+j.start);notice=n+(n===1?' unit':' units')+' added to reserve.';refresh()}});
  window.addEventListener('storage',e=>{if(e.key===key){state=restore(e.newValue);refresh()}});
  setInterval(()=>{if(!root.hidden&&state.job)refresh()},1000);
  refresh();return {refresh};
}
