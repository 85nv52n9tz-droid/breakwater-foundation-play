import {planCut,skirtMask} from './lod.mjs';
import {sites,reveal,showBuilding} from './sites.mjs';
import {smooth} from './terrain-detail.mjs';
const VERT=`precision highp float;
attribute vec3 position;attribute vec3 normal;attribute vec3 tint;attribute vec4 parentGeometry;attribute vec3 parentTint;
uniform vec3 target;uniform vec4 placement;
uniform vec2 canvasPx;
uniform float focal,dist,sn,cs,nearClip,farClip,morph;
varying vec3 vP,vN,vC;
void main(){
 vec3 p0=position;p0.y=mix(parentGeometry.x,position.y,morph);vec3 world=p0*placement.w+placement.xyz;vec3 p=world-target;float d=dist-(p.y*sn+p.z*cs);
 float y=p.y*cs-p.z*sn;float A=(farClip+nearClip)/(farClip-nearClip),B=-2.0*farClip*nearClip/(farClip-nearClip);
 gl_Position=vec4(2.0*focal*p.x/canvasPx.x,2.0*focal*y/canvasPx.y,A*d+B,d);
 vP=world;vN=mix(parentGeometry.yzw,normal,morph);vC=mix(parentTint,tint,morph);
}`;
const COMMON=`precision highp float;
varying vec3 vP,vN,vC;
uniform vec2 worldSize;
uniform sampler2D depthMap;
uniform float pixelsPerUnit;uniform vec4 sitePads[12];
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);vec2 u=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),u.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),u.x),u.y);}
`;
const LAND=COMMON+`
void main(){
 vec3 n=normalize(vN);float slope=clamp(1.-n.y,0.,1.);vec2 x=vP.xz;
 float light=max(0.,dot(n,normalize(vec3(-.45,.81,-.37))));
 float n1=noise(x/59.),n2=noise(x/20.),n3=noise(x/6.2),n4=noise(x/1.25);
 float grain=smoothstep(.16,.65,pixelsPerUnit),micro=smoothstep(.55,2.7,pixelsPerUnit);
 float strata=(sin(vP.y*.26+n2*4.5)*.55+sin(vP.y*.095+n1*4.5)*.45)*smoothstep(.08,.48,slope);
 float veins=pow(1.-abs(n3-.5)*2.,12.)*smoothstep(.04,.4,slope);
 float tone=(n1-.5)*.16+(n2-.5)*.19+(n3-.5)*.17*grain+(n4-.5)*.24*micro+strata*.11-veins*.08;
 // Natural stone flecks, discrete centers. No structures, paths or placement markers.
 vec2 cell=x/5.4,ii=floor(cell),j=fract(cell)-vec2(.15+.7*hash(ii+23.1),.15+.7*hash(ii+72.3));
 float rock=(1.-smoothstep(.09,.29,length(j)))*smoothstep(.55,.85,hash(ii+131.7))*smoothstep(.03,.37,slope+.13);
 tone+=rock*.23*micro;
 float fine=smoothstep(1.2,3.6,pixelsPerUnit);vec2 c2=x/2.15,ii2=floor(c2),j2=fract(c2)-vec2(.15+.7*hash(ii2+251.0),.15+.7*hash(ii2+252.0));
 float a=hash(ii2+253.0)*6.283;vec2 f2=vec2(dot(j2,vec2(cos(a),sin(a)))*1.55,dot(j2,vec2(-sin(a),cos(a)))*2.4);
 float s2=(1.-smoothstep(.27,.42,length(f2)))*smoothstep(.44,.8,hash(ii2+254.));
 float sh2=(1.-smoothstep(.36,.56,length(f2-vec2(.14,.12))))*smoothstep(.44,.8,hash(ii2+254.));
 float fiss=(1.-smoothstep(.005,.028,abs(noise(vec2(x.x+x.y*.12,x.y)/4.2)-.5)))*smoothstep(.45,.78,noise(x/25.));
 tone+=fine*(s2*(.19+.14*clamp(-f2.x-f2.y,-1.,1.))-sh2*.14-fiss*.15+(noise(x/.34)-.5)*.09);
 vec3 c=vC*(.51+.61*light+tone);
 c=mix(c,c*vec3(1.06,.98,.86),smoothstep(.58,.92,n1)*.15);
 c=mix(c,vec3(.58,.56,.49)*(.51+.61*light),(1.-smoothstep(.3,18.,vP.y))*.38);
 // blended graded apron, darker plate contact under placed assets
 for(int i=0;i<12;i++){vec4 pad=sitePads[i];float rr=length((x-pad.xy)/vec2(1.,.85));
 if(pad.z>0.) {
  float w=1.-smoothstep(pad.z*.72,pad.z*1.17,rr+(n3-.5)*3.0);
  float contact=(1.-smoothstep(pad.z*.3,pad.z*.95,rr))*smoothstep(.14,.65,pixelsPerUnit);
  float apron=w*smoothstep(.10,.5,pixelsPerUnit);
  c=mix(c,c*vec3(.88,.91,.93)+vec3(.022,.021,.017),apron*.65);
  c*=1.-contact*.12;
  // AI takeover stain: discontinuous weathered dark metal and red oxidation.
  float stain=(1.-smoothstep(pad.z*.65,pad.z*1.55,rr))*smoothstep(.41,.76,n2)*smoothstep(.35,.7,pixelsPerUnit)*pad.w;
  c=mix(c,vec3(.20,.16,.14)*(1.+n3*.18),stain*.45);
 }
 }
 gl_FragColor=vec4(clamp(c,0.,1.),1.);
}`;
const WATER=COMMON+`
void main(){
 float dd=texture2D(depthMap,clamp(vP.xz/worldSize,vec2(0.),vec2(1.))).r*190.;
 float depth=smoothstep(0.,145.,dd);vec2 p=vP.xz;
 vec3 c=mix(vec3(.141,.345,.349),vec3(.039,.125,.172),depth);
 float wave=(noise(p/43.)-.5)*.018+sin(p.x*.17+p.y*.095+noise(p/31.)*3.8)*.0067*smoothstep(.05,.9,pixelsPerUnit);
 c+=wave*vec3(.7,1.,.9);
 float foam=(1.-smoothstep(.02,4.8,dd))*(.34+.33*noise(p/4.2));
 c=mix(c,vec3(.557,.651,.608),foam);gl_FragColor=vec4(c,1.);
}`;
const BUILDING=COMMON+`
void main(){vec3 n=normalize(vN);float diffuse=max(0.,dot(n,normalize(vec3(-.45,.81,-.37))));float detail=noise(vP.xz/.6);vec3 c=vC*(.52+.52*diffuse+.1*(detail-.5));gl_FragColor=vec4(c,1.);}
`;
export function createNativeRenderer(gl,canvas,camera,meta,field,depthImg,notify){
 const W=meta.width,D=meta.depth,CX=meta.chunksX,CZ=meta.chunksZ;
 let counter=0,created=0,start=0,moving=false,dirty=false,drawn=0,maxDrawLevel=0;
 function shader(t,s){const sh=gl.createShader(t);gl.shaderSource(sh,s);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));return sh}
 function program(f){const p=gl.createProgram();gl.attachShader(p,shader(gl.VERTEX_SHADER,VERT));gl.attachShader(p,shader(gl.FRAGMENT_SHADER,f));gl.bindAttribLocation(p,0,'position');gl.bindAttribLocation(p,1,'normal');gl.bindAttribLocation(p,2,'tint');gl.bindAttribLocation(p,3,'parentGeometry');gl.bindAttribLocation(p,4,'parentTint');gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));return {p,L:Object.fromEntries(['target','canvasPx','focal','dist','sn','cs','nearClip','farClip','worldSize','depthMap','pixelsPerUnit','placement','sitePads[0]','morph'].map(k=>[k,gl.getUniformLocation(p,k)]))}}
 const pl=program(LAND),pw=program(WATER),pb=program(BUILDING),models=new Map();
 const pads=new Float32Array(12*4);
 fetch('sites/models.json').then(r=>r.json()).then(async data=>{
 for(const [kind,m] of Object.entries(data)){const res=await fetch('sites/'+kind+(m.packed?'.qmesh.gz':'.qmesh'));if(!res.ok)throw Error('missing mesh '+kind);let bytes=await res.arrayBuffer();
  if(m.packed&&bytes.byteLength!==m.vertices*12){if(typeof DecompressionStream!=='function')throw Error('Compressed mesh decoding unavailable');bytes=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()}
  if(bytes.byteLength!==m.vertices*12)throw Error('Invalid model geometry length '+kind);
  const vb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,bytes,gl.STATIC_DRAW);models.set(kind,{vb,count:bytes.byteLength/12,height:m.height});notify()}
 }).catch(e=>console.warn('Sample models unavailable',e));
 function drawSites(){
  const span=camera.w/camera.scale;use(pb);
  for(const s of sites){let m=models.get(s.kind);if(!m||!showBuilding(s)||!reveal(s,span))continue;
   const y=field.height(s.x,s.z),r=s.w*.6;if(!camera.visibleBox(s.x-r,s.z-r,s.x+r,s.z+r,y,y+s.w*m.height))continue;
   gl.uniform4f(pb.L.placement,s.x,y+.1,s.z,s.w);gl.uniform1f(pb.L.morph,1);gl.disableVertexAttribArray(3);gl.disableVertexAttribArray(4);
   gl.bindBuffer(gl.ARRAY_BUFFER,m.vb);for(let a=0;a<3;a++)gl.enableVertexAttribArray(a);gl.vertexAttribPointer(0,3,gl.SHORT,true,12,0);gl.vertexAttribPointer(1,3,gl.BYTE,true,12,6);gl.vertexAttribPointer(2,3,gl.UNSIGNED_BYTE,true,12,9);gl.drawArrays(gl.TRIANGLES,0,m.count);
  }
 }
 const tex=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,depthImg);for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR);for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
 const S=28;
 function index(mask){
  const a=[];for(let j=0;j<S;j++)for(let i=0;i<S;i++){let x=j*(S+1)+i,b=x+1,c=x+S+1,d=c+1;a.push(x,c,b,b,c,d)}
  let q=(S+1)*(S+1);const sides=[Array.from({length:S+1},(_,i)=>i),Array.from({length:S+1},(_,i)=>i*(S+1)+S),Array.from({length:S+1},(_,i)=>S*(S+1)+S-i),Array.from({length:S+1},(_,i)=>(S-i)*(S+1))];
  for(let e=0;e<4;e++){const ids=sides[e];if(mask&(1<<e))for(let i=0;i<S;i++)a.push(ids[i],q+i,ids[i+1],ids[i+1],q+i,q+i+1);q+=S+1}
  const ib=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(a),gl.STATIC_DRAW);return {ib,count:a.length}
 }
 const indices=Array.from({length:16},(_,i)=>index(i));
 function model(v,ix=indices[0],terrain=true){const vb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,v,gl.STATIC_DRAW);return {vb,ib:ix.ib,count:ix.count,last:counter,terrain}}
 function bounds(l,i,j,parent=null){let a=W/(CX*2**l),b=D/(CZ*2**l),x=i*a,z=j*b,lo=Infinity,hi=-Infinity;
  for(let k=0;k<=6;k++)for(let m=0;m<=6;m++){let y=field.base(x+a*k/6,z+b*m/6);lo=Math.min(lo,y);hi=Math.max(hi,y)}
  return {l,i,j,x,z,x2:x+a,z2:z+b,lo:lo-61,hi:hi+61,span:a,p:null,children:null,state:"leaf",parent,ready:false}
 }
 const roots=[];const nodes=new Set();
 function coarseAt(parent,x,z){
  // Exact barycentric interpolation of parent's rendered triangle (not bilinear).
  const u=Math.max(0,Math.min(S,(x-parent.x)/(parent.x2-parent.x)*S)),v=Math.max(0,Math.min(S,(z-parent.z)/(parent.z2-parent.z)*S));
  const i=Math.min(S-1,Math.floor(u)),j=Math.min(S-1,Math.floor(v)),fx=u-i,fz=v-j;
  const ix=(j*(S+1)+i)*9,sy=(S+1)*9,raw=parent.raw;
  let ids,weights;if(fx+fz<=1){ids=[ix,ix+9,ix+sy];weights=[1-fx-fz,fx,fz]}else{ids=[ix+9,ix+sy,ix+sy+9];weights=[1-fz,1-fx,fx+fz-1]}
  return [1,3,4,5,6,7,8].map(k=>ids.reduce((a,n,i)=>a+raw[n+k]*weights[i],0))
 }
 function fill(n){
  if(n.ready)return;let dx=(n.x2-n.x)/S,dz=(n.z2-n.z)/S,offset=(S+1)*(S+1),v=new Float32Array((offset+4*(S+1))*16),raw=new Float32Array(offset*9),k=0,rk=0,peak=-Infinity;
  const e=2.2; // global normal derivative, independent of mesh resolution
  for(let j=0;j<=S;j++)for(let i=0;i<=S;i++){
   let x=n.x+i*dx,z=n.z+j*dz,h=field.height(x,z),gx=-(field.height(x+e,z)-field.height(x-e,z))/(2*e),gz=-(field.height(x,z+e)-field.height(x,z-e))/(2*e),l=Math.hypot(gx,1,gz),c=field.color(x,z);
   const own=[x,h,z,gx/l,1/l,gz/l,...c];const parent=n.parent?.raw?coarseAt(n.parent,x,z):[h,gx/l,1/l,gz/l,...c];
   raw.set(own,rk);rk+=9;v.set([...own,...parent],k);k+=16;peak=Math.max(peak,h)
  }
  n.raw=raw;n.empty=peak<-.02;n.ready=true;if(n.empty)return;
  const sides=[Array.from({length:S+1},(_,i)=>i),Array.from({length:S+1},(_,i)=>i*(S+1)+S),Array.from({length:S+1},(_,i)=>S*(S+1)+S-i),Array.from({length:S+1},(_,i)=>(S-i)*(S+1))];
  for(const side of sides)for(const idx of side){v.set(v.subarray(idx*16,idx*16+16),k);v[k+1]-=Math.max(3,Math.min(dx,dz)*1.4);v[k+9]-=Math.max(3,Math.min(dx,dz)*1.4);k+=16}
  n.p=model(v);if(n.l>0)nodes.add(n);
 }
 for(let j=0;j<CZ;j++)for(let i=0;i<CX;i++){let n=bounds(0,i,j);fill(n);roots.push(n)}
 const wi=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,wi);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array([0,2,1,1,2,3]),gl.STATIC_DRAW);
 const water=model(new Float32Array([0,0,0,0,1,0,0,0,0,W,0,0,0,1,0,0,0,0,0,0,D,0,1,0,0,0,0,W,0,D,0,1,0,0,0,0]),{ib:wi,count:6},false);
 function use(p){let L=p.L;gl.useProgram(p.p);gl.uniform3f(L.target,camera.x,camera.y,camera.z);gl.uniform2f(L.canvasPx,camera.w,camera.h);gl.uniform1f(L.focal,camera.f);gl.uniform1f(L.dist,camera.distance);gl.uniform1f(L.sn,camera.sin);gl.uniform1f(L.cs,camera.cos);gl.uniform1f(L.nearClip,Math.max(.8,camera.distance*.004));gl.uniform1f(L.farClip,camera.distance+W+D+5000);gl.uniform2f(L.worldSize,W,D);gl.uniform1f(L.pixelsPerUnit,camera.scale);gl.uniform1i(L.depthMap,0);gl.uniform1f(L.morph,1);gl.uniform4f(L.placement,0,0,0,1);if(L["sitePads[0]"]!==null){pads.fill(0);sites.filter(s=>showBuilding(s)&&reveal(s,camera.w/camera.scale)).sort((a,b)=>Math.hypot(a.x-camera.x,a.z-camera.z)-Math.hypot(b.x-camera.x,b.z-camera.z)).slice(0,12).forEach((s,i)=>pads.set([s.x,s.z,s.r,['heart','power','relay'].includes(s.kind)?1:0],i*4));gl.uniform4fv(L["sitePads[0]"],pads)}}
 function draw(m,l,morph=1,mask=0){if(!m)return;m.last=counter;drawn++;maxDrawLevel=Math.max(l,maxDrawLevel);gl.bindBuffer(gl.ARRAY_BUFFER,m.vb);
  let ix=m.terrain?indices[mask]:m;gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ix.ib);
  const stride=m.terrain?64:36;for(let a=0;a<3;a++){gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,3,gl.FLOAT,false,stride,a*12)}
  if(m.terrain){gl.enableVertexAttribArray(3);gl.enableVertexAttribArray(4);gl.vertexAttribPointer(3,4,gl.FLOAT,false,stride,36);gl.vertexAttribPointer(4,3,gl.FLOAT,false,stride,52);gl.uniform1f(pl.L.morph,morph)}
  else{gl.disableVertexAttribArray(3);gl.disableVertexAttribArray(4)}
  gl.drawElements(gl.TRIANGLES,ix.count,gl.UNSIGNED_SHORT,0)
 }
 function visible(n){return !n.empty&&camera.visibleBox(n.x,n.z,n.x2,n.z2,Math.max(0,n.lo),Math.max(0,n.hi))}
 function size(n){let p=camera.project((n.x+n.x2)/2,(n.z+n.z2)/2,(Math.max(0,n.lo)+n.hi)/2);return n.span*camera.f/Math.max(camera.distance*.27,p[2])}
 function children(n){return [bounds(n.l+1,n.i*2,n.j*2,n),bounds(n.l+1,n.i*2+1,n.j*2,n),bounds(n.l+1,n.i*2,n.j*2+1,n),bounds(n.l+1,n.i*2+1,n.j*2+1,n)]}
 function ensure(n){if(created<3&&(created===0||performance.now()-start<7)){fill(n);created++}}
 gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.clearColor(.039,.125,.172,1);
 return {render(opts={}){moving=!!opts.moving;counter++;created=0;start=performance.now();drawn=0;maxDrawLevel=0;dirty=false;
  gl.viewport(0,0,canvas.width,canvas.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);use(pw);draw(water,0);use(pl);let cut=planCut(roots,{visible,size,makeChildren:children,ensure,now:opts.now??performance.now(),moving});
  for(const q of cut.drawable)draw(q.n.p,q.n.l,q.morph,skirtMask(q.n,cut.drawable));
  dirty=cut.pending;drawSites();
  if(nodes.size>100){let a=[...nodes].sort((a,b)=>a.p.last-b.p.last);for(let n of a){if(cut.protectedNodes.has(n)||n.p.last>=counter-1)continue;gl.deleteBuffer(n.p.vb);n.p=null;n.raw=null;n.ready=false;nodes.delete(n);if(nodes.size<78)break}}
  if(dirty&&!moving)notify();return {maxDrawLevel,drawn,refining:dirty}
 }}
}
