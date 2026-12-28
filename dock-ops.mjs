import {escapeText,note,panel,rows,tray,link} from './dock-panels-core.mjs';
const segmentPaths=['M2 1h6l1 1-1 1H2L1 2z','M9 3l1 1v4L9 9 8 8V4z','M9 10l1 1v4l-1 1-1-1v-4z','M2 16h6l1 1-1 1H2l-1-1z','M1 10l1 1v4l-1 1-1-1v-4z','M1 3l1 1v4L1 9 0 8V4z','M2 8.5h6L9 9.5l-1 1H2l-1-1z'];
const digits=['1111110','0110000','1101101','1111001','0110011','1011011','1011111','1110000','1111111','1111011'];
function etaLabel(value){
 const [minutes,seconds]=String(value).split(':').map(Number);
 return `${minutes} minute${minutes===1?'':'s'}, ${seconds} second${seconds===1?'':'s'} remaining`;
}
function etaSvg(value){
 let width=0;
 const groups=String(value).split('').map(char=>{
  const x=width;
  if(char===':'){width+=5;return `<path class="eta-lit" d="M${x+1} 6h2v2h-2zm0 5h2v2h-2z"/>`;}
  width+=12;
  const mask=digits[Number(char)]||'0000000';
  return `<g transform="translate(${x})">${segmentPaths.map((d,i)=>`<path class="eta-${mask[i]==='1'?'lit':'off'}" d="${d}"/>`).join('')}</g>`;
 });
 return `<svg viewBox="0 0 ${width} 19" width="${width}" height="19" aria-hidden="true">${groups.join('')}</svg>`;
}
function flightLabel(f){return f.name+' · '+f.label;}
function flightRows(flights){return '<ul class="dock-screen-list dock-ops-flights">'+flights.map(f=>{
 const label=escapeText(flightLabel(f));
 return `<li><span class="dock-ops-flight-label" title="${label}">${label}</span><span class="dock-ops-clock" role="img" aria-label="${etaLabel(f.time)}" data-eta="${escapeText(f.time)}">${etaSvg(f.time)}</span></li>`;
 }).join('')+'</ul>';}
function live(part,html){return `<div data-ops-live="${part}">${html}</div>`;}
function dailyPreview(d){
 const selected=d?.tasks?.find(t=>t.ready&&!t.done)??d?.tasks?.find(t=>!t.done);
 const points=Math.max(0,Math.min(325,d?.points||0));
 return '<div class="daily-deck"><div><strong>'+points+' / 325</strong><p>'+escapeText(selected?selected.title+' · '+selected.progress+' / '+selected.goal:'Daily activity assignments')+'</p><div class="ops-daily-meter"><span style="width:'+100*points/325+'%"></span></div></div><a href="#daily" class="ops-daily-link" data-daily-claims="'+(d?.claimCount||'')+'">Open Daily<br>Missions</a></div>';
}
export default function render(data){
 return panel('ops',tray('Campaign objective',live('objective',note(data.objective||(data.online?'Open Ember Frontier to pick up the next objective.':'Connecting to Ember Frontier…')))+link('map','Open Map','map')).replace('class="dock-screen-tray"','class="dock-screen-tray ops-campaign"')+
 '<section class="dock-screen-tray ops-daily"><div class="ops-daily-head"><span><img src="assets/daily/daily-map-emblem.webp" alt=""><h2>Daily Missions</h2></span></div>'+live('daily',dailyPreview(data.daily))+'</section>'+
   tray('Reports & inventory','<nav class="ops-shortcuts"><a class="dock-screen-link" href="#mail"><img src="assets/mail-off.webp" alt=""><span>System Mail & reports</span></a><a class="dock-screen-link" href="#packets" data-field-locker><img src="assets/packets-off.webp" alt=""><span>Data Units & Field Locker</span></a><a class="dock-screen-link" href="#events"><img src="assets/events-off.webp" alt=""><span>Weekly Circuit</span></a><a class="dock-screen-link" href="#vip"><img src="assets/hq-off.webp" alt=""><span>Prism & VIP</span></a><a class="dock-screen-link" href="#alliance"><img src="assets/alliance-off.webp" alt=""><span>Alliance command</span></a></nav>')+
   tray('In flight',live('flights',data.flights.length?flightRows(data.flights):note(data.online?'All marches are docked.':'Flight status will appear when the map loads.')))+
   tray('Career & standings',link('champ','Open City Rankings','champ')));
}
export function refreshOps(current,next){
 for(const name of ['objective','daily','flights','record']){
  const selector=`[data-ops-live="${name}"]`;
  const before=current.querySelector(selector),after=next.querySelector(selector);
  if(!before||!after||before.innerHTML===after.innerHTML)continue;
  if(name==='flights'){
   const a=[...before.querySelectorAll('.dock-ops-flight-label')];
   const b=[...after.querySelectorAll('.dock-ops-flight-label')];
   if(a.length&&a.length===b.length&&a.every((row,i)=>row.textContent===b[i].textContent)){
    const oldClocks=before.querySelectorAll('.dock-ops-clock');
    const newClocks=after.querySelectorAll('.dock-ops-clock');
    for(let i=0;i<oldClocks.length;i++){
     const from=oldClocks[i],to=newClocks[i];
     if(from.dataset.eta===to.dataset.eta)continue;
     from.dataset.eta=to.dataset.eta;
     from.setAttribute('aria-label',to.getAttribute('aria-label'));
     from.innerHTML=to.innerHTML;
    }
    continue;
   }
  }
  before.innerHTML=after.innerHTML;
 }
}
