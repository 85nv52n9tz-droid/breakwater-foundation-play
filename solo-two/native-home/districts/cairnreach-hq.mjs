// DISTRICT 10 • Cairnreach Signal Archive. Unified reclaimed upland communications vault.
// All authored geometry is in local metres; +Z is existing Breakwater flight mouth.
import {builder} from './district-builder.mjs';
export const CAIRNREACH_HOME=Object.freeze({
 name:'Cairnreach Signal Archive',purpose:'Reclaimed highland civic records and mechanical communications archive',footprint:{x:28,z:36},
 mouth:[0,2.192742567,3.903],rampEndZ:8.975,rootOffset:.6,doorTravel:3.17,doorWidth:6.34,doorHeight:3.35,
 doorAperture:{x:[-3.17,3.17],y:[1.0,4.35]},maxHQ:[8.98,12.9,11.0],
 movingPivots:{turbine:[2.8,9.06,-.28],extra:[-3.65,7.69,.98]}
});
export function createCairnreachHQ(T,opt={}){
 const B=builder(T,{name:CAIRNREACH_HOME.name,seed0:94310811,emissive:0xe0a85a,...opt});
 const {group,box,cyl,beam,emit,meshTri,slab,polyPrism,chamfer,block,pipe,panel,vent,ramp,finish,rnd,rand,terrain}=B;
 // Weathered slate-violet enclosure, oxidized antique brass, pale quarry stone and graphite.
 const stone=0xa89b82,stoneL=0xc4b493,stoneD=0x786e61,plum=0x655f71,plumL=0x7d7687,plumD=0x444350,
       iron=0x3e4442,black=0x252729,ochre=0xb88946,copper=0x906746,bg=0x9d8e70,glass=0x414a4b;
 const pick=a=>a[Math.floor(rnd()*a.length)];
 function rail(a,b,y1,y2,posts=5){let dx=b[0]-a[0],dz=b[1]-a[1];for(let i=0;i<posts;i++){let t=i/(posts-1),x=a[0]+dx*t,z=a[1]+dz*t;cyl(x,(y1+y2)*.5,z,.035,.048,y2-y1,ochre,7);if(i<posts-1){let u=(i+1)/(posts-1);for(let y of [y1+.16,y2-.08])beam([x,y,z],[a[0]+dx*u,y,a[1]+dz*u],.026,iron,7)}}}
 function sidePlate(x,y,z,w,h,c=plum,dir=1){box(x,y,z,.10,h,w,c);box(x+dir*.07,y+h*.44,z,.08,.09,w,stoneD);box(x+dir*.07,y-h*.43,z,.08,.09,w,copper);for(let i of [-1,1])for(let j of [-1,1])cyl(x+dir*.065,y+i*h*.35,z+j*w*.38,.036,.036,.044,stoneL,8,0,0,Math.PI/2);}
 // Irregular setback apron flows into hand-built terraces; no single square plinth.
 group('district','base');slab(0,-2.7,11.65,12.8,stoneD,null,16,.075,.48);
 slab(-10.15,-3.4,2.65,8.1,stone,null,11,.13,.20);slab(10.25,-3.1,2.7,7.8,stoneD,null,12,.10,.30);
 slab(0,10.25,4.75,3.7,bg,null,12,.11,.16);slab(-7.6,6.3,4.1,3.9,stone,null,12,.12,.21);slab(7.9,7.35,3.85,3.5,stone,null,10,.11,.20);
 // Retaining foundation; floor at y1 leaves the original flight lane and straight mouth unobstructed.
 group('hq','base');block(0,-3.3,16.55,15.0,15.85,14.55,-.29,.70,stoneD,.85);
 block(0,-3.35,15.8,14.45,15.65,14.35,.70,1.0,stone,.76);
 box(0,.99,-2.80,6.52,.05,13.76,iron);
 ramp(plumD,iron,ochre);
 // Main vaulted defense archival hangar: massive battered stone side walls and back are separate hollow shell.
 group('hq','frame');
 for(let s of [-1,1]){
   block(s*6.48,-2.9,3.55,13.6,3.03,13.1,1.0,5.42,stone,.48);
   // Exposed structural depth: weathered broad outer shoulders, stepped corner supports.
   for(let j=0;j<4;j++){let z=-8.45+j*3.65;block(s*7.84,z,1.57,1.60,1.20,1.24,.91,4.50,stoneD,.28);block(s*7.75,z,1.41,1.45,1.08,1.18,4.50,4.79,stoneL,.24);}
   block(s*5.80,3.58,4.9,1.25,4.7,1.15,1.0,5.45,stone,.18);
   box(s*5.68,3.03,4.21,4.62,3.78,.17,plumD);
   // Nested thick jambs and recessed actual slide recess; physical inner x >=3.24.
   box(s*3.49,2.68,4.28,.50,3.36,.24,iron);box(s*3.66,2.68,4.43,.18,3.36,.12,ochre);
   box(s*7.37,2.91,4.34,.24,3.62,.14,copper);box(s*5.67,4.71,4.35,4.31,.30,.15,plum);
 }
 block(0,-9.77,15.65,2.10,15.25,1.72,1.0,5.42,stone,.50);
 // Interior black gallery, framing ribs, overhead lighting and paneling, visible on real door opening.
 for(let j=0;j<3;j++){let z=2.8-j*3.64;box(0,4.46,z,6.60,.17,.22,iron);for(let s of [-1,1])box(s*3.27,2.75,z,.12,3.35,.22,iron);}
 box(0,4.63,4.14,7.18,.49,.52,stoneD);box(0,4.88,4.26,9.37,.27,.50,plum);
 // Front armored records drawers are architecture fitted, not random props.
 for(let s of [-1,1]){
   panel(s*5.60,3.50,4.39,2.94,1.05,plumL,iron);
   vent(s*5.63,1.76,4.40,2.62,1.03,black,copper);
   for(let j=0;j<4;j++)box(s*(4.48+j*.73),3.77,4.52,.22,.12,.075,j%2?ochre:stoneL);
   // Worn side armor broad slabs with real seams and reinforcement ribs.
   for(let j=0;j<4;j++){let z=-8+j*3.2;sidePlate(s*7.54,3.38,z,2.67,1.92,j===2?plumL:plum,s);box(s*7.65,3.42,z,.13,.93,.10,copper);}
   // Exterior access ladder built into back buttress, away from approach.
   for(let q of [-1,1])beam([s*7.04,1.04,-7.78+q*.34],[s*7.04,5.85,-7.78+q*.34],.038,copper,8);
   for(let y=1.2;y<5.82;y+=.29)beam([s*7.04,y,-8.12],[s*7.04,y,-7.44],.031,ochre,7);
 }
 // Lower stepped roof terrace with setback, visible worn bands and herringbone masonry lip.
 group('hq','roof');block(0,-3.14,16.5,14.7,15.75,14.05,5.37,5.81,plumD,.74);
 block(0,-3.12,15.70,14.01,15.30,13.70,5.82,6.04,stoneL,.72);
 // Archive spine: broad, low asymmetric rectangular vault with recessed bands.
 block(-1.95,-4.62,10.45,9.30,9.84,8.76,6.02,6.54,stoneD,.52);
 block(-3.13,-4.75,7.58,8.25,7.35,7.97,6.53,8.67,plum,.42);
 block(-3.13,-4.75,7.74,8.41,7.60,8.27,8.64,8.93,stoneL,.42);
 block(-3.13,-4.75,6.89,7.57,6.45,7.18,8.92,9.27,plumD,.44);
 // Sweeping elongated low roof ribs, deep bronze tracks and physical stepped cornice.
 for(let i=0;i<6;i++){let z=-7.48+i*1.04;box(-3.12,9.27,z,6.25,.15,.13,stoneD);box(-3.12,9.38,z,5.86,.085,.085,copper);}
 // Tall right rectilinear signal-clock tower. Sloped stone base; no dish or observatory.
 block(2.80,-4.30,5.94,7.41,5.27,6.65,6.04,6.77,stoneD,.49);
 block(2.8,-4.30,5.18,6.64,4.48,5.78,6.76,11.66,stone,.52);
 block(2.8,-4.32,5.17,6.22,4.86,5.97,11.66,11.96,plumD,.51);
 block(2.8,-4.34,4.28,5.36,3.75,4.84,11.96,12.32,stoneL,.42);
 // Signal crown with architectural crenels, industrial guide posts, subtly mismatched repair panels.
 for(let s of [-1,1])for(let j=0;j<3;j++){let z=-6.02+j*1.69;block(2.8+s*1.54,z,.59,.64,.53,.56,12.29,12.77,stoneD,.12);box(2.8+s*1.54,12.75,z,.58,.12,.63,plumD);}
 box(2.8,12.44,-4.32,2.56,.20,2.92,plum);box(2.8,12.53,-4.32,2.20,.13,2.48,iron);
 // Tall vertical slit windows with true recesses and repeated finite mounting detail.
 for(let s of [-1,1])for(let j=0;j<4;j++){let y=7.34+j*1.04;box(2.8+s*2.36,y,-3.84,.12,.49,1.08,black);box(2.8+s*2.43,y,-3.84,.045,.30,.86,glass);box(2.8+s*2.48,y-.27,-3.84,.13,.09,1.29,copper);for(let zz of [-.32,0,.32])box(2.8+s*2.49,y,-3.84+zz,.065,.38,.05,stoneD);}
 // Archive tower front analog vault display and mechanical signal aperture housing.
 group('hq','service');box(2.8,9.06,-.89,4.33,3.98,.33,plumD);box(2.8,10.98,-.65,4.14,.23,.25,ochre);box(2.8,7.10,-.67,4.12,.23,.24,stoneD);
 cyl(2.8,9.06,-.68,1.89,1.89,.39,stoneD,28,Math.PI/2);cyl(2.8,9.06,-.43,1.76,1.76,.09,black,32,Math.PI/2);
 emit(new T.TorusGeometry(1.70,.085,9,40),copper,2.8,9.06,-.35);
 for(let j=0;j<16;j++){let a=j*Math.PI*2/16;let x=2.8+1.69*Math.cos(a),y=9.06+1.69*Math.sin(a);box(x,y,-.28,.13,.23,.08,j%4===0?stoneL:ochre,0,0,a-Math.PI/2);cyl(2.8+1.86*Math.cos(a),9.06+1.86*Math.sin(a),-.46,.046,.046,.07,iron,8,Math.PI/2);}
 // Rectangular analog time window on adjacent archive front, counterweight ticks fixed.
 box(-3.65,7.72,-.43,3.68,1.38,.24,iron);box(-3.65,7.70,-.29,3.41,1.13,.09,black);
 for(let i=0;i<7;i++){let x=-5.12+i*.49;box(x,8.04,-.19,.052,.26,.08,stoneL);}
 box(-3.65,7.29,-.15,3.42,.09,.07,ochre);
 // Mechanical seams, archive windows and weathered patches.
 for(let j=0;j<3;j++){let x=-5.43+j*1.93;panel(x,6.97,-.62,1.42,.56,plumL,stoneD);box(x,7.02,-.51,.90,.11,.06,black);}
 for(let j=0;j<4;j++){let z=-7.66+j*1.84;sidePlate(-6.62,7.83,z,1.35,1.39,j===1?plumD:plum,-1);}
 // Narrow common maintenance walkway positions ladder and rail, service wiring entirely outside flight lane.
 for(let s of [-1,1]){for(let j=0;j<7;j++){let z=-8.25+j*1.81;box(s*6.92,6.09,z,.70,.065,1.49,stoneD);for(let k=0;k<4;k++)box(s*6.67+k*.18,6.15,z,.036,.045,1.33,iron);}
 rail([s*7.05,-9.05],[s*7.05,2.1],6.08,6.96,8);}
 rail([-6.85,2.65],[-3.68,2.65],6.08,6.83,4);rail([3.64,2.65],[6.87,2.65],6.08,6.83,4);
 // Communication cable run comes from rear records racks to aperture tower (roof mounted but attached).
 pipe([[4.89,6.22,-8.1],[4.89,7.02,-8.1],[4.92,7.02,-5.75],[4.92,10.63,-5.75],[4.91,10.63,-2.12],[4.55,10.63,-2.12]],.16,copper,iron);
 for(let j=0;j<3;j++){let z=-7.3+j*.80;box(5.07,8.49,z,.35,.79,.47,plumD);box(5.26,8.49,z,.09,.59,.30,ochre);}

 // DISTRICT archive service architecture. Reclaimed filing pods, a connected cooling gallery and conduits.
 group('district','service');
 // Left retaining archive retrieval bay - one contiguous open-front masonry shelter housing distinct racks.
 const sx=-10.55,sz=-4.12,sy=terrain(sx,sz);
 block(sx,sz,5.35,6.88,4.94,6.54,sy-.36,sy+.42,stoneD,.38);
 for(let s of [-1,1])block(sx+s*2.24,sz,.66,6.12,.53,5.96,sy+.42,sy+2.92,stone,.14);
 box(sx,sy+2.62,sz-2.98,4.22,.52,.40,stone);box(sx,sy+3.11,sz-.1,4.88,.35,6.37,plumD);
 for(let j=0;j<6;j++){let z=sz-2.73+j*1.04;box(sx,sy+3.31,z,4.78,.12,.12,stoneD);}
 for(let j=0;j<3;j++){let x=sx-1.30+j*1.29;box(x,sy+1.47,sz-1.14,1.08,1.78,2.44,plum);for(let k=0;k<5;k++){let z=sz-.02;box(x,sy+.73+k*.30,z,1.02,.23,.16,k%2?plumD:plumL);box(x,sy+.72+k*.30,z+.11,.30,.05,.11,copper);}}
 // Right cooling/electrical gallery wrapped around archive buttress in a connected common utility line.
 const ex=10.45,ez=-5.90,ey=terrain(ex,ez);block(ex,ez,5.43,7.57,5.2,7.30,ey-.22,ey+.47,stoneD,.44);
 for(let j=0;j<2;j++){const z=ez-1.85+j*3.32,x=ex+.18;box(x,ey+1.28,z,3.45,1.65,2.75,plum);
  for(let k=0;k<6;k++)box(x-1.25+k*.50,ey+1.25,z+1.42,.32,1.29,.13,j?iron:plumD);
  box(x,ey+2.15,z,3.61,.18,2.88,stoneL);for(let s of [-1,1]){cyl(x+s*.98,ey+2.63,z-.36,.23,.27,.85,iron,14);for(let y of [ey+2.29,ey+2.77,ey+3.02])cyl(x+s*.98,y,z-.36,.32,.32,.09,copper,14);}
  pipe([[x+1.57,ey+.95,z],[x+2.1,ey+.95,z],[x+2.1,ey+.43,z+1.08],[12.47,terrain(12.47,ez+2.35)+.36,ez+2.35]],.20,plumD,iron);
 }
 pipe([[7.64,2.59,-4.54],[8.39,2.59,-4.54],[8.39,1.13,-3.53],[10.12,ey+.9,-3.53]],.30,copper,iron);
 pipe([[7.70,1.63,-6.92],[8.26,1.63,-6.92],[8.26,ey+.68,-8.02],[10.12,ey+.68,-8.02]],.23,plum,ochre);
 // Left archive rack power line embedded, gentle terrain-fit utility trough.
 const utility=[[ -11.82,sy+.38,sz+2.8],[-11.82,terrain(-11.82,sz+4)+.11,sz+4],[-8.36,terrain(-8.36,sz+4)+.13,sz+4],[-7.81,1.45,sz+4]];
 pipe(utility,.12,iron,copper);
 for(let j=0;j<3;j++){let x=-10.69+j*1.05,z=6.91,y=terrain(x,z);box(x,y+.43,z,.88,.89,.94,j===1?ochre:plum);box(x,y+.49,z+.49,.73,.22,.05,iron);box(x,y+.87,z,.92,.10,1.0,stoneD);}
 // Worn maintenance strip at ramp sides, direct sightline open.
 for(let s of [-1,1]){for(let j=0;j<5;j++){let x=s*(4.65+j*1.0),z=5.93+j*.36,y=terrain(x,z);box(x,y+.07,z,.86,.15,.94,stoneD,s*.16);for(let k=0;k<3;k++)box(x-.27+k*.27,y+.16,z,.044,.042,.62,iron,s*.16);}}
 // Low aged boundary fragments following terrain contour, not continuous square fence.
 group('district','barrier');
 const wall=(a,b,breaks=false)=>{let dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz),n=Math.max(1,Math.ceil(L/1.85)),ang=Math.atan2(-dz,dx);
  for(let i=0;i<n;i++){let t=(i+.5)/n,x=a[0]+dx*t,z=a[1]+dz*t,y=terrain(x,z),h=breaks&&i%3===1?.36:.86;
   block(x,z,L/n*.85,.66,L/n*.74,.53,y-.13,y+h,stoneD,.12);box(x,y+h+.05,z,L/n*.78,.12,.58,plumD,ang);if(h>.6){cyl(x,y+h+.18,z,.045,.055,.30,ochre,8);box(x,y+.53,z,L/n*.72,.17,.13,stoneL,ang);}
  }};
 const rim=[[-12.3,10.7],[-13.05,5.2],[-12.7,-.1],[-13.0,-7.1],[-11.8,-12.6],[-7.5,-15.0],[-1.5,-16.0],[5.5,-15.5],[10.8,-13.6],[13,-9.25],[13.04,-2.1],[12.94,5.1],[11.85,10.2],[8.0,13.0]];
 for(let i=1;i<rim.length;i++)wall(rim[i-1],rim[i],i%4===2);
 // Standing broken stone posts and utility-cable entrance cheeks (outside landing bay).
 for(let s of [-1,1])for(let j=0;j<3;j++){let x=s*(5.13+j*1.72),z=11.25+j*.28,y=terrain(x,z);block(x,z,.74,.78,.58,.65,y-.18,y+.64,stone,.12);box(x,y+.64,z,.63,.12,.61,plum);}
 for(let i=0;i<100;i++){let x=(rnd()<.5?-1:1)*rand(9.0,12.95),z=rand(-14.9,12.9);if(x<-8&&z<-1&&z>-8||x>8&&z<-2&&z>-11)continue;let y=terrain(x,z),r=rand(.13,.40);emit(new T.DodecahedronGeometry(r,0),pick([0x8d7c66,0x9b8c72,0x746d60]),x,y-r*.10,z,rand(-.35,.35),rand(0,Math.PI),rand(-.25,.25),rand(.72,1.55),rand(.44,.82),rand(.71,1.4),.15);}
 // Physical stencil 10 on forehead, chipped engraved plate.
 group('hq','final');box(0,4.89,4.57,1.04,.34,.061,plumD);
 const num=(x,y,n)=>{const t=.034,s=.155,h=.237,z=4.61;if(n===1){box(x,y,z,t,h,.04,stoneL);box(x-.05,y+h/2-.035,z,.090,t,.04,stoneL);}else {for(let j of [-1,1]){box(x,y+j*h/2,z,s,t,.04,stoneL);box(x+j*s/2,y,z,t,h,.04,stoneL)}}};
 num(-.12,4.89,1);num(.11,4.89,0);
 // Actual two independently moving doors. All parts start within exact leaf width.
 for(let s of [-1,1]){group(s<0?'left':'right','final');let x=s*1.55;box(x,2.675,4.08,3.10,3.35,.34,iron);for(let k=0;k<5;k++){let y=1.32+k*.66;box(x,y,4.29,2.98,.60,.14,k===4?plum:k%2?stoneD:0x81776d);box(x,y-.30,4.38,2.97,.064,.085,iron);for(let j of [-1,1])cyl(x+j*1.37,y,4.43,.039,.039,.050,stoneL,8,Math.PI/2);}
 for(let j of [-1,1])box(x+j*1.43,2.675,4.44,.15,3.29,.12,copper);box(s*.16,2.70,4.48,.18,.73,.11,ochre);
 box(x,4.05,4.46,2.76,.16,.07,plumL);}
 // Moving analog signal aperture drum: actual radial cut slats, rotating independent native mesh.
 group('turbine','final');cyl(0,0,.085,1.53,1.53,.065,plumD,32,Math.PI/2);emit(new T.TorusGeometry(1.45,.073,9,40),ochre,0,0,.19);
 for(let i=0;i<5;i++){let a=i*Math.PI*2/5;box(.73*Math.cos(a),.73*Math.sin(a),.20,1.20,.39,.09,i%2?stoneL:plumL,0,0,a+.21);box(.97*Math.cos(a),.97*Math.sin(a),.27,.72,.16,.045,copper,0,0,a+.24);}
 cyl(0,0,.26,.31,.31,.16,iron,18,Math.PI/2);cyl(0,0,.37,.15,.15,.11,ochre,14,Math.PI/2);
 // Analog pointer, independent slow clock counterweight in archive window (not a globe/dish).
 group('extra','final');box(0,0,-1.10,.90,.10,.09,ochre);box(.39,0,-1.09,.14,.31,.11,stoneL);cyl(0,0,-1.035,.11,.11,.10,copper,14,Math.PI/2);
 // Fixed low warm optical slots outside the 6.34 m aperture; no runaway neon.
 group('signal','final');for(let s of [-1,1]){for(let j=0;j<4;j++)box(s*3.34,1.44+j*.72,4.49,.072,.22,.055,0xe8b86d);box(s*1.96,4.43,4.55,1.28,.084,.072,0xd6ac66);for(let j=0;j<4;j++){let t=.1+.23*j;box(s*2.71,1+(.11-1)*t+.058,4.15+(8.975-4.15)*t,.075,.043,.21,0xe1ac59,0,.18)}}
 for(let j=0;j<5;j++)box(-5.0+j*.65,8.31,-.17,.16,.08,.043,0xcbad72);
 return finish(CAIRNREACH_HOME,(m,now)=>{if(m.turbine)m.turbine.rotation.z=now*.00054;if(m.extra)m.extra.rotation.z=.34*Math.sin(now*.00115)});
}
