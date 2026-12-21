// Approved Version B is a visual renderer only. The grid-surge engine still owns timings.
import {createBlackout} from './blackout-surge.mjs?rev=gentle-wake-1';
import {drawGridSurge} from './grid-surge.mjs?rev=gentle-wake-1';

export function makeSurgeVisual({create=createBlackout,legacy=drawGridSurge}={}){
 let effect, tried=false;
 return function paint(ctx,frame,view,reduced=false){
  if(!frame||!['incoming','impact'].includes(frame.phase)||!view.hqEnvelope)
   return legacy(ctx,frame,view,reduced);
  if(!tried){
   tried=true;
   try{effect=create();}catch{effect=null;}
  }
  if(!effect)return legacy(ctx,frame,view,reduced);
  const sourceRoof=Number.isFinite(view.sourceRoof)?view.sourceRoof:(frame.source?.height??15)*.70;
  const scan=view.paintHQScan&&view.screenTransform?(worldCtx,worldY,opacity)=>{
   const y=(worldY-view.center[1])*view.scale+view.h/2;
   worldCtx.save();
   try{
    worldCtx.setTransform(...view.screenTransform);
    view.paintHQScan(y,opacity);
   }finally{worldCtx.restore();}
  }:undefined;
  return effect.draw(ctx,frame,{...view,sourceRoof,paintHQScan:scan},reduced);
 };
}
