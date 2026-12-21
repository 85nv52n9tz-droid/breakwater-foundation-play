/*
For Dot — VICE | Private Blackout Test | AI-infected surge, version B
Save this entire text file as blackout-surge.mjs. It contains the editable
Canvas 2D effect. All sprites are procedural. No external assets required.
Keep this in the isolated visual test. Leave the build, live VICE, saves,
timers and combat unchanged.

In the test viewer, initialize once per session
  import {createBlackout} from './blackout-surge.mjs';
  const fx = createBlackout();

Use the existing visual frame only during incoming and impact. For primed,
retain the supplied preview charge. In the test drawing loop
  const options = {center, scale, w, h, sourceRoof, hqEnvelope};
  fx.draw(ctx, frame, {...options, depthPass:'back'});
  paintTestHQ();
  fx.draw(ctx, frame, {...options, depthPass:'front'});

frame uses the supplied grid-surge format. Its path has length and point(t)
returning [u,v]. start and arrival are milliseconds. progress runs from 0 to
1 during incoming and stays at 1 during impact. impact runs from 0 to 1 over
6200 ms. center is [u,v]. Use world units for sourceRoof and hqEnvelope
from breakwaterSurgeEnvelope(width). The mock map used 11.2 and width 42.
Check alignment against the actual HQ art in the private test.
Pass true as the fourth argument to both draw calls for reduced detail.
*/
// Blackout • visual-only Canvas 2D module. No storage, game clock or scene writes.
// Supply an offscreen canvas factory or use the default DOM implementation.
export function createBlackout(make=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h})){
 const {PI,cos:C,sin:S,sqrt,abs,exp,pow}=Math,T=PI*2;
 const sat=x=>Math.max(0,Math.min(1,x)),smooth=x=>(x=sat(x),x*x*(3-2*x));
 function rand(i,j=0){let n=Math.imul(i,374761393)+Math.imul(j,668265263);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967296}
 function noise(x,j){let n=Math.floor(x);return rand(n,j)*(1-smooth(x-n))+rand(n+1,j)*smooth(x-n)-.5}
 function grit(x,j){return noise(x,j)+.47*noise(x*2.8,j+21)+.26*noise(x*6.1,j+42)+.11*noise(x*14,j+63)}
 const sprites={};
 function sprite(name,colors){
 const m=make(128,128),ctx=m.getContext('2d'),g=ctx.createRadialGradient(64,64,0,64,64,64);
 colors.forEach(([t,c])=>g.addColorStop(t,c));ctx.fillStyle=g;ctx.fillRect(0,0,128,128);sprites[name]=m}
 sprite('blue',[[0,'#77eaff'],[.19,'#338affaa'],[.49,'#1356ff41'],[1,'#001aff00']]);
 sprite('ice',[[0,'#ffffff'],[.12,'#a3ebffed'],[.35,'#398dff68'],[1,'#254cff00']]);
 sprite('red',[[0,'#ff776a'],[.25,'#ff0b36a0'],[1,'#fb002400']]);
 sprite('skin',[[0,'#02195b00'],[.47,'#144aff12'],[.68,'#227cff35'],[.76,'#52cfff80'],[.79,'#b7faffcf'],[.806,'#167cff70'],[.89,'#185cff27'],[1,'#1743ff00']]);
 // Eight tiled-noise-free dust sprites, generated once.
 for(let n=0;n<8;n++){
 const m=make(96,96),ctx=m.getContext('2d'),im=ctx.createImageData(96,96);
 function cloud(x,y,s){let j=Math.floor(y);return noise(x,j+80*n+s)+(noise(x,j+1+80*n+s)-noise(x,j+80*n+s))*smooth(y-j)}
 for(let j=0;j<96;j++)for(let i=0;i<96;i++){
 let x=i/48-1,y=j/48-1,f=0;
 for(let k=1;k<44;k*=2)f+=cloud(3*x*k,3*y*k,k*17)/k**.54;
 let a=sat(1-x*x-y*y),v=138+f*88-y*58,p=(i+j*96)*4;
 im.data.set([v+20,v+10,v+7,220*a*a*sat(.57+f*1.45)],p)}
 ctx.putImageData(im,0,0);sprites[n]=m
 }
 // Normalized cubic in screen space. Vertical derivative is continuous at lift.
 function sample(s,p,roof,aim){
 const [x,y]=s.path.point(0),rise=8.8;
 if(p<=.1)return [x,y-roof-rise*p*10];
 let q=(p-.1)/.9,m=1-q,u=q*q*(2-q);
 // Symmetric route filter rounds the two changes of heading. Endpoints are fixed.
 let a=0,b=0;
 for(let j=-4;j<=4;j++){
 const [r,v]=s.path.point(u+j*.033*S(PI*u)),wt=(5-abs(j))/25;
 a+=r*wt;b+=v*wt
 }
 return [a,b-(roof+rise)*m**3-3*(roof+rise*4)*m*m*q-3*(aim+Math.min(27,Math.max(13,s.path.length*.13)))*m*q*q-aim*q**3]
 
 }
 function draw(ctx,s,{center,scale,w,h,sourceRoof=11.2,hqEnvelope:e,depthPass='all',paintHQScan},reduced=false){
 const front=depthPass!=='back',back=depthPass!=='front',age=s.phase==='impact'?6.2*s.impact:-1,
 dur=(s.arrival-s.start)*.001,t=dur*s.progress+Math.max(0,age),clock=reduced?(s.phase==='incoming'?t*.34:0):t;
 const at=p=>sample(s,p,sourceRoof,e.aim),[X,Y]=at(1),R=e.rx;
 ctx.save();ctx.translate(w/2-center[0]*scale,h/2-center[1]*scale);ctx.scale(scale,scale);
 ctx.lineJoin=ctx.lineCap='round';ctx.globalCompositeOperation='lighter';
 function puff(id,x,y,r,h,a,angle=0){
 if(a<.006||r<=0||h<=0)return;
 ctx.globalAlpha=sat(a);
 if(angle){ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.drawImage(sprites[id],-r,-h,r*2,h*2);ctx.restore()}
 else ctx.drawImage(sprites[id],x-r,y-h,r*2,h*2)
 }
 function arc(pts,w,a,red=false,thin=false){
 if(pts.length<2||a<.015)return;
 ctx.beginPath();ctx.moveTo(...pts[0]);for(let i=1;i<pts.length;i++)ctx.lineTo(...pts[i]);
 function stroke(k,o,c){ctx.strokeStyle=c;ctx.lineWidth=w*k;ctx.globalAlpha=sat(a*o);ctx.stroke()}
 if(!thin)stroke(7,.13,red?'#ff0731':'#1562ff');
 stroke(2.7,.43,red?'#ff0621':'#309aff');if(red)ctx.globalCompositeOperation='source-over';
 stroke(1,red?1.1:1,red?'#ff3946':'#c3faff');if(red)ctx.globalCompositeOperation='lighter'
 }
 if(s.phase==='incoming'||(age>=0&&age<.52)){
 const p=s.progress,[x,y]=at(p),fade=age<0?.32+.68*smooth(t/.46):1-smooth(age/.52),size=.59+.41*smooth(t/1.4);
 let [px,py]=at(sat(p-.001)),[nx,ny]=at(sat(p+.001)),yaw=Math.atan2(ny-py,nx-px);
 if(back)puff('blue',x,y+11,18,6,.24*fade);
 if(front){
 // Project a noisy rotating cross section onto the local normal along the wake.
 let tail=Math.max(0,p-.32*fade),frames=[];
 for(let j=0;j<=96;j++){
 let u=j/96,q=p-u*(p-tail),[a,b]=at(q),[l,m]=at(sat(q-.002)),[r,n]=at(sat(q+.002)),v=Math.atan2(n-m,r-l);
 frames.push([a,b,C(v),S(v)]);
 if(j%4===0)puff('blue',a,b,9-u*3,5-u*2,.20*(1-u)*fade,v)
 }
 for(let k=0;k<(reduced?5:14);k++){
 let red=k===9||k===13,pts=[],z=0;
 for(let j=0;j<=96;j++){
 let u=j/96,[a,b,dx,dy]=frames[j],ph=2.4*k+u*8-clock*2.95+1.3*S(7*u+k+clock*1.6);
 let radius=(red?4.2:1.2+rand(k)*3.3)*(.45+.65*S(PI*u))*(.44+.56*smooth(t/2))*(1-u**4);
 let d=(S(ph)*radius+grit(u*13+clock*5,k)*1.75)*Math.min(1,t*1.7),along=C(ph)*radius*.52;
 pts.push([a-dy*d+dx*along,b+dx*d+dy*along]);z+=C(ph);
 if(j%16===0&&j){
 let opacity=(.53+.32*z/16+.16*S(clock*7+k+j))*(1-u+.16)*fade*smooth(t/.7);
 arc(pts,red?.22:.13+rand(k,9)*.19,opacity*(red?1.54:.74),red);z=0;pts=[pts.at(-1)]
 }
 }}
 ctx.save();ctx.translate(x,y);ctx.rotate(yaw);ctx.scale(size,size);
 puff('blue',-1,0,16,13,.7*fade);puff('ice',-.7,0,8,4,.41*fade);
 // Curl strands through an open vortex. Far filaments dim as they turn under.
 for(let k=0;k<(reduced?6:15);k++){
 let ph=k*2.4+clock*3.6,red=k%7===0,pts=[];
 for(let j=0;j<=56;j++){
 let u=j/56,v=ph+u*3.9+.47*S(u*7-clock*4+k),rad=(2.65+rand(k,44)*2.6)*(1-.86*u**3)+grit(u*9+clock*4,k+7)*1.1;
 let a=-10+14*u+2.65*S(PI*u)-5.6*u**6+rad*C(v)*.42,b=rad*S(v);
 pts.push([a,b]);if(j%14===0&&j){arc(pts,red?.22:.19+rand(k,29)*.16,fade*(.295+.24*C(v))*(red?1.75:.77)*(.3+u),red);pts=[[a,b]]}
 }}
 for(let k=0;k<38;k++){
 let u=(clock*.97+rand(k,14))%1,v=k*2.4+clock,r=3+u*5*rand(k);
 let a=4-u*16,b=S(v)*r;
 puff(k%7?'ice':'red',a,b,.28+rand(k,16)*1.22,.16+rand(k,22)*.37,S(u*PI)*fade)
 }
 puff('ice',1,0,6.5,1.2,fade);puff('ice',1,0,3,2,.81*fade);
 ctx.restore()
 }}
 if(age>=0){
 const roll=smooth((age-.11)/1.51),growth=.12+.88*smooth(age/.24),life=1-smooth((age-1.05)/1.13);
 const rx=R*growth,ry=(e.floor+e.aim)*growth;
 if(front&&life>0){
 // Oblique discharges moving over the facing hemisphere.
 for(let i=0;i<15;i++){
 let pts=[],az=i*2.4+.34*clock,el=(rand(i,19)-.5)*2.2;
 for(let j=0;j<=41;j++){
 let u=j/41,phi=az+u*1.36+grit(u*7+clock*1.3,i)*.16,
 lat=el+.52*S(u*3+i)+grit(u*6+clock*1.1,i+66)*.22;
 let px=X+rx*C(lat)*S(phi),py=Y+ry*S(lat);
 pts.push([px,py]);
 if(j===22)puff('blue',px,py,rx*.32,ry*.32,.34*life)
 }
 arc(pts,.18+rand(i,61)*.1,life*(.31+.26*S(clock*6+i)),i%8===3)
 }
 
 puff('blue',X,Y,rx*1.77,ry*2,.39*life);
 puff('skin',X,Y,rx/.79,ry/.79,life*.91);
 puff('ice',X,Y,R*.88,R*.61,1-smooth(age/.48));
 // Staggered rim streamers
 for(let k=0;k<17;k++){
 let pts=[],phase=T*k/17+.09*clock;
 for(let j=0;j<=35;j++){
 let a=phase+j*.014,r=1+grit(a*19+clock*2,k)*.054;
 pts.push([X+rx*C(a)*r,Y+ry*S(a)*r])}
 arc(pts,.18+.17*rand(k),life*(.41+.32*S(k+clock*6)),k===6||k===13)
 }
 }
 // Longitude channels run down the shell, bend onto the deck and fan out.
 for(let k=0;k<24;k+=reduced?3:1){
 let a=T*(k+.53*rand(k,4))/24,near=S(a)>=0;
 if(near?!front:!back)continue;
 let delay=(rand(k,26)-.5)*.37,local=age-1.62-delay;
 let end=sat(1+local/1.84),start=sat(end-.33-rand(k,18)*.35+Math.max(0,local)*.88);
 let strength=smooth(age/.21)*(.5+.5*smooth(age/1.2))*(1-smooth(local/.86))*(.68+.31*S(8*clock+k))*(near?1:.69);
 if(strength<=0)continue;
 let x,y,pts=[],red=k%7===2;
 for(let j=0;j<=48;j++){
 let u=start+(end-start)*j/48,b=u*1.68,r=Math.sin(b)*(.78+.22*S(PI*u)),theta=a+grit(u*7+clock*.89,k)*.58;
 x=X+rx*r*C(theta);y=Y+ry*(-C(b)+r*(near?.95:.24)*S(theta)+grit(u*11+clock*1.34,45+k)*.11);
 pts.push([x,y]);
 if(j===24||j===38){
 let fork=[[x,y]];for(let f=1;f<15;f++)fork.push([x+f*.21*S(k)+grit(f*.47+clock,k)*.91,y+f*.24]);
 arc(fork,.15,strength*.65,red,true)
 }}
 if(local>0)for(let j=1;j<=36;j++){
 let d=local**.78*j/36*(17+rand(k)*9),r=R*.775+d,shake=grit(d*.61+clock,k)*1.4;
 x=X+r*C(a)-shake*S(a);y=Y+ry*.11+r*.49*S(a)+shake*C(a);pts.push([x,y])}
 arc(pts,red?.23:.22+rand(k,12)*.19,strength,red);
 puff(red?'red':'ice',x,y,3.4,2.3,strength*.91)
 }
 if(front&&age<1.85&&paintHQScan)paintHQScan(ctx,Y-ry+2*ry*roll,S(PI*roll));
 if(age>1.28){
 // Angular sectors share the same contact delay as their feeder arc.
 for(let i=0;i<520;i+=reduced?5:1){
 let k=i%24,a=T*(k+.53*rand(k,4))/24+(rand(i,75)-.5)*.35;
 if(S(a)>=0?!front:!back)continue;
 let train=Math.floor(i/184),lag=(rand(k,26)-.5)*.37+train*(.54+.35*rand(k))+rand(i,77)*.28;
 let f=(age-1.53-lag)/(4.67-lag);if(f<=0||f>=1)continue;
 let h=rand(i,9),crest=S(PI*f)**.7,d=R*.77+f**.76*(50+7*S(a*5)+6*grit(a*9,k)+7*rand(i,51)-train*6);
 let x=X+d*C(a)+f*4,y=Y+.95+d*.49*S(a),rise=(.68+h*6)*crest,sz=(2.6+rand(i,6)*4.9)*(1+f);
 let opacity=smooth(f/.063)*(1-f)**1.55*(1-train*.19)*(.57+.43*S(a*9+k)**2);
 if(f<.24)puff('blue',x,y,sz*1.46,sz*.66,opacity*.48*(1-f/.24));
 ctx.globalCompositeOperation='source-over';puff(i%8,x,y-rise,sz,sz*(.43+h*.35),opacity*.77,a*.17+f*h);ctx.globalCompositeOperation='lighter';
 if(i%3===0)puff(i%19?'ice':'red',x,y-rise*1.55,.36+h*.85,.22+h*.39,opacity*(1-f),a);
 }
 }}
 ctx.restore()
 }
 return {draw,sample}
}
