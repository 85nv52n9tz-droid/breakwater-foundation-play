// Shared source-of-truth panel: quantity selection only, no local inventory writes.
import {labs,marks} from '../virus-training.mjs';
export function chooseVirusPayload({stock,capacity,siteName,ships=[],selectedSlot}={}){
 return new Promise(resolve=>{
  if(!stock||stock.flat().every(n=>!n)){resolve(null);return;}
  const box=document.createElement('dialog');box.className='virus-deploy-dialog';box.setAttribute('aria-label','Deploy viruses');
  const heading=document.createElement('h2');heading.textContent='Deploy virus payload';
  const subtitle=document.createElement('p');subtitle.textContent='Target: '+siteName+' · Only selected viruses leave your reserve.';
  const form=document.createElement('form');form.method='dialog';
  const grid=document.createElement('div');grid.className='virus-deploy-grid';
  const inputs=[];
  let selected=ships.find(s=>s.slot===selectedSlot&&!s.disabled)||ships.find(s=>!s.disabled)||null;
  if(ships.length&&!selected){resolve(null);return;}
  if(selected)capacity=selected.capacity;
  const shipPicker=document.createElement('div');shipPicker.className='virus-deploy-ships';shipPicker.setAttribute('role','group');shipPicker.setAttribute('aria-label','Choose attack ship');
  const shipButtons=[];
  for(let f=0;f<3;f++)for(let t=0;t<3;t++){
   const n=stock[f][t];if(!n)continue;
   const row=document.createElement('label');row.className='virus-deploy-row';
   const name=document.createElement('span');name.textContent=labs[f].tiers[t][0]+' · '+marks[t]+' ('+n+' ready)';
   const q=document.createElement('input');q.type='number';q.inputMode='numeric';q.min='0';q.max=String(n);q.step='1';q.value='0';
   q.dataset.family=f;q.dataset.tier=t;row.append(name,q);grid.append(row);inputs.push(q);
  }
  const total=document.createElement('p');total.setAttribute('aria-live','polite');
  const actions=document.createElement('div');actions.className='virus-deploy-actions';
  const make=(v,type='button')=>{const b=document.createElement('button');b.type=type;b.textContent=v;return b;};
  const all=make('Max'),equal=make('Equal'),none=make('Clear'),cancel=make('Cancel'),send=make('Deploy','submit');
  // Native dialog focus otherwise lands on the first quantity field and opens iOS's keyboard.
  all.autofocus=true;
  const values=()=>inputs.map(q=>Math.min(Number(q.max),Math.max(0,Math.floor(Number(q.value)||0))));
  function update(){const used=values().reduce((a,b)=>a+b,0);total.textContent='Selected '+used+' / '+capacity+' · Losses carry over between attacks';send.disabled=used<1||used>capacity;}
  function fill(divisor=1){let n=capacity;for(const q of [...inputs].sort((a,b)=>Number(b.dataset.tier)-Number(a.dataset.tier))){const chosen=Math.min(n,Math.floor(Number(q.max)/divisor));q.value=String(chosen);n-=chosen;}update();}
  for(const ship of ships){const button=make('');button.className='virus-deploy-ship';button.disabled=!!ship.disabled;button.setAttribute('aria-label',ship.name+' · '+(ship.disabled?ship.status:'Ready'));const img=document.createElement('img');img.alt='';img.src=ship.image;const label=document.createElement('strong');label.textContent=ship.name;const status=document.createElement('small');status.textContent=ship.disabled?ship.status:'M'+(ship.slot+1)+' · '+ship.capacity+' capacity';button.append(img,label,status);button.setAttribute('aria-pressed',String(selected===ship));button.onclick=()=>{selected=ship;capacity=ship.capacity;for(const [s,b] of shipButtons)b.setAttribute('aria-pressed',String(s===ship));if(values().reduce((a,b)=>a+b,0)>capacity)fill();else update();};shipButtons.push([ship,button]);shipPicker.append(button);}
  all.onclick=()=>fill();equal.onclick=()=>fill(3);none.onclick=()=>{for(const q of inputs)q.value='0';update();};
  for(const q of inputs)q.addEventListener('input',update);
  let done=false;
  function finish(value){if(done)return;done=true;box.close();box.remove();resolve(value);}
  cancel.onclick=()=>finish(null);box.addEventListener('cancel',e=>{e.preventDefault();finish(null);});
  form.addEventListener('submit',e=>{e.preventDefault();update();if(send.disabled)return;const out=[[0,0,0],[0,0,0],[0,0,0]],v=values();inputs.forEach((q,i)=>out[+q.dataset.family][+q.dataset.tier]=v[i]);finish(selected?{slot:selected.slot,shipId:selected.id,viruses:out}:out);});
  actions.append(all,equal,none,cancel,send);if(ships.length)form.append(shipPicker);form.append(grid,total,actions);box.append(heading,subtitle,form);
  document.body.append(box);fill();box.showModal();all.focus({preventScroll:true});
 });
}
export function showAIAdaptation(notice,{onRescout}={}){
 if(!notice?.affected?.length)return;
 document.querySelector('[data-ai-adaptation]')?.remove();
 const box=document.createElement('aside');box.dataset.aiAdaptation='true';box.className='ai-adaptation-notice';box.setAttribute('role','alert');
 const h=document.createElement('h2');h.textContent='AI adaptation detected';
 const p=document.createElement('p');p.textContent='Virus technology upgraded at HQ '+notice.hq+'. '+notice.affected.length+' previously cleared Citadel'+(notice.affected.length===1?'':'s')+' require updated reconnaissance. Previous casualties are preserved.';
 const act=document.createElement('button');act.textContent='Scout affected Citadel';act.onclick=()=>{box.remove();onRescout?.(notice.affected[0]);};
 const close=document.createElement('button');close.textContent='Dismiss';close.onclick=()=>box.remove();
 box.append(h,p,act,close);document.body.append(box);
}
