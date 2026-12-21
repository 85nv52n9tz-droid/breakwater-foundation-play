const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
export function chooseBuildingDetail(nativeDemand,previous,pinching,ready){
 if(pinching)return previous??(ready&&nativeDemand>=125);
 if(previous)return ready&&nativeDemand>=91;
 return ready&&nativeDemand>=125;
}
export function cameraZoom(center,scale,next,pivot,width,height,bounds){
 const n=clamp(next,.175,7.2), [sx,sy]=pivot;
 return {scale:n,center:[
  clamp(center[0]+(sx-width/2)*(1/scale-1/n),bounds.x+99,bounds.x+bounds.w-99),
  clamp(center[1]+(sy-height/2)*(1/scale-1/n),bounds.y+90,bounds.y+bounds.h-90)
 ]};
}
export function shipCameraCenter(pose){
 return [pose.p[0],pose.p[1]-(pose.altitude??0)];
}
export function pinchIntent(previous,next,{translation=2.4,span=2.8,ratio=.012}={}){
 if(!previous?.d||!next?.d)return false;
 return Math.hypot(next.x-previous.x,next.y-previous.y)>=translation||
  Math.abs(next.d-previous.d)>=Math.max(span,previous.d*ratio);
}

// Backing resolution depends on the viewport, not the live camera scale.
export function stableMapRatio(fullWidth,fullHeight,mobile,dpr){
 return Math.min(mobile?3:2,dpr||1,Math.sqrt((mobile?3.24e6:2.66e6)/(fullWidth*fullHeight)));
}
export function pinchCamera(anchor,startScale,startSpan,next,width,height,bounds){
 const s=clamp(startScale*next.d/startSpan,.175,7.2);
 return {scale:s,center:[clamp(anchor[0]-(next.x-width/2)/s,bounds.x+99,bounds.x+bounds.w-99),clamp(anchor[1]-(next.y-height/2)/s,bounds.y+90,bounds.y+bounds.h-90)]};
}

// Reuse a raster only for translation. Rescaling already-filtered sprites
// and terrain in CSS uses different sampling from a fresh canvas projection,
// making fine edges appear to shift when we swap back during pinch/wheel zoom.
export function reuseCameraScene(previous,next,width,height,apron){
 if(!previous||previous.scale!==next.scale)return null;
 const dx=(previous.x-next.x)*next.scale,dy=(previous.y-next.y)*next.scale;
 if(Math.abs(dx)+Math.abs(dy)<1e-6)return null;
 if(Math.abs(dx)>=apron*.85||Math.abs(dy)>=apron*.85)return null;
 return {dx,dy};
}
