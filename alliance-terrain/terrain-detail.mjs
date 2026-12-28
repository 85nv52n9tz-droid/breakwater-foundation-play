import {siteField,sites} from './sites.mjs';
// The authoritative base lattice never moves. Detail is a deterministic function
// of absolute coordinates, so neighboring chunks share *exactly* the same edge.
export const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export const smooth=(a,b,x)=>{let t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
export function hash(i,j,k){
 let n=(Math.imul(i,374761393)+Math.imul(j,668265263)+Math.imul(k,2246822519))>>>0;
 n=Math.imul(n^(n>>>13),1274126177)>>>0;
 return ((n^(n>>>16))>>>0)/4294967295;
}
export function noise(x,z,period,key){
 let X=x/period,Z=z/period,i=Math.floor(X),j=Math.floor(Z),a=X-i,b=Z-j;
 a=a*a*(3-2*a);b=b*b*(3-2*b);
 return (hash(i,j,key)*(1-a)+hash(i+1,j,key)*a)*(1-b)+(hash(i,j+1,key)*(1-a)+hash(i+1,j+1,key)*a)*b;
}
export function heightDetail(x,z,h){
 if(h<=0)return h;
 const damp=smooth(0,10,h), slopeWeight=.40+.60*smooth(30,180,h);
 const undulate=(noise(x,z,53,101)-.5)*10+(noise(x,z,19,102)-.5)*4.5+(noise(x,z,7.2,103)-.5)*1.55;
 const ridge=(1-Math.abs(2*noise(x+z*.16,z,12,105)-1))**4;
 return Math.max(.04,h+damp*(undulate*slopeWeight+ridge*2.1*smooth(70,250,h)));
}
export function terrainField(meta,buf){
 const nx=meta.columns,nz=meta.rows,N=(nx+1)*(nz+1),heights=new Float32Array(buf,0,N),colors=new Uint8Array(buf,N*4);
 function sample(x,z,a=heights,channel=0,stride=1){
  let gx=clamp(x/meta.width*nx,0,nx),gz=clamp(z/meta.depth*nz,0,nz),i=Math.min(nx-1,Math.floor(gx)),j=Math.min(nz-1,Math.floor(gz)),u=gx-i,v=gz-j;
  let k=(j*(nx+1)+i)*stride+channel,sz=(nx+1)*stride;
  return (a[k]*(1-u)+a[k+stride]*u)*(1-v)+(a[k+sz]*(1-u)+a[k+sz+stride]*u)*v;
 }
 const base=(x,z)=>sample(x,z), natural=(x,z)=>{
  let h=heightDetail(x,z,base(x,z));
  const dx=x-3360,dz=z-2110,zone=(1-smooth(560,930,Math.hypot(dx,dz)))*smooth(5,20,h);
  if(zone<=0)return h;
  // Local broken rock shelves and shallow erosion hollows, continuous and editable.
  const wx=x+(noise(x,z,109,771)-.5)*100+(noise(x,z,37,772)-.5)*23,
    wz=z+(noise(x,z,94,773)-.5)*80+(noise(x,z,44,774)-.5)*23;
  const ridge=(1-Math.abs(2*noise(wx*.8+wz*.6,-wx*.6+wz*.8,94,761)-1))**3;
  const ridge2=(1-Math.abs(2*noise(wx-wz*.25,wz,37,762)-1))**4;
  const plateau=smooth(.42,.78,noise(wx,wz,129,763));
  return h+zone*(ridge*9+ridge2*3+plateau*10+(noise(x,z,20,764)-.5)*4);
 }, height=(x,z)=>siteField(natural,x,z);
 return {base,height,color:(x,z)=>{
  const c=[sample(x,z,colors,0,3)/255,sample(x,z,colors,1,3)/255,sample(x,z,colors,2,3)/255];
  const zone=(1-smooth(560,930,Math.hypot(x-3360,z-2110)))*smooth(5,20,base(x,z));
  if(!zone)return c;
  const strata=smooth(.28,.75,noise(x,z,92,766)),rock=smooth(.40,.8,noise(x,z,27,767)),patch=smooth(.5,.8,noise(x,z,12,768));
  return c.map((v,i)=>v*(1-zone*.68)+zone*.68*([.37,.35,.30][i]*(.74+strata*.46+rock*.23)+patch*[.07,.045,.025][i]));
 }};
}
