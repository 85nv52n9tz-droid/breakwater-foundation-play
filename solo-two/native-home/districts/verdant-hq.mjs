import {builder} from './district-builder.mjs';
export const VERDANT_HOME=Object.freeze({footprint:{x:28,z:36},maxHQ:[9.1,12.46,11.0],mouth:[0,2.192742567,3.903],rampEndZ:8.975,rootOffset:.6,doorTravel:3.17,doorHeight:3.35,doorWidth:6.2,doorAperture:{x:[-3.10,3.10],y:[1.0,4.35]},movingPivots:{turbine:[0,8.32,-3.45],extra:[10.08,1.74,2.8]}});
export function createVerdantHQ(T,opt={}){
 const B=builder(T,{...opt,name:'Verdant Conservatory',seed0:615742,emissive:0xc5b879}),{group,box,cyl,beam,emit,meshTri,slab,polyPrism,chamfer,block,pipe,panel,vent,ramp,doors,doorLights,finish,rnd,rand,terrain}=B;
 const green=0x66755a,greenDeep=0x425346,olive=0x79845a,flax=0xc0b088,ochre=0xb59a53,stone=0xa79d81,stoneDark=0x756f5b,steel=0x4b5042,rust=0x8a6343,glass=0x48686b,glassLight=0x6c8980,glassDull=0x667766,soil=0x655641;
 const take=a=>a[Math.floor(rnd()*a.length)];
 // District 06: reclaimed seed-bank agronomy research vault + conservatory. The greenhouse roof,
 // side intake bays and irrigated planting beds are one survival installation, not separate cosmetics.
 group('district','base');
 slab(0,-3.8,10.6,11.5,0x8c8067,null,34,.075,.33);slab(-10.02,-3.2,3.15,10.3,0x958970,null,23,.09,.26);slab(10.10,-2.3,3.15,10.8,0x8b7d61,null,24,.10,.28);slab(0,11.2,3.65,5.8,0x7d7664,null,18,.08,.24);
 for(let j=0;j<45;j++){let x=(rnd()<.5?-1:1)*rand(7.6,12.1),z=rand(-14.5,14.0);slab(x,z,rand(.16,.62),rand(.14,.44),take([stoneDark,0x94866b,0x81765e]),null,7,.20,.17);}
 // Planted rows in raised low retaining beds. Low masonry embedded into actual land (not plates).
 function bed(x,z,w,d){let y=terrain(x,z);block(x,z,w,d,w-.12,d-.12,y-.17,y+.31,stoneDark,.24);block(x,z,w-.27,d-.27,w-.27,d-.27,y+.29,y+.37,soil,.20);for(let s of [-1,1]){box(x+s*(w*.5-.12),y+.41,z,.22,.17,d-.24,stone);box(x,y+.41,z+s*(d*.5-.12),w-.25,.17,.22,stone);}
  // Drip tubing with tiny collars every raised plant station.
  for(let zz=z-d/2+.46;zz<z+d/2-.4;zz+=.75){let xx=x+rand(-.075,.075),yy=y+.36;let rad=rand(.17,.32),height=rand(.24,.54);
    beam([xx,yy,zz],[xx,yy+height,zz],.026,0x746c47,6);
    for(let i=0;i<4;i++){let a=i*Math.PI/2+rand(0,.35),p=[xx+Math.cos(a)*rad,yy+height*.70,zz+Math.sin(a)*rad];beam([xx,yy+height*.28,zz],p,.017,0x80784a,5);emit(new T.IcosahedronGeometry(1,0),take([0x81924e,0x5c7541,0x79864d,0xa0a25d]),p[0],p[1],p[2],.14* Math.sin(a),a,0,rad*.80,rad*.44,rad*.58,.15);}
    emit(new T.IcosahedronGeometry(rad*.45,0),0x839047,xx,yy+height,zz,0,rand(0,3.14),0,.90,1,.90,.12);
  }
 }
 // Sunlit yard holds aligned growing beds with distinct foliage and connected pipe network.
 group('district','service'); for(let i=0;i<3;i++){bed(-10.15,-6.6+i*4.55,3.0,3.52);bed(10.10,-7.2+i*4.45,3.0,3.58);}
 // Dedicated nutrient solution tanks rise from rear corner, connected to greenhouse wall.
 for(let j=0;j<2;j++){let x=-10.34+j*2.10,z=-11.20,y=terrain(x,z);block(x,z,1.9,1.92,1.75,1.77,y-.20,y+.44,stoneDark,.30);cyl(x,y+1.58,z,.80,.82,2.32,green,18);cyl(x,y+2.88,z,.66,.81,.29,olive,18);for(let h of [.42,.94,1.68,2.53])cyl(x,y+h,z,.85,.85,.10,steel,18);for(let i=0;i<6;i++)box(x-.64+i*.25,y+1.55,z+.83,.05,1.93,.06,stoneDark);pipe([[x,y+2.98,z],[x,y+3.40,z],[x+1.1,y+3.40,z],[-7.22,3.0,-10.68]],.12,ochre);}
 pipe([[-7.22,1.2,-9.95],[-8.14,1.2,-8.9],[-8.14,.69,-1.2],[-8.14,.48,7.75]],.09,steel);
 pipe([[7.30,1.2,-8.45],[8.16,1.2,-7.95],[8.16,.65,-2.75],[10.08,1.42,2.8]],.105,olive);
 // Fan/filter room: low hexagonal dirty steel cabinet touching greenhouse side utility wall.
 let fx=9.48,fz=-11.3,fy=terrain(fx,fz);block(fx,fz,3.4,2.85,3.25,2.75,fy-.20,fy+.54,stoneDark,.40);box(fx,fy+1.58,fz,3.0,2.12,2.45,green);box(fx,fy+2.75,fz,3.23,.18,2.68,olive);vent(fx,fy+1.57,fz+1.27,2.12,1.43,steel,stoneDark);pipe([[8.05,fy+2.5,fz],[7.55,3.4,-10.70],[6.90,3.4,-10.15]],.16,rust);
 // Real greenhouse seed vault foundation, central launch chamber open at x0. Broad front clearance.
 group('hq','base');block(0,-3.35,14.8,14.5,14.2,14.1,-.39,.93,stoneDark,.83);box(0,.79,-2.0,6.65,.30,11.5,steel);ramp(greenDeep,steel,ochre);
 group('hq','frame');
 const back=-9.95,front=3.92;
 // Splayed warm concrete greenhouse foundation walls, overlaid by repaired olive steel.
 for(let s of [-1,1]){
   block(s*5.36,-3.00,4.15,13.50,3.75,13.1,.90,3.65,stone,.8);
   // Angled greenhouse wing sides support sloped insulated glazing. Form a single long building.
   const x0=s*3.46,x1=s*7.30,x2=s*7.02,z0=-9.72,z1=3.79;
   const A=[[x0,z0],[x1,z0],[x1,z1],[x0,z1]],C=[[x0,z0],[x2,z0],[x2,z1],[x0,z1]];
   polyPrism(s>0?A:A.reverse(),s>0?C:C.reverse(),3.63,4.85,greenDeep);
   for(let j=0;j<6;j++){let z=-8.1+j*2.08;box(s*7.18,2.46,z,.13,1.70,1.78,green);for(let yy of [1.70,3.19])box(s*7.26,yy,z,.13,.095,1.80,ochre);box(s*7.33,2.43,z,.07,1.56,1.68,greenDeep);}
   // Front splayed shoulder shield, tall reclaimed louver/inspection grilles.
   panel(s*5.23,2.69,front,2.90,3.24,green,steel);vent(s*5.24,1.83,front+.13,1.61,1.06,steel,olive);
   box(s*3.40,2.62,4.2,.47,3.29,.48,steel);box(s*3.64,2.62,4.41,.14,3.19,.15,ochre);
   for(let i=0;i<3;i++)box(s*(4.34+i*.63),3.86,front+.13,.43,.35,.11,i===1?flax:greenDeep);
   block(s*6.72,3.22,1.19,1.53,.89,1.26,.11,3.89,stoneDark,.18);
 }
 // Front portal frame, central void under beam. Back wall of connected greenhouse vault.
 box(0,4.53,4.03,6.78,.35,.82,steel);box(0,4.85,4.08,12.7,.52,.57,green);box(0,5.16,4.12,12.99,.18,.69,flax);
 block(0,-9.37,7.1,1.85,7.0,1.68,.92,5.19,stone,.21);
 // Distinct steep longitudinal roof, three visible weathered glass clerestories in one integrated canopy.
 group('hq','roof');
 const ridgeY=7.82,eave=4.85,w=6.8;
 for(let s of [-1,1])for(let j=0;j<8;j++){let za=back+(front-back)*j/8,zb=back+(front-back)*(j+1)/8;let colors=[glass,glassLight,glassDull,0x547265,0x7e8d74];let c=take(colors);let xa=s*.11,xb=s*w,ya=ridgeY-.02,yb=eave;
  // Geometric glazing strips with matte salt haze; alternating repairs not uniform sheets.
  for(let i=0;i<3;i++){let t=i/3,u=(i+1)/3,X=xa+(xb-xa)*t,XX=xa+(xb-xa)*u,Y=ya+(yb-ya)*t,YY=ya+(yb-ya)*u;
   meshTri([X,Y,za+.04,XX,YY,za+.04,XX,YY,zb-.04,X,Y,za+.04,XX,YY,zb-.04,X,Y,zb-.04],(j+i)%11===0?greenDeep:c);
   beam([X,Y+.044,za],[X,Y+.044,zb],.049,flax,7);
  }
  beam([xa,ya+.07,za],[xb,yb+.07,za],.065,steel,8);
  if(j%3===1){let x=xa+(xb-xa)*.59,y=ya+(yb-ya)*.59;box(x,y+.085,(za+zb)/2,.46,.09,.61,olive,0,0,s*.37,.17);}
 }
 for(let s of [-1,1]){beam([s*w,eave+.03,back],[s*w,eave+.03,front+.18],.16,greenDeep,10);beam([0,ridgeY,front+.19],[s*w,eave,front+.19],.15,steel,9);beam([0,ridgeY,back-.18],[s*w,eave,back-.18],.12,steel,8);
  meshTri([0,ridgeY,front+.10,s*w,eave,front+.10,0,eave,front+.10],glassDull);
  meshTri([0,ridgeY,back-.15,s*w,eave,back-.15,0,eave,back-.15],greenDeep);
 }
 beam([0,ridgeY+.10,back-.17],[0,ridgeY+.10,front+.16],.18,greenDeep,10);
 // Raised central weather-station / nursery ventilation crown replaces smooth modern tops.
 block(0,-3.45,5.32,7.42,5.17,7.28,7.66,8.00,greenDeep,.32);
 for(let s of [-1,1])for(let j=0;j<5;j++){let z=-6.10+j*1.33;box(s*2.61,8.14,z,.13,.43,1.21,steel);for(let k=0;k<4;k++)box(s*2.69,8.0+k*.087,z,.10,.038,1.13,green);}
 // Roof-mounted oscillating climate shade rack and visible gearbox. Signature idle moving native group.
 group('hq','service');for(let s of [-1,1]){box(s*2.30,8.32,-3.45,.30,.62,6.70,ochre);for(let j=0;j<3;j++){let z=-6.10+j*2.67;cyl(s*2.30,8.37,z,.17,.17,.27,steel,10,0,0,Math.PI/2);}}
 block(0,-7.16,1.16,1.05,1.07,.94,7.97,8.56,green,.22);cyl(0,8.55,-6.64,.25,.25,.15,ochre,12,Math.PI/2);
 group('turbine','final');for(let j=0;j<4;j++){let z=-2.54+j*1.65;box(0,.22,z,4.32,.16,1.43,olive);for(let s of [-1,1])box(s*2.13,.24,z,.11,.18,1.39,flax);for(let k=0;k<6;k++)box(-1.75+k*.70,.322,z,.065,.055,1.28,greenDeep);beam([-2.17,0,z],[2.17,0,z],.07,steel,8);}
 // Real roof ladder, rain gutters and inspection hatches fit the seed-bank silhouette.
 group('hq','service');for(let s of [-1,1]){let x=s*6.7;pipe([[x,4.76,front+.12],[x,4.76,-9.98],[x,2.25,-9.98],[s*7.4,1.43,-9.98]],.095,rust);
  for(let j=0;j<3;j++){let z=-7.55+j*3.0;box(s*6.66,4.92,z,.30,.12,.74,ochre);}
 }
 for(let s of [-1,1])beam([-6.72+s*.34,1.02,-8.1],[-6.72+s*.34,4.84,-8.1],.04,rust,7);for(let y=1.16;y<4.84;y+=.28)beam([-7.06,y,-8.0],[-6.38,y,-8.0],.039,ochre,7);
 // Reclaimed sprinkler over west beds; idle second linked rotation on right irrigation bed.
 group('district','service');let ix=10.08,iz=2.8,iy=terrain(ix,iz);block(ix,iz,.70,.70,.61,.64,iy-.18,iy+.40,stoneDark,.16);cyl(ix,(iy+1.74)/2,iz,.085,.13,1.74-iy,olive,10);cyl(ix,1.69,iz,.19,.19,.15,ochre,12);
 group('extra','final');cyl(0,0,0,.15,.15,.16,steel,10);for(let j=0;j<2;j++){let s=j===0?-1:1;beam([0,0,0],[s*1.16,.06,.48],.05,rust,8);beam([s*1.16,.06,.48],[s*1.39,-.02,.48],.05,ochre,8);cyl(s*1.40,-.06,.48,.074,.074,.13,steel,8);}
 // Low sandstone revetment and old mesh fencing. Coherent green/yellow band around planted area.
 group('district','barrier');const per=[[-11.0,13.62],[-12.9,9.45],[-13.0,2.8],[-13.1,-6.1],[-12.9,-11.9],[-10.6,-15.45],[-3.7,-16.05],[4.8,-16.08],[10.95,-15.22],[12.95,-11.42],[13.11,-4.4],[13.1,4.2],[12.94,10.0],[10.6,13.8],[7.2,14.02],[4.92,13.54]];
 function fence(A,B){let [x,z]=A,[X,Z]=B,L=Math.hypot(X-x,Z-z),ang=Math.atan2(-(Z-z),X-x),n=Math.ceil(L/1.75);for(let i=0;i<n;i++){let u=i/n,v=(i+1)/n,xx=x+(X-x)*u,zz=z+(Z-z)*u,Xx=x+(X-x)*v,Zz=z+(Z-z)*v,cy=terrain((xx+Xx)/2,(zz+Zz)/2);box((xx+Xx)/2,cy+.17,(zz+Zz)/2,L/n-.06,.36,.45,stoneDark,ang);box((xx+Xx)/2,cy+.38,(zz+Zz)/2,L/n-.06,.13,.40,green,ang);cyl(xx,terrain(xx,zz)+.81,zz,.055,.070,1.21,ochre,8);beam([xx,terrain(xx,zz)+.60,zz],[Xx,terrain(Xx,Zz)+.60,Zz],.032,steel,7);beam([xx,terrain(xx,zz)+1.26,zz],[Xx,terrain(Xx,Zz)+1.26,Zz],.027,steel,7);for(let j=0;j<7;j++){let q=j/7,r=Math.min(1,(j+2)/7);beam([xx+(Xx-xx)*q,cy+.5,zz+(Zz-zz)*q],[xx+(Xx-xx)*r,cy+1.19,zz+(Zz-zz)*r],.011,greenDeep,5);}if(i%3===0)box((xx+Xx)/2,cy+.75,(zz+Zz)/2,L/n*.65,.44,.06,olive,ang);}}
 for(let i=1;i<per.length;i++)fence(per[i-1],per[i]);fence([-11,13.62],[-7.55,14.07]);fence([-7.55,14.07],[-4.91,13.50]);
 group('district','service');for(let i=0;i<3;i++){let x=-9.95+i*.94,z=9.89+rand(-.12,.12),y=terrain(x,z);box(x,y+.48,z,.83,.96,.85,olive);for(let q=0;q<4;q++)box(x-.31+q*.21,y+.48,z+.45,.092,.86,.08,ochre);for(let h of [.19,.76])box(x,y+h,z+.51,.79,.12,.075,steel);}
 for(let i=0;i<42;i++){let x=(rnd()<.5?-1:1)*rand(11.55,12.8),z=rand(-14.8,13.3),y=terrain(x,z);emit(new T.DodecahedronGeometry(rand(.10,.31),0),take([stoneDark,stone,0x89826e]),x,y-.03,z,rand(-.16,.16),rand(0,3.14),rand(-.16,.16),rand(.82,1.32),rand(.43,.83),rand(.72,1.25),.18);}
 // Human-style physical numeral 06 and discreet yellow-green launch indicators.
 group('hq','final');box(0,4.85,4.43,1.08,.42,.065,greenDeep);
 for(let x of [-.17,.17]){box(x,5.00,4.49,.18,.035,.026,flax);box(x,4.70,4.49,.18,.035,.026,flax);box(x-.089,4.85,4.49,.035,.28,.026,flax);box(x+.089,4.93,4.49,.035,.13,.026,flax);box(x+.089,4.77,4.49,.035,.13,.026,flax);}box(.17,4.84,4.50,.18,.034,.028,flax);
 doors(greenDeep,steel,stoneDark,ochre);doorLights(0xd4c77e);
 return finish(VERDANT_HOME,(meshes,now)=>{meshes.turbine.rotation.z=.29*Math.sin(now*.00085);meshes.extra.rotation.y=now*.00145;});
}
