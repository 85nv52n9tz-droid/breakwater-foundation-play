import {escapeText,note,panel,rows,tray,link,seconds} from './dock-panels-core.mjs';
import {labs} from './virus-training.mjs?v=1&daytime-batch-v20';
import {sector2Panel} from './sector2-ui.mjs?rev=review-v21';
import {strainArtwork} from './strain-artwork.mjs?v=native-idle-v2';
function reserveRows(stock){
 return '<ul class="dock-screen-list dock-nano-reserve-list">'+labs.map((strain,i)=>{
  const n=(stock[i]??[]).reduce((sum,count)=>sum+count,0);
  const image=`<img src="${strainArtwork[i]}" width="31" height="29" alt="">`;
  return `<li><span>${image}${escapeText(strain.name)}</span><strong>${n}</strong></li>`;
 }).join('')+'</ul>';
}
export default function render(data){
 const job=data.lab?.job;
 const remaining=job?job.end-data.now:0;
 const unit=job?labs[job.lab]?.tiers[job.tier]?.[0]:'';
 const status=job&&unit?rows([[unit+' ×'+job.qty,remaining>0?seconds(remaining):'Ready to collect']]):note('No batch in training.');
 return panel('nano',tray('Training bay',status+link('nano','Open Virus Lab','viruses'))+
  tray('Reserve',data.lab?.stock?.length?reserveRows(data.lab.stock):note('Reserve unavailable.'))+
  tray('Research',link('hq','View research branches','research'))+sector2Panel(data));
}
