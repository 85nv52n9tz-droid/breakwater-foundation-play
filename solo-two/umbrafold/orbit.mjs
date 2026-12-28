// Native Redwing scout orbit. +Z is the ship forward axis. All values in map metres.
export const ORBIT_RADIUS=28, ORBIT_ALTITUDE=27, MAX_BANK=.49, DEPARTURE_LEAD=.40;
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),smooth=v=>{let t=clamp(v);return t*t*(3-2*t)};
export function orbitBasis(hq,target){
 const dx=target.x-hq.x,dz=target.z-hq.z,len=Math.hypot(dx,dz)||1,tangent=[dx/len,dz/len],turnSign=dx>0?-1:1,radial=[tangent[1]*turnSign,-tangent[0]*turnSign];
 return {tangent,radial,turnSign,entry:[target.x+radial[0]*ORBIT_RADIUS,target.z+radial[1]*ORBIT_RADIUS]}
}
const utilityOrbitCache=new WeakMap;
export function scoutOrbitHeight(hq,target,height){let b=orbitBasis(hq,target),base=height(target.x,target.z)+ORBIT_ALTITUDE;let original=b.turnSign<0?Math.max(base+2,height(...b.entry)+ORBIT_ALTITUDE+1.5):base;
 if(!target.utilityScout)return original;if(utilityOrbitCache.has(target))return utilityOrbitCache.get(target);let highest=-Infinity;for(let i=0;i<72;i++)for(let r of [22,28,34]){let a=i*Math.PI/36;highest=Math.max(highest,height(target.x+r*Math.cos(a),target.z+r*Math.sin(a)))}let y=Math.max(original,highest+26);utilityOrbitCache.set(target,y);return y}
function utilityBound(v,max){let lo=8,hi=max-8,margin=22;if(v<=lo)return lo;if(v>=hi)return hi;if(v<lo+margin){let u=(v-lo)/margin;return lo+margin*u*u*(2-u)}if(v>hi-margin){let u=(hi-v)/margin;return hi-margin*u*u*(2-u)}return v}

export function scoutOrbitPose(hq,target,progress,height){
 const u=clamp(progress),{radial,turnSign}=orbitBasis(hq,target),a=2*Math.PI*u*turnSign,c=Math.cos(a),s=Math.sin(a);
 let rx=radial[0]*c-radial[1]*s,rz=radial[0]*s+radial[1]*c,tx=-rz*turnSign,tz=rx*turnSign;
 const position=[target.x+rx*ORBIT_RADIUS,scoutOrbitHeight(hq,target,height),target.z+rz*ORBIT_RADIUS];
 // Smooth staged roll into and out of the complete left turn, body local Z.
 const bank=turnSign*MAX_BANK*smooth(u/.10)*smooth((1-u)/.10)*(.86+.14*Math.sin(Math.PI*u));
 return {position,heading:Math.atan2(tx,tz),bank,tangent:[tx,tz]};
}
const bezier=(a,b,c,d,t)=>{let q=1-t;return q*q*q*a+3*q*q*t*b+3*q*t*t*c+t*t*t*d};
export const RAMP_T=.13,CLEAR_T=.30,DISTRICT_EXIT_Z=26.5;
export const scoutLegSeconds=(hq,target)=>Math.max(5.8,Math.hypot(target.x-hq.x,target.z-hq.z)/50);
// Utility scouts span the full atlas; reuse the exact launch corridor,
// but use C1 arc-length paths rather than overshooting a map edge or creating
// a reversing cusp on a distant near-collinear destination.
const routeCache=new WeakMap;
const norm=v=>{let n=Math.hypot(...v)||1;return v.map(x=>x/n)},vsub=(a,b)=>[a[0]-b[0],a[1]-b[1]],vadd=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k];
const bounded=p=>[Math.max(10,Math.min(886,p[0])),Math.max(10,Math.min(1526,p[1]))];
function controlLimit(p,d,max){for(let i=0;i<2;i++){let hi=i===0?886:1526;if(d[i]>1e-8)max=Math.min(max,(hi-p[i])/d[i]);else if(d[i]<-1e-8)max=Math.min(max,(10-p[i])/d[i])}return Math.max(.04,max)}
function utilityPath(hq,target,exit,returning,startDerivative,leg){
 let cached=routeCache.get(target);if(!cached){cached={};routeCache.set(target,cached)}let k=returning?'back':'out';if(cached[k])return cached[k];
 let A=[exit[0],exit[2]],{entry:D,tangent:Td}=orbitBasis(hq,target),side=target.x<hq.x?-1:1,W=bounded([A[0]+side*55,A[1]+27]),pts,tans;
 if(!returning){pts=[A,W,D];tans=[[0,1],norm(vadd(norm(vsub(W,A)),norm(vsub(D,W)))),Td]}
 else{let side1=[-Td[1],Td[0]],choices=[-1,1].map(sign=>{let q=vadd(vadd(D,Td,29),side1,sign*48);let b=bounded(q);let margin=Math.min(b[0]-10,886-b[0],b[1]-10,1526-b[1]);return {p:b,score:margin-Math.hypot(...vsub(q,b))*2}}).sort((a,b)=>b.score-a.score);let E=choices[0].p;pts=[D,E,W,A];tans=[Td,norm(vadd(norm(vsub(E,D)),norm(vsub(W,E)))),norm(vadd(norm(vsub(W,E)),norm(vsub(A,W)))),[0,-1]]}
 let table=[{p:pts[0],s:0}],length=0;for(let j=0;j<pts.length-1;j++){
  let a=pts[j],d=pts[j+1],ell=Math.hypot(...vsub(d,a)),u=tans[j],v=tans[j+1],b=vadd(a,u,controlLimit(a,u,Math.min(72,ell*.37))),c=vadd(d,v,-controlLimit(d,v.map(x=>-x),Math.min(72,ell*.37)));
  for(let i=1;i<=160;i++){let q=i/160,p=[bezier(a[0],b[0],c[0],d[0],q),bezier(a[1],b[1],c[1],d[1],q)];length+=Math.hypot(...vsub(p,table.at(-1).p));table.push({p,s:length})}
 }
 let cruise=(1-CLEAR_T)*leg,os=2*Math.PI*ORBIT_RADIUS/2.6,v0=returning?os:startDerivative/leg,v1=returning?startDerivative/leg:os;
 let m0=Math.min(2.75,v0*cruise/length),m1=Math.min(2.75,v1*cruise/length);
 return cached[k]={table,length,m0,m1};
}
function sampleUtilityPath(route,u){let t=clamp(u),q=t*t*(3-2*t)+route.m0*t*(1-t)*(1-t)+route.m1*t*t*(t-1),s=clamp(q)*route.length,a=0,b=route.table.length-1;while(b-a>1){let m=(a+b)>>1;if(route.table[m].s<s)a=m;else b=m}let p=route.table[a],r=route.table[b],f=clamp((s-p.s)/Math.max(1e-9,r.s-p.s));return vadd(p.p,vsub(r.p,p.p),f)}
export function scoutTransitPose(hq,target,t,height,meta,returning=false){
 const scale=17.95,ground=height(hq.x,hq.z),mouth=[hq.x,ground+.6+meta.sourceDoorMouth[1]*scale,hq.z+meta.sourceDoorMouth[2]*scale],ramp=[hq.x,mouth[1]+.2,hq.z+meta.rampEndZ*scale];
 // Keep the real +Z aperture and ramp tangent. The tail clears the actual
 // door before climb, and the entire 28×36m district plus ship envelope
 // clears before any yaw/banking turn is allowed.
 if(t<RAMP_T){let u=clamp(t/RAMP_T),f=u*u*(2-u);return mouth.map((x,i)=>x+(ramp[i]-x)*(i===1?smooth(u):f))}
 const exit=[hq.x,Math.max(ground+27.8,height(hq.x,hq.z+DISTRICT_EXIT_Z)+27.8),hq.z+DISTRICT_EXIT_Z];
 const straightDistance=exit[2]-ramp[2],joinSlope=(ramp[2]-mouth[2])/RAMP_T,linearWeight=joinSlope*(CLEAR_T-RAMP_T)/straightDistance;
 if(t<CLEAR_T){let u=clamp((t-RAMP_T)/(CLEAR_T-RAMP_T)),f=linearWeight*u+(1-linearWeight)*u*u,z=ramp[2]+(exit[2]-ramp[2])*f;let rise=smooth((z-ramp[2])/(exit[2]-ramp[2])),y=ramp[1]+(exit[1]-ramp[1])*rise;return [hq.x,Math.max(y,height(hq.x,z)+2.8),z]}
 const p=clamp((t-CLEAR_T)/(1-CLEAR_T)),{entry,tangent}=orbitBasis(hq,target),A=[exit[0],exit[2]],D=entry,dist=Math.hypot(D[0]-A[0],D[1]-A[1]);
 // Cubic starts on the straight +Z flight line before sweeping the turn,
 // then joins the exact circular survey tangent. The reversed route uses
 // the other end control so it departs the orbit toward HQ without a snap.
 const startDerivative=(2-linearWeight)*straightDistance/(CLEAR_T-RAMP_T),startControl=startDerivative*(1-CLEAR_T)/3;
 const leg=scoutLegSeconds(hq,target),orbitSpeed=2*Math.PI*ORBIT_RADIUS/2.6,endControl=orbitSpeed*leg*(1-CLEAR_T)/3;
 const B=[A[0],A[1]+startControl],C=[D[0]-tangent[0]*endControl,D[1]-tangent[1]*endControl];let x,z;
 if(target.utilityScout){[x,z]=sampleUtilityPath(utilityPath(hq,target,exit,returning,startDerivative,leg),returning?1-p:p)}
 else if(!returning){x=bezier(A[0],B[0],C[0],D[0],p);z=bezier(A[1],B[1],C[1],D[1],p)}
 else {
  // Two joined Béziers create a broad departure arc from the survey tangent
  // instead of forcing a single almost-collinear cubic into a near-cusp.
  const u=1-p,k=.32,cruiseSeconds=(1-CLEAR_T)*leg,{radial}=orbitBasis(hq,target);
  const W=[D[0]+radial[0]*75,D[1]+radial[1]*75];
  const vx=A[0]-W[0],vz=A[1]-W[1],angle=Math.atan2(vx,vz)*.40,tw=[Math.sin(angle),Math.cos(angle)],waySpeed=85;
  const first=cruiseSeconds*k,second=cruiseSeconds*(1-k),c1=[D[0]+tangent[0]*orbitSpeed*first/3,D[1]+tangent[1]*orbitSpeed*first/3],c2=[W[0]-tw[0]*waySpeed*first/3,W[1]-tw[1]*waySpeed*first/3],c3=[W[0]+tw[0]*waySpeed*second/3,W[1]+tw[1]*waySpeed*second/3],c4=[A[0],A[1]+startDerivative/leg*second/3];
  if(u<=k){let q=u/k;x=bezier(D[0],c1[0],c2[0],W[0],q);z=bezier(D[1],c1[1],c2[1],W[1],q)}
  else{let q=(u-k)/(1-k);x=bezier(W[0],c3[0],c4[0],A[0],q);z=bezier(W[1],c3[1],c4[1],A[1],q)}
 }

 const endY=scoutOrbitHeight(hq,target,height);
 // The east-side route passes a higher ridge. Add a smooth planned climb
 // envelope (zero value and derivative at ends), not a terrain-following
 // step; the west Umbrafold route stays byte-for-byte equivalent.
 const ridgeLift=orbitBasis(hq,target).turnSign<0?(returning?19:5)*smooth((p-.55)/.18)*smooth((1-p)/.085):0;
 const y=exit[1]+(endY-exit[1])*smooth(p)+38*Math.sin(Math.PI*p)**2+ridgeLift;
 return [x,Math.max(y,height(x,z)+27),z];
}
export function scoutTransitAttitude(hq,target,t,height,meta,returning=false){
 const path=u=>scoutTransitPose(hq,target,clamp(u),height,meta,returning),dir=returning?-1:1;
 const headingAt=u=>{let a=path(u-.00005*dir),b=path(u+.00005*dir),dx=b[0]-a[0],dz=b[2]-a[2];return {heading:Math.atan2(dx,dz),dy:b[1]-a[1],d:Math.hypot(dx,dz)}};
 let q=headingAt(t),heading=t<=CLEAR_T?(returning?Math.PI:0):q.heading,turnWeight=t<=CLEAR_T?0:smooth((t-CLEAR_T)/.08)*smooth((1-t)/.055);
 let a=headingAt(clamp(t-.008*dir)).heading,b=headingAt(clamp(t+.008*dir)).heading,delta=Math.atan2(Math.sin(b-a),Math.cos(b-a));
 const bank=turnWeight*Math.max(-.44,Math.min(.44,-delta*5.8));
 let p0=path(t-.012*dir),p1=path(t+.012*dir),pitchSlope=Math.atan2(p1[1]-p0[1],Math.hypot(p1[0]-p0[0],p1[2]-p0[2]));
 const pitchWeight=smooth((t-RAMP_T)/.05)*smooth((1-t)/.06)*smooth(Math.abs(t-CLEAR_T)/.045),pitch=pitchWeight*Math.max(-.26,Math.min(.26,-pitchSlope));
 return {position:path(t),heading,bank,pitch};
}
