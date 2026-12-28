// Visual actors that do not modify combat, timer, targeting, or saved state.
const tau=Math.PI*2,clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),ease=x=>{const f=clamp(x);return f*f*(3-2*f);};
const blend=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
const hash=s=>Array.from(s??'').reduce((v,c)=>Math.imul(v,31)+c.charCodeAt(0)|0,17)>>>0;
const variantByZone={'siltstep':1,'quartz-switch':2,'west-static':3,'ossuary-yard':4,'static-runoff':5,'southwest-pillar':6};
export const scoutId=n=>'ai-scout-'+n;
export function scoutVariant(site){
 return variantByZone[site?.zone]??(site?.facility?1:Math.max(1,Math.min(6,Math.ceil((site?.lvl??1)*.6))));
}
function pos(x,y,b){return b?[clamp(x,b.x+5,b.x+b.w-5),clamp(y,b.y+5,b.y+b.h-5)]:[x,y];}
const roof=heart=>Math.max(4,(heart.height??12)*.62);
const atContact=(plan,p)=>p?.phase==='At destination'&&p.t<(plan.ts?.[3]??0)+(plan.contactMs??Infinity);
const contact=(plan,p)=>plan?.task==='attack'&&!plan.resolved&&p?.visible&&!p.inside&&
 (atContact(plan,p)||p.phase==='Outbound'&&Number.isFinite(plan.ts?.[3])&&p.t>=plan.ts[3]-1800&&p.t<plan.ts[3]);
function orbit(s,t,bounds){
 const seconds=(t-s.born)/1000,angle=s.phase+seconds*.76+.045*Math.sin(seconds*.45);
 const r=43+2.8*Math.sin(seconds*.38+s.phase)+(s.spread??0),rY=39+2*Math.sin(seconds*.32)+(s.spread??0)*.8;
 return pos(s.center[0]+Math.cos(angle)*r,s.center[1]+Math.sin(angle)*rY,bounds);
}
const aimPoint=(p)=>[p.p[0],p.p[1]-(p.altitude??0)];
function clearHeight(p,alt,poses){
 // Smooth predictive lift over a wider corridor. No discontinuous 24-unit jump.
 let wanted=alt;
 for(const q of poses){
  if(!q?.visible||!q.p)continue;
  const dx=Math.abs(q.p[0]-p[0]),dy=(p[1]-alt)-(q.p[1]-(q.altitude??0));
  const rx=ease(1-dx/43),ry=ease(1-Math.abs(dy)/55);
  const above=p[1]-q.p[1]+(q.altitude??0)+23;
  if(dy>=0)continue;
  wanted=Math.max(wanted,alt+Math.max(0,above-alt)*rx*ry);
 }
 return wanted;
}
export function createScoutPatrol(){
 const states=new Map();
 return (t,plans,poses,heartFor,bounds,{reduced=false}={})=>{
  if(reduced)states.clear();
  const grouped=new Map();
  for(let i=0;i<plans.length;i++){
   const plan=plans[i],p=poses[i],zone=plan?.target?.zone;
   if(!zone||!contact(plan,p))continue;
   const heart=heartFor(zone);
   if(!heart||heart.role!=='heart')continue;
   if(!grouped.has(zone))grouped.set(zone,{heart,attackers:[]});
   grouped.get(zone).attackers.push({i,p,engaged:atContact(plan,p)});
  }
  if(reduced)return [...grouped].map(([zone,{heart,attackers}])=>{
   const p=attackers[0].p,angle=Math.atan2(heart.v-p.p[1],heart.u-p.p[0]);
   const spot=pos(heart.u+Math.cos(angle)*15,heart.v+Math.sin(angle)*15,bounds);
   return {zone,variant:scoutVariant(heart),p:spot,altitude:roof(heart)+7,alpha:1,headingRadians:angle+Math.PI,bank:0,progress:1,mode:'patrol',lowMotion:true,firing:null,label:'AI scout · defending'};
  });
  for(const [zone,{heart,attackers}] of grouped){
   const center=attackers.reduce((a,{p})=>[a[0]+p.p[0]/attackers.length,a[1]+p.p[1]/attackers.length],[0,0]);
   let s=states.get(zone);
   if(!s){s={zone,heart,center,born:t,last:t,phase:(hash(zone)%1000)/1000*tau,variant:scoutVariant(heart),p:[heart.u,heart.v],altitude:roof(heart),heading:0,bank:0};states.set(zone,s);}
   if(s.returnAt!=null){s.born=t-2000;s.returnAt=null;s.resumeAt=t;s.resumeFrom=[...s.p];}
   s.attackers=attackers;s.targetCenter=center;s.targetSpread=Math.min(25,Math.max(0,...attackers.map(({p})=>Math.hypot(p.p[0]-center[0],p.p[1]-center[1])))-5);s.targetSpread=Math.max(0,s.targetSpread);s.spread??=s.targetSpread;
  }
  const frames=[];
  for(const [zone,s] of states){
   const active=grouped.has(zone),dt=clamp(t-s.last,0,100),home=[s.heart.u,s.heart.v],baseAlt=roof(s.heart);
   if(!active&&s.returnAt==null){s.returnAt=t;s.returnFrom=[...s.p];s.returnAlt=s.altitude;s.returnHeading=s.heading;s.attackers=[];}
   let p,alpha=1,altitude,progress,mode;
   if(s.returnAt!=null){
    progress=clamp((t-s.returnAt)/2550);mode='return';
    if(progress>=1){states.delete(zone);continue;}
    // Smooth curve along the entry tangent, then settle into Heart roof.
    const u=ease(progress),q=s.returnFrom,d=Math.hypot(q[0]-home[0],q[1]-home[1]),lead=Math.min(18,d*.3),bow=Math.sin(Math.PI*u)*(1-u)*lead;
    p=pos(q[0]+(home[0]-q[0])*u+Math.cos(s.returnHeading)*bow,q[1]+(home[1]-q[1])*u+Math.sin(s.returnHeading)*bow,bounds);
    altitude=s.returnAlt+(baseAlt-s.returnAlt)*u;alpha=1-ease((progress-.76)/.24);
   }else{
    const u=1-Math.exp(-dt/1100);s.center=blend(s.center,s.targetCenter,u);s.spread+=(s.targetSpread-s.spread)*u;
    progress=clamp((t-s.born)/2300);mode=progress<1?'depart':'patrol';
    const orbitTime=t+(s.born+2300-t)*ease((1-progress)/.25);let q=orbit(s,orbitTime,bounds);p=blend(home,q,ease(progress));
    if(s.resumeAt!=null){const f=ease((t-s.resumeAt)/900);p=blend(s.resumeFrom,p,f);if(f>=1)s.resumeAt=null;}
    altitude=baseAlt+(13+1.2*Math.sin((t-s.born)/1500)-baseAlt)*ease(progress)+20*Math.sin(Math.PI*progress)**1.15;
    alpha=ease(progress*3.2);
   }
   const tangent=Math.hypot(p[0]-s.p[0],p[1]-s.p[1])>.005?Math.atan2(p[1]-s.p[1],p[0]-s.p[0]):s.heading;
   const delta=Math.atan2(Math.sin(tangent-s.heading),Math.cos(tangent-s.heading));
   const turn=delta*(1-Math.exp(-dt/145)),heading=s.heading+turn;
   const bankTarget=clamp(turn/Math.max(dt,8)*14500,-23,23);
   const bank=s.bank+(bankTarget-s.bank)*(1-Math.exp(-dt/200));s.bank=bank;
   const safe=clearHeight(p,altitude,poses);
   altitude=s.altitude+(safe-s.altitude)*(1-Math.exp(-dt/420));
   if(mode==='return'&&progress>.72)altitude=baseAlt+(altitude-baseAlt)*(1-ease((progress-.72)/.28));
   s.p=p;s.altitude=altitude;s.last=t;s.heading=heading;
   const age=t-s.born,shot=(age+600)%2600,volley=Math.floor((age+600)/2600),attack=s.attackers?.[volley%s.attackers.length];
   const firing=attack?.engaged&&shot<470?{p:aimPoint(attack.p),phase:shot/470,slot:attack.i}:null;
   frames.push({zone,variant:s.variant,p,altitude,alpha,headingRadians:heading,bank,progress,mode,firing});
  }
  return frames;
 };
}
export function createScoutRenderer({image,on,position,scale}){
 let canvas,renderer,loading,fallbackTile,fallbackCtx;
 const atlases=new Map();
 function atlas(variant){if(!atlases.has(variant))atlases.set(variant,image('assets/scouts/'+scoutId(variant)+'.webp?rev=visible-15'));return atlases.get(variant);}
 function warm(variant){
  atlas(variant);
  if(!loading){canvas=document.createElement('canvas');canvas.width=canvas.height=192;loading=import('./fleet-gl/fleet-live.mjs?steady-scout-1&daytime-batch-v20').then(m=>renderer=m.createFleetLive(canvas,{steadyLighting:true})).catch(()=>null);}
  void loading.then(r=>r?.prepare(scoutId(variant)));
 }
 function draw(ctx,frame){
  if(!frame||frame.alpha<=.005)return false;
  const id=scoutId(frame.variant),scl=scale(),size=clamp(scl*18.5,28,57),[x,y]=position(...frame.p),lift=frame.altitude*scl,angle=frame.headingRadians??(frame.heading??0)*Math.PI/4;
  if(frame.firing){
   const [ax,ay]=position(...frame.firing.p),k=frame.firing.phase,from=[x,y-lift],dx=ax-x,dy=ay-(y-lift);
   ctx.save();ctx.globalAlpha=frame.alpha*Math.sin(k*Math.PI);ctx.strokeStyle='#9f201c';ctx.lineWidth=Math.max(1.5,scl*.9);
   ctx.beginPath();ctx.moveTo(x+dx*Math.max(0,k-.40),y-lift+dy*Math.max(0,k-.40));ctx.lineTo(x+dx*k,y-lift+dy*k);ctx.stroke();
   ctx.strokeStyle='#ffd8a0';ctx.lineWidth=Math.max(.65,scl*.25);ctx.stroke();
   if(k>.83){ctx.fillStyle='#ff9f73';ctx.beginPath();ctx.arc(ax,ay,Math.max(1.5,scl*1.55)*(1-k+.2),0,tau);ctx.fill();}
   ctx.restore();
  }
  ctx.save();ctx.globalAlpha=frame.alpha*.29;ctx.fillStyle='#10151b';ctx.beginPath();ctx.ellipse(x,y,size*.27,size*.095,angle,0,tau);ctx.fill();
  ctx.globalAlpha=frame.alpha*.51;ctx.strokeStyle='#ef7040';ctx.lineWidth=Math.max(.65,size*.03);const tx=x-Math.cos(angle)*size*.26,ty=y-lift-Math.sin(angle)*size*.26;ctx.beginPath();ctx.moveTo(tx,ty);ctx.lineTo(tx-Math.cos(angle)*size*.28,ty-Math.sin(angle)*size*.28);ctx.stroke();
  ctx.globalAlpha=frame.alpha;
  let rendered=false;
  try{if(renderer?.draw(id,angle,frame.bank??0,0,62)){ctx.drawImage(canvas,x-size*.5,y-lift-size*.5,size,size);rendered=true;}}catch{}
  if(!rendered){
   const art=atlas(frame.variant);
   if(on(art)){
    if(!fallbackTile){fallbackTile=document.createElement('canvas');fallbackTile.width=fallbackTile.height=192;fallbackCtx=fallbackTile.getContext('2d');}
    const step=angle*8/Math.PI,from=Math.floor(step),mix=ease(step-from),c=fallbackCtx;
    c.clearRect(0,0,192,192);c.globalCompositeOperation='lighter';
    for(const [n,a] of [[from,1-mix],[from+1,mix]]){if(a<.005)continue;const h=((n%16)+16)%16;c.save();c.globalAlpha=a;c.translate(96,96);c.rotate(angle-n*Math.PI/8);c.drawImage(art,h*128,0,128,128,-80,-80,160,160);c.restore();}
    c.globalCompositeOperation='source-over';ctx.drawImage(fallbackTile,x-size*.6,y-lift-size*.6,size*1.2,size*1.2);rendered=true;
   }
   warm(frame.variant);
  }
  // The readout identifies the new actor even at wide zoom; if an asset is
  // still loading retain the tag rather than silently hiding the contact.
  ctx.globalAlpha=Math.min(1,frame.alpha*1.6);
  ctx.font='bold 10px system-ui,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
  const text=rendered?'AI SCOUT': 'AI SCOUT · LOADING';
  const labelY=y-lift-size*.66-6,tw=Math.max(46,ctx.measureText(text).width+9);
  ctx.fillStyle='#161519dc';ctx.fillRect(x-tw*.5,labelY-7,tw,14);
  ctx.strokeStyle='#dd6f53';ctx.lineWidth=1;ctx.strokeRect(x-tw*.5,labelY-7,tw,14);
  ctx.fillStyle='#ffddd1';ctx.fillText(text,x,labelY);ctx.restore();return rendered;
 }
 return {warm,draw};
}
