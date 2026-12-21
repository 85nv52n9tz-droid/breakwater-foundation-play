// Visual only: prelit volume sprites, a softly evolving electrical field and terrain dust.
const cap=x=>Math.max(0,Math.min(1,x)),TAU=2*Math.PI;
const smooth=x=>{x=cap(x);return x*x*(3-2*x);};
const frac=x=>x-Math.floor(x);
const hash=(n,s=0)=>frac(Math.sin(n*127.193+s*78.371)*43758.5453);
const mix=(a,b,t)=>a+(b-a)*t;
const noise=(n,t)=>mix(hash(n,Math.floor(t)),hash(n,Math.floor(t)+1),smooth(frac(t)));
const lerp=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t)];
const dust=Array.from({length:65},(_,i)=>({
 angle:TAU*(i+.48*hash(i,2))/65,size:hash(i,3),rise:hash(i,4),scatter:hash(i,5),shade:hash(i,6),skin:i%3
}));
function haze(ctx,x,y,r,inner,mid,outer,opacity){
 if(opacity<.012||r<.1)return;
 const shade=ctx.createRadialGradient(x,y,0,x,y,r);
 shade.addColorStop(0,inner);shade.addColorStop(.36,mid);shade.addColorStop(1,outer);
 ctx.globalAlpha=opacity;ctx.fillStyle=shade;ctx.fillRect(x-r,y-r,2*r,2*r);
}
export function surgeTexture(ctx,img,x,y,w,h,opacity,angle=0){
 if(!img||opacity<.013)return false;
 ctx.save();ctx.globalAlpha=opacity;ctx.translate(x,y);if(angle)ctx.rotate(angle);
 ctx.drawImage(img,-w*.5,-h*.5,w,h);ctx.restore();return true;
}
function bolt(ctx,a,b,clock,seed,opacity,k,fine=false,infected=false){
 if(opacity<.032)return;
 const dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy)||1,nx=-dy/length,ny=dx/length;
 const outline=[a],steps=fine?5:10;
 for(let j=1;j<steps;j++){
  const t=j/steps;
  const wav=(noise(seed*31+j,clock)*2-1)*Math.sin(t*Math.PI);
  const n=wav*Math.min(length*.14,k*9);
  outline.push([mix(a[0],b[0],t)+nx*n,mix(a[1],b[1],t)+ny*n]);
 }
 outline.push(b);
 const trace=()=>{
  ctx.beginPath();ctx.moveTo(...outline[0]);
  for(let j=1;j<outline.length;j++)ctx.lineTo(...outline[j]);
  ctx.stroke();
 };
 // Broad refracted blue fringe, focused azure rim, very thin white-hot channel.
 ctx.globalAlpha=opacity*.22;ctx.strokeStyle=infected?'#a9244b':'#1667e5';ctx.lineWidth=k*(fine?2.9:5.7);trace();
 ctx.globalAlpha=opacity*.51;ctx.strokeStyle=infected?'#ed4d67':'#58aaff';ctx.lineWidth=k*(fine?1.03:2.25);trace();
 ctx.globalAlpha=opacity*.91;ctx.strokeStyle=infected?'#ffc3b4':'#ebffff';ctx.lineWidth=k*(fine?.43:.82);trace();
 if(!fine&&opacity>.16){
  const root=outline[3+seed%3],end=lerp(root,b,.56),offset=k*(3.25+3.2*noise(seed+10,clock));
  end[0]+=nx*offset*(seed%2?1:-1);end[1]+=ny*offset*(seed%2?1:-1);
  bolt(ctx,root,end,clock,seed+1,opacity*.57,k,true,infected);
 }
}
function drawGlobe(ctx,{x,y,r,rY=r,age,k,life,texture,reduced}){
 if(life<.015)return;
 const turn=age*.0014, clock=age/132;
 if(!surgeTexture(ctx,texture,x,y,r*2.17,rY*2.11,life*.91,turn*.029)){
  haze(ctx,x,y,r,'#f9ffffec','#81caffbd','#2459ff00',life*.64);
 }
 if(reduced)return;
 // Shell coordinates are three-dimensional: near-side arcs are brighter and
 // the rear ones are refracted by the prelit sphere rather than painting a flat ring.
 const project=(lat,lon)=>{
  const z=Math.cos(lat)*Math.cos(lon);
  return [x+Math.cos(lat)*Math.sin(lon)*r*.91,
   y+rY*(-Math.sin(lat)*.89+z*.17),z];
 };
 const arcs=Array.from({length:13},(_,i)=>{
  const lon=TAU*(i/13+.08*hash(i,2))+turn,lat=(hash(i,44)-.5)*Math.PI*.83;
  const a=project(lat,lon);
  const b=project(lat+(hash(i,75)-.5)*.65,lon+.38+.63*hash(i,3));
  return {a,b,front:(a[2]+b[2])*.5,i};
 }).sort((a,b)=>a.front-b.front);
 for(const {a,b,front,i} of arcs){
  bolt(ctx,a,b,clock,i+21,life*mix(.31,.93,cap((front+1)/2))*(.65+.35*noise(i+70,clock)),k*.73,false,i%5===0);
 }
 // Fine starlike micro-discharge points sit on the shell, then fade back into it.
 for(let i=0;i<18;i++){
  const a=project((hash(i,63)-.5)*2.75,TAU*hash(i,37)+turn);
  const spark=noise(i+231,clock*1.4);
  if(a[2]<-.23||spark<.57)continue;
  const sz=k*(.2+.65*spark);
  ctx.globalAlpha=life*spark*.77;ctx.fillStyle='#ddfaff';ctx.fillRect(a[0]-sz*.5,a[1]-sz*.5,sz,sz);
 }
}
export function drawSurgeImpact(ctx,{tip,ground,age,total,k,reduced,paintHQScan,paintHQFlash,textures,envelope,depthPass='all'}){
 const [x,y]=tip,[gx,gy]=ground,roofY=envelope?.roofY??y;
 const span=Math.max(20*k,Math.min(58*k,(gy-y)*.76+16*k));
 const start=110,land=1620,fall=cap((age-start)/(land-start)),sweepY=mix(roofY,gy,smooth(fall)*.35+fall**.79*.65);
 const flash=cap(1-age/535),strikes=reduced?0:cap(1-age/1170),clock=age/142;
 const ghost=depthPass!=='back';
 if(ghost&&flash){
  paintHQFlash?.(x,y+3*k,flash**1.32);
  const r=(17+49*(1-flash)**.88)*k;
  if(!surgeTexture(ctx,textures?.bloom,x,y,r*1.85,r*1.65,flash*(reduced?.34:.90))){
   haze(ctx,x,y,r,'#f7ffff','#6fc8ffb5','#235eff00',flash*(reduced?.34:.84));
  }
 }
 if(ghost&&age<1210){
  const q=cap(age/1210),grow=smooth(age/211),life=(.25+.75*grow)*(1-q)**.74;
  const expansion=.14+.83*grow+.03*q;
  const r=envelope?envelope.rx*expansion:(5+32*grow+11*q)*k;
  const rY=envelope?envelope.ry*expansion:r,cy=y+(envelope?2.4*k*q:(sweepY-y)*.36);
  if(!reduced&&q>.13){
   const edge=q*.38+.12;
   haze(ctx,x-r*.86,cy+rY*.23,Math.max(1,r*.41),'#fd677a44','#df274438','#c31b3800',life*edge*.64);
  }
  drawGlobe(ctx,{x,y:cy,r,rY,age,k,life,texture:textures?.sphere,reduced});

 }
 if(ghost&&age>=start&&age<land){
  const envelope=Math.sin(Math.PI*fall)**.49, rx=span*(.35+.69*fall);
  paintHQScan?.(sweepY,envelope);
  for(let i=0;i<(reduced?0:16);i++){
   const p=dust[i*3],a=p.angle;
   const rx2=rx*(.91+.17*noise(i,clock*.43)),h=(4+p.rise*11)*k*(1-fall*.35);
   const px=x+Math.cos(a)*rx2,py=sweepY+Math.sin(a)*rx2*.30-h;
   const radius=(5+p.size*9)*k,opacity=envelope*(.10+p.shade*.24)*(Math.sin(a)>0?1:.53);
   if(!surgeTexture(ctx,textures?.dust?.[2],px,py,radius*2.35,radius*1.46,opacity,a*.20)){
    haze(ctx,px,py,radius,'#91d7ff7d','#317ef060','#2349a000',opacity);
   }
  }
  if(!reduced){
   for(let i=0;i<8;i++){
    const a=(i/8+.045*hash(i,4))*TAU;
    const b=[x+Math.cos(a)*rx,sweepY+Math.sin(a)*rx*.37];
    const apex=[x+Math.cos(a)*rx*.29,mix(roofY,sweepY,.35)-span*.13*Math.sin(Math.PI*fall)];
    bolt(ctx,apex,b,clock,i,envelope*(.26+strikes*.51)*(Math.sin(a)>0?1:.58),k,false,i%4===1);
   }
  }else haze(ctx,x,sweepY,rx*.78,'#c2efffb1','#578cd577','#2865ae00',envelope*.23);
 }
 if(ghost&&strikes){
  // Short plume of rising sparks, then the light and dust fall together.
  for(let i=0;i<9;i++){
   const a=i*2.399,drop=cap(age/1050),r=(6+25*drop)*k;
   const p=[x+Math.cos(a)*r,y+Math.sin(a)*r*.38-14*k*Math.sin(drop*Math.PI)+5*drop*k];
   bolt(ctx,[x+Math.cos(a)*2*k,y+Math.sin(a)*2*k],p,clock,i+81,strikes*(.15+.34*hash(i,7)),k,false,i%4===3);
  }
 }
 if(age<land-115)return;
 // Dust rides uneven shock fronts. The game draws the far side behind structures
 // and the near side in front, so the HQ actually occludes the ground wave.
 const delays=reduced?[land-115]:[land-115,land+365,land+1080,land+1775];
 for(const [wave,delay] of delays.entries()){
  const t=cap((age-delay)/(total-delay));if(t<=0||t>=1)continue;
  const life=smooth(t/.052)*(1-t)**1.07*(.89-wave*.14);
  const r=(envelope?envelope.rx*.76:span*.71)+88*k*t**.77;
  for(let i=0;i<dust.length;i+=(reduced?8:1+wave)){
   const p=dust[i],a=p.angle+wave*.14;
   const rough=1+(p.scatter-.5)*(.12+.16*t)+.023*Math.sin(a*7+t*8+p.rise);
   const dx=Math.cos(a)*r*rough,dy=Math.sin(a)*r*.51*rough,near=dy>=0;
   if((depthPass==='back'&&near)||(depthPass==='front'&&!near))continue;
   const lift=(1.9+p.rise*13)*k*Math.sin(Math.PI*t)**.75;
   const size=(5.8+p.size*10.4+5.8*t)*k,drift=(p.shade-.33)*19*t*k;
   const x0=gx+dx+drift,y0=gy+dy-lift;
   const opacity=life*(.29+.60*p.shade)*(near?1:.70),cool=wave<2&&t<.29&&p.shade>.73;
   const tex=textures?.dust?.[cool?2:p.skin%2];
   if(!surgeTexture(ctx,tex,x0,y0,size*2.48,size*(1.21+p.rise*.62),opacity,a*.10+drift*.022)){
    haze(ctx,x0,y0,size,cool?'#cfecf2ad':'#e3c8b4ab',cool?'#90b0cf79':'#b493827f','#6b5c5400',opacity*.78);
   }
   if(!reduced&&wave===0&&i%3===0){
    surgeTexture(ctx,textures?.dust?.[1],x0+Math.cos(a)*size*.22,y0+lift*.42,size*2.62,size*1.30,opacity*.49,-a*.16);
   }
   if(!reduced&&wave<2&&p.scatter>.62&&t<.64){
    const spark=(1-t)**2*life*.52,sz=k*(.44+.65*p.rise),sx=x0+p.size*4,sy=y0-2.2*k;
    ctx.globalAlpha=spark;ctx.fillStyle=cool?'#c1f2ff':'#d8b59d';ctx.fillRect(sx,sy,sz*1.3,sz);
   }
  }
 }
}
