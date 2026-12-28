'use strict';
const picks=[{id:'prism',name:'Prism Cores',qty:40,label:'40',desc:'120 minutes of timer value'},{id:'speed',name:'General speedups',qty:24,label:'24 × 1h',desc:'24 one-hour boosts'},{id:'alloy',name:'Iron supply',qty:20000,label:'20,000',desc:'Rare construction stock'},{id:'cache',name:'Resource shipment',qty:1,label:'1 large',desc:'Food, wood, coal & iron'}];
const side=[['Food',1000,'cache'],['Wood',1000,'cache'],['Coal',500,'cache'],['Iron',300,'alloy'],['Prism Cores',2,'prism'],['General speedups',1,'speed'],['Food',2500,'cache'],['Wood',2500,'cache'],['Coal',1000,'cache'],['Iron',600,'alloy'],['Prism Cores',3,'prism'],['General speedups',2,'speed'],['Amplifier',2,'mult'],['Amplifier',5,'mult']].map(([name,qty,id])=>({name,qty,id}));
const icon=(id)=>{const color={prism:'#70d3ce',speed:'#e9ae61',alloy:'#98b5cc',cache:'#a8b87c',mult:'#ffc86b'}[id]||'#96b3a6';const shape={prism:'<path d="M32 6 47 22 39 58 24 58 16 22Z" fill="#4d9597" stroke="#a9eeea" stroke-width="2"/><path d="M32 6 32 58 16 22Z" fill="#92ded7"/><path d="M32 6 47 22 32 27 16 22Z" fill="#c0ffed"/><path d="M32 27 39 58 32 58Z" fill="#2c6670"/>',speed:'<circle cx="32" cy="32" r="21" fill="#212e2b" stroke="#f2c17f" stroke-width="5"/><path d="M32 15v19l12 7" fill="none" stroke="#ffdc9f" stroke-width="4" stroke-linecap="round"/><path d="M23 4h18v7H23z" fill="#c3b788"/><path d="M32 51v5" stroke="#e9bd74" stroke-width="2"/>',alloy:'<path d="M10 23 29 11 50 18 56 38 40 53 17 45Z" fill="#63839b" stroke="#b5c5cc" stroke-width="2"/><path d="M10 23 34 29 50 18 29 11Z" fill="#bed1d2"/><path d="M34 29 40 53 56 38 50 18Z" fill="#354f60"/><path d="M16 29 29 33M43 24 47 36" stroke="#c3d0d0" stroke-width="2"/>',cache:'<path d="M7 21 25 10 57 20 57 48 39 57 7 45Z" fill="#64764c" stroke="#b7c19a" stroke-width="2"/><path d="M7 21 39 31 57 20 25 10Z" fill="#a2af78"/><path d="M39 31V57L57 48V20Z" fill="#46583b"/><path d="M18 25v24M49 25v25M7 33l32 10 18-10" stroke="#293d32" stroke-width="4"/>',mult:'<path d="M32 5 58 32 32 59 6 32Z" fill="#6a5833" stroke="#ffd680" stroke-width="2"/><path d="m34 13-15 21h11l-3 17 18-25H34Z" fill="#ffe3a4"/>'}[id]||'';return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="29" fill="'+color+'" opacity=".12" stroke="'+color+'" stroke-width="1"/>'+shape+'</svg>'};
const lock='<svg class="lock" viewBox="0 0 64 60" aria-hidden="true"><defs><linearGradient id="m" x1="0" x2="1"><stop stop-color="#84958a"/><stop offset=".48" stop-color="#526c64"/><stop offset="1" stop-color="#273d3b"/></linearGradient></defs><path d="M13 9 43 6 55 20 52 43 38 51 13 48 6 32Z" fill="#122322" stroke="#9caf9e" stroke-width="1.5"/><path d="M13 9 43 6 55 20 27 25 6 32Z" fill="url(#m)"/><path d="M27 25 55 20 52 43 38 51 27 39Z" fill="#2a413e" stroke="#6a8276"/><path d="M13 14 19 23 40 17 43 10M12 34l11 8" fill="none" stroke="#b9c6b4" opacity=".65"/><path d="M31 27h16v12H31z" fill="#0f2423" stroke="#728c79"/><circle cx="39" cy="33" r="2.3" fill="#d99165"/><circle cx="11" cy="31" r="1.8" fill="#73e0bb"/></svg>';
function shuffle(arr,rng=Math.random){let a=arr.slice();for(let i=a.length-1;i>0;i--){let j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function createRound(pick,rng){return shuffle([...side.map(a=>({...a})),{...pick,priority:true}],rng)}
function createModel(rng=Math.random){return {cycle:1,pick:null,round:[],opened:new Set,boost:1,ledger:{},done:false,scanning:false,begin(p){if(this.pick)return false;this.pick=p;this.round=createRound(p,rng);return true},reveal(i){if(!this.pick||this.done||this.opened.has(i)||i<0||i>=15||!Number.isInteger(i))return null;const a=this.round[i];this.opened.add(i);const prev=this.boost;let qty=a.qty;if(a.id==='mult'){this.boost=Math.max(prev,a.qty)}else{qty*=prev;this.boost=1;this.ledger[a.name]=(this.ledger[a.name]||0)+qty;}if(a.priority)this.done=true;return {...a,qty,multiplier:prev}},next(){if(!this.done)return false;this.cycle++;this.pick=null;this.round=[];this.opened.clear();this.boost=1;this.done=false;return true}}}
if(typeof module!=='undefined') module.exports={createModel,createRound,picks};
if(typeof document!=='undefined'){
const $=s=>document.querySelector(s);
let model=createModel(), results={}, stageRows=[], phase='choose', current=null, timer=0, token=0, reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const names=['Perimeter breach','Vault descent','Core extraction','Deep network'];
const fmt=n=>n.toLocaleString('en-GB');
function delay(ms,fn){const id=++token; clearTimeout(timer);timer=setTimeout(()=>{if(id===token)fn()},reduced?0:ms)}
function setPhase(p){phase=p;document.body.dataset.phase=p;render()}
function setMsg(s){$('#status').textContent=s}
function render(){
 const d=model.pick, opened=Object.keys(results).length;
 $('#cycle').textContent=String(model.cycle).padStart(2,'0');$('#mission').textContent=names[(model.cycle-1)%names.length];$('#seals').textContent=(15-opened)+' / 15 sealed';$('#stage').textContent='Depth '+(1+(model.cycle-1)%4)+' / 4';
 $('#choose').hidden=phase!=='choose';$('#active').hidden=phase==='choose';
 $('#remaining').textContent=(15-opened)+' sealed';$('#meter').style.width=(opened/15*100)+'%';
 $('#boost').innerHTML=model.boost>1?'<b>×'+model.boost+'</b> next reward':'<b>×1</b> clear signal';
 $('#hero').style.setProperty('--depth',String((model.cycle-1)%4+1));
 $('#hero').dataset.depth=(model.cycle-1)%4+1;
 if(d)$('#locked').innerHTML=icon(d.id)+'<div><strong>'+d.label+' · '+d.name+'</strong><small>Priority target / one hidden cache</small></div>';
 const grid=$('#grid');if(!grid.children.length) for(let i=0;i<15;i++){const b=document.createElement('button');b.addEventListener('click',()=>scan(i));grid.appendChild(b)}
 [...grid.children].forEach((b,i)=>{const a=results[i],scan=phase==='scan'&&current&&current.i===i;
 b.disabled=phase!=='ready'||!!a;b.className='tile'+(a?' opened':'')+(a?.priority?' priority':'')+(a?.id==='mult'?' mult':'')+(scan?' scanning':'')+(!a&&model.done&&!scan?' dormant':'');
 b.setAttribute('aria-label',a?'Cache '+(i+1)+': '+a.name+' '+a.qty:'Scan sealed cache '+(i+1));
 b.innerHTML=a?icon(a.id)+'<b>'+(a.id==='mult'?'×':'')+fmt(a.qty)+'</b><small>'+(a.priority?'TARGET':a.id==='mult'?'AMPLIFIER':a.name)+'</small>':'<div class="case"><div class="jaw left"></div><div class="jaw right"></div><i class="seam"></i><i class="sensor"></i><i class="slot"></i></div><span>'+String(i+1).padStart(2,'0')+'</span>';
 });
 $('#motion').textContent=reduced?'Motion: reduced':'Motion: full';$('#motion').setAttribute('aria-pressed',String(reduced));
 $('#skip').hidden=!['breach','scan','transfer'].includes(phase);$('#total').textContent=Object.values(model.ledger).length+' supply types';
}
function breach(){setPhase('breach');setMsg('Override accepted · physical seals retracting');delay(1100,()=>{setPhase('ready');setMsg('Vault breached · choose any sealed cache');$('#grid').firstElementChild.focus()})}
$('#choices').innerHTML=picks.map(p=>'<button class="choice" data-id="'+p.id+'">'+icon(p.id)+'<div><strong>'+p.label+'</strong><span>'+p.name+'</span><small>'+p.desc+'</small></div><i>›</i></button>').join('');
$('#choices').onclick=e=>{const b=e.target.closest('.choice');if(!b||phase!=='choose')return;if(model.begin(picks.find(p=>p.id===b.dataset.id)))breach()};
function scan(i){if(phase!=='ready')return;const reward=model.reveal(i);if(!reward)return;current={i,reward};render();setPhase('scan');setMsg('Cache '+String(i+1).padStart(2,'0')+' · verifying signal and releasing clamps');delay(1250,reveal)}
function reveal(){if(!current||phase!=='scan')return;const a=current.reward;results[current.i]=a;stageRows.push(a);setPhase('reveal');
 const msg=a.priority?'Priority shipment located':a.id==='mult'?'Signal amplifier seized':'Recoverable material found';setMsg(msg);
 $('#rewardTitle').textContent=a.priority?'TARGET LOCATED':a.id==='mult'?'AMPLIFIER ACTIVE':'CACHE OPEN';
 $('#rewardLabel').textContent=(a.id==='mult'?'×':'')+fmt(a.qty);
 $('#rewardName').textContent=a.name;
 $('#rewardArt').innerHTML=icon(a.id);$('#reward').dataset.type=a.priority?'priority':a.id==='mult'?'amp':'normal';
 $('#rewardInfo').textContent=a.id==='mult'?'Highest amplifier applies to your next non-amplifier reward.':a.multiplier>1?'Signal amplified · ×'+a.multiplier+' included in this amount':a.priority?'Selected priority reward confirmed.':'Secure this salvage in the virtual manifest.';
 $('#collect').textContent=a.id==='mult'?'Lock amplifier':'Transfer salvage';$('#reward').showModal();$('#collect').focus();
}
function transfer(){if(phase!=='reveal')return;$('#reward').close();setPhase('transfer');setMsg(current.reward.id==='mult'?'Amplifier connected to your next supply signal':'Cargo transfer complete · manifest updated');delay(580,afterTransfer)}
function afterTransfer(){if(phase!=='transfer')return;const a=current.reward;current=null;
 if(a.priority){setPhase('summary');$('#summaryTitle').textContent='Stage '+String(model.cycle).padStart(2,'0')+' secured';$('#summaryRows').innerHTML=stageRows.map(r=>'<div>'+icon(r.id)+'<span>'+r.name+(r.priority?' · target':'')+'</span><b>'+(r.id==='mult'?'×':'')+fmt(r.qty)+'</b></div>').join('');
 $('#summaryText').textContent=Object.keys(results).length+' of 15 caches breached · '+(15-Object.keys(results).length)+' untouched. All collected supplies secured; the next stage reshuffles independently.';$('#summary').showModal();$('#next').focus();setMsg('Priority recovered · next vault available');}
 else{setPhase('ready');setMsg('Manifest secured · choose another sealed cache');const first=[...$('#grid').children].find(x=>!x.disabled);first?.focus()}
}
$('#collect').onclick=transfer;
$('#reward').addEventListener('cancel',e=>{e.preventDefault();transfer()});
$('#skip').onclick=()=>{clearTimeout(timer);token++;if(phase==='breach'){setPhase('ready');setMsg('Vault breached · choose any sealed cache')}else if(phase==='scan')reveal();else if(phase==='transfer')afterTransfer()};
$('#next').onclick=()=>{if(phase!=='summary'||!model.next())return;$('#summary').close();results={};stageRows=[];setPhase('choose');setMsg('Choose a new priority shipment')};
$('#summary').addEventListener('cancel',e=>e.preventDefault());
$('#motion').onclick=()=>{reduced=!reduced;document.body.classList.toggle('quiet',reduced);render();if(reduced&&!$('#skip').hidden)$('#skip').click()};
$('#helpbtn').onclick=()=>$('#help').showModal();
$('#ledgerbtn').onclick=()=>{const rows=Object.entries(model.ledger);$('#ledgerRows').innerHTML=rows.length?rows.map(([n,v])=>'<div><span>'+n+'</span><b>'+fmt(v)+'</b></div>').join(''):'<p>No supplies recovered in this session.</p>';$('#ledger').showModal()};
$('#reset').onclick=()=>$('#restart').showModal();$('#confirmReset').onclick=()=>{clearTimeout(timer);token++;model=createModel();results={};stageRows=[];current=null;$('#restart').close();setPhase('choose');setMsg('Choose a priority shipment')};
document.body.classList.toggle('quiet',reduced);render();
}
