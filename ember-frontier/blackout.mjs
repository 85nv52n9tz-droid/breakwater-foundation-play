const limit=(x,a,b)=>Math.max(a,Math.min(b,x));
const curve=t=>t*t*(3-2*t),lerp=(a,b,t)=>a+(b-a)*t;
function hash(x,y){let a=(Math.imul(x,374761393)+Math.imul(y,668265263))|0;a=Math.imul(a^(a>>>13),1274126177);return ((a^(a>>>16))>>>0)/4294967295;}
function noise(x,y){const i=Math.floor(x),j=Math.floor(y),u=curve(x-i),v=curve(y-j);return lerp(lerp(hash(i,j),hash(i+1,j),u),lerp(hash(i,j+1),hash(i+1,j+1),u),v);}
export function createBlackout({bounds,initial=[],saved,onChange}){
 const {x,y,w,h}=bounds,step=Math.max(2.65,Math.max(w,h)/600),W=Math.ceil(w/step),H=Math.ceil(h/step),SX=w/W,SY=h/H;
 const D=new Uint8Array(W*H).fill(255);let canvas,context,data,dirty;
 const touch=(l,t,r,b)=>{dirty=dirty?[Math.min(l,dirty[0]),Math.min(t,dirty[1]),Math.max(r,dirty[2]),Math.max(b,dirty[3])]:[l,t,r,b];};
 if(saved?.w===W&&saved.h===H&&Array.isArray(saved.r)&&saved.r.length<=W*H*3){
  for(let i=0;i<saved.r.length;i+=3){const [a,n,v]=saved.r.slice(i,i+3);if([a,n,v].every(Number.isInteger)&&a>=0&&n>0&&a+n<=D.length&&v>=0&&v<255)D.fill(v,a,a+n);}
 }
 function trace(x0,y0,x1,y1,r,quiet=false){
  if(![x0,y0,x1,y1,r].every(Number.isFinite)||r<=0)return false;
  const f=limit(r*.23,6,21),rad=r+f+4,l=Math.max(0,Math.floor((Math.min(x0,x1)-rad-x)/SX)),t=Math.max(0,Math.floor((Math.min(y0,y1)-rad-y)/SY)),b=Math.min(H-1,Math.ceil((Math.max(y0,y1)+rad-y)/SY)),rr=Math.min(W-1,Math.ceil((Math.max(x0,x1)+rad-x)/SX));
  const dx=x1-x0,dy=y1-y0,n=dx*dx+dy*dy;let changed=false;
  for(let j=t;j<=b;j++)for(let i=l;i<=rr;i++){
   const k=j*W+i;if(D[k]===0)continue;
   const u=x+(i+.5)*SX,v=y+(j+.5)*SY,rx=u-x0,ry=v-y0,p=n?limit((rx*dx+ry*dy)/n,0,1):0,d=Math.hypot(rx-p*dx,ry-p*dy);
   if(d>=rad)continue;
   const z=limit((d-r+Math.max(0,d-r)*(noise(u*.083,v*.083)-.5)*8/Math.max(f,9))/f,0,1),a=Math.round(curve(z)*255);
   if(a<D[k]){D[k]=a;changed=true;}
  }
  if(changed){touch(l,t,rr,b);if(!quiet)onChange?.();}return changed;
 }
 for(const o of initial)trace(o.x,o.y,o.x,o.y,o.r,true);
 const opacity=(u,v)=>{const i=Math.floor((u-x)/SX),j=Math.floor((v-y)/SY);return i>=0&&i<W&&j>=0&&j<H?D[j*W+i]:255;};
 // A seam between two charted edges is terrain detail, not a new district reveal.
 function bridgeNarrowGaps(maxWidth=24){
  const votes=new Uint8Array(D.length);
  const scan=(i,j,dx,dy)=>{
   let run=-1,n=0,previousOpen=false;
   const max=Math.floor(maxWidth/Math.hypot(dx*SX,dy*SY));
   while(i>=0&&i<W&&j>=0&&j<H){
    const index=j*W+i,step=dx+dy*W;
    if(D[index]<=32){
     if(previousOpen&&n>0&&n<=max)for(let k=0;k<n;k++)votes[run+k*step]++;
     previousOpen=true;run=-1;n=0;
    }else{
     if(n===0)run=index;n++;
    }
    i+=dx;j+=dy;
   }
  };
  for(let j=0;j<H;j++){scan(0,j,1,0);scan(0,j,1,1);scan(W-1,j,-1,1);}
  for(let i=0;i<W;i++){scan(i,0,0,1);if(i>0)scan(i,0,1,1);if(i<W-1)scan(i,0,-1,1);}
  let changed=false,l=W,t=H,r=0,b=0;
  for(let j=1;j<H-1;j++)for(let i=1;i<W-1;i++){
   const k=j*W+i;
   if(votes[k]<2||D[k]<=18)continue;
   // Leave a soft border where a very narrow strip opens into uncleared terrain.
   const nearby=Number(votes[k-1]>=2)+Number(votes[k+1]>=2)+Number(votes[k-W]>=2)+Number(votes[k+W]>=2);
   const opacity=votes[k]>2||nearby>=3?0:nearby===2?22:48;
   if(opacity>=D[k])continue;
   D[k]=opacity;changed=true;l=Math.min(l,i);r=Math.max(r,i);t=Math.min(t,j);b=Math.max(b,j);
  }
  if(changed)touch(l,t,r,b);return changed;
 }
 function exportState(){const r=[];for(let i=0;i<D.length;){if(D[i]===255){i++;continue;}const a=i,v=D[i];while(i<D.length&&D[i]===v)i++;r.push(a,i-a,v);}return {w:W,h:H,r};}
 function draw(ctx,{center,scale,w:vw,h:vh}){
  if(!canvas){
   canvas=typeof OffscreenCanvas==='function'?new OffscreenCanvas(W,H):Object.assign(document.createElement('canvas'),{width:W,height:H});
   context=canvas.getContext('2d');data=context.createImageData(W,H);
   for(let j=0;j<H;j++)for(let i=0;i<W;i++){
    const k=(j*W+i)*4,u=x+i*SX,v=y+j*SY,z=Math.round(3+14*(noise(u*.011,v*.014)*.7+noise(u*.034,v*.04)*.3));
    data.data[k]=z;data.data[k+1]=z+2;data.data[k+2]=z+4;
   }touch(0,0,W-1,H-1);
  }
  if(dirty){const [l,t,r,b]=dirty;for(let j=t;j<=b;j++)for(let i=l;i<=r;i++){const k=j*W+i;data.data[k*4+3]=D[k];}context.putImageData(data,0,0,l,t,r-l+1,b-t+1);dirty=null;}
  ctx.drawImage(canvas,(x-center[0])*scale+vw/2,(y-center[1])*scale+vh/2,w*scale,h*scale);
 }
 function drawField(ctx,{x:u,y:v,r,selected=false},{center,scale,w,h}){
  if(opacity(u,v)>55||scale<.24)return;
  const X=(u-center[0])*scale+w/2,Y=(v-center[1])*scale+h/2;
  ctx.save();ctx.beginPath();ctx.ellipse(X,Y,r*scale,r*scale,0,0,Math.PI*2);ctx.strokeStyle=selected?'#da8175bc':'#b965615a';ctx.lineWidth=selected?1.5:1;ctx.setLineDash([3,5]);ctx.stroke();ctx.restore();
 }
 return {trace,reveal:(u,v,r)=>trace(u,v,u,v,r),isSeen:(u,v)=>opacity(u,v)<=55,bridgeNarrowGaps,exportState,draw,drawField};
}
