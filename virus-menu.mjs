import {createVirusIdle,mountVirusIdle,virusIdleSource} from './virus-idle.mjs?v=clock-clean-2';
import {strainArtwork,strainTierArtwork} from './strain-artwork.mjs?v=native-idle-v2';
import {edgeScanSVG} from './edge-scan.mjs?v=1';
import {goldRimProjection} from './virus-rim-projection.mjs?v=1';
import {wormRimProjection} from './worm-rim-projection.mjs?v=mechanical-v3';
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
  const lowerTitle=get('#lab-strain-title'),lowerHQ=get('.lab-tier-requirement'),lowerArt=get('.lab-tier-engraving');
  const legend=get('.lab-tier-legend');
  function showTierLegend(labIndex,tierIndex,variant){
    const [name,hq]=variant;
    const req=hq===1?'HQ 1 · Open':'Requires HQ '+hq;
    if(lowerTitle.textContent!==name)lowerTitle.textContent=name;
    if(lowerHQ.textContent!==req)lowerHQ.textContent=req;
    const source='assets/lab/lower-cast/tier-'+(labIndex*marks.length+tierIndex)+'.webp';
    if(lowerArt.getAttribute('src')!==source){
      legend.removeAttribute('data-engraving-ready');lowerArt.src=source;
    }
  }
  lowerArt.addEventListener('load',()=>{
    if(lowerArt.naturalWidth>0&&lowerArt.currentSrc.endsWith(lowerArt.getAttribute('src')))legend.setAttribute('data-engraving-ready','');
  });
  lowerArt.addEventListener('error',()=>legend.removeAttribute('data-engraving-ready'));
  const resourceNodes=supplies.map(label=>{const node=el('span',null,label),n=el('b');node.append(n);balance.append(node);return n});
  const edgeMarkup=goldRimProjection?edgeScanSVG(goldRimProjection):'';
  const wormEdgeMarkup=wormRimProjection?edgeScanSVG(wormRimProjection):'';
  const idle=createVirusIdle(mountVirusIdle);
  const reducedMotion=window.matchMedia?.('(prefers-reduced-motion: reduce)');
  const visibleCard=card=>{
    if(!card?.getBoundingClientRect||!root.getBoundingClientRect)return !!card;
    const c=card.getBoundingClientRect(),r=root.getBoundingClientRect();
    return Math.min(c.bottom,r.bottom,window.innerHeight??r.bottom)>Math.max(c.top,r.top,0)
      &&Math.min(c.right,r.right,window.innerWidth??r.right)>Math.max(c.left,r.left,0);
  };
  function syncIdle(){
    const card=cards[selected];
    const poster=card?.querySelector('.lab-choice-art');
    const active=poster&&!root.hidden&&!document.hidden&&visibleCard(card);
    const rate=reducedMotion?.matches?0.72:1;
    idle.update(active?poster:null,active?virusIdleSource(selected,tier):null,rate);
  }
  root.addEventListener('scroll',syncIdle,{passive:true});
  window.addEventListener('resize',syncIdle,{passive:true});

  const syncEdgeSleep=()=>{if(document.hidden)root.setAttribute('data-edge-suspended','');else root.removeAttribute('data-edge-suspended');};
  document.addEventListener?.('visibilitychange',()=>{syncEdgeSleep();syncIdle();});
  syncEdgeSleep();
  const edgeVisibility=typeof IntersectionObserver==='function' ? new IntersectionObserver(entries=>{
    for(const record of entries){
      const edge=record.target.querySelector('.lab-edge-light');
      if(!edge)continue;
      if(record.isIntersecting)edge.removeAttribute('data-edge-occluded');else edge.setAttribute('data-edge-occluded','');
    }
    syncIdle();
  },{root}) : null;
  const cards=labs.map((lab,i)=>{
    const b=el('button','lab-choice');b.type='button';
    const hq=lab.tiers[0][1],name=el('strong','lab-choice-name',lab.name),bay=el('small','lab-choice-bay',lab.bay);
    const req=el('small','lab-choice-hq',hq===1?'HQ 1 · Open':'Requires HQ '+hq);
    const copy=el('span','lab-choice-copy'),legend=el('span','lab-choice-legend'),ink=el('img','lab-choice-engraving');
    ink.alt='';ink.setAttribute('aria-hidden','true');ink.decoding='async';
    ink.addEventListener('load',()=>{if(ink.naturalWidth>0)legend.setAttribute('data-engraving-ready','')});
    ink.addEventListener('error',()=>legend.removeAttribute('data-engraving-ready'));
    legend.append(name,req,ink);copy.append(legend,bay);
    ink.src='assets/lab/lower-cast/family-'+i+'.webp';
    const prop=el('img');prop.className='lab-choice-art';prop.src=strainArtwork[i];prop.alt='';prop.width=76;prop.height=70;
    const edge=el('span','lab-edge-light');
    edge.setAttribute('aria-hidden','true');
    edge.hidden=true;
    const syncEdge=()=>{
      edge.hidden=!(edge.innerHTML&&prop.complete&&prop.naturalWidth>0&&prop.currentSrc?.endsWith(prop.getAttribute('src')));
    };
    prop.addEventListener('load',()=>{syncEdge();syncIdle();});
    prop.addEventListener('error',()=>{syncEdge();syncIdle();});
    b.append(copy,prop,edge);
    list.append(b);
    if(edgeVisibility){edge.setAttribute('data-edge-occluded','');edgeVisibility.observe(b);}
    b.addEventListener('click',()=>{selected=i;tier=0;qty=1;notice='';refresh()});
    return b;
  });
  if(reducedMotion?.addEventListener)reducedMotion.addEventListener('change',syncIdle);
  else reducedMotion?.addListener?.(syncIdle);
  if(typeof MutationObserver==='function')new MutationObserver(syncIdle).observe(root,{attributes:true,attributeFilter:['hidden']});
  window.addEventListener('pagehide',()=>idle.update(null,null));
  window.addEventListener('pageshow',syncIdle);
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
    cards.forEach((b,i)=>{
      const current=i===selected, choiceTier=current?tier:0;
      b.setAttribute('data-art-pose',i+'-'+choiceTier);
      b.setAttribute('aria-pressed',String(current));
      const art=b.querySelector('.lab-choice-art'), asset=strainTierArtwork(i,choiceTier);
      const edge=b.querySelector('.lab-edge-light');
      if(art.getAttribute('src')!==asset){edge.hidden=true;art.setAttribute('src',asset);}
      const markup=i===0?wormEdgeMarkup:edgeMarkup;
      const edgeAsset=current&&markup?asset:'';
      if(edge.getAttribute('data-edge-asset')!==edgeAsset){
        edge.setAttribute('data-edge-asset',edgeAsset);
        edge.innerHTML=edgeAsset?markup:'';
        edge.hidden=!(edgeAsset&&art.complete&&art.naturalWidth>0&&art.currentSrc?.endsWith(asset));
      }
    });
    syncIdle();
    tierButtons.forEach((b,i)=>{
      b.setAttribute('aria-pressed',String(i===tier));
      b.querySelector('small').textContent=lab.tiers[i][1]===1?'Open':'HQ '+lab.tiers[i][1];
      b.setAttribute('aria-label','Tier '+marks[i]+': '+lab.tiers[i][0]+', '+(lab.tiers[i][1]===1?'open':'requires HQ '+lab.tiers[i][1]));
    });
    showTierLegend(selected,tier,variant);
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
