// Fictional AI scout visual only. Actual EMP mission outcome and timing stay
// in campaign code; no route reveal, targeting, combat, or saved state here.
const clamp=(x,min=0,max=1)=>Math.min(max,Math.max(min,x));
const turn=a=>[Math.cos(a),Math.sin(a)];
const ease=x=>{const u=clamp(x);return u*u*(3-2*u);};
export const ESCAPE_DURATION=6950;
const duration=ESCAPE_DURATION, cell=128, riseMs=650, orbitMs=4000;
import {scoutVariant} from "./ai-scout-patrol.mjs";
const inBounds=(x,y,b)=>!b||(x>=b.x+4&&x<=b.x+b.w-4&&y>=b.y+4&&y<=b.y+b.h-4);
export function planRelayEscape(relay,home,bounds,fogged){
 if(!relay||!Number.isFinite(relay.u)||!Number.isFinite(relay.v))return null;
 const origin=[relay.u,relay.v], angle=Math.atan2(relay.v-(home?.v??relay.v+1),relay.u-(home?.u??relay.u));
 const options=[];
 for(const offset of [0,...Array.from({length:7},(_,i)=>[(i+1)*Math.PI/8,-(i+1)*Math.PI/8]).flat(),Math.PI]){
  const a=angle+offset,[dx,dy]=turn(a);let fog=Infinity,end=0;
  for(let distance=4;distance<=58;distance+=2){
   const x=origin[0]+dx*distance,y=origin[1]+dy*distance;
   if(!inBounds(x,y,bounds))break;
   end=distance;
   if(fog===Infinity&&distance>=16&&fogged?.(x,y)) fog=distance;
   if(distance>=fog+10)break;
  }
  if(end>=14)options.push({offset,a,dx,dy,end,fog});
 }
 if(!options.length)return null;
 options.sort((a,b)=>(Number.isFinite(a.fog)?a.fog:150-a.end)-(Number.isFinite(b.fog)?b.fog:150-b.end)||Math.abs(a.offset)-Math.abs(b.offset));
 const q=options[0],distance=Math.min(q.end,Number.isFinite(q.fog)?q.fog+10:51);
 const turnSide=q.offset<0?-1:1,bank=distance*turnSide*.60,path=progress=>{
  const curve=bank*progress*(1-progress)**3;
  const x=origin[0]+q.dx*distance*progress-q.dy*curve,y=origin[1]+q.dy*distance*progress+q.dx*curve;
  return bounds&&progress>0?[clamp(x,bounds.x+3,bounds.x+bounds.w-3),clamp(y,bounds.y+3,bounds.y+bounds.h-3)]:[x,y];
 };
 let fogProgress=.76;for(let i=10;i<=40;i++)if(fogged?.(...path(i/40))){fogProgress=i/40;break;}
 const room=bounds?Math.min(origin[0]-bounds.x-4,bounds.x+bounds.w-4-origin[0],origin[1]-bounds.y-4,bounds.y+bounds.h-4-origin[1]):Infinity;
 const radius=Math.max(4,Math.min(room,Math.max(12,Math.min(21,Math.max(relay.bw??0,relay.bd??0)*.85+6))));
 const startAngle=q.a-Math.PI/2,orbitStart=[origin[0]+Math.cos(startAngle)*radius,origin[1]+Math.sin(startAngle)*radius*.75];
 const end=path(1),reach=Math.min(distance*.45,radius*1.7),c1=[orbitStart[0]+q.dx*reach,orbitStart[1]+q.dy*reach],c2=[end[0]-q.dx*reach*.44,end[1]-q.dy*reach*.44];
 const bounded=p=>bounds?[clamp(p[0],bounds.x+3,bounds.x+bounds.w-3),clamp(p[1],bounds.y+3,bounds.y+bounds.h-3)]:p;
 const departure=f=>{const u=1-f;return bounded([u*u*u*orbitStart[0]+3*u*u*f*c1[0]+3*u*f*f*c2[0]+f*f*f*end[0],u*u*u*orbitStart[1]+3*u*u*f*c1[1]+3*u*f*f*c2[1]+f*f*f*end[1]])};
 let departureFog=.72;for(let i=10;i<=40;i++)if(fogged?.(...departure(i/40))){departureFog=i/40;break;}
 const orbitPoint=f=>{const angle=startAngle+Math.PI*2*f;return bounded([origin[0]+Math.cos(angle)*radius,origin[1]+Math.sin(angle)*radius*.75])};
 return {origin,path,distance,fogProgress,departureFog,orbitPoint,orbitStart,departure,variant:scoutVariant(relay),takeoffAngle:q.a,roof:Math.max(2,Math.min(12,(relay.height??9)*.55))};
}
export function sampleRelayEscape(route,age,{reduced=false}={}){
 if(!route||!Number.isFinite(age)||age<0||age>=duration||reduced)return null;
 const progress=age/duration;
 const start=route.origin,roof=route.roof;
 function point(t){
  if(t<riseMs){const u=ease(clamp(t/riseMs));return [start[0]+(route.orbitStart[0]-start[0])*u,start[1]+(route.orbitStart[1]-start[1])*u]}
  if(t<riseMs+orbitMs)return route.orbitPoint(clamp((t-riseMs)/orbitMs));
  return route.departure(clamp((t-riseMs-orbitMs)/(duration-riseMs-orbitMs)));
 }
 const p=point(age),ahead=point(Math.min(age+12,duration)),behind=point(Math.max(0,age-12));
 const direction=Math.hypot(ahead[0]-behind[0],ahead[1]-behind[1])>.001?Math.atan2(ahead[1]-behind[1],ahead[0]-behind[0]):route.takeoffAngle;
 const heading=((Math.round(direction*4/Math.PI)%8)+8)%8;
 const phase=age<riseMs?'rise':age<riseMs+orbitMs?'orbit':'departure';
 const depart=clamp((age-riseMs-orbitMs)/(duration-riseMs-orbitMs));
 const fadeStart=clamp(route.departureFog-.08,.55,.78),alpha=ease(age/220)*(1-ease((depart-fadeStart)/(1-fadeStart)));
 return {p,heading,headingRadians:direction,variant:route.variant,bank:phase==='orbit'?20:Math.sin(progress*Math.PI)*12,altitude:roof+6*ease(age/riseMs)-2.4*ease((depart-.71)/.28),alpha,progress,phase};
}
export function createRelayEscape(){
 const dispatched=new WeakSet(),shown=new Set();let active=[];
 return {
  arm(order){if(order?.task==='recover'||order?.task==='attack'&&order.target?.facility)dispatched.add(order);},
  complete(order,outcome,{time,home,bounds,fogged,startDelay=0,reduced=false}){
   const recovered=order?.task==='recover'&&outcome?.type==='recovery'&&outcome.obtained===true&&typeof outcome.moduleId==='string',captured=order?.task==='attack'&&order.target?.facility&&outcome?.type==='research-facility-captured';
   const key=recovered?outcome.moduleId:captured?'facility:'+order.target.id:null;
   if(!order||!dispatched.has(order)||outcome?.ok!==true||!key||shown.has(key))return null;
   dispatched.delete(order);shown.add(key);
   if(reduced)return null;
   const route=planRelayEscape(order.target,home,bounds,fogged);if(!route)return null;
   const shot={route,starts:time+Math.max(0,startDelay)};active.push(shot);
   return shot;
  },
  sample(time,reduced=false){
   return this.samples(time,reduced)[0]??null;
  },
  samples(time,reduced=false){
   if(reduced){active=[];return [];}
   active=active.filter(x=>time-x.starts<duration);
   return active.map(x=>sampleRelayEscape(x.route,time-x.starts)).filter(Boolean);
  },
 };
}
export function drawRelayScout(ctx,atlas,frame,position,scale){
 if(!atlas||!frame||frame.alpha<=.005)return;
 const [x,y]=position(...frame.p),s=Math.max(17,Math.min(38,scale*12.0)),lift=frame.altitude*scale;
 ctx.save();ctx.globalAlpha=frame.alpha*.36;ctx.fillStyle='#11161c';ctx.beginPath();ctx.ellipse(x,y,s*.30,s*.115,0,0,Math.PI*2);ctx.fill();
 const heading=frame.heading*Math.PI/4,back=-s*.32,tx=x+Math.cos(heading)*back,ty=y-lift+Math.sin(heading)*back;
 if(frame.progress>.055){ctx.globalAlpha=frame.alpha*.37;ctx.strokeStyle='#d57161';ctx.lineWidth=Math.max(.8,s*.036);ctx.beginPath();ctx.moveTo(tx,ty);ctx.lineTo(tx-Math.cos(heading)*s*.31,ty-Math.sin(heading)*s*.31);ctx.stroke();}
 ctx.globalAlpha=frame.alpha;ctx.drawImage(atlas,frame.heading*cell,0,cell,cell,x-s*.5,y-lift-s*.5,s,s);ctx.restore();
}
