import * as T from './three.module.js';
export {registerRootPulse,updateRootPulse} from './pulse.mjs';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),TAU=Math.PI*2;
export function intensity(d,s,o=0){const q=.5+.5*Math.sin(d*.20-s*1.65+o);return .29+.31*q*q}
const seed=s=>{let n=0;for(let i=0;i<s.length;i++)n=(n*31+s.charCodeAt(i))>>>0;return n/4294967295*TAU};
export function surfaceGeometry(paths,height,step=.6,lift=.045){let p=[],d=[],phase=[],weight=[],colors=[];
 const vertex=(x,z,t,o,w)=>{p.push(x,height(x,z)+lift,z);d.push(t);phase.push(o);weight.push(w);colors.push(0,0,0)};
 for(const row of paths){let dist=0,o=seed(row.site);for(let k=1;k<row.pts.length;k++){
  const a=row.pts[k-1],b=row.pts[k],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);if(len<.005)continue;
  let scale=clamp(1-.36*(k-1)/Math.max(1,row.pts.length-1),.64,1),w=row.width*.5*scale,ux=-dz/len*w,uz=dx/len*w,n=Math.max(1,Math.ceil(len/step));
  for(let j=0;j<n;j++){let f=j/n,g=(j+1)/n,x=a[0]+dx*f,z=a[1]+dz*f,y=a[0]+dx*g,v=a[1]+dz*g,t=dist+len*f,u=dist+len*g;
   // Thin red groove core and soft taper, never a raised object.
   vertex(x-ux,z-uz,t,o,.04);vertex(x,z,t,o,1);vertex(y-ux,v-uz,u,o,.04);
   vertex(y-ux,v-uz,u,o,.04);vertex(x,z,t,o,1);vertex(y,v,u,o,1);
   vertex(x,z,t,o,1);vertex(x+ux,z+uz,t,o,.04);vertex(y,v,u,o,1);
   vertex(y,v,u,o,1);vertex(x+ux,z+uz,t,o,.04);vertex(y+ux,v+uz,u,o,.04)
  }dist+=len
 }}
 let g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3).setUsage(T.DynamicDrawUsage));g.computeBoundingSphere();
 return {g,dist:new Float32Array(d),phase:new Float32Array(phase),weight:new Float32Array(weight)}
}
export function makeSurfacePulse(paths,height,wide=false){let a=surfaceGeometry(wide?paths.filter(p=>!p.branch):paths,height,wide?2.2:.65,wide?.075:.045),mat=new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.88,depthTest:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,side:T.DoubleSide,blending:T.AdditiveBlending,toneMapped:false});let m=new T.Mesh(a.g,mat);m.renderOrder=2;m.userData.pulse=a;return m}
export function updateSurface(m,seconds){let a=m.userData.pulse;if(a.last!=null&&seconds-a.last<.12)return;a.last=seconds;let c=a.g.attributes.color;for(let i=0;i<a.dist.length;i++){let v=intensity(a.dist[i],seconds,a.phase[i])*a.weight[i]*.64;c.setXYZ(i,v,v*.065,v*.024)}c.needsUpdate=true}
