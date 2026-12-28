import * as T from '../three.module.js';
import {Builder,random} from '../environment-geometry.mjs';
export const zoneKeys=['basalt-shear','blind','cauter','driftgate','northwest-shards','north-watch'];
export async function loadAISettlements(){let r=await fetch(new URL('manifest.json',import.meta.url));if(!r.ok)throw Error('AI settlement manifest unavailable');return r.json()}
const M=new T.Matrix4,Q=new T.Quaternion,one=new T.Vector3(1,1,1),up=new T.Vector3(0,1,0),cube=new T.BoxGeometry(1,1,1);
const palette={iron:0x30383c,steel:0x50595c,cast:0x454a4b,oxide:0x674838,concrete:0x555653,warm:0x66655b,red:0xa02f25,light:0xf14c34,amber:0x906c49,cool:0x566f70,black:0x252c2e};
function box(b,x,y,z,w,h,d,col,ry=0,rx=0,rz=0){M.compose(new T.Vector3(x,y,z),Q.setFromEuler(new T.Euler(rx,ry,rz)),new T.Vector3(w,h,d));b.add(cube,col,M)}
function cyl(b,x,y,z,r1,r2,h,col,k=10){M.makeTranslation(x,y,z);b.add(new T.CylinderGeometry(r1,r2,h,k),col,M)}
function rod(b,a,c,r,col,k=7){let A=new T.Vector3(...a),C=new T.Vector3(...c),delta=C.clone().sub(A);if(delta.length()<.001)return;M.compose(A.add(C).multiplyScalar(.5),Q.setFromUnitVectors(up,delta.clone().normalize()),one);b.add(new T.CylinderGeometry(r*.94,r,delta.length(),k),col,M)}
export function buildRegion(zone,height,manifest){
 const body=new Builder,signal=new Builder,moving=[],couriers=[];let counts={large:0,medium:0,small:0};
 let props=manifest.props.filter(p=>p.region===zone),links=manifest.links.filter(p=>p.region===zone);
 for(let o of props){counts[o.tier]++;const P={...palette,...(zone==='northwest-shards'?{steel:0x5a6363,concrete:0x5e605a}:zone==='blind'?{steel:0x505d67,concrete:0x555a56,cool:0x56747a}:zone==='basalt-shear'?{steel:0x625f56,oxide:0x7d4c35}:zone==='driftgate'?{oxide:0x765545,cool:0x718079}:{})},c=Math.cos(o.angle),s=Math.sin(o.angle),w=o.w*(o.tier==='small'?1.08:1.04),d=o.d*(o.tier==='small'?1.08:1.04),H=o.height*(o.tier==='small'?1.28:o.tier==='medium'?1.18:1.12),rnd=random(o.seed),xz=(x,z)=>[o.x+x*c-z*s,o.z+x*s+z*c],y0=height(o.x,o.z),ground=(x,z)=>height(...xz(x,z))-y0,loc=(x,y,z)=>{let p=xz(x,z);return[p[0],y+y0,p[1]]},base=.1;
 const B=(x,y,z,W,h,D,col,ry=0,rx=0,rz=0,out=body)=>box(out,...loc(x,y,z),W,h,D,col,ry-o.angle,rx,rz);
 const C=(x,y,z,r1,r2,h,col,k=10,out=body)=>cyl(out,...loc(x,y,z),r1,r2,h,col,k);
 const R=(a,b,r,col,k=7,out=body)=>rod(out,loc(...a),loc(...b),r,col,k);
 function lamp(x,y,z,W=.10){B(x,y,z,W,.07,W,P.red);B(x,y+.045,z,W*.77,.032,W*.66,P.light,0,0,0,signal)}
 function seam(a,b){R(a,b,.035,P.oxide,6);R([a[0],a[1]+.03,a[2]],[b[0],b[1]+.03,b[2]],.012,P.light,5,signal)}
 function louvre(x,y,z,W,h){B(x,y,z,W,h,.045,P.black);for(let j=0;j<Math.max(3,Math.round(h/.084));j++)B(x,y-h*.43+j*h/Math.max(3,Math.round(h/.084)),z+.038,W*.88,.026,.046,P.steel,0,.12)}
 function collar(x,y,z,r,period){let b=new Builder;for(let j=0;j<4;j++){let a=j*Math.PI/2;B(x+r*Math.cos(a),y,z+r*Math.sin(a),.115,.09,r*.78,P.steel,-a,0,0,b);B(x+r*Math.cos(a),y+.052,z+r*Math.sin(a),.075,.020,r*.58,P.red,-a,0,0,b)}moving.push({geometry:b.geometry(),pivot:loc(x,y,z),phase:rnd()*Math.PI*2,period})}
 function foot(x,z){let h=ground(x,z);B(x,h+.025,z,Math.min(.44,w*.27),.13,Math.min(.42,d*.28),P.concrete);B(x,(h+base)*.5,z,.18,Math.max(.1,base-h+.08),.17,P.cast)}
 function cradle(x,z,r,h){for(let j=0;j<6;j++){let a=j*Math.PI/3,X=Math.cos(a)*r,Z=Math.sin(a)*r;R([x+X*1.28,base+.13,z+Z*1.28],[x+X*.80,base+h*.52,z+Z*.80],.056,P.cast);R([x+X*.80,base+h*.52,z+Z*.80],[x+X*.6,base+h*.85,z+Z*.6],.049,P.steel)}}
 for(let x of [-w*.31,w*.31])for(let z of [-d*.31,d*.31])foot(x,z);
 B(0,base+.04,0,w*.75,.12,d*.75,P.cast);
 for(let j=0;j<(o.tier==='large'?8:o.tier==='medium'?4:2);j++){let x=(rnd()-.5)*w*.82,z=(rnd()-.5)*d*.8,a=.07+rnd()*.11;B(x,ground(x,z)+.035,z,a,.07,a*1.4,j%2?P.warm:P.concrete,rnd()*6)}
 if(o.kind==='converter'){
  const r=Math.min(w,d)*.19;
  for(let x of [-w*.24,w*.21]){
   let h=H*(x<0?.81:.65);C(x,base+.15,-d*.08,r*1.18,r*1.29,.25,P.concrete,12);C(x,base+h*.40,-d*.08,r*.90,r,h*.59,P.iron,12);C(x,base+h*.71,-d*.08,r*.77,r*.93,.15,P.steel,12);C(x,base+h*.85,-d*.08,r*.50,r*.74,.15,P.cast,12);
   for(let i=0;i<8;i++){let a=i*Math.PI/4,u=Math.cos(a)*r,v=Math.sin(a)*r;R([x+u,base+.18,-d*.08+v],[x+u*.88,base+h*.64,-d*.08+v*.88],.043,P.steel);R([x+u*.88,base+h*.64,-d*.08+v*.88],[x+u*.56,base+h*.83,-d*.08+v*.56],.035,P.oxide)}
   collar(x,base+h*.89,-d*.08,r*.67,7+rnd()*3);R([x,base+h*.45,-d*.08],[x,base+h*.45,d*.28],.081,P.oxide);for(let i=0;i<3;i++)lamp(x+(i-1)*r*.33,base+h*.24,d*.14,.08)
  }
  R([-w*.24,base+H*.49,d*.27],[w*.21,base+H*.49,d*.27],.092,P.steel);seam([-w*.24,base+H*.53,d*.27],[w*.21,base+H*.53,d*.27]);
  for(let i=0;i<5;i++){let x=-w*.34+i*w*.17,h=H*(.18+rnd()*.15);B(x,base+h*.5,-d*.37,w*.14,h,.14,P.concrete);B(x,base+h,-d*.37,w*.13,.06,.16,P.warm)}
  for(let x of [-w*.41,w*.41]){B(x,base+H*.23,0,.13,H*.44,d*.47,P.concrete);R([x,base+H*.45,-d*.24],[x*.71,base+H*.58,d*.09],.067,P.steel)}
 } else if(o.kind==='relay-court'){
  B(-w*.22,base+H*.25,-d*.04,w*.37,H*.39,d*.55,P.cast);B(-w*.22,base+H*.47,-d*.04,w*.40,.11,d*.60,P.warm);louvre(-w*.22,base+H*.27,d*.27,w*.31,H*.22);
  let x=w*.23,r=d*.20,CY=base+H*.75;C(x,base+.16,-d*.07,r*1.13,r*1.29,.25,P.concrete,10);C(x,base+H*.40,-d*.07,r*.68,r*.95,H*.57,P.iron,10);
  cradle(x,-d*.07,r,H*.70);C(x,CY,-d*.07,r*.84,r*.74,.13,P.steel,10);
  for(let i=0;i<7;i++){let a=(i-3)*.25;R([x,CY,-d*.07],[x+Math.sin(a)*d*.32,CY+H*.15,-d*.07+Math.cos(a)*d*.30],.045,P.steel)}
  collar(x,CY+H*.04,-d*.07,r*.84,7.1+rnd()*4);for(let i=0;i<3;i++){let z=-d*.28+i*d*.25;B(w*.41,base+H*.19,z,.14,H*.34,d*.16,P.concrete);lamp(w*.41,base+H*.37,z,.07)}
  for(let k of [-1,1]){R([-w*.38,base+H*.44,k*d*.29],[x,base+H*.57,-d*.07],.066,P.oxide);seam([-w*.38,base+H*.47,k*d*.29],[x,base+H*.60,-d*.07])}
 } else if(o.kind==='transfer-hall'){
  for(let x of [-w*.34,w*.34])for(let z of [-d*.32,d*.32])B(x,base+H*.33,z,.12,H*.65,.13,P.cast);
  for(let z of [-d*.32,d*.32]){R([-w*.34,base+H*.64,z],[0,base+H*.90,z],.085,P.steel);R([0,base+H*.90,z],[w*.34,base+H*.64,z],.085,P.oxide);seam([-w*.34,base+H*.68,z],[0,base+H*.94,z])}
  B(0,base+H*.31,0,w*.53,H*.49,d*.61,P.iron);B(0,base+H*.58,0,w*.55,.10,d*.63,P.warm);louvre(0,base+H*.32,d*.32,w*.46,H*.24);for(let i=0;i<4;i++)lamp((i-1.5)*w*.1,base+H*.63,d*.25,.075)
 } else if(o.kind==='coil-exchange'){
  let r=Math.min(w,d)*.27;C(0,base+.14,0,r*1.22,r*1.28,.22,P.concrete);C(0,base+H*.31,0,r*.84,r*.98,H*.43,P.iron);cradle(0,0,r,H*.72);C(0,base+H*.71,0,r*.66,r*.68,.14,P.steel);C(0,base+H*.80,0,r*.48,r*.53,.08,P.red);collar(0,base+H*.91,0,r*.63,6+rnd()*4);
  for(let x of [-w*.32,w*.32]){B(x,base+.25,d*.08,w*.13,.32,d*.23,P.cast);lamp(x,base+.44,d*.09,.076)}
 } else if(o.kind==='crank-house'){
  let r=Math.min(w,d)*.24;for(let x of [-w*.32,w*.32])for(let z of [-d*.29,d*.29]){R([x,base+.13,z],[x*.76,base+H*.58,z],.07,P.steel);R([x*.76,base+H*.58,z],[0,base+H*.81,z],.075,P.oxide)}
  C(0,base+H*.34,0,r*.95,r*1.14,H*.35,P.iron,8);C(0,base+H*.56,0,r*.91,r,H*.12,P.warm,8);collar(0,base+H*.66,0,r*.83,6+rnd()*4);for(let x of [-w*.32,w*.32])lamp(x,base+H*.41,d*.26,.07)
 } else if(o.kind==='lamp-relay'){
  let r=Math.min(w,d)*.23;C(0,base+.12,0,r*1.30,r*1.35,.20,P.steel);C(0,base+H*.36,0,r*.54,r*.80,H*.51,P.iron,8);C(0,base+H*.70,0,r*.59,r*.61,.10,P.red,8);cradle(0,0,r*.82,H*.67);lamp(0,base+H*.79,0,.10);collar(0,base+H*.84,0,r*.58,5+rnd()*3)
 } else if(o.kind==='maintenance-dock'){
  B(0,base+H*.31,0,w*.61,H*.42,d*.61,P.iron);B(0,base+H*.56,0,w*.57,.08,d*.54,P.warm);louvre(0,base+H*.32,d*.33,w*.44,H*.20);lamp(0,base+H*.62,d*.16,.09);for(let z of [-d*.27,d*.27])R([-w*.34,base+.16,z],[w*.34,base+.16,z],.063,P.steel);
 } else {
  B(0,base+H*.24,0,w*.65,H*.31,d*.63,P.cast);B(0,base+H*.45,0,w*.55,.076,d*.54,P.warm);for(let k of [-1,1]){R([k*w*.41,base+.09,-d*.24],[k*w*.16,base+H*.24,0],.061,P.steel);lamp(k*w*.17,base+H*.49,d*.14,.073)}
 }
 }
 // Each very narrow, paired conduit follows the sampled terrain; no broad light wash.
 for(let l of links){let pts=l.pts;const side=(p,i,o)=>{let a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)],dx=b[0]-a[0],dz=b[1]-a[1],d=Math.hypot(dx,dz)||1;return[p[0]-dz*o/d,p[1]+dx*o/d]};for(let i=0;i+1<pts.length;i++){
  for(let o of [-.085,.085]){let p=side(pts[i],i,o),q=side(pts[i+1],i+1,o);rod(body,[p[0],height(...p)+.070,p[1]],[q[0],height(...q)+.070,q[1]],.073,o<0?palette.cast:palette.steel,6)}
  if(i%4===1){let a=pts[i],b=pts[i+1];rod(signal,[a[0],height(...a)+.105,a[1]],[b[0],height(...b)+.105,b[1]],.025,palette.light,5)}
  if(i%6===0){let a=pts[i],b=pts[i+1],x=(a[0]+b[0])/2,z=(a[1]+b[1])/2;box(body,x,height(x,z)+.07,z,.38,.09,.15,palette.steel,Math.atan2(-(b[1]-a[1]),b[0]-a[0])+Math.PI/2)}
 }}
 for(let c of manifest.couriers.filter(q=>q.region===zone)){let b=new Builder;cyl(b,0,0,0,.28,.34,.19,palette.cast,10);cyl(b,0,.12,0,.19,.25,.11,palette.steel,10);cyl(b,0,-.14,0,.18,.25,.06,palette.oxide,8);for(let x of [-.23,.23]){box(b,x,.025,0,.15,.10,.32,palette.iron);box(b,x,-.05,.02,.11,.07,.24,palette.black)}box(b,0,.025,.29,.13,.045,.055,palette.amber);couriers.push({geometry:b.geometry(),path:c.path,period:c.period,region:zone,visualOnly:true})}
 return {body:body.geometry(),signals:signal.geometry(),moving,couriers,counts,zone,propCount:props.length,linkCount:links.length,tailCount:0,visualOnly:true};
}
export function applyRegionMotion(result,seconds){for(let a of result.moving){if(!a.mesh)continue;let A=a.phase+seconds*Math.PI*2/a.period;a.mesh.rotation.y=A;let c=Math.cos(A),s=Math.sin(A),[x,y,z]=a.pivot;a.mesh.position.set(x-c*x-s*z,0,z+s*x-c*z)}for(let a of result.couriers){if(!a.mesh)continue;let f=(.5-.5*Math.cos(seconds*Math.PI*2/a.period))*(a.path.length-1),i=Math.min(a.path.length-2,Math.floor(f)),u=f-i,p=a.path[i],q=a.path[i+1];a.mesh.position.set(p[0]+(q[0]-p[0])*u,p[1]+(q[1]-p[1])*u,p[2]+(q[2]-p[2])*u);a.mesh.rotation.y=Math.atan2(q[0]-p[0],q[2]-p[2])+(Math.sin(seconds*Math.PI*2/a.period)<0?Math.PI:0)}}
