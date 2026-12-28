// Real civilian greeting, only within existing utility visual reveal. No
// gameplay, scout state, reward or flight timing changes.
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),smooth=v=>{v=clamp(v);return v*v*(3-2*v)},smoother=v=>{v=clamp(v);return v*v*v*(v*(v*6-15)+10)},mix=(a,b,t)=>a+(b-a)*t;
export const GREETING={walkStart:.42,walkEnd:2.52,greetEnd:4.62,hideAt:5.8,cameraIn:2.0,cameraOut:1.55};
export function greetingPose(state,plan,height,profile){
 if(!state?.started||state.buildStart==null||!plan)return null;
 let t=state.phase==='building'?state.buildTime:state.phase==='revealed'?5.8+state.idleTime:0;
 if(t<0||t>=5.8+GREETING.cameraOut)return null;
 let {walkStart,walkEnd,greetEnd,hideAt,cameraIn,cameraOut}=GREETING;
 let p=smooth((t-walkStart)/(walkEnd-walkStart)),x=mix(plan.start[0],plan.end[0],p),z=mix(plan.start[1],plan.end[1],p),y=height(x,z);
 let active=t>=walkStart&&t<hideAt+cameraOut*.90,clip=t<walkEnd?'Walk':t<greetEnd?'Greet':'Idle',clipTime=clip==='Walk'?t-walkStart:clip==='Greet'?t-walkEnd:t-greetEnd;
 // Short eye-level dolly and gentle shift in framing as worker settles.
 let close=smoother((t-1.1)/2.15),eye=plan.cameraNear??plan.camera,far=plan.cameraFar??plan.camera;
 let camera=far.map((v,i)=>mix(v,eye[i],close)),headHeight=profile?.height??1.76;
 let baseHeading=Math.atan2(plan.end[0]-plan.start[0],plan.end[1]-plan.start[1]),face=Math.atan2(camera[0]-x,camera[2]-z),delta=Math.atan2(Math.sin(face-baseHeading),Math.cos(face-baseHeading)),heading=baseHeading+delta*smooth((t-walkEnd+.12)/.55);
 // Frame head and upper body slightly above centre, still show actual utility
 // entrance behind. Subtle target follow never turns into an orbit jump.
 let gestureFraming=.20*smooth((t-walkEnd)/.45)*(1-smooth((t-greetEnd)/.45)),target=[x+gestureFraming,y+headHeight*.74,z],weight=t<cameraIn?smoother(t/cameraIn):t<=hideAt?1:1-smoother((t-hideAt)/cameraOut),walkEndCycles=(plan.walkLength??1.8)/(profile?.strideMetres??.88);
 return {t,active,clip,clipTime:Math.max(0,clipTime),position:[x,y,z],heading,weight,camera,target,greeting:t>=walkEnd&&t<hideAt,gaitTime:p*walkEndCycles,walkEndCycles,greetDuration:greetEnd-walkEnd};
}
export function blendGreetingCamera(base,shot){
 if(!shot||shot.weight<=0)return base;let w=shot.weight,vec=(a,b)=>a.map((v,i)=>mix(v,b[i],w));
 let position=vec(base.position,shot.camera),target=vec(base.target,shot.target),dist=Math.hypot(...position.map((p,i)=>p-target[i]));return {...base,position,target,dist,near:mix(base.near,.055,w),far:base.far};
}
export function greetingMessage(state,flight,story,shot,fallback,now,profile){
 if(!story)return '';
 if(shot?.greeting)return profile?.line??(Array.isArray(story.scouting)?story.scouting[0]:story.scouting??story.revealed??'');
 if(state.phase==='scouting'||state.phase==='building')return '';
 return fallback(state,flight,story,now);
}
