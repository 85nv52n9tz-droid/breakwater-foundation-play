// Cinematic-only Redwing path for the fictional Living Coast preview.
// Plan a continuous aerial lane before playback. Never chase per-frame terrain
// elevations: that produced visible ridges in the previous camera/ship motion.
import {REGIONS,SUPPORTS,HOME,MIN_X,MAX_X,MIN_Z,MAX_Z} from '../reach-geography.mjs';
export const ORBIT_RADIUS=28,ORBIT_ALTITUDE=27,MAX_BANK=.43,DEPARTURE_LEAD=.40;
export const RAMP_T=.13,CLEAR_T=.30,DISTRICT_EXIT_Z=26.5;
const TAU=2*Math.PI,TURN_R=23.5,SHIP_ENVELOPE=5.2,ORBIT_TURNS=1.5;
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const smooth=v=>{let t=clamp(v);return t*t*(3-2*t)},smoother=v=>{let t=clamp(v);return t*t*t*(t*(6*t-15)+10)};
const lerp=(a,b,t)=>a+(b-a)*t,norm=v=>{let n=Math.hypot(...v)||1;return v.map(x=>x/n)},vadd=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k];
const d2=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),bezier=(a,b,c,d,t)=>{let q=1-t;return q*q*q*a+3*q*q*t*b+3*q*t*t*c+t*t*t*d};
const angleDiff=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
// Authored animated AABBs, extracted from the exact ten native GLBs including
// their world scale. Swept throughout construction and idle; padded separately.
const citadelEnvelope=[
 [19.62,19.64,22.23],[10.91,10.53,10.35],[18.42,17.91,24.44],[18.35,17.89,21.96],[19.67,19.16,22.93],
 [19.27,18.84,25.36],[19.8,18.66,11.08],[15.83,15.09,13.5],[18.33,17.52,17.54],[20.68,20.78,23.72]
];
let roofCells=new Map(),cache=new WeakMap();
const cell=(x,z)=>Math.floor(x/32)+','+Math.floor(z/32);
export function configureReachFlightObstacles(roofs=[]){
 roofCells=new Map();cache=new WeakMap();
 // roofs contain native scene footprint half-extents and roof altitude.
 // Another 4 units protects chimneys, awnings, antennae and upper rubble.
 for(let [x,z,w,d,top] of roofs){
   let b={x,z,w:w+SHIP_ENVELOPE+2,d:d+SHIP_ENVELOPE+2,top:top+4};
   for(let i=Math.floor((x-b.w)/32);i<=Math.floor((x+b.w)/32);i++)
     for(let j=Math.floor((z-b.d)/32);j<=Math.floor((z+b.d)/32);j++){
       let k=i+','+j;if(!roofCells.has(k))roofCells.set(k,[]);roofCells.get(k).push(b)
     }
 }
}
export function reachFlightCeiling(x,z,height,pad=0){
 // Include terrain at the entire ship envelope, trees/poles, street wires,
 // outlying rocks and other small static scenery, plus a clear air gap.
 let top=-Infinity;for(let dx of [-6-pad,0,6+pad])for(let dz of [-6-pad,0,6+pad]){
   let xx=x+dx,zz=z+dz,terrain=height(xx,zz);
   top=Math.max(top,terrain+27);
   if(xx>380)top=Math.max(top,66);
 }
 for(let i=Math.floor((x-pad)/32);i<=Math.floor((x+pad)/32);i++)for(let j=Math.floor((z-pad)/32);j<=Math.floor((z+pad)/32);j++)for(let b of roofCells.get(i+','+j)||[])if(Math.abs(x-b.x)<=b.w+pad&&Math.abs(z-b.z)<=b.d+pad)top=Math.max(top,b.top+SHIP_ENVELOPE+4);
 for(let a of REGIONS){
   let [w,d,h]=citadelEnvelope[a.index];
   if(Math.abs(x-a.x)<w+SHIP_ENVELOPE+4+pad&&Math.abs(z-a.z)<d+SHIP_ENVELOPE+4+pad)top=Math.max(top,height(a.x,a.z)+h+SHIP_ENVELOPE+7);
 }
 for(let a of SUPPORTS)if(Math.abs(x-a.x)<20+pad&&Math.abs(z-a.z)<20+pad)top=Math.max(top,height(a.x,a.z)+31);
 // District tower clearance matters after the craft has cleared its ramp.
 if(Math.abs(x-HOME.x)<24+pad&&Math.abs(z-HOME.z)<26+pad)top=Math.max(top,height(HOME.x,HOME.z)+30);
 return top;
}
export function scoutOrbitRadius(target){
 if(target.index==null)return ORBIT_RADIUS;
 const [w,d]=citadelEnvelope[target.index]||[21,21];
 return Math.max(ORBIT_RADIUS,Math.ceil(Math.hypot(w,d)+SHIP_ENVELOPE+6));
}
function startBasis(hq,target){
 let A=[hq.x,hq.z+DISTRICT_EXIT_Z],side=target.x>=hq.x?1:-1,
 B=[A[0]+side*2*TURN_R,A[1]],T=norm([target.x-B[0],target.z-B[1]]),sign=side>0?-1:1;
 let radial=[T[1]*sign,-T[0]*sign],radius=scoutOrbitRadius(target);
 let entry=[target.x+radial[0]*radius,target.z+radial[1]*radius],end=[target.x-radial[0]*radius,target.z-radial[1]*radius];
 return {tangent:T,radial,turnSign:sign,entry,end,A,B,side,radius};
}
export const orbitBasis=startBasis;
function segment(p0,dir0,p1,dir1,h0,h1,N,output){
 let c1=vadd(p0,dir0,h0),c2=vadd(p1,dir1,-h1);
 for(let i=1;i<=N;i++){let q=i/N;output.push([bezier(p0[0],c1[0],c2[0],p1[0],q),bezier(p0[1],c1[1],c2[1],p1[1],q)])}
}
function lane(b,returning){
 const {A,B,side,entry,end,tangent:T}=b,arc=[A];
 // A broad U-shaped outbound/return sweep south of the HQ, with zero abrupt
 // heading changes, after the tail has cleared the unified district.
 for(let i=1;i<=96;i++){let q=Math.PI*i/96;arc.push([A[0]+side*TURN_R*(1-Math.cos(q)),A[1]+TURN_R*Math.sin(q)])}
 let points;
 if(!returning){
   points=arc;let len=d2(B,entry),lead=Math.min(58,len*.30),arrive=Math.min(65,len*.30);
   segment(B,[0,-1],entry,T,lead,arrive,Math.max(100,Math.ceil(len)),points);
 }else{
   points=[end];let len=d2(end,B),lead=Math.min(65,len*.30),arrive=Math.min(58,len*.30);
   segment(end,[-T[0],-T[1]],B,[0,1],lead,arrive,Math.max(100,Math.ceil(len)),points);
   points.push(...arc.slice(0,-1).reverse());
 }
 let distances=[0];for(let i=1;i<points.length;i++)distances.push(distances[i-1]+d2(points[i],points[i-1]));
 return {points,distances,length:distances.at(-1),returning};
}
function positionAt(lane,s){
 let a=0,b=lane.points.length-1;let d=clamp(s,0,lane.length);
 while(b-a>1){let m=(a+b)>>1;if(lane.distances[m]<d)a=m;else b=m}
 let u=clamp((d-lane.distances[a])/Math.max(1e-10,lane.distances[b]-lane.distances[a]));
 return [lerp(lane.points[a][0],lane.points[b][0],u),lerp(lane.points[a][1],lane.points[b][1],u)];
}
function makeAltitude(lane,height){
 // Coarse 55m altitude envelope: each segment receives the maximum of
 // the actual neighbouring geometry samples. Smooth interpolation between
 // these covered knots is independent of the terrain at playback time.
 // Keep the first and last short approach windows local: otherwise the
 // next distant ridge forced the craft to rise to cruise height too abruptly.
 let approach=Math.min(17,lane.length/5),middle=lane.length-2*approach,N=Math.max(1,Math.ceil(middle/55)),
 knots=[0,approach];for(let i=1;i<=N;i++)knots.push(approach+middle*i/N);knots.push(lane.length);
 let required=[];
 for(let i=0;i<knots.length-1;i++){
  let lo=knots[i],hi=knots[i+1],peak=-Infinity,step=Math.min(1.3,(hi-lo)/20);
  for(let d=lo;d<=hi+.001;d+=step){
   let p=positionAt(lane,Math.min(hi,d));peak=Math.max(peak,reachFlightCeiling(p[0],p[1],height,2));
  }
  let p=positionAt(lane,hi);peak=Math.max(peak,reachFlightCeiling(p[0],p[1],height,2));
  required.push(peak+2);
 }
 lane.knots=knots;lane.required=required;lane.altitude=Array.from({length:knots.length},(_,i)=>Math.max(required[Math.max(i-1,0)],required[Math.min(i,required.length-1)]));
}
function altitudeAt(lane,s){
 let k=lane.knots,i=0,j=k.length-1,d=clamp(s,0,lane.length);
 while(j-i>1){let m=(i+j)>>1;if(k[m]<d)i=m;else j=m}
 let u=clamp((d-k[i])/(k[j]-k[i]));
 return lerp(lane.altitude[i],lane.altitude[j],smoother(u));
}
export function prepareReachScout(hq,target,height){
 let prev=cache.get(target);if(prev&&prev.hq===hq&&prev.height===height)return prev;
 let basis=startBasis(hq,target),out=lane(basis,false),back=lane(basis,true);makeAltitude(out,height);makeAltitude(back,height);
 let exitY=Math.max(out.altitude[0],back.altitude.at(-1),height(hq.x,hq.z)+34),oy=-Infinity;
 for(let i=0;i<360;i++){let a=i*TAU/360,x=target.x+Math.cos(a)*basis.radius,z=target.z+Math.sin(a)*basis.radius;oy=Math.max(oy,reachFlightCeiling(x,z,height,2));}
 let orbitY=Math.max(oy+3, out.altitude.at(-1),back.altitude[0],height(target.x,target.z)+ORBIT_ALTITUDE);
 out.altitude[0]=back.altitude[back.altitude.length-1]=exitY;
 out.altitude[out.altitude.length-1]=back.altitude[0]=orbitY;
 let obj={hq,height,basis,out,back,exitY,orbitY};cache.set(target,obj);return obj;
}
export function scoutOrbitHeight(hq,target,height){return prepareReachScout(hq,target,height).orbitY}
export function scoutOrbitPose(hq,target,progress,height){
 const {basis,orbitY}=prepareReachScout(hq,target,height),{radial,turnSign,radius}=basis,u=clamp(progress),a=TAU*ORBIT_TURNS*u*turnSign,c=Math.cos(a),s=Math.sin(a),
 rx=radial[0]*c-radial[1]*s,rz=radial[0]*s+radial[1]*c,tx=-rz*turnSign,tz=rx*turnSign;
 return {position:[target.x+rx*radius,orbitY,target.z+rz*radius],heading:Math.atan2(tx,tz),bank:turnSign*MAX_BANK*smooth(u/.09)*smooth((1-u)/.09),tangent:[tx,tz]};
}
export const scoutLegSeconds=(hq,target)=>Math.min(15,Math.max(6.8,5.5+Math.sqrt(Math.hypot(target.x-hq.x,target.z-hq.z))*.23));
function arcProgress(p,m0,m1){
 // Cubic Hermite distance easing; join velocity to the straight climb
 // and the orbit rather than snapping into a different speed on arrival.
 let u=clamp(p);return clamp(u*u*(3-2*u)+m0*u*(1-u)*(1-u)+m1*u*u*(u-1));
}
function rampPose(hq,height,meta,t,exitY){
 const scale=17.95,ground=height(hq.x,hq.z),mouth=[hq.x,ground+.6+meta.sourceDoorMouth[1]*scale,hq.z+meta.sourceDoorMouth[2]*scale],ramp=[hq.x,mouth[1]+.2,hq.z+meta.rampEndZ*scale];
 if(t<RAMP_T){let u=clamp(t/RAMP_T),f=u*u*(2-u);return mouth.map((x,i)=>lerp(x,ramp[i],i===1?smooth(u):f))}
 // Stay straight until clear of every 36m district footprint. The old
 // path began banking while the rear of the ship was still in the HQ.
 let u=clamp((t-RAMP_T)/(CLEAR_T-RAMP_T)),distance=DISTRICT_EXIT_Z-meta.rampEndZ*scale,k=(ramp[2]-mouth[2])/RAMP_T*(CLEAR_T-RAMP_T)/distance,progress=k*u+(1-k)*u*u;
 return [hq.x,lerp(ramp[1],exitY,smoother(u)),lerp(ramp[2],hq.z+DISTRICT_EXIT_Z,progress)];
}
export function scoutTransitPose(hq,target,t,height,meta,returning=false){
 let plan=prepareReachScout(hq,target,height);
 if(t<CLEAR_T)return rampPose(hq,height,meta,t,plan.exitY);
 let lane=returning?plan.back:plan.out,leg=scoutLegSeconds(hq,target),duration=(1-CLEAR_T)*leg;
 let scale=17.95,dist=DISTRICT_EXIT_Z-meta.rampEndZ*scale,deriv=2*dist/(CLEAR_T-RAMP_T)-(meta.rampEndZ-meta.sourceDoorMouth[2])*scale/RAMP_T;
 const joinSpeed=deriv/leg,orbitSpeed=TAU*ORBIT_TURNS*plan.basis.radius/8.5;
 const m0=Math.min(2.2,(returning?orbitSpeed:joinSpeed)*duration/lane.length),m1=Math.min(2.2,(returning?joinSpeed:orbitSpeed)*duration/lane.length);
 let p=clamp((t-CLEAR_T)/(1-CLEAR_T)),s=arcProgress(returning?1-p:p,m0,m1)*lane.length,position=positionAt(lane,s);
 return [position[0],altitudeAt(lane,s),position[1]];
}
export function scoutTransitAttitude(hq,target,t,height,meta,returning=false){
 let plan=prepareReachScout(hq,target,height),dir=returning?-1:1;
 const path=u=>scoutTransitPose(hq,target,clamp(u),height,meta,returning),
 headingAt=u=>{let a=path(u-.00035*dir),b=path(u+.00035*dir);return Math.atan2(b[0]-a[0],b[2]-a[2])};
 let heading=t<=CLEAR_T?(returning?Math.PI:0):headingAt(t);
 if(t>=1-.00035)heading=Math.atan2((returning?-1:1)*plan.basis.tangent[0],(returning?-1:1)*plan.basis.tangent[1]);
 let turnWeight=smoother((t-CLEAR_T)/.055)*smoother((1-t)/.055),bank=turnWeight*clamp(-angleDiff(headingAt(clamp(t-.006*dir)),headingAt(clamp(t+.006*dir)))*4.8,-MAX_BANK,MAX_BANK);
 let p0=path(t-.008*dir),p1=path(t+.008*dir),slope=Math.atan2(p1[1]-p0[1],Math.max(.01,Math.hypot(p1[0]-p0[0],p1[2]-p0[2])));
 let pitch=smoother((t-RAMP_T)/.04)*smoother((1-t)/.06)*clamp(-slope,-.24,.24);
 return {position:path(t),heading,bank,pitch};
}
