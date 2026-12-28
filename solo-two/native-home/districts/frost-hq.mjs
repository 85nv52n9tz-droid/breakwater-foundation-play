// Original terrain-native Frostline Works. Dimensions in world metres, root terrain-relative.
// +Z is the original Breakwater ramp direction, Y up. No external assets required.
export const FROSTLINE_HOME = Object.freeze({footprint:{x:28,z:36},maxHQ:[8.98,12.46,11.0],mouth:[0,2.192742567,3.903],rampEndZ:8.975,rootOffset:.6,doorTravel:3.17,doorHeight:3.35,doorWidth:6.34,doorAperture:{x:[-3.17,3.17],y:[1.0,4.35]},turbinePivot:[10.23,2.32,4.34],id:"09"});
export function createFrostlineHQ(T,{heightAt=null,wornTexture=null,patinaTexture=null}={}) {
  const root=new T.Group();root.name='Frostline Works • local metres';const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.92,metalness:.04,map:patinaTexture??wornTexture??null,side:T.DoubleSide});
  const lightmat=new T.MeshStandardMaterial({vertexColors:true,roughness:.85,metalness:0,emissive:0xd29b33,emissiveIntensity:.18,side:T.DoubleSide});
  const layers={district:[],hq:[],left:[],right:[],piston:[],turbine:[],signal:[]};let layer='hq',stage='base',ranges={};
  let seed=9610244;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};const rand=(a,b)=>a+(b-a)*rnd();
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
  const con=0xa5aeaa,conDark=0x747c7a,conLight=0xb4c1bf,blue=0x6e939c,blueLight=0x82a6ad,blueDark=0x43565d,iron=0x4f5d60,ochre=0xb29158,rust=0x936c4d,black=0x2e3739;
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
  // Shared original docking envelope; true open space, no decorative district ramp.
  const front=3.89,back=-8.25,z0=4.15,z1=8.975,y0=1.0,y1=.11;
  function foundationRamp(rampColor,railColor){
   layer='hq';stage='base';
   box(0,.49,-1.88,12.86,.90,12.45,conDark);
   box(0,.83,-1.75,6.34,.28,11.15,iron);
   meshTri([-2.90,y0,z0,2.90,y0,z0,2.90,y1,z1,-2.90,y0,z0,2.90,y1,z1,-2.90,y1,z1],rampColor);
   meshTri([-2.90,y0,z0,-2.90,y1,z1,-2.90,0,z1,-2.90,y0,z0,-2.90,0,z1,-2.90,0,z0,2.90,y0,z0,2.90,0,z0,2.90,0,z1,2.90,y0,z0,2.90,0,z1,2.90,y1,z1],conDark);
   for(let j=0;j<17;j++){let t=j/17,z=z0+(z1-z0)*t,y=y0+(y1-y0)*t;box(0,y+.026,z,5.60,.026,.068,iron,0,.18)}
   for(let s of [-1,1]){beam([s*2.82,1.065,z0],[s*2.82,.173,z1-.02],.044,railColor,7);for(let j=0;j<5;j++){let t=.12+j*.18,z=z0+(z1-z0)*t,y=y0+(y1-y0)*t;box(s*2.76,y+.05,z,.078,.036,.18,j%2?ochre:iron,0,.18)}}
  }
  function gateDoors(primary,secondary,number){
   stage='final';for(let sign of [-1,1]){layer=sign<0?'left':'right';let cx=sign*1.585;
    box(cx,2.675,4.06,3.17,3.35,.32,iron);
    for(let j=0;j<6;j++){let yy=1.28+j*.56;box(cx,yy,4.245,3.05,.48,.15,j===4?primary:secondary);box(cx,yy-.235,4.34,3.06,.045,.075,conDark);for(let s of [-1,1])cyl(cx+s*1.41,yy,4.36,.039,.039,.049,conLight,8,Math.PI/2)}
    for(let xx of [sign*.115,sign*3.045])box(xx,2.66,4.38,.115,3.27,.155,rust);
    box(cx,3.97,4.405,2.80,.135,.047,primary);box(sign*.17,2.68,4.44,.16,.92,.18,ochre);
   }
   layer='signal';for(let s of [-1,1]){for(let j=0;j<4;j++)box(s*3.27,1.48+j*.72,4.38,.07,.19,.052,0xffc575);box(s*1.95,4.43,4.43,1.25,.075,.055,0xf6c978)}
   layer='hq';stage='final';box(0,5.15,4.25,2.26,.54,.07,blueDark);
   // Genuine small raised stencil plate segments, not text baked into a raster.
   const seven=[[0,.18,.34,.06],[-.17,0,.055,.34],[.17,0,.055,.34],[0,-.18,.34,.06],[0,0,.30,.052],[-.17,.09,.05,.14],[.17,-.09,.05,.14]];
   for(let i=0;i<2;i++){let X=(i-.5)*.50,segments=i===0?[0,1,2,3]:number===8?[0,1,2,3,4]:[0,1,2,4,6,3];for(let j of segments){let [x,y,w,h]=seven[j];box(X+x,5.15+y,4.302,w,h,.035,conLight)}}
  }
  function crate(x,z,w=.9,h=.82,d=.72,c=blue){
    let y=terrain(x,z);box(x,y+h*.5,z,w,h,d,c);for(let s of [-1,1]){box(x+s*(w*.42),y+h*.5,z,.095,h+.04,d+.05,iron);box(x,y+h-.03,z+s*(d*.44),w+.08,.075,.07,rust)}box(x,y+h*.68,z+d*.51,w*.29,.18,.045,conLight)
  }
  function sideWallAlong(points,c,cap){layer='district';stage='barrier';
   for(let i=1;i<points.length;i++){let [x,z]=points[i-1],[X,Z]=points[i],len=Math.hypot(X-x,Z-z),count=Math.max(1,Math.ceil(len/.82)),a=Math.atan2(-(Z-z),X-x);
    for(let j=0;j<count;j++){let q=(j+.5)/count,xx=x+(X-x)*q,zz=z+(Z-z)*q,yy=terrain(xx,zz),h=rand(.34,.63);if((i+j)%7===4)h*=.52;box(xx,yy+h*.5,zz,len/count-.018,h,.40,take(c),a,0,rand(-.045,.045));if(h>.32)box(xx,yy+h+.09,zz,len/count-.07,.17,.35,take(cap),a)}
    for(let j=0;j<=Math.ceil(len/2.7);j++){let q=j/Math.ceil(len/2.7),xx=x+(X-x)*q,zz=z+(Z-z)*q,yy=terrain(xx,zz);box(xx,yy+.39,zz,.47,.78,.47,conDark,a);cyl(xx,yy+.88,zz,.065,.085,.75,iron,7);}
    let pts=Math.ceil(len/2.7);for(let j=0;j<pts;j++){let a0=j/pts,a1=(j+1)/pts,xx=x+(X-x)*a0,zz=z+(Z-z)*a0,XX=x+(X-x)*a1,ZZ=z+(Z-z)*a1;beam([xx,terrain(xx,zz)+1.18,zz],[XX,terrain(XX,ZZ)+1.18,ZZ],.028,rust,6);beam([xx,terrain(xx,zz)+.87,zz],[XX,terrain(XX,ZZ)+.87,ZZ],.022,iron,6);}
   }
  }
  function ladder(x,y,z,h,w=.45){for(let s of [-1,1])beam([x+s*w*.5,y,z],[x+s*w*.5,y+h,z],.042,iron,7);for(let i=0;i<Math.ceil(h/.28);i++)beam([x-w*.5,y+.12+i*.28,z],[x+w*.5,y+.12+i*.28,z],.031,rust,6)}

  const frostConcrete=[0xa1aaa4,0x929d99,0xb3bab0,0x8f9a9a,0xa8afa5],pale=[0x6c9198,0x739ca4,0x65858b,0x84a1a4,0x456c77],steel=[0x50616a,0x65747a,0x536973,0x7c8580],rusted=[0x946c49,0xa17d53,0x825e45,0x876447];
  foundationRamp(0x536268,0x896848);
  layer='district';stage='base';
  slab(0,-2.0,8.7,8.8,0x879394,null,25,.10,.28);slab(-10.25,-2.85,2.60,11.4,0x93a1a1,null,20,.13,.25);slab(10.3,-3.9,2.82,11.1,0x849294,null,20,.09,.27);
  slab(-9.4,9.5,3.72,4.4,0x919e9d,null,18,.10,.20);slab(8.75,10.0,4.2,4.6,0x939c94,null,18,.12,.19);slab(0,10.7,3.51,1.83,0x8c9090,null,15,.11,.13);
  // Scattered ground frost crust brought by escaping coolant, patchy and feathered.
  for(let i=0;i<63;i++){let x=(rnd()<.5?-1:1)*rand(7.5,12.8),z=rand(-14.5,13.9);slab(x,z,rand(.18,.75),rand(.24,.68),take([0xc0c9c4,0xb4c2c0,0xa1b4b5,0x919fa1]),null,7,.25,.08)}
  layer='hq';stage='frame';
  // Geothermal thermal-exchanger bunker. Concrete buttresses rise into an actual
  // corrugated barrel-roof profile, contrasting the previous flat/sawtooth styles.
  for(let s of [-1,1]){
   box(s*6.17,2.71,(back+front)/2,.72,5.40,front-back,0x9aa5a3);
   for(let j=0;j<7;j++){let z=back+.75+j*1.7;box(s*6.55,2.77,z,.11,3.72,1.48,take(pale));for(let yy of [1.12,3.33,4.53])box(s*6.66,yy,z,.12,.057,1.51,iron)}
   for(let j=0;j<4;j++){let z=back+1.02+j*3.44;box(s*6.7,2.52,z,.55,5.03,.66,take(frostConcrete));box(s*6.86,.29,z,.73,.43,.80,conDark);}
   box(s*4.99,2.66,front,3.58,5.29,.63,con);
   box(s*3.34,2.64,4.16,.31,3.44,.41,blueDark);box(s*3.59,2.67,4.46,.14,3.47,.13,rust);
   panelFace(s*5.24,3.32,4.25,2.42,1.72,take(pale));vent(s*5.17,1.55,4.29,1.72,1.07);
   for(let j=0;j<5;j++){let y=2.59+j*.28;box(s*6.18,y,4.37,.15,.21,.12,take(rusted))}
  }
  box(0,2.70,back,12.9,5.40,.58,0x93a2a3);for(let j=0;j<4;j++)panelFace(-4.62+j*3.09,2.92,back+.34,2.65,1.61,take(pale));
  box(0,4.55,front,6.58,.35,.75,blueDark);box(0,5.02,front,13.1,.55,.64,0x607c83);
  // Curved barrel roof based on actual cross section with separate ribs and layered panels.
  stage='roof';const width=6.60,eave=5.42,rise=3.0,N=20;
  const arc=i=>{let a=i/N*Math.PI;return[-width*Math.cos(a),eave+rise*Math.sin(a)];};
  for(let i=0;i<N;i++){let [x,y]=arc(i),[X,Y]=arc(i+1);
   for(let j=0;j<10;j++){let z=back-.32+j*(front-back+.66)/10,Z=back-.32+(j+1)*(front-back+.66)/10;
    let c=(i+j)%6===0?0x789397:take(steel);meshTri([x,y,z,X,Y,z,X,Y,Z,x,y,z,X,Y,Z,x,y,Z],c);
    if((i+j)%7===1&&i>2&&i<17)meshTri([x+.05,y+.08,z+.10,X-.06,Y+.08,z+.10,X-.06,Y+.08,Z-.12,x+.05,y+.08,z+.10,X-.06,Y+.08,Z-.12,x+.05,y+.08,Z-.12],0xabb5ae);
   }
   for(let zz of [back-.35,back+3.1,.08,front+.38])beam([x,y+.05,zz],[X,Y+.05,zz],.075,0x799094,8);
   // Gables close roof above the true bunker opening without a solid face through the portal.
   for(let z of [back-.31,front+.33])meshTri([x,eave,z,X,eave,z,X,Y,z,x,eave,z,X,Y,z,x,y,z],0x8fa2a5);
  }
  for(let s of [-1,1])beam([s*width,eave+.09,back-.52],[s*width,eave+.09,front+.54],.11,blueDark,9);
  // Three translucent-style opaque frosted vent panes framed in rust, built into forward gable.
  for(let j=0;j<5;j++){let x=-2.70+j*1.35,yy=6.39+(1-Math.abs(x)/4)*.40;box(x,yy,front+.39,1.04,.55,.10,0x3d5057);box(x,yy+.26,front+.46,1.12,.09,.11,rust);for(let s of [-1,1])box(x+s*.51,yy,front+.47,.065,.60,.08,0xa1aaa0);box(x,yy-.25,front+.47,1.11,.09,.08,pale[2])}
  stage='service';
  // Frosted heat exchanger chimney pair and interlocked copper return manifolds
  // define the function of the facility, not a generic generator slapped on a roof.
  for(let j=0;j<2;j++){let x=3.25+j*1.65,z=-4.53,y=7.73-j*.53;box(x,y,z,1.18,.26,1.25,blueDark);cyl(x,y+1.06,z,.53,.56,2.05,pale[j],16);for(let h of [y+.36,y+1.08,y+1.70])cyl(x,h,z,.60,.60,.09,take(rusted),14);cyl(x,y+2.14,z,.68,.58,.24,0x8f9fa0,16);cyl(x,y+2.30,z,.46,.46,.22,black,14);cyl(x,y+2.45,z,.72,.64,.12,conLight,16);ladder(x,y-.08,z+.56,2.34,.35)}
  beam([3.25,9.38,-4.53],[4.90,8.85,-4.53],.145,rust,10);
  // Physical roof snow/drift patches only along cold eaves, irregular triangular pieces.
  for(let s of [-1,1])for(let j=0;j<18;j++){let z=back+.3+j*.63+rand(-.2,.2),i=s<0?rand(1,3):rand(17,19),[x,y]=arc(i),d=rand(.23,.74);meshTri([x,y+.06,z,x+s*d,y-.21,z+.17,x+s*d*.21,y+.04,z+.47],take([0xbfc8c7,0xb9c4c4,0xa9babc]));}
  // Embedded side cold industrial infrastructure with real coolant radiators.
  layer='district';stage='service';
  function radiator(x,z){let y=terrain(x,z);box(x,y+.15,z,2.54,.30,3.7,conDark);for(let i=0;i<7;i++){let xx=x-1.05+i*.35;box(xx,y+1.07,z,.21,1.72,3.32,pale[i%pale.length]);for(let j=0;j<11;j++)box(xx,y+.36+j*.15,z+1.65,.18,.055,.13,iron);}
   for(let s of [-1,1]){beam([x-1.22,y+.45,z+s*1.78],[x+1.22,y+.45,z+s*1.78],.13,rusted[1],9);beam([x-1.22,y+1.85,z+s*1.78],[x+1.22,y+1.85,z+s*1.78],.12,iron,9)}
   for(let j=0;j<4;j++){let xx=x-.98+j*.66;box(xx,y+1.95,z, .39,.12,3.57,conLight);}
  }
  radiator(-10.5,-6.0);radiator(-10.5,-.85);radiator(10.55,-4.9);
  // Interchange pipes run visibly up the exterior wall, supported by genuine elbows and collar rings.
  for(let j=0;j<3;j++){let x=-10.1+j*.73,z=-3.03,y=terrain(x,z);beam([x,y+.48,z],[x,2.64,z],.15,pale[j],10);beam([x,2.64,z],[x+.20,2.82,z-.12],.15,pale[j],10);beam([x+.20,2.82,z-.12],[-6.60,2.82,z-.12],.15,rust,10);for(let h of [y+.63,1.31,2.2])cyl(x,h,z,.19,.19,.08,iron,11)}
  // Right pump cavern: grounded gear frame, visible flywheel and piston. Mechanical idle moves both.
  let px=10.23,pz=2.85,py=terrain(px,pz);box(px,py+.15,pz,3.85,.30,5.30,conDark);
  for(let x of [8.8,11.67])for(let z of [1.1,4.45]){box(x,terrain(x,z)+.52,z,.55,1.04,.61,con);beam([x,terrain(x,z)+.88,z],[x,4.1,z],.13,iron,9)}
  for(let x of [8.8,11.67]){beam([x,4.1,1.1],[x,4.1,4.45],.17,iron,9);beam([x,4.08,1.1],[x,2.0,2.8],.075,rust,8);beam([x,4.08,4.45],[x,2.0,2.8],.075,rust,8)}
  for(let z of [1.1,4.45])beam([8.8,4.1,z],[11.67,4.1,z],.13,iron,9);
  box(px,py+.77,pz,2.90,1.24,2.85,pale[1]);for(let j=0;j<7;j++)box(px-1.26+j*.41,py+.77,pz+1.44,.10,1.15,.09,iron);
  box(px,2.16,pz-1.35,2.38,.30,1.39,blueDark);
  cyl(px,2.60,pz-1.25,.67,.67,1.22,iron,15);for(let j=0;j<3;j++)cyl(px,2.2+j*.38,pz-1.25,.75,.75,.09,rusted[j],15);cyl(px,3.33,pz-1.25,.52,.63,.24,pale[2],15);
  layer='piston';stage='final';cyl(0,.27,0,.24,.24,.75,0x9fabad,16);cyl(0,.66,0,.43,.43,.15,rust,15);box(0,.76,0,.72,.12,.57,blueDark);
  layer='district';stage='service';beam([px,2.32,pz-.80],[px,2.32,pz+1.38],.28,rust,12);cyl(px,2.32,pz+1.49,.38,.38,.24,iron,15,Math.PI/2);
  // Massive authentic mechanical flywheel with outer tread and twelve spokes; pivot physically at shaft.
  layer='turbine';stage='final';emit(new T.TorusGeometry(1.02,.102,8,28),rusted[1]);emit(new T.TorusGeometry(.91,.055,7,26),pale[0]);cyl(0,0,0,.27,.27,.26,iron,14,Math.PI/2);for(let j=0;j<10;j++){let a=j*2*Math.PI/10;box(.56*Math.cos(a),.56*Math.sin(a),.035,.92,.14,.115,pale[j%pale.length],0,0,a);box(.83*Math.cos(a),.83*Math.sin(a),.07,.28,.22,.08,rust,0,0,a)}
  layer='district';stage='service';
  // Front cold-water reservoirs with real seams, frost fringes and ladder access.
  for(let j=0;j<2;j++){let x=-10.04+j*2.0,z=6.59,y=terrain(x,z);box(x,y+.10,z,1.77,.19,2.01,conDark);cyl(x,y+1.17,z,.78,.83,2.22,pale[j],16);cyl(x,y+2.39,z,.66,.83,.25,conLight,16);for(let h of [y+.32,y+1.15,y+2.12])cyl(x,h,z,.87,.87,.085,rust,14);ladder(x,y+.16,z+.87,2.20);}
  beam([-10.04,terrain(-10.04,6.59)+2.18,6.59],[-8.04,terrain(-8.04,6.59)+2.18,6.59],.106,pale[1],9);
  for(let j=0;j<4;j++)crate(8.32+j*.88,9.3+(j%2)*.24,.74,.64,.81,take(rusted));
  for(let j=0;j<3;j++)crate(-10.7+j*1.25,10.55,1.05,.62,.85,pale[j]);
  sideWallAlong([[-13.0,11.0],[-13.47,5.2],[-13.55,-6.5],[-12.7,-13.5],[-6.9,-15.1],[-.5,-15.5]],frostConcrete,pale);
  sideWallAlong([[.8,-15.5],[7.4,-15.1],[12.9,-12.7],[13.42,-6.7],[13.37,5.4],[12.4,11.3],[4.8,13.35]],frostConcrete,pale);
  sideWallAlong([[-13.0,11.0],[-8.7,13.2],[-4.85,13.42]],frostConcrete,pale);
  layer='district';stage='final';
  for(let j=0;j<22;j++){let x=(rnd()<.5?-1:1)*rand(8.2,12.8),z=rand(9.1,15.1),y=terrain(x,z),r=rand(.10,.28);emit(new T.DodecahedronGeometry(r,0),take(frostConcrete),x,y-r*.17,z,rand(-.2,.2),rand(0,Math.PI),rand(-.2,.2),1.24,.55,1.1,.17)}
  gateDoors(pale[0],0x6b7473,9);

  // Convert 11-float streams into editable named mesh groups, with stable material count.
  const meshes={};
  for(let [name,arrays] of Object.entries(layers)){let count=arrays.reduce((a,b)=>a+b.length/11,0),p=new Float32Array(count*3),n=p.slice(),c=p.slice(),uv=new Float32Array(count*2);let i=0;for(let a of arrays)for(let k=0;k<a.length;k+=11,i++){p.set(a.subarray(k,k+3),i*3);n.set(a.subarray(k+3,k+6),i*3);c.set(a.subarray(k+6,k+9),i*3);uv.set(a.subarray(k+9,k+11),i*2)}let g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',new T.BufferAttribute(n,3));g.setAttribute('color',new T.BufferAttribute(c,3));g.setAttribute('uv',new T.BufferAttribute(uv,2));g.computeBoundingBox();g.computeBoundingSphere();let m=new T.Mesh(g,name==='signal'?lightmat:mat);m.name=name;m.castShadow=name!=='signal';m.receiveShadow=true;meshes[name]=m;root.add(m)}
  meshes.turbine.position.set(10.23,2.32,4.34);
  function update(now,doorOpen=0){const q=Math.max(0,Math.min(1,doorOpen));meshes.left.position.set(-3.17*q,0,-.43*Math.min(1,q*5));meshes.right.position.set(3.17*q,0,-.43*Math.min(1,q*5));let a=now*.0020;meshes.turbine.rotation.z=-a;meshes.piston.position.set(10.23,3.25+.20*(1+Math.sin(a)),1.60);lightmat.emissiveIntensity=.14+.07*Math.sin(now*.0014);}
  update(0,0);return {root,meshes,update,assemblyRanges:ranges,meta:FROSTLINE_HOME,triangleCount:Object.values(meshes).reduce((a,m)=>a+m.geometry.attributes.position.count/3,0)};
}
