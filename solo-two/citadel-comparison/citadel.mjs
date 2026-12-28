import * as T from '../three.module.js';
import {Builder,random} from '../environment-geometry.mjs';
export function citadelGeometry(s,height){
 const b=new Builder(),lights=new Builder(),rotor=new Builder(),m=new T.Matrix4(),q=new T.Quaternion(),v=new T.Vector3(),one=new T.Vector3(1,1,1),up=new T.Vector3(0,1,0),rand=random(370102);
 const steel=[0x363a3a,0x464b49,0x292c2b,0x53534d,0x393b39],rust=[0x5f4e3b,0x79634b,0x4d4235,0x473f32],black=0x14191c,orange=0x963e2b,signal=0xc23b23;
 const X=s.x,Z=s.z,Y=height(X,Z),xy=(x,z)=>height(X+x,Z+z)-Y;
 const base=new T.BoxGeometry(1,1,1);
 function add(g,obj,x,y,z,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0,col=steel[0]){m.compose(new T.Vector3(X+x,Y+y,Z+z),q.setFromEuler(new T.Euler(rx,ry,rz)),new T.Vector3(sx,sy,sz));obj.add(g,col,m)}
 function box(x,y,z,w,h,d,c=steel[0],ry=0,rx=0,rz=0,o=b){add(base,o,x,y,z,w,h,d,rx,ry,rz,c)}
 function rod(a,c,ra,rb,col=steel[0],seg=10,o=b){let av=new T.Vector3(...a),cv=new T.Vector3(...c),dir=cv.clone().sub(av);if(dir.length()<.001)return;let g=new T.CylinderGeometry(rb,ra,dir.length(),seg,1);m.compose(av.add(cv).multiplyScalar(.5).add(new T.Vector3(X,Y,Z)),q.setFromUnitVectors(up,dir.normalize()),one);o.add(g,col,m)}
 function ring(x,y,z,r,thick,col,seg=48,o=b){add(new T.TorusGeometry(r,thick,6,seg),o,x,y,z,1,1,1,-Math.PI/2,0,0,col)}
 function slab(x,y,z,w,d,h,col,cut=.19,rot=0,o=b){
 const a=w/2,e=d/2,c=Math.min(a,e)*cut;let shape=new T.Shape;[[-a+c,-e],[a-c,-e],[a,-e+c],[a,e-c],[a-c,e],[-a+c,e],[-a,e-c],[-a,-e+c]].forEach((p,i)=>i?shape.lineTo(...p):shape.moveTo(...p));shape.closePath();
 let g=new T.ExtrudeGeometry(shape,{depth:h,steps:1,bevelEnabled:true,bevelSegments:1,bevelSize:.08,bevelThickness:.06});add(g,o,x,y,z,1,1,1,-Math.PI/2,0,rot,col)}
 function bolt(x,y,z,r,col=steel[3]){add(new T.CylinderGeometry(r,r,.11,6),b,x,y,z,1,1,1,0,0,0,col)}
 function angledBox(x,y,z,w,h,d,c,ry=0){box(x,y,z,w,h,d,c,ry)}
 // foundation is a sunk, fractured, terrain-contoured apron, not a rectangular separate platform.
 let contour=[[-10.4,-7.6],[-7.5,-10.1],[6.5,-10.3],[10.7,-7.2],[11,4.4],[8.8,9.2],[3.8,10.0],[-7.8,9.5],[-10.8,5.5]];
 let pp=[],cc=[],tri=(a,c,d)=>pp.push(...a,...c,...d);
 const fy=.075;
 for(let i=0;i<contour.length;i++){let a=contour[i],c=contour[(i+1)%contour.length],p=[X+a[0],Y+fy,Z+a[1]],r=[X+c[0],Y+fy,Z+c[1]],u=[p[0],height(p[0],p[2])-.7,p[2]],v=[r[0],height(r[0],r[2])-.7,r[2]];tri([X,Y+fy,Z],r,p);tri(p,r,u);tri(r,v,u)}
 let g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(pp,3));g.computeVertexNormals();b.add(g,0x49463d,new T.Matrix4());
 slab(0,.13,0,18.5,16.8,.48,0x343632,.30);slab(0,.60,0,17.6,15.6,.26,0x4b4a41,.32);
 // offset scratched perimeter kerbs and buried cable trenches from the ground into the shell
 for(let f of [-1,1])for(let j=0;j<9;j++){let a=(j-4)*1.67;box(a,.91,f*8.05,1.45,.15,.24,steel[j%5]);if(j%3===0)box(a,.96,f*8.15,.55,.08,.31,rust[j%4])}
 for(let k=0;k<14;k++){let a=k*Math.PI/7+.12,xx=Math.cos(a)*9.3,zz=Math.sin(a)*8.15;let p=[xx,.8,zz],q=[xx*1.08,xy(xx*1.08,zz*1.08)+.42,zz*1.08],r=[xx*1.36,xy(xx*1.36,zz*1.36)+.12,zz*1.36];rod(p,q,.39,.32,0x25292b,8);rod(q,r,.32,.14,0x22272b,8);rod([p[0],p[1]+.25,p[2]],[q[0],q[1]+.22,q[2]],.08,.08,signal,5,lights);rod([q[0],q[1]+.22,q[2]],[r[0],r[1]+.08,r[2]],.08,.04,signal,5,lights);}
 // Four flanking pillars: real interlocked dark housings, shoulders, exposed heat exchanger bays.
 for(let a of [-1,1])for(let c of [-1,1]){let x=a*6.05,z=c*5.35,back=c<0,ht=back?11.1:8.4,ww=4.6,dd=4.7;
  slab(x,.97,z,5.35,5.4,.44,0x323738);slab(x,1.41,z,4.8,4.9,.50,steel[1]);slab(x,1.91,z,4.45,4.65,ht-2.8,steel[0],.20);
  slab(x,ht-.85,z,4.72,4.88,.35,0x555650);slab(x,ht-.50,z,4.95,5.05,.32,0x313634);slab(x,ht-.18,z,4.40,4.48,.16,steel[3]);
  // recessed roof cooling louvers with enclosing chamfered rim, steel grill strips and chipped bolt heads
  box(x,ht+.04,z,3.35,.13,3.35,black);
  for(let j=0;j<13;j++){let zz=z+(j-6)*.235;box(x,ht+.14,zz,3.2,.11,.12,j%4===0?steel[3]:steel[1],0,.12);if(j%4===0)box(x+.64,ht+.20,zz,.38,.07,.15,rust[j%4]);}
  for(let j of [-1,1])for(let k of [-1,1])bolt(x+j*1.98,ht+.1,z+k*2.02,.095);
  // two metal recessed side panels with vent slots, mechanical casing, no flat decal
  for(let face=0;face<4;face++){let ang=face*Math.PI/2,ux=Math.sin(ang),uz=Math.cos(ang),tx=Math.cos(ang),tz=-Math.sin(ang);const F=(u,h,d)=>[x+tx*u+ux*d,h,z+tz*u+uz*d];function B(u,h,d,w,H,dep,col,o=b){box(...F(u,h,d),w,H,dep,col,ang,0,0,o)}
   let d=2.34;B(0,ht-2.10,d,3.65,1.95,.12,0x181c1c);B(0,ht-1.07,d+.12,3.75,.17,.15,steel[3]);B(0,ht-3.12,d+.12,3.75,.17,.15,steel[3]);
   for(let j=0;j<10;j++)B(0,ht-2.91+j*.18,d+.17,3.25,.074,.17,j%4===0?steel[3]:steel[1]);
   for(let j of [-1,1]){B(j*1.86,ht-2.1,d+.14,.20,2.2,.18,steel[3]);B(j*1.75,2.77,d+.09,.21,2.55,.19,rust[face%4])}
   for(let j=0;j<3;j++){B((j-1)*.62,ht-3.51,d+.2,.28,.12,.11,signal,lights);B((j-1)*.62,ht-3.51,d+.15,.38,.21,.09,black)}
   B(0,2.70,d+.12,2.70,1.16,.19,0x242829);B(0,2.7,d+.24,2.30,.72,.08,steel[1]);for(let j=0;j<6;j++)B((j-2.5)*.33,2.7,d+.30,.09,.5,.08,0x181e21);
   B(0,4.10,d+.12,3.66,.25,.25,steel[2]);B(0,4.30,d+.12,3.66,.09,.20,steel[3]);
  }
  // functional heavy cable down the outer face into ground, heat discoloration
  rod([x+a*1.45,ht-1.15,z+c*2.34],[x+a*2.38,ht-3.4,z+c*2.37],.16,.16,rust[0],9);
  rod([x+a*2.38,ht-3.4,z+c*2.37],[x+a*2.42,1.0,z+c*2.48],.16,.19,rust[0],9);
 }
 // Central reactor building with circular turbine and recessed mechanical rotor. Four towers silhouette retained.
 slab(0,.91,0,9.2,10.8,.43,steel[2]);slab(0,1.34,0,8.8,10.2,5.5,0x303633);
 for(let zz of [-5.13,5.13]){box(0,3.77,zz,6.8,4.40,.18,0x181b1c);for(let j=0;j<11;j++){let y=1.85+j*.36;box(0,y,zz+Math.sign(zz)*.20,6.45,.20,.26,steel[j%5]);if(j%3===0){for(let k=0;k<8;k++)box((k-3.5)*.7,y+.04,zz+Math.sign(zz)*.35,.21,.085,.10,signal,0,0,0,lights)}}for(let a of [-1,1]){box(a*3.55,3.68,zz+.07, .34,4.7,.42,rust[1]);box(a*2.90,3.68,zz+.22,.10,4.6,.07,steel[3])}}
 for(let a of [-1,1]){box(a*4.52,4.2,0,.43,4.2,4.8,0x191e21);for(let j=0;j<7;j++)box(a*4.77,2.6+j*.55,0,.15,.13,4.15,steel[j%5]);}
 // Circular heat-exchange chamber, visible actual fan vanes and perimeter cooling hardware
 add(new T.CylinderGeometry(4.25,4.46,1.1,48),b,0,7.0,0,1,1,1,0,0,0,steel[2]);ring(0,7.64,0,4.19,.18,steel[3]);ring(0,7.67,0,3.86,.13,0x1b1e1e);ring(0,7.65,0,3.51,.065,rust[1]);
 add(new T.CylinderGeometry(3.58,3.58,.13,48),b,0,7.41,0,1,1,1,0,0,0,0x14191a);
 for(let j=0;j<12;j++){let a=j*Math.PI/6;let radial=[Math.cos(a),Math.sin(a)];let shape=new T.Shape;[[.42,-.19],[1.45,-.40],[2.80,-.51],[3.38,.04],[2.91,.48],[1.35,.38],[.46,.15]].forEach((p,i)=>i?shape.lineTo(...p):shape.moveTo(...p));shape.closePath();let v=new T.ExtrudeGeometry(shape,{depth:.09,steps:1,bevelEnabled:true,bevelSize:.02,bevelThickness:.02,bevelSegments:1});add(v,rotor,0,7.56,0,1,1,1,-Math.PI/2,0,a,steel[j%5]);}
 add(new T.CylinderGeometry(.77,.92,.52,24),rotor,0,7.71,0,1,1,1,0,0,0,steel[1]);bolt(0,8.01,0,.21,rust[1]);ring(0,7.96,0,.55,.07,black);
 for(let j=0;j<20;j++){let a=j*Math.PI/10;bolt(Math.cos(a)*4.18,7.82,Math.sin(a)*4.18,.08,steel[3]);if(j%3===1)box(Math.cos(a)*4.16,7.64,Math.sin(a)*4.16,.34,.10,.22,signal,-a,0,0,lights)}
 // Twin raised radiator beams over the rotor, with open central inspection strip and surface hatches.
 for(let a of [-1,1]){
  slab(a*3.1,7.85,0,1.65,8.15,.50,steel[1],.30);slab(a*3.1,8.35,0,1.43,7.60,.14,steel[3],.30);
  for(let j=0;j<9;j++){let z=(j-4)*.73;box(a*3.1,8.52,z,1.02,.11,.42,steel[j%5]);if(j%3===0)bolt(a*3.60,8.60,z,.07,rust[1])}
  for(let c of [-1,1])rod([a*3.1,7.85,c*3.2],[a*5.65,backToHeight(c)-1.12,c*5.35],.28,.22,steel[2],8);
 }
 // Exposed ground-rooted industrial arms reach into neighbouring machine crust.
 function backToHeight(c){return c<0?11.1:8.4}
 for(let i=0;i<12;i++){let a=i*Math.PI/6+.22,x=Math.cos(a)*8.1,z=Math.sin(a)*7.4;let px=x*1.18,pz=z*1.18;let endx=x*1.39,endz=z*1.39;let p=[x,1.0,z],q=[px,Math.max(.8,xy(px,pz)+.95),pz],r=[endx,xy(endx,endz)+.15,endz];rod(p,q,.62,.47,steel[2],8);rod(q,r,.47,.18,0x24292d,8);rod([p[0],p[1]+.40,p[2]],[q[0],q[1]+.3,q[2]],.105,.105,signal,5,lights);rod([q[0],q[1]+.3,q[2]],[r[0],r[1]+.1,r[2]],.105,.055,signal,5,lights);
  for(let j=0;j<2;j++){let xx=px+(endx-px)*j*.48,zz=pz+(endz-pz)*j*.48;box(xx,xy(xx,zz)+.30,zz,1.1,.28,.58,steel[3],a)}
 }
 // small terrain conforming rubble and plates, oxidized flanks and embedded foundations.
 for(let i=0;i<96;i++){let a=rand()*Math.PI*2,r=9.1+rand()*3.7,x=Math.cos(a)*r,z=Math.sin(a)*r*.89;let sz=.17+rand()*.45,y=xy(x,z);add(new T.DodecahedronGeometry(sz,0),b,x,y+sz*.15,z,1,.55,1,rand(),rand()*6,rand(),i%5===0?rust[1]:steel[i%5]);}
 // A broken terrain-coloured retaining berm with irregular stone/metal chunks embedded deeply into the ground.
 for(let i=0;i<180;i++){let a=rand()*Math.PI*2,rx=10.1+rand()*1.6,rz=8.5+rand()*1.55,x=Math.cos(a)*rx,z=Math.sin(a)*rz,y=xy(x,z);let sz=.35+rand()*1.05;add(new T.IcosahedronGeometry(sz,1),b,x,y+sz*.12,z,1,.38+rand()*.34,.65+rand()*.4,rand()*.45,rand()*6,rand()*.35,[0x514f44,0x6b6253,0x514b40,0x3e3e38,0x5e5749][i%5]);}
 // exposed damaged panel edge fragments on the sides; chipped irregular geometry among existing armored surfaces.
 for(let side of [-1,1])for(let sz of [-1,1])for(let j=0;j<16;j++){let x=side*(7.92+rand()*.20),z=sz*(3.45+rand()*3.5),y=2.0+rand()*3.3,rr=.04+rand()*.11;add(new T.DodecahedronGeometry(rr,0),b,x,y,z,1,.38,.78,rand(),rand()*5,rand(),rust[j%4]);}
 // weathered texture via world-space coherent mineral mottling and per-face dust, avoids bright plastic.
 let G=b.geometry(),p=G.attributes.position,n=G.attributes.normal,cl=G.attributes.color;for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i),up=Math.max(0,n.getY(i)),f=.72+.25*Math.sin(x*2.7+z*1.6+y*3.1)+.14*Math.cos(z*7.2+x*1.5-y*2.5)+up*.13;let dust=.016*up+.014*Math.max(0,Math.sin(x*4.1+z*1.27))+.014*Math.max(0,1-(y-Y)/3);cl.setXYZ(i,cl.getX(i)*f+dust,cl.getY(i)*f+dust*.9,cl.getZ(i)*f+dust*.67)}
 return {body:G,lights:lights.geometry(),rotor:rotor.geometry(),pivot:[X,Y+7.56,Z]};
}
