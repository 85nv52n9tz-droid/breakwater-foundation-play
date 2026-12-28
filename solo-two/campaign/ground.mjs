import {route} from './starter-route.mjs';
export const groundActorId=route.id, groundDuration=41.75, departureTime=69, groundEndFraction=.9520138260386034;
const cum=[0];for(let i=1;i<route.points.length;i++)cum.push(cum.at(-1)+Math.hypot(route.points[i][0]-route.points[i-1][0],route.points[i][1]-route.points[i-1][1]));
export const routeLength=cum.at(-1);
const clamp=x=>Math.max(0,Math.min(1,x));
export function groundProgress(t){let u=clamp(t/groundDuration),a=.16,v=1/(1-a),r=x=>v*a*(x**3-.5*x**4);return groundEndFraction*(u<a?r(u/a):u>1-a?1-r((1-u)/a):v*(u-a/2))}
export function groundPoint(f){let d=clamp(f)*routeLength,i=1;while(i<cum.length-1&&cum[i]<d)i++;let t=(d-cum[i-1])/(cum[i]-cum[i-1]||1),a=route.points[i-1],b=route.points[i];return {x:a[0]+t*(b[0]-a[0]),z:a[1]+t*(b[1]-a[1])}}
export function trailFor(f){let d=clamp(f)*routeLength,pts=route.points.filter((_,i)=>cum[i]<d);let p=groundPoint(f);return [...pts,[p.x,p.z]]}
export const groundSite={x:491,z:1223,id:'south-recovery-gather'};
