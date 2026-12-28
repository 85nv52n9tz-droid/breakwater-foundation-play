export const VISIT=Object.freeze({eye:1.65,radius:.28,speed:2.38,bounds:[-6.85,-7.75,6.85,7.35],spawn:[0,-7.04,Math.PI*.5,.014]});
export const blocks=[
 // A conservative collision apron for feet; actual artwork and rendered floors are unchanged.
 {id:'charger',box:[-6.76,-5.15,-4.4,-2.55]},
 {id:'payload',box:[4.45,-5.15,6.71,-2.55]},
 {id:'relay',box:[-6.62,2.92,-4.54,5.38]},
 {id:'fab',box:[4.1,2.65,6.85,5.65]},
 {id:'command',box:[-1.545,.43,1.545,1.836]},
];
export const modules=[
 {id:'charger',name:'Cell Charger',at:[-5.58,-3.85,1.3],near:[-3.18,-3.85],type:'Power module',color:'#a9c4a0',caption:'Charge lamps, enclosed cells and their clamp fittings.'},
 {id:'payload',name:'Payload Workshop',at:[5.58,-3.85,1.38],near:[3.18,-3.85],type:'Workshop module',color:'#bca8d0',caption:'Inspect the seated cartridge, inspection glass and violet scanner.'},
 {id:'relay',name:'Signal Relay',at:[-5.58,4.15,1.68],near:[-3.18,4.15],type:'Signal module',color:'#91cad0',caption:'The stacked receiver indicators are part of the workshop’s hardware.'},
 {id:'fab',name:'Salvage Fabricator',at:[5.58,4.15,1.69],near:[3.18,4.15],type:'Fabrication module',color:'#e0bb82',caption:'Look at the short-stroke actuator, tooling and work platform.'},
 {id:'command',name:'Command Desk',at:[0,1.16,1.921],near:[0,-.15],type:'Three-screen console',color:'#a0cdc3',caption:'Inspect the three separate built-in displays. These are the existing reference graphics, not live player data.',screens:[
  {name:'Frontier',at:[-.978,1.263,1.921],description:'The left display shows a route trace and reference points.'},
  {name:'Systems',at:[0,1.38,1.921],description:'The center display shows the four-channel diagnostic diagram.'},
  {name:'Diagnostics',at:[.978,1.263,1.921],description:'The right display shows the waveform.'},
 ]},
];
const T=Math.PI*2;
export const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
export const wrap=x=>((x%T+T+Math.PI)%T)-Math.PI;
export function initial(){const [x,y,yaw,pitch]=VISIT.spawn;return{x,y,yaw,pitch,tread:0,gz:footing(x,y)}}
export function allowed(x,y,r=VISIT.radius,ignore=null){
 const [l,b,h,t]=VISIT.bounds;
 if(x<l+r||x>h-r||y<b+r||y>t-r)return false;
 return blocks.every(o=>o.id===ignore||Math.hypot(x-clamp(x,o.box[0],o.box[2]),y-clamp(y,o.box[1],o.box[3]))>=r);
}
export function footing(x,y){
 const r=Math.hypot(x,y-1);
 if(r<=2.05)return .417;
 if(r<=2.48)return .226;
 if(Math.abs(x)<=1 && y>=-1.47&&y<=-1.05)return .233;
 return 0;
}
export function move(m,forward,right,dt,can=allowed){
 const q=Math.max(1,Math.hypot(forward,right));if(!Number.isFinite(q)||!Number.isFinite(dt))return 0;
 const f=forward/q,r=right/q,yaw=m.yaw,c=Math.cos(yaw),s=Math.sin(yaw);
 const [dx,dy]=[(c*f+s*r)*VISIT.speed,(s*f-c*r)*VISIT.speed];
 let d=clamp(dt,0,.075),len=0;
 while(d>.000001){
  const t=Math.min(.013,d),x=m.x,y=m.y;
  if(can(x+dx*t,y))m.x=x+dx*t;
  if(can(m.x,y+dy*t))m.y=y+dy*t;
  len+=Math.hypot(m.x-x,m.y-y);d-=t;
 }
 m.tread+=len;m.gz=(m.gz??footing(m.x,m.y))+(footing(m.x,m.y)-(m.gz??0))*(1-Math.exp(-clamp(dt,0,.075)*16));return len;
}
export function glance(m,dYaw,dPitch){m.yaw=wrap(m.yaw+dYaw);m.pitch=clamp(m.pitch+dPitch,-1.39,1.39);}
export const toThree=([x,y,z])=>[x,z,-y];
// Full stride ~1.76 metres. Alternating lateral shift once per stride,
 // two grounded heel dips; gait amplitude follows actual permitted speed.
export function gait(activity,travel,dt,reduced=false){
 if(reduced)return 0;
 const step=clamp(dt,0,.075),speed=step?Math.max(0,travel)/step:0;
 const target=clamp(speed/VISIT.speed,0,1);
 const k=1-Math.exp(-step*(target>activity?12:9));
 const n=activity+(target-activity)*k;
 return n<.001?0:n;
}
export function view(m,bob=false,activity=0){
 const gain=bob?clamp(activity,0,1):0,t=(m.tread||0)*(Math.PI*2/1.76);
 const foot=Math.sin(t),heels=(.72*Math.cos(t*2)+.28*Math.cos(t*4+.22));
 const z=VISIT.eye+(m.gz??footing(m.x,m.y))+.023*gain*heels;
 const side=.019*gain*foot,x=m.x+side*Math.sin(m.yaw),y=m.y-side*Math.cos(m.yaw);
 const pitch=m.pitch-.0044*gain*Math.sin(t*2+.52),f=25*Math.cos(pitch);
 return {eye:toThree([x,y,z]),aim:toThree([x+f*Math.cos(m.yaw),y+f*Math.sin(m.yaw),z+25*Math.sin(pitch)]),roll:.0054*gain*foot};
}
export function canSee(m,station){
 const [x,y]=station.at,dx=x-m.x,dy=y-m.y,d=Math.hypot(dx,dy);
 if(d>3.05 || d<.1)return false;
 const heading=(dx*Math.cos(m.yaw)+dy*Math.sin(m.yaw))/d;
 if(heading<.43)return false;
 for(let i=1;i<17;i++){
  const j=i/17;
  if(!allowed(m.x+dx*j,m.y+dy*j,.027,station.id))return false;
 }
 return true;
}
export function select(m){
 return modules.filter(o=>canSee(m,o)).sort((a,b)=>Math.hypot(a.at[0]-m.x,a.at[1]-m.y)-Math.hypot(b.at[0]-m.x,b.at[1]-m.y))[0]??null;
}
