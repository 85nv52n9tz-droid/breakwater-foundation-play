// Fictional flight in projected world coordinates. Motion uses distance, not cubic time.
(function(){
 const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),ease=x=>{const t=clamp(x);return t*t*(3-2*t);};
 const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],add=(a,b,w=1)=>[a[0]+b[0]*w,a[1]+b[1]*w];
 const len=v=>Math.hypot(...v),unit=v=>{const n=len(v)||1;return v.map(x=>x/n);},dot=(a,b)=>a[0]*b[0]+a[1]*b[1];
 const turn=v=>[Math.cos(v),Math.sin(v)],angle=v=>Math.atan2(v[1],v[0]),TAU=2*Math.PI;
 const mod=(a,b)=>((a%b)+b)%b,angleDiff=(a,b)=>mod(b-a+Math.PI,TAU)-Math.PI;
 const line=(a,b)=>t=>add(a,sub(b,a),t);
 const bezier=(a,b,c,d)=>t=>{const u=1-t;return a.map((x,i)=>x*u*u*u+3*b[i]*u*u*t+3*c[i]*u*t*t+d[i]*t*t*t);};
 const smooth5=x=>{const t=clamp(x);return t*t*t*(t*(t*6-15)+10);};
 const H=['right','down-right','down','down-left','left','up-left','up','up-right'];
 const facing=dy=>mod(Math.round(angle(dy)*4/Math.PI),8);
 function compile(parts,exact=false){
  let tab=[],prev=parts[0](0),dist=0;
  for(const [partIndex,part] of parts.entries()){
   for(let i=0;i<=88;i++){
    const p=part(i/88);dist+=len(sub(p,prev));tab.push({p,dist,partIndex,u:i/88});prev=p;
   }
  }
  function at(s){
   let a=0,b=tab.length-1,x=clamp(s,0,dist);
   while(b-a>1){const i=(a+b)>>1;if(tab[i].dist<x)a=i;else b=i;}
   const A=tab[a],B=tab[b],q=(x-A.dist)/(B.dist-A.dist||1);
   if(exact&&A.partIndex===B.partIndex)return parts[A.partIndex](A.u+(B.u-A.u)*q);
   return line(A.p,B.p)(q);
  }
  return {at,length:dist,tab};
 }
 function corridor(a,axis,b,center,hw){
  const delta=sub(b,center), dist=len(delta);
  const bearing=angle(delta),gate=add(a,axis,hw*.21);
  const start=angle(sub(gate,center)),to=unit(sub(b,a)),gap=len(sub(b,a));
  const curves=[];
  const side=[-axis[1],axis[0]],prefer=Math.sign(dot(to,side))||1;
  // A clear forward departure can peel directly toward its destination.
  for(const bend of [0,prefer,-prefer]){
   const align=unit(add(to,side,bend*.46));
   const p=bezier(a,add(a,axis,clamp(gap*.27,13,32)),add(b,align,-clamp(gap*.28,9,46)),b);
   curves.push([p]);
  }
  // Otherwise choose the shorter safe sweep around the apron and leave on a tangent.
  for(const sign of [-1,1])for(const w of [.32,.53])for(const width of [.54,.61,.69]){
   const R=Math.min(hw*width,dist-1.6);
   if(R<hw*.395)continue;
   const begin=start+sign*w;
   const end=bearing-sign*Math.acos(clamp(R/dist,-1,1));
   const sweep=sign*mod(sign*(end-begin),TAU);
   if(Math.abs(sweep)>Math.PI*1.30)continue;
   const first=add(center,turn(begin),R),last=add(center,turn(end),R);
   const tangent=turn(begin+sign*Math.PI/2);
   const entry=bezier(a,add(a,axis,Math.min(20,len(sub(first,a))*.63)),add(first,tangent,-Math.min(13,len(sub(first,a))*.42)),first);
   const outer=t=>add(center,turn(begin+sweep*t),R);
   curves.push([entry,outer,line(last,b)]);
  }
  function score(r){
   let left=false,hits=0,kink=0,last=angle(axis);
   for(let s=0;s<=r.length;s+=1.2){
    const p=r.at(s),v=sub(p,center);
    // One clean exit is permitted from the ramp, never a second pass through the HQ.
    const inside=Math.abs(v[0])<hw*.405&&v[1]>-hw*.35&&v[1]<hw*.385;
    if(!inside)left=true;else if(left)hits++;
    const next=angle(sub(r.at(s+2),p));kink=Math.max(kink,Math.abs(angleDiff(last,next)));last=next;
   }
   return r.length+hits*3000+Math.max(0,kink-.08)*320;
  }
  return curves.map(compile).map(r=>[score(r),r]).sort((x,y)=>x[0]-y[0])[0][1];
 }
 // Short acceleration/braking windows, continuous speed across the apron join.
 function motion(t,end=0){
  const a=.17,b=.16,m=1-(a+b)/2+b*end/2;t=clamp(t);
  return (t<a?t*t/(2*a):t>1-b?m-end*(1-t)-(1-end)*(1-t)**2/(2*b):t-a/2)/m;
 }
 function inverse(p,end){
  let a=0,b=1;for(let i=0;i<25;i++){const m=(a+b)/2;if(motion(m,end)<p)a=m;else b=m;}return (a+b)/2;
 }
 function workOrbit(point,forward,radius) {
  if(radius<2)return null;
  const side=[-forward[1],forward[0]],R=radius*.78;
  const radial=t=>add(forward.map(x=>x*Math.cos(t)),side,Math.sin(t));
  const circle=t=>add(point,radial(t),R);
  const begin=-.25,end=TAU+.52,A=circle(begin),B=circle(end);
  const T=radial(begin+Math.PI/2),U=radial(end+Math.PI/2);
  const enter=bezier(point,add(point,forward,R*.24),add(A,T,-R*.27),A);
  const exit=bezier(B,add(B,U,R*.31),add(point,forward,R*.29),point);
  return compile([enter,t=>circle(begin+(end-begin)*t),exit],true);
 }
 function siteOrbit(p,forward,center,bearing,radius,sign){
  const begin=bearing+sign*.72,end=begin+sign*(TAU-1.44);
  const ring=t=>add(center,turn(t),radius);
  const A=ring(begin),B=ring(end),T=turn(begin+sign*Math.PI/2),U=turn(end+sign*Math.PI/2);
  return compile([
   bezier(p,add(p,forward,radius*.21),add(A,T,-radius*.25),A),
   t=>ring(begin+(end-begin)*t),
   bezier(B,add(B,U,radius*.25),add(p,forward,radius*.21),p)
  ],true);
 }
 function earlyExit(orbit,fraction,anchor,forward,wide,safe){
  const cut=orbit.length*fraction,at=orbit.at(cut),tail=orbit.length-cut;
  if(tail<8)return null;
  const heading=unit(sub(orbit.at(cut+.5),orbit.at(cut-.5))),normal=[-heading[1],heading[0]],gap=len(sub(anchor,at));
  for(const side of [0,-1,1])for(const k of [.42,.65,.92]){
   const via=add(add(at,heading,Math.max(3,gap*k)),normal,side*gap*.32),approach=add(anchor,forward,Math.max(3,gap*.39));
   const exit=compile([bezier(at,via,approach,anchor)],true);
   if(exit.length>tail*1.13||!safe(exit,wide))continue;
   return {at:s=>s<=cut?orbit.at(s):exit.at(s-cut),length:cut+exit.length};
  }
  return null;
 }
 function edgeRun(base,fields,bounds,seen,clear,center,hw){
  const length=base.length,lo=43,hi=length-30,room=hi-lo;
  if(!seen||room<60)return null;
  const normal=s=>{const v=unit(sub(base.at(s+3),base.at(s-3)));return [-v[1],v[0]];};
  const at=(s,k)=>add(base.at(s),normal(s),k);
  const points=[];
  for(let s=lo+6;s<hi-5;s+=8)points.push(s);
  if(points.filter(s=>seen(...base.at(s))).length<points.length*.76)return null;
  const R=14,eligible=(p)=>!bounds||(p[0]>=bounds.x+9&&p[1]>=bounds.y+9&&p[0]<=bounds.x+bounds.w-9&&p[1]<=bounds.y+bounds.h-9);
  const sites=[];
  for(const sign of [-1,1]){
   const dark=points.filter(s=>[R+5,R+11,R+16].some(k=>!seen(...at(s,sign*k))));
   let i=0;
   while(i<dark.length){
    let j=i+1;while(j<dark.length&&dark[j]-dark[j-1]<=16)j++;
    if(j-i>=3)sites.push({sign,a:Math.max(lo,dark[i]-18),b:Math.min(hi,dark[j-1]+18)});
    i=j;
   }
  }
  let best=null;
  for(const {sign,a,b} of sites){
   for(const offset of [12,18]){
    const edge=27;
    const bump=s=>smooth5((s-a)/edge)*smooth5((b-s)/edge);
    const trace=u=>{const s=u*length;return at(s,sign*offset*bump(s));};
    let gains=0,loss=0;
    for(const s of points){
     const shift=offset*bump(s);
     for(const side of [-1,1])for(const step of [5,11,16]){
      if(shift>step&& !seen(...at(s,side*(R+step)))&&side===sign)gains++;
     }
     if(shift>5)for(const step of [4,9]){
      if(shift>step&& !seen(...at(s,-sign*(R-step))))loss++;
     }
    }
    const pointsGained=gains-loss;
    if(pointsGained<4||best&&pointsGained<=best.gain)continue;
    // Never replan the departure apron or the approach into the destination.
    const path=compile([trace],true);
    if(path.length>length*1.06)continue;
    const safe=path.tab.every((node,i)=>eligible(node.p)&&(node.u*length<lo||len(sub(node.p,center))>=hw*.38)&&(!i||clear(path.tab[i-1].p,node.p,fields,3)));
    if(safe)best={path,gain:pointsGained,side:sign,maxOffset:offset};
   }
  }
  return best;
 }
 function displaySize(zoom,body=1){return Math.max(11,zoom*(20+2*Math.max(0,Math.min(1,(zoom-1.7)/1.8))))*body;}
 function plan(epoch,ship,target,hw,anchors,home,opts={}){
  let dest=target.flightPoint??[target.u,target.v-10.5];
  const axis=unit(sub(anchors.approach,anchors.dock));
  const center=home?[home[0],home[1]-hw*.121]:add(anchors.dock,[0,-hw*.061]);
  const approach=anchors.approach,cabin=len(sub(approach,anchors.dock));
  const lift=s=>hw*.079*smooth5((s-cabin-hw*.027)/(hw*.43));
  const emp=typeof module!=='undefined'?require('./emp-routes.js'):window.EmpRoutes,fields=opts.fields??[];
  const sweep=p=>{
   const r=corridor(approach,axis,p,center,hw);
   return fields.length?emp.detour(r,approach,p,fields,opts.bounds,compile):r;
  };
  let outside=null,wide=null;
  const fortress=target.role==='heart',working=['gather','recover'].includes(opts.action);
  if((fortress||working)&&target.orbitLimit!==0){
   const boss=[target.u,target.v],bearing=angle(sub(approach,boss));
   const footprint=Math.hypot(target.bw??20,target.bd??20)*.5;
   const maxRadius=fortress?Math.max(25,footprint+11):Math.max(16,footprint+8),minRadius=footprint+(fortress?5:3.5);
   const within=([px,py])=>!opts.bounds||(px>=opts.bounds.x&&py>=opts.bounds.y&&px<=opts.bounds.x+opts.bounds.w&&py<=opts.bounds.y+opts.bounds.h);
   for(const radius of [maxRadius,Math.max(fortress?20:12,minRadius+2)]){
    if(wide)break;
    for(const offset of [0,.38,-.38,.75,-.75,1.17,-1.17]){
     const theta=bearing+offset,p=add(boss,turn(theta),radius*1.33);if(!within(p))continue;
     const r=sweep(p);if(!r)continue;
     const f=unit(sub(p,r.at(r.length-1.3)));
     for(const sign of [-1,1]){
      const orbit=siteOrbit(p,f,boss,theta,radius,sign);
      if(orbit.tab.some((o,i)=>!within(o.p)||len(sub(o.p,boss))<minRadius||i&&!emp.clear(orbit.tab[i-1].p,o.p,fields,1)))continue;
      outside=r;dest=p;wide={orbit,radius,center:boss,footprint};break;
     }
     if(wide)break;
    }
   }
  }
  outside??=sweep(dest);if(!outside)return null;
  const edge=opts.action!=='scout'?edgeRun(outside,fields,opts.bounds,opts.isSeen,emp.clear,center,hw):null;
  if(edge)outside=edge.path;
  const distance=cabin+outside.length,route=s=>s<=cabin?line(anchors.dock,approach)(clamp(s/cabin)):outside.at(s-cabin);
  const duration=opts.campaign?Math.max(3700,2250+distance*24+Math.max(0,distance-165)*13):clamp(2220+distance*10.3,3260,7850);
  const workMs=opts.taskMs??(target.role==='heart'?2180:1830);
  const rawRadius=target.role==='heart'?Math.max(17,(target.bw??20)*.86):Math.max(10,(target.bw??10)*.90);
  const radius=Math.min(rawRadius,target.orbitLimit??Infinity);
  const at=route(distance),forward=unit(sub(at,route(distance-1.3))),baseOrbit=wide?.orbit??workOrbit(at,forward,radius),contact=opts.attackContactMs;
  const partial=baseOrbit&&contact>0&&contact<workMs?earlyExit(baseOrbit,contact/workMs,at,forward,wide,(candidate,area)=>candidate.tab.every((node,i)=>{
   const p=node.p,b=opts.bounds;
   return (!b||p[0]>=b.x&&p[0]<=b.x+b.w&&p[1]>=b.y&&p[1]<=b.y+b.h)&&
    (!area||len(sub(p,area.center))>area.footprint+2)&&(!i||emp.clear(candidate.tab[i-1].p,p,fields,1));
  })):null;
  const orbit=partial??baseOrbit,activeWorkMs=partial?workMs*partial.length/baseOrbit.length:workMs;
  const exactGatherWork=opts.action==='gather'&&Number.isFinite(opts.travelWorkMs);
  const travelWork=exactGatherWork?opts.travelWorkMs:activeWorkMs;
  const want=orbit?Math.min(1,(orbit.length/travelWork)/(distance/duration)):0,flow=clamp(want*.835/(1-want*.08),0,1);
  const useWorkTime=!exactGatherWork&&orbit&&want>=.9999?Math.max(activeWorkMs,orbit.length*duration/distance):activeWorkMs;
  const rampOut=inverse(cabin/distance,flow);
  const throatFraction=clamp((cabin+21)/distance,0,1),throatTime=duration*inverse(throatFraction,flow);
  // Stretch the open leg, keeping the apron and target approach at their original speed.
  const cruiseStart=Math.max(throatTime,duration*.17),cruiseEnd=duration*.84;
  // v2 is carried with the order. Tickets that were already in flight keep
  // the previous reconstruction, including saved traffic windows and contact.
  const cruiseExtra=opts.cruisePacing===2?.2544:.12;
  const openCruise=cruiseEnd-cruiseStart;
  const baseExtra=opts.campaign&&openCruise>duration*.15?duration*cruiseExtra:0;
  const speed=Number.isFinite(opts.cruiseSpeedBonus)?clamp(opts.cruiseSpeedBonus,0,.5):0;
  // Shorten only the existing open-cruise interval, keeping ramps, contact
  // work, settlement and saved traffic anchors as independent timings.
  const extra=baseExtra&&speed?Math.max(-openCruise*.40,(openCruise+baseExtra)/(1+speed)-openCruise):baseExtra;
  const legMs=duration+extra;
  function outboundDistance(elapsed){
   if(!extra||elapsed<=cruiseStart)return motion(elapsed/duration,flow)*distance;
   if(elapsed>=cruiseEnd+extra)return motion((elapsed-extra)/duration,flow)*distance;
   let lo=cruiseStart,hi=cruiseEnd;
   for(let i=0;i<24;i++){
    const mid=(lo+hi)/2;
    if(mid+extra*smooth5((mid-cruiseStart)/(cruiseEnd-cruiseStart))<elapsed)lo=mid;else hi=mid;
   }
   return motion((lo+hi)/(2*duration),flow)*distance;
  }
  const rampMs=duration*rampOut;
  const t0=700,t1=t0+legMs,t2=t1+useWorkTime,t3=t2+legMs,ts=[0,t0,t0+rampMs,t1,t2,t3-rampMs,t3,t3+600];
  const throat={out:t0+throatTime,in:t3-throatTime};
  return {contactMs:contact,epoch,ship,target,hw,anchors,route,axis,center,cabin,distance,lift,ts,throat,total:ts.at(-1),C:t=>outside.at(t*outside.length),flow,orbit,radius:wide?.radius??radius,forward,wide,exploring:!!edge,bounds:opts.bounds,fields,outboundDistance};

 }
 // Called only after the Heart actually goes offline; deterministic on
 // reload from the persisted applied flag. Do not refit the existing path.
 function speedHeartReturn(f){
  const contact=f.contactMs,tail=f.ts[4]-f.ts[3]-contact;
  if(f.spedTail||f.target.role!=='heart'||!f.orbit||!(contact>0&&tail>1100))return false;
  const duration=Math.max(800,tail*.56),saved=tail-duration;
  f.spedTail={contact,duration,normal:tail};
  f.ts=f.ts.map((t,i)=>i>=4?t-saved:t);
  f.throat={...f.throat,in:f.throat.in-saved};
  f.total=f.ts.at(-1);
  return true;
 }
 // Accelerated non-combat work shortens the remaining wait while traversing the
 // same route and orbit. Preserve outbound, return, hangar and all combat hits.
 function speedMissionWork(f,elapsed,saved){
  if(f.contactMs!=null||f.spedTail||!Number.isFinite(saved)||saved<=0)return false;
  const contact=Math.max(0,elapsed-f.ts[3]),tail=f.ts[4]-f.ts[3]-contact,duration=tail-saved;
  if(duration<1200||contact<0||tail<=0)return false;
  f.spedTail={contact,duration,normal:tail};f.ts=f.ts.map((t,i)=>i>=4?t-saved:t);
  f.throat={...f.throat,in:f.throat.in-saved};f.total=f.ts.at(-1);return true;
 }
 function sample(f,time){
  const {ts,anchors:a,route,axis,cabin,distance,lift}=f;
  const x=clamp(time-f.epoch,0,f.total);
  const base={t:x,progress:x/f.total,ship:f.ship,visible:true,inside:false,path:false,bank:0,altitude:0,exhaust:0,rampDistance:0};
  if(x<ts[1])return {...base,p:a.dock,dir:axis,visible:false,door:ease(x/ts[1]),phase:'Doors opening'};
  if(x>=ts[6])return {...base,p:a.dock,dir:axis,visible:false,door:1-ease((x-ts[6])/(ts[7]-ts[6])),phase:x<ts[7]?'Doors closing':'Docked',done:x>=ts[7]};
  const look=(s,de=1.3)=>unit(sub(route(s+de),route(s-de)));
  if(x>=ts[3]&&x<ts[4]){
   let work=x-ts[3],duration=ts[4]-ts[3];
   if(f.spedTail){
    const tail=f.spedTail;duration=tail.contact+tail.normal;
    if(work>tail.contact){
     const u=clamp((work-tail.contact)/tail.duration),r=tail.duration/tail.normal;
     work=tail.contact+tail.normal*(u-(1-r)*Math.sin(TAU*u)/TAU);
    }
   }
   const t=clamp(work/duration),origin=route(distance),fade=smooth5(clamp(t/.15))*smooth5(clamp((1-t)/.15));
   const at=f.orbit?f.orbit.at(t*f.orbit.length):origin;
   const along=t*(f.orbit?.length??0),edge=Math.min(along,(f.orbit?.length??0)-along);
   const step=clamp(edge*.65,.012,.58);
   const vel=f.orbit?(edge<.018?(t<.5?f.forward:f.forward.map(x=>-x)):unit(sub(f.orbit.at(along+step),f.orbit.at(along-step)))):turn(angle(f.forward)+Math.PI*smooth5(t));
   const cy=f.wide?.center[1]??origin[1];
   const side=f.orbit?smooth5(clamp(((at[1]-cy)/(f.radius||1)+.08)/.87))*fade:0;
   const far=f.orbit?smooth5(clamp(((cy-at[1])/(f.radius||1)-.04)/.8))*fade:0;
   const bank=f.orbit?fade*.82:0;
   return {...base,p:at,dir:vel,body:1,door:0,alpha:1,altitude:lift(distance)+fade*(f.wide?(f.target.role==='heart'?12:6):3.8),exhaust:1,rampDistance:distance,bank,viewElevation:62-88*side+5*far,path:true,phase:'At destination'};
  }
  const inbound=x>=ts[4];
  const s=f.outboundDistance(inbound?ts[6]-x:x-ts[1]),forward=look(s);
  const nearRamp=s<cabin, dir=inbound?forward.map(n=>-n):forward;
  const change=angleDiff(angle(look(Math.max(cabin,s-5.8))),angle(look(s+5.8)));
  const reducedTurn=Math.sign(change)*Math.max(0,Math.abs(change)-.048);
  const bank=nearRamp?0:clamp(reducedTurn/.39*(inbound?-1:1),-1,1)*ease((s-cabin)/10);
  const inside=s<dot(sub(a.threshold,a.dock),axis)+.85;
  return {...base,p:route(s),dir,inside,body:.64+.36*ease(s/cabin),alpha:ease(s/(cabin*.205)),bank,altitude:lift(s),rampDistance:s,exhaust:ease((s-cabin+1)/(f.hw*.16)),door:1-ease((s-cabin)/(inbound?31:16)),path:!nearRamp,
   phase:inbound?(nearRamp?'Entering hangar':'Returning'):(nearRamp?'Leaving hangar':'Outbound')};
 }
 function holdingOrbit(f,lane,startLimit=f.throat.in){
  const emp=typeof module!=='undefined'?require('./emp-routes.js'):window.EmpRoutes;
  const c=f.center,R=f.hw*(.78+lane*.28),noHull=f.hw*.515;
  const init=f.ts[4];
  const inside=([x,y])=>!f.bounds||(x>=f.bounds.x+1&&y>=f.bounds.y+1&&x<=f.bounds.x+f.bounds.w-1&&y<=f.bounds.y+f.bounds.h-1);
  const low=Math.max(init+90,startLimit-3750),high=Math.min(startLimit-350,f.ts[6]-450);
  for(let t=high;t>=low;t-=130){
   const s=f.outboundDistance(f.ts[6]-t),p=f.route(s),heading=unit(sub(f.route(s-1.4),f.route(s+1.4)));
   const z=len(sub(p,c));if(z<noHull+8||z>R+65)continue;
   const angle0=angle(sub(p,c)),q=t=>add(c,turn(t),R);
   for(const sign of [1,-1])for(const bend of [.57,.89,1.14]){
    const a=angle0+bend*sign,b=a+sign*(TAU-2*bend),A=q(a),B=q(b);
    const m=turn(a+sign*Math.PI/2),n=turn(b+sign*Math.PI/2),edge=Math.min(17,Math.max(6,(z-noHull)*.36));
    const path=compile([bezier(p,add(p,heading,edge),add(A,m,-R*.36),A),k=>q(a+k*(b-a)),bezier(B,add(B,n,R*.32),add(p,heading,-edge),p)]);
    let bad=false;
    for(let i=0;i<path.tab.length;i++){
     const v=path.tab[i].p;
     if(len(sub(v,c))<noHull||!inside(v)||(i&&f.fields?.length&&!emp.clear(path.tab[i-1].p,v,f.fields,2))){bad=true;break;}
    }
    if(bad)continue;
    const dirs=Array.from({length:97},(_,i)=>{const d=path.length*i/96;return unit(sub(path.at(d+.9),path.at(d-.9)));});
    if(dirs.some((d,i)=>i&&dot(d,dirs[i-1])<.42)||dot(dirs[0],heading)<.92||dot(dirs.at(-1),heading)<.92)continue;
    return {at:t,lane,minMs:Math.max(4100,path.length/.067),length:path.length,
      sample:u=>{const d=path.length*clamp(u);
       const dir=unit(sub(path.at(d+.35),path.at(d-.35)));
       const fade=ease(u/.1)*ease((1-u)/.1);
       return {p:path.at(d),dir,bank:.38*sign*fade,lift:6*fade};
      }};
   }
  }
  return null;
 }
 const api={plan,sample,speedHeartReturn,speedMissionWork,facing,displaySize,holdingOrbit,clamp,headings:H};
 if(typeof module!=='undefined')module.exports=api;
 else window.FlightCore=api;
})();
