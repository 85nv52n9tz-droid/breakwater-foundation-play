const left=52,top=86,width=16,height=42,frontSlope=.32042287;
const F={motion:[1,9,72],motionhd:[2,8,48],motionxl:[3,6,32],static:[1,12,12]};
const clamp=n=>Math.min(1,Math.max(0,n));
export const heartSegments=ratio=>Array.from({length:8},(_,row)=>clamp(8*clamp(ratio)-row));
export function heartFrontURL(key,kind){return 'heart-front-'+key+'-'+kind+'.webp';}
export function drawHeartFront(ctx,key,frame,ratio,x,y,pix,{dark,green}){
 if(!F[key]||!green||!Number.isFinite(ratio)||!(pix>0))return;
 const [scale,cols,count]=F[key], f=Math.min(count-1,Math.max(0,frame|0)),w=width*scale,h=height*scale;
 const sx=f%cols*w,sy=Math.floor(f/cols)*h,k=pix/160,dx=x+left*k,dy=y+top*k;
 const paint=img=>ctx.drawImage(img,sx,sy,w,h,dx,dy,width*k,height*k);
 if(dark)paint(dark);
 if(ratio>=1){paint(green);return;}
 if(ratio<=0)return;
 // The original emitters are horizontal along the front mesh, foreshortened in
 // isometric screen space. Keep each section attached to that real glass slot.
 const xx0=x+left*k,xx1=x+(left+width)*k;
 for(const [row,opacity] of heartSegments(ratio).entries()){
  if(!(opacity>0))break;
  const center=123.021-4.62777*row;
  const y0=y+(center+frontSlope*(left-59.63))*k;
  const y1=y+(center+frontSlope*(left+width-59.63))*k;
  const half=2.315*k;
  ctx.save();ctx.beginPath();ctx.moveTo(xx0,y0-half);ctx.lineTo(xx1,y1-half);
  ctx.lineTo(xx1,y1+half);ctx.lineTo(xx0,y0+half);ctx.closePath();ctx.clip();
  ctx.globalAlpha*=opacity;paint(green);ctx.restore();
 }
}

// Exact end comes from progression; use wall time so refresh preserves this readout.
export function heartFrontState({hp,offline,engaging,reboot,now,reduced=false}){
 if(offline){
  if(!reboot||!(reboot.duration>0)||!Number.isFinite(now))return {color:'dark',ratio:0};
  const age=now-(reboot.end-reboot.duration);
  if(age<0||now>=reboot.end)return {color:'dark',ratio:0};
  const fade=Math.min(550,reboot.duration*.10);
  if(age<fade)return reduced?{color:'dark',ratio:0}:{color:'fade',ratio:(1-age/fade)/8};
  const u=clamp((age-fade)/Math.max(1,reboot.duration-fade));
  const level=clamp(u**1.38/.975);
  return {color:'red',ratio:reduced?Math.floor(level*8)/8:level};
 }
 return hp!=null&&(engaging||hp<1)?{color:'green',ratio:hp}:{color:'stock',ratio:1};
}

// Visual-only idle. This does not affect the health drain, reboot duration,
// return fire, or camera. Keep wounded machinery from slowing to a crawl.
export const HEART_IDLE_RATE=2;
export const heartIdleSpeed=(hp,reduced=false)=>{
 const ratio=Number.isFinite(hp)?clamp(hp):1;
 return (.9+.1*ratio)*(reduced?.72:1);
};

// The authored 3× sheet has 32 unevenly sampled poses. Use it only for the
// stationary offline state; the 2×/48 and 1×/72 sheets are more evenly sampled.
export function heartAllowsXL(isHeart,offline){return !isHeart||!!offline;}

// Pure visual timekeeper: accumulate at the previous speed so a health
// change never jumps an atlas frame. Resume a restored Heart from phase zero,
// matching the shutter pose at the end of the separate reboot readout.
export function makeHeartMotion(){
 const clocks=new Map();
 return function phase(id,t,ratio,offline,reduced,rate,period,offset=0){
  let c=clocks.get(id);
  if(offline){
   if(!c?.offline)clocks.set(id,{t,q:0,s:0,offline:true});
   return 0;
  }
  const speed=heartIdleSpeed(ratio,reduced);
  if(!c||c.offline||t<c.t){
   const start=c?.offline?0:(reduced?0:t*.001*rate)+offset;
   c={t,q:((start%period)+period)%period,s:speed,offline:false};
   clocks.set(id,c);
  }
  c.q=(c.q+(t-c.t)*.001*rate*c.s)%period;
  c.t=t;c.s=speed;
  return c.q/period;
 };
}
