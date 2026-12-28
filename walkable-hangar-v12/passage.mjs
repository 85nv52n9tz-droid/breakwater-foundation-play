// One spatial anchor shared by the old bay-local coordinates and the workshop.
export const HQ_THRESHOLD=8.50,BAY_THRESHOLD=-10.35,BAY_OFFSET=HQ_THRESHOLD-BAY_THRESHOLD;
export const ENTRY=HQ_THRESHOLD,BAY_START=BAY_THRESHOLD,BAY_RETURN=BAY_THRESHOLD-.065;
export function across(y,room){return y+(room==='bay'?-BAY_OFFSET:BAY_OFFSET);}
const cap=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
const damp=(x,y,dt)=>x+(y-x)*(1-Math.exp(-dt*7.8));
export const BAY_GATES=[{id:'shield',name:'March 1 service',at:[5.14,-4.45,2.00],near:[5.41,-5.12],type:'Ship diagnostics',color:'#9bd1cc',caption:'Inspect the craft’s shield housing.'},{id:'hull',name:'March 2 service',at:[5.76,-4.45,2.00],near:[5.65,-5.12],type:'Ship diagnostics',color:'#d2ad7e',caption:'Inspect the hull service card.'},{id:'drive',name:'March 3 service',at:[6.38,-4.45,2.00],near:[5.99,-5.12],type:'Ship diagnostics',color:'#b1bddc',caption:'Inspect the drive unit and local cooling loop.'}];
export const newPassage=()=>({room:'hq',door:0,bayDoor:0,clock:0,cycling:false,visited:false,sealed:false});
// Reversible constant-rate actuator with eased end stops.
function drive(p,open,dt){
 p.stroke=cap((p.stroke??0)+(open?1:-1)*dt/.64);
 p.door=p.bayDoor=p.stroke**3*(10+p.stroke*(-15+6*p.stroke));
}
export function passage(p,m,dt,ready=true,elapsed=dt){
 dt=cap(dt,0,.075);
 if(p.cycling)p.clock+=Math.max(0,elapsed);
 if(p.room==='hq'){
  const close=m.y>5.25&&Math.abs(m.x)<2.3;
  drive(p,close&&ready,dt);
  if(ready&&m.y>ENTRY&&Math.abs(m.x)<2.08&&portalClear(m.x,p.door)){
   p.room='bay';p.bayDoor=1;
   if(!p.visited){p.visited=true;p.cycling=true;p.clock=0;}
   return 'bay';
  }
 }else{
  // The same HQ door stays open until the player has cleared the threshold.
  if(m.y>BAY_THRESHOLD+.65)p.sealed=true;
  const near=m.y<BAY_THRESHOLD+3.22&&Math.abs(m.x)<2.98;
  drive(p,!p.sealed||near,dt);
  p.door=p.bayDoor;
  if(m.y<BAY_RETURN&&Math.abs(m.x)<2.08&&portalClear(m.x,p.bayDoor)){
   p.room='hq';p.door=1;return 'hq';
  }
 }
 return null;
}
export function hqCorridorAllowed(x,y,door){
 if(y>7.02)return Math.abs(x)<2.08&&y<HQ_THRESHOLD+.22&&(y<HQ_THRESHOLD-1.36||portalClear(x,door));
 return null;
}
const portalClear=(x,open)=>open===1&&Math.abs(x)<2.04;
export function bayAllowed(x,y,door){
 if(Math.abs(x)>6.66||y>8.70||y<-10.86)return false;
 if(y<BAY_THRESHOLD+1.32&&!portalClear(x,door))return false;
 if(y>-7.86&&y< -4.11&&Math.abs(Math.abs(x-5.76)-1.05)<.255)return false;
 // Never walk onto a landing/rotating platform or clip the front workstations.
 if(Math.hypot(x,y+.2)<5.38)return false;
 if(y>=-4.55&&y<=-3.96&&x>4.48)return false;
 if((x<-4.48&&y<-8.13)||(x>4.45&&y<-8.6))return false;
 return true;
}
export const stair={x:5.76,w:2.02,start:-7.8,len:2.25,count:9,rise:1.08,deckEnd:-4.23};
export function bayFooting(x,y){
 const q=stair;
 if(Math.abs(x-q.x)>q.w*.5-.04||y<q.start||y>q.deckEnd)return 0;
 return q.rise*cap(Math.ceil((y-q.start)/q.len*q.count)/q.count);
}
export function bayMove(m,f,r,dt,door,speed=2.38){
 const norm=Math.max(1,Math.hypot(f,r)),c=Math.cos(m.yaw),s=Math.sin(m.yaw);
 const vx=(c*f+s*r)*speed/norm,vy=(s*f-c*r)*speed/norm;
 let left=cap(dt,0,.075),dist=0;
 function pass(a,b){
  if(!bayAllowed(a,b,door))return false;
  return Math.abs(bayFooting(a,b)-bayFooting(m.x,m.y))<.145;
 }
 while(left>1e-5){
  const t=Math.min(left,.012),x=m.x,y=m.y;
  if(pass(x+vx*t,y))m.x=x+vx*t;
  if(pass(m.x,y+vy*t))m.y=y+vy*t;
  dist+=Math.hypot(m.x-x,m.y-y);left-=t;
 }
 m.tread+=dist;m.gz=damp(m.gz,bayFooting(m.x,m.y),Math.max(0,dt)*1.9);return dist;
}
export function bayCanInspect(m,n){
 if(m.gz<.82)return false;
 const x=n.at[0]-m.x,y=n.at[1]-m.y,d=Math.hypot(x,y),align=(x*Math.cos(m.yaw)+y*Math.sin(m.yaw))/Math.max(d,.01);
 return d<1.32&&d>.19&&align>.34;
}
export function baySelect(m){
 return BAY_GATES.filter(n=>bayCanInspect(m,n)).map(n=>{const x=n.at[0]-m.x,y=n.at[1]-m.y,d=Math.hypot(x,y),align=(x*Math.cos(m.yaw)+y*Math.sin(m.yaw))/Math.max(d,.01);return {n,d,align}}).sort((a,b)=>(b.align-a.align)||a.d-b.d)[0]?.n??null;
}
export function poseFrame(seconds){
 const f=Math.max(0,seconds)*30;
 return f<257?f:257+(f-257)%300;
}
