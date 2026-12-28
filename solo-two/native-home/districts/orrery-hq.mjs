import {builder} from './district-builder.mjs';
export const ORRERY_HOME=Object.freeze({footprint:{x:28,z:36},maxHQ:[9.2,12.46,11.0],mouth:[0,2.192742567,3.903],rampEndZ:8.975,rootOffset:.6,doorTravel:3.17,doorHeight:3.35,doorWidth:6.2,doorAperture:{x:[-3.10,3.10],y:[1.0,4.35]},movingPivots:{turbine:[0,10.18,-4.65],extra:[0,10.18,-4.65]}});
export function createOrreryHQ(T,opt={}){
 const B=builder(T,{...opt,name:'Orrery Station',seed0:701726,emissive:0xb8b7e3}),{group,box,cyl,beam,emit,meshTri,slab,polyPrism,chamfer,block,pipe,panel,vent,ramp,doors,doorLights,finish,rnd,rand,terrain}=B;
 const indigo=0x535b79,indigoDeep=0x353d56,lavender=0x747c92,cream=0xb9ae9d,creamDark=0x897f70,flax=0xb8a27d,bronze=0xa08556,copper=0x89664e,steel=0x44464b,slate=0x6c6865,black=0x30343e;
 const take=a=>a[Math.floor(rnd()*a.length)];
 // District 07: abandoned astronomy and longitude-calibration station, reclaimed for ships.
 // Its unique silhouette is a long stepped angular basement plus a tall tiered armillary tower.
 group('district','base');slab(0,-3.35,10.55,11.9,0x92846e,null,38,.075,.26);slab(-9.7,-4.0,3.15,10.60,0x84786a,null,25,.09);slab(9.7,-4.0,3.18,10.65,0x8b7e6d,null,24,.10);slab(0,11.0,3.75,5.70,0x78716b,null,18,.09);
 for(let j=0;j<52;j++){let x=(rnd()<.5?-1:1)*rand(7.5,12.05),z=rand(-14.2,14.6);slab(x,z,rand(.15,.81),rand(.15,.52),take([creamDark,0x999080,0x786f62]),null,7,.18,.16);}
 // Worn historical observatory forecourt with buried radial segmented azimuth stones: part of terrain.
 for(let j=0;j<38;j++){let a=j*Math.PI*2/38,x=8.45*Math.cos(a),z=-3.5+9.4*Math.sin(a);if(Math.abs(x)<3.5&&z>4.2)continue;let y=terrain(x,z);box(x,y+.035,z,.28,.071,.77,creamDark,a,0,0,.14);if(j%4===0)box(x,y+.080,z,.12,.08,.67,bronze,a)}
 // Exact canonical launch bunker footing and clear axis.
 group('hq','base');block(0,-3.25,15.9,14.75,14.85,14.22,-.40,.91,creamDark,1.3);box(0,.79,-2.0,6.65,.30,11.5,steel);ramp(slate,steel,bronze);
 group('hq','frame');
 // Strong octagonal shoulder walls fold into the building's meridian tower. Portal stays open inside.
 for(let s of [-1,1]){let A=[[s*3.46,-9.40],[s*6.40,-10.3],[s*8.05,-8.7],[s*8.00,.95],[s*6.3,4.18],[s*3.46,4.18]],B=[[s*3.46,-8.90],[s*6.02,-9.50],[s*7.11,-8.04],[s*7.18,.83],[s*6.01,3.65],[s*3.46,3.65]];polyPrism(s>0?A:A.reverse(),s>0?B:B.reverse(),.91,5.41,cream);
   // Faded indigo panels are physically bolted to masonry. Contrasting vertical bronze pilasters.
   for(let j=0;j<4;j++){let z=-7.21+j*2.15;box(s*7.54,2.80,z,.19,2.92,1.86,indigo,0,0,s*.075,.09);for(let k=0;k<5;k++)box(s*7.66,1.60+k*.63,z,.095,.082,1.76,indigoDeep);box(s*7.64,4.19,z,.14,.19,1.88,creamDark);box(s*7.67,1.56,z,.12,.13,1.86,bronze);}
   panel(s*5.22,2.84,4.02,2.88,3.30,indigo,steel);vent(s*5.28,1.93,4.17,1.80,1.09,black,bronze);box(s*3.40,2.63,4.20,.48,3.30,.48,steel);box(s*3.68,2.63,4.42,.13,3.25,.15,bronze);
   block(s*6.85,3.14,1.37,1.65,1.02,1.20,.13,4.03,creamDark,.22);box(s*6.62,4.03,3.35,.57,.19,.67,bronze);
   // Old observatory shield windows and brass repair strip.
   for(let j=0;j<4;j++)box(s*(4.35+j*.51),3.86,4.17,.36,.32,.09,j===1?bronze:indigoDeep);
   for(let j=0;j<7;j++){let x=s*rand(4.04,6.35),yy=rand(1.05,1.43),r=rand(.055,.13);meshTri([x-r,yy,4.23,x+r,yy+.055,4.24,x+r*.37,yy+rand(.12,.27),4.25],take([creamDark,copper,cream]));}
 }
 block(0,-9.08,7.2,2.05,7.05,1.84,.91,5.42,cream,.27);
 box(0,4.54,4.04,6.76,.35,.86,steel);box(0,4.85,4.08,12.91,.52,.57,indigo);box(0,5.17,4.12,13.14,.17,.70,cream);
 // Roof wraps the long base, sharply faceted terraces and central octagonal observatory tower.
 group('hq','roof');block(0,-2.88,14.9,13.65,14.4,13.2,5.40,5.97,indigoDeep,1.24);block(0,-2.91,14.48,13.22,13.95,12.79,5.97,6.27,cream,1.17);block(0,-4.45,11.38,9.7,10.03,8.65,6.27,6.71,creamDark,.93);
 // Tall faceted tower rooted above main chamber, viewed as observatory not a separate HQ object.
 const ring=(r,n=10,z=-4.65)=>Array.from({length:n},(_,i)=>{let a=2*Math.PI*i/n+Math.PI/n;return [r*Math.cos(a),z+r*Math.sin(a)]});
 polyPrism(ring(4.28),ring(3.98),6.69,7.11,indigoDeep);
 polyPrism(ring(3.98),ring(3.62),7.10,8.32,cream);
 polyPrism(ring(3.64),ring(3.43),8.31,8.63,indigo);
 polyPrism(ring(3.45),ring(3.28),8.63,8.86,bronze);
 // Actual radial recessed window niches and corner ribs are cut visually into cap band.
 for(let i=0;i<10;i++){let a=2*Math.PI*i/10,rr=3.71,x=rr*Math.cos(a),z=-4.65+rr*Math.sin(a);let yaw=Math.PI/2-a;box(x,7.83,z,1.33,.75,.10,black,yaw);box(x+.065*Math.cos(a),7.85,z+.065*Math.sin(a),1.12,.58,.05,0x4b566a,yaw);box(x,8.19,z,1.46,.12,.22,bronze,yaw);let t=a+Math.PI/10,xx=3.92*Math.cos(t),zz=-4.65+3.92*Math.sin(t);beam([xx,7.14,zz],[xx*.92,8.26,-4.65+(zz+4.65)*.92],.075,creamDark,7);}
 // Instrument bowl and drive ring: physically anchored socket base for rotating armillary.
 cyl(0,8.83,-4.65,2.87,3.23,.23,indigoDeep,28);
 cyl(0,9.03,-4.65,1.14,1.49,.28,bronze,24);
 cyl(0,9.32,-4.65,.40,.63,.43,steel,20);cyl(0,9.56,-4.65,.39,.40,.15,copper,20);
 // Trunnion support bolts, horizontal counterweights and steel safety deck.
 group('hq','service');for(let j=0;j<10;j++){let a=j*2*Math.PI/10;let x=Math.cos(a)*2.92,z=-4.65+Math.sin(a)*2.92;cyl(x,9.01,z,.045,.045,.31,bronze,8);if(j<10){let b=(j+1)*2*Math.PI/10;beam([x,9.12,z],[2.92*Math.cos(b),9.12,-4.65+2.92*Math.sin(b)],.024,steel,7);}}
 for(let s of [-1,1]){block(s*4.89,-.95,1.25,1.96,1.11,1.81,6.23,6.67,creamDark,.23);box(s*4.89,6.69,-.95,1.11,.11,1.64,indigoDeep);for(let k=0;k<7;k++)box(s*4.89-.43+k*.14,6.76,-.95,.042,.072,1.47,bronze);}
 // Low roof observatory walkway, access hatches, auxiliary cable tray.
 for(let j=0;j<6;j++){let x=-3.55+j*1.40;box(x,6.29,1.84,1.28,.046,1.47,0x9e9484);box(x,6.345,1.10,1.20,.035,.05,creamDark);for(let s of [-1,1])box(x+s*.62,6.342,1.84,.035,.035,1.37,creamDark);}
 for(let s of [-1,1]){for(let i=0;i<6;i++){let z=-8.35+i*2.02;box(s*6.01,6.31,z,1.02,.09,1.70,creamDark);cyl(s*6.75,6.63,z,.052,.056,.67,bronze,8);if(i<5)for(let y of [6.62,6.93])beam([s*6.75,y,z],[s*6.75,y,z+2.02],.023,steel,7);}pipe([[s*5.00,6.42,2.63],[s*5.00,6.42,-4.62],[s*3.61,7.1,-4.62]],.073,copper);}
 block(0,-.85,1.83,1.53,1.69,1.41,6.28,6.52,steel,.25);box(0,6.54,-.85,1.61,.10,1.34,indigo);
 // Two connected sloped buttressed instrument annexes with pale louvers; no detached cosmetic HQ.
 for(let s of [-1,1]){let x=s*7.00,z=-5.75;block(x,z,2.82,4.02,2.36,3.58,.9,3.40,creamDark,.42);block(x,z,2.45,3.80,2.33,3.71,3.40,3.62,indigo,.32);for(let j=0;j<8;j++)box(x-.79+j*.22,2.20,z+1.99,.11,1.75,.11,bronze);cyl(x,4.08,z-.63,.25,.33,.90,indigoDeep,12);cyl(x,4.56,z-.63,.36,.36,.16,copper,12);}
 // Signature IDLE — actual three-dimensional nested armillary ring and globe, not a colored overlay.
 // Outer rings/tick marks turn slowly around vertical axis; separate globe rotates on tilted axis.
 group('turbine','final');
 for(let i=0;i<3;i++){let a=i*Math.PI/3;let ringR=2.13-i*.12;emit(new T.TorusGeometry(ringR,.07,9,64),i===1?copper:bronze,0,0,0,Math.PI/2-a*.61,a*.78,a*.46);
  for(let j=0;j<24;j++){let t=j*2*Math.PI/24;let R=ringR;let p=new T.Vector3(R*Math.cos(t),R*Math.sin(t),0),q=new T.Vector3((R-.17)*Math.cos(t),(R-.17)*Math.sin(t),.03),rot=new T.Euler(Math.PI/2-a*.61,a*.78,a*.46);p.applyEuler(rot);q.applyEuler(rot);beam(p.toArray(),q.toArray(),.021,j%6?bronze:cream,6);}
 }
 for(let s of [-1,1]){beam([s*2.14,0,0],[s*1.87,0,0],.08,steel,9);cyl(s*2.14,0,0,.16,.16,.20,copper,10,0,0,Math.PI/2);}
 group('extra','final');
 emit(new T.SphereGeometry(1.38,36,20),0x546882,0,0,0,0,0,0,1,1,1,.055);
 // Textured globe landforms with irregular longitude outlines intrinsically modeled above sphere.
 function globeLand(lon,lat,sx,sy,c){const p=[];function sph(a,b,r=1.399){return [r*Math.cos(b)*Math.cos(a),r*Math.sin(b),r*Math.cos(b)*Math.sin(a)]}
 let ring=[];for(let i=0;i<13;i++){let a=i*Math.PI*2/13,r=rand(.60,1.16);ring.push(sph(lon+Math.cos(a)*sx*r,lat+Math.sin(a)*sy*r));}let center=sph(lon,lat,1.401);for(let i=0;i<ring.length;i++)p.push(...center,...ring[i],...ring[(i+1)%ring.length]);meshTri(p,c);}
 for(let q of [[.55,.26,.45,.47],[2.12,.45,.52,.31],[3.03,-.24,.39,.38],[4.52,.28,.55,.37],[5.6,-.40,.31,.26],[1.13,-.52,.30,.24]])globeLand(...q,take([flax,0x8f906d,0x9e997c,creamDark]));
 for(let j=0;j<7;j++){let lat=-1.12+j*.37,rr=1.405*Math.cos(lat),yy=1.405*Math.sin(lat);emit(new T.TorusGeometry(rr,.014,5,48),bronze,0,yy,0,Math.PI/2);}
 for(let j=0;j<6;j++)emit(new T.TorusGeometry(1.408,.014,5,48),bronze,0,0,0,0,j*Math.PI/6,0);
 cyl(0,-1.46,0,.10,.10,.23,copper,12);cyl(0,1.46,0,.10,.10,.23,copper,12);
 // Below: two satellite instrument pads belonging to the observatory. Connected with actual
 // low cable trays, calibrating posts and historical machinery, not extra HQs.
 group('district','service');
 const ox=-9.7,oz=-6.45,oy=terrain(ox,oz);block(ox,oz,4.24,7.20,4.04,7.03,oy-.20,oy+.46,creamDark,.58);
 block(ox,oz-1.75,3.85,3.65,3.69,3.48,oy+.44,oy+.89,cream,.38);
 // Weathered horizontal transit bench and nested telescope on pivot.
 for(let s of [-1,1]){box(ox+s*1.16,oy+.95,oz-1.75,.32,1.05,1.51,indigo);box(ox+s*1.16,oy+1.54,oz-1.75,.47,.14,1.6,bronze);}
 beam([ox,oy+1.62,oz-3.08],[ox,oy+2.72,oz-.20],.43,indigoDeep,16);beam([ox,oy+2.69,oz-.25],[ox,oy+2.96,oz+.49],.58,creamDark,18);for(let s of [-1,1])beam([ox+s*1.1,oy+1.0,oz-1.75],[ox+s*.38,oy+2.07,oz-1.75],.085,copper,8);
 pipe([[ox+1.8,oy+.36,oz],[-7.80,oy+.37,oz],[-7.70,1.1,oz]],.09,bronze);
 // Receiver amplifier on right, stepped quarter dome and conduit running into tower's lower wall.
 const rx=9.95,rz=-6.8,ry=terrain(rx,rz);block(rx,rz,3.63,6.0,3.43,5.80,ry-.22,ry+.58,creamDark,.53);box(rx,ry+1.64,rz,2.89,2.13,4.92,indigo);block(rx,rz,3.08,5.11,2.88,4.90,ry+2.71,ry+3.00,cream,.24);vent(rx,ry+1.54,rz+2.5,2.0,1.45,black,bronze);
 for(let j=0;j<3;j++){let z=rz-1.4+j*1.39;cyl(rx,ry+3.25,z,.32,.42,.38,indigoDeep,12);for(let k=0;k<3;k++)cyl(rx,ry+3.10+k*.13,z,.43,.43,.055,bronze,14);}
 pipe([[rx-1.52,ry+2.0,rz],[8.53,2.01,rz],[7.47,2.01,rz]],.17,copper);
 // Left ground instrument storage and maintenance cabinet, warm bronze/canvas tones.
 for(let i=0;i<3;i++){let x=-10.53+i*1.09,z=7.4+rand(-.18,.18),y=terrain(x,z);box(x,y+.53,z,.96,1.06,.96,creamDark);for(let s of [-1,1])box(x+s*.39,y+.52,z+.51,.10,.99,.08,bronze);box(x,y+.58,z+.57,.24,.12,.06,flax);}
 // Calibrating marks on old concrete platforms, not map overlays or arrows.
 for(let s of [-1,1])for(let i=0;i<5;i++){let x=s*(6.8+i*.97),z=9.38+i*.36,y=terrain(x,z);block(x,z,.40,.45,.36,.40,y-.13,y+.46,creamDark,.09);cyl(x,y+.50,z,.11,.11,.10,bronze,10);}
 // Railings follow scalloped old retaining wall; repeated weathered bronze observatory trim.
 group('district','barrier');const per=[[-11.05,13.6],[-12.91,10.08],[-13.17,3.9],[-13.20,-4.3],[-13,-11.2],[-10.63,-15.13],[-3.88,-16.24],[4.22,-16.30],[10.56,-15.12],[12.91,-11.21],[13.15,-4.5],[13.19,3.85],[12.96,9.99],[10.80,13.62],[7.30,14.11],[4.88,13.42]];
 function arcWall(A,B){let [x,z]=A,[X,Z]=B,L=Math.hypot(X-x,Z-z),a=Math.atan2(-(Z-z),X-x),n=Math.ceil(L/2.05);for(let i=0;i<n;i++){let u=i/n,v=(i+1)/n,xx=x+(X-x)*u,zz=z+(Z-z)*u,Xx=x+(X-x)*v,Zz=z+(Z-z)*v,cx=(xx+Xx)/2,cz=(zz+Zz)/2,cy=terrain(cx,cz),h=i%4===2?.40:.76;box(cx,cy+h*.38,cz,L/n-.08,h*.76,.65,creamDark,a);box(cx,cy+h*.79,cz,L/n-.13,h*.37,.54,i%2?indigo:cream,a);if(h>.5){box(cx,cy+h+.035,cz,L/n-.14,.12,.59,bronze,a);cyl(xx,terrain(xx,zz)+1.02,zz,.045,.065,.86,bronze,8);beam([xx,terrain(xx,zz)+1.34,zz],[Xx,terrain(Xx,Zz)+1.34,Zz],.025,steel,6);for(let j=0;j<3;j++){let t=(j+.5)/3,q=xx+(Xx-xx)*t,r=zz+(Zz-zz)*t;beam([q,cy+.79,r],[q,cy+1.35,r],.026,bronze,6);}}}}
 for(let i=1;i<per.length;i++)arcWall(per[i-1],per[i]);arcWall([-11.05,13.6],[-7.6,14.04]);arcWall([-7.6,14.04],[-4.87,13.42]);
 group('district','service');for(let i=0;i<64;i++){let x=(rnd()<.5?-1:1)*rand(10.8,12.8),z=rand(-14.7,13.3);if(z<1&&z>-10.7&&Math.abs(x)<11.4)continue;let y=terrain(x,z),r=rand(.12,.31);emit(new T.DodecahedronGeometry(r,0),take([creamDark,cream,0x8d8274]),x,y-r*.19,z,rand(-.15,.15),rand(0,3.14),rand(-.15,.15),rand(.8,1.3),rand(.46,.88),rand(.73,1.21),.17);}
 group('hq','final');box(0,4.86,4.42,1.08,.44,.07,indigoDeep);
 for(let x of [-.17,.17])box(x,5.00,4.49,.18,.035,.026,cream);
 box(-.17,4.71,4.49,.18,.035,.026,cream);for(let s of [-1,1])box(-.17+s*.09,4.85,4.49,.035,.28,.026,cream);box(.26,4.85,4.49,.035,.28,.026,cream);
 doors(indigoDeep,steel,creamDark,bronze);doorLights(0xc4bbdd);
 return finish(ORRERY_HOME,(meshes,now)=>{meshes.turbine.rotation.y=now*.00021;meshes.extra.rotation.set(.25,-now*.00035,.12);});
}
