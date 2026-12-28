// V12: a free pan translates the camera and its look-at target together on
// a fixed horizontal plane. Only deliberate reframe/zoom changes the datum.
export const FOV=43,TILT=.74,MIN_SPAN=11,MAX_SPAN=1900;
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const datumAt=(height,x,z)=>Math.max(.5,height(x,z));
// V17 calibrated owner reference: at 390×695, exact Meridian geometry
// projects to width .616, horizontal centre .466, vertical centre .394.
export const HOME_FRAMING=Object.freeze({offsetX:1.35,offsetZ:7.8,span:44.55,yaw:0,tilt:TILT});
export function homeFraming(home,height){return {x:home.x+HOME_FRAMING.offsetX,z:home.z+HOME_FRAMING.offsetZ,span:HOME_FRAMING.span,yaw:HOME_FRAMING.yaw,tilt:HOME_FRAMING.tilt,datum:datumAt(height,home.x,home.z)}}

export function setFocus(goal,height,x,z,span){Object.assign(goal,{x,z,span,datum:datumAt(height,x,z)})}
export function setZoom(goal,height,span){goal.span=clamp(span,MIN_SPAN,MAX_SPAN);goal.datum=datumAt(height,goal.x,goal.z)}
export function freezeOrbit(view,goal){goal.span=view.span;goal.datum=view.datum}
export function stepView(view,goal,a,orbitA=a){for(let k of ['x','z','yaw'])view[k]+=(goal[k]-view[k])*a;for(let k of ['span','datum'])view[k]+=(goal[k]-view[k])*orbitA}
function smoothMax(a,b,k=6){let h=Math.max(k-Math.abs(a-b),0)/k;return Math.max(a,b)+h*h*k*.25}
export function cameraPose(view,width,height,terrainMax,sampleHeight=null){
 // At close zoom, lower the pitch smoothly toward street level. This does not
 // replace the scout or normal high-altitude safety frame. Sampling terrain
 // in the exact camera ray keeps it above sampled local land.
 let blend=sampleHeight?clamp((32-view.span)/21,0,1):0;blend=blend*blend*(3-2*blend);
 const tilt=view.tilt*(1-blend)+.32*blend;
 const s=Math.sin(tilt),c=Math.cos(tilt),targetY=view.datum+blend*1.6;
 const nominal=view.span/(2*Math.tan(FOV*Math.PI/360))*height/width;
 // The safe minimum orbit is independent of local terrain: it only depends
 // on explicitly selected zoom/datum and the immutable highest terrain.
 // The smooth max avoids a sharp transition into the close-zoom safety bound.
 let safe=Math.max(0,(terrainMax+5-targetY)/s);
 if(sampleHeight&&view.span<58){
  // Local view, sample corridor height and clamp the actual camera endpoint
  // above ground even when viewing a hillside. Blend away from the global
  // safety distance across the transition, without changing flight curves.
  const localHeight=(d)=>sampleHeight(view.x+Math.sin(view.yaw)*c*d,view.z+Math.cos(view.yaw)*c*d);
  let local=nominal;
  for(let i=0;i<18;i++){let need=Math.max(0,(localHeight(local)+2.4-targetY)/Math.max(.14,s));if(need<=local+.05)break;local=Math.min(terrainMax*3+120,need+1.1);}
  const localBlend=clamp((58-view.span)/22,0,1);safe=safe*(1-localBlend)+Math.max(nominal,local)*localBlend;
 }
 const dist=smoothMax(nominal,safe,2.0);
 return {dist,position:[view.x+Math.sin(view.yaw)*c*dist,targetY+s*dist,view.z+Math.cos(view.yaw)*c*dist],target:[view.x,targetY,view.z],near:Math.max(.12,dist*.008),far:dist+3000};
}
