import {MIN_X,MAX_X,MIN_Z,MAX_Z,coast,height} from './reach-geography.mjs?v=compact21';
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),mix=(a,b,t)=>a+(b-a)*t,smooth=(a,b,n)=>{let t=clamp((n-a)/(b-a),0,1);return t*t*(3-2*t)};
export const OUTER_PAD=3200;
// Exact existing playable geography is untouched. Outside the boundary a broad
// low-frequency landscape continues into a natural horizon and offshore shelf.
export function horizonHeight(x,z){
 const bx=clamp(x,MIN_X,MAX_X),bz=clamp(z,MIN_Z,MAX_Z),dist=Math.hypot(x-bx,z-bz);
 if(dist<.00001)return height(x,z);
 const k=x-coast(z),sea= -12+Math.sin(z*.012)*2,land=23+13*Math.sin(x*.011+Math.sin(z*.004))+10*Math.cos(z*.009-x*.006)+7*Math.sin(x*.024+z*.018),natural=mix(sea,land,smooth(-18,85,k));
 return mix(height(bx,bz),natural,smooth(0,180,dist));
}
export function clearanceAt(x,z,roofs=[]){
 let y=Math.max(-1.2,horizonHeight(x,z));
 for(let [bx,bz,w,d,top] of roofs){let delta=Math.max(Math.abs(x-bx)-w,Math.abs(z-bz)-d);if(delta<5)y=Math.max(y,mix(top,y,smooth(0,5,delta)));}
 return y;
}
export function cameraGeometry({x,z,d,a,aspect,flightY=null,previousTarget=null,previousLift=0,dt=1/60,roofs=[]}){
 const far=Math.max(1240,960/aspect),pitch=mix(.68,1.36,smooth(20,far*.72,d)),horizontal=Math.cos(pitch)*d;
 const cx=x+Math.sin(a)*horizontal,cz=z+Math.cos(a)*horizontal;
 const base=Math.max(-1.2,horizonHeight(x,z))+mix(3.2,10,smooth(12,95,d));
 // While scouting, follow the ship's smooth authored altitude rather than the
 // ridges below it. Ground clearance remains a separate camera safety bound.
 const desired=flightY==null?base:Math.max(base,flightY-12);
 const target=previousTarget==null?desired:mix(previousTarget,desired,1-Math.exp(-dt*(flightY==null?3.6:2.3)));
 let required=0;
 // At close range, check the line between the target and eye. The eye must
 // always be above the coast, world surface and nearby structure envelope.
 for(let i=1;i<=12;i++){let t=i/12;if(t<.22)continue;let px=mix(x,cx,t),pz=mix(z,cz,t),floor=clearanceAt(px,pz,roofs)+4.5;required=Math.max(required,(floor-target)/t-Math.sin(pitch)*d)}
 const lift=Math.max(required,mix(previousLift,Math.max(0,required),1-Math.exp(-dt*2.5)),0);
 return {cx,cy:target+Math.sin(pitch)*d+lift,cz,target,lift,pitch};
}
