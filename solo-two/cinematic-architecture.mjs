// Authored, preview-only Cauter Reach style detail. Fine geometry stays within
// the canonical approved footprint; no terrain, scout, route, or economy edits.
import * as T from './three.module.js';
import {Builder,random} from './environment-geometry.mjs';
const box=new T.BoxGeometry(1,1,1), cylinder=new T.CylinderGeometry(.5,.5,1,12), rock=new T.DodecahedronGeometry(.5,0);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const colors=[0xbaa58b,0xb18369,0xaaa99c,0xc7ad90,0x929e92,0x9c8875];
const roofs=[0x8d5743,0x62777b,0x837964,0x66584d,0x7f6155];
const steel=0x586567,cream=0xd5c6ac,rust=0x956048,glass=0x4f6873,concrete=0x8d8579;
export function cinematicHouse(s,height,{reclaimed=false}={}){
 const b=new Builder,r=random(s.seed??123),M=new T.Matrix4,q=new T.Quaternion,p=new T.Vector3(),scale=new T.Vector3(),e=new T.Euler();
 const w=s.w,d=s.d,cs=Math.cos(s.angle||0),sn=Math.sin(s.angle||0),world=(x,z)=>[s.x+x*cs+z*sn,s.z-x*sn+z*cs],gy=(x,z)=>height(...world(x,z))-s.y;
 const foundation=Math.max(...[-.47,.47].flatMap(x=>[-.47,.47].map(z=>gy(x*w,z*d))))+.06;
 const style=(s.seed??0)%colors.length,c=colors[style],roof=roofs[style%roofs.length];
 // Surviving blocks have real openings and inset window glazing. The damaged
 // blocks have absent floor and facade sections rather than painted windows.
 let kind=s.kind??0;if(kind>=4&&!reclaimed)kind=3;
 const intact=reclaimed&&kind!==3&&(s.type==='market'||s.type==='workshop'||((s.seed??0)%5<2));
 const floors=(w>6&&d>5)?(intact?2+r()*.7:1+r()*3):1+((kind===2||intact)&&w>4.4&&d>3.7?1:0);
 const n=Math.floor(floors),h=clamp(Math.min(w,d)*.61,1.75,3.25),maxh=n*h;
 function add(x,y,z,W,H,D,col,geo=box,rx=0,ry=0,rz=0){if(W<=0||H<=0||D<=0)return;M.compose(p.set(x,y,z),q.setFromEuler(e.set(rx,ry,rz)),scale.set(W,H,D));b.add(geo,col,M)}
 // Foundation skirts conform to the sampled terrain, staying inside footprint.
 const skirtPts=[[-w*.49,-d*.49],[-w*.49,d*.49],[w*.49,d*.49],[w*.49,-d*.49]],verts=[];
 for(let i=0;i<4;i++){let A=skirtPts[i],B=skirtPts[(i+1)%4];let a=[A[0],gy(...A)-.07,A[1]],aa=[A[0],foundation,A[1]],bb=[B[0],foundation,B[1]],z=[B[0],gy(...B)-.07,B[1]];verts.push(...a,...aa,...bb,...a,...bb,...z)}
 const skirt=new T.BufferGeometry();skirt.setAttribute('position',new T.Float32BufferAttribute(verts,3));skirt.computeVertexNormals();b.add(skirt,concrete,new T.Matrix4());skirt.dispose();
 add(0,foundation+.05,0,w*.98,.11,d*.98,concrete);
 const th=clamp(Math.min(w,d)*.045,.13,.22);
 for(let f=0;f<n;f++){
  let y=foundation+f*h, broken=!intact&&f>=Math.max(0,n-1),cut=broken?.64+r()*.26:1;
  if(f>0)add(0,y-.02,0,w*.93,.12,d*cut,c);
  for(let side of [-1,1]){
   for(let axis of [0,1]){
    let len=(axis===0?w:d)*.92,edge=(axis===0?d:w)*.46*side,bays=Math.max(1,Math.round(len/1.45)),sp=len/bays;
    const segment=(x,dy,span,H,col,depth=th,offset=0)=>{if(axis===0)add(x,y+dy,edge+side*offset,span,H,depth,col);else add(edge+side*offset,y+dy,x,depth,H,span,col)};
    for(let j=0;j<bays;j++){
     let x=-len/2+(j+.5)*sp,missing=broken&&((j+f+side+axis+style)%5===0);if(missing)continue;
     let door=f===0&&axis===0&&side===1&&j===Math.floor(bays/2),sill=door?0:h*.31,top=door?h*.77:h*.75,pi=Math.min(.25,sp*.23);
     segment(x-sp/2+pi/2,h/2,pi,h,c);
     if(!door)segment(x+pi*.45,sill*.5,sp-pi,sill,c);
     if(!broken||r()>.31)segment(x+pi*.45,(h+top)/2,sp-pi,h-top,c);
     // Recessed surviving glass/shutters; damaged facades remain genuinely open.
     if(intact){segment(x+pi*.42,(sill+top)/2,sp-pi-.10,top-sill-.07,door?roof:glass,.036,-th*.45);segment(x+pi*.42,(sill+top)/2,.045,top-sill,steel,.035,.014)}
     else if(r()>.55)segment(x+pi*.42,(sill+top)/2,.06,top-sill,steel,.043,0);
     segment(x+pi*.42,sill+.018,sp-pi,.07,cream,.18,.035);
     if(!door&&r()>.35)segment(x+pi*.42,top+.025,sp-pi,.075,steel,.17,.025);
     if(intact&&f===0&&axis===0&&side===1&&j%2===0){segment(x+pi*.42,h*.84,sp*.77,.10,roof,.26,.12)}
    }
    segment(len/2-.08,h*.49,.16,h,c);segment(0,h-.055,len,.10,cream);
   }
  }
 }
 const top=foundation+maxh;
 if(intact||kind===1||kind===2){
  // Faded corrugation, ridge seam, surviving roofing footprints, and roof vents.
  let rise=clamp(Math.min(w,d)*.12,.3,.75),tilt=Math.atan2(rise,w*.46);
  for(let side of [-1,1]){
   let range=intact?1:.6+r()*.36;if(!intact&&side===1&&kind===2)range=.37;
   const ry=top+rise*.5,dz=(range-1)*d*.45,wide=w*.49/Math.cos(tilt);add(side*w*.235,ry,dz,wide,.12,d*.92*range,roof,box,0,0,-side*tilt);
   for(let j=0;j<Math.floor(d*.92*range/.42);j++)add(side*w*.235,ry+.07,dz-d*.46*range+.16+j*.42,wide,.035,.055,cream,box,0,0,-side*tilt);
  }
  add(0,top+rise+.045,0,.13,.09,d*.94,steel);
  add(w*.27,top+rise*.35+.34,-d*.25,.36,.75,.37,rust);
  add(w*.27,top+rise*.35+.72,-d*.25,.44,.09,.47,steel);
 }else{
  for(let k=0;k<6;k++){let x=(r()-.5)*w*.78,z=(r()-.5)*d*.78;add(x,top-.34+r()*.45,z,.065,.55+r()*.6,.067,rust,box,r()*.2,r()*3,r()*.15)}
  add(-w*.25,top-.13,d*.08,w*.40,.13,d*.78,c,box,0,.015,.09);
 }
 // Local surviving utility material and carefully contained rubble.
 if(intact){
  add(w*.24,foundation+.43,-d*.28,.62,.71,.55,steel);
  add(w*.24,foundation+.82,-d*.28,.67,.06,.60,roof);
  add(-w*.25,foundation+.23,d*.35,.61,.35,.55,roof);
  // Projecting window signs sit close to the façade, inside the reserved lot.
  add(0,foundation+h*.83,d*.46,w*.43,.24,.11,0x3d6662);
 }else for(let i=0;i<18;i++){let x=(r()-.5)*w*.88,z=(r()-.5)*d*.88,rad=.12+r()*.42;add(x,Math.max(foundation,gy(x,z))+rad*.23,z,rad,rad*.65,rad*.89,[concrete,c,roof,rust][i%4],rock,r(),r()*6,r())}
 return b.geometry();
}

// Apply the compact Reach-style finish to the exact original qmesh HQ without
// changing vertices or geometry. Dominant-normal UVs are local space only;
// the globe/Redwing and model colors are intentionally untouched.
export function decorateOriginalHQ(T,root,texture){
 let touched=0,clones=new Map();root?.traverse(o=>{if(!o.isMesh||!o.geometry?.attributes?.position||o.name?.includes('signal')||o.material?.isMeshBasicMaterial)return;
  let g=o.geometry,ps=g.attributes.position,ns=g.attributes.normal;if(!g.attributes.color||!ps||!ns)return;
  // Earth globe is the only part with spherical radial normals and dense Earth
  // pigment; caller marks its name and suppresses the architectural treatment.
  if(o.userData.noReachPatina||o.parent?.userData.noReachPatina)return;
  if(!g.attributes.uv){let uv=new Float32Array(ps.count*2),scale=6.4;for(let i=0;i<ps.count;i++){
   let x=ps.getX(i),y=ps.getY(i),z=ps.getZ(i),nx=Math.abs(ns.getX(i)),ny=Math.abs(ns.getY(i)),nz=Math.abs(ns.getZ(i));
   if(ny>=nx&&ny>=nz){uv[i*2]=x*scale;uv[i*2+1]=z*scale}else if(nx>=nz){uv[i*2]=z*scale;uv[i*2+1]=y*scale}else{uv[i*2]=x*scale;uv[i*2+1]=y*scale}
  }g.setAttribute('uv',new T.BufferAttribute(uv,2));}
  let original=o.material;if(!original?.isMeshStandardMaterial)return;let m=clones.get(original);if(!m){m=original.clone();clones.set(original,m)}o.material=m;
  // Use bump only to preserve the exact original vertex-painted hue.
  m.bumpMap=texture;m.bumpScale=.012;m.roughness=.72;m.roughnessMap=null;m.metalness=.13;m.needsUpdate=true;touched++;
 });
 return touched;
}

// Small occupied survivor camp inside an existing abandoned footprint. Canvas
// tent and salvaged supplies replace only close scenery of eligible reclaimed
// lots; nothing is added on a route, resource node or protected HQ pad.
export function cinematicCamp(s,height){
 const b=new Builder,r=random(s.seed),M=new T.Matrix4,q=new T.Quaternion,p=new T.Vector3(),sz=new T.Vector3(),e=new T.Euler(),w=s.w,d=s.d;
 let a=s.angle||0,cs=Math.cos(a),sn=Math.sin(a),gy=(x,z)=>height(s.x+x*cs+z*sn,s.z-x*sn+z*cs)-s.y,base=Math.max(...[-.35,.35].flatMap(x=>[-.35,.35].map(z=>gy(x*w,z*d))))+.035;
 function add(x,y,z,W,H,D,c,geo=box,rx=0,ry=0,rz=0){if(W<=0||H<=0||D<=0)return;M.compose(p.set(x,y,z),q.setFromEuler(e.set(rx,ry,rz)),sz.set(W,H,D));b.add(geo,c,M)}
 let tw=w*.65,td=d*.65,h=Math.min(1.5,tw*.64),ridge=base+h+.20;add(0,base+.03,0,w*.86,.10,d*.84,0x847967);
 for(let side of [-1,1]){let tilt=Math.atan2(h,tw*.5);add(side*tw*.25,base+h*.52,0,tw*.54/Math.cos(tilt),.075,td,side<0?0xc0b18d:0xa89e7b,box,0,0,-side*tilt);
  for(let t of [-.42,.39])add(side*tw*.47,base+.14,t*td,.075,.32,.07,0x726353);
  add(side*tw*.23,base+h*.55,-td*.49,tw*.55/Math.cos(tilt),.055,.075,0xb7a787,box,0,0,-side*tilt);
 }
 add(0,base+h*.55,-td*.45,.065,h*1.03,.065,steel);
 add(0,base+h*.93,0,.075,.075,td*.97,0x785849);
 for(let k=0;k<3;k++){let x=-w*.40+k*w*.18,z=d*.34,ww=Math.min(.47,w*.14);add(x,base+.19,z,ww,.38,.34,k%2?0x9b7857:0xb08d68);add(x,base+.39,z,ww+.03,.035,.37,0x705e49);}
 add(w*.34,base+.20,-d*.31,.33,.42,.34,0x727d75,cylinder);add(w*.34,base+.44,-d*.31,.35,.06,.36,cream,cylinder);
 if(d>3.5){add(w*.32,base+.65,d*.36,.04,1.26,.04,steel,cylinder);add(w*.32,base+1.25,d*.36,.19,.13,.14,0xe0c28d);}
 return b.geometry();
}
