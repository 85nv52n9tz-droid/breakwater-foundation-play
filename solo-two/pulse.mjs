import * as T from './three.module.js';
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),TAU=Math.PI*2;
export function intensity(distance,seconds,offset=0){let f=.5+.5*Math.sin(distance*.24-seconds*2.25+offset);return .04+.74*f*f*f}
const seed=s=>{let n=0;for(let i=0;i<s.length;i++)n=(n*31+s.charCodeAt(i))>>>0;return n/4294967295*TAU}
export function surfaceGeometry(paths,height,step=.65,lift=.09){let p=[],d=[],offset=[],weight=[],colors=[];
 function vertex(x,z,dist,o,w){p.push(x,height(x,z)+lift,z);d.push(dist);offset.push(o);weight.push(w);colors.push(0,0,0)}
 for(let t of paths){let dist=0,phase=seed(t.site),last=t.pts[0],w=t.width*.30;
  for(let k=1;k<t.pts.length;k++){let end=t.pts[k],dx=end[0]-last[0],dz=end[1]-last[1],len=Math.hypot(dx,dz),ux=-dz/len*w,uz=dx/len*w;
   const n=Math.max(1,Math.ceil(len/step));for(let j=0;j<n;j++){let a=j/n,b=(j+1)/n,x=last[0]+dx*a,z=last[1]+dz*a,y=last[0]+dx*b,v=last[1]+dz*b,da=dist+len*a,db=dist+len*b;
    // Vertices fade to zero at both edges; additive light has no opaque strip or square edge.
    vertex(x-ux,z-uz,da,phase,0);vertex(x,z,da,phase,1);vertex(y-ux,v-uz,db,phase,0);
    vertex(y-ux,v-uz,db,phase,0);vertex(x,z,da,phase,1);vertex(y,v,db,phase,1);
    vertex(x,z,da,phase,1);vertex(x+ux,z+uz,da,phase,0);vertex(y,v,db,phase,1);
    vertex(y,v,db,phase,1);vertex(x+ux,z+uz,da,phase,0);vertex(y+ux,v+uz,db,phase,0)
   }dist+=len;last=end
  }
 }
 let g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3).setUsage(T.DynamicDrawUsage));g.computeBoundingSphere();return {g,dist:new Float32Array(d),phase:new Float32Array(offset),weight:new Float32Array(weight)}
}
export function makeSurfacePulse(paths,height,wide=false){let a=surfaceGeometry(paths,height,wide?2.2:.65,wide?.24:.09),material=new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.80,depthTest:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,side:T.DoubleSide,blending:T.AdditiveBlending,toneMapped:false});let mesh=new T.Mesh(a.g,material);mesh.renderOrder=2;mesh.userData.pulse=a;return mesh}
export function updateSurface(mesh,seconds){let a=mesh.userData.pulse,c=a.g.attributes.color;for(let i=0;i<a.dist.length;i++){let light=intensity(a.dist[i],seconds,a.phase[i])*a.weight[i]*.68;c.setXYZ(i,light,light*.058,light*.018)}c.needsUpdate=true}
export function registerRootPulse(mesh){let p=mesh.geometry.attributes.position,c=mesh.geometry.attributes.color,base=c.array.slice(),phase=new Float32Array(p.count);for(let i=0;i<p.count;i++)phase[i]=p.getX(i)*.21+p.getZ(i)*.16;mesh.userData.rootPulse={base,phase};c.setUsage(T.DynamicDrawUsage)}
export function updateRootPulse(mesh,seconds){let a=mesh.userData.rootPulse,c=mesh.geometry.attributes.color;for(let i=0;i<a.phase.length;i++){let f=.62+.73*intensity(a.phase[i]/.24,seconds,0),j=i*3;c.setXYZ(i,a.base[j]*f,a.base[j+1]*f*1.35,a.base[j+2]*f*1.2)}c.needsUpdate=true}
