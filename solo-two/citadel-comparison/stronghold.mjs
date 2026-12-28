import * as T from '../three.module.js';
import {Builder,random} from '../environment-geometry.mjs';
// #37 only: one terrain-founded industrial Citadel complex. World metres, Y up.
// Old integrated core remains at its exact former origin; new extensions are deliberately staggered.
export const COMPLEX_LIMIT=Object.freeze({minX:-21,maxX:21,minZ:-24,maxZ:19});
export const complexContains=(x,z,anchor)=>{let u=x-anchor.x,v=z-anchor.z;return (Math.abs(u)<18.5&&v>-20&&v<14)||(Math.abs(u)<7.5&&v>-24&&v<-12)||(Math.abs(u)>10&&Math.abs(u)<20.8&&v>=-4&&v<16.5)};
export function strongholdGeometry(anchor,height){
 const b=new Builder,accent=new Builder,spin=new Builder,blade2=new Builder,rand=random(373737),X=anchor.x,Z=anchor.z,Y=height(X,Z),rbase=new T.BoxGeometry(1,1,1),up=new T.Vector3(0,1,0),M=new T.Matrix4(),q=new T.Quaternion(),one=new T.Vector3(1,1,1);
 const ground=(x,z)=>height(x+X,z+Z)-Y;
 const charcoal=[0x242323,0x34302d,0x3e3833,0x26282a,0x4a4137],iron=[0x4b443a,0x615345,0x46362e,0x58473a],oxide=[0x632d24,0x733b2a,0x552920,0x8a4632],black=0x161719,red=0xc83c24,redDark=0x792a23;
 function add(g,o,x,y,z,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0,c=charcoal[0]){M.compose(new T.Vector3(X+x,Y+y,Z+z),q.setFromEuler(new T.Euler(rx,ry,rz)),new T.Vector3(sx,sy,sz));o.add(g,c,M)}
 function box(x,y,z,w,h,d,c=charcoal[0],ry=0,rx=0,rz=0,o=b){add(rbase,o,x,y,z,w,h,d,rx,ry,rz,c)}
 function rod(a,c,ra,rb,col=charcoal[0],segments=7,o=b){let p=new T.Vector3(...a),v=new T.Vector3(...c),d=v.clone().sub(p);if(d.length()<.001)return;M.compose(p.add(v).multiplyScalar(.5).add(new T.Vector3(X,Y,Z)),q.setFromUnitVectors(up,d.clone().normalize()),one);o.add(new T.CylinderGeometry(rb,ra,d.length(),segments,1),col,M)}
 function cyl(x,y,z,ra,rb,h,col,seg=12,o=b){add(new T.CylinderGeometry(ra,rb,h,seg),o,x,y,z,1,1,1,0,0,0,col)}
 function ring(x,y,z,r,t,col,seg=32,o=b){add(new T.TorusGeometry(r,t,6,seg),o,x,y,z,1,1,1,-Math.PI/2,0,0,col)}
 function polygon(points,h,col,x,y,z,ry=0,o=b){const s=new T.Shape;points.forEach((p,i)=>i?s.lineTo(...p):s.moveTo(...p));s.closePath();add(new T.ExtrudeGeometry(s,{depth:h,steps:1,bevelEnabled:true,bevelSegments:1,bevelSize:.055,bevelThickness:.04}),o,x,y,z,1,1,1,-Math.PI/2,0,ry,col)}
 function rim(cx,cz,rx,rz,top,seed=0){let pts=[],p=[],n=12;
  for(let j=0;j<n;j++){let a=j*Math.PI*2/n,r=1+.07*Math.sin(j*3.4+seed);pts.push([cx+Math.cos(a)*rx*r,cz+Math.sin(a)*rz*r])}
  const tri=(a,b,c)=>p.push(...a,...b,...c);
  for(let j=0;j<n;j++){let a=pts[j],c=pts[(j+1)%n],u=[X+a[0],Y+top,Z+a[1]],v=[X+c[0],Y+top,Z+c[1]],w=[u[0],Y+ground(...a)-.18,u[2]],e=[v[0],Y+ground(...c)-.18,v[2]];tri([X+cx,Y+top,Z+cz],v,u);tri(u,v,w);tri(v,e,w)}
  let g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.computeVertexNormals();b.add(g,0x44392f,new T.Matrix4());
  for(let k=0;k<42;k++){let a=rand()*Math.PI*2,x=cx+Math.cos(a)*rx*(.9+rand()*.17),z=cz+Math.sin(a)*rz*(.9+rand()*.17),r=.18+rand()*.65;add(new T.IcosahedronGeometry(r,1),b,x,ground(x,z)+r*.05,z,1,.48,.75,rand(),rand()*6,rand(),[0x544437,0x463a30,0x362f2a,0x695344][k%4])}
 }
 function footing(cx,cz,rx,rz){let y=ground(cx,cz);for(let j=0;j<16;j++){let a=j*Math.PI/8;y=Math.max(y,ground(cx+Math.cos(a)*rx*.86,cz+Math.sin(a)*rz*.86))}rim(cx,cz,rx,rz,y+.03);return y+.07}
 // Rear spire rises from a real contour terrace immediately behind the original intake/rotor.
 const tx=0,tz=-13.9,ty=footing(tx,tz,7.6,8.9);
 let silhouette=[{y:0,r:5.7,h:1.0},{y:1,r:5.2,h:4.1},{y:5.1,r:4.5,h:4.6},{y:9.7,r:3.8,h:5.0},{y:14.7,r:3.0,h:3.9},{y:18.6,r:2.1,h:2.9},{y:21.5,r:1.25,h:2.5}];
 for(let [j,s] of silhouette.entries()){
  cyl(tx,ty+s.y+s.h*.5,tz,s.r*.88,s.r,s.h-.05,charcoal[j%5],12);
  ring(tx,ty+s.y+.12,tz,s.r*.96,.18,iron[j%4],36);
  ring(tx,ty+s.y+s.h-.10,tz,s.r*.87,.14,charcoal[(j+2)%5],32);
  // ring segments, narrow red warning ribbons and metal overlapping plates recessed into the bevel.
  for(let k=0;k<12;k++){let a=k*Math.PI/6,r=s.r*.92,ux=Math.cos(a),uz=Math.sin(a),x=tx+ux*r,z=tz+uz*r;
    let h=s.h*.76;
    box(x,ty+s.y+s.h*.50,z,s.r*.38,h,.20,charcoal[(j+k)%5],-a+Math.PI/2,0,.02*(rand()-.5));
    if((k+j)%3!==1){box(x+ux*.16,ty+s.y+s.h*.48,z+uz*.16,s.r*.27,h*.64,.115,black,-a+Math.PI/2);for(let v=0;v<8;v++)box(x+ux*.23,ty+s.y+s.h*.20+v*h*.075,z+uz*.23,s.r*.23,.055,.10,iron[(v+k)%4],-a+Math.PI/2)}
    for(let v of [-1,1])box(x+ux*.24,ty+s.y+s.h*.20+v*.12,z+uz*.24,.17,.08,.09,redDark,-a+Math.PI/2,0,0,accent);
  }
 }
 // Giant armored vertical load-bearing ribs. The curved outer arms wrap around the tower instead of a simple stacked cylinder.
 for(let k=0;k<7;k++){let a=k*Math.PI*2/7+.1,ux=Math.cos(a),uz=Math.sin(a);
   let px=tx+ux*(7.3+(k%2)*.6),pz=tz+uz*7.3,gy=ground(px,pz);
   let p=[px,gy+.1,pz],r=[tx+ux*6.1,ty+5.1,tz+uz*6.1],s=[tx+ux*5.1,ty+11.6,tz+uz*5.1],t=[tx+ux*3.9,ty+17.5,tz+uz*3.9],v=[tx+ux*1.7,ty+22.8,tz+uz*1.7];
   for(let i=1,A=[p,r,s,t,v];i<A.length;i++){rod(A[i-1],A[i],.62-i*.07,.54-i*.075,charcoal[(k+i)%5],7);let u=A[i],w=A[i-1];rod([w[0]-uz*.28,w[1],w[2]+ux*.28],[u[0]-uz*.28,u[1],u[2]+ux*.28],.16,.13,iron[(k+i)%4],6)}
   // strong exposed oxblood cables run down the outer tower, with discontinuous luminous cores (not a neon tower).
   for(let side of [-1,1]){let A=[v,t,s,r,p].map((u,i)=>[u[0]+side*uz*.31+ux*.30,u[1]+.09,u[2]-side*ux*.31+uz*.30]);for(let i=1;i<A.length;i++){rod(A[i-1],A[i],.21,.18,oxide[(k+i)%4],7);let a=A[i-1],c=A[i];rod([a[0]+ux*.12,a[1],a[2]+uz*.12],[c[0]+ux*.12,c[1],c[2]+uz*.12],.073,.055,red,6,accent)}}
   // lower roots reach out as planted buttresses, thick black conduits disappear into dark earth.
   let qx=tx+ux*9.3,qz=tz+uz*9.3;if(ground(qx,qz)>-5){rod(p,[qx,ground(qx,qz)+.03,qz],.52,.11,0x252322,7)}
 }
 // Crown contains a recessed animated machine drum and fractured antenna rails; no clean glass or smooth chrome.
 cyl(tx,ty+24.1,tz,1.55,1.75,.55,charcoal[2],20);ring(tx,ty+24.44,tz,1.64,.18,iron[1],32);
 cyl(tx,ty+24.58,tz,1.11,1.18,.32,0x16171a,16,spin);ring(tx,ty+24.76,tz,.95,.08,redDark,20,spin);
 for(let j=0;j<12;j++){let a=j*Math.PI/6,r=.82;box(tx+Math.cos(a)*r,ty+24.79,tz+Math.sin(a)*r,.14,.23,.43,iron[j%4],-a+Math.PI/2,0,0,spin);if(j%3===1)box(tx+Math.cos(a)*1.11,ty+24.86,tz+Math.sin(a)*1.11,.1,.12,.17,red, -a,0,0,accent)}
 for(let j=0;j<4;j++){let a=j*Math.PI/2+.4;rod([tx+Math.cos(a)*1.42,ty+24.25,tz+Math.sin(a)*1.42],[tx+Math.cos(a)*1.82,ty+26.1+rand()*.6,tz+Math.sin(a)*1.82],.13,.055,0x44352d,6)}
 // Two asymmetric industrial wings along the clearing edges, integrated equipment instead of buildings pasted to pads.
 for(let side of [-1,1]){
  let x=side*14.2,z=side<0?-.8:2.7,y=footing(x,z,4.8,7.0);let h=side<0?5.7:7.4;
  // fractured low plinth, layered stepped sintered metal housing
  const pts=[[-4,-4.6],[-1.9,-6.3],[2.6,-5.8],[4.1,-3.4],[4.1,4.2],[1.5,5.4],[-3.4,5.0],[-4.0,2.7]];
  polygon(pts,.26,charcoal[2],x,y,z);polygon(pts.map(p=>[p[0]*.88,p[1]*.88]),h*.66,charcoal[0],x,y+.26,z);
  polygon(pts.map(p=>[p[0]*.74,p[1]*.76]),.35,iron[0],x,y+h*.66,z);
  // broken stepped side shell and ribbed external ventilation, red power cables climb into ducts
  for(let face of [-1,1]){let xx=x+face*3.70;box(xx,y+2.05,z,.22,3.15,7.8,0x181719);for(let k=0;k<13;k++)box(xx+face*.12,y+1.10+k*.16,z,.22,.088,7.0,iron[(k+1)%4]);for(let k=0;k<5;k++){let zz=z-3.4+k*1.52;rod([xx,y+.42,zz],[xx+face*.28,y+h*.64,zz],.13,.10,oxide[k%4],6)}}
  for(let j=0;j<4;j++){let zz=z-3.55+j*2.25;box(x,y+h*.68,zz,5.5,.16,1.46,black);for(let k=0;k<9;k++)box(x+(k-4)*.50,y+h*.70,zz,.15,.075,1.28,iron[k%4])}
  // Front and rear faces have deep broken blade shutters, battered ribs, exposed bolted panel spines.
  for(let face of [-1,1]){let zz=z+face*4.48;
   box(x,y+2.05,zz,5.36,2.65,.28,0x161719);for(let j=0;j<13;j++)box(x,y+.86+j*.17,zz+face*.19,4.88,.082,.17,iron[j%4]);
   for(let side2 of [-1,1]){box(x+side2*2.62,y+2.08,zz+face*.17,.30,2.87,.31,charcoal[3]);rod([x+side2*2.61,y+.52,zz+face*.27],[x+side2*2.09,y+3.40,zz+face*.14],.10,.10,oxide[2],6)}
   for(let j=0;j<5;j++){let xx=x+(j-2)*.92;box(xx,y+3.51,zz+face*.17,.53,.13,.15,redDark);box(xx,y+3.52,zz+face*.28,.29,.082,.08,red,0,0,0,accent)}
   for(let j=0;j<7;j++){let xx=x+(j-3)*.66;box(xx,y+.49,zz+face*.25,.35,.19,.22,iron[j%4]);}
  }
  // exposed steel pipe bank and two heat exchange cores; varying levels different silhouettes
  for(let j=0;j<3;j++){let zz=z-2.1+j*2.0;let hh=side===1?2.8+j*.45:1.7+j*.31,x0=x+side*1.6;
   cyl(x0,y+h*.68+hh*.45,zz,.65,.84,hh,charcoal[j%5],12);ring(x0,y+h*.68+hh*.9,zz,.75,.10,iron[j%4],20);
   cyl(x0,y+h*.68+hh*.94,zz,.46,.50,.14,0x1b1716,12);ring(x0,y+h*.68+hh,zz,.54,.065,oxide[1],20);
   rod([x0,y+h*.68+hh*.5,zz],[x-side*1.3,y+h*.70+hh*.25,zz],.17,.17,iron[2],7)
  }
  // physically connected cable bridge between wing and original core, with occluded metal channel and pulses
  let px=side*10,pz=side<0?-1.8:1.8,qx=x-side*3.5,qz=z;let a=[px,ground(px,pz)+2.5,pz],c=[qx,y+2.75,qz];rod(a,c,.50,.50,black,8);
  for(let j=0;j<3;j++){let offset=(j-1)*.36;rod([a[0],a[1]+.25,a[2]+offset],[c[0],c[1]+.25,c[2]+offset],.15,.13,oxide[j%4],7);rod([a[0],a[1]+.36,a[2]+offset],[c[0],c[1]+.36,c[2]+offset],.055,.055,red,5,accent)}
  // front low controllable gates and buried power cables that taper into the existing dark regime.
  let y0=ground(x,z+6.0);for(let k=0;k<3;k++){let xx=x+(k-1)*1.2;rod([xx,y+.55,z+4.8],[xx,y0+.18,z+6.5],.46,.29,black,7);rod([xx,y0+.18,z+6.5],[xx+side*.44,ground(xx+side*.44,z+8)+.08,z+8],.29,.11,0x302824,7)}
 }
 // Forward irregular three-part power yard; lower machinery, dark trench extensions, no solid square foundation.
 for(let side of [-1,1]){
  let x=side*10.2,z=13.0,y=footing(x,z,4.4,4.65);
  box(x,y+.42,z,5.9,.48,5.3,0x282321,side*.13);
  for(let i=0;i<3;i++){let zz=z-1.6+i*1.65;let xx=x-side*1.1;cyl(xx,y+1.25,zz,.66,.77,1.7,charcoal[i],12);ring(xx,y+2.10,zz,.68,.085,iron[i],20);cyl(xx,y+2.18,zz,.36,.36,.12,redDark,10,accent);rod([xx+side*.55,y+.9,zz],[x+side*1.5,y+.85,zz],.19,.19,oxide[i],7)}
  // fractured shallow trench edges follow existing terrain shape.
  let p=[x+side*2.1,y+.18,z-2.4],q0=[x+side*3.9,ground(x+side*3.9,z+2.1)+.1,z+2.1];rod(p,q0,.35,.24,0x171817,8);rod([p[0],p[1]+.16,p[2]],[q0[0],q0[1]+.16,q0[2]],.09,.065,red,5,accent)
 }
 // Interlocking roots from main tower into existing central shell; uneven walkway with old steel brackets.
 for(let side of [-1,1]){let A=[side*3.8,ty+4.1,tz+5.6],B=[side*6.2,8.9,-7.25];rod(A,B,.35,.29,black,8);rod([A[0],A[1]+.26,A[2]],[B[0],B[1]+.26,B[2]],.105,.105,red,6,accent);rod([side*3.4,ty+1.0,tz+6],[side*6.0,1.6,-7.8],.42,.34,iron[0],8)}
 // Per-vertex worn soot/rust and dust, deliberately warmer dark graphite than cool polished metal.
 const g=b.geometry(),p=g.attributes.position,n=g.attributes.normal,c=g.attributes.color;
 for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i),u=Math.max(0,n.getY(i)),f=.70+.20*Math.sin(x*3.1+z*1.7+y*2.2)+.18*Math.cos(z*5.2-y*3.1+x*1.3)+u*.09;let dust=.009*u+.012*Math.max(0,Math.sin(x*5.2+z*2.7-y));let rust=.012*Math.max(0,Math.sin(x*.9+z*.7-y*.18));let rr=c.getX(i)*f+dust+rust,gg=c.getY(i)*f+dust*.65+rust*.24,bb=c.getZ(i)*f+dust*.44+rust*.12;
 // Four outer machinery wings/yards use the same worn charcoal-red palette as the existing central Citadel.
 if(Math.abs(x-X)>8.2&&z-Z>-11){if(rr>gg*1.85&&rr>bb*2.05){rr*=.80;gg*=.56;bb*=.66}else{let lum=rr*.41+gg*.40+bb*.19;rr=lum*.87;gg=lum*.91;bb=lum*.94}}
 c.setXYZ(i,rr,gg,bb)}
 return {body:g,accent:accent.geometry(),spinner:spin.geometry(),pivot:[X,Y+ty+24.58,Z+tz],spireTop:Y+ty+26.7};
}
