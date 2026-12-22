import {pulseTrace,chaseTrace,drawHeartFilament,heartFrontFlanks,heartFlankTrace} from './heart-pulse-visual.mjs?rev=heart-flanks-readability-2';
import {drawGridSurge} from './grid-surge.mjs?rev=14';
import {volleyAt,nodeVolleyAt,NODE_VOLLEY_MS,SHOT_MS,isTailHit,TAIL_DELAY_MS} from './ship-combat.mjs?rev=tail-chase-1-node-retaliation-1';
export function drawCombatSurge(ctx,{source,ship,age,limit,scale,w,h,reduced=false,shield=true,textures,volleyMs,onImpact,fanShot=false,dir=[1,0],shipSize=20,tailDamage=0,orbitSample}){
 if(fanShot&&volleyMs===5000){
  const flanks=heartFrontFlanks(age,limit);
  if(flanks.length){
   const path=pulseTrace(source,ship,dir,scale,1);
   for(const {side,progress,flash} of flanks){
    const flank=heartFlankTrace(path,scale,side);
    drawHeartFilament(ctx,flank,progress,scale,false,reduced,.83,flash>0?.9*flash:.95);
    if(flash>0){
     const [x,y]=flank.point(1),r=Math.max(4,Math.min(11,scale*3))*(1.1-flash*.42);
     ctx.save();ctx.translate(x,y);ctx.globalAlpha=flash*.8;
     ctx.strokeStyle='#a3eaff';ctx.lineWidth=1;ctx.beginPath();
     ctx.moveTo(-r,1);ctx.lineTo(-r*.3,-r*.7);ctx.lineTo(0,1);
     ctx.lineTo(r*.32,-r*.35);ctx.lineTo(r,0);ctx.stroke();ctx.restore();
    }
   }
  }
  const cutoff=isTailHit(limit,{tailDamage,volleyMs})?Math.floor(limit/volleyMs)*volleyMs:limit;
  for(const follow of [false,true]){
   const delay=follow?TAIL_DELAY_MS:0;
   if(follow&&!tailDamage)continue;
   if(follow&&(age<delay||age>limit))continue;
   const local=age-delay,end=follow?Math.floor(limit/volleyMs)*volleyMs:cutoff;
   const visualMs=follow?2240:1560;
   const cue=local>end+400?null:volleyAt(local,end,volleyMs,visualMs);if(!cue)continue;
   if(follow&&(cue.impact==null?Math.min(end,Math.ceil((local+1)/volleyMs)*volleyMs):local-cue.impact)+delay>limit+.001)continue;
   const parity=Math.max(1,Math.round(local/volleyMs))%2?1:-1;
   const path=follow?chaseTrace(source,ship,dir,scale,-parity,Math.max(4,shipSize*.19),orbitSample):pulseTrace(source,ship,dir,scale,parity);
   if(cue.progress!=null)drawHeartFilament(ctx,path,cue.progress,scale,follow,reduced,limit>=5000&&local<5000?1.15:1);
   else if(cue.impact!=null){
    if(onImpact)onImpact(cue.impact,path.end,follow);
    else paintVolleyImpact(ctx,{source,ship:path.end,impact:cue.impact,scale:follow?scale*.83:scale,reduced,shield:follow?false:shield,tailShot:follow});
   }
  }
  return;
 }
 const cue=volleyMs===NODE_VOLLEY_MS?nodeVolleyAt(age,limit):volleyAt(age,limit,volleyMs);if(!cue)return;
 const [x,y]=ship,[sx,sy]=source,length=Math.hypot(x-sx,y-sy);
 if(Math.max(x,sx)<-28||Math.min(x,sx)>w+28||Math.max(y,sy)<-28||Math.min(y,sy)>h+28)return;
 if(cue.progress!=null&&length>3){
  const path={length,point(t){const u=Math.max(0,Math.min(1,t)),k=u*u*(3-2*u);return [sx+(x-sx)*k,sy+(y-sy)*u-Math.min(18,length*.31)*Math.sin(Math.PI*u)];}};
  drawGridSurge(ctx,{path,phase:'incoming',progress:cue.progress,start:0,arrival:SHOT_MS,tier:1},{scale,w,h,compact:true,textures},reduced);return;
 }
 if(cue.impact==null)return;
 if(onImpact){onImpact(cue.impact);return;}
 paintVolleyImpact(ctx,{source,ship,impact:cue.impact,scale,reduced,shield});
}
export function paintVolleyImpact(ctx,{source,ship,impact,scale,reduced=false,shield=true,tailShot=false}){
 const [x,y]=ship,[sx,sy]=source;
 const z=impact/400,fade=(1-z)**1.7,r=Math.max(5,Math.min(18,scale*5))*(.45+.95*z);
 ctx.save();ctx.translate(x,y);ctx.globalCompositeOperation='lighter';ctx.globalAlpha=fade;
 const fill=ctx.createRadialGradient(0,0,0,0,0,r*1.85);
 fill.addColorStop(0,tailShot?'#fff3ed':shield?'#e8faff':'#fff6dc');fill.addColorStop(.34,tailShot?'#ff4458bf':shield?'#68bfffba':'#ff9b54b7');fill.addColorStop(1,tailShot?'#a9132d00':'#2f70ff00');
 ctx.fillStyle=fill;ctx.fillRect(-2*r,-2*r,4*r,4*r);ctx.lineCap='round';
 for(let i=0;i<(reduced?4:9);i++){
  const a=i*2.399+Math.atan2(y-sy,x-sx),l=r*(.4+(i%5)*.19);
  ctx.strokeStyle=tailShot?(i%4===0?'#ffd0b7':'#ff5868'):(i%4===0?'#ff9daa':shield?'#acdcff':'#ffc99a');ctx.lineWidth=.85;
  ctx.beginPath();ctx.moveTo(Math.cos(a)*l*.28,Math.sin(a)*l*.28);
  ctx.lineTo(Math.cos(a+.27)*l*.7,Math.sin(a+.27)*l*.7);ctx.lineTo(Math.cos(a)*l*1.12,Math.sin(a)*l*1.12);ctx.stroke();
 }
 ctx.restore();
}
