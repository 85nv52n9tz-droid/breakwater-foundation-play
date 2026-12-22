export const WALK=Object.freeze({
 minX:-18.4,maxX:19.65,minY:-16,maxY:15.65,eye:1.65,radius:.31,speed:3.35,
 spawn:Object.freeze([-12.90,-13.62,.31,.76,.28]),
 obstacles:Object.freeze([
  [-11.565,-10.16,11.565,10.16], // multi-layer Heart plinth
  [-17.9,-8.9,-13.9,-3.1], // landed Redwing fuselage
  [13.24,-15.7,22.76,-6.9], // Power Node east on the lower front corner
  [19.52,-2.68,29.1,6.26], // pedestal behind uplink footing
 ]),
});
export const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
const tau=2*Math.PI;
const wrap=a=>((a%tau+tau+Math.PI)%tau)-Math.PI;
export function permitted(x,y){
 const c=WALK,r=c.radius;
 if(x<c.minX+r||x>c.maxX-r||y<c.minY+r||y>c.maxY-r)return false;
 for(const [x0,y0,x1,y1] of c.obstacles){
  const xx=clamp(x,x0,x1)-x,yy=clamp(y,y0,y1)-y;
  if(xx*xx+yy*yy<r*r)return false;
 }
 return true;
}
export function deck(local,x,y){
 if(!local?.data)return .345;
 const {x0,y0,step,w,h,data}=local;
 let xx=clamp((x-x0)/step,0,w-1.001),yy=clamp((y-y0)/step,0,h-1.001);
 const ix=Math.floor(xx),iy=Math.floor(yy),u=xx-ix,v=yy-iy,i=iy*w+ix;
 const z0=data[i]*(1-u)+data[i+1]*u,z1=data[i+w]*(1-u)+data[i+w+1]*u;
 return (z0*(1-v)+z1*v)*.001;
}
export function initial(heightMap){
 const [x,y,,yaw,pitch]=WALK.spawn;
 return {x,y,ground:deck(heightMap,x,y),yaw,pitch,tread:0};
}
export function glance(m,dyaw,dpitch){
 m.yaw=wrap(m.yaw+dyaw);m.pitch=clamp(m.pitch+dpitch,-1.43,1.43);
 return m;
}
export function step(m,forward,right,t,hm){
 const mag=Math.hypot(forward,right); if(!Number.isFinite(mag)||!Number.isFinite(t))return 0;
 const f=forward/Math.max(1,mag),r=right/Math.max(1,mag);
 const dx=(f*Math.cos(m.yaw)+r*Math.sin(m.yaw))*WALK.speed,dy=(f*Math.sin(m.yaw)-r*Math.cos(m.yaw))*WALK.speed;
 let dt=clamp(t,0,.075),walked=0;
 while(dt>1e-6){
  const q=Math.min(dt,.0125),x=m.x,y=m.y,xx=x+dx*q,yy=y+dy*q;
  if(permitted(xx,m.y))m.x=xx;
  if(permitted(m.x,yy))m.y=yy;
  walked+=Math.hypot(m.x-x,m.y-y);dt-=q;
 }
 m.tread+=walked;
 const goal=deck(hm,m.x,m.y);m.ground+=(goal-m.ground)*(1-Math.exp(-t*14));
 return walked;
}
export function gaitOffset(tread,activity){
 const weight=clamp(activity,0,1), phase=tread*Math.PI/.76;
 // Left/right full stride every 1.52m; soft compression twice per stride.
 return {sway:Math.sin(phase)*.033*weight,
   rise:(Math.cos(2*phase-.26)*.018+Math.cos(phase)*.005)*weight,
   nod:Math.sin(2*phase+.30)*.006*weight};
}
export function pose(m,bob=false,activity=0){
 const {sway,rise,nod}=bob?gaitOffset(m.tread,activity):{sway:0,rise:0,nod:0};
 const h=m.ground+WALK.eye+rise,pitch=m.pitch+nod;
 const x=m.x+Math.sin(m.yaw)*sway,y=m.y-Math.cos(m.yaw)*sway;
 const eye=[x,y,h],cp=Math.cos(pitch);
 return {eye,aim:[x+30*Math.cos(m.yaw)*cp,y+30*Math.sin(m.yaw)*cp,h+30*Math.sin(pitch)]};
}
