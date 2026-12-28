// Original terrain-native Ironshore Depot. Dimensions in world metres, root terrain-relative.
// +Z is the original Breakwater ramp direction, Y up. No external assets required.
export const IRONSHORE_HOME = Object.freeze({footprint:{x:27.8,z:22.63},maxHQ:[8.98,10.74,8.98],mouth:[0,2.192742567,3.903],rampEndZ:8.975,rootOffset:.6,doorTravel:3.17,doorHeight:3.35,doorWidth:6.2,doorAperture:{x:[-3.10,3.10],y:[1.0,4.35]},turbinePivot:[10.85,5.15,-6.65]});
export function createIronshoreHQ(T,{heightAt=null,wornTexture=null}={}) {
  const root=new T.Group();root.name='Ironshore Depot • local metres';const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.98,metalness:.025,map:wornTexture??null,side:T.DoubleSide});
  const lightmat=new T.MeshStandardMaterial({vertexColors:true,roughness:.85,metalness:0,emissive:0xd29b33,emissiveIntensity:.18,side:T.DoubleSide});
  const layers={district:[],hq:[],left:[],right:[],turbine:[],signal:[]};let layer='hq',stage='base',ranges={};
  let seed=3972149;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};const rand=(a,b)=>a+(b-a)*rnd();
  const color=hex=>new T.Color(hex);
  const obj=new T.Object3D(),normalM=new T.Matrix3(),vv=new T.Vector3(),nn=new T.Vector3();
  // Bake primitives to draw-call-efficient groups with directional UV, per-panel and face wear.
  function emit(g,base,x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1,wear=.14){
    obj.position.set(x,y,z);obj.rotation.set(rx,ry,rz);obj.scale.set(sx,sy,sz);obj.updateMatrix();normalM.getNormalMatrix(obj.matrix);
    const p=g.attributes.position,n=g.attributes.normal,idx=g.index?.array, count=idx?idx.length:p.count; const a=new Float32Array(count*11),c=color(base);let k=0;
    for(let i=0;i<count;i+=3){const tone=rand(1-wear,1+wear),soil=rand(0,.06);for(let j=0;j<3;j++){const q=idx?idx[i+j]:i+j;vv.fromBufferAttribute(p,q).applyMatrix4(obj.matrix);nn.fromBufferAttribute(n,q).applyMatrix3(normalM).normalize();let f=tone*rand(.95,1.05),dust=.06*Math.max(0,1-vv.y*.7);a[k++]=vv.x;a[k++]=vv.y;a[k++]=vv.z;a[k++]=nn.x;a[k++]=nn.y;a[k++]=nn.z;a[k++]=c.r*f+soil*.52+dust;a[k++]=c.g*f+soil*.41+dust*.7;a[k++]=c.b*f+soil*.27+dust*.35;
      let ax=Math.abs(nn.x),ay=Math.abs(nn.y),az=Math.abs(nn.z);a[k++]=(ax>az&&ax>ay?vv.z:vv.x)*.29;a[k++]=(ay>ax&&ay>az?vv.z:vv.y)*.29;}}
    const off=layers[layer].reduce((n,x)=>n+x.length/11,0);(ranges[layer]??=[]).push({stage,first:off,count:a.length/11});layers[layer].push(a);g.dispose();
  }
  const box=(x,y,z,w,h,d,c,ry=0,rx=0,rz=0,wear=.15)=>emit(new T.BoxGeometry(w,h,d),c,x,y,z,rx,ry,rz,1,1,1,wear);
  function cyl(x,y,z,r1,r2,h,c,sides=10,rx=0,ry=0,rz=0){emit(new T.CylinderGeometry(r1,r2,h,sides),c,x,y,z,rx,ry,rz,1,1,1)}
  function beam(a,b,r,c,sides=7){const v=new T.Vector3(...a),w=new T.Vector3(...b),m=v.clone().add(w).multiplyScalar(.5),q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),w.clone().sub(v).normalize()),e=new T.Euler().setFromQuaternion(q);emit(new T.CylinderGeometry(r,r,w.distanceTo(v),sides),c,m.x,m.y,m.z,e.x,e.y,e.z)}
  function meshTri(p,c){let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.computeVertexNormals();emit(g,c)}
  const terrain=(x,z)=>heightAt?heightAt(x,z):-.60;
  // Grounded irregular worn slabs, recessed rubble/foundation edge; not a square district base.
  function slab(cx,cz,rx,rz,c,yTop,segments=12,jitter=.11,bottomDepth=.30,angle=0) {
    const rim=[],base=[];for(let i=0;i<segments;i++){let t=i/segments*Math.PI*2,r=rand(1-jitter,1+jitter);let x=cx+Math.cos(t)*rx*r,z=cz+Math.sin(t)*rz*r;let y=yTop==null?terrain(x,z)+rand(.025,.07):yTop;rim.push([x,y,z]);base.push([x,Math.min(y-bottomDepth,terrain(x,z)-.11),z])}const middle=[cx,yTop??terrain(cx,cz)+.055,cz],p=[];for(let i=0;i<segments;i++){const j=(i+1)%segments;p.push(...middle,...rim[j],...rim[i],...rim[i],...rim[j],...base[j],...rim[i],...base[j],...base[i])}meshTri(p,c)
  }

  layer='district';stage='base';
  // Ironshore is a rail-salvage depot, not a clone of the rounded bunker. Ochre basalt and red
  // industrial brick, reclaimed oxidised rail steel and weathered copper sheet form one complex.
  const redBrick=[0x9b6349,0x8e5945,0xa67153,0x99694e,0x855441,0x97654e],rust=[0x9a6344,0x9d6847,0x87593d,0xa17153,0x865740],stone=[0x8a7662,0x87755e,0x9c836a,0x80705c];
  const take=a=>a[Math.floor(rnd()*a.length)];
  slab(0,-1.45,9.9,8.0,0x88735b,null,30,.07,.28);
  slab(-10.4,-3.8,2.55,5.1,0x95795c,null,17,.10,.22);
  slab(10.35,-3.6,2.7,5.0,0x8a7057,null,17,.12,.27);
  slab(-9.6,6.4,3.35,3.0,0x99785a,null,18,.11);
  slab(9.6,6.4,3.25,3.0,0x8b7860,null,18,.11);
  slab(0,9.1,3.6,1.7,0x8b775c,null,14,.08);
  // Broken paving and faint worn tyre tracks; no overscale square bases or painted arrows.
  for(let j=0;j<56;j++){let x=(rnd()<.5?-1:1)*rand(7.6,12.35),z=rand(-9.2,9.3);slab(x,z,rand(.22,.78),rand(.15,.49),take(stone),null,7,.25,.16);}
  // Reclaimed rail siding on the west, iron tracks local to the salvage yard. Sits on terrain.
  for(let j=0;j<31;j++){let z=-8.9+j*.56,x=-10.80,yy=terrain(x,z);box(x,yy+.07,z,1.72,.14,.20,0x6e5440,rand(-.05,.05),0,0,.22);for(let s of [-1,1])box(x+s*.60,yy+.16,z,.18,.07,.24,0x554d3e);}
  for(let s of [-1,1])for(let j=0;j<15;j++){let z=-8.88+j*1.12,Z=z+1.12,x=-10.8+s*.59;beam([x,terrain(x,z)+.22,z],[x,terrain(x,Z)+.22,Z],.052,0x6f5945,6);box(x,terrain(x,z)+.15,z+.56,.13,.09,1.12,0x584735,0,0,0,.12)}
  // Grounded maintenance trench and embedded pipes away from the ship approach.
  for(let j=0;j<12;j++){let x=8.8,z=-8.7+j*1.3,yy=terrain(x,z);box(x,yy+.04,z,1.12,.08,.58,0x625342);for(let i=0;i<6;i++)box(x-.48+i*.19,yy+.09,z,.035,.04,.53,0x9c8063);if(j<11)beam([x,yy-.03,z],[x,terrain(x,z+1.3)-.03,z+1.3],.07,0x644c3b)}
  stage='barrier';
  // Crumbling sandstone retaining wall with brick masonry top, rails and patchwork gates.
  function wallSegment(A,B,broken=false){
    let [x,z]=A,[X,Z]=B,len=Math.hypot(X-x,Z-z),angle=Math.atan2(-(Z-z),X-x),dx=(X-x)/len,dz=(Z-z)/len;
    for(let i=0;i<Math.ceil(len/.64);i++){let u=(i+.5)/Math.ceil(len/.64),xx=x+(X-x)*u,zz=z+(Z-z)*u,yy=terrain(xx,zz),h=broken&&i%5===2?.24:rand(.45,.60);box(xx,yy+h*.5,zz,len/Math.ceil(len/.64)-.012,h,.44,take(stone),angle,0,rand(-.04,.04));if(h>.3){box(xx,yy+h+.10,zz,len/Math.ceil(len/.64)-.08,.18,.37,take(redBrick),angle)}}
    let postCount=Math.ceil(len/2.4);for(let i=0;i<=postCount;i++){let u=i/postCount,xx=x+(X-x)*u,zz=z+(Z-z)*u,yy=terrain(xx,zz);box(xx,yy+.56,zz,.39,1.12,.42,take(stone),angle);cyl(xx,yy+1.09,zz,.072,.087,.39,0x71523a,7);box(xx,yy+.99,zz,.46,.10,.48,0x947554,angle)}
    // Rusty thin mesh fence over stone. Individual panels have a bent and varying profile.
    for(let i=0;i<postCount;i++){let u=i/postCount,v=(i+1)/postCount,xx=x+(X-x)*u,zz=z+(Z-z)*u,XX=x+(X-x)*v,ZZ=z+(Z-z)*v,yy=terrain(xx,zz),YY=terrain(XX,ZZ),high=1.75-rand(0,.15);beam([xx,yy+.7,zz],[XX,YY+.7,ZZ],.035,0x6a5947,6);beam([xx,yy+high,zz],[XX,YY+high,ZZ],.032,0x66513e,6);
      for(let j=0;j<10;j++){let q=j/10,r=Math.min(1,(j+3)/10);beam([xx+(XX-xx)*q,yy+.76,zz+(ZZ-zz)*q],[xx+(XX-xx)*r,YY+high,zz+(ZZ-zz)*r],.012,0x83725c,5);beam([xx+(XX-xx)*q,yy+high,zz+(ZZ-zz)*q],[xx+(XX-xx)*r,YY+.76,zz+(ZZ-zz)*r],.012,0x735b47,5)}
      if(i%3===1){let xx2=(xx+XX)*.5,zz2=(zz+ZZ)*.5,yy2=terrain(xx2,zz2);for(let j=0;j<6;j++)box(xx2+dx*(j-2.5)*.21,yy2+.97,zz2+dz*(j-2.5)*.21,.20,.55,.038,take(rust),angle,0,rand(-.08,.08))}
    }
  }
  const perimeter=[[-12.7,8.9],[-13.04,5.8],[-13.28,-.2],[-13.01,-6.9],[-11.2,-10.2],[-7.35,-10.69],[-1.0,-10.38],[5.8,-10.48],[11.15,-9.85],[13.0,-7.1],[13.08,-1.0],[13.28,5.5],[12.4,9.4],[8.1,10.31],[4.75,9.88]];
  for(let i=1;i<perimeter.length;i++)wallSegment(perimeter[i-1],perimeter[i],i%3===0);
  wallSegment([-12.7,8.9],[-8.5,10.05],true);wallSegment([-8.5,10.05],[-4.78,9.89],true);
  // Sandstone bollards and derelict concrete repair barricades near the access lane.
  for(let s of [-1,1])for(let i=0;i<3;i++){let x=s*(5.1+i*.76),z=8.91+.12*i,y=terrain(x,z);cyl(x,y+.36,z,.19,.26,.80,0x88705a,8);box(x,y+.71,z,.36,.12,.36,0xa37e58)}
  // Cargo-handling equipment distinct from Wasteland's general supply crates.
  stage='service';
  function cargoCart(z){let x=-10.8,y=terrain(x,z);box(x,y+.42,z,1.42,.22,2.65,0x6b5140);box(x,y+1.05,z,1.47,1.05,2.31,0x9b6c4e);
    for(let s of [-1,1]){for(let j=0;j<8;j++)box(x+s*.78,y+1.04,z-1.04+j*.28,.045,.95,.10,take(rust));for(let Z of [-.78,.78]){cyl(x+s*.72,y+.29,z+Z,.23,.23,.14,0x584a3b,12,0,0,Math.PI/2);cyl(x+s*.82,y+.29,z+Z,.075,.075,.035,0x877051,10,0,0,Math.PI/2)}}
    for(let j=0;j<4;j++)box(x,y+1.59,z-.93+j*.62,1.57,.095,.19,0x745b45);
    for(let s of [-1,1])box(x,y+1.06,z+s*1.19,1.41,.82,.075,0x895c41);
  }
  cargoCart(-3.95);cargoCart(.05);
  // Stack salvaged rails, reclaimed coil and pipes.
  for(let i=0;i<4;i++){let x=-9.1+i*.34,z=5.33+i*.12;yarn(x,z)}
  function yarn(x,z){let y=terrain(x,z);cyl(x,y+.42,z,.40,.40,.52,0x8b6248,13,Math.PI/2);cyl(x,y+.42,z+.29,.46,.46,.07,0x6e503b,13,Math.PI/2);cyl(x,y+.42,z-.29,.46,.46,.07,0x6e503b,13,Math.PI/2);cyl(x,y+.42,z,.15,.15,.66,0x55483b,10,Math.PI/2);}
  // Cargo hoist with rooted steel footings, angled patched truss and suspended pulley.
  const qx=10.75,qz=-2.6,qy=terrain(qx,qz);for(let sx of [-1,1])for(let zz of [-1,1]){let x=qx+sx*1.05,z=qz+zz*1.70;slab(x,z,.51,.48,0x8c765e,null,9,.12);box(x,terrain(x,z)+.20,z,.48,.39,.50,0x706457);beam([x,terrain(x,z)+.28,z],[x,5.45,z],.12,0x825a42,8)}
  for(let ss of [-1,1]){let x=qx+ss*1.05;beam([x,5.45,qz-1.72],[x,5.45,qz+1.72],.145,0x8a5d45,8);for(let i=0;i<3;i++){let z=qz-1.72+i*1.145,Z=z+1.145;beam([x,4.93,z],[x,5.55,Z],.055,0x6b4f3b,6);beam([x,5.55,z],[x,4.93,Z],.055,0x6b4f3b,6)}}
  for(let zz of [-1,1])beam([qx-1.12,5.45,qz+zz*1.72],[qx+1.12,5.45,qz+zz*1.72],.12,0x74533e,7);
  box(qx,5.39,qz,1.82,.26,.50,0x6b5040);cyl(qx,5.12,qz,.23,.23,.49,0x4f463b,12,0,0,Math.PI/2);beam([qx,5.00,qz],[qx,3.01,qz],.035,0x675442,5);box(qx,2.92,qz,.36,.17,.27,0x6e523d);beam([qx-.14,2.91,qz],[qx-.32,2.53,qz],.045,0x69513a);beam([qx-.32,2.53,qz],[qx+.12,2.47,qz],.045,0x69513a);
  box(10.65,qy+.57,-2.7,1.28,1.12,1.40,0x795a44);for(let j=0;j<7;j++)box(10.65-0.55+j*.18,qy+.59,-1.94,.09,1.02,.08,0x9d7857);
  // Coastal pump room / rotary extractor. Different from Wasteland wind turbine.
  let wx=10.85,wz=-6.65,wy=terrain(wx,wz);box(wx,wy+1.14,wz,2.6,2.28,2.7,0x956c51);box(wx,wy+2.42,wz,2.82,.25,2.92,0x6c5e4c);for(let j=0;j<8;j++)box(wx,wy+.39+j*.20,wz+1.38,2.34,.06,.12,take(redBrick));
  cyl(wx,3.28,wz,.42,.52,2.94,0x7b614b,12);cyl(wx,4.80,wz,.55,.55,.28,0x5c4a3b,12);box(wx,5.15,wz-.28,.80,.57,.50,0x8e684b);
  layer='turbine';stage='final';cyl(0,0,0,.31,.31,.24,0x745640,14,Math.PI/2);emit(new T.TorusGeometry(.92,.075,7,20),0x946a4c,0,0,.15);
  for(let i=0;i<6;i++){let a=i*Math.PI/3;box(.54*Math.cos(a),.54*Math.sin(a),.15,.98,.11,.075,0x887152,0,0,a);box(.75*Math.cos(a),.75*Math.sin(a),.18,.33,.22,.035,0x69523d,0,0,a+.24)}
  layer='hq';stage='base';
  // Sunken stone footing and open interior deck; rail warehouse bunker has a straight gabled roof.
  box(0,.54,-1.7,10.9,.86,11.65,0x8a7661);box(0,.80,-1.80,6.2,.37,11.45,0x645143);
  // Foundation ramp unchanged in dimensions and direction. Worn steel traction ribs, not arrow art.
  const z0=4.15,z1=8.975,y0=1.0,y1=.11;
  meshTri([-2.88,y0,z0,2.88,y0,z0,2.88,y1,z1,-2.88,y0,z0,2.88,y1,z1,-2.88,y1,z1],0x8a735c);
  meshTri([-2.88,y0,z0,-2.88,y1,z1,-2.88,0,z1,-2.88,y0,z0,-2.88,0,z1,-2.88,0,z0,2.88,y0,z0,2.88,0,z0,2.88,0,z1,2.88,y0,z0,2.88,0,z1,2.88,y1,z1],0x7a654f);
  for(let j=0;j<14;j++){let t=j/14,z=z0+(z1-z0)*t,y=y0+(y1-y0)*t;box(0,y+.025,z,5.44,.036,.067,0x594b3e,0,.18)}
  for(let s of [-1,1])beam([s*2.82,1.08,z0],[s*2.82,.20,z1-.02],.049,0x9d7d5a,7);
  stage='frame';
  // Retrofitted brick enginehouse walls, structural mortar joints and chipped buttresses.
  const eave=5.45,ridge=8.4,bw=5.68,front=3.89,back=-7.62;
  for(let s of [-1,1]){
    box(s*bw,2.72,(front+back)/2,.59,5.45,front-back,0x875d48);
    for(let row=0;row<13;row++){let yy=.20+row*.406;for(let j=0;j<11;j++){let zz=back+.49+j*1.04;box(s*(bw+.312),yy,zz+(row%2?.15:-.05),.035,.36,.95,take(redBrick),0,0,rand(-.012,.012),.14)}}
    for(let i=0;i<4;i++){let z=back+1.1+i*3.0;box(s*(bw+.24),2.55,z,.56,5.10,.82,take(stone));box(s*(bw+.43),.24,z,.78,.44,1.02,0x897358);box(s*(bw+.38),4.97,z,.74,.35,.95,0xa17e60)}
  }
  // Front masonry jambs built clear of six-metre aperture.
  for(let s of [-1,1]){box(s*4.44,2.62,front,2.46,5.23,.58,0x94664c);
    for(let j=0;j<11;j++){let y=.24+j*.45;for(let k=0;k<3;k++)box(s*(3.40+k*.80),y,front+.31,.73,.40,.047,take(redBrick),0,0,rand(-.014,.014),.17)}
    box(s*3.29,2.66,front+.33,.33,3.35,.47,0x5f4c3e);box(s*3.49,2.58,front+.63,.13,3.42,.14,0x9b7957);
    // Keystone vent and boarded window at side.
    box(s*4.67,3.33,front+.37,1.30,1.70,.10,0x4d4940);
    for(let q=0;q<8;q++)box(s*4.67,2.62+q*.183,front+.47,1.22,.072,.09,0x795d47);
    box(s*4.68,4.18,front+.41,1.48,.12,.31,0x9d8065);
  }
  box(0,4.55,front,6.48,.34,.83,0x6e5140);box(0,5.02,front+.04,11.45,.76,.48,0x97684f);
  // Front/back gables physically enclose the rectangular machine hall. Characteristic contrasting
  // wedge roofs differentiate from Wasteland's continuous arc.
  for(let zz of [front+.32,back-.29]){
    meshTri([-bw,eave,zz,bw,eave,zz,0,ridge,zz],0x93674e);
    for(let row=0;row<6;row++){let yy=eave+.25+row*.43,half=bw*(ridge-yy)/(ridge-eave);for(let x=-half+.26;x<half-.24;x+=.54)box(x,yy,zz+(zz>0?.036:-.036),.49,.36,.05,take(redBrick),0,0,0,.16)}
    beam([-bw,eave,zz],[0,ridge,zz],.12,0x80654e,7);beam([0,ridge,zz],[bw,eave,zz],.12,0x80654e,7);
  }
  box(0,2.73,back,11.35,5.45,.55,0x89624d);
  for(let s of [-1,1]){box(s*2.5,3.1,back-.30,2.38,1.68,.08,0x504b40);for(let i=0;i<9;i++)box(s*2.5,2.4+i*.16,back-.39,2.22,.06,.11,0x8e7659)}
  // Heavy angle trusses spanning the hall; visible from the opening and at roof edge.
  for(let zz of [back,-4.3,-.9,front]){for(let s of [-1,1]){beam([s*bw,eave-.11,zz],[0,ridge-.22,zz],.105,0x604b3d,7);beam([s*bw,eave-.11,zz],[0,eave-.13,zz],.095,0x604b3d,7);beam([s*bw*.43,eave-.13,zz],[0,ridge-.22,zz],.055,0x70533e,6)}}
  stage='roof';
  // Two broken differently-patched gabled sheet slopes with an authentic raised monitor roof.
  for(let s of [-1,1])for(let j=0;j<14;j++){
    let za=back+(front-back)*j/14,zb=back+(front-back)*(j+1)/14,zz=(za+zb)/2;
    let co=take(rust);
    meshTri([0,ridge,za,s*bw,eave,za,s*bw,eave,zb,0,ridge,za,s*bw,eave,zb,0,ridge,zb],co);
    // Pressed corrugation ribs run from eaves to ridge, randomly patched in places.
    for(let k=0;k<2;k++){let z=za+.14+k*(zb-za-.19)/2;beam([s*.08,ridge+.045,z],[s*(bw-.02),eave+.045,z],.038,0x80573e,6)}
    if(j%4===2){let xa=s*rand(1.1,3.1),xb=xa+s*rand(.62,.96),ya=ridge-Math.abs(xa)*(ridge-eave)/bw+.075,yb=ridge-Math.abs(xb)*(ridge-eave)/bw+.075;meshTri([xa,ya,za+.10,xb,yb,za+.10,xb,yb,zb-.09,xa,ya,za+.10,xb,yb,zb-.09,xa,ya,zb-.09],0x6c7867)}
  }
  beam([0,ridge+.09,back-.15],[0,ridge+.09,front+.22],.17,0x9d7151,8);
  for(let s of [-1,1]){beam([s*bw,eave+.04,back-.24],[s*bw,eave+.04,front+.23],.15,0x6b543e,8);beam([s*bw,eave,front+.20],[0,ridge,front+.20],.16,0x73513d,8)}
  // Recessed roof monitor and opaque cracked skylight repair strips.
  box(0,8.59,-2.05,2.24,.42,4.87,0x78533f);
  for(let s of [-1,1]){box(s*.92,8.86,-2.05,.25,.31,4.69,0x655748);for(let j=0;j<9;j++)box(s*.97,8.87,-4.15+j*.51,.11,.18,.36,j%3===0?0x6e8179:0x544c40);meshTri([0,9.30,-4.61,s*1.28,8.98,-4.61,s*1.28,8.98,.48,0,9.30,-4.61,s*1.28,8.98,.48,0,9.30,.48],0x8b5c43);}
  stage='service';
  // Twin side annexes with flat lean-to roofs and riveted pipe elbows. No rounded Wasteland core.
  for(let s of [-1,1]){
    let x=s*7.04,z=-4.64;box(x,1.65,z,2.40,3.29,3.91,0x90654a);
    meshTri([s*5.79,3.90,z-2.12,s*8.34,3.27,z-2.12,s*8.34,3.27,z+2.12,s*5.79,3.90,z-2.12,s*8.34,3.27,z+2.12,s*5.79,3.90,z+2.12],0x697164);
    for(let j=0;j<17;j++){let zz=z-2.04+j*.245;beam([s*5.82,3.93,zz],[s*8.32,3.30,zz],.023,0x535a4c,6);}
    box(x,1.54,z+2.02,1.5,1.42,.08,0x463e34);for(let q=0;q<7;q++)box(x,.89+q*.19,z+2.13,1.38,.08,.08,0x86674c);
    for(let j=0;j<5;j++)box(x-1+j*.42,.24,z+2.08,.27,.30,.07,take(stone));
    cyl(x,4.78,z-.96,.37,.43,2.76,0x8c6347,12);for(let y of [3.60,4.43,5.83])cyl(x,y,z-.96,.44,.44,.11,0x654b38,12);cyl(x,6.21,z-.96,.43,.53,.27,0x77573d,12);
    beam([s*7.02,3.17,z+.68],[s*5.45,3.17,z+.68],.16,0x7c593f);beam([s*5.45,3.17,z+.68],[s*5.45,4.08,z+.68],.15,0x7c593f)
  }
  // Industrial ID signage in oxidised copper; no glossy emblems. Metal plates and small panel lights.
  box(0,5.16,front+.34,2.92,.49,.09,0x54695f);for(let i=0;i<10;i++)box(-1.19+i*.26,5.16,front+.40,.13,.23,.025,i===4?0x917c60:0xc2ad84,0,0,0,.12);
  stage='service';cyl(0,9.52,-1.8,.08,.11,.47,0x7c5f44,8);
  stage='final';
  // Real paired blast doors keep the identical 6.34 m clear aperture.
  for(let sign of [-1,1]){layer=sign<0?'left':'right';let cx=sign*1.55;
    box(cx,2.675,4.06,3.10,3.35,.32,0x574f45);
    for(let j=0;j<10;j++)box(sign*(.16+j*.30),2.67,4.25,.245,3.22,.105,[0x9c6449,0x8c5941,0x966449,0x986e50][j%4],0,0,0,.20);
    for(let y of [1.16,2.70,4.18])box(cx,y,4.38,3.04,.14,.12,0x68513e);
    for(let j=0;j<7;j++){let x=sign*(.25+j*.43);for(let y of [1.18,4.17])cyl(x,y,4.45,.038,.038,.055,0x927455,7,Math.PI/2)}
    beam([sign*.18,1.35,4.43],[sign*2.94,3.99,4.43],.064,0x71523c,7);beam([sign*.19,3.98,4.43],[sign*2.92,1.39,4.43],.064,0x74533d,7);
    box(sign*.15,2.68,4.42,.14,.90,.21,0xa68158);
  }
  layer='signal';
  for(let s of [-1,1]){box(s*3.46,4.32,4.35,.26,.13,.11,0xcfa05a);for(let j=0;j<4;j++){let t=.09+j*.24,z=z0+(z1-z0)*t,y=y0+(y1-y0)*t;box(s*2.74,y+.05,z,.09,.05,.19,0xc79e53,0,.18,0,.08)}}
  cyl(0,9.75,-1.8,.11,.12,.12,0xb78444,10);

  // Convert 11-float streams into editable named mesh groups, with stable material count.
  const meshes={};
  for(let [name,arrays] of Object.entries(layers)){let count=arrays.reduce((a,b)=>a+b.length/11,0),p=new Float32Array(count*3),n=p.slice(),c=p.slice(),uv=new Float32Array(count*2);let i=0;for(let a of arrays)for(let k=0;k<a.length;k+=11,i++){p.set(a.subarray(k,k+3),i*3);n.set(a.subarray(k+3,k+6),i*3);c.set(a.subarray(k+6,k+9),i*3);uv.set(a.subarray(k+9,k+11),i*2)}let g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',new T.BufferAttribute(n,3));g.setAttribute('color',new T.BufferAttribute(c,3));g.setAttribute('uv',new T.BufferAttribute(uv,2));g.computeBoundingBox();g.computeBoundingSphere();let m=new T.Mesh(g,name==='signal'?lightmat:mat);m.name=name;m.castShadow=name!=='signal';m.receiveShadow=true;meshes[name]=m;root.add(m)}
  meshes.turbine.position.set(...IRONSHORE_HOME.turbinePivot);
  function update(now,doorOpen=0){const q=Math.max(0,Math.min(1,doorOpen));meshes.left.position.set(-3.17*q,0,-.43*Math.min(1,q*5));meshes.right.position.set(3.17*q,0,-.43*Math.min(1,q*5));meshes.turbine.rotation.z=-now*.0014;lightmat.emissiveIntensity=.16+.08*Math.sin(now*.0018);}
  update(0,0);return {root,meshes,update,assemblyRanges:ranges,meta:IRONSHORE_HOME,triangleCount:Object.values(meshes).reduce((a,m)=>a+m.geometry.attributes.position.count/3,0)};
}
