const $=id=>document.getElementById(id),scene=$('scene'),stage=$('pilot-stage'),ctx=stage.getContext('2d',{alpha:false}),target=$('pilot-targets'),status=$('pilot-status'),summary=$('pilot-dossier');
const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
const bits=new Map(),buttons=[];let art,epoch=0,pending=0,selectedPilot=null;
const appoint=$('pilot-appoint'),appointNote=$('appoint-note');
const W=540,H=960;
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
function paint(p,frames,t){
 const {base,shadow,still,rail,name,hero,pane,early}=frames;
 ctx.drawImage(base,0,0);
 // Move only the narrow authored title strip. Background, dossier and hit areas stay registered.
 ctx.drawImage(base,0,0,W,72,0,7,W,72);
 ctx.drawImage(base,0,0,W,1,0,0,W,7);
 if(t>=1.08){put(still,p.still);return;}
 const q=geometry(p,t);
 put(shadow,art.shadow,art.shadow.x+q.x-143);
 put(hero,p.hero,q.px,q.py);
 put(name,p.nameplate);
 if(q.move>0)put(q.move>.92?pane:early,p.pane,q.dx,q.dy);
 put(rail,p.rail);
}
function describe(p){
 const name=Object.assign(document.createElement('h2'),{textContent:p.name+' · '+p.cls});
 const gate=Object.assign(document.createElement('p'),{textContent:'Commission: '+p.gate+'; '+p.field+'. Preview only.'});
 const benefits=Object.assign(document.createElement('h3'),{textContent:'Class benefits'});
 const list=()=>document.createElement('ul');const add=(ul,items)=>ul.append(...items.map(value=>Object.assign(document.createElement('li'),{textContent:value})));
 const perks=list();add(perks,p.perks);
 const ship=Object.assign(document.createElement('h3'),{textContent:'Proposed '+p.ship+' ship bonus — text only, not active.'});
 const pairs=list();add(pairs,p.pair);
 summary.replaceChildren(name,gate,benefits,perks,ship,pairs);
}
async function ready(p){
 const names={base:art.base,shadow:art.shadow,still:p.still,rail:p.rail,name:p.nameplate,hero:p.hero,pane:p.pane,early:p.early};
 return Object.fromEntries(await Promise.all(Object.entries(names).map(async ([k,v])=>[k,await asset(file(v))])));
}
async function show(i){
 const p=art.pilots[i],run=++epoch;
 cancelAnimationFrame(pending);scene.dataset.motion='loading';scene.dataset.requestedPilot=p.art;scene.setAttribute('aria-busy','true');
 for(const [n,b] of buttons.entries()){
  b.setAttribute('aria-pressed',String(n===i));
  b.dataset.pending=String(n===i);
 }
 describe(p);appointNote.hidden=true;

 try{
  const artframes=await ready(p);if(run!==epoch)return;
  buttons[i].dataset.pending='false';scene.dataset.pilot=p.art;
  selectedPilot=p;appoint.hidden=!!pane;
  appoint.setAttribute('aria-label','Click to appoint '+p.name+' (preview only)');
  const insert={x:p.pane.x+61,y:p.pane.y+441,w:142,h:30};
  place(appoint,insert.x,insert.y,insert.w,64);
  // Preserve the earlier full-nameplate shortcut without moving the visible insert.
  appoint.style.setProperty('--name-x',(p.nameplate.x-insert.x)/insert.w*100+'%');
  appoint.style.setProperty('--name-y',(p.nameplate.y-insert.y)/64*100+'%');
  appoint.style.setProperty('--name-w',p.nameplate.w/insert.w*100+'%');
  appoint.style.setProperty('--name-h',p.nameplate.h/64*100+'%');

  status.hidden=true;scene.setAttribute('aria-busy','false');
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
 for(const [id,section] of Object.entries(panes))section.hidden=id!==pane;
 for(const button of paneButtons){
  const selected=button.dataset.profilePane===pane;
  button.setAttribute('aria-pressed',String(selected));
  button.querySelector('img').src='art/hub/'+button.dataset.profilePane+'-'+(selected?'active':'inactive')+'.webp';
 }
 target.inert=!!pane;appoint.hidden=!!pane||!selectedPilot;appointNote.hidden=true;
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
 if(!selectedPilot||pane)return;
 appointNote.textContent='Pilot appointments aren’t connected in this preview.';
 appointNote.hidden=false;
});
async function init(){
 const r=await fetch('scene.json?rev=parity-1',{credentials:'same-origin'});if(!r.ok)throw Error('Pilot scene unavailable');
 art=await r.json();if(art.pilots.length!==10||!ctx)throw Error('Pilot scene incomplete');
 buttons.push(...art.pilots.map(tile));target.replaceChildren(...buttons);
 // Starts on the same Rafe inspection shown in the film. This is a viewer selection, never an equip.
 await show(0);
 // Prime the seen-at-rest frame first, then the moving pieces in bounded
 // groups. New clicks reuse decoded frames and start the original slide.
 void Promise.allSettled(art.pilots.map(p=>asset(file(p.still)))).then(async()=>{
  for(let i=1;i<art.pilots.length;i+=2)await Promise.allSettled(art.pilots.slice(i,i+2).map(ready));
 });
}
init().catch(()=>{status.textContent='The Pilot roster is unavailable. Return to the map and try again.';scene.setAttribute('aria-busy','false');});
