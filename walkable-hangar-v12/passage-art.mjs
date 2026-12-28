import {InstancedMesh,Mesh,Box,Cylinder,Steel,Group} from './approved-hq-render-library.mjs';
const col=(color,metalness=.45,roughness=.69,emissive=0,emissiveIntensity=0)=>new Steel({color,metalness,roughness,emissive,emissiveIntensity});
const dark=col(0x1c2629,.67),edge=col(0x52636a,.66),floor=col(0x313a3b,.62),gold=col(0x867448,.5),ink=col(0x0f151b,.35),canvas=col(0x252f3a,.1,.95),blue=col(0x2f4a61,.56),light=col(0x637a75,.38,.59,0x5d937d,1.5);
function at(parent,g,m,x,y,z){
 const a=new Mesh(g,m);a.position.set(x,y,z);parent.add(a);return a;
}
const cube=(p,m,x,y,z,w,h,d)=>at(p,new Box(w,h,d),m,x,y,z);
const cyl=(p,m,x,y,z,r,h,s=10)=>at(p,new Cylinder(r,r,h,s),m,x,y,z);
export function bulkhead(parent,z,preview=false){
 const p=new Group();p.position.z=z;parent.add(p);
 for(const x of [-1.71,1.71]){
  cube(p,dark,x,1.55,0,.56,3.10,.37);cube(p,edge,x*.92,1.55,.20,.12,3.10,.13);
  cube(p,ink,x*1.04,1.55,.25,.12,1.32,.12);
  cube(p,light,x*1.04,1.55,.32,.038,1.05,.03);
  for(const y of [.25,1.02,2.1,2.79])cyl(p,gold,x*.95,y,.23,.038,.046,8).rotation.x=Math.PI/2;
 }
 cube(p,dark,0,3.03,0,3.55,.39,.49);cube(p,edge,0,2.825,.04,3.16,.088,.29);
 cube(p,light,0,2.869,.255,1.06,.034,.029);
 cube(p,edge,0,.061,.06,3.34,.12,.42);
 const many=[];
 for(const side of [-1,1]){
  const c=new Group();p.add(c);many.push(c);
  cube(c,dark,0,1.43,0,1.48,2.76,.19);
  for(const f of [-1,1]){
   cube(c,edge,0,1.45,f*.108,1.26,2.54,.032);
   cube(c,floor,0,1.45,f*.128,1.15,2.43,.027);
   cube(c,ink,0,.50,f*.15,1.14,.41,.027);
   for(let n=0;n<6;n++)cube(c,dark,-.45+n*.18,.49,f*.17,.10,.22,.032);
   cube(c,gold,side*-.44,1.53,f*.154,.097,.35,.06);
   cube(c,ink,side*.693,1.43,f*.125,.071,2.63,.046);
   for(const y of [.32,2.55])for(const x of [-.49,.49])cyl(c,gold,x,y,f*.15,.027,.037,8).rotation.x=Math.PI/2;
  }
 }
 return v=>many.forEach((x,i)=>{x.position.x=(i?1:-1)*(.742+v*1.48);x.visible=v<.998});
}
export function serviceDeck(parent,stairs){
 const p=new Group();parent.add(p);const {x,w,start,len,count,rise,deckEnd}=stairs,dy=len/count;
 for(let i=0;i<count;i++){
  const h=(i+1)*rise/count,y=start+(i+.5)*dy;
  cube(p,dark,x,h*.5,-y,w,h,dy+.005);
  cube(p,edge,x,h-.028,-(y-.020),w+.024,.054,dy*.93);
  cube(p,gold,x,h+.001,-(y-dy*.42),w-.115,.01,.021);
 }
 const ya=start+len;
 cube(p,dark,x,rise*.5,-(ya+deckEnd)*.5,w,rise,deckEnd-ya);
 cube(p,edge,x,rise,-(ya+deckEnd)*.5,w+.033,.055,deckEnd-ya);
 for(const k of [-1,1]){
  const u=x+k*(w*.5+.04);
  for(let i=0;i<4;i++){
   const y=start+i*len/3,h=i*.36;
   cyl(p,dark,u,h+.51,-y,.035,1.05,8);cyl(p,gold,u,h+.994,-y,.052,.073,8);
  }
 }
 cube(p,dark,x,rise+.45,-deckEnd,w,.89,.35);
 cube(p,edge,x,rise+.91,-deckEnd,w,.098,.41);
 for(let i=0;i<3;i++){
  const u=x+(i-1)*.62,z=-deckEnd+.14,c=col([0x30505a,0x5e4930,0x3d4661][i],.46,.60,[0x49a999,0xbd874f,0x747dba][i],.72);
  cube(p,ink,u,rise+.90,z,.54,.51,.123);
  cube(p,c,u,rise+.92,z+.07,.43,.35,.019);
  for(let j=0;j<3;j++)cube(p,light,u-.15+j*.062,rise+.743,z+.09,.033,.013,.016);
 }
 // Batch static stair components by profile and material.
 const buckets=new Map();
 for(const o of [...p.children]){
  const key=o.material.uuid+o.geometry.type;
  if(!buckets.has(key))buckets.set(key,[]);
  buckets.get(key).push(o);
 }
 for(const group of buckets.values()){
  if(group.length<2)continue;
  const first=group[0],box=first.geometry.type==='BoxGeometry';
  const mesh=new InstancedMesh(box?new Box(1,1,1):new Cylinder(1,1,1,8),first.material,group.length);
  group.forEach((o,i)=>{
   const d=o.geometry.parameters;
   o.scale.set(box?d.width:d.radiusTop,d.height,box?d.depth:d.radiusTop);
   o.updateMatrix();mesh.setMatrixAt(i,o.matrix);p.remove(o);o.geometry.dispose();
  });
  p.add(mesh);
 }
}
// Smooth cross-sections, cut as real meshes rather than box silhouettes.
const ref=new Box(1,1,1);
const Geo=Object.getPrototypeOf(Box.prototype).constructor, Attr=ref.attributes.position.constructor;
ref.dispose();
function loft(parent,mat,rings,sides=12){
 const pts=[],faces=[];
 for(const [cx,y,cz,rx,rz] of rings)for(let j=0;j<sides;j++){
  const a=j*Math.PI*2/sides;pts.push(cx+rx*Math.cos(a),y,cz+rz*Math.sin(a));
 }
 for(let r=1;r<rings.length;r++)for(let j=0;j<sides;j++){
  const a=(r-1)*sides+j,b=(r-1)*sides+(j+1)%sides,c=a+sides,d=b+sides;
  faces.push(a,b,c,b,d,c);
 }
 const geom=new Geo();geom.setAttribute('position',new Attr(Float32Array.from(pts),3));
 geom.setIndex(faces);geom.computeVertexNormals();return at(parent,geom,mat,0,0,0);
}
const leather=col(0x40484e,.03,.88),leatherWear=col(0x515b63,.08,.82),rubber=col(0x161d23,.04,.92),tread=col(0x272e33,.02,.94),cloth=col(0x364451,.03,.96),clothSeam=col(0x4a5964,.04,.91);
const capsule=(p,m,x,y,z,rx,ry,rz)=>loft(p,m,Array.from({length:9},(_,i)=>{
 const a=i*Math.PI/8;return [x,y+Math.cos(a)*ry,z,rx*Math.max(.001,Math.sin(a)),rz*Math.max(.001,Math.sin(a))];
 }));
function glove(parent,side){
 const g=new Group();g.position.set(0,-.254,-.018);g.rotation.z=side*.085;parent.add(g);
 loft(g,leather,[[0,.032,0,.042,.031],[0,.006,0,.043,.032],[0,-.02,-.008,.049,.027],[side*.004,-.049,-.013,.048,.025],[side*.004,-.066,-.018,.041,.021],[0,-.080,-.018,.028,.015],[0,-.083,-.018,.001,.001]]);
 const thumb=capsule(g,leather,-side*.052,-.047,-.006,.017,.044,.016);thumb.rotation.z=-side*.31;
 const lens=[.034,.042,.038,.026];
 for(let i=0;i<4;i++){
  const x=side*(-.024+i*.020),y=-.073-(i===1?.003:0),z=-.02,l=lens[i];
  loft(g,leather,[[x,y+.009,z,.011,.014],[x,y-.01,z-.003,.0108,.013],[x,y-l*.63,z+.003,.0100,.011],[x+side*.001,y-l*.9,z+.011,.009,.010],[x+side*.001,y-l,z+.015,.001,.001]],10);
  capsule(g,leatherWear,x,y+.004,z-.011,.0095,.014,.0046);
 }
 capsule(g,leatherWear,0,-.023,-.028,.032,.029,.007);
 for(const x of [-.023,0,.023])capsule(g,rubber,x,-.044,-.032,.009,.011,.005);
}
function boot(parent){
 const b=new Group();b.position.set(0,-.418,-.026);parent.add(b);
 loft(b,rubber,[[0,.013,-.151,.046,.044],[0,-.007,-.148,.067,.061],[0,-.029,-.145,.064,.061]]);
 loft(b,rubber,[[0,-.046,-.052,.001,.001],[0,-.046,-.056,.066,.15],[0,-.031,-.056,.077,.152],[0,-.022,-.055,.073,.147]].reverse());
 loft(b,leather,[[0,.094,.035,.040,.042],[0,.069,.034,.057,.056],[0,.034,.015,.059,.075],[0,.008,-.039,.067,.132],[0,-.017,-.057,.072,.145],[0,-.03,-.057,.066,.138],[0,-.034,-.058,.001,.001]]);
 capsule(b,leatherWear,0,-.005,-.137,.063,.029,.060);
 for(let i=0;i<4;i++)capsule(b,clothSeam,0,.035-.010*i,-.023-.021*i,.041,.0035,.005);
 for(const side of [-1,1])for(let i=0;i<5;i++)cube(b,tread,side*.066,-.043,-.143+i*.044,.018,.014,.023);
}
export function suit(){
 const p=new Group();
 function limb(side,arm){
  const a=new Group();p.add(a);a.position.set(side*(arm?.244:.116),arm?-.44:-.73,arm?-.17:.095);
  loft(a,cloth,arm?[[0,.020,0,.049,.053],[0,-.059,0,.062,.059],[0,-.173,0,.055,.049],[0,-.259,0,.042,.041]]:
   [[0,.055,0,.077,.089],[0,-.072,0,.086,.096],[0,-.199,0,.077,.079],[0,-.367,0,.064,.068]]);
  const k=new Group();k.position.set(0,arm?-.233:-.365,arm?-.033:-.054);a.add(k);
  loft(k,cloth,arm?[[0,.020,0,.041,.043],[0,-.058,0,.054,.047],[0,-.173,.008,.041,.037],[0,-.251,-.012,.037,.032]]:
   [[0,.050,0,.059,.071],[0,-.038,0,.065,.066],[0,-.147,.004,.066,.067],[0,-.307,.012,.053,.054],[0,-.407,.021,.044,.045]]);
  if(arm){loft(k,canvas,[[0,-.137,.006,.046,.043],[0,-.148,.006,.05,.045],[0,-.165,.004,.043,.041],[0,-.178,.004,.047,.042],[0,-.19,.002,.042,.04]]);capsule(k,clothSeam,0,-.208,-.007,.044,.035,.041);glove(k,side);}
  else{capsule(k,canvas,0,-.011,-.057,.057,.085,.025);boot(k);}
  return [a,k];
 }
 const legs=[limb(-1,false),limb(1,false)],arms=[limb(-1,true),limb(1,true)];
 return {mesh:p,update(m,amp){
  p.position.set(m.x,1.65+m.gz,-m.y);p.rotation.y=m.yaw-Math.PI/2;
  p.visible=m.pitch<-.17;
  const t=m.tread*(Math.PI*2/1.76);
  for(let i=0;i<2;i++){
   const wave=Math.sin(t+Math.PI*i)*amp;
   legs[i][0].rotation.x=.19+.25*wave;legs[i][1].rotation.x=-.10-Math.max(0,wave)*.32;
   arms[i][0].rotation.x=.27-.21*wave;arms[i][0].rotation.z=(i?1:-1)*.045;
   arms[i][1].rotation.x=.24+Math.max(0,-wave)*.22;
  }
 }};
}
