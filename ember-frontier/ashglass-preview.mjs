import {mountCosmetics} from './cosmetics.mjs?rev=route-4-native-cosmetics-2-district-assembly-detail-2-sidegrades-1&codex-hangar-v1&cosmetic-realism-v1';
import {paintAshglassLift} from './ashglass-chain-detail.mjs?rev=ripple-1';
import {createBoundedDistrictFrames} from './bounded-frame-loader.mjs?rev=district-native-detail-2&cosmetic-realism-v1';
/* Ashglass owner-preview cosmetics. Does not own flight, event, or campaign state. */
const ALLOWED={"district": ["breakwater", "Kindle", "Anvil", "Beacon", "Bastion", "Argent", "Titan", "Tempest", "Imperial", "Eclipse", "Zenith", "Aegis", "Meridian", "Noel", "Hollow", "Jade", "Sakura", "Solstice", "Crownline", "ashglass"], "hangar": ["breakwater", "Kindle", "Anvil", "Beacon", "Bastion", "Argent", "Titan", "Tempest", "Imperial", "Eclipse", "Zenith", "Aegis", "Meridian", "Noel", "Hollow", "Jade", "Sakura", "Solstice", "ashglass"]};
const vip=()=>Math.max(Number(globalThis.FoundationEconomy?.weeklyView?.()?.vip?.rank??0),Number(globalThis.VICE_PROFILE?.vip??0))>=10;
const SAVE='vice-blackout-appearance-v15';
const matchHQ=d=>d==='Crownline'?'breakwater':d;
// Preserve the three distinct ramp/door families; do not silently accept an unverified fit.
const family=d=>d==='breakwater'||d==='Crownline'?'earth':d==='ashglass'?'vault':'port';
export const compatibleHQ=(district,hangar)=>ALLOWED.district.includes(district)&&ALLOWED.hangar.includes(hangar)&&family(district)===family(hangar);
const cap=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const ease=q=>(q=cap(q),q*q*(3-2*q));
const range=(t,a,b)=>ease((t-a)/(b-a));
export const duration=14000;
export function ashglassTimeline(age,reduced=false){
 const p=cap(age/(reduced?165:duration));
 if(reduced)return {done:p>=1,stage:'Applying appearance',oldLift:0,oldAlpha:1,strip:0,build:0,seat:0,newLift:0,newAlpha:0};
 const oldLift=range(p,.045,.235),strip=range(p,.24,.374),build=cap((p-.38)/.32),seat=range(p,.726,.957);
 const stage=p<.24?'Hoisting HQ':p<.38?'Clearing fittings':p<.70?'Assembling the surface':p<.957?'Lowering HQ':'Releasing the rig';
 return {done:p>=1,stage,oldLift,oldAlpha:1-range(p,.209,.235),strip,build,seat,newLift:1-seat,p,newAlpha:range(p,.702,.726)};
}
export function makeAshglassState({storage,now=()=>performance.now(),isReduced=()=>false,blocked=()=>false}={}){
 const initial={district:'breakwater',hangar:'breakwater'};
 try{const saved=JSON.parse(storage?.getItem(SAVE)||'null');for(const k of Object.keys(ALLOWED)){const raw=String(saved?.[k]??'').toLowerCase();const id=ALLOWED[k].find(x=>x.toLowerCase()===(raw==='breakwater-works'?'breakwater':raw));if(id&&(id!=='Aegis'||vip()))initial[k]=id;}}catch{}
 if(!compatibleHQ(initial.district,initial.hangar))initial.hangar=matchHQ(initial.district);
 let current=initial,swap=null;
 const persist=()=>{try{storage?.setItem(SAVE,JSON.stringify(current));}catch{}};
 const start=(kind,id)=>{
  const to=kind==='pair'?{...id}:{...current,[kind]:id};
  if(kind==='district')to.hangar=matchHQ(id);
  if(swap||blocked()||!compatibleHQ(to.district,to.hangar)||
     (!vip()&&[to.hangar,to.district].includes('Aegis'))||
     (to.hangar===current.hangar&&to.district===current.district))return false;
  swap={from:current,to,t0:now(),reduced:isReduced(current,to)};return true;
 };
 function advance(t=now()){
  if(!swap)return null;
  const f=ashglassTimeline(Math.max(0,t-swap.t0),swap.reduced);
  if(f.done){current=swap.to;persist();swap=null;return f;}
  return f;
 }
 return {start,advance,get current(){return current;},get swap(){return swap;}};
}
const base='assets/ashglass/';
export function createAshglassPreview({byId,getJSON,image,on,focus,ready,blocked,storage,onChange=()=>{},getSlot=()=>1,onSeat=()=>{},isReduced=()=>false,now}){
 const state=makeAshglassState({storage,blocked,isReduced:(from,to)=>from.district===to.district&&isReduced(),now});
 const tab=byId('ashglass-toggle'),panel=byId('ashglass-panel'),dis=byId('ashglass-backdrop'),status=byId('ashglass-msg'),prog=byId('ashglass-stage');
 const close=byId('ashglass-close');
 const district=byId('district'),hangar=byId('hangar'),apply=byId('assemble');
 const show=s=>{if(status.textContent!==s)status.textContent=s};
 const media=p=>image(base+p+(/(?:-(?:hq|doors)-sharp|closed|aligned|open)-finish-v2\.webp$/.test(p)?'?rev=codex-hangar-v1&cosmetic-realism-v1':''));
 let m=null,assets=null,waiting=false,stage='',bad=false,apronMeta=null,legacyApronMeta=null,nearApronMeta=null;
 const loaded=new Set(['breakwater']);
 const target=(type,id)=>type==='district'?{district:id,hangar:matchHQ(id)}:{...state.current,hangar:id};
 function availability(type,id){
  if(!ALLOWED[type]?.includes(id))return 'Appearance unavailable';
  const to=target(type,id);
  if(!vip()&&[to.district,to.hangar].includes('Aegis'))return 'Requires VIP 10';
  if(!compatibleHQ(to.district,to.hangar))return 'Doesn’t fit your current district';
  if(to.district===state.current.district&&to.hangar===state.current.hangar)return 'Already equipped';
  if(!ready()||blocked()||waiting||state.swap)return 'Dock your marches and wait for incoming attacks to clear';
  return '';
 }
 const parentMessage=type=>{if(window.parent!==window)window.parent.postMessage({type},location.origin);};
 const openCosmetics=mountCosmetics({manifest:()=>m,current:()=>state.current,availability,
  onOpen:()=>parentMessage('foundation-cosmetics-open'),onClose:()=>parentMessage('foundation-cosmetics-close'),onBack:()=>parentMessage('foundation-cosmetics-back'),
  equip:(type,id)=>choose(target(type,id))});
 let cosmeticsRoute=0;
 window.addEventListener('foundation-cosmetics',e=>{
  const route=++cosmeticsRoute;
  if(!panel.hidden)open(false,false);
  if(openCosmetics(e.detail))return;
  void load().then(ok=>{if(ok&&cosmeticsRoute===route)openCosmetics(e.detail);});
 });

 function options(control,type){
  for(const [key,title] of [['standard','Standard'],['seasonal','Seasonal'],['premium','Premium']]){
   const group=document.createElement('optgroup');group.label=title;
   for(const id of ALLOWED[type]){
    const info=m[id];if((info?.group??'standard')!==key)continue;
    const locked=id==='Aegis'&&!vip();
    const text=type==='district'?info?.title??'Breakwater':id==='ashglass'?'Ashglass Vault':id==='breakwater'?'Breakwater':id;
    const opt=new Option(text+(locked?' · VIP 10':''),id);opt.disabled=locked;group.append(opt);
   }
   control.append(group);
  }
 }
 const describe=()=>{
  for(const opt of hangar.options??[])opt.disabled=(opt.value==='Aegis'&&!vip())||!compatibleHQ(district.value,opt.value);
  const same=district.value===state.current.district&&hangar.value===state.current.hangar;
  show(same?'This appearance is already fitted. Choose a different district to see it assemble.':district.value==='ashglass'?'Ashglass unlocks Berth IV with Sablewing. Dock all ships before changing.':'Choose a district to build it, or pick a compatible HQ and press Assemble.');update();
 };
 function preset(){hangar.value=matchHQ(district.value);describe()}
 district.onchange=()=>{
  if(!compatibleHQ(district.value,hangar.value))hangar.value=matchHQ(district.value);
  describe();
  if(district.value!==state.current.district)void choose({district:district.value,hangar:hangar.value});
 };
 hangar.onchange=describe;byId('match').onclick=preset;
 function open(v,returnFocus=true){
  panel.hidden=!v;dis.hidden=!v;tab.setAttribute('aria-expanded',String(v));
  if(v){district.value=state.current.district;hangar.value=state.current.hangar;close.focus({preventScroll:true});describe()}else if(returnFocus)tab.focus();update();
 }
 tab.onclick=()=>open(panel.hidden);dis.onclick=()=>open(false);
 close.onclick=()=>open(false);
 panel.onkeydown=e=>{if(e.key==='Escape')open(false)};
 // Decode a small working set; preserve exact 48/40 phase and 72-world-unit art frame.
 const yards=createBoundedDistrictFrames({packLimit:2,framesPerPack:7,parallel:2,queueLimit:8});
 let seatedAt=0,lastDeck=null,statusTimer=null;
 function prepare(id){return yards.prepare(id,state.current.district);}
 function release(id){yards.retain([id]);}
 async function load(to=state.current){
  try{
   if(!m){
    const data=await (assets??=getJSON(base+'catalog.json?rev=fleet-hq-finish-v2'));
    if(!m){m=data;options(district,'district');options(hangar,'hangar')}
   }
   if(to.district!==state.current.district)await prepare(state.current.district);
   await prepare(to.district);
   if(to.district==='ashglass'){
    apronMeta??=await getJSON(base+'ashglass-berth-iv.json');
    await media(apronMeta.src).decode();
   }
   if(to.district==='Crownline'){
    // Saved Crownline orders are allowed to finish on their original pad only.
    nearApronMeta??=await getJSON(base+'crownline-near-berth.json');
    legacyApronMeta??=await getJSON(base+'crownline-southeast-berth.json');
    await Promise.all([nearApronMeta,legacyApronMeta].map(q=>media(q.src).decode()));
   }
   for(const id of new Set([to.hangar,to.district])){
    if(!id||loaded.has(id))continue;
    const h=m[id]?.hangar;
    const paths=[h?.poster,h?.atlas].filter(Boolean);
    await Promise.all(paths.map(p=>media(p).decode()));loaded.add(id);
   }
   bad=false;return true;
  }catch{assets=null;bad=true;show('Missing artwork. Retry to keep your selected site.');return false}
 }
 async function choose(to){
  if(!ready()||blocked()||waiting||state.swap||!compatibleHQ(to.district,to.hangar)||
     (!vip()&&[to.hangar,to.district].includes('Aegis'))||
     (to.district===state.current.district&&to.hangar===state.current.hangar))return false;
  waiting=true;clearTimeout(statusTimer);
  open(false,false);focus?.();
  prog.hidden=false;prog.textContent='Preparing district artwork…';
  const ok=await load(to);waiting=false;
  if(ok&&state.start('pair',to)){onChange();update();return true}
  open(true);show(ok?'Dock your marches before changing the district.':'Artwork didn’t load; the current district is unchanged.');
  prog.hidden=true;update();return false;
 }
 apply.onclick=()=>choose({district:district.value,hangar:hangar.value});
 byId('ash-march-sable').onclick=()=>{
  const t=window.ViceEmberAppearance;
  if(!ready()||waiting||state.swap||!t?.setAshglassMarch?.(true))return;
  show(t.equipAshglassMarch?.()?'Sablewing fitted to March '+getSlot():'Choose a repaired, docked march.');
 };
 function update(){
  const busy=!ready()||waiting||!!state.swap||blocked();
  tab.disabled=waiting||!!state.swap||(!m&&!bad);
  apply.disabled=busy||!compatibleHQ(district.value,hangar.value)||(!bad&&district.value===state.current.district&&hangar.value===state.current.hangar);
  district.disabled=hangar.disabled=byId('match').disabled=busy;
  byId('ash-march-sable').disabled=busy;;
  if(!panel.hidden&&blocked())show('Dock all marches and wait for incoming attacks to clear.');
 }
 void load().then(update);
 function advance(t){
  const was=state.swap,step=state.advance(t);
  if(step&&!step.done&&stage!==step.stage){stage=step.stage;prog.hidden=false;prog.textContent=stage;}
  if(was&&!state.swap){
   seatedAt=t;release(state.current.district);prog.hidden=!was.reduced;stage='';onSeat(was,t);onChange();update();
   if(was.reduced){
    prog.textContent='Appearance applied instantly · Reduce Motion';
    statusTimer=setTimeout(()=>{if(!waiting&&!state.swap)prog.hidden=true;},2800);
   }
  }
  return state.swap?step:null;
 }
 function rect(meta,at,scale){const W=meta.worldWidth*scale,H=meta.worldHeight*scale;return {x:at[0]-W*meta.anchor[0],y:at[1]-H*meta.anchor[1],W,H};}
 function dust(ctx,at,scale,p,seed){
  if(p<=0||p>=1||isReduced())return;
  const env=Math.sin(Math.PI*p);
  ctx.save();
  for(let i=0;i<17;i++){
   const u=((i*23+seed*9)%67)/67;
   const wave=(p+i*.053)%1,x=at[0]+(u-.50)*12*scale*env,y=at[1]+(8+u*4-wave*4)*scale;
   const r=(.8+wave*2.7+u)*scale;
   const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,`rgba(186,151,109,${(env*(1-wave)*.12).toFixed(3)})`);g.addColorStop(1,'rgba(124,99,78,0)');
   ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);
  }ctx.restore();
 }
 function drawDistrict(ctx,t,at,scale,f){
  lastDeck=null;
  if(ctx.isContextLost?.())return;
  const sw=state.swap,change=f&&sw&&sw.from.district!==sw.to.district;
  const id=change&&f.build>0?sw.to.district:state.current.district;
  const amount=change?(f.build>0?f.build:1-f.strip):1;
  if(amount<=0)return;
  const freeze=!!change; // District ambience plays independently of system motion.
  const frame=amount<1?Math.min(47,Math.floor(amount*48)):
     48+(freeze?0:Math.floor(Math.max(0,t-seatedAt)/83.333333)%40);
  const draw=yards.request(id,frame,{direction:change&&f.build===0?-1:1,freeze:freeze&&amount>=1});
  if(!draw)return;
  const img=draw.img;
  try{
   if(img.width===0)throw new Error('District bitmap lost');
   ctx.drawImage(img,at[0]-36*scale,at[1]-41*scale,72*scale,72*scale);
   lastDeck=img;
  }catch{yards.invalidate(id,draw.index);}
 }
 function drawApron(ctx,at,scale,f,legacy=0){
  const meta=(legacy===2?legacyApronMeta:legacy===1?nearApronMeta:apronMeta);
  if(!meta)return;
  const sw=state.swap;
  let a=legacy||state.current.district==='ashglass'?1:0;
  if(!legacy&&sw&&f&&sw.from.district!==sw.to.district){
   if(sw.to.district==='ashglass')a=range(f.build,.69,.95);
   else if(sw.from.district==='ashglass')a=1-range(f.strip,0,.68);
  }
  const img=media(meta.src);
  if(a<=0||!on(img))return;
  ctx.save();ctx.globalAlpha*=a;
  ctx.drawImage(img,at[0]+meta.u*scale,at[1]+meta.v*scale,meta.w*scale,meta.h*scale);ctx.restore();
 }
 // Restore the approach above the decorative rail baked into the Earth poster.
 function railCut(ctx,at,scale,q){
  if(!lastDeck||q.id!=='breakwater'||q.dy>.6*scale)return;
  ctx.save();ctx.translate(...at);ctx.scale(scale,scale);
  ctx.beginPath();
  for(const [x,y] of [[-12.91,4.16],[-.67,6.34],[-3.7,9.37],[-15.95,7.19]])ctx.lineTo(x,y);
  ctx.closePath();ctx.clip();
  ctx.drawImage(lastDeck,-36,-41,72,72);ctx.restore();
 }
 function drawHangar(ctx,slot,at,scale,alpha=1,dy=0,id=state.current.hangar){
  if(!m)return false;
  if(!loaded.has(id)||!m[id]?.hangar)return false;
  const k=m[id].hangar,a=rect(k,at,scale),prior=media(k.poster);
  if(!on(prior))return false;
  ctx.save();ctx.globalAlpha=alpha;
  if(id==='ashglass'&&dy<4*scale){
   ctx.save();ctx.globalAlpha=alpha*(1-dy/(4*scale));ctx.translate(...at);ctx.scale(scale,scale);
   ctx.fillStyle='#1b141394';ctx.beginPath();
   for(const [u,v] of [[-14,-4],[-11,-7],[11,-7],[14,-4],[14,10],[11,14],[-11,14],[-14,10]])ctx.lineTo(.828*u+.561*v+.6,.374*u-.551*v+.6);
   ctx.closePath();ctx.fill();ctx.restore();
  }
  const atlas=media(k.atlas),idx=Math.round(cap(slot)*((k.frames??1)-1));
  if(!idx||!on(atlas)||k.patch)ctx.drawImage(prior,a.x,a.y-dy,a.W,a.H);
  if(idx&&on(atlas)){
   if(k.patch){
    const p=k.patch,j=idx-(k.atlasFirstFrame??0);
    const ix=j%(k.columns??k.frames),iy=Math.floor(j/(k.columns??k.frames));
    const floor=a.y-dy;
    ctx.drawImage(atlas,ix*p.w,iy*p.h,p.w,p.h,a.x+p.x/k.width*a.W,floor+p.y/k.height*a.H,p.w/k.width*a.W,p.h/k.height*a.H);
   }else{
    const j=idx-(k.atlasFirstFrame??0),ix=j%(k.columns??k.frames),iy=Math.floor(j/(k.columns??k.frames));
    ctx.drawImage(atlas,ix*k.width,iy*k.height,k.width,k.height,a.x,a.y-dy,a.W,a.H);
   }
  }
  ctx.restore();return true;
 }
 function pickHangar(f,scale){
  if(!f||!state.swap)return [{id:state.current.hangar,alpha:1,dy:0}];
  const gap=state.swap.reduced?0:62*scale;
  return [{id:state.swap.from.hangar,alpha:f.oldAlpha,dy:gap*f.oldLift},{id:state.swap.to.hangar,alpha:f.newAlpha,dy:gap*f.newLift}].filter(x=>x.alpha>.008);
 }

 function drawLift(ctx,at,scale,f,q,overlay=false){
  if(!f||state.swap?.reduced)return;
  const x=at[0],y=at[1],h=Math.max(0,q.dy);
  if(!overlay){
   ctx.save();const g=ctx.createRadialGradient(x,y+7*scale,1,x,y+7*scale,22*scale);
   g.addColorStop(0,`rgba(11,9,14,${(.34*q.alpha*(1-h/(65*scale))).toFixed(3)})`);g.addColorStop(1,'#130e1100');
   ctx.fillStyle=g;ctx.fillRect(x-22*scale,y-15*scale,44*scale,44*scale);ctx.restore();
   paintAshglassLift(ctx,at,scale,f,q,'back');return;
  }
  paintAshglassLift(ctx,at,scale,f,q,'front');
  if(f.p>.938)for(const side of [-1,1])dust(ctx,[x+side*10*scale,y+(side*4-10)*scale],scale,cap((f.p-.938)/.062),7);
 }
 return {state,load,railCut,choose,advance,update,drawDistrict,drawApron,drawHangar,drawLift,pickHangar,get manifest(){return m;},get blocking(){return !!state.swap||waiting;}};
}
