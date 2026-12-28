import {smooth,noise,hash,clamp} from './terrain-detail.mjs';
export function tilePixels(meta,field,level,nx,nz,i,j,T=256){
 const size=T+2,out=new Uint8ClampedArray(size*size*4),sx=meta.width/nx/T,sz=meta.depth/nz/T,step=Math.max(sx,sz),e=Math.max(1.2,step*.7);
 const detail6=smooth(0,1,6/step),grit=smooth(0,1,1.55/step),fine=smooth(.45,1.7,.9/step),waveScale=smooth(0,1,8/step);
 const blend=(a,b,t)=>a*(1-t)+b*t,mul=[1.06,.98,.86];
 // Native detail tiles densely sample the relief, then interpolate smooth lighting
 // between globally-aligned samples. Fine mineral, rocks and fissures remain per-pixel.
 const stride=step<1?4:2, bx=Math.floor((i*T-1)/stride),bz=Math.floor((j*T-1)/stride),gxN=Math.ceil((i*T+T)/stride)-bx+1,gzN=Math.ceil((j*T+T)/stride)-bz+1,grid=new Float32Array(gxN*gzN*7);
 for(let j0=0;j0<gzN;j0++)for(let i0=0;i0<gxN;i0++){
  const x=((bx+i0)*stride+.5)*sx,z=((bz+j0)*stride+.5)*sz,h=field.height(x,z),g=(j0*gxN+i0)*7,c=field.color(x,z);
  const gx=(field.height(x+e,z)-field.height(x-e,z))/(2*e),gz=(field.height(x,z+e)-field.height(x,z-e))/(2*e),slope=Math.hypot(gx,gz);
  const diffuse=Math.max(0,(gx*.45+.81+gz*.37)/Math.sqrt(1+slope*slope)),shadow=clamp((field.height(x-16,z-13)-h-25)/33,0,1);
  grid.set([h,slope,.51+.61*diffuse-.22*shadow,c[0],c[1],c[2],0],g)
 }
 function val(g,fx,fz,k){let a=grid[g+k]*(1-fx)+grid[g+7+k]*fx,b=grid[g+gxN*7+k]*(1-fx)+grid[g+(gxN+1)*7+k]*fx;return a*(1-fz)+b*fz}
 let p=0;
 for(let v=-1;v<=T;v++)for(let u=-1;u<=T;u++){
   const x=(i*T+u+.5)*sx,z=(j*T+v+.5)*sz,rxg=(i*T+u)/stride-bx,rzg=(j*T+v)/stride-bz,ix=Math.min(gxN-2,Math.floor(rxg)),iz=Math.min(gzN-2,Math.floor(rzg)),fx=rxg-ix,fz=rzg-iz,g=(iz*gxN+ix)*7,h=val(g,fx,fz,0);
   if(h<=0){
    const depth=smooth(0,145,-h),wave=(noise(x,z,43,241)-.5)*4.5+Math.sin(x*.17+z*.095+noise(x,z,31,242)*3.8)*1.7*waveScale;
    const foam=(1-smooth(.02,4.8,-h))*(.34+.33*noise(x,z,4.2,243));
    out[p++]=blend(blend(36,10,depth)+wave*.7,142,foam);out[p++]=blend(blend(88,32,depth)+wave,166,foam);out[p++]=blend(blend(89,44,depth)+wave*.9,155,foam);out[p++]=255;continue
   }
   const c=[val(g,fx,fz,3),val(g,fx,fz,4),val(g,fx,fz,5)],slope=val(g,fx,fz,1),n1=noise(x,z,59,202),n2=noise(x,z,20,203),n3=noise(x,z,6.2,204),n4=noise(x,z,1.25,205);
   const strata=(.55*Math.sin(h*.26+n2*4.5)+.45*Math.sin(h*.095+n1*4.5))*smooth(.25,1.05,slope);
   const veins=(1-Math.abs(n3-.5)*2)**12*smooth(.1,.68,slope);
   let tone=(n1-.5)*.16+(n2-.5)*.19+(n3-.5)*.17*detail6+(n4-.5)*.24*grit+strata*.09-veins*.08;
   const cell=5.4,I=Math.floor(x/cell),J=Math.floor(z/cell),rx=x/cell-I-(.15+.7*hash(I,J,231)),rz=z/cell-J-(.15+.7*hash(I,J,232));
   const dist=Math.hypot(rx,rz),rr=smooth(.55,.85,hash(I,J,233))*smooth(.01,.32,slope+.13),rock=smooth(.29,.09,dist)*rr,rockshade=smooth(.35,.06,dist+.065)*rr*.17;
   tone+=(rock*.26-rockshade)*grit;
   // At subunit zoom: distinct tiny scree, weathered fractured stone and grain,
   // not enlarged speckle. Colors use a light-facing bevel and dark contact edge.
   if(fine>0){
    const P=Math.floor(x/2.15),Q=Math.floor(z/2.15),u=x/2.15-P-(.15+.70*hash(P,Q,251)),v=z/2.15-Q-(.15+.70*hash(P,Q,252));
    const angle=hash(P,Q,253)*6.283,ct=Math.cos(angle),st=Math.sin(angle),a=(u*ct+v*st)*1.55,b=(-u*st+v*ct)*2.4;
    const rad=Math.hypot(a,b),stone=smooth(.42,.27,rad)*smooth(.44,.8,hash(P,Q,254));
    const shadowStone=smooth(.56,.36,Math.hypot(a-.14,b-.12))*smooth(.44,.8,hash(P,Q,254));
    const lith=noise(x+z*.12,z,4.2,255),fiss=(1-smooth(.005,.028,Math.abs(lith-.50)))*smooth(.45,.78,noise(x,z,25,256));
    tone+=fine*(stone*(.19+.14*clamp(-a-b,-1,1))-shadowStone*.14-fiss*.15+(noise(x,z,.34,257)-.5)*.09);
   }
   const shade=val(g,fx,fz,2),t=smooth(.58,.92,n1)*.15,sand=(1-smooth(.3,18,h))*.38;
   for(let k=0;k<3;k++){const v=c[k]*255*(shade+tone);out[p++]=blend(blend(v,v*mul[k],t),[149,143,125][k]*shade,sand)}
   out[p++]=255
 }
 return out
}
