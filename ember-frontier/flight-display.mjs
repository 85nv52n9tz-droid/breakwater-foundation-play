// Visual scale only: don't alter the flight-core pose or camera projection.
const smooth=(x)=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x);};
export function flightVisualScale(zoom,plan,pose){
 if(!pose?.visible||pose.inside||!pose.path||!(zoom<6.25))return 1;
 const dock=plan.anchors?.dock;
 if(!dock||!Number.isFinite(pose.rampDistance))return 1;
 // Protect the longest existing approach/door fade as well as the alternate
 // skin's 36-unit bay art fit. The spatial check also covers home holding loops.
 const clearance=Math.max(36,(plan.cabin??0)+31);
 const away=Math.min(pose.rampDistance,Math.hypot(pose.p[0]-dock[0],pose.p[1]-dock[1]));
 const open=smooth((away-clearance)/22);
 const zoomOut=1-smooth((zoom-4.1)/(6.25-4.1));
 const base=1+.19*zoomOut*open;
 // Legibility just after zooming back from close-up; no extra size in overview.
 const middle=smooth((zoom-2.15)/1.45)*(1-smooth((zoom-5.35)/.9));
 return base*(1+.055*middle*open);
}

// Keep dock/door scale exact; slightly larger player silhouettes only above clear airspace.
export function playerAirframeScale(plan,pose){
 if(!pose?.visible||pose.inside||!pose.path||!Number.isFinite(pose.rampDistance)||!plan.anchors?.dock)return 1;
 const d=Math.min(pose.rampDistance,Math.hypot(pose.p[0]-plan.anchors.dock[0],pose.p[1]-plan.anchors.dock[1]));
 return 1+.12*smooth((d-Math.max(36,(plan.cabin??0)+31))/22);
}
