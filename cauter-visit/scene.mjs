import {VS,FS,SKYV,SKYF,ZONLY} from './shaders.mjs';
function drawVisible(gl,count,hidden){
 let i=0;
 for(const {first,count:n} of hidden??[]){
  if(first>i)gl.drawArrays(gl.TRIANGLES,i,first-i);
  i=first+n;
 }
 if(i<count)gl.drawArrays(gl.TRIANGLES,i,count-i);
}
const identity=()=>[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
export function matmul(A,B){const r=new Float32Array(16);for(let j=0;j<4;j++)for(let i=0;i<4;i++)for(let k=0;k<4;k++)r[i+j*4]+=A[i+k*4]*B[k+j*4];return r;}
export function mul(A,v){return [0,1,2,3].map(i=>A[i]*v[0]+A[i+4]*v[1]+A[i+8]*v[2]+A[i+12]*v[3]);}
const dot=(u,v)=>u.reduce((s,x,i)=>s+x*v[i],0),scale=(v,a)=>v.map(x=>x*a),norm=u=>scale(u,1/Math.hypot(...u)),sum=(u,v)=>u.map((x,i)=>x+v[i]),cross=(u,v)=>[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
export function look(eye,target,roll){const f=norm(sum(target,scale(eye,-1))),s=norm(cross(f,[0,0,1])),u=cross(s,f),sr=sum(scale(s,Math.cos(roll)),scale(u,Math.sin(roll))),ur=sum(scale(u,Math.cos(roll)),scale(s,-Math.sin(roll))),z=scale(f,-1);
 return [sr[0],ur[0],z[0],0,sr[1],ur[1],z[1],0,sr[2],ur[2],z[2],0,-dot(sr,eye),-dot(ur,eye),-dot(z,eye),1];}
function inverse(A){let a=[0,1,2,3].map(i=>[A[i],A[i+4],A[i+8],A[i+12],...[0,1,2,3].map(j=>i===j?1:0)]);for(let i=0;i<4;i++){let k=i;for(let j=i+1;j<4;j++)if(Math.abs(a[j][i])>Math.abs(a[k][i]))k=j;[a[i],a[k]]=[a[k],a[i]];const q=a[i][i];for(let c=0;c<8;c++)a[i][c]/=q;for(let j=0;j<4;j++)if(j!==i){const v=a[j][i];for(let c=0;c<8;c++)a[j][c]-=v*a[i][c];}}return Float32Array.from([0,1,2,3].flatMap(i=>[0,1,2,3].map(j=>a[j][i+4])));}
function light(){const r=55,b=1,t=190,o=identity();o[0]=o[5]=1/r;o[10]=-2/(t-b);o[14]=-(t+b)/(t-b);return matmul(o,look([-58,-46,74],[0,0,0],0));}
export function walkCamera(eye,aim,ratio,vertical=73){
 const f=1/Math.tan(vertical*Math.PI/360),n=.12,b=420,p=[f/ratio,0,0,0,0,f,0,0,0,0,(b+n)/(n-b),-1,0,0,2*b*n/(n-b),0];
 return {eye,vp:matmul(p,look(eye,aim,0))};
}
export function projection(vp,point){const [x,y,z,w]=mul(vp,[...point,1]);return [.5+.5*x/w,.5-.5*y/w,z/w,w];}
export function renderScene(canvas){const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'high-performance'});if(!gl)throw Error('WebGL2 unavailable');
 const compile=(type,source)=>{const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;};
 const prog=(v,f)=>{const p=gl.createProgram();for(const s of [compile(gl.VERTEX_SHADER,v),compile(gl.FRAGMENT_SHADER,f)])gl.attachShader(p,s);gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));return p;};
 const mesh=prog(VS,FS),depth=prog(VS,ZONLY),sky=prog(SKYV,SKYF),L=light();
 const mat=(p,key,m)=>gl.uniformMatrix4fv(gl.getUniformLocation(p,key),false,m);let count=0;
 const tex=gl.createTexture(),fb=gl.createFramebuffer(),vao=gl.createVertexArray(),empty=gl.createVertexArray(),vbo=gl.createBuffer();gl.bindVertexArray(vao);
 gl.bindBuffer(gl.ARRAY_BUFFER,vbo);
 for(const [i,n,d] of [[0,3,0],[1,3,12],[2,3,24],[3,2,36]]){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,44,d);}
 const sz=1536;
 gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,sz,sz,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);
 for(const [a,b] of [[gl.TEXTURE_MIN_FILTER,gl.NEAREST],[gl.TEXTURE_MAG_FILTER,gl.NEAREST],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,a,b);
 gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,tex,0);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
 if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Shadow target unavailable');
 return {kind:'native',load(bytes){
  const src=new Float32Array(bytes);if(src.length%33!==0||src.length<99)throw Error('Invalid fixed world');count=src.length/11;
  gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,vbo);gl.bufferData(gl.ARRAY_BUFFER,src,gl.STATIC_DRAW);
  gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.viewport(0,0,sz,sz);gl.enable(gl.DEPTH_TEST);gl.clear(gl.DEPTH_BUFFER_BIT);
  gl.useProgram(depth);mat(depth,'vp',L);gl.drawArrays(gl.TRIANGLES,0,count);gl.bindFramebuffer(gl.FRAMEBUFFER,null);
 },paint(state){
  if(!count||gl.isContextLost())return;
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,canvas.width,canvas.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.disable(gl.DEPTH_TEST);gl.bindVertexArray(empty);gl.useProgram(sky);mat(sky,'inv',inverse(state.vp));gl.drawArrays(gl.TRIANGLES,0,3);
  gl.enable(gl.DEPTH_TEST);gl.bindVertexArray(vao);gl.useProgram(mesh);mat(mesh,'vp',state.vp);mat(mesh,'light',L);
  gl.uniform3fv(gl.getUniformLocation(mesh,'eye'),state.eye);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);gl.uniform1i(gl.getUniformLocation(mesh,'shadows'),0);drawVisible(gl,count,state.hideRanges);
 }};
}

// Compatibility keeps the exact original triangles and first-person movement.
// Its simpler light pass omits the sampled sun-shadow texture, not any geometry.
export function renderCompat(canvas){
 const g=canvas.getContext('webgl',{alpha:false,antialias:false,powerPreference:'high-performance'});
 if(!g)throw Error('WebGL unavailable');
 let p=g.createProgram(),vbo=g.createBuffer(),count=0;
 const src=[
  [g.VERTEX_SHADER,`precision highp float;
   attribute vec3 a, n, color; attribute vec2 finish;
   uniform mat4 vp; uniform vec3 eye;
   varying vec3 c,pt; varying float N,e,land;
   void main(){pt=a;c=color;e=finish.y;land=finish.x;
   N=max(0.,dot(normalize(n),normalize(vec3(-.56,-.45,.71))));gl_Position=vp*vec4(a,1.);}`],
  [g.FRAGMENT_SHADER,`precision mediump float;
   varying vec3 c,pt;varying float N,e,land;uniform vec3 eye;
   void main(){float distanceToEye=length(pt-eye);
   vec2 q=abs(pt.xy)-vec2(10.7,9.3);float nearHeart=exp(-length(max(q,0.))*.48);
   float smallAO=(1.-smoothstep(.38,.9,pt.z))*.31*nearHeart;
   float d=(.87+.073*sin(pt.x*6.71+pt.y*1.73)+.060*cos(pt.y*6.22-pt.z*9.49));
   vec3 ca=c*d*(.63+.42*N-smallAO)+c*max(0.,e)*.26;
   if(e<-.5)ca=mix(ca,c*.94,.65);
   gl_FragColor=vec4(mix(ca,vec3(.54,.62,.66),min(.73,distanceToEye*.0039)),1.);}`]
 ];
 for(const [type,source] of src){
  const s=g.createShader(type);g.shaderSource(s,source);g.compileShader(s);
  if(!g.getShaderParameter(s,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(s));
  g.attachShader(p,s);
 }
 g.linkProgram(p);if(!g.getProgramParameter(p,g.LINK_STATUS))throw Error(g.getProgramInfoLog(p));
 const m=g.getUniformLocation(p,'vp'),eye=g.getUniformLocation(p,'eye');
 g.bindBuffer(g.ARRAY_BUFFER,vbo);g.useProgram(p);
 for(const [key,n,i] of [['a',3,0],['n',3,12],['color',3,24],['finish',2,36]]){
  const k=g.getAttribLocation(p,key);if(k<0)continue;g.enableVertexAttribArray(k);g.vertexAttribPointer(k,n,g.FLOAT,false,44,i);
 }
 g.enable(g.DEPTH_TEST);g.clearColor(.50,.60,.65,1);
 return {
  kind:'compat',
  load(bytes){const a=new Float32Array(bytes);if(a.length%33||a.length<99)throw Error('Invalid world');
   count=a.length/11;g.bufferData(g.ARRAY_BUFFER,a,g.STATIC_DRAW);},
  paint(s){g.viewport(0,0,canvas.width,canvas.height);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);g.uniformMatrix4fv(m,false,s.vp);g.uniform3fv(eye,s.eye);drawVisible(g,count,s.hideRanges);}
 };
}
