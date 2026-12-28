import * as T from '../three.module.js';
// The map and the native room share one calibrated gate transform. A live
// projective portal displays the room as the camera approaches the open door.
export const EXTERIOR_MS=2600,PORTAL_MS=0,INTERIOR_MS=5400,TOTAL_MS=8000;
export const FINAL_VIEW_ASPECT=390/301, GATE_Z=-15.58,GATE_X=2.236,GATE_SCALE=.92,MAP_GATE_Z=3.903,MAP_FLOOR=.88;
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),smooth=x=>{let u=clamp(x);return u*u*(3-2*u)},mix=(a,b,t)=>a+(b-a)*t;
const v=a=>new T.Vector3(...a),arr=a=>a.toArray();
export function settledViewport(w,h,progress=1){let fw=Math.min(w,h*FINAL_VIEW_ASPECT),fh=Math.min(h,w/FINAL_VIEW_ASPECT),t=smooth((progress-.73)/.27),width=mix(w,fw,t),height=mix(h,fh,t);return {x:(w-width)/2,y:(h-height)/2,width,height}}
export function interiorFov(width,height,horizontalDegrees=98.9){return Math.min(145,2*Math.atan(Math.tan(horizontalDegrees*Math.PI/360)*height/width)*180/Math.PI)}
export function worldFromRoom(p,home,height){return [home.x-(p[0]-GATE_X)*GATE_SCALE,height(home.x,home.z)+MAP_FLOOR+p[1]*GATE_SCALE,home.z+MAP_GATE_Z-(p[2]-GATE_Z)*GATE_SCALE]}
export function roomFromWorld(p,home,height){return [GATE_X-(p[0]-home.x)/GATE_SCALE,(p[1]-height(home.x,home.z)-MAP_FLOOR)/GATE_SCALE,GATE_Z-(p[2]-home.z-MAP_GATE_Z)/GATE_SCALE]}
function orientation(frame){return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(v(frame.position),v(frame.target),new T.Vector3(0,1,0)))}
// Rounded polyline: a short quadratic fillet around every actual vetted waypoint.
// Radius is deliberately limited; all positions remain within .055m of safe
// source segments. Arc length parametrisation avoids per-waypoint pauses.
// V23 centerline-first entry. The former left-wall detour around Redwing
// squeezed through a narrow jamb and side aisle; now clear the central gate,
 // cross the spacious bay on the inner side of the ship at safe eye height,
 // then align centrally before crossing the ops doorway.
const revised=new WeakMap;
function entryWaypoints(w){
 if(revised.has(w))return revised.get(w);
 const last=w.at(-1),positions=[
 [2.2,4.7,-20],[2.236,2.02,-17.0],[2.236,1.93,-15.58],
 [1.70,2.14,-13.8],[.75,2.30,-11.8],[.84,2.30,-9.55],
 [1.63,2.15,-8.1],[2.236,2.04,-7.06],[2.236,1.98,-5.60],
 [2.30,1.98,-3.0],[2.20,1.98,.5],[1.42,1.93,3.2],[.35,1.81,5.5],last.position,last.position];
 let result=positions.map((p,i)=>({position:p,target:i===0?w[0].target:i>=positions.length-2?last.target:[p[0],p[1],p[2]+5],horizontalFov:80.5+(last.horizontalFov-80.5)*i/(positions.length-1)}));result[0].horizontalFov=w[0].horizontalFov;revised.set(w,result);return result;
}
function pathFor(waypoints){
 let points=waypoints.map(q=>v(q.position)),distance=0,table=[{s:0,p:points[0].clone()}],segmentEnds=[0],corners=[];
 const add=p=>{distance+=p.distanceTo(table.at(-1).p);table.push({s:distance,p:p.clone()})};
 for(let j=1;j<points.length-1;j++){let a=points[j-1],b=points[j],c=points[j+1],ab=a.distanceTo(b),bc=b.distanceTo(c);if(ab<1e-7||bc<1e-7){add(b);segmentEnds.push(distance);continue}let r=Math.min(.32,ab*.28,bc*.28),p=b.clone().lerp(a,r/ab),q=b.clone().lerp(c,r/bc);add(p);let start=distance;for(let k=1;k<=48;k++){let t=k/48;add(p.clone().multiplyScalar((1-t)**2).addScaledVector(b,2*t*(1-t)).addScaledVector(q,t*t))}let turn=v([0,0,0]).copy(b).sub(a).normalize().angleTo(c.clone().sub(b).normalize());corners.push({s:(start+distance)/2,turn});segmentEnds.push(distance-r*.5)}
 add(points.at(-1));segmentEnds.push(distance);
 // Smooth speed profile by arc length: take the tight doorway bends slower
 // and avoid the V21 sharp acceleration spikes. End easing is C1.
 let clock=[{s:0,t:0}],total=0;const speed=s=>{let slow=0;for(let c of corners){let a=Math.min(.44,c.turn/Math.PI*.57),q=(s-c.s)/.74;slow=Math.max(slow,a*Math.exp(-q*q))}return 1-slow};
 for(let s=.025;s<distance;s+=.025){total+=(s-clock.at(-1).s)/speed((s+clock.at(-1).s)/2);clock.push({s,t:total})}total+=(distance-clock.at(-1).s)/speed(distance);clock.push({s:distance,t:total});
 return {table,distance,segmentEnds,points,orient:waypoints.map(orientation),waypoints,clock,total,initialSpeed:speed(0)};
}
const cache=new WeakMap;
function route(w){if(!cache.has(w))cache.set(w,pathFor(w));return cache.get(w)}
function pointAt(r,s){let a=0,b=r.table.length-1;while(b-a>1){let j=(a+b)>>1;if(r.table[j].s<s)a=j;else b=j}let p=r.table[a],q=r.table[b];return p.p.clone().lerp(q.p,clamp((s-p.s)/Math.max(1e-12,q.s-p.s)))}
function arcAt(r,time){let a=0,b=r.clock.length-1;while(b-a>1){let j=(a+b)>>1;if(r.clock[j].t<time)a=j;else b=j}let p=r.clock[a],q=r.clock[b];return mix(p.s,q.s,clamp((time-p.t)/Math.max(1e-12,q.t-p.t)))}
const settle=.16;
function easeTravel(u){return u<=1-settle?u/(1-settle/2):(1-settle+settle*(1-(1-(u-1+settle)/settle)**2)/2)/(1-settle/2)}
// Camera gaze has its own broad timing, not the sharp angles of the physical
// route. Look ahead around the ship, turn gently to the adjoining door, then
// sweep across the actual ops hall to the exact approved static composition.
const cubic=(a,b,t)=>mix(a,b,smooth(t));
function gaze(w,u){let a=v(w[0].target).sub(v(w[0].position)).normalize(),last=w.at(-1),z=v(last.target).sub(v(last.position)).normalize(),yaw0=Math.atan2(a.x,a.z),pitch0=Math.asin(a.y),yawEnd=Math.atan2(z.x,z.z)-2*Math.PI,pitchEnd=Math.asin(z.y);
 let frames=[[0,yaw0,pitch0],[.18,0,0],[.30,.13,-.095],[.38,.24,-.13],[.49,0,0],[.56,0,0],[.60,-.12,0],[.96,yawEnd,pitchEnd],[1,yawEnd,pitchEnd]],j=0;while(j<frames.length-2&&u>frames[j+1][0])j++;
 let p=frames[j],q=frames[j+1],f=clamp((u-p[0])/(q[0]-p[0])),yaw=cubic(p[1],q[1],f),pitch=cubic(p[2],q[2],f);return new T.Vector3(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch));
}
export function interiorPose(w,t){
 w=entryWaypoints(w);let r=route(w),u=clamp(t),last=w.at(-1);if(u>=1)return {position:[...last.position],target:[...last.target],horizontalFov:last.horizontalFov};
 let s=arcAt(r,easeTravel(u)*r.total),p=pointAt(r,s),direction=gaze(w,u),target=p.clone().addScaledVector(direction,5);
 return {position:arr(p),target:arr(target),horizontalFov:mix(w[0].horizontalFov,last.horizontalFov,smooth(u))};
}
function bezier(a,b,c,d,t){let q=1-t;return a*q*q*q+3*b*q*q*t+3*c*q*t*t+d*t*t*t}
export function exteriorEntryPose(start,home,height,t,wideFov,waypoints){
 let ground=height(home.x,home.z),end=waypoints?worldFromRoom(waypoints[0].position,home,height):[home.x,ground+4.70,home.z+8.32],look=waypoints?worldFromRoom(waypoints[0].target,home,height):[home.x,ground+2.30,home.z-2.58],u=clamp(t),motion=u*u*(2-u);
 let c1=[mix(start.position[0],home.x,.75),Math.max(ground+31,60,start.position[1]*.66),mix(start.position[2],home.z+45,.75)],c2=[home.x,ground+7.2,home.z+14];
 if(waypoints){waypoints=entryWaypoints(waypoints);let next=worldFromRoom(waypoints[1].position,home,height),r=route(waypoints),d=v(next).sub(v(end)).normalize().multiplyScalar(r.total*r.initialSpeed/(INTERIOR_MS/1000)/(1-settle/2)*GATE_SCALE*(EXTERIOR_MS/1000)/3);c2=arr(v(end).sub(d))}
 let position=start.position.map((a,i)=>bezier(a,c1[i],c2[i],end[i],motion));
 const q=orientation({position:start.position,target:start.target}).slerp(orientation({position:end,target:look}),smooth(u)),dir=new T.Vector3(0,0,-1).applyQuaternion(q),target=arr(v(position).addScaledVector(dir,5));
 return {position,target,fov:mix(43,wideFov,smooth((u-.18)/.82)),door:smooth((u-.03)/.48)};
}
export function hangarPhase(elapsed){if(elapsed<EXTERIOR_MS)return {phase:'approach',progress:clamp(elapsed/EXTERIOR_MS),veil:0};if(elapsed<TOTAL_MS)return {phase:'interior',progress:clamp((elapsed-EXTERIOR_MS)/INTERIOR_MS),veil:0};return {phase:'hall',progress:1,veil:0}}
