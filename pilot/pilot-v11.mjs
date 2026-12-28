import {PILOTS,PILOT_STORAGE_KEY,appointPilot,pilotGate,readAppointedPilot,readPilotAccount} from '../pilot-bonuses.mjs?v=1&offline-hq-1';
const $=id=>document.getElementById(id),scene=$('scene'),stage=$('pilot-stage'),ctx=stage.getContext('2d',{alpha:false}),target=$('pilot-targets'),status=$('pilot-status'),summary=$('pilot-dossier');
const firstArt=$('pilot-first-art');
const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
const bits=new Map(),buttons=[];let art,epoch=0,pending=0,selectedPilot=null;
const appoint=$('pilot-appoint'),appointNote=$('appoint-note');
const W=540,H=960;
const appointment=p=>{const account=readPilotAccount(window),gate=pilotGate(p.art,account);return {gate,active:gate.ok&&readAppointedPilot()===p.art,account};};
function refreshAppointment(note=false){
 if(!selectedPilot||pane)return;
 const {gate,active}=appointment(selectedPilot),name=selectedPilot.name;
 scene.dataset.appointedPilot=readAppointedPilot()??'';
 appoint.setAttribute('aria-pressed',String(active));
 appoint.setAttribute('aria-disabled',String(!gate.ok));
 appoint.setAttribute('aria-label',active?name+' appointed':gate.ok?'Appoint '+name:'Appoint '+name+' · '+gate.reason);
 appoint.querySelector('span').textContent=active?'Appointed':gate.ok?'Click to Appoint':'Locked';
 if(note){appointNote.textContent=active?name+' is your active pilot.':!gate.ok?gate.reason:'';appointNote.hidden=!appointNote.textContent;}
}

let latestPaint=null;
function resizePilotCanvas(){
 const width=scene.clientWidth||W;
 const scale=Math.max(1,Math.min(2.5,width*(window.devicePixelRatio||1)/W));
 const bw=Math.round(W*scale),bh=Math.round(H*scale);
 if(stage.width!==bw||stage.height!==bh){stage.width=bw;stage.height=bh;}
 ctx.setTransform(bw/W,0,0,bh/H,0,0);
}
window.addEventListener('resize',()=>{if(latestPaint)paint(...latestPaint);},{passive:true});
function nowRound(x){const d=Math.floor(x),f=x-d;return f===.5?d+(d%2):Math.round(x);}
function ease(a,b,t){const u=Math.max(0,Math.min(1,(t-a)/(b-a)));return u*u*(3-2*u);}
function asset(file){
 if(!bits.has(file)){
  const load=new Promise((resolve,reject)=>{const img=new Image();img.decoding='async';img.onload=()=>{if(img.decode)img.decode().catch(()=>{}).then(()=>resolve(img));else resolve(img);};img.onerror=reject;img.src='art/'+file;});
  bits.set(file,load);load.catch(()=>bits.delete(file));
 }
 return bits.get(file);
}
const file=a=>a.file??a;
const put=(layer,meta,x=meta.x,y=meta.y)=>ctx.drawImage(layer,x,y);
function geometry(p,t){
 const move=ease(.54,1.07,t),shift=ease(.16,.79,t);
 return {move,x:nowRound(273-130*shift),py:599-p.hero.h,px:nowRound(nowRound(273-130*shift)-p.hero.w/2),dx:nowRound(W-283*move),dy:150+nowRound(11*(1-move))};
}
function label(txt,x,y,size=14,tone='#d1dbcf',kind='mono',align='left'){
 ctx.font=kind==='mono'?size+'px PilotMono, monospace':'700 '+size+'px PilotEngraved, system-ui, sans-serif';
 ctx.textAlign=align;ctx.textBaseline='top';
 ctx.fillStyle='#081519';ctx.fillText(txt,x,y+1);
 ctx.fillStyle=tone;ctx.fillText(txt,x,y);
}
const benefitDisplay={"+15% reinforcement travel speed":["Reinforcements 15% faster"],"+15 pp gear discovery odds":["Gear discovery odds +15 pp"],"3 s shorter scan cooldown":["3s shorter scan cooldown"],"+30 s garrison time":["+30s garrison time"],"Prevents loss of 2 payload bots":["Prevents loss of","2 payload bots"],"+50% supply rewards from special-event chests":["Special-event chests:","+50% supply rewards"],"25% lower Prism Core costs in special events":["Special events:","Prism Core costs \u221225%"]};
function benefitLines(original){
 const explicit=benefitDisplay[original];
 if(explicit)return explicit;
 const display=original.replace(/\b(\d+)\s+s\b/g,'$1s');
 ctx.font='700 15px PilotEngraved, system-ui, sans-serif';
 if(ctx.measureText(display).width<=219)return [display];
 const lines=[];let line='';
 for(const word of display.split(' ')){
  const next=line?line+' '+word:word;
  if(line&&ctx.measureText(next).width>219){lines.push(line);line=word;}
  else line=next;
 }
 if(line)lines.push(line);
 return lines;
}
function paint(p,frames,t){
 latestPaint=[p,frames,t];resizePilotCanvas();
 ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
 const {shell,roster,hero,heading}=frames;
 ctx.drawImage(shell,0,0);
 if(heading)ctx.drawImage(heading,0,0);
 label('10 DOSSIERS',445,93,12,'#c7d5c8','mono','center');
 const q=geometry(p,t);
 const x=nowRound(143+Math.max(0,q.x-143)*.31-hero.width/2),y=599-p.hero.h;
 ctx.save();ctx.beginPath();ctx.rect(26,147,214,452);ctx.clip();
 ctx.filter='contrast(1.07) brightness(1.035)';
 ctx.drawImage(hero,x,y);ctx.restore();
 label(p.cls.toUpperCase(),42,597,12,p.tone);
 label(p.name.toUpperCase(),42,611,21,'#eff0dc','face');
 ctx.save();ctx.beginPath();ctx.rect(270,150,240,459);ctx.clip();
 const dx=(1-q.move)*17;
 ctx.globalAlpha=.7+.3*q.move;
 for(const [i,line] of p.perks.entries()){
  const future=PILOTS[p.art]?.future.includes(line);
  const lines=benefitLines(future?'Future: '+line:line);
  const y=209+i*50+(lines.length===1?8:0);
  for(const [r,text] of lines.entries())label(text,283,y+r*17,15,future?'#aabbb7':'#f6f8ef','face');
 }
 label(p.ship.toUpperCase(),283+dx,487,24,'#eadcba','face');
 for(const [i,line] of p.pair.entries())label(line,283+dx,520+i*19,15,'#f6f8ef','face');
 label('Applies on paired ship only',283+dx,565,12,'#aabbb7');
 ctx.restore();
 label('01–10',497,682,11,'#aabbb7','mono','right');
 for(const [i,d] of art.pilots.entries()){
  const col=i%5,row=Math.floor(i/5),rx=29+col*97,ry=707+row*98;
  ctx.save();ctx.filter='contrast(1.09) brightness(1.04)';
  ctx.drawImage(roster,col*68,row*56,68,56,rx+11,ry+7,68,56);ctx.restore();
  ctx.strokeStyle=d===p?d.tone:'#65746d';ctx.lineWidth=d===p?2:1;
  if(ctx.roundRect){ctx.beginPath();ctx.roundRect(rx+8,ry+4,74,61,4);ctx.stroke();}
  else ctx.strokeRect(rx+8,ry+4,74,61);
  label(d.gate,rx+46,ry+70,14,d.tone,'face','center');
 }
 label('FLIGHT COMMAND',34,928,11,'#a8b9af');
}
function describe(p){
 const name=Object.assign(document.createElement('h2'),{textContent:p.name+' · '+p.cls});
 const benefits=Object.assign(document.createElement('h3'),{textContent:'Class benefits'});
 const list=()=>document.createElement('ul');const add=(ul,items)=>ul.append(...items.map(value=>Object.assign(document.createElement('li'),{textContent:value})));
 const perks=list();add(perks,p.perks.map(line=>PILOTS[p.art]?.future.includes(line)?line+' (future)':line));
 const ship=Object.assign(document.createElement('h3'),{textContent:p.ship+' ship bonus — applies only when this pilot is appointed and this ship is dispatched.'});
 const pairs=list();add(pairs,p.pair);
 summary.replaceChildren(name,benefits,perks,ship,pairs);
}
async function ready(p){
 const [shell,roster,hero,heading]=await Promise.all([asset('flight-recast-shell-final-brass-v4.webp'),asset('flight-recast-portraits.webp'),asset(p.hero.file),asset('flight-heading-contrast-v1.webp').catch(()=>null),document.fonts?.load('700 17px PilotEngraved')?.catch(()=>{}),document.fonts?.load('14px PilotMono')?.catch(()=>{})]);
 return {shell,roster,hero,heading};
}
function commitPilot(p,i){
 buttons[i].setAttribute('aria-pressed','true');buttons[i].dataset.pending='false';scene.dataset.pilot=p.art;
 selectedPilot=p;appoint.hidden=!!pane;
 refreshAppointment(true);
 const insert={x:p.pane.x+61,y:p.pane.y+441,w:142,h:30};
 place(appoint,insert.x,insert.y,insert.w,64);
 // Preserve the earlier full-nameplate shortcut without moving the visible insert.
 appoint.style.setProperty('--name-x',(p.nameplate.x-insert.x)/insert.w*100+'%');
 appoint.style.setProperty('--name-y',(p.nameplate.y-insert.y)/64*100+'%');
 appoint.style.setProperty('--name-w',p.nameplate.w/insert.w*100+'%');
 appoint.style.setProperty('--name-h',p.nameplate.h/64*100+'%');

 status.hidden=true;scene.setAttribute('aria-busy','false');
}
async function show(i){
 const p=art.pilots[i],run=++epoch;
 cancelAnimationFrame(pending);scene.dataset.motion='loading';scene.dataset.requestedPilot=p.art;scene.setAttribute('aria-busy','true');
 for(const [n,b] of buttons.entries()){
  b.setAttribute('aria-pressed',String(n===i));
  b.dataset.pending=String(n===i);
 }
 describe(p);appointNote.hidden=true;appoint.hidden=true;

 try{
  const artframes=await ready(p);if(run!==epoch)return;
  commitPilot(p,i);firstArt.hidden=true;
  if(motion.matches){paint(p,artframes,3);scene.dataset.motion='settled';return;}
  scene.dataset.motion='sliding';paint(p,artframes,0);
  let start=null;
  const tick=ms=>{
   if(run!==epoch)return;
   start??=ms;const t=(ms-start)/720;
   if(motion.matches||t>=1.08){paint(p,artframes,3);scene.dataset.motion='settled';return;}
   paint(p,artframes,t);pending=requestAnimationFrame(tick);
  };
  pending=requestAnimationFrame(tick);
 }catch{
  if(run!==epoch)return;scene.dataset.motion='error';buttons[i].dataset.pending='false';scene.setAttribute('aria-busy','false');
  status.textContent='The dossier could not load. Tap its portrait to retry.';status.hidden=false;
 }
}
function place(button,x,y,w,h){
 const s=button.style;s.left=x/W*100+'%';s.top=y/H*100+'%';s.width=w/W*100+'%';s.height=h/H*100+'%';
}
function tile(p,i){
 const b=Object.assign(document.createElement('button'),{type:'button',className:'target roster-target'});
 b.setAttribute('aria-label','Inspect '+p.name+', '+p.cls+', '+p.gate);
 b.setAttribute('aria-pressed','false');b.setAttribute('aria-controls','pilot-dossier');b.title=p.name+' · '+p.cls;
 place(b,29+(i%5)*97,707+Math.floor(i/5)*98,91,91);
 b.addEventListener('click',()=>show(i));b.addEventListener('keydown',e=>{
  const steps={ArrowLeft:-1,ArrowRight:1,ArrowUp:-5,ArrowDown:5};
  if(!(e.key in steps))return;
  e.preventDefault();buttons[(i+steps[e.key]+buttons.length)%buttons.length].focus();
 });
 return b;
}
function exit(){
 if(window.parent!==window)window.parent.postMessage({type:'vice-pilot-return'},location.origin);
 else location.href='../';
}
const paneButtons=[...document.querySelectorAll('[data-profile-pane]')];
const panes={hub:$('profile-hub'),cosmetics:$('profile-cosmetics')};
let pane=null;
function view(name,focus=false){
 pane=name;
 for(const [id,section] of Object.entries(panes)){
  section.hidden=id!==pane;
  if(id===pane)for(const img of section.querySelectorAll('img[data-src]')){img.src=img.dataset.src;delete img.dataset.src;}
 }

 for(const button of paneButtons){
  const selected=button.dataset.profilePane===pane;
  button.setAttribute('aria-pressed',String(selected));
  button.querySelector('img').src='art/hub/'+button.dataset.profilePane+'-'+(selected?'active':'inactive')+'.webp';
 }
 target.inert=!!pane;appoint.hidden=!!pane||!selectedPilot||scene.getAttribute('aria-busy')==='true';appointNote.hidden=true;if(!pane&&selectedPilot)refreshAppointment(true);
 if(focus) (pane?panes[pane].querySelector('button'):$('pilot-return'))?.focus({preventScroll:true});
}
for(const b of paneButtons)b.addEventListener('click',()=>view(b.dataset.profilePane, true));
const hubButtons=[...document.querySelectorAll('[data-hub-page]')], hubPages=[...document.querySelectorAll('[data-hub-content]')];
for(const b of hubButtons)b.addEventListener('click',()=>{
 const key=b.dataset.hubPage;
 for(const q of hubButtons)q.setAttribute('aria-pressed',String(q===b));
 for(const c of hubPages)c.hidden=c.dataset.hubContent!==key;
 if(key==='gameplay')$('hub-motion-status').textContent='Reduce Motion is '+(motion.matches?'on':'off')+' on this device.';
});
function back(){
 if(pane){view(null,true);return}
 exit();
}
$('pilot-return').addEventListener('click',back);
const aliasForm=$('hub-alias-form'),aliasInput=$('hub-alias-input'),namePlate=$('hub-alias'),editAlias=$('edit-alias');
const aliasKey='breakwater-foundation:profile-alias-v1';
try{const a=localStorage.getItem(aliasKey);if(a)namePlate.textContent=a.slice(0,28)}catch{}
editAlias.addEventListener('click',()=>{
 aliasForm.hidden=!aliasForm.hidden;
 editAlias.setAttribute('aria-expanded',String(!aliasForm.hidden));
 if(!aliasForm.hidden){aliasInput.value=namePlate.textContent==='Your Name'?'':namePlate.textContent;aliasInput.focus()}
});
aliasForm.addEventListener('submit',e=>{
 e.preventDefault();const a=aliasInput.value.trim().slice(0,28);
 try{if(a)localStorage.setItem(aliasKey,a);else localStorage.removeItem(aliasKey)}catch{}
 namePlate.textContent=a||'Your Name';aliasForm.hidden=true;editAlias.setAttribute('aria-expanded','false');editAlias.focus();
});
for(const b of document.querySelectorAll('[data-workshop]'))b.addEventListener('click',()=>{
 if(window.parent!==window)window.parent.postMessage({type:'vice-pilot-cosmetic',kind:b.dataset.workshop},location.origin);
 else location.href='../';
});

window.addEventListener('keydown',e=>{if(e.key==='Escape'&&window.parent!==window){e.preventDefault();back();}});
appoint.addEventListener('click',()=>{
 if(!selectedPilot||pane||scene.getAttribute('aria-busy')==='true')return;
 const {active,account}=appointment(selectedPilot);
 const result=active?{ok:true,name:selectedPilot.name}:appointPilot(selectedPilot.art,account);
 refreshAppointment();
 appointNote.textContent=result.ok?result.name+' is your active pilot.':result.reason;
 appointNote.hidden=false;
});
window.addEventListener('storage',e=>{if(e.key===PILOT_STORAGE_KEY||e.key===null)refreshAppointment(true);});
window.addEventListener('focus',()=>refreshAppointment(true));
async function init(){
 const r=await fetch('scene.json?rev=parity-1',{credentials:'same-origin'});if(!r.ok)throw Error('Pilot scene unavailable');
 art=await r.json();if(art.pilots.length!==10||!ctx)throw Error('Pilot scene incomplete');
 buttons.push(...art.pilots.map(tile));target.replaceChildren(...buttons);
 // The first poster is the exact default settled composition at screen resolution.
 // Default selection is a viewer selection, never an equip or portrait rewrite.
 const p=art.pilots[0];describe(p);commitPilot(p,0);scene.dataset.motion='settled';
 try{await firstArt.decode();}
 catch{if(epoch===0)await show(0);}
 if(!firstArt.naturalWidth&&!firstArt.hidden)throw Error('Pilot presentation unavailable');
 if(window.parent!==window)window.parent.postMessage({type:'vice-pilot-ready'},location.origin);
 if(epoch===0&&!firstArt.hidden)ready(p).then(frames=>{
  if(epoch!==0||selectedPilot!==p)return;
  paint(p,frames,3);firstArt.hidden=true;
 }).catch(()=>{});
}
function unavailable(){
 status.textContent='The Pilot roster is unavailable. Return to the map and try again.';status.hidden=false;
 scene.setAttribute('aria-busy','false');
 if(window.parent!==window)window.parent.postMessage({type:'vice-pilot-unavailable'},location.origin);
}
init().catch(unavailable);
// Keep the old locally available CTA as fallback if optional native artwork is late.
firstArt.decode().catch(()=>{}).then(()=>asset('flight-appoint-bare-v1.webp')).then(()=>{
 appoint.dataset.castChip='ready';
}).catch(()=>{});
