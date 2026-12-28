// Original terrain-native Meridian Earth Reliquary. Dimensions in world metres, root terrain-relative.
// +Z is the original Breakwater ramp direction, Y up. No external assets required.
export const MERIDIAN_HOME = Object.freeze({footprint:{x:28,z:36},maxHQ:[8.98,17.5,11.0],mouth:[0,2.192742567,3.903],rampEndZ:8.975,rootOffset:.6,doorTravel:3.17,doorHeight:3.35,doorWidth:6.34,doorAperture:{x:[-3.17,3.17],y:[1.0,4.35]},id:"legendary-meridian",globePivot:[0,12.0,-2.62],originalGlobeTriangles:14206});
export function createMeridianHQ(T,{heightAt=null,wornTexture=null,patinaTexture=null,globeData=null}={}) {
  const root=new T.Group();root.name='Meridian Earth Reliquary • local metres';const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.92,metalness:.04,map:patinaTexture??wornTexture??null,side:T.DoubleSide});
  const lightmat=new T.MeshStandardMaterial({vertexColors:true,roughness:.85,metalness:0,emissive:0xd29b33,emissiveIntensity:.18,side:T.DoubleSide});
  const layers={district:[],hq:[],left:[],right:[],globe:[],gimbal:[],shutter:[],signal:[]};let layer='hq',stage='base',ranges={};
  let seed=302871754;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};const rand=(a,b)=>a+(b-a)*rnd();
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
  const con=0x99968a,conDark=0x777569,conLight=0xb7ad96,blue=0x4f655a,blueLight=0x687d6d,blueDark=0x39473e,iron=0x484c4a,ochre=0xb0833e,rust=0x8b674b,black=0x292b29;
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
   // Raised metal observatory emblem, actual compass crossing.
   for(let j=0;j<8;j++){let a=j*Math.PI/4;beam([0,5.15,4.31],[Math.cos(a)*.17,5.15+Math.sin(a)*.17,4.31],.025,conLight,6);}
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
  // Meridian Earth Reliquary: original Earth geography encased in a magnificent weathered field observatory.
  const brass=[0xa1844f,0x8d764e,0x6e644c,0xb19a61,0x9b8353],bronze=[0x806847,0x6d563c,0x97794b,0xa08660],slate=[0x494e4a,0x5e6359,0x3e4744,0x6f7160],stone=[0x969182,0x827f70,0xa39d89,0x77766a],green=[0x45685c,0x35584f,0x648576,0x648272],dark=0x323b37;
  foundationRamp(0x50564d,0x997b43);
  // Terrain-conformed radial salvage apron, parts of an old observatory court remain rather than a square plinth.
  layer='district';stage='base';
  slab(0,-3.8,9.8,9.8,0x7a7d6d,null,26,.055,.36);slab(-10.55,-3.7,2.83,10.75,0x919181,null,25,.09,.24);slab(10.5,-3.3,2.68,10.2,0x929181,null,25,.08,.26);
  slab(-8.65,10.0,3.93,4.33,0x8d8d78,null,22,.10,.18);slab(8.66,10.3,4.04,4.34,0x868877,null,22,.11,.18);slab(0,11.65,3.6,2.1,0x777c70,null,21,.11,.18);
  for(let j=0;j<110;j++){let a=rand(0,Math.PI*2),r=rand(9.35,12.65),x=r*Math.cos(a),z=-2.4+r*Math.sin(a);if(Math.abs(x)<4.5&&z>5.5||Math.abs(x)>13.15||z<-15.0||z>14.6)continue;slab(x,z,rand(.22,.61),rand(.25,.71),take(stone),null,8,.24,.11)}
  // Radial foundation masonry and sector plates, actual geometry in the outer service corridor.
  const arcPoint=(r,a,y,cx=0,cz=-2.7)=>[cx+Math.cos(a)*r,y,cz+Math.sin(a)*r];
  function ringSection(a0,a1,ri,ro,y0,y1,c,cx=0,cz=-2.7,n=9){let p=[];for(let j=0;j<n;j++){let a=a0+(a1-a0)*j/n,b=a0+(a1-a0)*(j+1)/n,u=arcPoint(ro,a,y0,cx,cz),v=arcPoint(ro,b,y0,cx,cz),w=arcPoint(ro,a,y1,cx,cz),x=arcPoint(ro,b,y1,cx,cz),U=arcPoint(ri,a,y1,cx,cz),V=arcPoint(ri,b,y1,cx,cz);p.push(...u,...w,...v,...v,...w,...x,...w,...U,...x,...x,...U,...V)}meshTri(p,c)}
  for(let i=0;i<24;i++){let a=i*Math.PI/12;if(Math.sin(a)>.39&&Math.abs(Math.cos(a))<.45)continue;let x=Math.cos(a)*9.65,z=-2.7+Math.sin(a)*9.65,y=terrain(x,z);ringSection(a+.02,a+.23,9.1,10.1,y+.022,y+.15,take(stone));if(i%3===0)ringSection(a+.07,a+.17,9.40,9.74,y+.155,y+.19,take(brass));}
  // Armored lower bunker and substantial stepped chamfered ram-like shoulders. The front flight aperture remains full width.
  layer='hq';stage='frame';
  for(let s of [-1,1]){
   box(s*6.20,2.77,-2.19,.70,5.54,12.14,slate[1]);box(s*4.88,2.71,3.89,3.40,5.42,.62,slate[0]);
   for(let j=0;j<5;j++){let z=-7.30+j*2.48;block(s*6.68,z,1.63,1.14,.88,.76,.13,4.80,stone[j%4],.12);box(s*6.83,.30,z,1.90,.35,1.32,stone[(j+2)%4]);box(s*6.74,4.80,z,1.04,.23,.94,bronze[j%4]);}
   for(let j=0;j<6;j++){let z=-7.30+j*1.99;box(s*6.58,3.24,z,.10,1.76,1.31,dark);for(let i=0;i<9;i++)box(s*6.66,2.55+i*.17,z,.12,.078,1.11,slate[i%4]);box(s*6.70,4.06,z,.17,.09,1.36,bronze[j%4]);for(let t of [-1,1])box(s*6.71,3.25,z+t*.68,.14,1.80,.095,brass[j%5])}
   // Recessed bronze door surround, actual aged steel plates and porthole control clusters.
   box(s*3.34,2.68,4.18,.33,3.46,.58,stone[3]);box(s*3.56,2.66,4.47,.15,3.43,.15,bronze[1]);
   for(let j=0;j<4;j++){let x=s*(3.95+j*.70);box(x,4.66,4.25,.59,.39,.12,brass[j%5]);box(x,4.68,4.36,.41,.16,.08,green[j%4]);}
   block(s*5.13,3.70,2.89,1.74,2.18,1.18,.19,4.20,stone[2],.23);
   panelFace(s*5.13,2.83,4.32,1.91,1.88,slate[0]);cyl(s*5.13,3.02,4.52,.61,.61,.17,bronze[2],24,Math.PI/2);cyl(s*5.13,3.02,4.63,.45,.45,.11,green[1],24,Math.PI/2);cyl(s*5.13,3.02,4.70,.32,.32,.07,0x9ab18b,20,Math.PI/2);for(let q=0;q<8;q++){let a=q*Math.PI/4;cyl(s*5.13+Math.cos(a)*.52,3.02+Math.sin(a)*.52,4.65,.035,.035,.038,iron,8,Math.PI/2)}
   vent(s*5.24,1.32,4.43,1.52,.75);
  }
  box(0,2.79,-8.26,13.01,5.58,.63,slate[0]);for(let j=0;j<6;j++)panelFace(-5.03+j*2.014,3.0,-8.71,1.70,1.53,green[j%4]);
  box(0,4.55,3.89,6.58,.37,.77,stone[2]);box(0,5.09,3.89,13.08,.62,.72,slate[0]);
  // Chamfered heavy transition roof and a circular observatory drum built into the concrete bunker.
  stage='roof';block(0,-2.20,14.35,13.56,13.4,12.78,5.42,6.07,stone[1],.65);
  block(0,-2.45,13.25,12.65,12.70,11.99,6.07,6.30,slate[0],.70);
  const cx=0,cz=-2.62,globeY=12.0,R=4.28,S=26.0;
  cyl(0,6.49,cz,5.38,5.73,.58,slate[1],48);cyl(0,6.95,cz,5.25,5.40,.45,bronze[1],48);
  cyl(0,7.36,cz,4.68,5.15,.44,stone[2],48);
  cyl(0,7.66,cz,3.37,4.72,.22,slate[0],48);
  // Interlocked annular segments are embedded into the drum, with angular shoulder bearings and real bolted seams.
  for(let i=0;i<28;i++){let a=i*Math.PI/14;ringSection(a+.015,a+.205,4.73,5.31,6.68,7.04,take(bronze),0,cz,5);ringSection(a+.02,a+.20,3.35,4.64,7.48,7.64,take(slate),0,cz,5);
   let x=Math.cos(a)*5.26,z=cz+Math.sin(a)*5.26,ry=-a+Math.PI/2;box(x,6.83,z,.42,.20,.16,brass[i%5],ry);let u=Math.cos(a)*5.37,w=cz+Math.sin(a)*5.37;cyl(u,6.85,w,.05,.05,.18,iron,8,Math.PI/2,ry);}
  for(let rr of [4.55,5.32])emit(new T.TorusGeometry(rr,.080,8,96),bronze[1],0,6.89,cz,Math.PI/2);
  // Four visible heavy structural uprights and diagonal braces to support the historic map sphere assembly.
  stage='service';
  for(let i of [0,1,2,3]){let a=Math.PI*.25+i*Math.PI*.5,x=Math.cos(a)*5.14,z=cz+Math.sin(a)*5.14,X=Math.cos(a)*4.06,Z=cz+Math.sin(a)*4.06,ry=Math.PI/2-a;
    block(x,z,1.70,1.70,1.20,1.20,6.15,6.76,stone[1],.18);box(x,7.42,z,.85,1.24,.81,slate[1],ry);beam([x,6.92,z],[X,8.78,Z],.24,bronze[i]);beam([x,7.25,z],[X,9.15,Z],.115,iron,10);
    cyl(X,9.09,Z,.47,.52,.46,bronze[i],14);cyl(X,9.32,Z,.31,.43,.17,brass[i],14);
  }
  // Clockwork polar spindle, shaft and concentric base bearing lift the archival globe above the observatory roof.
  cyl(0,7.83,cz,1.39,2.18,.59,bronze[1],32);cyl(0,8.19,cz,1.16,1.39,.35,brass[1],32);cyl(0,8.47,cz,.68,.93,.28,slate[0],24);
  cyl(0,8.72,cz,.42,.53,.33,iron,20);
  for(let i=0;i<16;i++){let a=i*Math.PI/8,x=Math.cos(a)*1.68,z=cz+Math.sin(a)*1.68;box(x,7.90,z,.27,.16,.34,brass[i%5],-a+Math.PI/2);cyl(x,7.99,z,.068,.068,.12,iron,8);}
  // EXACT approved reconstruction of Earth globe; unchanged decoded continent triangles and pigments.
  // Only the local uniform scale and translated pivot change. UVs are newly derived for the compatible weathering shader.
  layer='globe';stage='final';
  if(!globeData||globeData.n!==42618)throw Error('Missing exact approved Earth globe mesh (42,618 vertices)');
  {const A=globeData,pivot=[0,.41642278319284465,-.01434308638111517],stream=new Float32Array(A.n*11);for(let i=0;i<A.n;i++){let k=i*3,q=i*11,x=(A.p[k]-pivot[0])*S,y=(A.p[k+1]-pivot[1])*S,z=(A.p[k+2]-pivot[2])*S;stream.set([x,y,z,A.normal[k],A.normal[k+1],A.normal[k+2],A.color[k],A.color[k+1],A.color[k+2],Math.atan2(z,x)/(Math.PI*2)+.5,Math.asin(Math.max(-1,Math.min(1,y/4.35)))/Math.PI+.5],q)}ranges.globe=[{stage:'final',first:0,count:A.n}];layers.globe.push(stream)}
  // Fixed outer bronze meridian ring. Physical cross-section, reinforced bridge links, machined segments and inspection ticks.
  layer='hq';stage='service';
  const fixQ=new T.Quaternion().setFromEuler(new T.Euler(.15,.24,-.24)),ringpt=(r,a)=>new T.Vector3(Math.cos(a)*r,Math.sin(a)*r,0).applyQuaternion(fixQ).add(new T.Vector3(0,globeY,cz)).toArray();
  emit(new T.TorusGeometry(4.87,.145,10,112),bronze[2],0,globeY,cz,.15,.24,-.24);
  emit(new T.TorusGeometry(5.052,.052,8,112),brass[1],0,globeY,cz,.15,.24,-.24);
  for(let i=0;i<40;i++){let a=i*Math.PI/20,p=ringpt(4.86,a),q=ringpt(5.01,a),r=ringpt(4.96,a+.055);beam(p,q,.048,brass[i%5],8);if(i%4===0){beam(p,r,.07,iron,8);let P=ringpt(5.05,a);emit(new T.IcosahedronGeometry(.10,1),bronze[i%4],...P)}}
  // Static support columns follow outer meridian lower arc, rather than intersecting the moving sphere.
  for(let s of [-1,1]){let p=ringpt(4.88,-Math.PI/2+s*.62),x=s*2.72,z=cz+.38;beam([x,6.36,z],p,.23,bronze[1],12);beam([x+s*.75,6.36,z-.55],p,.105,iron,9);}
  // Independent tilted inner gimbal rotates in a second axis. Segmented actual torus and index sensors.
  layer='gimbal';stage='final';
  const gimbalQ=new T.Quaternion().setFromEuler(new T.Euler(.96,0,.17)),gpoint=(r,a)=>new T.Vector3(Math.cos(a)*r,Math.sin(a)*r,0).applyQuaternion(gimbalQ).toArray();
  emit(new T.TorusGeometry(4.56,.103,9,112),brass[2],0,0,0,.96,0,.17);emit(new T.TorusGeometry(4.70,.040,7,112),green[0],0,0,0,.96,0,.17);
  for(let i=0;i<28;i++){let a=i*Math.PI/14,b=gpoint(4.57,a),c=gpoint(4.70,a);beam(b,c,.043,bronze[i%4],7);if(i%7===0){let b0=gpoint(4.65,a);emit(new T.IcosahedronGeometry(.135,1),0x8ed0a1,...b0);}}
  // Flanking armored rotary cooling heads, narrow intake vents and radial connected conduit paths.
  layer='hq';stage='service';
  for(let s of [-1,1]){for(let j=0;j<2;j++){let x=s*5.74,z=1.53-j*6.95;box(x,6.38,z,1.91,.28,2.0,slate[0]);cyl(x,7.08,z,.89,.96,1.17,slate[1],22);for(let i=0;i<3;i++)cyl(x,6.68+i*.39,z,1.0,1.0,.09,bronze[i],20);cyl(x,7.71,z,.70,.95,.30,brass[1],22);cyl(x,7.88,z,.65,.67,.08,green[0],20);for(let i=0;i<10;i++){let a=i*Math.PI/5,xx=x+Math.cos(a)*.93,zz=z+Math.sin(a)*.93;box(xx,7.14,zz,.12,.89,.14,slate[i%4],-a+Math.PI/2)}}
    beam([s*5.74,7.05,1.53],[s*5.74,7.05,-5.42],.115,green[1],10);beam([s*5.74,6.67,-3.26],[s*4.94,6.67,-3.26],.15,bronze[1],10);
  }
  // Observatory chart room roof balcony, radial skywatch antenna, access rail, amber and green illuminated context panels.
  for(let s of [-1,1]){for(let j=0;j<10;j++){let z=-7.65+j*1.07;box(s*6.47,6.23,z,.75,.09,.91,stone[j%4]);beam([s*6.75,6.30,z],[s*6.75,7.00,z],.043,iron,8);}beam([s*6.75,7.00,-7.65],[s*6.75,7.0,2.0],.035,bronze[0],8);}
  for(let s of [-1,1]){let x=s*6.3,z=-7.3;beam([x,6.12,z],[x,9.0,z],.055,iron,7);for(let j=0;j<4;j++)beam([x-.57,7.10+j*.45,z],[x+.57,7.10+j*.45,z],.029,bronze[1],6);}
  layer='signal';stage='final';
  for(let i=0;i<16;i++){let a=i*Math.PI/8,x=Math.cos(a)*5.02,z=cz+Math.sin(a)*5.02;box(x,7.12,z,.31,.075,.14,[0x7cbc8a,0xe0b66a,0x7caa89][i%3],-a+Math.PI/2)}
  for(let s of [-1,1])for(let i=0;i<4;i++)box(s*(3.95+i*.70),4.68,4.48,.23,.095,.031,i%2?0xb9c78c:0xe0c184);
  layer='district';stage='service';
  // Each service yard is architecturally tied into the observatory: calibration dial platform and articulated sensor, power conversion array.
  for(let s of [-1,1]){for(let j=0;j<2;j++){let x=s*(9.50+j*2.05),z=-5.55,y=terrain(x,z);box(x,y+.20,z,1.83,.40,2.7,stone[1]);cyl(x,y+1.20,z,.76,.77,1.85,slate[1],20);for(let h of [.34,1.03,1.86])cyl(x,y+h,z,.84,.84,.08,bronze[j],20);cyl(x,y+2.25,z,.50,.72,.34,green[j],20);for(let k=0;k<8;k++){let a=k*Math.PI/4;let X=x+Math.cos(a)*.78,Z=z+Math.sin(a)*.78;box(X,y+1.17,Z,.11,1.55,.09,brass[k%5],-a+Math.PI/2);}}
    beam([s*9.5,terrain(s*9.5,-5.55)+1.1,-5.55],[s*6.80,2.37,-5.55],.17,green[0],10);beam([s*9.5,terrain(s*9.5,-5.55)+1.1,-5.55],[s*11.55,terrain(s*11.55,-5.55)+1.1,-5.55],.16,bronze[1],10);
  }
  // Retired small observatory console and weathered azimuth instrument with grounded track, independent sweeping shutter.
  let px=10.30,pz=5.70,py=terrain(px,pz)+1.65;
  cyl(px,py-1.21,pz,1.89,2.20,.84,stone[2],24);cyl(px,py-.77,pz,1.67,1.89,.36,bronze[0],28);cyl(px,py-.51,pz,1.44,1.65,.20,slate[1],28);
  cyl(px,py-.25,pz,1.41,1.42,.29,green[0],32);for(let j=0;j<16;j++){let a=j*Math.PI/8;box(px+Math.cos(a)*1.52,py-.36,pz+Math.sin(a)*1.52,.16,.20,.18,brass[j%5],-a+Math.PI/2)}
  layer='shutter';stage='final';
  cyl(0,0,0,.89,1.21,.40,slate[1],24);box(0,.49,0,.52,.87,.61,bronze[1]);emit(new T.SphereGeometry(1.05,22,9,0,Math.PI*2,0,Math.PI*.38),green[1],0,.83,0,.45,.2,0,1,.85,1);beam([0,.65,0],[.72,1.40,.78],.061,iron,8);emit(new T.IcosahedronGeometry(.13,1),0xd9b275,.72,1.40,.78);
  layer='district';stage='service';
  // Left-hand grounded data annex, recovered instrument tables, sheltered small relief crates.
  let lx=-10.20,lz=4.2,ly=terrain(lx,lz);block(lx,lz,3.65,4.65,3.29,4.13,ly+.12,ly+2.3,slate[1],.24);block(lx,lz,3.97,4.94,3.81,4.78,ly+2.3,ly+2.56,stone[1],.22);
  panelFace(lx,ly+1.40,lz+2.27,2.71,1.43,green[1]);box(lx,ly+1.5,lz+2.39,2.30,.73,.07,0x71846c);for(let j=0;j<5;j++)box(lx-1+j*.48,ly+1.51,lz+2.45,.045,.77,.08,iron);
  for(let j=0;j<6;j++)crate(-11.3+(j%2)*1.35,9.2+Math.floor(j/2)*1.20,.91,.72,.93,take(green));
  for(let j=0;j<4;j++)crate(8.65+j*.93,10.25+(j%2)*.45,.69,.59,.75,take(bronze));
  // Radial remnants of protective masonry and cable-lined paths, with clear front arrival lane.
  sideWallAlong([[-13.1,10.5],[-13.5,5.8],[-13.48,-5.9],[-12.8,-13.4],[-6.3,-15.3],[-1.0,-15.5]],stone,brass);
  sideWallAlong([[.5,-15.5],[7,-15],[13.1,-12.7],[13.48,-4.2],[13.35,6.4],[12.4,11.2],[5,13.35]],stone,brass);
  sideWallAlong([[-13.1,10.5],[-9.7,13.0],[-4.8,13.50]],stone,brass);
  for(let s of [-1,1]){for(let j=0;j<9;j++){let x=s*8.05,z=-11.7+j*2.41,y=terrain(x,z);box(x,y+.11,z,.47,.24,.52,slate[0]);box(x,y+.27,z,.30,.095,.36,green[j%4]);if(j<8){let Z=z+2.41,Y=terrain(x,Z);beam([x+.3,y+.12,z],[x+.3,Y+.12,Z],.047,bronze[1],7)}}}
  gateDoors(green[0],slate[1],0);

  // Convert 11-float streams into editable named mesh groups, with stable material count.
  const meshes={};
  for(let [name,arrays] of Object.entries(layers)){let count=arrays.reduce((a,b)=>a+b.length/11,0),p=new Float32Array(count*3),n=p.slice(),c=p.slice(),uv=new Float32Array(count*2);let i=0;for(let a of arrays)for(let k=0;k<a.length;k+=11,i++){p.set(a.subarray(k,k+3),i*3);n.set(a.subarray(k+3,k+6),i*3);c.set(a.subarray(k+6,k+9),i*3);uv.set(a.subarray(k+9,k+11),i*2)}let g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',new T.BufferAttribute(n,3));g.setAttribute('color',new T.BufferAttribute(c,3));g.setAttribute('uv',new T.BufferAttribute(uv,2));g.computeBoundingBox();g.computeBoundingSphere();let m=new T.Mesh(g,name==='signal'?lightmat:mat);m.name=name;m.castShadow=name!=='signal';m.receiveShadow=true;meshes[name]=m;root.add(m)}
meshes.globe.position.set(0,globeY,cz);meshes.gimbal.position.copy(meshes.globe.position);meshes.shutter.position.set(px,py,pz);
  const planetAxis=new T.Vector3(Math.sin(.182),Math.cos(.182),0),polar=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),-.182),spinQ=new T.Quaternion();
  function update(now,doorOpen=0){const q=Math.max(0,Math.min(1,doorOpen));meshes.left.position.set(-3.17*q,0,-.43*Math.min(1,q*5));meshes.right.position.set(3.17*q,0,-.43*Math.min(1,q*5));spinQ.setFromAxisAngle(new T.Vector3(0,1,0),now*.00042);meshes.globe.quaternion.copy(polar).multiply(spinQ);meshes.gimbal.rotation.y=-now*.00053;meshes.shutter.rotation.y=.58*Math.sin(now*.00102);lightmat.emissiveIntensity=.16+.06*Math.sin(now*.0021);}

  update(0,0);return {root,meshes,update,assemblyRanges:ranges,meta:MERIDIAN_HOME,triangleCount:Object.values(meshes).reduce((a,m)=>a+m.geometry.attributes.position.count/3,0)};
}
