// A visual-only civilian greeting, inside the existing 5.8s utility reveal
// window. This module never changes a site, progress or scout/flight timing.
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),smooth=v=>{v=clamp(v);return v*v*(3-2*v)},mix=(a,b,t)=>a+(b-a)*t;
export const GREETING={walkStart:.65,walkEnd:2.65,greetEnd:4.75,hideAt:5.8,cameraIn:1.55,cameraOut:1.35};
export function greetingPose(state,plan,height){
 if(!state?.started||state.buildStart==null||!plan)return null;
 let t=state.phase==='building'?state.buildTime:state.phase==='revealed'?5.8+state.idleTime:0;
 if(t<0||t>=5.8+GREETING.cameraOut)return null;
 let {walkStart,walkEnd,greetEnd,hideAt,cameraIn,cameraOut}=GREETING;
 let p=smooth((t-walkStart)/(walkEnd-walkStart)),x=mix(plan.start[0],plan.end[0],p),z=mix(plan.start[1],plan.end[1],p),y=height(x,z);
 let active=t>=walkStart&&t<hideAt+cameraOut*.86,clip=t<walkEnd?'Walk':t<greetEnd?'Greet':'Idle',clipTime=clip==='Walk'?t-walkStart:clip==='Greet'?t-walkEnd:t-greetEnd;
 let baseHeading=Math.atan2(plan.end[0]-plan.start[0],plan.end[1]-plan.start[1]),face=Math.atan2(plan.camera[0]-x,plan.camera[2]-z),delta=Math.atan2(Math.sin(face-baseHeading),Math.cos(face-baseHeading)),heading=baseHeading+delta*smooth((t-walkEnd)/.35);
 let weight=t<cameraIn?smooth(t/cameraIn):t<=hideAt?1:1-smooth((t-hideAt)/cameraOut);
 // Slight horizontal follow while walking, with doorway/utility deliberately
 // still in the background of the worker rather than a face-only crop.
 let camera=plan.camera,target=[mix(plan.start[0],plan.end[0],p)*.85+plan.target[0]*.15,y+1.05,mix(plan.start[1],plan.end[1],p)*.85+plan.target[2]*.15];
 return {t,active,clip,clipTime:Math.max(0,clipTime),position:[x,y,z],heading,weight,camera,target,greeting:t>=walkEnd&&t<hideAt};
}
export function blendGreetingCamera(base,shot){
 if(!shot||shot.weight<=0)return base;let w=shot.weight,vec=(a,b)=>a.map((v,i)=>mix(v,b[i],w));
 let position=vec(base.position,shot.camera),target=vec(base.target,shot.target),dist=Math.hypot(...position.map((p,i)=>p-target[i]));return {...base,position,target,dist,near:mix(base.near,.075,w),far:base.far};
}
export function greetingMessage(state,flight,story,shot,fallback,now){
 if(!story)return '';
 if(shot?.greeting)return Array.isArray(story.scouting)?story.scouting[0]:story.scouting??story.revealed??'';
 if(state.phase==='scouting'||state.phase==='building')return '';
 return fallback(state,flight,story,now);
}
