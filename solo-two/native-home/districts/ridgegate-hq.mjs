// Original terrain-native Ridgegate Powerhouse. Dimensions in world metres, root terrain-relative.
// +Z is the original Breakwater ramp direction, Y up. No external assets required.
export const RIDGEGATE_HOME = Object.freeze({footprint:{x:28,z:36},maxHQ:[8.98,12.46,11.0],mouth:[0,2.192742567,3.903],rampEndZ:8.975,rootOffset:.6,doorTravel:3.17,doorHeight:3.35,doorWidth:6.2,doorAperture:{x:[-3.10,3.10],y:[1.0,4.35]},turbinePivot:[10.25,2.05,4.98]});
export function createRidgegateHQ(T,{heightAt=null,wornTexture=null,patinaTexture=null}={}) {
  const root=new T.Group();root.name='Ridgegate Powerhouse • local metres';const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.92,metalness:.04,map:patinaTexture??wornTexture??null,side:T.DoubleSide});
  const lightmat=new T.MeshStandardMaterial({vertexColors:true,roughness:.85,metalness:0,emissive:0xd29b33,emissiveIntensity:.18,side:T.DoubleSide});
  const layers={district:[],hq:[],left:[],right:[],turbine:[],signal:[]};let layer='hq',stage='base',ranges={};
  let seed=47129411;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};const rand=(a,b)=>a+(b-a)*rnd();
  const color=hex=>new T.Color(hex);
  const obj=new T.Object3D(),normalM=new T.Matrix3(),vv=new T.Vector3(),nn=new T.Vector3();
  // Bake primitives to draw-call-efficient groups with directional UV, per-panel and face wear.
  function emit(g,base,x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1,wear=.075){
    obj.position.set(x,y,z);obj.rotation.set(rx,ry,rz);obj.scale.set(sx,sy,sz);obj.updateMatrix();normalM.getNormalMatrix(obj.matrix);
    const p=g.attributes.position,n=g.attributes.normal,idx=g.index?.array, count=idx?idx.length:p.count; const a=new Float32Array(count*11),c=color(base);let k=0;
    for(let i=0;i<count;i+=3){const tone=rand(1-wear,1+wear),soil=rand(0,.035);for(let j=0;j<3;j++){const q=idx?idx[i+j]:i+j;vv.fromBufferAttribute(p,q).applyMatrix4(obj.matrix);nn.fromBufferAttribute(n,q).applyMatrix3(normalM).normalize();let f=tone*rand(.98,1.02),dust=.04*Math.max(0,1-vv.y*.7);a[k++]=vv.x;a[k++]=vv.y;a[k++]=vv.z;a[k++]=nn.x;a[k++]=nn.y;a[k++]=nn.z;a[k++]=c.r*f+soil*.52+dust;a[k++]=c.g*f+soil*.41+dust*.7;a[k++]=c.b*f+soil*.27+dust*.35;
      let ax=Math.abs(nn.x),ay=Math.abs(nn.y),az=Math.abs(nn.z);a[k++]=(ax>az&&ax>ay?vv.z:vv.x)*.29;a[k++]=(ay>ax&&ay>az?vv.z:vv.y)*.29;}}
    const off=layers[layer].reduce((n,x)=>n+x.length/11,0);(ranges[layer]??=[]).push({stage,first:off,count:a.length/11});layers[layer].push(a);g.dispose();
  }
  const box=(x,y,z,w,h,d,c,ry=0,rx=0,rz=0,wear=.09)=>emit(new T.BoxGeometry(w,h,d),c,x,y,z,rx,ry,rz,1,1,1,wear);
  function cyl(x,y,z,r1,r2,h,c,sides=10,rx=0,ry=0,rz=0){emit(new T.CylinderGeometry(r1,r2,h,sides),c,x,y,z,rx,ry,rz,1,1,1)}
  function beam(a,b,r,c,sides=7){const v=new T.Vector3(...a),w=new T.Vector3(...b),m=v.clone().add(w).multiplyScalar(.5),q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),w.clone().sub(v).normalize()),e=new T.Euler().setFromQuaternion(q);emit(new T.CylinderGeometry(r,r,w.distanceTo(v),sides),c,m.x,m.y,m.z,e.x,e.y,e.z)}
  function meshTri(p,c){let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.computeVertexNormals();emit(g,c)}
  const terrain=(x,z)=>heightAt?heightAt(x,z):-.60;
  // Grounded irregular worn slabs, recessed rubble/foundation edge; not a square district base.
  function slab(cx,cz,rx,rz,c,yTop,segments=12,jitter=.11,bottomDepth=.30,angle=0) {
    const rim=[],base=[];for(let i=0;i<segments;i++){let t=i/segments*Math.PI*2,r=rand(1-jitter,1+jitter);let x=cx+Math.cos(t)*rx*r,z=cz+Math.sin(t)*rz*r;let y=yTop==null?terrain(x,z)+rand(.025,.07):yTop;rim.push([x,y,z]);base.push([x,Math.min(y-bottomDepth,terrain(x,z)-.11),z])}const middle=[cx,yTop??terrain(cx,cz)+.055,cz],p=[];for(let i=0;i<segments;i++){const j=(i+1)%segments;p.push(...middle,...rim[j],...rim[i],...rim[i],...rim[j],...base[j],...rim[i],...base[j],...base[i])}meshTri(p,c)
  }


  // Ridgegate: a retired mountain penstock lock and maintenance annex recovered as one stronghold.
  // Wedge-shaped buttressed concrete structure, ochre industrial steel and slate-blue repaired panels.
  const con=0xaaa18a,conDark=0x777568,conLight=0xc1b69a,blue=0x466376,blueLight=0x607d87,blueDark=0x344650,iron=0x484c4a,ochre=0xb0833e,rust=0x8b674b,black=0x292b29;
  const take=a=>a[Math.floor(rnd()*a.length)];
  // Convex architectural prism (horizontal convex plan) with separately sized base and top.
  // Face winding follows ring shape, end caps are independent, all surfaces carry world-triplanar UV.
  function polyPrism(bottom,top,y0,y1,c,topCap=true,bottomCap=true){
    const p=[],n=bottom.length;let mid=ring=>[ring.reduce((s,v)=>s+v[0],0)/n,ring.reduce((s,v)=>s+v[1],0)/n],b=mid(bottom),t=mid(top);
    for(let i=0;i<n;i++){let j=(i+1)%n,A=bottom[i],B=bottom[j],C=top[j],D=top[i];p.push(A[0],y0,A[1],B[0],y0,B[1],C[0],y1,C[1],A[0],y0,A[1],C[0],y1,C[1],D[0],y1,D[1]);if(topCap)p.push(t[0],y1,t[1],D[0],y1,D[1],C[0],y1,C[1]);if(bottomCap)p.push(b[0],y0,b[1],B[0],y0,B[1],A[0],y0,A[1]);}
    meshTri(p,c)
  }
  function chamfer(cx,cz,w,d,r){return [[cx-w/2+r,cz-d/2],[cx+w/2-r,cz-d/2],[cx+w/2,cz-d/2+r],[cx+w/2,cz+d/2-r],[cx+w/2-r,cz+d/2],[cx-w/2+r,cz+d/2],[cx-w/2,cz+d/2-r],[cx-w/2,cz-d/2+r]]}
  function block(cx,cz,baseW,baseD,topW,topD,y0,y1,c,r=.55){polyPrism(chamfer(cx,cz,baseW,baseD,r),chamfer(cx,cz,topW,topD,r*.8),y0,y1,c)}
  function panelFace(x,y,z,w,h,c){box(x,y,z,w,h,.075,c,0,0,0,.08);box(x,y-h/2+.057,z+.062,w,.075,.055,blueDark);box(x,y+h/2-.057,z+.062,w,.075,.055,conDark);for(let xx of [x-w/2+.12,x+w/2-.12])for(let yy of [y-h/2+.12,y+h/2-.12])cyl(xx,yy,z+.065,.036,.036,.045,iron,7,Math.PI/2);}
  function vent(x,y,z,w,h){box(x,y,z,w,h,.10,black);box(x,y,z+.06,w+.16,.09,.20,iron);for(let j=0;j<Math.floor(h/.13);j++)box(x,y-h/2+.10+j*.13,z+.13,w-.095,.057,.13,conDark,0,.23);box(x-w/2-.06,y,z+.14,.11,h,.13,iron);box(x+w/2+.06,y,z+.14,.11,h,.13,iron)}
  // Natural feathered ground instead of a solid floating base. Road starts at unchanged ramp end.
  layer='district';stage='base';
  slab(0,-3.4,10.8,11.4,0x8d816b,null,40,.075,.38);
  slab(-9.6,-6.7,3.2,7.9,0x8c7e65,null,19,.10,.35);
  slab(9.5,-2.4,3.8,9.4,0x827765,null,19,.10,.38);
  slab(-9.0,6.3,3.4,4.7,0x9a8971,null,16,.11,.27);
  slab(9.0,8.1,3.8,6.4,0x91816e,null,16,.08,.28);
  slab(0,11.0,3.75,5.75,0x756f60,null,22,.09,.25);
  for(let i=0;i<49;i++){let x=(rnd()<.5?-1:1)*rand(6.9,12.0),z=rand(-13.9,14.2);if(Math.abs(x)<7.8&&z<4.9&&z>-10.7)continue;slab(x,z,rand(.20,.72),rand(.13,.47),take([0x7c7565,0xa0967d,0x827962]),null,7,.24,.12);}
  // Recessed maintenance gutters, dark steel mesh and cast concrete curb running from power hall.
  for(let s of [-1,1])for(let j=0;j<11;j++){const z=-8.2+j*1.65,x=s*7.55,y=terrain(x,z);box(x,y+.025,z,.64,.045,1.45,black);for(let q=0;q<5;q++)box(x-.24+q*.12,y+.067,z,.031,.06,1.35,conDark);box(x+s*.41,y+.09,z,.16,.18,1.58,con)}
  // Main Powerhouse sunk footing and launch threshold. Exact original flight axis, no district arrow.
  layer='hq';stage='base';
  block(0,-3.25,15.6,14.7,14.7,14.3,-.45,.94,conDark,.94);
  box(0,.79,-2.0,6.66,.30,11.5,0x454640);
  const z0=4.15,z1=8.975,y0=1.0,y1=.11;
  meshTri([-2.88,y0,z0,2.88,y0,z0,2.88,y1,z1,-2.88,y0,z0,2.88,y1,z1,-2.88,y1,z1],blueDark);
  meshTri([-2.88,y0,z0,-2.88,y1,z1,-2.88,0,z1,-2.88,y0,z0,-2.88,0,z1,-2.88,0,z0,2.88,y0,z0,2.88,0,z0,2.88,0,z1,2.88,y0,z0,2.88,0,z1,2.88,y1,z1],conDark);
  for(let j=0;j<11;j++){let t=j/11,z=z0+(z1-z0)*t,y=y0+(y1-y0)*t;box(0,y+.025,z,5.55,.045,.085,iron,0,.18);for(let s of [-1,1])box(s*2.79,y+.055,z,.12,.06,.31,j%2?ochre:iron,0,.18);}
  for(let s of [-1,1]){beam([s*2.88,1.07,z0],[s*2.88,.17,z1-.02],.05,conDark,8);box(s*3.16,.54,4.08,.39,.85,.70,con);}
  // Heavy angular sides, open launch chamber throughout exact portal width. Chamfered concrete
  // wall flanges are real sloped solids; the upper roof sits across the entire connected hall.
  stage='frame';
  for(let s of [-1,1]){
    // Two wedge-shaped shoulders share bunker footprint and structural load, not standalone rooms.
    let B=[[s*3.45,-9.65],[s*7.55,-10.08],[s*8.35,-8.75],[s*8.05,2.48],[s*6.48,4.16],[s*3.45,4.16]];
    let U=[[s*3.45,-8.95],[s*6.70,-9.15],[s*7.18,-8.08],[s*7.12,2.30],[s*6.15,3.60],[s*3.45,3.60]];
    if(s<0){B=B.reverse();U=U.reverse()}polyPrism(B,U,.92,5.46,con)
    // Slate-blue salvage steel panels, bolted onto concrete with bands of chipped pale paint.
    for(let i=0;i<5;i++){let zz=-7.78+i*2.10;box(s*7.64,2.78,zz,.19,2.55,1.83,blue,0,0,s*.055,.075);for(let yy of [1.51,3.98])box(s*7.74,yy,zz,.11,.15,1.87,conDark);for(let j=0;j<3;j++)box(s*7.79,1.78+j*.91,zz,.08,.15,1.75,blueDark)}
    // Reinforced chamfered front portal wings. Clear aperture x±3.12 and y1.0–4.35.
    panelFace(s*5.30,2.85,4.00,2.95,3.20,blue);
    box(s*3.40,2.62,4.20,.48,3.29,.48,iron);box(s*3.66,2.62,4.39,.13,3.22,.16,ochre);
    block(s*6.89,3.16,1.25,1.70,.93,1.30,.12,3.99,conDark,.23);
    vent(s*5.38,1.97,4.13,1.79,1.12);
    // Surface repair patches, vertical rust leaks and irregular spall along bottom concrete.
    for(let j=0;j<8;j++){let x=s*rand(4.03,6.32),yy=rand(.99,1.38),r=rand(.06,.14),zz=4.18;meshTri([x-r,yy,zz,x+r,yy+.06,zz+.01,x+r*.3,yy+rand(.12,.29),zz+.026],take([conDark,rust,conLight]));}
    for(let j=0;j<3;j++){let x=s*(3.98+j*.17),yy=rand(2.72,3.6);box(x,yy,4.17,.038,rand(.38,.64),.025,0x765f47);}
    for(let j=0;j<4;j++){let x=s*(4.47+j*.52);box(x,3.89,4.13,.38,.35,.11,j===2?ochre:iron)}
    // Side wall embedded narrow silicate cracks and exposed reinforcing scar.
    for(let j=0;j<4;j++){let z=-7.1+j*2.3;box(s*8.12,1.23,z,.14,.66,.81,conDark,0,0,s*.09);box(s*8.19,1.31,z,.13,.14,.72,conLight)}
  }
  // Back wall closes indoor chamber and connects intake equipment. Front remains open until doors.
  block(0,-9.02,7.0,1.9,7.0,1.75,.90,5.46,con,.20);
  box(0,4.54,4.04,6.80,.34,.86,iron);box(0,4.85,4.08,12.68,.54,.55,blue);
  box(0,5.18,4.11,12.92,.16,.68,conLight);
  // Integrated roof: multi-layered chamfered slab and forward canopy. One uninterrupted architectural silhouette.
  stage='roof';
  block(0,-2.90,15.0,13.4,14.5,13.0,5.44,6.05,blueDark,.92);
  block(0,-2.92,14.36,12.9,13.9,12.4,6.05,6.31,conLight,.90);
  // Raised side walkway and ridged forebay platform. Wide stepped shape distinct from circular/arched designs.
  block(0,-5.12,11.6,8.1,10.3,7.4,6.28,6.68,conDark,.52);
  block(0,-5.14,9.2,6.3,8.7,6.0,6.68,9.22,blue,.68);
  block(0,-5.14,9.15,6.25,8.9,6.1,9.20,9.49,conLight,.64);
  block(0,-5.14,8.50,5.75,8.35,5.6,9.49,9.72,blueDark,.60);
  // Control-room windows form deep opening band in angled upper utility vault; weathered frames.
  for(let i=0;i<6;i++){let x=-3.2+i*1.28;box(x,8.20,-1.98,.80,1.04,.10,black);box(x,8.27,-1.91,.70,.83,.045,0x354a50);box(x,8.82,-1.86,.96,.12,.18,conDark);box(x,7.66,-1.89,.96,.095,.20,ochre);for(let s of [-1,1])box(x+s*.39,8.26,-1.86,.085,.99,.18,iron)}
  // Upper side window set and patch plates follow the sloped walls.
  for(let s of [-1,1])for(let j=0;j<3;j++){let z=-7.04+j*1.55;box(s*4.46,8.20,z,.12,1.01,.99,black);box(s*4.53,8.24,z,.045,.78,.83,0x53636a);box(s*4.59,8.76,z,.15,.075,1.12,conDark)}
  // Flat reinforced roof deck, double conduit lips and access ladder. No intense polished sci-fi trim.
  stage='service';
  for(let s of [-1,1]){
    for(let i=0;i<5;i++){let z=-7.7+i*2.10;box(s*6.12,6.34,z,1.04,.11,1.70,0x777568);box(s*6.12,6.43,z,.92,.08,1.55,conDark);for(let j=0;j<5;j++)box(s*5.74+j*.19,6.48,z,.04,.07,1.44,iron);}
    // Rugged guardrail around roof deck perimeter.
    for(let j=0;j<7;j++){let z=-8.30+j*1.79;cyl(s*6.58,6.68,z,.039,.052,.70,rust,8);if(j<6)for(let h of [6.52,6.97])beam([s*6.58,h,z],[s*6.58,h,z+1.79],.025,iron,6);}
  }
  // Main deck weathered grating, salvaged maintenance trench, textured cracked slab seams.
  // Physical roof drains and low covers make the roof a working hydroelectric facility.
  for(let j=0;j<7;j++){let x=-4.28+j*1.40;box(x,6.345,2.14,1.27,.058,1.29,0x968c76,0,0,0,.12);box(x,6.385,1.52,1.27,.035,.036,conDark);for(let s of [-1,1])box(x+s*.62,6.382,2.14,.028,.034,1.21,conDark);}
  for(let s of [-1,1]){let x=s*3.36,z=.47;block(x,z,1.80,1.47,1.57,1.24,6.30,6.75,conDark,.19);box(x,6.76,z,1.53,.11,1.18,blueDark);for(let j=0;j<9;j++)box(x-.63+j*.157,6.84,z,.050,.075,1.07,iron);for(let xx of [x-.67,x+.67])for(let zz of [z-.49,z+.49])cyl(xx,6.85,zz,.045,.045,.06,rust,7);}
  // Central inspection hatch raised in front of the control vault.
  block(0,.18,1.65,1.62,1.53,1.52,6.30,6.51,iron,.14);
  box(0,6.52,.18,1.47,.095,1.45,blue);
  box(.40,6.61,.18,.24,.063,.44,conLight);
  for(let s of [-1,1]){pipePathRoof(s);}
  function pipePathRoof(s){const x=s*4.53;beam([x,6.47,2.80],[x,6.47,-1.41],.072,ochre,8);for(let j=0;j<4;j++)box(x,6.39,-.95+j*.91,.25,.13,.19,iron);beam([x,6.47,-1.41],[s*4.44,7.25,-1.41],.069,rust,8);}
  // Authored grime chips and cracks across concrete edge. Thin irregular patches conform to faces;
  // no floating debris or giant squares. Individual chip depth avoids coplanar z-fighting.
  for(let i=0;i<36;i++){let s=rnd()<.5?-1:1,z=rand(-8.2,3.4),x=s*rand(5.70,6.17),y=6.355;let r=rand(.065,.21);meshTri([x-r,y,z,x+r*.4,y,z+r*.65,x+r,y,z-r*.38],take([conDark,0x8b8069,0xada28b]));}
  // Rear exhaust / pressure relief stacks on top of same upper control structure.
  for(let s of [-1,1]){let x=s*2.96,z=-6.55;block(x,z,1.21,1.13,1.07,1.00,9.69,9.91,conDark,.13);cyl(x,10.40,z,.28,.34,1.05,blueDark,14);for(let y of [10.02,10.61,10.89])cyl(x,y,z,.38,.38,.095,rust,14);cyl(x,10.97,z,.42,.46,.12,iron,14);}
  // Accessible exterior ladder and platform handrails on left shoulder.
  for(let s of [-1,1])beam([s*.38-6.54,1.02,-7.30],[s*.38-6.54,6.33,-7.30],.041,rust,8);for(let y=1.17;y<6.3;y+=.29)beam([-6.92,y,-7.19],[-6.16,y,-7.19],.038,ochre,7);
  for(let s of [-1,1]){box(s*4.04,6.99,-8.01,.52,.86,.68,blueDark);for(let j=0;j<5;j++)box(s*4.04,6.61+j*.15,-8.39,.39,.05,.08,conDark);}
  // Paired amber horizontal stripe and readable stencil 04 on the entrance.
  stage='final';
  box(0,4.86,4.41,1.13,.43,.055,blue);
  // Numerals formed from physical narrow pale-paint plate strips.
  const digit=(x,y,z,n)=>{const s=.19,h=.30,t=.043;const horizontal=(dy)=>box(x,y+dy,z,s,t,.035,conLight);const vertical=(dx,dy)=>box(x+dx,y+dy,z,t,.13,.035,conLight);if(n===0){horizontal(h/2);horizontal(-h/2);vertical(-s/2,-.075);vertical(-s/2,.075);vertical(s/2,-.075);vertical(s/2,.075)}else{horizontal(0);vertical(-s/2,.075);vertical(s/2,.075);vertical(s/2,-.075)}};
  digit(-.16,4.86,4.45,0);digit(.16,4.86,4.45,4);
  // Architecture-integrated twin hydraulics and waterworks outside only where connected.
  layer='district';stage='service';
  function pipePath(points,r,c){for(let i=1;i<points.length;i++){beam(points[i-1],points[i],r,c,12);if(i<points.length-1){let p=points[i];emit(new T.SphereGeometry(r,12,7),c,p[0],p[1],p[2]);}const A=new T.Vector3(...points[i-1]),B=new T.Vector3(...points[i]),v=B.clone().sub(A),len=v.length();if(len>.45){let e=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.clone().normalize()));for(let d=.32;d<len-.13;d+=1.15){let P=A.clone().addScaledVector(v,d/len);emit(new T.CylinderGeometry(r*1.22,r*1.22,.12,12),iron,P.x,P.y,P.z,e.x,e.y,e.z);}}}}
  // Massive visible slate-blue penstock emerges from the lock and runs into right turbine housing.
  for(let j=0;j<2;j++){let x=8.52+j*1.43,z=-5.0-j*3.0,y=terrain(x,z);pipePath([[7.45,4.60,z],[x,4.60,z],[x,1.84,z],[x,1.34,z+.75],[x,1.34,2.25],[10.25,1.34,3.05]],.47,blue);
    for(let k=0;k<3;k++){let zz=z+.85+k*(2.25-z-.85)/3;box(x,terrain(x,zz)+.54,zz,1.08,1.11,.67,conDark);box(x,1.19,zz,1.14,.19,.52,iron);}
  }
  // Lower turbine casing / impeller as part of the penstock machine train: purposeful coherent flow.
  const px=10.25,pz=3.85,py=2.05;block(px,pz,3.5,2.9,3.18,2.5,-.28,.67,conDark,.44);
  box(px,1.47,pz-.34,2.71,1.78,1.60,blue);
  cyl(px,py,pz+.33,1.14,1.09,1.15,blueDark,22,Math.PI/2);cyl(px,py,pz+.88,1.19,1.19,.20,ochre,22,Math.PI/2);cyl(px,py,pz+.99,1.03,1.03,.075,black,22,Math.PI/2);
  for(let i=0;i<12;i++){let a=i*2*Math.PI/12;cyl(px+1.105*Math.cos(a),py+1.105*Math.sin(a),pz+1.016,.045,.045,.041,iron,7,Math.PI/2);}
  // Outflow drain embedded in terrain, continuous pipe bends into concrete filtration channel.
  pipePath([[px,1.02,pz-.44],[px,1.02,1.75],[11.78,1.02,.55],[11.78,.49,-10.1],[11.78,.28,-12.4]],.30,rust);
  // Left-side rectangular intake cistern, ribbed reinforced concrete, ochre valves and blue lining.
  const tx=-9.75,tz=-6.86;block(tx,tz,4.30,7.60,4.02,7.30,-.25,.62,conDark,.49);
  // Open shaft includes depressed water surface bounded by low stout true retaining walls.
  block(tx,tz,3.9,7.1,3.74,6.92,.62,.81,blueDark,.47);
  for(let s of [-1,1]){box(tx+s*1.78,1.65,tz,.47,2.04,6.94,con);for(let i=0;i<5;i++)box(tx+s*1.95,1.48,tz-2.80+i*1.39,.31,1.71,.27,conDark);}
  for(let s of [-1,1]){box(tx,1.66,tz+s*3.25,3.47,2.06,.50,con);
    box(tx,2.68,tz+s*3.25,3.88,.15,.75,blueDark);}
  // Blue oxidized reservoir lining and grate over near third, visibly sunken into concrete.
  box(tx,1.08,tz,3.09,.07,6.02,0x3b6f77,0,0,0,.04);
  for(let j=0;j<13;j++){let z=tz+1.08+j*.14;box(tx,2.56,z,3.17,.08,.055,iron);}
  for(let j=0;j<4;j++)box(tx-1.21+j*.80,2.56,tz+1.96,.075,.09,1.85,iron);
  for(let i=0;i<4;i++){let z=tz-2.7+i*1.55;cyl(tx-1.86,2.94,z,.039,.045,.65,rust,8);if(i<3)beam([tx-1.86,3.19,z],[tx-1.86,3.19,z+1.55],.022,iron,7);}
  pipePath([[tx+1.1,2.54,tz+2.1],[tx+1.1,3.08,tz+2.1],[tx+2.75,3.08,tz+2.1],[-7.42,3.08,tz+2.1]],.30,ochre);
  pipePath([[tx+1.3,1.86,tz-2.0],[-7.65,1.86,tz-2.0]],.40,blue);
  // Hand valve/wheel on the unified cistern line.
  cyl(tx+1.73,3.13,tz+2.10,.12,.12,.61,iron,10);emit(new T.TorusGeometry(.35,.055,8,18),rust,tx+1.73,3.47,tz+2.1,Math.PI/2);for(let k=0;k<3;k++){let a=k*Math.PI*2/3;beam([tx+1.73,3.47,tz+2.1],[tx+1.73+.33*Math.cos(a),3.47,tz+2.1+.33*Math.sin(a)],.03,rust,6);}
  // Reclaimed electrical vaults are tethered by conduits to same machine, dusty stairs/ladder.
  let vx=-10.25,vz=4.0,vy=terrain(vx,vz);block(vx,vz,3.55,3.10,3.4,2.9,vy-.20,vy+.56,conDark,.36);box(vx,vy+1.40,vz,3.02,1.7,2.50,blue);box(vx,vy+2.25,vz,3.20,.17,2.72,conLight);
  for(let j=0;j<8;j++)box(vx-.99+j*.28,vy+1.48,vz+1.28,.11,1.45,.11,blueDark);
  box(vx,vy+1.50,vz+1.37,1.11,.58,.085,black);for(let j=0;j<4;j++)box(vx-.38+j*.23,vy+1.50,vz+1.42,.085,.25,.055,j%2?ochre:conLight);
  for(let i=0;i<3;i++){let x=vx-1.02+i*1.02;cyl(x,vy+2.51,vz-.3,.11,.12,.37,conDark,10);for(let j=0;j<3;j++)cyl(x,vy+2.39+j*.11,vz-.3,.17,.17,.045,conLight,12);}
  pipePath([[vx,vy+.28,vz-1.34],[vx,vy+.30,vz-2.46],[-8.05,1.44,1.54]],.095,iron);
  // Practical grounded equipment/salvage is sparse and secondary to main unified architectural flow.
  function crate(cx,cz,w,d,y){box(cx,y+.53,cz,w,1.02,d,ochre);for(let h of [.18,.85])box(cx,y+h,cz+d/2+.03,w,.12,.08,iron);for(let s of [-1,1])box(cx+s*(w/2-.11),y+.53,cz+d/2+.04,.09,1.02,.08,blueDark);box(cx,y+.58,cz+d/2+.07,.27,.12,.05,conLight);}
  crate(-10.5,8.6,1.40,1.24,terrain(-10.5,8.6));crate(-9.0,9.0,1.27,.97,terrain(-9,9));crate(10.8,10.1,1.48,1.30,terrain(10.8,10.1));crate(10.8,10.1,.98,.79,terrain(10.8,10.1)+1.02);
  // Perimeter: low angled blast/storm barriers progressively taper into sparse rubble, no square outline.
  stage='barrier';
  function barrier(A,B,broken=false){
    let [x,z]=A,[X,Z]=B,len=Math.hypot(X-x,Z-z),a=Math.atan2(-(Z-z),X-x),dx=(X-x)/len,dz=(Z-z)/len;
    const n=Math.ceil(len/2.07);for(let i=0;i<n;i++){let u=(i+.5)/n,xx=x+(X-x)*u,zz=z+(Z-z)*u,yy=terrain(xx,zz),r=broken&&i%3===2?.38:.85;box(xx,yy+r*.38,zz,len/n-.09,r*.77,.64,conDark,a);box(xx,yy+r*.79,zz,len/n-.13,r*.37,.54,i%3===0?blue:con,a);if(r>.5){box(xx,yy+r,zz,len/n-.14,.10,.58,blueDark,a);for(let s of [-1,1]){let ox=xx+s*dx*(len/n*.36),oz=zz+s*dz*(len/n*.36);cyl(ox,yy+1.22,oz,.04,.068,.70,ochre,8);if(s<0){beam([ox,yy+1.46,oz],[xx+dx*(len/n*.36),yy+1.40,zz+dz*(len/n*.36)],.025,iron,6);beam([ox,yy+1.13,oz],[xx+dx*(len/n*.36),yy+1.08,zz+dz*(len/n*.36)],.022,iron,6);}}}}
  }
  const perimeter=[[-11.25,13.83],[-13.12,10.5],[-13.25,3.7],[-13.15,-4.2],[-13.12,-11.1],[-10.94,-15.26],[-4.5,-16.05],[3.2,-16.5],[10.3,-15.24],[12.9,-11.08],[13.13,-6.1],[13.20,2.8],[12.98,10.38],[10.66,13.68],[7.64,14.12],[4.86,13.60]];
  for(let i=1;i<perimeter.length;i++)barrier(perimeter[i-1],perimeter[i],i%4===0);
  barrier([-11.25,13.83],[-7.77,14.11],true);barrier([-7.77,14.11],[-4.82,13.65],false);
  for(let s of [-1,1])for(let j=0;j<5;j++){let x=s*(4.40+j*.65),z=11.3+j*.34,y=terrain(x,z);block(x,z,.53,.56,.43,.45,y-.08,y+.54,take([con,conDark,conLight]),.08);}
  // Embedded natural stones, rooted sedge clumps and rusty repair fragments only along yard margin.
  for(let i=0;i<78;i++){let x=(rnd()<.5?-1:1)*rand(9.2,12.8),z=rand(-14.8,13.5);if(x>8&&z<5&&z>-12||x<-8&&z<-2&&z>-11)continue;let y=terrain(x,z),r=rand(.11,.37);emit(new T.DodecahedronGeometry(r,0),take([0x847661,0x9c8970,0x746d60]),x,y-r*.13,z,rand(-.2,.2),rand(0,Math.PI),rand(-.2,.2),rand(.7,1.6),rand(.5,.9),rand(.8,1.3),.16);}
  // Moving impeller disk is built into turbine housing, not a new standalone turbine.
  layer='turbine';stage='final';cyl(0,0,0,.25,.25,.19,rust,16,Math.PI/2);emit(new T.TorusGeometry(.91,.077,8,24),ochre,0,0,0);
  for(let i=0;i<7;i++){let a=i*Math.PI*2/7;box(.54*Math.cos(a),.54*Math.sin(a),.024,.92,.16,.08,blueLight,0,0,a+.14);box(.76*Math.cos(a),.76*Math.sin(a),.04,.29,.24,.05,rust,0,0,a+.22);}
  // Real two sliding portal leaves. Original exact clearance and travel, distinct weathered blue/ochre design.
  stage='final';for(let sign of [-1,1]){layer=sign<0?'left':'right';let cx=sign*1.55;
    box(cx,2.675,4.06,3.10,3.35,.32,iron);
    for(let j=0;j<5;j++){let yy=1.31+j*.67;box(cx,yy,4.24,2.99,.59,.16,j===4?blue:conDark);box(cx,yy-.29,4.34,2.99,.06,.085,iron);for(let s of [-1,1])cyl(cx+s*1.36,yy,4.37,.035,.035,.047,conLight,8,Math.PI/2);}
    for(let x of [sign*.14,sign*2.97])box(x,2.66,4.38,.16,3.29,.16,rust);
    box(cx,3.98,4.40,2.84,.17,.07,blueLight);box(sign*.17,2.69,4.43,.19,.88,.18,ochre);
  }
  layer='signal';for(let s of [-1,1]){for(let j=0;j<4;j++){box(s*3.14,1.47+j*.73,4.38,.08,.23,.055,0xe6be67);}box(s*1.95,4.33,4.53,1.34,.085,.08,0xe2b35a);for(let j=0;j<4;j++){let t=.10+j*.23,z=z0+(z1-z0)*t,y=y0+(y1-y0)*t;box(s*2.72,y+.06,z,.075,.04,.21,0xbfa15f,0,.18,0,.035);}}
  for(let i=0;i<4;i++){let x=-2.08+i*1.39;box(x,8.7,-1.8,.33,.09,.05,0xd3ad67)}

  // Convert 11-float streams into editable named mesh groups, with stable material count.
  const meshes={};
  for(let [name,arrays] of Object.entries(layers)){let count=arrays.reduce((a,b)=>a+b.length/11,0),p=new Float32Array(count*3),n=p.slice(),c=p.slice(),uv=new Float32Array(count*2);let i=0;for(let a of arrays)for(let k=0;k<a.length;k+=11,i++){p.set(a.subarray(k,k+3),i*3);n.set(a.subarray(k+3,k+6),i*3);c.set(a.subarray(k+6,k+9),i*3);uv.set(a.subarray(k+9,k+11),i*2)}let g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',new T.BufferAttribute(n,3));g.setAttribute('color',new T.BufferAttribute(c,3));g.setAttribute('uv',new T.BufferAttribute(uv,2));g.computeBoundingBox();g.computeBoundingSphere();let m=new T.Mesh(g,name==='signal'?lightmat:mat);m.name=name;m.castShadow=name!=='signal';m.receiveShadow=true;meshes[name]=m;root.add(m)}
  meshes.turbine.position.set(...RIDGEGATE_HOME.turbinePivot);
  function update(now,doorOpen=0){const q=Math.max(0,Math.min(1,doorOpen));meshes.left.position.set(-3.17*q,0,-.43*Math.min(1,q*5));meshes.right.position.set(3.17*q,0,-.43*Math.min(1,q*5));meshes.turbine.rotation.z=-now*.0019;lightmat.emissiveIntensity=.16+.08*Math.sin(now*.0018);}
  update(0,0);return {root,meshes,update,assemblyRanges:ranges,meta:RIDGEGATE_HOME,triangleCount:Object.values(meshes).reduce((a,m)=>a+m.geometry.attributes.position.count/3,0)};
}
