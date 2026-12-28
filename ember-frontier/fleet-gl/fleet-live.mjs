const light = `#version 300 es
precision mediump float;
in highp vec3 objPos;
in vec3 n,col,em;
in vec2 surface;
uniform highp vec2 viewing;
out vec4 rgba;
vec3 srgb(vec3 x){return mix(x*12.92,1.055*pow(max(x,0.),vec3(1./2.4))-.055,step(vec3(.0031308),x));}
void main(){
  // Restrained clearcoat and matte cutout finish, attached to the model.
  highp vec3 Q=objPos, dx=dFdx(Q), dy=dFdy(Q);
  float span=max(length(dx),length(dy));
  vec3 gross=normalize(n);
  float powered=max(step(.025,max(max(em.r,em.g),em.b)),1.-step(.115,surface.x));
  float micro=(1.-smoothstep(.0028,.016,span))*(1.-powered);
  float metal=smoothstep(.47,.89,surface.x), rough=surface.y;
  float enamel=(1.-metal)*(1.-smoothstep(.50,.71,rough))*(1.-powered);
  float cavity=(1.-powered)*smoothstep(.65,.83,rough)*(1.-metal);
  highp float brushX=Q.z*124.+Q.x*38.+sin(Q.y*33.)*.56;
  highp float brushY=Q.y*107.-Q.x*68.+sin(Q.z*18.)*.6;
  float brush=sin(brushX)*sin(brushY);
  vec3 g=cos(brushX)*sin(brushY)*vec3(.30,.03,1.0)+sin(brushX)*cos(brushY)*vec3(-.48,.60,.1);
  g-=gross*dot(g,gross);
  vec3 N=normalize(gross+g*micro*(.025+.05*metal));
  vec3 V=vec3(0,viewing.x,-viewing.y);
  vec3 warm=normalize(vec3(-.48,.88,-.22)), cool=normalize(vec3(.66,.47,.58));
  float k=max(0.,dot(N,warm)), j=max(0.,dot(N,cool)), z=max(0.,dot(N,V));
  float coated=pow(max(0.,dot(N,normalize(warm+V))),mix(42.,10.,rough));
  float rim=pow(1.-z,3.4);
  float fillCoat=pow(max(0.,dot(N,normalize(cool+V))),mix(43.,9.,rough));
  float panelVariation=sin(Q.x*22.+Q.z*13.)*cos(Q.y*32.+Q.z*5.);
  vec3 illumination=vec3(.222,.241,.266)+vec3(.72,.672,.621)*k+vec3(.200,.253,.305)*j+.073*z;
  vec3 paint=col*illumination*(1.+micro*brush*(.025+.029*metal)+panelVariation*.055*(1.-powered));
  paint*=1.-cavity*(.12+.15*(1.-k));
  vec3 alloyTint=mix(vec3(.53),clamp(col*1.38+vec3(.065),0.,1.),metal*.44);
  vec3 metalSpec=alloyTint*(coated*vec3(.290,.267,.233)+fillCoat*vec3(.148,.168,.199))*(.24+.87*metal)*(1.-cavity);
  vec3 dielectric=(vec3(.105,.099,.089)*coated+vec3(.040,.047,.057)*fillCoat)*enamel;
  float contour=rim*(.028+.074*metal+.032*enamel)*(k+j*.56);
  vec3 val=paint + metalSpec + dielectric + alloyTint*contour + em;
  rgba=vec4(srgb(clamp(val,0.,1.)),1.);
}`;
const proj=`
uniform vec2 yaw,roll;
uniform highp vec2 viewing;
vec3 transform(vec3 v){
 float x=v.x*roll.x-v.y*roll.y,y=v.x*roll.y+v.y*roll.x;
 return vec3(x*yaw.x+v.z*yaw.y,y,-x*yaw.y+v.z*yaw.x);
}
vec4 project(vec3 u){return vec4(u.x,0.88294759*u.z+viewing.y*u.y,-(viewing.x*u.y-viewing.y*u.z)*.43,1.);}
`;
const vert=`#version 300 es
precision highp float;
layout(location=0) in vec3 p;layout(location=1) in vec3 norm;
layout(location=2) in vec3 ink;layout(location=3) in vec3 emission;layout(location=4) in vec2 rawSurface;
out highp vec3 objPos;
out vec3 n,col,em;out vec2 surface;
${proj}
void main(){gl_Position=project(transform(p/16000.));objPos=p/16000.;n=transform(norm);col=ink;em=emission;surface=rawSurface;}`;
// Broad satin workshop-strip reflections, restrained object-space wear. AI uses
// unchanged original shader; this treatment follows the player fleet only.
const satinLight=light.replace('  vec3 val=paint + metalSpec + dielectric + alloyTint*contour + em;',`  vec3 R=reflect(-V,N);
  float strip=pow(max(0.,dot(R,normalize(vec3(-.28,.86,.31)))),mix(24.,7.,rough));
  float wide=pow(max(0.,dot(R,normalize(vec3(.74,.52,-.11)))),mix(31.,9.,rough));
  vec3 reflected=alloyTint*(strip*.19+wide*.085)*metal*(1.-powered);
  vec3 val=paint + metalSpec + dielectric + alloyTint*contour + em + reflected;`);
const sableVert=vert.replace('out highp vec3 objPos;', 'layout(location=5) in float rawRole; out highp vec3 objPos; out mediump float roleTint;').replace('surface=rawSurface;', 'surface=rawSurface; roleTint=rawRole;');
const sableLight=satinLight.replace('pow(1.-z,3.4)','pow(max(0.,1.-z),3.4)').replace('in highp vec3 objPos;', 'in highp vec3 objPos; in mediump float roleTint; uniform float sableThrottle;').replace('  rgba=', "  // A reflected warm strip under the lit, smoked cockpit cover.\n  // Only this ship's designated material vertices can opt in.\n  float glass = smoothstep(.73,.81,roleTint);\n  float canopyAmber = smoothstep(.85,.94,roleTint);\n  highp float s = Q.x + .48*Q.z - (.017 + .083*viewing.y + .019*dot(N,cool));\n  float hover = (1.-smoothstep(.018,.075,abs(s)))*.52 +\n                (1.-smoothstep(.003,.016,abs(s+.015)))*.25;\n  float edgeFall = smoothstep(-.25,-.125,Q.z)*(1.-smoothstep(.225,.352,Q.z));\n  float viewShift = .58 + .42*pow(max(0.,dot(N,normalize(warm+V))),2.3);\n  vec3 tint = mix(vec3(.142,.096,.137),vec3(.238,.137,.050),canopyAmber);\n  val += glass*tint*(hover*edgeFall*viewShift + .22*fillCoat + rim*.098);\n  // Small operating glow on portions of existing fairing fillets.\n  // Port amber / starboard violet remain distinct and fall off outside the seam.\n  float wingBand = smoothstep(.08,.18,roleTint)*(1.-smoothstep(.51,.69,roleTint));\n  float edge = Q.x < 0. ? -.38 : .216;\n  float seamZone = .29 + .71*(1.-smoothstep(.014,.098,abs(Q.z-edge)));\n  vec3 runTint = Q.x < 0. ? vec3(.153,.073,.021) : vec3(.102,.053,.157);\n  float rimDirection = .51+.49*max(dot(N,warm),dot(N,cool));\n  val += wingBand*runTint*seamZone*rimDirection;\n  // Nacelle casing: heat bands and amber bounce stop at the real exhaust mouth.\n  highp float rail = length(vec2(abs(Q.x)-.17161,Q.y+.04449));\n  highp float trimRail = 1.6*length(vec2(Q.x,Q.y+.05508));\n  highp float radius = min(rail,trimRail);\n  float envelope = smoothstep(.742,.793,-Q.z)*(1.-smoothstep(.889,.905,-Q.z));\n  float nozzle = envelope*smoothstep(.046,.053,radius)*(1.-smoothstep(.083,.103,radius));\n  float lip = smoothstep(.045,.059,radius)*(1.-smoothstep(.079,.096,radius));\n  float groove = .56+.44*sin(Q.z*291.+radius*153.);\n  float direction=.45+.55*max(dot(N,warm),.48*dot(N,cool));\n  float finish = nozzle*lip*direction;\n  float hotEdge=(1.-smoothstep(.009,.030,abs(radius-.067)))*finish;\n  val+=vec3(.050,.036,.023)*finish*groove + vec3(.142,.073,.028)*hotEdge*(.29+.71*sableThrottle);\n  val-=vec3(.013,.011,.009)*nozzle*(1.-groove);\n  rgba=");
const trailsV=`#version 300 es
precision highp float;
layout(location=0) in vec4 p;uniform float power;
out float f;
${proj}
void main(){gl_Position=project(transform(p.xyz)); f=p.w*power;}`;
const trailsF=`#version 300 es
precision mediump float;in float f;out vec4 rgba;
void main(){vec3 c=mix(vec3(.32,.61,.60),vec3(.99,.83,.51),f);rgba=vec4(c*f*.65,f*.65);}`;
// Alpha One archives store RFC 1952 single-member gzip at existing mesh paths.
const unpackMesh=async response=>{
 const raw=await response.arrayBuffer(),magic=new Uint8Array(raw,0,Math.min(raw.byteLength,3));
 // Fetch can already decode HTTP Content-Encoding; raw local authoring meshes also work.
 if(magic.length!==3||magic[0]!==31||magic[1]!==139||magic[2]!==8)return raw;
 if(typeof DecompressionStream!=='function')throw Error('Native gzip unavailable; use rendered ship fallback');
 if(raw.byteLength<18)throw Error('Truncated fleet gzip');
 const size=new DataView(raw).getUint32(raw.byteLength-4,true);
 if(size<52||size>12582912)throw Error('Invalid fleet gzip size');
 const stream=new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'));
 const decoded=await new Response(stream).arrayBuffer();
 if(decoded.byteLength!==size)throw Error('Fleet mesh decoded size differs');
 return decoded;
};
export function createFleetLive(canvas,{redwingFinish=false,steadyLighting=false,inspection=false}={}){
 const g=canvas.getContext('webgl2',{alpha:true,antialias:true,depth:true,preserveDrawingBuffer:true,premultipliedAlpha:true,powerPreference:'low-power'});
 if(!g){document.body.dataset.glError="no-webgl2";return null;}
 const compile=(type,src)=>{const s=g.createShader(type);g.shaderSource(s,src);g.compileShader(s);if(!g.getShaderParameter(s,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(s));return s;};
 function program(v,f){const p=g.createProgram(),a=compile(g.VERTEX_SHADER,v),b=compile(g.FRAGMENT_SHADER,f);g.attachShader(p,a);g.attachShader(p,b);g.linkProgram(p);g.deleteShader(a);g.deleteShader(b);if(!g.getProgramParameter(p,g.LINK_STATUS))throw Error(g.getProgramInfoLog(p));return {p,yaw:g.getUniformLocation(p,'yaw'),roll:g.getUniformLocation(p,'roll'),power:g.getUniformLocation(p,'power'),sableThrottle:g.getUniformLocation(p,'sableThrottle'),viewing:g.getUniformLocation(p,'viewing')};}
 let sable=null;
 const scoutLight=light.replace('float micro=(1.-smoothstep(.0028,.016,span))*(1.-powered);','float micro=0.;').replace('vec3 val=paint + metalSpec + dielectric + alloyTint*contour + em;','vec3 val=paint + .33*metalSpec + .38*dielectric + alloyTint*contour*.5 + em;');
 const inspectVert=s=>inspection?s.replace('vec4(u.x,0.88294759*u.z+viewing.y*u.y,','vec4(.78*u.x,.78*(viewing.x*u.z+viewing.y*u.y),'):s;
 const hull=program(inspectVert(vert),steadyLighting?scoutLight:satinLight),trail=program(inspectVert(trailsV),trailsF),assets=new Map(),jobs=new Map();
 const trailVao=g.createVertexArray(),trailBuffer=g.createBuffer();
 g.bindVertexArray(trailVao);g.bindBuffer(g.ARRAY_BUFFER,trailBuffer);g.enableVertexAttribArray(0);g.vertexAttribPointer(0,4,g.FLOAT,false,16,0);g.bindVertexArray(null);
 const evict=(k)=>{const v=assets.get(k);if(!v)return;g.deleteBuffer(v.v);g.deleteBuffer(v.i);g.deleteVertexArray(v.vao);assets.delete(k);};
 let lost=false;
 canvas.addEventListener('webglcontextlost',()=>{lost=true;});
 async function prepare(id){
  if(lost||!/^[a-z0-9-]+$/.test(id))return false;
  if(assets.has(id))return true;
  if(jobs.has(id))return jobs.get(id);
  const job=(async()=>{try{
   // Preserve save/store IDs. The richer Redwing remains an explicit art-only opt-in.
   const artwork=id==='redwing-script'?'redwing-codex-v1':id;
   const getMesh=(name)=>fetch(new URL('./meshes/'+name+'.mesh?v='+(name==='ashglass-sablewing'?'ashglass-final-v3':'fleet-material-v2')+'-packed-gzip-v1&fleet-ai-material-review-1&fleet-geometry-detail-1&satin-codex-v2&fleet-realism-v1',import.meta.url));
   let response;
   try{response=await getMesh(artwork);}catch(e){if(artwork===id)throw e;}
   if(artwork!==id&&!response?.ok)response=await getMesh(id);if(!response.ok){document.body.dataset.glError='HTTP '+response.status+' '+id;return false;}
   const bytes=await unpackMesh(response),d=new DataView(bytes);
   const n=d.getUint32(0,true),count=d.getUint32(4,true),bits=d.getUint32(8,true),pins=d.getUint32(12,true),start=16+pins*12;
   if(lost||n>200000||pins>12||![16,32].includes(bits)||start+n*18+count*(bits/8)!==bytes.byteLength)return false;
   const va=g.createVertexArray(),v=g.createBuffer(),i=g.createBuffer(),trail=[];
   for(let j=0;j<pins;j++){const x=d.getFloat32(16+j*12,true),y=d.getFloat32(20+j*12,true),z=d.getFloat32(24+j*12,true);trail.push(x,y,z,1,x,y,z-.125,0);}
   g.bindVertexArray(va);g.bindBuffer(g.ARRAY_BUFFER,v);g.bufferData(g.ARRAY_BUFFER,new Uint8Array(bytes,start,n*18),g.STATIC_DRAW);
   for(const [a,l,type,norm,o] of [[0,3,g.SHORT,false,0],[1,3,g.BYTE,true,6],[2,3,g.UNSIGNED_BYTE,true,9],[3,3,g.UNSIGNED_BYTE,true,12],[4,2,g.UNSIGNED_BYTE,true,15]]){
    g.enableVertexAttribArray(a);g.vertexAttribPointer(a,l,type,norm,18,o);
   }
   if(id==='ashglass-sablewing'){
    g.enableVertexAttribArray(5);g.vertexAttribPointer(5,1,g.UNSIGNED_BYTE,true,18,17);
    sable??=program(inspectVert(sableVert),sableLight);
   }
   g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,i);g.bufferData(g.ELEMENT_ARRAY_BUFFER,new Uint8Array(bytes,start+n*18),g.STATIC_DRAW);g.bindVertexArray(null);
   assets.set(id,{vao:va,v,i,count,type:bits===16?g.UNSIGNED_SHORT:g.UNSIGNED_INT,trail:new Float32Array(trail)});
   while(assets.size>5)evict(assets.keys().next().value);
   return true;
  }catch(e){document.body.dataset.glError=String(e);return false;}finally{jobs.delete(id);}})();
  jobs.set(id,job);return job;
 }
 function draw(id,heading,bank,exhaust=0,elevation=62){
  const model=assets.get(id);if(!model||lost||g.isContextLost())return false;
  const size=inspection?640:192;if(canvas.width!==size||canvas.height!==size){canvas.width=canvas.height=size;}
  const v=elevation*Math.PI/180,vx=Math.sin(v),vy=Math.cos(v);
  // Fixed map foreshortening prevents a vertical squeeze or dip as the view crosses the horizon.
  const yaw=inspection?heading+Math.PI/2:Math.atan2(Math.cos(heading),-Math.sin(heading)/0.88294759),r=bank*Math.PI/180;
  const orient=(s)=>{g.useProgram(s.p);g.uniform2f(s.yaw,Math.cos(yaw),Math.sin(yaw));g.uniform2f(s.roll,Math.cos(r),Math.sin(r));g.uniform2f(s.viewing,vx,vy);};
  g.viewport(0,0,size,size);g.enable(g.DEPTH_TEST);g.depthMask(true);g.disable(g.BLEND);g.clearColor(0,0,0,0);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);
  const localHull=id==='ashglass-sablewing'&&sable?sable:hull;orient(localHull);if(localHull===sable)g.uniform1f(sable.sableThrottle,Math.min(1,Math.max(0,exhaust)));g.bindVertexArray(model.vao);g.drawElements(g.TRIANGLES,model.count,model.type,0);
  if(exhaust>.01&&model.trail.length){
   orient(trail);g.uniform1f(trail.power,exhaust);g.bindVertexArray(trailVao);g.bindBuffer(g.ARRAY_BUFFER,trailBuffer);g.bufferData(g.ARRAY_BUFFER,model.trail,g.DYNAMIC_DRAW);
   g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE_MINUS_SRC_ALPHA);g.depthMask(false);g.drawArrays(g.LINES,0,model.trail.length/4);g.depthMask(true);g.disable(g.BLEND);
  }
  g.bindVertexArray(null);return true;
 }
 return {prepare,draw,dispose(){lost=true;for(const k of assets.keys())evict(k);g.deleteBuffer(trailBuffer);g.deleteVertexArray(trailVao);g.deleteProgram(hull.p);g.deleteProgram(trail.p);if(sable)g.deleteProgram(sable.p);g.getExtension('WEBGL_lose_context')?.loseContext();}};
}
