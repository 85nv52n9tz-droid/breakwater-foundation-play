const asset=name=>new URL('./'+name,import.meta.url).href;
const BANK=4*3600000;
export const productionKeys=['Signal data','AI salvage','Cells'];
const supplies=[
 ['Signal data','Signal Data','Signal station','frontier-signal-data'],
 ['AI salvage','AI Salvage','Salvage station','frontier-ai-salvage'],
 ['Cells','Energy Cells','Cells station','frontier-cells']
];
const timeFmt=ms=>{const m=Math.max(0,Math.floor((Number.isFinite(ms)?ms:0)/60000)),d=Math.floor(m/1440),h=Math.floor((m%1440)/60),min=m%60,n=x=>String(x).padStart(2,'0');return d?d+'d '+n(h)+'h':m===0?'0m '+Math.max(0,Math.floor((ms??0)/1000))+'s':n(h)+'h '+n(min)+'m';};
const fmt=n=>Math.round(n??0).toLocaleString('en-GB');
export function mountOfflineRecovery({bridge,doc=document}){
 const link=doc.createElement('link');link.rel='stylesheet';link.href=asset('offline-recovery.css?v=1');doc.head.append(link);
 const dialog=doc.createElement('dialog');dialog.className='of-dialog';dialog.setAttribute('aria-labelledby','of-title');dialog.innerHTML=
 '<article class="of-panel"><header class="of-header"><div class="of-station-icon"><img src="'+asset('ember-frontier/assets/map-controls/hq-hangar.webp')+'" alt=""></div><div><small><i></i> HQ TRANSMISSION / 07</small><h2 id="of-title">WELCOME BACK</h2><p>OFFLINE PRODUCTION REPORT</p></div></header>'+
 '<div class="of-story"><span aria-hidden="true">▸</span><p></p></div><div class="of-time-plate"><div><small data-of-time-label>TIME AWAY</small><strong data-of-away></strong></div><div><small>BANKED PRODUCTION</small><strong data-of-credited></strong></div></div>'+
 '<div class="of-cap"><div><span data-of-cap></span><span data-of-fraction></span></div><progress max="'+BANK+'" value="0" aria-label="Production capacity"></progress><p></p></div>'+
 '<section class="of-manifest"><header><h3>RECOVERED SUPPLIES</h3><span data-of-hq></span></header>'+supplies.map(([k,name,sub,art])=>'<div class="of-row"><img src="'+asset('assets/dock-supplies/v4/'+art+'.webp')+'" alt=""><div><strong>'+name+'</strong><small>'+sub+'</small></div><b data-of-resource="'+k+'">+0</b></div>').join('')+'</section>'+
 '<footer><button type="button" class="of-collect">COLLECT SUPPLIES</button><p role="status" class="of-note"></p><button type="button" class="of-later">LATER</button></footer></article>';
 const game=doc.getElementById('game')??doc.body;doc.body.append(dialog);
 const reopen=doc.createElement('button');reopen.type='button';reopen.className='of-reopen';reopen.hidden=true;reopen.textContent='HQ supplies ready';game.append(reopen);
 const get=s=>dialog.querySelector(s);
 let lastShownAt=null,current=null,manual=false,claimed=false,busy=false,collectId=null;
 function update(r,{keepClaim=false}={}){
  if(!r)return;current=r;
  if(!keepClaim){claimed=false;collectId=null;}
  const raw=r.absenceMs??0;
  get('#of-title').textContent=manual?'HQ PRODUCTION':'WELCOME BACK';
  get('.of-header p').textContent=manual?'STATION PRODUCTION REPORT':'OFFLINE PRODUCTION REPORT';
  get('.of-story p').textContent='Commander, the base remained on alert. While you were away, HQ stations continued recovering supplies under AI-containment protocols.';
  get('[data-of-time-label]').textContent='LAST ABSENCE';get('[data-of-away]').textContent=timeFmt(raw);get('[data-of-credited]').textContent=timeFmt(r.creditedMs);
  get('[data-of-cap]').textContent=r.capReached?'4-HOUR PRODUCTION LIMIT REACHED':'PRODUCTION BELOW 4-HOUR LIMIT';
  get('[data-of-fraction]').textContent=r.capReached?'4h / 4h':Math.floor(r.creditedMs/60000)+'m / 4h';
  get('.of-cap progress').value=Math.min(BANK,r.creditedMs??0);
  get('.of-cap p').textContent=r.capReached?'Offline recovery reached its limit. Active production continues.':'Offline supplies are capped at four hours; active production is automatic.';
  get('[data-of-hq]').textContent='HQ '+String(r.hq).padStart(2,'0')+' STATIONS';
  for(const row of dialog.querySelectorAll('[data-of-resource]'))row.textContent='+'+fmt(r.rewards?.[row.dataset.ofResource]);
  get('.of-collect').disabled=busy||claimed||!r.claimable;
  get('.of-collect').textContent=claimed?'✓ SUPPLIES COLLECTED':'COLLECT SUPPLIES';
  get('.of-note').textContent=claimed?'Resources added to your existing wallet.':r.claimable?'Your resource totals update when you collect.':'No full resource units are ready yet.';
  get('.of-later').textContent=claimed?'CLOSE':'LATER';
 }
 function open({isManual=true}={}){
  const api=bridge(),r=api?.offlineView?.();if(!r)return false;
  manual=isManual;update(r);if(!dialog.open)dialog.showModal();reopen.hidden=true;
  if(r.at!==undefined)lastShownAt=r.at;
  return true;
 }
 function refresh(){
  const r=bridge()?.offlineView?.();if(!r)return;
  if(dialog.open){if(!claimed&&!busy)update(r);return;}
  // Return modal is driven by a persisted actual return receipt, not active
  // ticks. If another modal is active, postpone until it closes.
  if(!doc.hidden&&r.claimable&&Number.isFinite(r.at)&&r.at!==lastShownAt&&!doc.querySelector('dialog[open]')){
   open({isManual:false});return;
  }
  reopen.hidden=!r.claimable;
 }
 get('.of-later').onclick=()=>dialog.close();reopen.onclick=()=>open({isManual:false});
 get('.of-collect').onclick=async()=>{
  if(busy||claimed)return;const api=bridge();if(!api?.offlineClaim)return;
  busy=true;get('.of-collect').disabled=true;
  try{
   const out=await api.offlineClaim();
   if(out?.ok&&out.receipt){claimed=true;collectId=out.receipt.id;const displayed={...current,rewards:out.receipt.rewards};update(displayed,{keepClaim:true});}
   else {get('.of-note').textContent=out?.reason==='campaign-changed'?'Another tab saved this game. Refresh to continue.':'Supplies could not be collected yet.';}
  }catch{get('.of-note').textContent='Supplies could not be collected. Your bank remains saved.';}
  finally{busy=false;get('.of-collect').disabled=claimed||!current?.claimable;}
 };
 dialog.addEventListener('close',refresh);doc.addEventListener('visibilitychange',refresh);const timer=setInterval(refresh,1000);refresh();
 return {refresh,stop(){clearInterval(timer);dialog.remove();reopen.remove();link.remove();doc.removeEventListener('visibilitychange',refresh);}};
}
