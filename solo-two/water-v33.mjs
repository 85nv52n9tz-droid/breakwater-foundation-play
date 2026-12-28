import * as T from './three.module.js';
export const WATER_Y=.32;
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)},lerp=(a,b,t)=>a+(b-a)*t;
export const WATER_STOPS=Object.freeze([[0,0x71887b],[.70,0x608182],[3.5,0x4b707d],[11,0x385666],[27,0x293f4e],[45,0x263946]]);
const colors=WATER_STOPS.map(([d,c])=>[d,new T.Color(c)]);
export function waterColor(depth,out=new T.Color()){let a=colors[0],b=colors.at(-1);for(let i=1;i<colors.length;i++)if(depth<colors[i][0]){a=colors[i-1];b=colors[i];break}if(depth>=colors.at(-1)[0])return out.copy(colors.at(-1)[1]);return out.copy(a[1]).lerp(b[1],smooth((depth-a[0])/(b[0]-a[0])))}
// Identical original V32 wet-triangle clipping, vertex order, sea level, UVs.
// The new attributes are color and actual original sampled depth only.
export function makeWaterGeometry(H,NX,W,DEP){const p=[],uv=[],depth=[],col=[],waterY=WATER_Y,tint=new T.Color;
 function add(v){p.push(v[0],waterY,v[2]);uv.push(v[0]/8,v[2]/8);let d=Math.max(0,waterY-v[1]);depth.push(d);waterColor(d,tint);col.push(tint.r,tint.g,tint.b)}
 function clip(a,b,c){let poly=[a,b,c],out=[];for(let i=0;i<3;i++){let a=poly[i],b=poly[(i+1)%3];if(a[1]<waterY)out.push(a);if((a[1]<waterY)!==(b[1]<waterY)){let t=(waterY-a[1])/(b[1]-a[1]);out.push([lerp(a[0],b[0],t),waterY,lerp(a[2],b[2],t)])}}for(let i=1;i+1<out.length;i++){add(out[0]);add(out[i]);add(out[i+1])}}
 const cell=(x,z)=>[x,H[z*NX+x],z];for(let z=0;z<DEP;z+=4)for(let x=0;x<W;x+=4){let min=1e9,max=-1e9;for(let i=0;i<5;i++)for(let j=0;j<5;j++){let h=H[(z+j)*NX+x+i];min=Math.min(h,min);max=Math.max(h,max)}
 if(min>=waterY)continue;if(max<waterY){for(let v of [cell(x,z),cell(x,z+4),cell(x+4,z),cell(x+4,z),cell(x,z+4),cell(x+4,z+4)])add(v)}
 else for(let i=0;i<4;i++)for(let j=0;j<4;j++){let a=cell(x+i,z+j),b=cell(x+i+1,z+j),c=cell(x+i,z+j+1),d=cell(x+i+1,z+j+1);clip(a,c,b);clip(b,c,d)}}
 let g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('waterDepth',new T.Float32BufferAttribute(depth,1));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.computeVertexNormals();g.computeBoundingSphere();return g;
}
// Identical GLSL diffuse surface function reused by the actual GPU A/B
// proof. Shore bands depend on physical depth, not distance from HQ.
// No noise textures, reflection camera, transparent plane or new draw calls.
export const WATER_SURFACE_GLSL=`
vec3 waterSurface(vec3 base,float depth,vec2 p,float sec){
 // Long, coherent flow bands: no crossed crests, sparkles or repeating stipple.
 float flow=dot(p,vec2(.062,.025))-.20*sec+.23*sin(p.y*.022);
 float broad=sin(flow), fine=sin(flow*2.13+.55*sin(p.x*.016));
 float depthFade=smoothstep(.0,2.5,depth);
 vec3 c=base*(1.0+depthFade*(.036*broad+.012*fine));
 float edge=1.0-smoothstep(.12,.72,depth);
 float foam=pow(clamp(.5+.5*sin(p.x*.36+p.y*.21+depth*4.0-sec*.35),0.0,1.0),2.0);
 c=mix(c,vec3(.43,.53,.48),edge*(.11+.18*foam));
 return c;
}`;
export function makeWaterNormalTexture(){const n=128,a=new Uint8Array(n*n*4),tau=Math.PI*2;
 const waves=[[2,1,.52,.3],[-1,3,.31,1.2],[3,5,.18,.9],[-5,2,.16,2.3],[7,-4,.10,.7],[11,7,.045,1.7]];
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){let u=tau*i/n,v=tau*j/n,dx=0,dz=0;for(let [kx,kz,w,t] of waves){let q=Math.cos(kx*u+kz*v+t)*w;dx+=q*kx;dz+=q*kz}let x=dx*.20,y=dz*.20,z=1,len=Math.hypot(x,y,z),k=(j*n+i)*4;a[k]=Math.round((x/len*.5+.5)*255);a[k+1]=Math.round((y/len*.5+.5)*255);a[k+2]=Math.round((z/len*.5+.5)*255);a[k+3]=255}
 let t=new T.DataTexture(a,n,n,T.RGBAFormat,T.UnsignedByteType);t.colorSpace=T.NoColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t}
export function makeWaterMaterial(){let clock={value:0},mat=new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,normalMap:makeWaterNormalTexture(),normalScale:new T.Vector2(.052,.035),roughness:.57,metalness:.055,side:T.DoubleSide,depthTest:true,depthWrite:true});
 mat.normalMap.repeat.set(.31,.24);mat.userData.waterClock=clock;mat.onBeforeCompile=function(shader){shader.uniforms.waterClock=clock;shader.vertexShader='attribute float waterDepth; varying float vWaterDepth; varying vec2 vWaterWorld;\n'+shader.vertexShader;shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vWaterDepth=waterDepth;vWaterWorld=position.xz;');
 shader.fragmentShader='uniform float waterClock; varying float vWaterDepth; varying vec2 vWaterWorld;\n'+WATER_SURFACE_GLSL+'\n'+shader.fragmentShader;shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n diffuseColor.rgb=waterSurface(diffuseColor.rgb,vWaterDepth,vWaterWorld,waterClock);')};mat.customProgramCacheKey=()=> 'water-v36-calm-depth';return mat}
export function updateWaterMaterial(mat,now){mat.userData.waterClock.value=now/1000;mat.normalMap.offset.set(now*.0000031,now*.0000047)}
