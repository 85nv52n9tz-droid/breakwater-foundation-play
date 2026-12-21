import {note,panel,rows,tray,link,escapeText as e} from './dock-panels-core.mjs';
const props={'Signal data':'data','AI salvage':'salvage','Cells':'cells','Prism Cores':'prism','Parts':'parts','Data':'data'};
const supply=(name,art,values,fallback)=>'<section class="dock-screen-tray"><h2 class="dock-supply-head"><img src="assets/dock-supplies/'+art+'.webp" width="56" height="39" alt=""><span>'+e(name)+'</span></h2>'+(values?'<ul class="dock-screen-list dock-supply-rows">'+values.map(([name,value])=>'<li><span><img src="assets/dock-supplies/'+props[name]+'.webp" width="27" height="25" alt="">'+e(name)+'</span><strong>'+e(value)+'</strong></li>').join('')+'</ul>':note(fallback))+'</section>';
export default function render(data){
 return panel('packets',supply('Frontier supplies','frontier',data.assets,'Connecting to the map supply ledger…')+
  supply('Lab supplies','lab',data.balance,'Lab supply ledger unavailable.')+
  tray('Training reserve',rows([['Units in reserve',data.units]])+
    note('Lab supplies and Frontier supplies are separate stores.')+
    link('nano','Open Nano Infection','nano')));
}
