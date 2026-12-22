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
export default function render(data){
 return panel('packets',supply('Frontier supplies','frontier',data.assets,'Connecting to the map supply ledger…')+
  supply('Lab supplies','lab',data.balance,'Lab supply ledger unavailable.')+
  tray('Training reserve',rows([['Units in reserve',data.units]])+
    note('Lab supplies and Frontier supplies are separate stores.')+
    link('nano','Open Nano Infection','nano')));
}
