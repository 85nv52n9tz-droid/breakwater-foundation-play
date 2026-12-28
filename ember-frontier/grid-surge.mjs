import {drawSurgeImpact,surgeTexture} from './surge-impact.mjs?rev=6';
// Fictional grid retaliation presentation. Campaign owns all combat, inventory and ship mutations.
export function formatSurgeEta(seconds){
 const s=Math.max(0,Math.ceil(seconds));
 return s>=60?`${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`:`${s}s`;
}
export const RETALIATION_CHARGE_MS=150000;
const KEY='vice-clifftops-grid-surges-v1', IMPACT_MS=6200;
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));

export function makeSurgePath(source,home){
 const dx=home.u-source.u,dy=home.v-source.v,d=Math.hypot(dx,dy)||1;
 const drift=Math.min(d*.21,40)*(dx>=0?1:-1);
 const knots=[[source.u,source.v],[source.u+dx*.29-dy/d*drift,source.v+dy*.29+dx/d*drift],
  [source.u+dx*.68-dy/d*drift,source.v+dy*.68+dx/d*drift],[home.u,home.v]];
 const pts=[knots[0]], cum=[0];
 function push(p){const a=pts.at(-1);const n=Math.hypot(p[0]-a[0],p[1]-a[1]);if(n>.001){pts.push(p);cum.push(cum.at(-1)+n);}}
 const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
 for(let i=1;i<knots.length-1;i++){
  const a=mix(knots[i],knots[i-1],.20),b=mix(knots[i],knots[i+1],.20);
  push(a);for(let j=1;j<=12;j++)push(mix(mix(a,knots[i],j/12),mix(knots[i],b,j/12),j/12));
 }
 push(knots.at(-1));const length=cum.at(-1);
 return {length,point(t){const at=clamp(t)*length;let i=1;while(i<cum.length&&cum[i]<at)i++;return i>=cum.length?pts.at(-1):mix(pts[i-1],pts[i],(at-cum[i-1])/(cum[i]-cum[i-1]));}};
}

export const surgeFlightMs=(source,home)=>clamp(Math.round(makeSurgePath(source,home).length*110),10000,22000);

export function createGridSurges({storage,home,now=()=>Date.now()}){
 let data={repeat:{},surges:[]};
 try{const saved=JSON.parse(storage?.getItem(KEY)??'null');if(saved?.repeat&&Array.isArray(saved.surges))data=saved;}catch{}
 const paths=new Map();
 function save(){try{storage?.setItem(KEY,JSON.stringify(data));}catch{}}
 function nextTier(id){return (Number(data.repeat[id])||0)+1;}
 function strike({id,name,u,v,height},rebootAt){
  if(!Number.isFinite(rebootAt))return null;
  const tier=nextTier(id);data.repeat[id]=tier;
  const source={u,v,height};
  const start=Math.max(now(),rebootAt)+RETALIATION_CHARGE_MS;
  const surge={id,name,source,tier,rebootAt,start,arrival:start+surgeFlightMs(source,home)};
  data.surges.push(surge);save();return surge;
 }
 function ensureWave(w,{id,name,u,v,height}){
  if(!w||!Number.isFinite(w.impactAt)||w.impactAt+IMPACT_MS<=now())return null;
  const existing=data.surges.find(s=>s.id===id&&s.arrival===w.impactAt);
  if(existing)return existing;
  const source={u,v,height},arrival=w.impactAt,start=arrival-surgeFlightMs(source,home);
  const surge={id,name,source,tier:w.cycle,rebootAt:start-RETALIATION_CHARGE_MS,start,arrival,waveId:w.id};
  data.repeat[id]=Math.max(data.repeat[id]??0,w.cycle);data.surges.push(surge);save();return surge;
 }
 function frames(){
  const t=now(),keep=data.surges.filter(s=>s.arrival+IMPACT_MS>t);
  if(keep.length!==data.surges.length){data.surges=keep;paths.clear();save();}
  const ranks={incoming:0,impact:1,primed:2,offline:3};
  return keep.map(s=>{
   const key=s.id+':'+s.start;
   if(!paths.has(key))paths.set(key,makeSurgePath(s.source,home));
   const phase=t<(s.rebootAt??s.start)?'offline':t<s.start?'primed':t<s.arrival?'incoming':'impact';
   return {...s,phase,launchMs:Math.max(0,s.start-t),seconds:Math.max(0,Math.ceil(((phase==='primed'||phase==='offline'?s.start:s.arrival)-t)/1000)),
    progress:clamp((t-s.start)/(s.arrival-s.start)),impact:clamp((t-s.arrival)/IMPACT_MS),path:paths.get(key)};
  }).sort((a,b)=>ranks[a.phase]-ranks[b.phase]||a.seconds-b.seconds);
 }
 function locksSupport(id){
  const t=now();
  return data.surges.some(s=>s.id===id&&t>=(s.rebootAt??s.start)&&t<s.arrival);
 }
 return {strike,ensureWave,frames,nextTier,locksSupport};
}

// Lift vertically. Match the climb slope at the point where the flight starts
// turning into the map route, so there is no snap or sideways loop at the roof.
const TAU=Math.PI*2,LAUNCH_SPLIT=.10;
export function surgeFlightSample(path,progress,{sourceRoof=10,hqRoof=17}={}){
 const p=clamp(progress),rise=8.8;
 if(p<=LAUNCH_SPLIT){const [x,y]=path.point(0);return [x,y,sourceRoof+rise*(p/LAUNCH_SPLIT)];}
 const q=(p-LAUNCH_SPLIT)/(1-LAUNCH_SPLIT),phase=q*q*(2-q);
 const [x,y]=path.point(phase),remainder=1-q,z0=sourceRoof+rise;
 const z1=z0+rise*(1-LAUNCH_SPLIT)/(3*LAUNCH_SPLIT),z2=hqRoof+Math.min(27,Math.max(13,path.length*.13));
 const z=remainder**3*z0+3*remainder**2*q*z1+3*remainder*q*q*z2+q**3*hqRoof;
 return [x,y,z];
}
// Breakwater envelope fitted to the actual globe, chassis and platform silhouette.
export function breakwaterSurgeEnvelope(width=69){
 const s=width/69;
 return {aim:8.2*s,roof:25.25*s,floor:10.45*s,rx:28.1*s,ry:19.50*s};
}
export const HQ_IMPACT_MS=IMPACT_MS;
export function hqImpactState(age){
 const wash=clamp((age-110)/1510);
 return {flash:clamp(1-age/560),wash,scanning:age>=110&&wash<1,ground:age>=1620};
}
export function drawGridSurge(ctx,s,{center,scale,w,h,hqRoof,sourceRoof,paintHQScan,paintHQFlash,textures,hqEnvelope,depthPass='all',compact=false},reduced=false){
 if(!s||s.phase==='offline'||(depthPass==='back'&&s.phase==='primed'))return;
 const sink=hqEnvelope?.aim??(Number.isFinite(hqRoof)?hqRoof:17),origin=Number.isFinite(sourceRoof)?sourceRoof:(s.source?.height??15)*.70;
 const screen=([u,v,z])=>[(u-center[0])*scale+w/2,(v-center[1]-z)*scale+h/2];
 const at=t=>compact?s.path.point(t):screen(surgeFlightSample(s.path,t,{sourceRoof:origin,hqRoof:sink}));
 const energy=Math.min(1.65,1+((s.tier??1)-1)*.16),k=Math.max(.68,Math.min(1.75,scale*.72))*energy*(compact?.47:1);
 const p=s.progress;
 ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
 if(depthPass==='back'&&s.phase==='incoming'){
  if(!reduced){
   const [u,v,z]=surgeFlightSample(s.path,p,{sourceRoof:origin,hqRoof:sink}),[x,y]=screen([u,v,0]);
   const bloom=textures?.bloom,r=(13+z*.31)*k,alpha=.18/(1+z*.012);
   surgeTexture(ctx,bloom,x,y,r*2.17,r*.92,alpha);
  }
  ctx.restore();return;
 }
 if(s.phase==='primed'){
  if(s.launchMs<=4600&&Number.isFinite(s.launchMs)){
   const [x,y]=at(0),q=clamp(1-s.launchMs/4600);
   const throb=reduced?1:.63+.37*Math.sin((1-q)*14)**2;
   const r=(3+12*q)*k,g=ctx.createRadialGradient(x,y+2*k,0,x,y+2*k,r);
   g.addColorStop(0,'#dbfaff');g.addColorStop(.30,'#5fb7ff');g.addColorStop(.69,'#994b8d73');g.addColorStop(1,'#246bff00');
   ctx.globalAlpha=q*throb*.68;ctx.fillStyle=g;ctx.fillRect(x-r,y+2*k-r,2*r,2*r);
   ctx.globalAlpha=q*.74;ctx.strokeStyle='#a8ddff';ctx.lineWidth=k;
   ctx.beginPath();ctx.ellipse(x,y+2*k,r*.66,r*.29,0,0,TAU);ctx.stroke();
  }
  ctx.restore();return;
 }
 if(s.phase==='impact'){
  const target=s.path.point(1),tip=at(1),ground=screen([...target,-(hqEnvelope?.floor??0)]);
  const envelope=hqEnvelope?{rx:hqEnvelope.rx*scale,ry:hqEnvelope.ry*scale,roofY:screen([...target,hqEnvelope.roof])[1]}:null;
  if(ground[0]+175*k>=0&&ground[0]-175*k<=w&&ground[1]+110*k>=0&&tip[1]-100*k<=h)
   drawSurgeImpact(ctx,{tip,ground,age:s.impact*IMPACT_MS,total:IMPACT_MS,k,reduced,paintHQScan,paintHQFlash,textures,envelope,depthPass});
  ctx.restore();return;
 }
 const stride=Math.min(.28,(compact?25:63)/Math.max(1,s.path.length)),tail=Math.max(0,p-stride);
 const [x,y]=at(p),[tx,ty]=at(tail);
 if(Math.max(x,tx)<-120||Math.min(x,tx)>w+120||Math.max(y,ty)<-120||Math.min(y,ty)>h+120){ctx.restore();return;}
 const seconds=p*(s.arrival-s.start)/1000*(compact?3.1:1),phaseTime=reduced?seconds*.34:seconds,spin=phaseTime*11;
 if(!compact&&seconds<.74){
  const [sx,sy]=at(0),t=clamp(seconds/.74),r=(5+21*t)*k;
  ctx.beginPath();ctx.ellipse(sx,sy,r,r*.46,0,0,TAU);
  ctx.globalAlpha=(1-t)*(reduced?.37:.86);ctx.lineWidth=1.6*k;ctx.strokeStyle='#a9dbff';ctx.stroke();
  if(!reduced){
   const g=ctx.createRadialGradient(sx,sy,0,sx,sy,r);
   g.addColorStop(0,'#e5f9ff');g.addColorStop(.34,'#72bcef');g.addColorStop(1,'#427aff00');
   ctx.globalAlpha=.64*(1-t);ctx.fillStyle=g;ctx.fillRect(sx-r,sy-r,2*r,2*r);
  }
 }
 const xy=(q,rail=0)=>{
  const [x,y]=at(q),[a,b]=at(Math.max(0,q-.006)),[c,d]=at(Math.min(1,q+.006)),len=Math.hypot(c-a,d-b)||1;
  const width=p>tail?Math.sin(Math.PI*.67*clamp((q-tail)/(p-tail))):0;
  const fine=reduced?0:Math.sin(q*54-seconds*5.1+rail*2.6)*width*.46;
  const wave=rail*k*(2.35*width+fine);
  return [x-(d-b)/len*wave,y+(c-a)/len*wave];
 };
 const stroke=(a,b,detail,rail=0)=>{
  ctx.beginPath();for(let i=0;i<=detail;i++){
   const [x,y]=xy(a+(b-a)*i/detail,rail);if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y);
  }
  ctx.stroke();
 };
 const secsPhase=i=>phaseTime*13-i*.7;
 for(let i=0;i<15;i++){
  const a=tail+(p-tail)*i/15,b=tail+(p-tail)*(i+1)/15,g=(i+1)/15;
  if(!reduced){ctx.globalAlpha=g*.12;ctx.strokeStyle='#246dff';ctx.lineWidth=(5+14*g)*k;stroke(a,b,3);
   ctx.globalAlpha=g*.24;ctx.strokeStyle='#2574ff';ctx.lineWidth=(4+8*g)*k;stroke(a,b,3);}
  ctx.globalAlpha=g*.85;ctx.strokeStyle='#164886';ctx.lineWidth=(1.6+4*g)*k;stroke(a,b,3);
  ctx.globalAlpha=g*.91;ctx.strokeStyle='#4b9eff';ctx.lineWidth=(.65+2.2*g)*k;stroke(a,b,3);
  if(i>3){ctx.globalAlpha=g*(.52+.33*Math.cos(secsPhase(i)));ctx.strokeStyle='#d8f5ff';ctx.lineWidth=(.35+.68*g)*k;stroke(a,b,3);}
  if(!reduced){
   ctx.globalAlpha=g*.70;ctx.strokeStyle=i%4===0?'#d8f5ff':'#75c6ff';ctx.lineWidth=.95*k;stroke(a,b,3,1);
   ctx.globalAlpha=g*.48;ctx.strokeStyle=i%6===2?'#f56b7a':'#735cf4';stroke(a,b,3,-1);
   if(i%5===1&&i>4){
    ctx.globalAlpha=g*.57;ctx.strokeStyle='#ff887a';ctx.lineWidth=.86*k;stroke(a+(b-a)*.18,b,4,-1.64);
   }
  }
 }
 if(!reduced&&p-tail>.025){
  // Short filaments snap between the parallel streams, not through the flight path.
  for(let j=0;j<5;j++){
   const d=((seconds*1.17+j*.18)%1),q=tail+d*(p-tail),delta=(p-tail)*.13;
   const a=xy(q,1),b=xy(Math.min(p,q+delta),-1),mid=xy(Math.min(p,q+delta*.48),j%2?2.3:-2.5);
   const strength=Math.sin(d*Math.PI)**1.5*(.60+.36*Math.sin(seconds*8.6+j)**2);
   ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...mid);ctx.lineTo(...b);
   const infected=j%4===1;ctx.strokeStyle=infected?'#a73757':'#4fa9ff';ctx.lineWidth=3.7*k;ctx.globalAlpha=strength*.25;ctx.stroke();
   ctx.strokeStyle=infected?'#ffadb2':'#d2faff';ctx.lineWidth=.83*k;ctx.globalAlpha=strength*.74;ctx.stroke();
  }
 }
 if(!reduced){
  // Fast packets move along the slower stream; alternating faces make each packet read as a prism.
  ctx.fillStyle='#b1eaff';
  for(let i=0;i<13;i++){
   const cycle=((seconds*1.65+i/13)%1),q=tail+(p-tail)*cycle;
   if(q<.002)continue;
   const [x,y]=xy(q,i%3===0?1:i%3===1?-1:0),[a,b]=at(Math.max(0,q-.007)),[c,d]=at(Math.min(1,q+.007));
   ctx.save();ctx.translate(x,y);ctx.rotate(Math.atan2(d-b,c-a));ctx.globalAlpha=Math.sin(cycle*Math.PI)*.85;
   ctx.fillStyle=i%5===2?'#ff827e':i%3?'#60bdff':'#d2f0ff';ctx.fillRect(-3.8*k,-.75*k,7.6*k,1.5*k);
   ctx.fillStyle='#edfbff';ctx.fillRect(-1.4*k,-1.1*k,3*k,.7*k);ctx.restore();
  }
 }
 const [a,b]=at(Math.max(0,p-.008)),[c,d]=at(Math.min(1,p+.008));
 const yaw=Math.atan2(d-b,c-a);
 if(!reduced)surgeTexture(ctx,textures?.lens,x-3*k*Math.cos(yaw),y-3*k*Math.sin(yaw),47*k,31*k,.67+.14*Math.sin(spin),yaw);
 ctx.translate(x,y);ctx.rotate(yaw);
 const pulse=reduced?.98+.02*Math.sin(spin*1.6):.92+.08*Math.sin(spin*1.6);
 function tip(fin,base,hot,scale=1){
  const left=-13*k*scale,right=11*k*scale,cy=fin*k,thick=3.2*k*scale;
  const grad=ctx.createRadialGradient(right*.34,cy,0,right*.34,cy,13*k*scale);
  grad.addColorStop(0,hot);grad.addColorStop(.45,base);grad.addColorStop(1,'#459aff00');
  ctx.beginPath();
  for(let side=0;side<2;side++)for(let i=0;i<=16;i++){
   const t=side?1-i/16:i/16;
   const u=left+(right-left)*t;
   const v=cy+(side?1:-1)*thick*Math.sin(Math.PI*t)**.76*(.57+.43*t);
   if(!side&&!i)ctx.moveTo(u,v);else ctx.lineTo(u,v);
  }
  ctx.fillStyle=grad;ctx.fill();
 }
 const halo=ctx.createRadialGradient(3*k,0,0,3*k,0,11*k);
 halo.addColorStop(0,'#9cdeff90');halo.addColorStop(1,'#4084ff00');ctx.globalAlpha=pulse*.70;
 ctx.fillStyle=halo;ctx.fillRect(-9*k,-12*k,24*k,24*k);
 ctx.globalAlpha=pulse*.50;tip(-2.15,'#2367b3','#62c2ff',.71);tip(2.15,'#2d71c5','#73caff',.67);
 ctx.globalAlpha=pulse;tip(0,'#50aaff','#e4faff',1);
 ctx.beginPath();ctx.moveTo(-8*k,0);ctx.lineTo(10.7*k,0);
 ctx.strokeStyle='#f0fcff';ctx.lineWidth=.8*k;ctx.stroke();
 if(!reduced){
  for(let j=0;j<3;j++){
   const phase=seconds*7.1+j*1.5,crown=(j-1)*1.9;
   ctx.beginPath();
   for(let i=0;i<=10;i++){
    const t=i/10,u=k*(-9+t*17),v=k*(crown*(1-t)**.66+Math.sin(t*9-phase)*(.22+(1-t)*.32));
    if(i)ctx.lineTo(u,v);else ctx.moveTo(u,v);
   }
   ctx.strokeStyle=j===2?'#ffa598':'#b6efff';ctx.lineWidth=k*(j===2?.53:.46);
   ctx.globalAlpha=pulse*(j===2?.52:.76);ctx.stroke();
  }
 }
 ctx.restore();
}
