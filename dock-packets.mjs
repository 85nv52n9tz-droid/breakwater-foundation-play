import {PART_NAMES} from './ember-frontier/ship-module-engine.mjs';
import {renderSector4} from './sector4-ui.mjs';
import {note,panel,rows,tray,link,escapeText as e} from './dock-panels-core.mjs';
const props={
 frontier:new Map([['Signal data','frontier-signal-data'],['AI salvage','frontier-ai-salvage'],['Cells','frontier-cells'],['Prism Cores','frontier-prism-cores']]),
 lab:new Map([['Parts','lab-parts'],['Data','lab-data'],['Cells','lab-cells']])
};
const emblem=(store,name)=>{
 const id=props[store].get(name);
 return id?'<img src="assets/dock-supplies/v4/'+id+'.webp" width="27" height="25" alt="">':'';
};
const supply=(name,art,values,fallback)=>'<section class="dock-screen-tray"><h2 class="dock-supply-head"><img src="assets/dock-supplies/'+art+'.webp" width="56" height="39" alt=""><span>'+e(name)+'</span></h2>'+(values?'<ul class="dock-screen-list dock-supply-rows">'+values.map(([resource,value])=>'<li><span>'+emblem(art,resource)+e(resource)+'</span><strong>'+e(value)+'</strong></li>').join('')+'</ul>':note(fallback))+'</section>';
const tabs=(tab,count)=>'<div class="packet-tabs" role="group" aria-label="Data Units views"><button data-packet-tab="supplies" type="button" aria-pressed="'+(tab==='supplies')+'">Supplies</button><button data-packet-tab="locker" type="button" aria-pressed="'+(tab==='locker')+'">Field Locker <b>'+count+'</b></button><button data-packet-tab="refinery" type="button" aria-pressed="'+(tab==='refinery')+'">Refinery</button></div>';
const itemIcon=art=>'<img src="assets/research/roman-icons/'+e(art)+'.webp" alt="" width="48" height="48">';
const itemRow=(item,label,quantity=1)=>'<li class="locker-item">'+itemIcon(item.art)+'<div><b>'+e(item.name)+'</b><small>'+e(label)+'</small></div><span class="locker-owned">'+e(quantity)+'</span></li>';
const fieldArt={'relay-lens':'sensor-calibration','shield-coupler':'capacitor-bank','flight-recorder':'route-mapping'};
const blueprints=data=>data.workshop?.blueprints??data.shipModules??[];
const shipRows=data=>blueprints(data).length?'<ul class="locker-grid">'+blueprints(data).map(m=>itemRow(m,'HQ '+m.tier+' Citadel · '+m.slot+' · clear '+m.clear)).join('')+'</ul>':note('No ship modules yet. Revisit HQ 2–5 Citadels after their first clear to recover starter modules.');
const sharedPartRows=data=>Object.entries(data.workshop?.parts??{}).filter(([k])=>Object.hasOwn(PART_NAMES,k)).map(([k,n])=>itemRow({name:PART_NAMES[k],art:{lens:'sensor-calibration',coupler:'capacitor-bank',recorder:'route-mapping'}[k]},'Shared workshop component · Map / Cauter / expeditions',n)).join('');
const salvageRows=data=>data.workshop===null?note('Connecting to the shared workshop inventory…'):data.workshop?'<ul class="locker-grid">'+sharedPartRows(data)+'</ul>':data.fieldSalvage?.length?'<ul class="locker-grid">'+data.fieldSalvage.map(m=>itemRow({...m,art:fieldArt[m.id]??'recovery-ledger'},'Cauter · Field salvage')).join('')+'</ul>':note('No field items recovered yet. Collected walkaround finds will appear here.');
export default function render(data,{tab='supplies'}={}){
 const count=blueprints(data).length+(data.workshop===null?0:data.workshop?Object.values(data.workshop.parts??{}).reduce((a,b)=>a+(Number(b)||0),0):(data.fieldSalvage?.length??0))+(data.empModules?.length??0);
 const header=tabs(tab,count);const empRows=data.empModules?.length?'<ul class="locker-grid">'+data.empModules.map(m=>itemRow(m,'Campaign EMP access · Active protection')).join('')+'</ul>':note('Recovered protection modules will appear here.');
 if(tab==='refinery')return panel('packets',header+renderSector4(data.sector4));
 if(tab==='locker')return panel('packets',header+tray('Citadel blueprints',shipRows(data))+tray('Recovered components',salvageRows(data))+tray('EMP access modules',empRows)+note('Manage ship fittings in the Ship Hangar. Recovered items appear here.'));
 return panel('packets',header+supply('Frontier supplies','frontier',data.assets,'Connecting to the map supply ledger…')+
  supply('Event lab rewards','lab',data.balance,'Lab reward ledger unavailable.')+
  tray('Training reserve',rows([['Units in reserve',data.units]])+
    note('Virus training uses the Frontier resource wallet. Research supply ledger remains separate.')+
    link('nano','Open Nano Infection','nano')));
}
