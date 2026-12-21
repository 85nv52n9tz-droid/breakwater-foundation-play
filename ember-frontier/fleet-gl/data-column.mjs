import {attackBeat,gatherBatch} from '../work-rhythm.mjs?rev=2';
const vert=`#version 300 es
precision highp float;
layout(location=0) in vec3 point;
layout(location=1) in vec3 tone;
layout(location=2) in float opacity;
out mediump vec4 ink;
void main(){
 gl_Position=vec4(point.x,point.y+point.z*.29,-point.z*.72,1.);
 ink=vec4(tone,opacity);
}`;
const frag=`#version 300 es
precision mediump float;
in mediump vec4 ink;
out vec4 rgba;
void main(){rgba=ink;}`;
const cap=t=>Math.max(0,Math.min(1,t)),TAU=Math.PI*2, mod=(a,b)=>((a%b)+b)%b;
const point=(r,y,a)=>[r*Math.cos(a),y,r*Math.sin(a)];
export function columnState(kind,age,reduced=false){
 const down=kind==='attack',beat=attackBeat(age,reduced);
 return {down,clock:beat.t,arrival:down?beat.front:1,beat,
  packet:i=>down?cap(beat.head-i*.06):(gatherBatch(age,i,reduced)?.p??1)};

}
export function buildColumn({kind,age,radius,reduced=false}){
 const o=columnState(kind,age,reduced),R=radius,time=reduced?0:age*.001;
 const solid=[],haze=[];
 // Deep coloured bands, bright edges and translucent inner walls keep the rings readable.
 const [metal,rim,glass,accent]=o.down
  ?[[.66,.15,.18],[1,.74,.67],[.29,.049,.085],[1,.94,.83]]
  :[[.12,.32,.23],[.75,1,.85],[.05,.17,.13],[.95,1,.87]];
 const vert=(s,p,c,A)=>s.push(...p,...c,A);
 const shades=(base,angle,push=.0)=>{
  const gain=.68+.32*(.5+.5*Math.cos(angle-.92));
  return base.map((v,i)=>cap(v*gain+push*(i===0?1:.8)));
 };
 function smoothSides(stream,Y,layers,rot,op,count=28,cut=false){
  for(let j=0;j<layers.length-1;j++){
   const [r0,y0,col0]=layers[j],[r1,y1,col1]=layers[j+1];
   for(let i=0;i<count;i++){
    if(cut&&i%8===7)continue;
    const a=rot+i*TAU/count,b=rot+(i+1)*TAU/count;
    const aa=point(r0,Y+y0,a),ab=point(r0,Y+y0,b),ba=point(r1,Y+y1,a),bb=point(r1,Y+y1,b);
    const c0=shades(col0,a),c1=shades(col0,b),c2=shades(col1,a),c3=shades(col1,b);
    vert(stream,aa,c0,op);vert(stream,ab,c1,op);vert(stream,bb,c3,op);
    vert(stream,aa,c0,op);vert(stream,bb,c3,op);vert(stream,ba,c2,op);
   }
  }
 }
 const ring=(Y,r,w,thickness,rotate,op,body=solid)=>{
  // Rounded double bevel, satin sidewall, and a thin lit flange.
  smoothSides(body,Y,[[r-thickness,-w*.94,glass],[r,-w*.51,metal],[r,w*.15,metal],[r-thickness*.22,w,rim],[r-thickness,w*.87,glass]],rotate,op,24,true);
 };
 function pearl(y,r,h,rot,op,offset=0,depth=0,body=solid){
  const before=body.length,dim=r/R,sections=dim<.13?4:dim<.28?5:7,steps=dim<.13?8:dim<.28?12:18;
  const layers=[];
  for(let n=0;n<=sections;n++){
   const t=n/sections,rr=Math.max(.02,Math.sin(t*Math.PI)**.79);
   const col=n<1?glass:n<3?metal:n<5?rim:accent;
   layers.push([r*rr,(2*t-1)*h,col]);
  }
  smoothSides(body,y,layers,rot,op,reduced?12:steps);
  for(let n=before;n<body.length;n+=7){body[n]+=offset;body[n+2]+=depth;}
 }
 const start=.70,end=-.70,travel=p=>start+(end-start)*p;
 const spin=time*(o.down?1:-1);
 ring(start,R*.93,R*.079,R*.20,spin*2.6,o.down?.56:.71);
 if(o.down){
  const beat=o.beat;
  if(beat.charge>0){
   const charge=beat.charge;
   pearl(start-.018,R*(.20+.43*charge),.018+.018*charge,spin*7,.46+.50*charge);
   ring(start-.028-charge*.16,R*(1.13-.38*charge),R*.055,R*.21,-spin*4,.52,haze);
  }
  if(beat.fire){
   const tail=beat.tail,front=beat.front;
   const center=(tail+front)*.5, extent=(front-tail)*.70;
   // A continuous luminous pulse: rounded front and dark red skirt, not a column of facets.
   pearl(travel(center),R*.44,extent,spin*6,.92);
   pearl(travel(center),R*.64,extent*1.10,spin*5,.25,0,0,haze);
   for(let k=0;k<3;k++){
    const p=front-.035-k*.085;if(p<tail||p<0)continue;
    ring(travel(p),R*(1.04-k*.18),R*.049,R*.21,spin*5+k*.47,.87-k*.13);
   }
   if(front>.025&&front<.995)pearl(travel(front),R*.44,.034,spin*6,.92);
  }
  if(beat.impact){
   const q=beat.hit;
   ring(end,R*(.95+2.4*q),R*.032,R*.18,spin*.9,(1-q)*.87,haze);
   ring(end+.016,R*(.55+1.28*q),R*.037,R*.21,-spin,(1-q)*.72,haze);
   if(q<.38)pearl(end+.028,R*(.41+.26*q),.035,spin*7,(1-q)*.86);
  }
 }else{
  ring(end,R*1.28,R*.071,R*.23,-spin*2,.78);
  ring(end+.046,R*1.04,R*.031,R*.16,spin*3,.40,haze);
  for(let i=0;i<3;i++){
   const batch=gatherBatch(age,i,reduced);if(!batch)continue;
   const {p,alpha,progress}=batch,rot=spin*4+i*TAU/3;
   if(alpha<.025)continue;
   for(let j=0;j<3;j++){
    const radial=R*(.76-.51*progress),a=rot+j*TAU/3,dy=j*.024;
    const x=Math.cos(a)*radial,z=Math.sin(a)*radial;
    pearl(travel(p)-dy,R*(j===0?.37:.23),j===0?.043:.028,a,alpha*(j===0?.94:.74),x,z);
    if(j===0)pearl(travel(p)-dy,R*.47,.055,a,alpha*.22,x,z,haze);
   }
   for(let j=0;j<3;j++){
    const angle=rot+j*TAU/3,radial=R*(.96-.70*progress);
    pearl(travel(p)-.05-j*.013,R*(j%2?.068:.092),.010,angle,alpha*.56,Math.cos(angle)*radial,Math.sin(angle)*radial,haze);
   }
   ring(travel(p)-.034,R*(.88-.29*progress),R*.051,R*.19,-rot,alpha*.66,haze);
  }
 }
 return {solid:new Float32Array(solid),haze:new Float32Array(haze)};
}
export function createDataColumn(canvas){
 try{
  const g=canvas.getContext('webgl2',{alpha:true,antialias:true,depth:true,premultipliedAlpha:true,preserveDrawingBuffer:true,powerPreference:'low-power'});
  if(!g)return null;
  const program=g.createProgram();
  for(const [source,type] of [[vert,g.VERTEX_SHADER],[frag,g.FRAGMENT_SHADER]]){
   const s=g.createShader(type);g.shaderSource(s,source);g.compileShader(s);
   if(!g.getShaderParameter(s,g.COMPILE_STATUS))return null;
   g.attachShader(program,s);g.deleteShader(s);
  }
  g.linkProgram(program);if(!g.getProgramParameter(program,g.LINK_STATUS))return null;
  const buffer=g.createBuffer(),vao=g.createVertexArray();
  g.bindVertexArray(vao);g.bindBuffer(g.ARRAY_BUFFER,buffer);
  for(const [at,size,offset] of [[0,3,0],[1,3,12],[2,1,24]]){g.enableVertexAttribArray(at);g.vertexAttribPointer(at,size,g.FLOAT,false,28,offset);}
  g.useProgram(program);
  function draw(frame){
   if(g.isContextLost())return false;
   const mesh=buildColumn(frame);
   g.viewport(0,0,canvas.width,canvas.height);g.enable(g.DEPTH_TEST);g.depthMask(true);
   g.enable(g.BLEND);g.blendFuncSeparate(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA,g.ONE,g.ONE_MINUS_SRC_ALPHA);
   g.clearColor(0,0,0,0);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);
   g.bindVertexArray(vao);
   for(const [data,write] of [[mesh.solid,true],[mesh.haze,false]]){
    if(!data.length)continue;g.depthMask(write);g.bufferData(g.ARRAY_BUFFER,data,g.DYNAMIC_DRAW);g.drawArrays(g.TRIANGLES,0,data.length/7);
   }
   g.depthMask(true);return !g.isContextLost();
  }
  return {draw};
 }catch{return null;}
}
