import {builder} from './district-builder.mjs';
export const VIP10_HOME=Object.freeze({footprint:{x:28,z:36},maxHQ:[9.2,16.0,11],mouth:[0,2.192742567,3.903],rampEndZ:8.975,rootOffset:.6,doorTravel:3.17,doorHeight:3.35,doorWidth:6.2,doorAperture:{x:[-3.10,3.10],y:[1,4.35]},movingPivots:{turbine:[0,12.46,-5.2],extra:[0,13.31,-5.2]}});
export function createVIP10HQ(T,opt={}){
 const B=builder(T,{...opt,name:'Sovereign Beacon',seed0:108701,emissive:0xe2ac57}),{group,box,cyl,beam,emit,meshTri,slab,polyPrism,chamfer,block,pipe,panel,vent,ramp,doors,doorLights,finish,rnd,rand,terrain}=B;
 const royal=0x40576d,blue=0x334555,deep=0x25333e,slate=0x555751,stone=0x918773,wall=0x777466,shadow=0x434540,brass=0xaa8a4f,gold=0xc6a467,ox=0x7e6843,rust=0x805b46,dark=0x303131;
 const take=a=>a[Math.floor(rnd()*a.length)],Z=-5.2;
 // A surviving central communications authority made into a monumental ship bunker.
 // Worn sandstone, oxidised brass and muted midnight enamel mature together.
 group('district','base');
 slab(0,-3,10.3,13.1,wall,null,40,.065,.26);for(let s of [-1,1]){slab(s*9.9,-3.7,3.2,11.2,stone,null,28,.08);slab(s*7.2,9.5,3.6,4.7,shadow,null,22,.075);}
 // A recessed ceremonial approach, two broken stone service lanes, no painted arrows.
 for(let s of [-1,1])for(let j=0;j<9;j++){let x=s*(5.5+.16*Math.sin(j)),z=5.3+j*.98,y=terrain(x,z);box(x,y+.055,z,1.73,.16,.89,stone,0,0,0,.14);box(x+s*.78,y+.14,z,.15,.095,.88,ox);}
 group('hq','base');
 block(0,-3.5,16.9,15.3,15.9,14.75,-.45,.90,shadow,1.1);box(0,.79,-2.4,6.77,.31,12.5,slate);ramp(slate,deep,brass);
 // Forward wings are load-bearing tapered pylons; the forward facade deliberately frames the launch aperture.
 group('hq','frame');
 for(let s of [-1,1]){
  const rings=[[[s*3.43,-10.0],[s*7.66,-10.0],[s*8.42,-8.85],[s*8.42,2.65],[s*6.80,4.28],[s*3.43,4.28]],[[s*3.43,-9.55],[s*7.0,-9.55],[s*7.85,-8.55],[s*7.85,2.36],[s*6.62,4.12],[s*3.43,4.12]]];
  polyPrism(s>0?rings[0]:rings[0].reverse(),s>0?rings[1]:rings[1].reverse(),.90,5.04,wall);
  // Brass-and-blue massive facade buttresses, each with vertical inset shielding.
  for(let j=0;j<3;j++){let x=s*(4.06+j*1.51);block(x,3.70,1.34,1.45,1.05,1.15,.95,5.50,stone,.27);box(x,3.35,4.42,.66,3.80,.10,blue);for(let k=0;k<6;k++)box(x,1.78+k*.56,4.50,.52,.065,.10,brass);box(x,4.93,4.52,.96,.22,.17,gold);}
  // Service side bays, old shutters and continuous gold cornice.
  for(let j=0;j<5;j++){let z=-8.10+j*2.17;box(s*8.02,2.52,z,.18,2.60,1.72,deep,0,0,s*.06);for(let k=0;k<7;k++)box(s*8.15,1.43+k*.31,z,.12,.10,1.56,royal);box(s*8.21,3.76,z,.12,.16,1.72,brass);box(s*8.22,1.32,z,.12,.17,1.72,ox);}
  box(s*7.98,4.69,-3.15,.22,.19,12.95,brass);
  // Twin tiered enclosed terraces read as castle architecture, not independent towers.
  block(s*6.1,-3.75,4.10,10.25,3.60,9.75,5.02,6.35,blue,.60);
  block(s*6.1,-3.94,3.70,9.60,3.15,8.72,6.35,6.52,gold,.52);
 }
 block(0,-9.7,6.78,1.55,6.63,1.48,.9,5.10,wall,.25);
 box(0,4.54,4.03,6.76,.35,.72,deep);box(0,5.03,4.08,12.55,.60,.55,blue);box(0,5.39,4.10,13.15,.18,.66,brass);
 // Layered central keep with tapering bastion shoulders and mechanically functional rooftop signal tower.
 group('hq','roof');
 block(0,-3.68,13.60,13.3,12.65,12.48,5.10,5.53,stone,1.08);
 block(0,-4.55,10.82,10.82,9.85,9.88,5.54,6.85,royal,1.01);
 block(0,-4.55,10.22,10.22,10.05,10.0,6.85,7.06,brass,.89);
 block(0,Z,8.85,8.02,7.36,7.06,7.06,9.23,wall,.94);
 block(0,Z,7.62,7.31,7.65,7.36,9.23,9.48,brass,.67);
 block(0,Z,6.53,6.24,5.14,5.02,9.48,10.85,royal,.70);
 block(0,Z,5.22,5.15,4.81,4.67,10.85,11.09,gold,.55);
 for(let s of [-1,1]){
  for(let j=0;j<3;j++){let z=Z-2.3+j*2.3;box(s*4.05,8.06,z,.09,1.23,1.21,deep);for(let k=0;k<5;k++)box(s*4.13,7.59+k*.23,z,.10,.07,1.08,royal);box(s*4.18,8.76,z,.13,.11,1.35,brass);}
  for(let j=0;j<3;j++){let x=s*(1.10+j*.96);box(x,8.13,-1.72,.62,1.29,.10,blue);box(x,8.73,-1.61,.78,.11,.12,brass);}
  for(let i=0;i<4;i++){let z=-7.9+i*2.20;block(s*6.33,z,1.12,1.24,.84,1.02,6.52,7.44,stone,.20);box(s*6.33,7.48,z,.96,.12,1.15,brass);}
 }
 // Dramatic copper canopy and fixed beacon post, positioned centrally over the existing bunker.
 cyl(0,11.21,Z,2.8,2.9,.23,deep,24);cyl(0,11.46,Z,1.61,2.22,.29,brass,24);cyl(0,11.76,Z,.91,1.45,.29,deep,20);
 for(let i=0;i<8;i++){let a=i*Math.PI/4,x=2.39*Math.cos(a),z=Z+2.39*Math.sin(a);beam([x,11.3,z],[x*.64,12.15,Z+(z-Z)*.64],.10,brass,8);}
 cyl(0,13.12,Z,.24,.35,3.11,deep,16);cyl(0,14.58,Z,.11,.20,1.21,brass,12);
 for(let j=0;j<4;j++)cyl(0,13.91+j*.27,Z,.38,.38,.085,j%2?brass:royal,16);cyl(0,15.42,Z,.16,.22,.22,gold,14);
 // Roof lantern louvers: fixed base + two rotating opposed ring rotors, no globe or sphere.
 group('turbine','final');
 emit(new T.TorusGeometry(1.77,.105,9,48),brass,0,0,0,Math.PI/2);
 emit(new T.TorusGeometry(1.25,.083,8,48),royal,0,.12,0,Math.PI/2);
 for(let i=0;i<10;i++){let a=i*Math.PI/5,x=1.44*Math.cos(a),z=1.44*Math.sin(a);beam([.39*Math.cos(a),.08,.39*Math.sin(a)],[x,.08,z],.043,brass,7);box(x,.20,z,.43,.40,.19,gold,Math.PI/2-a,0,.18);box(x,.24,z,.30,.28,.05,deep,Math.PI/2-a);}
 group('extra','final');
 emit(new T.TorusGeometry(1.25,.082,8,48),brass,0,0,0,Math.PI/2);
 for(let i=0;i<6;i++){let a=i*Math.PI/3,x=1.20*Math.cos(a),z=1.20*Math.sin(a);beam([.26*Math.cos(a),0,.26*Math.sin(a)],[x,0,z],.041,royal,8);beam([x,-.09,z],[x*.62,.50,z*.62],.06,brass,8);box(x*.66,.48,z*.66,.32,.28,.15,gold,Math.PI/2-a);}
 // Distinct restoration: buttress balconies, conduit runs, finely repeated balustrades, crammed service galleries.
 group('hq','service');
 for(let s of [-1,1]){for(let i=0;i<8;i++){let z=-8.5+i*1.52;box(s*6.46,6.57,z,1.16,.07,1.31,stone);cyl(s*7.22,6.92,z,.042,.048,.71,brass,8);
 if(i<7)for(let y of [6.91,7.22])beam([s*7.22,y,z],[s*7.22,y,z+1.52],.030,deep,7);}
 pipe([[s*5.20,6.64,1.6],[s*5.20,6.64,-6.25],[s*4.1,7.45,-6.25]],.072,ox);
 // sunken repair galleries and fuel conduits on either side.
 for(let j=0;j<3;j++){let x=s*8.1,z=-7.96+j*2.65;block(x,z,2.60,2.45,2.26,2.16,.2,1.02,shadow,.32);cyl(x,1.65,z,.79,.92,1.28,royal,16);cyl(x,2.3,z,.88,.88,.12,brass,16);for(let a of [0,Math.PI/2,Math.PI,Math.PI*1.5])beam([x+.88*Math.cos(a),1.11,z+.88*Math.sin(a)],[x+.78*Math.cos(a),2.3,z+.78*Math.sin(a)],.045,ox,8);}
 pipe([[s*8.95,1.38,-7.8],[s*9.02,1.38,-2.65],[s*8.1,1.38,-2.65]],.14,brass);}
 // Enamel and cast-brass medallion with embossed Roman X, visually part of entrance header.
 block(0,4.49,1.65,.22,1.56,.19,4.73,5.40,deep,.10);
 beam([-.35,4.84,4.63],[.35,5.30,4.63],.06,gold,9);beam([-.35,5.30,4.63],[.35,4.84,4.63],.06,gold,9);
 for(let s of [-1,1])for(let i=0;i<6;i++){let x=s*(.95+i*.38);box(x,5.09,4.53,.18,.07,.10,brass);}
 group('district','service');
 // Paired maintenance terraces with recovering equipment, supply stairs and aged masonry.
 for(let s of [-1,1]){let x=s*10.02,z=-4.2,y=terrain(x,z);
 block(x,z,4.00,9.80,3.76,9.56,y-.22,y+.42,shadow,.47);
 for(let j=0;j<3;j++){let zz=z-3.1+j*2.94;box(x,y+1.0,zz,2.46,1.12,2.08,royal);block(x,zz,2.55,2.20,2.39,2.03,y+1.55,y+1.73,stone,.21);
 for(let k=0;k<9;k++)box(x-1.05+k*.26,y+1.0,zz+1.13,.11,.83,.08,brass);
 box(x,y+.57,zz+1.13,2.22,.12,.08,deep);for(let t of [-1,1])box(x+t*1.18,y+1.0,zz+1.13,.12,.99,.12,ox);}
 pipe([[x-s*1.25,y+.72,z-3.2],[s*8.45,1.11,z-3.2],[s*7.9,1.16,z-3.2]],.095,ox);
 // supplies by front, actual stacked wooden crates, recessed brass lamp stanchions
 for(let j=0;j<4;j++){let xx=s*(8.1+rand(-.2,.2)),zz=7.0+j*.93,yy=terrain(xx,zz);box(xx,yy+.37,zz,.83,.75,.84,take([stone,blue,wall]));for(let v of [-1,1])box(xx+v*.34,yy+.38,zz+.43,.09,.73,.07,ox);}
 for(let j=0;j<3;j++){let xx=s*(4.65+j*.31),zz=7.15+j*1.55,yy=terrain(xx,zz);block(xx,zz,.53,.54,.40,.43,yy-.15,yy+.35,shadow,.08);cyl(xx,yy+.75,zz,.065,.09,.92,deep,10);box(xx,yy+1.24,zz,.29,.16,.29,brass);}
 }
 // Set back around the peninsula, a substantial worn masonry and brass-grille perimeter.
 group('district','barrier');
 const per=[[-4.78,13.6],[-8.44,14.3],[-12.48,11.55],[-13.16,6.4],[-13.16,-4],[-12.8,-11.3],[-10.37,-15.4],[-3.6,-16.7],[3.6,-16.7],[10.37,-15.4],[12.8,-11.3],[13.16,-4],[13.16,6.4],[12.48,11.55],[8.44,14.3],[4.78,13.6]];
 for(let i=1;i<per.length;i++){let [x,z]=per[i-1],[X,ZZ]=per[i],L=Math.hypot(X-x,ZZ-z),N=Math.ceil(L/1.82),yaw=Math.atan2(-(ZZ-z),X-x);for(let k=0;k<N;k++){let u=(k+.5)/N,a=x+(X-x)*u,b=z+(ZZ-z)*u,y=terrain(a,b),h=k%6===3?.43:.82;box(a,y+h*.39,b,L/N-.08,h*.78,.74,shadow,yaw);box(a,y+h*.78,b,L/N-.13,.25,.65,stone,yaw);if(h>.5){box(a,y+h+.045,b,L/N-.12,.105,.71,brass,yaw);for(let j=0;j<4;j++){let t=(k+(j+.5)/4)/N,c=x+(X-x)*t,d=z+(ZZ-z)*t,cy=terrain(c,d);beam([c,cy+h+.08,d],[c,cy+h+.61,d],.035,royal,7);}box(a,y+h+.65,b,L/N-.11,.08,.10,ox,yaw);}}}
 // Nonuniform weathered rubble at exterior only, all anchored.
 group('district','service');for(let i=0;i<88;i++){let x=(rnd()<.5?-1:1)*rand(11.2,12.81),z=rand(-14.5,13.4),y=terrain(x,z),r=rand(.12,.31);emit(new T.DodecahedronGeometry(r,0),take([stone,shadow,wall]),x,y-r*.17,z,rand(-.15,.15),rand(0,3.14),rand(-.15,.15),rand(.85,1.3),rand(.42,.87),rand(.75,1.21),.20);}
 group('signal','final');for(let s of [-1,1]){for(let j=0;j<3;j++){let x=s*(4.65+j*.31),z=7.15+j*1.55,y=terrain(x,z);box(x,y+1.25,z+.16,.18,.08,.035,0xd6aa57);}for(let i=0;i<3;i++)box(s*(1.12+i*.96),8.06,-1.65,.12,.67,.06,0xb89a56);}
 doors(royal,deep,wall,brass);doorLights(0xdfb05b);
 return finish(VIP10_HOME,(m,t)=>{m.turbine.rotation.y=t*.00033;m.extra.rotation.y=-t*.00061;});
}
