import * as T from './three.module.js';
import {Builder,random} from './environment-geometry.mjs';
export const houseOccupied=(x,z,villages)=>villages.some(v=>v.houses.some(h=>Math.hypot(x-h.x,z-h.z)<Math.hypot(h.w,h.d)/2+.8)||v.road.some(p=>Math.hypot(x-p[0],z-p[2])<1.35));
const base=new T.BoxGeometry(1,1,1),up=new T.Vector3(0,1,0);
export function ruinedHouse(s,height){
 const b=new Builder,rnd=random(s.seed),M=new T.Matrix4,q=new T.Quaternion,one=new T.Vector3(1,1,1),w=s.w,d=s.d,kind=s.kind,fl=kind===2?2:1,wh=fl===2?4.65:kind===3?2.8:2.45;
 const a=s.angle,cs=Math.cos(a),sn=Math.sin(a),world=(x,z)=>[s.x+x*cs+z*sn,s.z-x*sn+z*cs],gy=(x,z)=>height(...world(x,z))-s.y;
 const corner=[gy(-w/2,-d/2),gy(-w/2,d/2),gy(w/2,-d/2),gy(w/2,d/2),0];const y=(Math.max(...corner)+Math.min(...corner))*.5+.035;
 const col=[0x91816c,0x7e7970,0x8f8073,0x786f5e][kind],brick=[0x9a8066,0x8a7b63,0x6d6253,0x9c8b72],roof=[0x72574a,0x716558,0x585c54,0x826d53][kind];
 function add(g,x,z,h,sx,sy,sz,c,rx=0,ry=0,rz=0){M.compose(new T.Vector3(x,h,z),q.setFromEuler(new T.Euler(rx,ry,rz)),new T.Vector3(sx,sy,sz));b.add(g,c,M)}
 function box(x,z,h,W,H,D,c,ry=0,rx=0,rz=0){add(base,x,z,h,W,H,D,c,rx,ry,rz)}
 function rod(a,c,ra,rb,col){let p=new T.Vector3(...a),v=new T.Vector3(...c),d=v.clone().sub(p);if(d.length()<.002)return;M.compose(p.add(v).multiplyScalar(.5),q.setFromUnitVectors(up,d.clone().normalize()),one);b.add(new T.CylinderGeometry(rb,ra,d.length(),5,1),col,M)}
 function poly(pts,thick,col,origin,ry=0,rx=0){let s=new T.Shape;pts.forEach((p,i)=>i?s.lineTo(...p):s.moveTo(...p));s.closePath();M.compose(new T.Vector3(...origin),q.setFromEuler(new T.Euler(rx,ry,0)),one);b.add(new T.ExtrudeGeometry(s,{depth:thick,bevelEnabled:false}),col,M)}
 // foundations follow the four terrain corners; no flat floating squares.
 let fp=[[-w*.49,-d*.49],[w*.49,-d*.49],[w*.49,d*.49],[-w*.49,d*.49]],p=[];for(let i=0;i<4;i++){let a=fp[i],c=fp[(i+1)%4];p.push(a[0],y,a[1],c[0],y,c[1],a[0],gy(...a)-.1,a[1],c[0],y,c[1],c[0],gy(...c)-.1,c[1],a[0],gy(...a)-.1,a[1])}let skirt=new T.BufferGeometry;skirt.setAttribute('position',new T.Float32BufferAttribute(p,3));skirt.computeVertexNormals();b.add(skirt,0x665e50,new T.Matrix4());box(0,0,y+.035,w*.98,.10,d*.98,0x8b8070);
 function facade(z,front){let count=3,seg=w/count;
  for(let j=0;j<count;j++){let x=-w/2+j*seg,door=front&&j===1,keep=front||rnd()>.12,hh=wh*(.87+rnd()*.13);if(!keep)continue;
   // real window/door opening between piers, interrupted lintel, stepped collapsed corner.
   poly([[0,0],[.30,0],[.30,hh],[.13,hh-.1],[0,hh*.91]],.19,brick[(j+kind)%4],[x,y,z]);
   if(!door)poly([[0,0],[seg-.35,0],[seg-.35,.76],[.14,.80]],.19,col,[x+.30,y,z]);
   let sill=door?0:.76,top=door?1.92:1.67;
   if(j!==0||rnd()>.36){poly([[0,0],[seg-.31,0],[seg-.31,hh-top-.09],[seg*.55,hh-top],[.12,hh-top*.90]],.19,col,[x+.30,y+top,z])}
   if(!door&&rnd()>.2){let zz=z+(front?.205:-.014);box(x+seg*.53,zz,y+.78,seg-.34,.085,.075,0x544b3c);box(x+.37,zz,y+1.22,.069,.88,.07,0x51483b);if(rnd()>.4)box(x+seg*.60,zz,y+1.27,.056,.82,.06,0x6c5c49)}
   if(fl===2){let yy=y+2.55;poly([[0,0],[seg-.35,0],[seg-.35,.60],[.2,.58]],.19,col,[x+.30,yy,z]);if(rnd()>.22)poly([[0,0],[seg-.35,0],[seg*.84,.72],[.14,.80]],.19,brick[j%4],[x+.30,yy+1.52,z]);box(x+seg*.53,z+.20,yy+.60,seg-.35,.07,.06,0x665749)}
   for(let k=0;k<3;k++){let xx=x+.07+rnd()*.16,h=y+.15+rnd()*Math.max(.2,hh-.3);box(xx,z+(front?.205:-.012),h,.12,.046,.02,brick[(k+j)%4])}
  }
  poly([[0,0],[.25,0],[.25,wh*.78],[.09,wh*.88],[0,wh*.80]],.19,col,[w/2-.21,y,z]);
 }
 facade(-d/2,false);facade(d/2-.19,true);
 for(let side of [-1,1]){
  let x=side*w/2,baseH=wh*(side===-1?.92:.73);let p=[[-d/2,0],[d/2,0],[d/2,baseH*.65],[d*.12,baseH],[0,wh+kind*.10],[-d*.18,baseH*.90],[-d/2,baseH*.84]];
  // surviving sidewall only partial after collapse.
  poly(p,.19,col,[x,y,0],Math.PI/2);
  if(side===-1&&kind!==3)poly([[-d/2,0],[d/2,0],[0,1.05]],.16,brick[kind],[x,y+wh,0],Math.PI/2);
  if(kind===2)box(x-side*.35,-d*.1,y+2.3,.25,.12,d*.76,0x87796a);
 }
 // Actual old gable/timber roof with missing sections, corrugated shingles, exposed rafters.
 let ridge=kind===3?.8:1.15,roofY=y+wh,roofPts=[[-w*.51,-d*.52],[-w*.10,-d*.52],[w*.22,-d*.45],[w*.39,-d*.22],[w*.15,-.05],[-w*.19,-.12],[-w*.43,.1]];
 for(let side of [-1,1]){
   if((kind===1&&side===1)||(kind===2&&side===-1&&rnd()<.55))continue;
   const zShift=side*d*.25,ry=side*Math.atan2(ridge,d/2);
   if(side===-1)poly(roofPts,.09,roof,[0,roofY+ridge*.45,zShift],0,-Math.PI/2+ry);
   else poly([[-w*.45,-d*.19],[-w*.18,-d*.25],[w*.48,-d*.13],[w*.45,d*.25],[w*.11,d*.19],[-w*.36,d*.12]],.09,roof,[0,roofY+ridge*.43,zShift],0,-Math.PI/2+ry);
   for(let j=0;j<8;j++){let xx=-w*.45+j*w*.115;if(rnd()<.28)continue;rod([xx,roofY+.05,side*d*.48],[xx,roofY+ridge,0],.047,.038,0x654d3b)}
 }
 for(let j=0;j<4;j++){let x=-w*.40+j*w*.27;if(rnd()>.20)rod([x,roofY-.2,-d*.42],[x,roofY+ridge,0],.055,.04,0x605242)}
 // chimney, lintel and surviving window shutters give a recognisable abandoned residential silhouette.
 if(kind!==3){let xx=-w*.29,zz=-d*.31;box(xx,zz,roofY+.42,.52,1.54,.56,0x7f6654);box(xx,zz,roofY+1.20,.68,.13,.68,0x655447);box(xx,zz,roofY+1.27,.36,.07,.36,0x302b26)}
 if(kind===2)box(0,-d*.25,y+2.24,w*.75,.11,d*.40,0x9a9081);
 if(kind===3){box(0,-d*.1,y+1.5,w*.86,.12,d*.55,0x605c51);for(let j=0;j<3;j++)rod([-w*.4+j*w*.39,y+.06,d*.34],[-w*.4+j*w*.39,y+2.45,d*.34],.085,.078,0x71563d)}
 // scattered fractured plaster, tiles, cracked rebar seated on actual ground.
 for(let i=0;i<52;i++){let x=(rnd()-.5)*w*1.23,z=(rnd()-.5)*d*1.23,r=.10+rnd()*.28;add(new T.DodecahedronGeometry(r,0),x,z,gy(x,z)+r*.15,1,.45,.84,brick[i%4],rnd(),rnd()*6,rnd())}
 return b.geometry();
}
export function streetGeometry(v,height){let p=[],c=[];let col=new T.Color(0x6e675a);let tri=(a,b,d,t)=>{p.push(...a,...b,...d);for(let k=0;k<3;k++)c.push(col.r*t,col.g*t,col.b*t)};let road=v.road,r=1.28;
 for(let i=1;i<road.length;i++){let a=road[i-1],b=road[i],vx=b[0]-a[0],vz=b[2]-a[2],l=Math.hypot(vx,vz),ux=-vz/l*r,uz=vx/l*r;if(i%6===0)continue;let P=[a[0]-ux,height(a[0]-ux,a[2]-uz)+.04,a[2]-uz],Q=[a[0]+ux,height(a[0]+ux,a[2]+uz)+.04,a[2]+uz],R=[b[0]-ux,height(b[0]-ux,b[2]-uz)+.04,b[2]-uz],S=[b[0]+ux,height(b[0]+ux,b[2]+uz)+.04,b[2]+uz];tri(P,Q,R,.85+(i%3)*.06);tri(R,Q,S,.86+(i%2)*.09)}
 let g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.computeVertexNormals();g.computeBoundingSphere();return g}
