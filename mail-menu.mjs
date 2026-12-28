import {reportBriefingId} from './ember-frontier/rivet-briefing.mjs?rev=terminal-briefings-1';
import {CITADELS} from './ember-frontier/citadel-art-data.mjs';
import {proposal as ships} from './ember-frontier/fleet-catalog-proposal.mjs';

const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const copy=escape,number=n=>typeof n==='number'&&Number.isFinite(n)?n.toLocaleString('en-GB',{maximumFractionDigits:2}):'Not tracked';
const roman=n=>['','I','II','III','IV','V','VI','VII','VIII','IX','X'][n]??number(n);
const pct=n=>typeof n==='number'&&Number.isFinite(n)?number(n)+'%':'Not tracked';
const text=v=>String(v??'').trim();
const title=s=>text(s).replace(/[-_]/g,' ').replace(/(^|\s)\w/g,c=>c.toUpperCase());
const knownRoles=new Set(['power','uplink','shield','backup','bunker','tower','station','coolant','parts','cells','salvage','relay','beacon']);
const artRoot='assets/mail/';
const resourceArt={
 'Signal data':'assets/dock-supplies/v4/frontier-signal-data.webp',
 'AI salvage':'assets/dock-supplies/v4/frontier-ai-salvage.webp',
 'Cells':'assets/dock-supplies/v4/frontier-cells.webp',
 'Titanium Alloy':'assets/research/roman-icons/alloy-recycling.webp',
 'Prism Cores':'assets/dock-supplies/v4/frontier-prism-cores.webp',
 'Parts':'assets/dock-supplies/v4/lab-parts.webp',
 'Data':'assets/dock-supplies/v4/lab-data.webp',
 'Research Cells':'assets/dock-supplies/v4/lab-cells.webp'
};
const safeIconIds=new Set(['harvest-protocol','deep-salvage','isotope-separation','alloy-recycling','material-planning','recovery-ledger','lane-signal','sensor-calibration','cargo-compression','relay-handoff','route-mapping','emergency-recall','assembly-tools','recovery-mesh','reserve-firewall','lab-calibration','payload-expansion','trainer-protocol','packet-pressure','hard-shell','capacitor-bank','hull-reserve','counterpulse','nova-array','shared-grid','mutual-aid','relay-network','alliance-storage','coalition-logistics','bastion-pact']);
const aiArt=new Map([['Shard Wraith','ai-shard-wraith'],['Obsidian Sentinel','ai-obsidian-sentinel'],['Null Relay','ai-null-relay']]);
const virusArt=new Map([['Glass Worm','assets/lab/glass-worm.webp'],['Bastion Trojan','assets/lab/bastion-trojan.webp'],['Relay Rootkit','assets/lab/relay-rootkit.webp']]);
function roleFor(r){return text(r.targetRole).toLowerCase()}
function targetArt(r){
 if(r.researchFacility)return 'ember-frontier/assets/research-facility/'+(r.outcome==='research-facility-captured'?'reclaimed':'occupied')+'.webp';
 if(r.type==='recover'||r.type==='scout'&&r.scout?.relayGuard)return artRoot+'target-relay.webp';
 const role=roleFor(r),c=Object.hasOwn(CITADELS,r.targetId)?CITADELS[r.targetId]:null;
 if(c)return 'ember-frontier/assets/buildings-foundry-04/'+c.poster;
 if(role==='heart'||r.type==='scout'&&Number.isFinite(r.targetClass)){
  const level=Number(r.targetClass??r.battle?.garrison?.classNumber);
  if(Number.isInteger(level)&&level>=2&&level<=10)return 'ember-frontier/assets/buildings-foundry-04/citadel-refit/hq'+String(level).padStart(2,'0')+'-poster.webp';
  if(level===1||text(r.targetId).includes('cauter')||text(r.targetId).includes('driftgate'))return artRoot+'cauter-heart.webp';
 }
 if(knownRoles.has(role))return artRoot+'target-'+role+'.webp';
 return null;
}
function systemArt(r){
 const kind=text(r.system?.kind).toLowerCase();
 if(kind==='signal-siege')return 'assets/signal-siege/signal-siege-card.webp';
 if(kind==='rank'||kind==='ranking'||kind==='championship')return 'assets/dock-emblems/champ.webp';
 if(kind==='research'){
  const family=r.system?.researchFamily;
  if(safeIconIds.has(family))return 'assets/research/roman-icons/'+family+'.webp';
  return 'assets/research/roman-icons/lab-calibration.webp';
 }
 return artRoot+'system.webp';
}
export function mailArt(r){
 return r.type==='wave'?'ember-frontier/assets/surge/ion-sphere.webp':r.type==='system'?systemArt(r):targetArt(r)??artRoot+({battle:'battle',gather:'cargo',scout:'uplink'}[r.type]??'mail')+'.webp';
}
function shipArt(r){
 const name=text(r.shipName).toLowerCase(),id=text(r.shipSkinId??r.shipId);
 const found=ships.find(s=>s[0]===id||s[1].toLowerCase()===name);
 if(!found)return null;
 return 'ember-frontier/assets/fleet/collection-native/'+(found[0]==='redwing-script'?'redwing-codex-v1':found[0])+'.webp?fleet-ai-material-review-1&fleet-geometry-detail-1&satin-codex-v2&fleet-realism-v1';
}
const img=(src,cls='')=>src?'<img class="'+escape(cls)+'" src="'+escape(src)+'" alt="" loading="lazy" decoding="async">':'';
const fmtTime=ms=>Number.isFinite(ms)&&ms>0?new Intl.DateTimeFormat('en-GB',{dateStyle:'medium',timeStyle:'short'}).format(new Date(ms)):'Time not recorded';
const amountMap=record=>Object.entries(record??{}).filter(([k,n])=>typeof k==='string'&&Number.isFinite(n)&&n>0);
const row=(name,value)=>'<div class="mail-stat"><span>'+copy(name)+'</span><strong>'+copy(value)+'</strong></div>';
const rows=records=>records.map(([a,b])=>row(a,b)).join('');
const h2=s=>'<h2 class="mail-section-title">'+copy(s)+'</h2>';
const panel=s=>'<p class="mail-note">'+copy(s)+'</p>';
const status=r=>r.claimStatus==='pending'?'Unclaimed loot':r.claimStatus==='claimed'?'Loot claimed':'No pending loot';
const tabs=['battle','scout','system','gather','starred'];
export const countMail=records=>records.filter(r=>r.claimStatus==='pending'||!r.read).length;
// EMP guards are fought in a relay attempt; show the actual recover outcome in Battle.
export const filterMail=(records,tab)=>records.filter(r=>tab==='starred'?r.starred:(['recover','wave'].includes(r.type)?'battle':r.type)===tab);
export const countClaimable=records=>records.filter(r=>r.claimStatus==='pending').length;
export function reportName(r){
 const names={'research-facility-captured':'Research facility reclaimed','heart-offline':'Heart shutdown successful','support-offline':'Node disabled','combat-defeat':'Mission defeated','combat-partial':'Partial battle progress','withdrawn':'Mission withdrawn','gather':'Gathering complete','scout':'Scout report received','recovery':'EMP recovery report','recovery-defeat':'Relay guard repelled fleet'};
 return (Object.hasOwn(names,r.outcome)?names[r.outcome]:'')||text(r.title)||({battle:'Battle report',gather:'Gathering report',scout:'Scout report',system:'System report'}[r.type]??'Report');
}
function district(r){return text(r.districtName??r.scout?.districtName??r.districtId)}
function target(r){return text(r.targetName??r.targetId)}
function classLabel(r){const n=r.targetClass??r.battle?.garrison?.classNumber??r.recovery?.guard?.classNumber??r.scout?.relayGuard?.classNumber;return Number.isFinite(n)?'Class '+roman(n):''}
function subTitle(r){
 const cls=classLabel(r),cycle=r.battle?.garrison?.cycle??r.cycle;
 if(r.type==='system'&&text(r.system?.body))return text(r.system.body);
 return [...new Set([district(r),target(r),cls,Number.isFinite(cycle)?'Cycle '+number(cycle):''].filter(Boolean))].join(' · ');
}
function inboxRow(r){
 const star=r.starred?'★':'☆';
 return '<article class="mail-inbox-row'+(!r.read?' is-unread':'')+'">'+
 '<button type="button" class="mail-open" data-mail-open="'+escape(r.id)+'" aria-label="Open '+escape(reportName(r))+'">'+img(mailArt(r),'mail-inbox-art')+'<span class="mail-copy"><strong>'+copy(reportName(r))+'</strong><span>'+copy(subTitle(r))+'</span><small>'+copy(fmtTime(r.at))+'</small></span></button>'+
 '<aside><button type="button" data-mail-star="'+escape(r.id)+'" class="mail-star" aria-label="'+(r.starred?'Remove star':'Star report')+'" aria-pressed="'+!!r.starred+'">'+star+'</button>'+
 (r.claimStatus==='pending'?'<button type="button" data-mail-claim="'+escape(r.id)+'" class="mail-claim-mini" aria-label="Claim loot from '+escape(reportName(r))+'">CLAIM</button>':r.claimStatus==='claimed'?'<small class="mail-claimed">CLAIMED</small>':'')+
 '</aside></article>';
}
export function renderInbox(records,tab){
 const filtered=filterMail(records,tab),badge=label=>countMail(filterMail(records,label));
 const nav='<div class="mail-tabs" role="group" aria-label="Mail filters">'+tabs.map(t=>'<button type="button" data-mail-tab="'+t+'" aria-pressed="'+(tab===t)+'">'+title(t)+(t!=='starred'&&badge(t)?'<small>'+badge(t)+'</small>':'')+'</button>').join('')+'</div>';
 const banner='<div class="mail-banner"><strong>Operations archive</strong><small>Reports from the frontier</small></div>';
 return '<div class="mail-content">'+nav+banner+(filtered.length?filtered.map(inboxRow).join(''):panel(tab==='starred'?'No starred reports. Tap a star to save a report here.':'No '+title(tab).toLowerCase()+' reports yet.'))+'</div>';
}
function haulRows(rewards,bonus=false){
 const entries=amountMap(rewards);
 return entries.length?'<div class="mail-hauls">'+entries.map(([k,n])=>'<div class="mail-haul">'+img(resourceArt[k])+'<span>'+escape(k)+'</span><strong>'+ (bonus?'+':'') +number(n)+'</strong></div>').join('')+'</div>':panel(bonus?'No extra loot for this mission.':'No materials awarded.');
}
function rewardCards(rewards){
 const entries=amountMap(rewards);
 return entries.length?'<div class="mail-rewards">'+entries.map(([k,n])=>'<div class="mail-reward">'+img(resourceArt[k])+'<strong>'+number(n)+'</strong><small>'+copy(k)+'</small></div>').join('')+'</div>':panel('No materials awarded.');
}
function moduleReward(m){
 if(!m)return '';
 const art=safeIconIds.has(m.art)?'assets/research/roman-icons/'+m.art+'.webp':null;
 return h2('Recovered module')+'<div class="mail-module">'+img(art)+'<div><strong>'+copy(m.name??m.id)+'</strong><small>'+copy([m.slot,Number.isFinite(m.tier)?'Class '+roman(m.tier):''].filter(Boolean).join(' · '))+'</small></div></div>';
}
function rewards(r,{gather=false}={}){
 const data=r.rewards??{},base=data.base,bonus=data.bonus;
 // Snapshot remains identical after claiming. Do not recompute a multiplier or grant amounts.
 return h2(gather?'Base haul':'Material rewards')+(gather?haulRows(base):rewardCards(base))+
 (amountMap(bonus).length?h2('Extra loot')+haulRows(bonus,true):'')+moduleReward(data.module)+
 (r.workshopPart?h2('Workshop component recovered')+panel(({lens:'Relay lens',coupler:'Shield coupler',recorder:'Flight recorder'})[r.workshopPart]??'Recovered component'):'')+
 '<p class="mail-loot-status">'+copy(status(r))+'</p>';
}
function dual(r){
 const ship=shipArt(r),ta=targetArt(r);
 return '<div class="mail-duel"><div>'+img(ship,'mail-duel-art')+'<strong>'+copy(r.shipName??r.shipId??'Player ship')+'</strong><small>Player fleet</small></div><b>VS</b><div>'+img(ta,'mail-duel-art')+'<strong>'+copy(target(r)||district(r)||'Target')+'</strong><small>'+copy(classLabel(r))+'</small></div></div>';
}
function garrison(r,{scout=false}={}){
 const g=scout?r.scout?.garrison:r.battle?.garrison;
 if(!g||g.available===false||(!Array.isArray(g.before)&&!Array.isArray(g.after)))return h2('AI forces')+panel('Estimated garrison not available for this report.');
 // Counts are deterministic report-only estimates; never present as real deployed units or real casualties.
 const groups=new Map((Array.isArray(g.before)?g.before:[]).map(v=>[v.name+'\0'+v.tier,{...v,before:v.count}]));
 for(const v of (Array.isArray(g.after)?g.after:[])){const k=v.name+'\0'+v.tier,group=groups.get(k);groups.set(k,{...(group??v),before:group?.before,after:v.count});}
 const cycle=!r.researchFacility&&Number.isFinite(g.cycle)?row('Rebuild cycle',number(g.cycle)):'';
 const threat=Number.isFinite(g.threat??g.strength)?row('Estimated challenge',number(g.threat??g.strength)):'';
 const effective=g.research?.effective;
 const modifiers=effective?'<div class="mail-estimate-bonuses">'+rows(Object.entries(effective).filter(([,n])=>Number.isFinite(n)).map(([k,n])=>[(g.actual?'AI ':'Estimated AI ')+title(k),pct(n)]))+'</div>':'';
 return h2(g.actual?'Actual AI garrison':'Estimated AI garrison')+panel(r.researchFacility?'Fixed one-time facility guard. Casualties persist; this facility does not reboot.':g.actual?'Persistent virus roster. Casualties remain until a complete Heart shutdown and reboot.':'Report-only estimate based on target integrity. AI units are not simulated separately. Target strength increases only after a successful Heart shutdown and reboot.')+cycle+threat+modifiers+
 [...groups.values()].map(v=>'<div class="mail-virus">'+img(aiArt.has(v.name)?artRoot+aiArt.get(v.name)+'.webp':null)+'<div><strong>'+copy(v.name)+'</strong><small>Tier '+copy(roman(v.tier))+'</small><p>'+(scout?(g.actual?'Present: ':'Estimated present: ')+number(v.after??v.before):'Prior: '+number(v.before)+' · Remaining: '+number(v.after??0)+(g.actual?' · Lost: '+number(Math.max(0,(v.before??0)-(v.after??0))):''))+'</p></div></div>').join('');
}
const labels={'packet-pressure':'Battle power','nova-array':'Heart battle power','hard-shell':'Combat hull mitigation','counterpulse':'Combat shield mitigation','capacitor-bank':'Maximum shield','hull-reserve':'Maximum hull','battle-power':'Battle power','ship-hull':'Ship hull','ship-shield':'Ship shield','combat-hull-damage':'Combat hull mitigation','combat-shield-damage':'Combat shield mitigation','heart-battle-power':'Heart battle power','recovery-mesh':'Repair time reduction','reserve-firewall':'Repair supply cost reduction','material-planning':'Construction cost reduction','assembly-tools':'Construction time reduction','lab-calibration':'Research time reduction','trainer-protocol':'Training time reduction','sensor-calibration':'Scout work time reduction','relay-handoff':'Gathering work time reduction','lane-signal':'Flight speed','emergency-recall':'Recall time reduction','recovery-ledger':'Repeat reward bonus','first-capture-loot':'First capture loot bonus'};
function getBonusRows(bonuses){
 return Object.entries(bonuses??{}).filter(([,n])=>Number.isFinite(n)).map(([k,n])=>[labels[k]??title(k),(n>0?'+':'')+pct(n)]);
}
function statBonusDisclosure(r){
 const b=r.battle?.bonuses;
 let contents='';
 if(b&&Array.isArray(b.sources)){
  const totals=getBonusRows(b.totals);
  contents+=(totals.length?rows(totals):panel('No applied bonuses recorded.'));
  for(const source of b.sources){
   const ss=getBonusRows(source.bonuses);
   contents+='<div class="mail-source"><h3>'+copy(source.name??source.id??source.kind)+'<small>'+copy(title(source.kind))+(source.paired?' · Paired':'')+'</small></h3>'+(ss.length?rows(ss):panel('No applied bonus.'))+'</div>';
  }
 }else contents=panel('Applied stat bonuses not recorded for this battle.');
 return '<details class="mail-disclosure" data-mail-disclosure="stats"><summary>Stat bonuses <span>⌄</span></summary><div>'+contents+'</div></details>';
}
function equipment(r){
 const b=r.battle??{};
 let contents='';
 if(Array.isArray(b.equipment)&&b.equipment.length)contents=h2('Equipment')+b.equipment.map(v=>{
  const art=safeIconIds.has(v.art)?'assets/research/roman-icons/'+v.art+'.webp':null;
  return '<div class="mail-module">'+img(art)+'<div><strong>'+copy(v.name??v.id??'Equipment')+'</strong><small>'+copy(v.slot??'')+'</small></div></div>';
 }).join('');
 else contents=h2('Equipment')+panel('Equipment not equipped or not recorded for this sortie.');
 // Only explicit deployment stacks may appear. Reserve counts are never used.
 contents+=h2('Player viruses');
 if(b.virusDeployment===true&&Array.isArray(b.virusStacks)&&b.virusStacks.length){
  contents+=b.virusStacks.map(v=>'<div class="mail-virus">'+img(virusArt.get(v.name??v.family)??null)+'<div><strong>'+copy(v.name??v.family)+'</strong><small>Tier '+copy(roman(v.tier))+'</small><p>Sent: '+number(v.sent)+' · Remaining: '+number(v.remaining)+' · Lost: '+number(v.lost)+'</p></div></div>').join('');
 }else contents+=panel('Not deployed. Virus dispatch and casualties are not part of this battle report.');
 return '<details class="mail-disclosure" data-mail-disclosure="equipment"><summary>Equipment &amp; virus comparison <span>⌄</span></summary><div>'+contents+'</div></details>';
}
function battleReport(r){
 const b=r.battle??{},s=b.ship??{},t=b.targetIntegrity??{};
 let warning='';
 if(r.outcome==='combat-defeat'||b.outcome==='combat-defeat')warning=panel('Mission defeated. Readiness was insufficient; no battle progress or rewards awarded.')+(b.readiness?rows([['Battle readiness',number(b.readiness.score)+' / '+number(b.readiness.required)],['Research readiness',number(b.readiness.researchScore)+' / '+number(b.readiness.researchRequired)]]):'');
 else if(r.outcome==='withdrawn')warning=panel('Mission withdrawn. See the actual recorded integrity and ship condition.');
 const comparison=h2('Battle overview')+
 '<div class="mail-comparison"><div class="mail-comparison-head"><span>Before</span><span>Recorded result</span><span>After</span></div>'+
 [['Hull',s.before?.hull,s.after?.hull],['Shield',s.before?.shield,s.after?.shield],['Target integrity',t.before,t.after]].map(([key,before,after])=>'<div class="mail-comparison-row"><strong>'+pct(before)+'</strong><span>'+key+'</span><strong>'+pct(after)+'</strong></div>').join('')+'</div>'+
 (Number.isFinite(b.contactMs)?row('Battle contact',number(b.contactMs/1000)+'s'):'')+(b.virusDeployment?rows([['Your virus losses',number(b.playerLost)],['AI virus losses',number(b.aiLost)]]):'');
 return dual(r)+warning+comparison+garrison(r)+(r.researchReward?h2('Research supplies')+rows([['Parts',number(r.researchReward[0])],['Data',number(r.researchReward[1])],['Research Cells',number(r.researchReward[2])]])+panel('Claim once in Research → Research supply operation.'):rewards(r))+statBonusDisclosure(r)+equipment(r);
}
function gatherReport(r){
 const g=r.gather??{};
 const dur=Number.isFinite(g.workMs)?number(g.workMs/1000)+'s':'Not tracked';
 return '<div class="mail-report-hero">'+img(mailArt(r))+'<div><strong>'+copy(target(r)||district(r)||'Gathering site')+'</strong><small>'+copy(district(r))+'</small></div></div>'+
 h2('Gathering overview')+row('Work time',dur)+(g.focus?row('Primary resource',g.focus):'')+
 rewards(r,{gather:true});
}
function readinessSummary(rd,{scout=false,relay=true,actual=false}={}){
 if(!rd||typeof rd.ready!=='boolean')return '';
 const values=[];
 if(Number.isFinite(rd.score)&&Number.isFinite(rd.required))values.push(['Battle readiness',number(rd.score)+' / '+number(rd.required)]);
 if(Number.isFinite(rd.researchScore)&&Number.isFinite(rd.researchRequired))values.push(['Research readiness',number(rd.researchScore)+' / '+number(rd.researchRequired)]);
 return h2(scout?'Readiness recommendation':'Fleet readiness')+rows(values)+panel(actual?'Research readiness is advisory. Actual outcome depends on selected virus tiers, composition, research and equipped bonuses.':rd.ready?'Readiness requirement met. The '+(relay?'relay guard':'Citadel force')+' remains an estimate.':'Readiness requirement not met. Upgrade Combat research and your equipped bonuses before attempting '+(relay?'recovery.':'the Citadel.'));
}
const empName=rec=>text(rec.moduleName)||('EMP Module'+(rec.moduleId?' · '+title(text(rec.moduleId).replace(/-protection$/,'')):''));
function relayUnits(guard,{scout=false}={}){
 if(!guard)return panel('Estimated relay guard not available for this report.');
 const before=scout?guard.units:guard.before,after=scout?guard.units:guard.after;
 const groups=new Map((Array.isArray(before)?before:[]).map(v=>[v.name+'\0'+v.tier,{...v,before:v.count}]));
 for(const v of Array.isArray(after)?after:[]){const k=v.name+'\0'+v.tier,group=groups.get(k);groups.set(k,{...(group??v),before:group?.before,after:v.count});}
 const totalRows=[];
 if(Number.isFinite(guard.hqRequired))totalRows.push(['Required HQ',number(guard.hqRequired)]);
 if(Number.isFinite(guard.classNumber))totalRows.push(['Guard class','Class '+roman(guard.classNumber)]);
 if(scout&&Number.isFinite(guard.total))totalRows.push(['Estimated guard strength',number(guard.total)]);
 if(!scout){
  if(Number.isFinite(guard.totalBefore))totalRows.push(['Estimated before',number(guard.totalBefore)]);
  if(Number.isFinite(guard.totalAfter))totalRows.push(['Estimated remaining',number(guard.totalAfter)]);
  if(Number.isFinite(guard.neutralized))totalRows.push(['Estimated neutralized',number(guard.neutralized)]);
 }
 return h2('Estimated relay guard')+panel('Report-only AI guard estimate derived from actual EMP recovery progress. AI units are not simulated as individually dispatched troops.')+rows(totalRows)+
 [...groups.values()].map(v=>'<div class="mail-virus">'+img(aiArt.has(v.name)?artRoot+aiArt.get(v.name)+'.webp':null)+'<div><strong>'+copy(v.name)+'</strong><small>Tier '+copy(roman(v.tier))+'</small><p>'+(scout?'Estimated present: '+number(v.after??v.before):'Prior: '+number(v.before)+' · Remaining: '+number(v.after))+'</p></div></div>').join('');
}
function recoveryReport(r){
 const rec=r.recovery??{},guard=rec.guard,s=rec.ship??{},defeated=r.outcome==='recovery-defeat';
 const required=rec.fragmentsRequired??guard?.fragmentsRequired;
 // Acquisition is not a pending reward. The EMP may auto-activate, or a
 // fragment may already be stored; use the actual recorded recovery result.
 const earned=defeated?0:Number.isFinite(rec.fragmentsEarned)?Math.max(0,rec.fragmentsEarned):
  !rec.obtained&&Number.isFinite(guard?.progressBefore)&&Number.isFinite(guard?.progressAfter)?Math.max(0,guard.progressAfter-guard.progressBefore):0;
 const progress=rec.obtained===true&&Number.isFinite(required)?required:rec.fragments??guard?.progressAfter;
 const resultText=defeated?'Relay guard repelled the fleet. No EMP fragments recovered.':
  rec.obtained===true?'EMP module recovered and automatically activated.':
  earned>0?'EMP fragment recovered. Progress stored automatically.':'Recovery complete. EMP result recorded.';
 const receipt=defeated?panel('No EMP fragments recovered.'):
 (earned>0?'<div class="mail-module">'+img('assets/research/roman-icons/sensor-calibration.webp')+'<div><strong>EMP fragment recovered · ×'+number(earned)+'</strong><small>'+copy(empName(rec))+' · Recorded automatically</small></div></div>':'')+
 (rec.obtained===true?'<div class="mail-module">'+img('assets/research/roman-icons/sensor-calibration.webp')+'<div><strong>'+copy(empName(rec))+' recovered</strong><small>'+(rec.crafted===true?'Assembled from fragments · ':'')+'Automatically activated · No claim required</small></div></div>':'');
 return dual(r)+h2('Relay recovery outcome')+panel(resultText)+
 h2('Ship condition')+'<div class="mail-comparison"><div class="mail-comparison-head"><span>Before</span><span>Recorded result</span><span>After</span></div>'+
 [['Hull',s.before?.hull,s.after?.hull],['Shield',s.before?.shield,s.after?.shield]].map(([key,a,b])=>'<div class="mail-comparison-row"><strong>'+pct(a)+'</strong><span>'+key+'</span><strong>'+pct(b)+'</strong></div>').join('')+'</div>'+
 readinessSummary(rec.readiness)+relayUnits(guard)+h2('Rewards · Recovered')+receipt+
 (Number.isFinite(progress)&&Number.isFinite(required)?row('EMP fragment progress',number(progress)+' / '+number(required)):'')+
 panel('No manual claim required for EMP recovery. The campaign records and activates the recovered items directly.');
}
function scoutReport(r,options){
 const s=r.scout??{},guard=s.relayGuard;
 const replay=!!reportBriefingId(r)&&options.canReplay;
 const relayDetails=guard?h2('Relay recovery intelligence')+rows([
  ['Relay target',s.relayTargetName??guard.siteId??target(r)],
  ['EMP protection',empName(guard)],
  ...(Number.isFinite(guard.progress)&&Number.isFinite(guard.fragmentsRequired)?[['Fragment progress',number(guard.progress)+' / '+number(guard.fragmentsRequired)]]:[])
 ])+readinessSummary(guard.readiness,{scout:true})+relayUnits(guard,{scout:true}):'';
 return '<div class="mail-report-hero">'+img(mailArt(r))+'<div><strong>'+copy(s.districtName??district(r)??'Scout')+'</strong><small>Intelligence received</small></div></div>'+
 h2('Scout intelligence')+rows([['District',s.districtName??district(r)],...(typeof s.supportCount==='number'?[['Support nodes',number(s.supportCount)]]:[]),...(classLabel(r)&&!guard&&!r.researchFacility?[['Citadel class',classLabel(r)]]:[])])+
 (s.body?panel(s.body):panel('Only intelligence recorded by the completed scout operation is shown.'))+relayDetails+
 (s.garrison?garrison(r,{scout:true}):'')+
 (s.readiness&&!guard?readinessSummary(s.readiness,{scout:true,relay:false,actual:s.garrison?.actual}):'')+
 (replay?'<button class="mail-action" type="button" data-mail-replay="'+escape(r.id)+'">Replay discovery briefing</button>':'');
}
function waveReport(r){
 const v=r.viruses??{},names=['Glass Worm','Bastion Trojan','Relay Rootkit'];
 const lossRows=(v.before??[]).flatMap((line,f)=>line.map((n,t)=>n?[''+names[f]+' · '+roman(t+1),number(n)+' → '+number(v.after?.[f]?.[t]??0)+' · lost '+number(v.lost?.[f]?.[t]??0)]:null).filter(Boolean));
 return '<div class="mail-report-hero">'+img(mailArt(r))+'<div><strong>HQ attacked by '+copy(district(r))+'</strong><small>Return-wave impact confirmed</small></div></div>'+
  h2('HQ return wave')+rows([['Citadel',classLabel(r)],['Rebuild cycle',number(r.cycle)],['Docked ship damage',pct(r.rates?.shipBps/100)],['Home reserve damage',pct(r.rates?.virusBps/100)],['Viruses lost',number(v.totalLost)]])+panel('Ships away and their deployed viruses were protected. No resources were debited; repair and retraining are paid normally.')+
  h2('Reserve casualties')+(lossRows.length?rows(lossRows):panel('No virus reserves were at risk.'))+h2('Docked ships')+
  ((r.ships??[]).length?(r.ships??[]).map(ship=>rows([[ship.id+' shield',pct(ship.before.shield/100)+' → '+pct(ship.after.shield/100)],[ship.id+' hull',pct(ship.before.hull/100)+' → '+pct(ship.after.hull/100)],...Object.entries(ship.repairPreview?.costs??{}).filter(([,n])=>n>0).map(([k,n])=>['Repair estimate · '+k,number(n)])])).join(''):panel('No ships were docked at impact.'))+
  ((r.protectedShips??[]).length?panel('Protected in flight: '+r.protectedShips.join(', ')):'');
}
function systemReport(r){
 const s=r.system??{};
 return '<div class="mail-report-hero">'+img(mailArt(r))+'<div><strong>'+copy(reportName(r))+'</strong><small>'+copy(title(s.kind??'System'))+'</small></div></div>'+
 (s.body?panel(s.body):panel('System record.'))+(amountMap(r.rewards?.base).length||amountMap(r.rewards?.bonus).length||r.rewards?.module?rewards(r):'');
}
export function renderReport(r,{canReplay=false}={}){
 const body=r.type==='wave'?waveReport(r):r.type==='battle'?battleReport(r):r.type==='gather'?gatherReport(r):r.type==='scout'?scoutReport(r,{canReplay}):r.type==='recover'?recoveryReport(r):systemReport(r);
 return '<div class="mail-content mail-report"><div class="mail-report-title"><div><h1>'+copy(reportName(r))+'</h1><small>'+copy(r.type==='system'?title(r.system?.kind??'System'):subTitle(r))+'</small><small>'+copy(fmtTime(r.at))+'</small></div><button type="button" class="mail-star" data-mail-star="'+escape(r.id)+'" aria-label="'+(r.starred?'Remove star':'Star report')+'" aria-pressed="'+!!r.starred+'">'+(r.starred?'★':'☆')+'</button></div>'+body+'</div>';
}
function header(r,view){
 return '<header class="mail-header"><button type="button" data-mail-back aria-label="'+(r?'Back to inbox':'Back to map')+'"><img src="pilot/art/pilot-back-inactive.webp" alt="" width="44" height="44"></button><div><h1>Mail</h1><small>COMMAND NETWORK · SECURE CHANNEL</small></div>'+img(artRoot+'mail.webp','mail-header-art')+'</header>';
}
function footer(r,records){
 if(r)return '<footer class="mail-foot"><button type="button" class="mail-action" data-mail-back>Back to inbox</button>'+
 (r.claimStatus==='pending'?'<button type="button" class="mail-action gold" data-mail-claim="'+escape(r.id)+'">Claim loot</button>':'')+'</footer>';
 const deletable=records.some(m=>m.read&&!m.starred&&m.claimStatus!=='pending');
 const actionable=records.some(m=>!m.read||m.claimStatus==='pending');
 return '<footer class="mail-foot"><button type="button" class="mail-action" data-mail-delete'+(deletable?'':' disabled')+'>Delete read</button><button type="button" class="mail-action gold" data-mail-claim-all'+(actionable?'':' disabled')+'>Read &amp; claim all</button></footer>';
}
export function mountMail(root,world=document.getElementById('world'),nav=document.querySelector('[data-key="mail"]')){
 let active=false,tab='system',opened=null,notice='',busy=false,last='',timer=0,scroll=0;
 const bridge=()=>{try{return world?.contentWindow?.FoundationEconomy??null}catch{return null}};
 const load=()=>{try{const v=bridge()?.mailView?.();return Array.isArray(v)?v.filter(r=>r&&typeof r.id==='string'&&typeof r.type==='string') : null}catch{return null}};
 const updateBadge=records=>{
  if(!nav||!Array.isArray(records))return;
  const count=countMail(records);
  if(count)nav.dataset.mailCount=String(count>99?'99+':count);
  else delete nav.dataset.mailCount;
  nav.setAttribute('aria-label',count?'Mail · '+count+' unread or unclaimed reports':'Mail');
 };
 function refresh(force=false){
  const records=load();
  if(records)updateBadge(records);
  if(!active||!root)return;
  const r=records?.find(m=>m.id===opened)??null;
  if(opened&&!r&&records){opened=null}
  const key=JSON.stringify([records,tab,opened,busy,notice,!!bridge()?.replayMail]);
  if(!force&&last===key)return;
  last=key;
  const old=root.querySelector('.mail-content');
  const oldTop=old?.scrollTop??0;
  const disclosures=new Set([...root.querySelectorAll('details[open][data-mail-disclosure]')].map(x=>x.dataset.mailDisclosure));
  const focused=document.activeElement?.closest?.('[data-mail-tab],[data-mail-star],[data-mail-open],[data-mail-claim],[data-mail-back]');
  const focusKind=focused&&[...focused.attributes].find(a=>a.name.startsWith('data-mail-'));
  root.innerHTML=header(r)+(!records?'<div class="mail-content">'+panel('Connecting to the frontier mail archive…')+'</div>':r?renderReport(r,{canReplay:typeof bridge()?.replayMail==='function'}):renderInbox(records,tab))+
   '<p class="mail-status" role="status">'+copy(notice)+'</p>'+footer(r,records??[]);
  if(busy)for(const b of root.querySelectorAll('button[data-mail-claim],button[data-mail-delete],button[data-mail-claim-all]'))b.disabled=true;
  const current=root.querySelector('.mail-content');
  if(current)current.scrollTop=force?scroll:oldTop;
  for(const det of root.querySelectorAll('details[data-mail-disclosure]'))if(disclosures.has(det.dataset.mailDisclosure))det.open=true;
  if(focusKind)for(const b of root.querySelectorAll('['+focusKind.name+']'))if(b.getAttribute(focusKind.name)===focusKind.value){b.focus({preventScroll:true});break;}
 }
 async function act(method,id,success){
  if(busy)return;
  const api=bridge(),fn=api?.[method];
  if(typeof fn!=='function'){notice='Mail service is still connecting.';refresh(true);return;}
  busy=true;
  try{
   const result=await (id===undefined?fn.call(api):fn.call(api,id));
   notice=result?.ok===true?success:result?.reason==='campaign-changed'?'Breakwater was saved in another tab. Refresh this tab, then try again.':result?.reason==='already-claimed'?'Already claimed.':(result?.reason?'Mail action unavailable: '+title(result.reason):'Mail action could not be completed.');
  }catch{notice='Mail action could not be completed.';}
  finally{busy=false;refresh(true);}
 }
 root?.addEventListener('click',async e=>{
  const b=e.target.closest?.('button');if(!b||!root.contains(b)||b.disabled)return;
  if('mailTab'in b.dataset){if(!tabs.includes(b.dataset.mailTab))return;tab=b.dataset.mailTab;opened=null;notice='';scroll=0;refresh(true);return;}
  if('mailBack'in b.dataset){if(opened){opened=null;notice='';scroll=0;refresh(true);}else location.hash='map';return;}
  if('mailOpen'in b.dataset){
   opened=b.dataset.mailOpen;notice='';scroll=0;refresh(true);
   const api=bridge();
   if(typeof api?.markMailRead==='function'){try{await api.markMailRead(opened);}catch{}refresh(true);}return;
  }
  scroll=root.querySelector('.mail-content')?.scrollTop??0;
  if('mailStar'in b.dataset)return act('toggleMailStar',b.dataset.mailStar,'Star updated.');
  if('mailClaim'in b.dataset)return act('claimMail',b.dataset.mailClaim,'Loot claimed.');
  if('mailClaimAll'in b.dataset)return act('claimAllMail',undefined,'Reports read; pending loot claimed.');
  if('mailDelete'in b.dataset)return act('deleteReadMail',undefined,'Read, unstarred reports without pending loot removed.');
  if('mailReplay'in b.dataset)return act('replayMail',b.dataset.mailReplay,'Briefing opened.');
 });
 const tick=()=>{if(!document.hidden)refresh(false)};
 timer=setInterval(tick,1000);
 world?.addEventListener?.('load',tick);
 refresh(true);
 return {show(on){const entering=!!on&&!active;active=!!on;if(entering){tab='system';opened=null;notice='';scroll=0;refresh(true);}},refresh:tick,destroy(){clearInterval(timer);world?.removeEventListener?.('load',tick);}};
}
