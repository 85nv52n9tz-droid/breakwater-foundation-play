import {builder} from './district-builder.mjs';
export const SOLSTICE_HOME=Object.freeze({footprint:{x:28,z:36},maxHQ:[9.2,12.46,11.0],mouth:[0,2.192742567,3.903],rampEndZ:8.975,rootOffset:.6,doorTravel:3.17,doorHeight:3.35,doorWidth:6.2,doorAperture:{x:[-3.10,3.10],y:[1.0,4.35]},movingPivots:{turbine:[9.45,2.32,4.70],extra:[-10.40,3.80,-3.5]}});
export function createSolsticeHQ(T,opt={}){
 const B=builder(T,{...opt,name:'Solstice Cistern Market',seed0:517320,emissive:0xe3bc69}),{group,box,cyl,beam,emit,meshTri,slab,polyPrism,chamfer,block,pipe,panel,vent,ramp,doors,doorLights,finish,rnd,rand,terrain}=B;
 const sand=0xb4a082,cream=0xc8b99a,plaster=0xb8a78b,stone=0x8f7b60,darkStone=0x776957,silt=0x9d8969,teal=0x487f7b,tealD=0x355e5e,tealF=0x658f87,rust=0x93613e,steel=0x5b5c52,cloth=0xd2b777,shade=0xb9824d,wood=0x77634d,water=0x426b68,waterLight=0x83a69a;
 const take=a=>a[Math.floor(rnd()*a.length)];
 const ellipse=(cx,cz,rx,rz,n=32)=>Array.from({length:n},(_,i)=>[cx+rx*Math.cos(i*2*Math.PI/n),cz+rz*Math.sin(i*2*Math.PI/n)]);
 const ring=(cx,cz,rx,rz,r2x,r2z,y,th,c,n=24)=>{let A=ellipse(cx,cz,rx,rz,n),B=ellipse(cx,cz,r2x,r2z,n),p=[];for(let i=0;i<n;i++){let j=(i+1)%n,a=A[i],b=A[j],u=B[i],v=B[j];p.push(a[0],y,a[1],b[0],y,b[1],v[0],y,v[1],a[0],y,a[1],v[0],y,v[1],u[0],y,u[1]);p.push(a[0],y,a[1],a[0],y-th,a[1],b[0],y-th,b[1],a[0],y,a[1],b[0],y-th,b[1],b[0],y,b[1]);p.push(u[0],y,u[1],v[0],y,v[1],v[0],y-th,v[1],u[0],y,u[1],v[0],y-th,v[1],u[0],y-th,u[1]);}meshTri(p,c)};
 // District Solstice — reclaimed coastal water exchange and sun shelter, physically grounded inside approved envelope.
 group('district','base');
 slab(0,-2.65,10.9,10.6,silt,null,30,.075,.30);slab(-10.0,-1.55,3.20,11.8,sand,null,24,.075,.28);slab(10.0,-1.55,3.20,12.0,silt,null,24,.07,.26);slab(0,11.4,3.8,5.0,stone,null,16,.075,.27);
 for(let i=0;i<64;i++){let x=(rnd()<.5?-1:1)*rand(7.7,12.3),z=rand(-15,13.5);slab(x,z,rand(.25,.7),rand(.17,.48),take([sand,stone,darkStone,cream]),null,7,.20,.16);}
 // Cracked pavers on paths between market and central ramp; physically buried channel/pipe.
 for(let s of [-1,1])for(let j=0;j<10;j++){let x=s*6.47,z=-10.1+j*2.03;slab(x,z,.73,.77,take([sand,stone,plaster]),null,8,.16,.18);for(let k=0;k<2;k++){let xx=x+rand(-.4,.4),zz=z+rand(-.4,.4);beam([xx,terrain(xx,zz)+.055,zz],[xx+.26,terrain(xx+.26,zz+.34)+.055,zz+.34],.013,darkStone,5);}}
 group('hq','base');
 block(0,-2.7,12.9,13.5,12.45,12.95,-.38,.92,darkStone,.83);
 box(0,.79,-2.0,6.65,.30,11.5,steel);ramp(tealD,steel,cloth);
 // Sun-baked masonry bunker: rounded chamfered walls with independent portal opening; warm plaster repairs over old stone.
 group('hq','frame');
 const rear=-8.7,front=3.9;
 for(let s of [-1,1]){
  block(s*4.78,-2.42,3.00,12.6,2.78,12.2,.92,4.82,plaster,.62);
  for(let i=0;i<6;i++){let z=-7.42+i*1.81;
   box(s*6.21,2.05,z,.28,2.77,.48,stone,0,0,0,.10);box(s*6.37,.46,z,.41,.36,.65,darkStone);box(s*6.34,4.11,z,.42,.31,.70,cream);
   box(s*6.255,3.26,z,.09,.76,1.1,i%2?tealF:tealD,0,0,0,.15);for(let j=0;j<5;j++)box(s*6.32,2.96+j*.14,z,.07,.062,1.02,steel);
  }
  // Alternate salt-washed blockwork with turquoise enamel bands on the exposed front shoulder.
  for(let j=0;j<7;j++)for(let k=0;k<4;k++){let xx=s*(3.49+k*.55+(j%2)*.06),yy=1.12+j*.47;box(xx,yy,front+.055,.48,.39,.037,take([plaster,cream,sand,silt]),0,0,rand(-.035,.035),.13);}
  panel(s*4.85,2.77,front+.20,2.28,2.95,teal,stone);vent(s*4.86,1.96,front+.33,1.64,.91,tealD,steel);
  for(let j=0;j<3;j++)box(s*(4.10+j*.66),3.70,front+.31,.41,.18,.07,j===1?cream:tealF);
  box(s*3.39,2.67,front+.28,.42,3.35,.42,steel);box(s*3.47,2.62,front+.56,.12,3.17,.14,tealF);
 }
 block(0,-8.05,8.2,1.5,7.9,1.42,.9,4.80,plaster,.38);
 for(let j=0;j<5;j++)box(-3.19+j*1.6,3.04,-8.83,1.35,1.15,.08,j%2===0?tealD:stone);
 // Front portal remains 6.34m clear, heavy flat lintel at y4.53 and a very shallow salt-weathered arch above.
 box(0,4.54,4.04,6.80,.36,.75,steel);box(0,4.95,4.09,12.6,.50,.55,teal);
 for(let j=0;j<10;j++){let a=j*Math.PI/10,u=(j+1)*Math.PI/10;beam([3.4*Math.cos(a),5.15+.55*Math.sin(a),4.27],[3.4*Math.cos(u),5.15+.55*Math.sin(u),4.27],.10,cream,8);}
 box(0,5.38,4.11,2.9,.34,.13,sand);box(0,5.40,4.21,1.28,.22,.07,tealD);
 // Distinctive broad, stepped rounded roof and rear water cistern stack.
 group('hq','roof');
 polyPrism(ellipse(0,-2.60,6.66,7.14),ellipse(0,-2.60,6.52,7.00),4.75,5.12,tealD);
 polyPrism(ellipse(0,-2.72,6.42,6.85),ellipse(0,-2.72,5.69,6.30),5.12,5.47,plaster);
 polyPrism(ellipse(0,-2.83,5.70,6.27),ellipse(0,-2.83,5.42,5.96),5.47,5.67,tealF);
 polyPrism(ellipse(0,-2.92,5.40,5.94),ellipse(0,-2.92,5.11,5.72),5.67,5.84,cream);
 // Low patched parapet, rounded body worn with alternating limestone and faded turquoise pieces.
 let er=ellipse(0,-2.83,6.23,6.78,28);
 for(let i=0;i<er.length;i++){let j=(i+1)%er.length;if(i%9===4)continue;let [x,z]=er[i],[X,Z]=er[j];beam([x,5.28,z],[X,5.28,Z],.085,i%4===0?rust:cream,8);}
 // Signature stepped rear cistern: lower scalloped concrete pedestal, aged cylindrical tank, circular dome.
 const cx=0,cz=-3.8;
 cyl(cx,6.16,cz,2.45,2.68,.68,stone,32);cyl(cx,6.58,cz,2.35,2.45,.18,steel,32);
 cyl(cx,7.24,cz,2.32,2.32,1.22,teal,32);
 cyl(cx,7.85,cz,2.30,2.30,.13,cream,32);
 for(let z of [6.8,7.32,7.67])cyl(cx,z,cz,2.38,2.38,.075,steel,32);
 for(let i=0;i<16;i++){let a=i*Math.PI/8;box(cx+2.32*Math.cos(a),7.25,cz+2.32*Math.sin(a),.08,1.10,.14,i%3===0?rust:tealD,a);}
 cyl(cx,8.00,cz,2.14,2.35,.32,cream,32);cyl(cx,8.22,cz,1.53,2.14,.23,tealF,28);cyl(cx,8.48,cz,.83,1.53,.29,plaster,28);cyl(cx,8.66,cz,.62,.83,.12,steel,24);cyl(cx,8.78,cz,.42,.43,.12,rust,20);
 // Maintenance ring rail, weathered ladder and roof piping to pool.
 group('hq','service');
 for(let i=0;i<24;i++){let a=i*Math.PI/12,b=(i+1)*Math.PI/12,x=2.85*Math.cos(a),z=cz+2.85*Math.sin(a),X=2.85*Math.cos(b),Z=cz+2.85*Math.sin(b);beam([x,6.32,z],[X,6.32,Z],.035,steel,6);if(i%2===0)beam([x,5.89,z],[x,6.32,z],.035,rust,6);}
 for(let s of [-1,1])beam([-5.75+s*.33,1.0,-6.4],[-5.75+s*.33,5.77,-6.4],.045,steel,8);for(let y=1.28;y<5.77;y+=.32)beam([-6.08,y,-6.35],[-5.42,y,-6.35],.040,rust,6);
 pipe([[2.23,7.42,cz],[4.62,7.42,cz],[6.61,5.92,cz],[7.12,3.72,-3.25],[7.82,1.70,1.62]],.17,tealD,steel);
 pipe([[-2.18,6.91,cz],[-4.64,6.91,cz],[-6.56,4.98,-4.2],[-7.7,1.68,-5.35]],.13,rust,steel);
 box(-3.6,6.02,1.16,1.14,.26,.95,teal);box(3.6,6.02,1.16,1.14,.26,.95,tealF);
 // Tactile maintenance deck: radial paving joints, small mismatched patch plates, handrail and access hatch.
 for(let a=0;a<Math.PI*2;a+=Math.PI/12){let x=3.22*Math.cos(a),z=cz+3.22*Math.sin(a);if(z>2.36||z<-7.8)continue;
   let X=3.63*Math.cos(a),Z=cz+3.63*Math.sin(a);beam([x,5.857,z],[X,5.857,Z],.014,stone,5);
 }
 for(let i=0;i<11;i++){let a=rand(0,6.283),r=rand(3.40,4.30),x=r*Math.cos(a),z=cz+r*Math.sin(a);if(z>2.35||z<-7.6)continue;
  box(x,5.87,z,.53,.055,.32,take([plaster,silt,tealF]),a,0,0,.20);
 }
 for(let s of [-1,1]){
  let vx=s*3.68,vz=-1.50;cyl(vx,6.05,vz,.43,.47,.31,tealD,14);cyl(vx,6.27,vz,.51,.50,.13,stone,16);for(let i=0;i<5;i++){let zz=vz-.33+i*.16;box(vx,6.37,zz,.72,.06,.068,steel);}
  pipe([[s*3.65,6.16,-1.48],[s*4.28,6.16,-.2],[s*4.28,5.90,.35]],.052,rust,steel);
 }
 box(0,5.94,1.70,1.22,.20,.92,tealD);box(0,6.06,1.70,.98,.05,.69,steel);for(let i=0;i<5;i++)box(-.37+i*.18,6.10,1.7,.045,.035,.58,tealF);
 for(let s of [-1,1])beam([s*.65,5.88,1.17],[s*.65,6.34,1.17],.030,rust,6);beam([-.65,6.34,1.17],[.65,6.34,1.17],.032,rust,6);

 // Water exchange: side courtyard, low circular cistern basin and footed pump.
 group('district','service');
 let px=10.40,pz=4.85,py=terrain(px,pz);
 slab(px,pz,3.0,3.0,stone,null,20,.07,.24);cyl(px,py+.2,pz,2.25,2.31,.45,stone,32);cyl(px,py+.46,pz,1.91,1.93,.10,water,32);
 ring(px,pz,2.28,2.28,1.91,1.91,py+.64,.43,cream,32);
 ring(px,pz,2.34,2.34,2.24,2.24,py+.42,.19,tealF,32);
 for(let i=0;i<9;i++){let a=i*2*Math.PI/9,xx=px+2.27*Math.cos(a),zz=pz+2.27*Math.sin(a);box(xx,py+.49,zz,.12,.20,.16,stone,0,0,0,.16);}
 for(let i=0;i<4;i++){let r=.43+.32*i;emit(new T.TorusGeometry(r,.016,5,28),i%2?waterLight:tealF,px,py+.525,pz,Math.PI/2,0,0,1,1,1,.10);}
 // Pump cabin and exposed water wheel on a weathered frame. Its blades genuinely turn.
 let wx=9.45,wz=4.70,wy=2.32;box(wx,wy-.92,wz-.62,1.65,1.74,.36,tealD);box(wx,terrain(wx,wz)+.28,wz-.58,1.91,.49,.68,stone);
 for(let s of [-1,1])beam([wx+s*.66,terrain(wx,wz)+.18,wz-.63],[wx+s*.66,wy+.29,wz-.63],.075,rust,8);
 pipe([[7.82,1.70,1.62],[9.43,1.70,1.62],[9.43,1.21,3.20],[9.43,1.19,3.70]],.13,tealD,steel);
 group('turbine','final');cyl(0,0,0,.22,.22,.36,steel,14,Math.PI/2);emit(new T.TorusGeometry(.74,.068,8,28),teal,0,0,.1);
 for(let i=0;i<8;i++){let a=i*Math.PI/4;box(.48*Math.cos(a),.48*Math.sin(a),.14,.72,.12,.092,steel,0,0,a);box(.68*Math.cos(a),.68*Math.sin(a),.18,.25,.30,.12,i%2?cloth:tealF,0,0,a+.20);}
 // Market shelter: genuinely sagging cloth panels with longitudinal stripe pattern. Low stalls under poles.
 group('district','service');
 function awning(x,z,w,d,h,angle=0){
  const yy=terrain(x,z), x0=x-w/2,x1=x+w/2,z0=z-d/2,z1=z+d/2;
  for(let X of [x0,x1])for(let Z of [z0,z1]){beam([X,terrain(X,Z)+.03,Z],[X,yy+h,Z],.07,wood,8);cyl(X,terrain(X,Z)+.12,Z,.14,.17,.28,stone,8);}
  for(let X of [x0,x1])beam([X,yy+h,z0],[X,yy+h,z1],.035,wood,6);
  for(let i=0;i<8;i++){let xa=x0+i*w/8,xb=x0+(i+1)*w/8,co=i%3===1?shade:cloth;
   for(let j=0;j<6;j++){let a=j/6,b=(j+1)/6,ZA=z0+a*d,ZB=z0+b*d;function Y(X,t){return yy+h-.17*Math.sin(Math.PI*t)-.16*Math.sin(Math.PI*(X-x0)/w)};
    meshTri([xa,Y(xa,a),ZA,xb,Y(xb,a),ZA,xb,Y(xb,b),ZB,xa,Y(xa,a),ZA,xb,Y(xb,b),ZB,xa,Y(xa,b),ZB],co);}
   beam([xa,yy+h,z0],[xb,yy+h,z0],.028,wood,6);
  }
  box(x,yy+.79,z,w*.78,.12,d*.40,wood);for(let s of [-1,1])for(let a of [-1,1])beam([x+s*w*.32,yy+.04,z+a*d*.15],[x+s*w*.32,yy+.77,z+a*d*.15],.048,wood,6);
  for(let j=0;j<3;j++){let X=x+(j-1)*.60;box(X,yy+1.03,z+.15,.47,.42,.49,j===1?tealF:wood);for(let k=0;k<3;k++)box(X-.15+k*.14,yy+1.03,z+.42,.035,.37,.05,rust);}
 }
 awning(-10.36,3.05,3.92,3.25,2.72);awning(-10.38,-1.3,3.82,2.85,2.59);
 // Trailing directional cloth pennant, independently animated in wind; attached to rooted pole.
 beam([-10.40,terrain(-10.40,-3.5),-3.5],[-10.40,3.90,-3.5],.055,wood,8);cyl(-10.40,3.86,-3.5,.12,.12,.12,rust,8);
 group('extra','final');for(let j=0;j<6;j++){let a=j/6,b=(j+1)/6,x=.02+a*1.53,X=.02+b*1.53,y=.08-.20*a,Y=.08-.20*b,z=.04*Math.sin(a*6.2),Z=.04*Math.sin(b*6.2);meshTri([x,y,z,X,Y,Z,X,Y-.52+.19*b,Z,x,y,z,X,Y-.52+.19*b,Z,x,y-.52+.19*a,z],j%3===0?tealF:cloth);}
 // Aged palms are small real meshes with irregular trunks and split drooping fronds (not flat billboards).
 group('district','service');
 function palm(x,z,h,lean=.23){
  let y=terrain(x,z),n=8;const trunk=[];
  for(let j=0;j<=n;j++){let t=j/n;trunk.push([x+lean*t*t,y+h*t,z+.20*t*t]);}
  for(let i=1;i<trunk.length;i++){beam(trunk[i-1],trunk[i],.15-.055*i/n,wood,8);let a=trunk[i];cyl(a[0],a[1],a[2],.15-.045*i/n,.16-.05*i/n,.07,rust,10);}
  let C=trunk[n];cyl(C[0],C[1]-.05,C[2],.25,.22,.27,0x88754d,10);
  for(let i=0;i<9;i++){let a=i*(2*Math.PI/9)+rand(-.15,.15),L=rand(1.25,1.95),dir=[Math.cos(a),0,Math.sin(a)],per=[-Math.sin(a),0,Math.cos(a)];
   const P=(t,w=0)=>[C[0]+dir[0]*L*t+per[0]*w,C[1]+.38*Math.sin(Math.PI*t)-.37*t,C[2]+dir[2]*L*t+per[2]*w];
   for(let j=0;j<7;j++){let t=j/7,u=(j+1)/7,w=.23*Math.sin(Math.PI*t)+.035,W=.23*Math.sin(Math.PI*u)+.035,A=P(t),B=P(u);beam(A,B,.014,0x817449,5);
    for(let s of [-1,1]){let Q=P(Math.min(1,t+.11),s*w),R=P(Math.min(1,u+.045),s*W*.52);meshTri([...A,...B,...Q,...B,...R,...Q],take([0x879054,0x6d7d49,0x8e8e55,0x9b9660,0xa1965a]));}}
  }
 }
 palm(-11.15,8.4,4.05,.35);palm(11.15,-9.2,4.70,.28);palm(-11.45,-10.95,3.80,.28);
 // Water stores behind shade stall — yellowed pottery, low containers and rolled hoses.
 for(let j=0;j<3;j++){let x=-9.9+j*.92,z=-6.6,y=terrain(x,z);cyl(x,y+.53,z,.40,.45,.96,tealF,14);cyl(x,y+1.03,z,.36,.40,.11,cream,14);for(let h of [.26,.77])cyl(x,y+h,z,.44,.44,.075,steel,12);}
 // Shared exchange crates, stone seating and a low repair bench tucked behind the pump.
 for(let i=0;i<3;i++){let x=9.05+i*.95,z=-4.35+i*.14,y=terrain(x,z);box(x,y+.37,z,.77,.68,.78,i===1?tealF:wood);for(let j=0;j<4;j++)box(x-.27+j*.18,y+.38,z+.42,.043,.62,.09,rust);box(x,y+.72,z,.76,.07,.80,wood);}
 for(let s of [-1,1]){let x=10.4+s*1.5,z=-1.8,y=terrain(x,z);box(x,y+.56,z,1.45,.14,.51,cream);for(let k of [-1,1])box(x+k*.52,y+.25,z,.25,.46,.45,stone);}
 for(let j=0;j<4;j++){let x=-9.96+j*.63,z=8.65+rand(-.15,.15),y=terrain(x,z);cyl(x,y+.23,z,.26,.31,.46,rust,10);cyl(x,y+.49,z,.24,.27,.10,cream,10);}
 // Low dry-stone walls and thin weathered scrap steel fences. Open central arrival corridor.
 group('district','barrier');
 const perimeter=[[-11.7,13.4],[-12.75,10.15],[-13.0,4.3],[-13.15,-1.4],[-13.15,-7.4],[-12.95,-12],[-10.45,-15.3],[-3.2,-15.8],[4.4,-15.7],[10.6,-15.1],[12.80,-12.0],[13.12,-7.2],[13.06,-1.7],[13.04,5.0],[12.85,10.2],[11.0,13.45],[5.0,13.35]];
 function wall(A,B){let [x,z]=A,[X,Z]=B,len=Math.hypot(X-x,Z-z),n=Math.ceil(len/.78),ang=Math.atan2(-(Z-z),X-x);
 for(let i=0;i<n;i++){let t=(i+.5)/n,xx=x+(X-x)*t,zz=z+(Z-z)*t,h=rand(.35,.60),y=terrain(xx,zz);box(xx,y+h/2,zz,len/n-.06,h,.44,take([sand,stone,plaster]),ang,0,rand(-.06,.06));if(i%3===0){cyl(xx,y+.71,zz,.07,.09,.78,steel,7);box(xx,y+.35,zz,.33,.64,.47,darkStone);}
  if(i%3===1){let u=i/n,v=(i+1)/n,ax=x+(X-x)*u,az=z+(Z-z)*u,bx=x+(X-x)*v,bz=z+(Z-z)*v;beam([ax,terrain(ax,az)+.62,az],[bx,terrain(bx,bz)+.68,bz],.023,rust,6);beam([ax,terrain(ax,az)+1.13,az],[bx,terrain(bx,bz)+.99,bz],.025,tealD,6);}
 }}
 for(let i=1;i<perimeter.length;i++)wall(perimeter[i-1],perimeter[i]);wall([-11.7,13.4],[-5.1,13.42]);
 for(let s of [-1,1])for(let i=0;i<4;i++){let x=s*(4.65+i*.68),z=11.05+.1*i,y=terrain(x,z);cyl(x,y+.34,z,.20,.24,.70,stone,8);box(x,y+.69,z,.32,.10,.35,cream);}
 group('district','service');for(let i=0;i<36;i++){let x=(rnd()<.5?-1:1)*rand(11.65,12.7),z=rand(-14.7,13.0),y=terrain(x,z);emit(new T.DodecahedronGeometry(rand(.12,.30),0),take([sand,stone,cream,darkStone]),x,y-.025,z,rand(-.14,.14),rand(0,3.14),rand(-.14,.14),rand(.8,1.2),rand(.55,.86),rand(.75,1.15),.18);}
 group('hq','final');
 // Physical weathered sun-medallion, not glowing emblem, fixed above the portal clearance.
 cyl(0,5.83,4.15,.25,.25,.085,tealD,16,Math.PI/2);
 for(let i=0;i<9;i++){let a=i*2*Math.PI/9;beam([.14*Math.cos(a),5.83+.14*Math.sin(a),4.22],[.24*Math.cos(a),5.83+.24*Math.sin(a),4.22],.018,cloth,6);}
 doors(tealF,steel,tealD,rust);doorLights(0xe5be76);
 return finish(SOLSTICE_HOME,(meshes,now)=>{meshes.turbine.rotation.z=-now*.0011;meshes.extra.rotation.y=.31*Math.sin(now*.00135);meshes.extra.rotation.z=.035*Math.sin(now*.0018);});
}
