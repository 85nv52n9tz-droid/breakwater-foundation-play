import {VS,FS,SKYV,SKYF,ZONLY} from './shaders.mjs';
const ratio=9/16,identity=()=>[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
export function matmul(A,B){const r=new Float32Array(16);for(let j=0;j<4;j++)for(let i=0;i<4;i++)for(let k=0;k<4;k++)r[i+j*4]+=A[i+k*4]*B[k+j*4];return r;}
export function mul(A,v){return [0,1,2,3].map(i=>A[i]*v[0]+A[i+4]*v[1]+A[i+8]*v[2]+A[i+12]*v[3]);}
const dot=(u,v)=>u.reduce((s,x,i)=>s+x*v[i],0),scale=(v,a)=>v.map(x=>x*a),norm=u=>scale(u,1/Math.hypot(...u)),sum=(u,v)=>u.map((x,i)=>x+v[i]),cross=(u,v)=>[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
function look(eye,target,roll){const f=norm(sum(target,scale(eye,-1))),s=norm(cross(f,[0,0,1])),u=cross(s,f),sr=sum(scale(s,Math.cos(roll)),scale(u,Math.sin(roll))),ur=sum(scale(u,Math.cos(roll)),scale(s,-Math.sin(roll))),z=scale(f,-1);
 return [sr[0],ur[0],z[0],0,sr[1],ur[1],z[1],0,sr[2],ur[2],z[2],0,-dot(sr,eye),-dot(ur,eye),-dot(z,eye),1];}
function inverse(A){let a=[0,1,2,3].map(i=>[A[i],A[i+4],A[i+8],A[i+12],...[0,1,2,3].map(j=>i===j?1:0)]);for(let i=0;i<4;i++){let k=i;for(let j=i+1;j<4;j++)if(Math.abs(a[j][i])>Math.abs(a[k][i]))k=j;[a[i],a[k]]=[a[k],a[i]];const q=a[i][i];for(let c=0;c<8;c++)a[i][c]/=q;for(let j=0;j<4;j++)if(j!==i){const v=a[j][i];for(let c=0;c<8;c++)a[j][c]-=v*a[i][c];}}return Float32Array.from([0,1,2,3].flatMap(i=>[0,1,2,3].map(j=>a[j][i+4])));}
function light(){const r=55,b=1,t=190,o=identity();o[0]=o[5]=1/r;o[10]=-2/(t-b);o[14]=-(t+b)/(t-b);return matmul(o,look([-58,-46,74],[0,0,0],0));}
export function recordedPose(fraction,departure=0){
 const a=-Math.PI/2+2*Math.PI*fraction,R=47+departure*18;
 const eye=[R*Math.cos(a),R*Math.sin(a),30.5+departure*8];
 const aim=[2.2+Math.cos(a+.52)*.88,Math.sin(a+.52)*.88,8.5];
 const f=1/Math.tan(Math.PI*.2),n=.35,b=420,p=[f/ratio,0,0,0,0,f,0,0,0,0,(b+n)/(n-b),-1,0,0,2*b*n/(n-b),0];
 const m=matmul(p,look(eye,aim,.045*Math.sin(a+.8)+.022));return {eye,vp:m};
}
// Native camera only. The fixed recording retains the projection it was baked with.
export function pose(fraction,departure=0,rate=1,exitSeconds=1.15){
 const a=-Math.PI/2+2*Math.PI*fraction, s=Math.sin(a),c=Math.cos(a);
 const R=47+2.1*Math.sin(2*a)+.85*Math.cos(3*a);
 const dR=4.2*Math.cos(2*a)-2.55*Math.sin(3*a);
 const tangent=norm([dR*c-R*s,dR*s+R*c,0]);
 const d=Math.min(1,Math.max(0,departure)), pull=d*d;
 const q=Math.max(.55,Math.min(1.85,rate));
 const angular=2*Math.PI*q/16, stride=Math.hypot(R,dR)*angular*d*exitSeconds+4*pull;
 const climb=(-1.55*s+1.04*Math.cos(2*a))*angular*d*exitSeconds+8*pull;
 const eye=[R*c+tangent[0]*stride,R*s+tangent[1]*stride,30.5+1.55*c+.52*Math.sin(2*a)+climb];
 const lead=2.7+.9*(q-1)+.65*Math.sin(a+.5)+10*pull;
 const aim=[2.2+.88*Math.cos(a+.52)+tangent[0]*lead,Math.sin(a+.52)*.88+tangent[1]*lead,8.5+4*pull];
 const bank=-Math.atan((R*Math.pow(2*Math.PI*q/16,2))/76)+.025*Math.sin(a+.8);
 const roll=bank*(1-pull);
 const f=1/Math.tan(Math.PI*.2),n=.35,b=420,p=[f/ratio,0,0,0,0,f,0,0,0,0,(b+n)/(n-b),-1,0,0,2*b*n/(n-b),0];
 return {eye,vp:matmul(p,look(eye,aim,roll))};
}
export function projection(vp,point){const [x,y,z,w]=mul(vp,[...point,1]);return [.5+.5*x/w,.5-.5*y/w,z/w,w];}
export function renderScene(canvas){const gl=canvas.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'high-performance'});if(!gl)throw Error('WebGL2 unavailable');
 const compile=(type,source)=>{const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;};
 const prog=(v,f)=>{const p=gl.createProgram();for(const s of [compile(gl.VERTEX_SHADER,v),compile(gl.FRAGMENT_SHADER,f)])gl.attachShader(p,s);gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));return p;};
 const mesh=prog(VS,FS),depth=prog(VS,ZONLY),sky=prog(SKYV,SKYF),L=light();
 const mat=(p,key,m)=>gl.uniformMatrix4fv(gl.getUniformLocation(p,key),false,m);let count=0;
 const tex=gl.createTexture(),fb=gl.createFramebuffer(),vao=gl.createVertexArray(),empty=gl.createVertexArray(),vbo=gl.createBuffer();gl.bindVertexArray(vao);
 gl.bindBuffer(gl.ARRAY_BUFFER,vbo);
 for(const [i,n,d] of [[0,3,0],[1,3,12],[2,3,24],[3,2,36]]){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,44,d);}
 const sz=1024;
 gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,sz,sz,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);
 for(const [a,b] of [[gl.TEXTURE_MIN_FILTER,gl.NEAREST],[gl.TEXTURE_MAG_FILTER,gl.NEAREST],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,a,b);
 gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,tex,0);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
 if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Shadow target unavailable');
 return {load(bytes){
  const src=new Float32Array(bytes);if(src.length%33!==0||src.length<99)throw Error('Invalid fixed world');count=src.length/11;
  gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,vbo);gl.bufferData(gl.ARRAY_BUFFER,src,gl.STATIC_DRAW);
  gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.viewport(0,0,sz,sz);gl.enable(gl.DEPTH_TEST);gl.clear(gl.DEPTH_BUFFER_BIT);
  gl.useProgram(depth);mat(depth,'vp',L);gl.drawArrays(gl.TRIANGLES,0,count);gl.bindFramebuffer(gl.FRAMEBUFFER,null);
 },paint(state){
  if(!count||gl.isContextLost())return;
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,canvas.width,canvas.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.disable(gl.DEPTH_TEST);gl.bindVertexArray(empty);gl.useProgram(sky);mat(sky,'inv',inverse(state.vp));gl.drawArrays(gl.TRIANGLES,0,3);
  gl.enable(gl.DEPTH_TEST);gl.bindVertexArray(vao);gl.useProgram(mesh);mat(mesh,'vp',state.vp);mat(mesh,'light',L);
  gl.uniform3fv(gl.getUniformLocation(mesh,'eye'),state.eye);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);gl.uniform1i(gl.getUniformLocation(mesh,'shadows'),0);gl.drawArrays(gl.TRIANGLES,0,count);
 }};
}
