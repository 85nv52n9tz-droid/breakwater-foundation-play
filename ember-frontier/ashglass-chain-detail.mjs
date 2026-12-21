// Fictional map crane only. No position, timing, compatibility, or save writes.
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const ease=(p,a,b)=>{const t=clamp((p-a)/(b-a));return t*t*(3-2*t);};
const TAU=Math.PI*2;
function stroke(c,ink,w){c.strokeStyle=ink;c.lineWidth=w;c.stroke();}
function disk(c,x,y,r,ink){c.fillStyle=ink;c.beginPath();c.arc(x,y,r,0,TAU);c.fill();}
export function liftRigGeometry(at,s,dy){
 const [x,y]=at,z=y-Math.max(0,dy),top=z-25*s;
 return {x,z,top,beam:[x-8.2*s,x+8.2*s],legs:[-1,1].map(side=>({
  side,shell:[x+side*14*s,z-9*s],hinge:[x+side*7*s,top],overhead:[x+side*7*s,top-120*s],
 }))};
}
export function liftChainMotion(p,s,side,upper=false){
 const lowering=ease(p,.731,.769)*(1-ease(p,.928,.956));
 const unhook=ease(p,.957,.965),tension=ease(p,.962,.979),rise=ease(p,.979,1);
 const pulse=ease(p,.954,.962)*(1-tension);
 return {
  wave:s*(upper?.44:.70)*lowering,
  slack:s*(upper?.56:1.12)*pulse,
  wavefront:clamp((p-.729)/.224),travel:(p-.726)*(upper?6.6:12.8)+side*.045,
  feed:ease(p,.726,.957)*(upper?13.3:5.2)-rise*(upper?34:12),
  release:unhook,rise,retract:rise*64*s,
 };
}
export function liftLinkOffset(t,m,side){
 if(t<=0||t>=1)return 0;
 const envelope=Math.sin(Math.PI*clamp(t))**1.35;
 const head=m.wavefront;
 const wave=Math.sin(TAU*(3.15*t-4.6*m.travel))*.63+Math.exp(-((t-head)**2)*39)*.37;
 return side*envelope*(m.wave*wave+m.slack*(.82+.18*Math.cos(TAU*t)));
}
function trace(c,a,b,s,clip,m,side){
 const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy);if(len<.2)return;
 const tilt=Math.atan2(dy,dx)-Math.PI/2,nx=-dy/len,ny=dx/len;
 const pitch=1.56*s,n=Math.max(1,Math.ceil(len/pitch)),pitchReal=len/n,rich=s>=1.26;
 // One pass per material per plane, so high zoom does not multiply stroke calls.
 const groups=[[],[]];
 const travel=m.feed-Math.floor(m.feed),shift=Math.floor(m.feed);
 for(let i=-1;i<=n;i++){
  const t=(i+.5+travel)/n;if(t<=.012||t>=.987)continue;
  const bend=liftLinkOffset(t,m,side),x=a[0]+dx*t+nx*bend,y=a[1]+dy*t+ny*bend;
  const d1=liftLinkOffset(t+.008,m,side)-liftLinkOffset(t-.008,m,side);
  const z=tilt+Math.atan2(d1,len*.016);
  const plane=(i-shift)&1;
  if(x<-.95*s||x>clip.w+.95*s||y< -1.35*s||y>clip.h+1.35*s)continue;
  groups[plane].push([x,y,z+(plane?-.075:.075)]);
 }
 for(let k=0;k<2;k++){
  if(!groups[k].length)continue;
  const h=Math.min(1.04*s,pitchReal*.70),w=(k?.26:.49)*s;
  function path(first,last){
   c.beginPath();for(const [x,y,r] of groups[k]){
    c.moveTo(x+Math.cos(r)*w*Math.cos(first)-Math.sin(r)*h*Math.sin(first),y+Math.sin(r)*w*Math.cos(first)+Math.cos(r)*h*Math.sin(first));
    c.ellipse(x,y,w,h,r,first,last);
   }
  }
  path(0,TAU);stroke(c,'#1c1d19',Math.max(.64,s*.57));
  stroke(c,k?'#868579':'#afb0a0',Math.max(.42,s*.32));
  if(rich){path(Math.PI*.62,Math.PI*1.49);stroke(c,k?'#bca17d':'#ddd1b6',Math.max(.32,s*.14));
   path(-Math.PI*.37,Math.PI*.54);stroke(c,'#454941',Math.max(.22,s*.095));}
 }
}
function beam(c,g,s){
 const [a,b]=g.beam,y=g.top,th=1.33*s;
 c.fillStyle='#211f1b';c.fillRect(a-.20*s,y-th*.6,b-a+.4*s,th*1.20);
 const col=c.createLinearGradient(0,y-th/2,0,y+th/2);
 col.addColorStop(0,'#bfb29b');col.addColorStop(.29,'#8a806c');col.addColorStop(.62,'#5f5b50');col.addColorStop(1,'#30332d');
 c.fillStyle=col;c.fillRect(a,y-th/2,b-a,th);
 c.fillStyle='#d0b88b';c.fillRect(a+.14*s,y-th*.45,b-a-.28*s,Math.max(.38,.10*s));
 for(const x of [a+.55*s,g.x,b-.55*s]){disk(c,x,y,s*.25,'#2e2b22');if(s>=1.26)disk(c,x-.10*s,y-.10*s,s*.13,'#c2af8e');}
}
function hook(c,[x,y],side,s){
 // Steel main hook, safety latch and restrained brass pin seat. Ends fixed at shell eye.
 c.save();c.translate(x,y);
 c.beginPath();c.ellipse(0,.04*s,1.08*s,.58*s,side*.36,0,TAU);
 stroke(c,'#242521',Math.max(.63,s*.74));stroke(c,'#ada28a',Math.max(.47,s*.39));
 c.beginPath();c.moveTo(-side*.78*s,-1.73*s);c.lineTo(0,-.62*s);c.bezierCurveTo(-side*.91*s,-.34*s,-side*.78*s,.56*s,.04*s,.55*s);c.bezierCurveTo(side*.58*s,.54*s,side*.73*s,.1*s,side*.45*s,-.13*s);
 stroke(c,'#171b16',Math.max(.80,s*.73));stroke(c,'#a49e89',Math.max(.56,s*.46));
 c.beginPath();c.moveTo(0,-.60*s);c.lineTo(side*.51*s,-.12*s);stroke(c,'#d7bf96',Math.max(.37,s*.18));
 disk(c,-side*.12*s,-.47*s,.24*s,'#7b6247');if(s>=1.26)disk(c,-side*.17*s,-.51*s,.095*s,'#e5c592');
 c.restore();
}
export function paintAshglassLift(ctx,at,s,f,q,pass){
 if(!f||!Number.isFinite(s)||s<=0||q.alpha<=.09)return;
 const opacity=q.alpha*ease(f.p,0,.065)*(1-ease(f.p,.992,1));if(opacity<=.004)return;
 const g=liftRigGeometry(at,s,q.dy);
 const ratio=Math.max(.001,ctx.getTransform?.().a||1);
 const clip={w:(ctx.canvas?.width||2048)/ratio,h:(ctx.canvas?.height||2048)/ratio};
 if(g.top>clip.h+120*s||g.z<-2*s||g.x<-20*s||g.x>clip.w+20*s)return;
 ctx.save();ctx.globalAlpha*=opacity;ctx.lineCap='round';ctx.lineJoin='round';
 const isRelease=f.p>.957;
 const lift=liftChainMotion(f.p,s,1);
 const upVec=v=>[v[0],v[1]-lift.retract];
 if(pass==='back'){
  for(const a of g.legs) trace(ctx,a.overhead,upVec(a.hinge),s,clip,liftChainMotion(f.p,s,a.side,true),a.side);
 }else{
  for(const a of g.legs){
   const m=liftChainMotion(f.p,s,a.side);
   const pin=isRelease?[a.shell[0],a.shell[1]-m.release*.65*s-m.retract]:a.shell;
   trace(ctx,upVec(a.hinge),pin,s,clip,m,a.side);hook(ctx,pin,a.side,s);
  }
  beam(ctx,{...g,top:g.top-lift.retract},s);
 }
 ctx.restore();
}
