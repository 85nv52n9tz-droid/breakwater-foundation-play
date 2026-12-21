const D=Math.PI/4;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const cubic=t=>t*t*(3-2*t);
export function poseWeights(heading,roll,degrees){
 const yaw=heading/D,h=Math.floor(yaw),f=cubic(yaw-h),rows=degrees.map((v,i)=>({v,i})).sort((a,b)=>a.v-b.v);
 const value=clamp(roll,rows[0].v,rows.at(-1).v);
 const a=rows.findLast(x=>x.v<=value)??rows[0],b=rows.find(x=>x.v>=value)??rows.at(-1),g=a===b?0:cubic((value-a.v)/(b.v-a.v));
 return [[h,1-f],[h+1,f]].flatMap(([n,p])=>[[a.i,1-g],[b.i,g]].map(([row,q])=>({
  frame:((n%8)+8)%8,row,amount:p*q,residual:heading-n*D
 }))).filter(p=>p.amount>.000001);
}
export function paintPose(ctx,canvas,im,art,manifest,heading,roll,exhaust=0){
 const sw=manifest.frameWidth,sh=manifest.frameHeight;
 if(canvas.width!==sw||canvas.height!==sh){canvas.width=sw;canvas.height=sh;}
 ctx.clearRect(0,0,sw,sh);
 const weights=poseWeights(heading,roll,manifest.rollDegrees??[0]);
 const main=weights.reduce((a,b)=>a.amount>=b.amount?a:b),discrete=heading-main.residual;
 if(exhaust>.01){
  ctx.save();ctx.translate(sw/2,sh/2);ctx.rotate(main.residual);ctx.translate(-sw/2,-sh/2);
  ctx.globalAlpha=exhaust;
  const ux=Math.cos(discrete),uy=Math.sin(discrete),run=sw*.073;
  for(const [px,py] of Object.values(art.portsByRow?.[main.row]?.[main.frame]??art.ports?.[main.frame]??{rear:[-ux*.18,-uy*.18]})){
   const x=sw*(px+.5),y=sh*(py+.5),g=ctx.createLinearGradient(x,y,x-ux*run,y-uy*run);
   g.addColorStop(0,'#ffe5a7aa');g.addColorStop(1,'#a3dacf00');
   ctx.strokeStyle=g;ctx.lineWidth=Math.max(1,sw*.014);ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-ux*run,y-uy*run);ctx.stroke();
  }
  ctx.restore();
 }
 ctx.save();ctx.globalCompositeOperation='lighter';
 for(const p of weights){
  ctx.save();ctx.globalAlpha=p.amount;ctx.translate(sw/2,sh/2);ctx.rotate(p.residual);
  ctx.drawImage(im,p.frame*sw,p.row*sh,sw,sh,-sw/2,-sh/2,sw,sh);ctx.restore();
 }
 ctx.restore();
}
