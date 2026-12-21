const clamp=(val,low,high)=>Math.max(low,Math.min(high,val));

// The center of the play area excludes the lower command equipment.
export function trackedCenter(target,scale,width,height,dockTop,bounds){
 const top=Math.min(36,height*.12),bottom=clamp(dockTop,top+Math.min(110,height*.55),height);
 const screenY=(top+bottom)*.5;
 return [
  clamp(target.u,bounds.x+99,bounds.x+bounds.w-99),
  clamp(target.v+(height*.5-screenY)/scale,bounds.y+90,bounds.y+bounds.h-90)
 ];
}

export function trackDuration(from,to,scale,isReduced){
 const distance=Math.hypot(to[0]-from[0],to[1]-from[1])*scale;
 return isReduced||distance<3?0:clamp(600+distance*.40,600,1100);
}

export function trackSample(from,to,start,duration,time){
 const raw=duration<=0?1:clamp((time-start)/duration,0,1);
 const eased=raw<.5?4*raw**3:1-(-2*raw+2)**3/2;
 return {center:raw===1?[...to]:from.map((val,i)=>val+(to[i]-val)*eased),done:raw===1};
}

// Align the action immediately above the building or just below when the
// ceiling is tight; never cover the target if either side can fit.
export function trackedCard({x,y,groundY,width,height,dockTop,cardWidth,cardHeight}){
 const pad=9,gap=14;
 const left=clamp(x-cardWidth*.5,pad,Math.max(pad,width-cardWidth-pad));
 const lastY=Math.max(pad,Math.min(height,dockTop)-cardHeight-pad);
 const above=y-cardHeight-gap,below=groundY+gap;
 const opensBelow=above<pad&&below<=lastY;
 return {left,top:clamp(opensBelow?below:above,pad,lastY),pin:clamp(x-left,gap,Math.max(gap,cardWidth-gap)),opensBelow};
}
