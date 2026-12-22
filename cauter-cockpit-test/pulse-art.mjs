/* Fictional effect artwork only. The encounter owns timing, ammo and damage. */
const cap=(v,l=0,h=1)=>Math.max(l,Math.min(h,v)),S=Math.sin, C=Math.cos, PI=Math.PI;
export function position(t,source,hit) {
 const f=cap(t);
 return [source[0]+(hit[0]-source[0])*f,source[1]+(hit[1]-source[1])*f-16*S(PI*f)];
}
const rgba=(rgb,a)=>'rgba('+rgb+','+cap(a)+')';
function path(ctx,pts){if(pts.length<2)return;ctx.beginPath();ctx.moveTo(...pts[0]);for(let i=1;i<pts.length;i++)ctx.lineTo(...pts[i]);ctx.stroke();}
function ellipse(ctx,x,y,a,b,angle){ctx.beginPath();ctx.ellipse(x,y,Math.max(.3,a),Math.max(.25,b),angle,0,PI*2);}
function lightWake(ctx,u,v,source,hit,id,fade,quiet){
 const p=t=>position(t,source,hit),n=14,k=[];
 for(let i=0;i<=n;i++)k.push(p(v+(u-v)*i/n));
 ctx.lineCap='round';ctx.lineJoin='round';
 ctx.strokeStyle=rgba('41,150,230',.22*fade);ctx.lineWidth=8.4;ctx.shadowColor='#56c6ff';ctx.shadowBlur=quiet?0:6;path(ctx,k);ctx.shadowBlur=0;
 ctx.strokeStyle=rgba('101,207,255',.93*fade);ctx.lineWidth=2.4;path(ctx,k);
 const z=k.slice(7);ctx.strokeStyle=rgba('219,251,255',.93*fade);ctx.lineWidth=1;path(ctx,z);
 // Short, blue split arcs remain narrower than the red wake and taper back to the trunk.
 if(!quiet)for(let f=0;f<3;f++){
  const tk=v+(u-v)*(.30+f*.22),a=p(tk),b=p(Math.min(u,tk+.10)),q=(f%2?1:-1)*(.7+.3*S(id*2+f));
  ctx.strokeStyle=rgba('114,221,255',.49*fade);ctx.lineWidth=.8;
  path(ctx,[a,[a[0]+2.4*q,a[1]-2],[b[0]+4.2*q,b[1]+1.5],[b[0]+.8*q,b[1]-2]]);
 }
 const h=k[n];ctx.fillStyle=rgba('201,247,255',.84*fade);ellipse(ctx,h[0],h[1],2.1,1.7,0);ctx.fill();
}
function heavyWake(ctx,u,v,source,hit,id,fade,quiet){
 const p=t=>position(t,source,hit),h=p(u),t0=p(Math.max(0,u-.015)),bearing=Math.atan2(h[1]-t0[1],h[0]-t0[0]);
 const nx=-S(bearing),ny=C(bearing);ctx.lineCap='round';ctx.lineJoin='round';
 let old=p(v);
 for(let i=1;i<=16;i++){
  const f=i/16,t=v+(u-v)*f,q=p(t),aq=fade*Math.pow(f,.9);
  ctx.strokeStyle=rgba('181,49,35',aq*.20);ctx.lineWidth=12+f*10;path(ctx,[old,q]);
  ctx.strokeStyle=rgba('255,97,66',aq*.57);ctx.lineWidth=2+f*6;path(ctx,[old,q]);
  ctx.strokeStyle=rgba('255,188,134',aq*.71);ctx.lineWidth=1.4+f*2.3;path(ctx,[old,q]);old=q;
 }
 if(!quiet)for(const side of [-1,1]){
  const q=[];
  for(let i=0;i<=13;i++){
   const f=i/13,t=v+(u-v)*f,a=p(t),s=side*(5+3.7*S(f*7+id))*S(PI*f);
   q.push([a[0]+nx*s,a[1]+ny*s]);
  }
  ctx.strokeStyle=rgba('255,133,90',.62*fade);ctx.lineWidth=1.45;path(ctx,q);
 }
 ctx.fillStyle=rgba('221,63,56',.40*fade);ellipse(ctx,h[0],h[1],13,7,bearing);ctx.fill();
 ctx.fillStyle=rgba('255,169,112',.86*fade);ellipse(ctx,h[0],h[1],7.6,3.75,bearing);ctx.fill();
 ctx.fillStyle=rgba('255,224,173',.83*fade);ellipse(ctx,h[0],h[1],3.7,1.9,bearing);ctx.fill();
}
function impact(ctx,x,y,t,heavy,id,quiet){
 const a=cap(t), fade=(1-a)*(1-a), step=1-Math.pow(1-a,2.5),ring=(heavy?8:5)+step*(heavy?49:33);
 const hue=heavy?'255,125,82':'115,206,255',inner=heavy?'255,201,135':'192,242,255';
 ctx.lineCap='round';ctx.lineJoin='round';
 ctx.strokeStyle=rgba(hue,.67*fade);ctx.lineWidth=heavy?3.15:1.8;ellipse(ctx,x,y,ring,ring*.56,.075);ctx.stroke();
 ctx.strokeStyle=rgba(inner,fade*.44);ctx.lineWidth=heavy?1.4:.85;ellipse(ctx,x,y,ring*(heavy?.66:.76),ring*.38,.075);ctx.stroke();
 if(heavy&&a>.11){ctx.strokeStyle=rgba(hue,.41*fade);ctx.lineWidth=1.7;ellipse(ctx,x,y,ring*1.19,ring*.63,.08);ctx.stroke();}
 if(!quiet){
  const n=heavy?12:7;
  for(let i=0;i<n;i++){
   const an=i*2.399963+id*.79, dist=ring*(.39+(i%4)*.18), e=(heavy?16:8)*fade+(i%3)*1.7;
   const xx=x+C(an)*dist, yy=y+S(an)*dist*.56;
   const b=[xx+C(an)*e,yy+S(an)*e*.67],z=[xx+(b[0]-xx)*.51+S(an)*2.2,yy+(b[1]-yy)*.56+C(an)*2.0];
   ctx.strokeStyle=rgba(i%2===0?hue:inner,(.46+(i%3)*.18)*fade);ctx.lineWidth=(i%3)*.32+(heavy?1.2:.82);
   path(ctx,[[xx,yy],z,b]);
  }
 }
 const glow=ctx.createRadialGradient(x,y,0,x,y,(heavy?35:22)*(.52+.48*step));
 glow.addColorStop(0,rgba(inner,(quiet?.21:.48)*fade));glow.addColorStop(.46,rgba(hue,(quiet?.10:.25)*fade));glow.addColorStop(1,rgba(hue,0));
 ctx.fillStyle=glow;ellipse(ctx,x,y,heavy?34:21,heavy?21:13,0);ctx.fill();
}
export function pulseOverlay(ctx,shots,time,source,hit,{reduced=false}={}) {
 ctx.clearRect(0,0,ctx.canvas.width,ctx.canvas.height);
 let glass=0,tone='';
 for(const shot of shots){
  const r=shot.kind==='heavy'; tone=shot.kind;
  ctx.save();
  if(!shot.applied){
   const u=cap((time-shot.start)/(shot.at-shot.start)),v=Math.max(0,u-(r?.35:.29)),fade=cap(u/.08);
   (r?heavyWake:lightWake)(ctx,u,v,source,hit,shot.id,fade,reduced);
   glass=Math.max(glass,r?.14*fade:.063*fade);
  }else{
   const a=cap((time-shot.at)/.58);impact(ctx,hit[0],hit[1],a,r,shot.id,reduced);
   glass=Math.max(glass,(r?.16:.080)*(1-a)*(1-a));
  }
  ctx.restore();
 }
 return {tone,glass:reduced?glass*.56:glass};
}
