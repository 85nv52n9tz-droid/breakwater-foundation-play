// Original terrain-native Hollow Abbey Refuge. Dimensions in world metres, root terrain-relative.
// +Z is the original Breakwater ramp direction, Y up. No external assets required.
export const HOLLOW_HOME = Object.freeze({footprint:{x:28,z:36},maxHQ:[8.98,12.46,11.0],mouth:[0,2.192742567,3.903],rampEndZ:8.975,rootOffset:.6,doorTravel:3.17,doorHeight:3.35,doorWidth:6.34,doorAperture:{x:[-3.17,3.17],y:[1.0,4.35]},id:"hollow"});
export function createHollowHQ(T,{heightAt=null,wornTexture=null,patinaTexture=null}={}) {
  const root=new T.Group();root.name='Hollow Abbey Refuge • local metres';const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.92,metalness:.04,map:patinaTexture??wornTexture??null,side:T.DoubleSide});
  const lightmat=new T.MeshStandardMaterial({vertexColors:true,roughness:.85,metalness:0,emissive:0xd29b33,emissiveIntensity:.18,side:T.DoubleSide});
  const layers={district:[],hq:[],left:[],right:[],lantern:[],lanternlight:[],signal:[]};let layer='hq',stage='base',ranges={};
  let seed=61241983;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};const rand=(a,b)=>a+(b-a)*rnd();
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
  const con=0xa09b90,conDark=0x68675d,conLight=0xc6bdab,blue=0x68615b,blueLight=0x998879,blueDark=0x443a34,iron=0x484c4a,ochre=0xb0833e,rust=0x8b674b,black=0x292b29;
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
   // Seasonal depot mark is actual cut-steel raised geometry, not printed pixels.
   for(let q of [-1,1])box(q*.16,5.15,4.302,.055,.35,.035,conLight);
   if(number===0)beam([-.15,5.32,4.31],[.15,4.98,4.31],.028,conLight,6);else box(0,5.15,4.302,.29,.057,.035,conLight);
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
  const oldStone=[0x77746a,0x888171,0x938976,0x685f57,0xa09379],slate=[0x424549,0x53534e,0x625d53,0x4b4947],rustBrown=[0x805039,0x946047,0x68483a,0xa26c45],leaf=[0xa45b28,0x9c743b,0xc18133,0x754525,0x805b31];
  foundationRamp(0x4a4945,0x8c633d);
  layer='district';stage='base';slab(0,-2,8.25,8.9,0x797568,null,24,.085,.26);slab(-10.25,-2.95,2.8,10.1,0x8a7f69,null,24,.08,.25);slab(10.5,-3.4,2.65,10.25,0x817863,null,24,.08,.25);
  for(let j=0;j<110;j++){let x=(rnd()<.5?-1:1)*rand(4.85,12.65),z=rand(-14.2,14.35);if(Math.abs(x)<7.2&&z<5.0)continue;slab(x,z,rand(.19,.65),rand(.18,.70),take(oldStone),null,7,.20,.08);}
  // Survivor bunker integrated into the footprint of a ruined abbey. Actual lower protective masonry plus pitched nave roof.
  layer='hq';stage='frame';
  for(let s of [-1,1]){
    box(s*6.16,2.90,-2.17,.72,5.80,12.2,oldStone[1]);box(s*4.88,2.65,3.89,3.40,5.30,.62,oldStone[0]);
    for(let j=0;j<7;j++)for(let k=0;k<10;k++){let z=-7.90+j*1.76+(k%2)*.20,y=.36+k*.53;box(s*6.57,y,z,.09,.46,1.53,take(oldStone),0,0,0,.15);}
    // Original tapered Gothic buttresses support the thick side stone walls.
    for(let j=0;j<4;j++){let z=-7.23+j*3.35;block(s*6.63,z,1.62,1.37,1.05,.91,.10,2.55,oldStone[2],.13);block(s*6.42,z,1.30,1.23,.73,.79,2.55,5.10,oldStone[1],.13);box(s*6.72,2.48,z,1.43,.22,1.29,oldStone[0]);block(s*6.38,z,.84,.85,.31,.36,5.1,5.65,oldStone[3],.12);}
    for(let j=0;j<3;j++){let z=-5.85+j*3.55;box(s*6.66,3.60,z,.13,1.70,1.03,black);for(let q of [-1,1])box(s*6.74,3.61,z+q*.44,.11,1.56,.09,oldStone[2]);meshTri([s*6.755,4.42,z-.46,s*6.755,5.16,z,s*6.755,4.42,z+.46],black);beam([s*6.80,4.40,z-.49],[s*6.80,5.22,z],.067,oldStone[2],8);beam([s*6.80,5.22,z],[s*6.80,4.40,z+.49],.067,oldStone[2],8);box(s*6.79,3.60,z,.045,1.40,.79,0x875c2b);for(let t of [-1,1])box(s*6.83,3.61,z+t*.22,.08,1.48,.048,iron);}
    // Two real front columns of broken arch stone. Gate remains fully clear at original 6.34m width.
    for(let j=0;j<10;j++){let y=.24+j*.47;box(s*3.45,y,4.28,.44,.425,.39,take(oldStone));box(s*3.75,y,4.47,.20,.41,.15,take(oldStone));}
    box(s*3.34,2.65,4.19,.33,3.42,.58,iron);box(s*3.58,2.64,4.49,.14,3.43,.14,rust);
    vent(s*5.18,1.53,4.27,1.56,1.0);
    // Actual narrow lancet opening with arch edges, amber panes backed by scarred steel.
    let X=s*5.16;box(X,3.20,4.26,1.26,1.98,.105,black);meshTri([X-.63,4.18,4.31,X,4.91,4.31,X+.63,4.18,4.31],black);
    for(let q of [-1,1]){box(X+q*.62,3.18,4.40,.13,1.90,.13,oldStone[2]);beam([X+q*.62,4.15,4.40],[X,4.94,4.40],.095,oldStone[2],8);}
    box(X,3.22,4.34,1.09,1.62,.075,0x9b6b34);box(X,3.22,4.43,.078,1.76,.085,iron);box(X,3.25,4.43,1.10,.072,.085,iron);
  }
  box(0,2.91,-8.26,13,5.82,.61,oldStone[0]);box(0,4.55,3.9,6.58,.37,.77,oldStone[3]);
  // Portal arch surrounds the real gate, rising above its lintel. Individual weathered stepped voussoirs.
  for(let s of [-1,1])for(let j=0;j<10;j++){let t=j/9,x=s*(3.45*(1-t)),y=4.43+2.05*(1-Math.pow(1-t,1.65));let a=s*Math.atan2(.52+.6*(1-t),.45);box(x,y,4.36,.57,.37,.58,take(oldStone),0,0,-a)}
  box(0,5.00,3.84,13.0,.55,.51,oldStone[2]);box(0,5.46,3.86,13.1,.47,.63,oldStone[1]);
  // Gothic nave roof with missing and replaced slates and copper seam caps; actual triangle-built steep pitched form.
  stage='roof';const E=5.78,TOP=10.0,W=6.79,Z0=-8.68,Z1=4.49;
  for(let z of [Z0+.38,Z1-.10]){meshTri([-6.46,E,z,0,TOP,z,6.46,E,z],oldStone[0]);beam([-6.46,E,z],[0,TOP,z],.103,slate[0]);beam([0,TOP,z],[6.46,E,z],.103,slate[0]);}
  for(let s of [-1,1])for(let i=0;i<14;i++)for(let j=0;j<18;j++){let u=i/14,v=(i+1)/14,z=Z0+(Z1-Z0)*j/18,zz=Z0+(Z1-Z0)*(j+1)/18,a=[s*W*u,TOP-(TOP-E)*u,z],b=[s*W*v,TOP-(TOP-E)*v,z],c=[s*W*v,TOP-(TOP-E)*v,zz],d=[s*W*u,TOP-(TOP-E)*u,zz];let col=((i>5&&j===3)|| (i===4&&j>13))?rustBrown[2]:take(slate);meshTri([...a,...b,...c,...a,...c,...d],col);}
  beam([0,10.10,Z0],[0,10.10,Z1],.15,slate[1],10);
  for(let s of [-1,1]){beam([s*W,E,Z0],[s*W,E,Z1],.11,oldStone[3]);for(let z of [-7.5,-5.0,-2.4,.2,2.8])beam([s*6.72,E,z],[s*6.72,3.0,z],.055,rust,7);}
  // Iron-repaired rose window and sacristy turret behind nave; damaged parapet with variable block heights.
  layer='hq';stage='service';cyl(0,8.07,4.48,.99,.99,.105,slate[0],24,Math.PI/2);cyl(0,8.07,4.55,.77,.77,.07,0x9d6b37,24,Math.PI/2);
  for(let j=0;j<8;j++){let t=j*Math.PI/4;beam([0,8.07,4.61],[Math.cos(t)*.71,8.07+Math.sin(t)*.71,4.61],.045,iron,7);emit(new T.IcosahedronGeometry(.10,1),0xb88a49,Math.cos(t)*.41,8.07+Math.sin(t)*.41,4.62,0,0,0,1,1,.45)}
  for(let s of [-1,1]){block(s*5.1,-6.6,1.92,2.1,1.57,1.60,5.55,10.04,oldStone[2],.15);for(let j=0;j<4;j++){let x=s*5.1-.56+j*.38;box(x,10.25+rand(0,.32),-7.4,.30,.55,.36,take(oldStone));}cyl(s*5.1,10.64,-6.59,.035,.65,1.25,slate[0],10);}
  // Former cloister wall fragments lead into preserved crypt sideyards, integrated utility stations.
  layer='district';stage='service';
  for(let s of [-1,1]){let x=s*9.85;for(let j=0;j<4;j++){let z=-6.6+j*3.1,y=terrain(x,z);box(x,y+.81,z,.73,1.62,.77,take(oldStone));block(x,z,.81,.84,.59,.63,y+1.62,y+2.47,oldStone[2],.1);
    if(j!==2){let next=z+2.45,ny=terrain(x,next);for(let k=0;k<7;k++){let t=k/6,zz=z+t*(next-z),yy=Math.max(y,ny)+1.96+.62*Math.sin(Math.PI*t);box(x,yy,zz,.54,.34,.42,take(oldStone),0,Math.atan2(.62*Math.PI*Math.cos(t*Math.PI),2.45)*.45);}}
    if(j%2===0){box(x,y+.28,z+1.1,1.15,.50,.84,oldStone[3]);box(x,y+.55,z+1.1,1.26,.14,.91,oldStone[1]);}
  }}
  // Recovered boiler and cast iron heat pipes on the left, tied into the abbey side wall.
  for(let j=0;j<2;j++){let x=-9.9,z=4.3+j*2.05,y=terrain(x,z);cyl(x,y+1.05,z,.76,.83,1.88,rustBrown[j],20);for(let v of [.2,.88,1.74])cyl(x,y+v,z,.85,.85,.08,iron,18);cyl(x,y+2.04,z,.58,.74,.26,slate[0],18);ladder(x,y+.12,z+.83,1.63);}
  beam([-9.9,terrain(-9.9,4.3)+1.4,4.3],[-9.9,terrain(-9.9,6.35)+1.4,6.35],.16,rust,10);beam([-9.9,terrain(-9.9,4.3)+1.4,4.3],[-6.8,2.1,3.0],.14,iron,10);
  // Motion signature: large caged amber relay lamp on old wrought iron cantilever, physically suspended pivot.
  let px=10.2,pz=7.1,py=terrain(px,pz)+3.90;box(px,terrain(px,pz)+.24,pz,1.12,.48,1.12,oldStone[3]);cyl(px,terrain(px,pz)+1.98,pz,.10,.13,3.53,iron,10);beam([px,py,pz],[px-1.45,py,pz],.089,iron,8);beam([px,py-.68,pz],[px-1.45,py,pz],.065,rust,8);
  layer='lantern';stage='final';beam([0,0,0],[0,-.65,0],.045,iron,8);cyl(0,-.74,0,.37,.31,.17,iron,12);cyl(0,-1.60,0,.31,.40,.17,iron,12);cyl(0,-1.15,0,.25,.25,.65,0xcf8743,14);
  for(let j=0;j<8;j++){let t=j*Math.PI/4,x=Math.sin(t)*.32,z=Math.cos(t)*.32;beam([x,-.77,z],[x,-1.58,z],.042,iron,7);}
  for(let y of [-.92,-1.42])cyl(0,y,0,.365,.365,.085,rust,12);layer='lanternlight';stage='final';emit(new T.IcosahedronGeometry(.21,1),0xffc85e,0,-1.15,0,0,0,0,.86,1.33,.86);layer='district';stage='service';
  // Real deciduous autumn canopy clusters, branch silhouettes and subdued patches of leaf litter.
  function autumnTree(x,z,h){let y=terrain(x,z);cyl(x,y+h*.35,z,.085,.21,h*.72,0x5c4839,10);for(let j=0;j<6;j++){let a=j*2.39,dx=Math.cos(a)*h*.21,dz=Math.sin(a)*h*.21,yy=y+h*(.62+rand(-.09,.09));beam([x,y+h*.44,z],[x+dx,yy,z+dz],.06,0x654938,7);emit(new T.IcosahedronGeometry(h*rand(.18,.28),1),take(leaf),x+dx,yy+h*.08,z+dz,0,a,0,1.18,.72,.92,.16)}}
  for(let [x,z,h] of [[-11.7,10.65,4.7],[-11.65,-11.25,4.3],[10.9,-11.8,5.0],[11.8,11.8,4.5]])autumnTree(x,z,h);
  for(let j=0;j<105;j++){let x=(rnd()<.5?-1:1)*rand(7.6,12.6),z=rand(7.7,14.4),y=terrain(x,z);box(x,y+.035,z,rand(.05,.18),.015,rand(.07,.19),take(leaf),rand(0,6.28),0,0,.15)}
  // Small harvested pumpkins in baskets and candle lamps, not a fantasy theme-park.
  for(let [x,z,k] of [[-8.3,9.8,1],[-9.0,10.4,.84],[-8.1,10.65,.72],[8.2,10.5,.87],[8.8,10.85,1.05],[9.3,10.15,.63]]){let y=terrain(x,z),r=.22*k;for(let j=0;j<8;j++){let a=j*Math.PI/4;emit(new T.SphereGeometry(r,8,5),take([0xb96c2d,0xc58033,0xa85c29]),x+Math.cos(a)*r*.37,y+r*.78,z+Math.sin(a)*r*.37,0,0,0,.83,1.04,.83,.15)}cyl(x,y+r*1.83,z,.038,.047,r*.48,0x6a5a36,7)}
  for(let s of [-1,1]){let x=s*5.9,z=8.78,y=terrain(x,z);box(x,y+.20,z,.47,.41,.47,oldStone[0]);box(x,y+.56,z,.22,.29,.23,0x7e6040);layer='signal';stage='final';box(x,y+.60,z+.14,.14,.18,.05,0xfebd6a);layer='district';stage='service';}
  sideWallAlong([[-13.15,10.5],[-13.5,5.8],[-13.48,-5.9],[-12.8,-13.4],[-6.3,-15.3],[-1.0,-15.5]],oldStone,slate);
  sideWallAlong([[.5,-15.5],[7,-15],[13.1,-12.7],[13.48,-4.2],[13.35,6.4],[12.4,11.2],[5,13.35]],oldStone,slate);
  sideWallAlong([[-13.15,10.5],[-9.7,13.0],[-4.8,13.50]],oldStone,slate);
  gateDoors(rustBrown[0],slate[1],1);

  // Convert 11-float streams into editable named mesh groups, with stable material count.
  const meshes={};
  for(let [name,arrays] of Object.entries(layers)){let count=arrays.reduce((a,b)=>a+b.length/11,0),p=new Float32Array(count*3),n=p.slice(),c=p.slice(),uv=new Float32Array(count*2);let i=0;for(let a of arrays)for(let k=0;k<a.length;k+=11,i++){p.set(a.subarray(k,k+3),i*3);n.set(a.subarray(k+3,k+6),i*3);c.set(a.subarray(k+6,k+9),i*3);uv.set(a.subarray(k+9,k+11),i*2)}let g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',new T.BufferAttribute(n,3));g.setAttribute('color',new T.BufferAttribute(c,3));g.setAttribute('uv',new T.BufferAttribute(uv,2));g.computeBoundingBox();g.computeBoundingSphere();let m=new T.Mesh(g,(name==='signal'||name==='lanternlight')?lightmat:mat);m.name=name;m.castShadow=!(name==='signal'||name==='lanternlight'||/^snow[0-2]$/.test(name));m.receiveShadow=true;meshes[name]=m;root.add(m)}
meshes.lantern.position.set(px-1.45,py,pz);meshes.lanternlight.position.copy(meshes.lantern.position);
  function update(now,doorOpen=0){const q=Math.max(0,Math.min(1,doorOpen));meshes.left.position.set(-3.17*q,0,-.43*Math.min(1,q*5));meshes.right.position.set(3.17*q,0,-.43*Math.min(1,q*5));let a=.17*Math.sin(now*.00155);meshes.lantern.rotation.z=a;meshes.lantern.rotation.x=.053*Math.cos(now*.00111);meshes.lanternlight.rotation.copy(meshes.lantern.rotation);lightmat.emissiveIntensity=.22+.055*Math.sin(now*.0043)+.035*Math.cos(now*.0067);}
  update(0,0);return {root,meshes,update,assemblyRanges:ranges,meta:HOLLOW_HOME,triangleCount:Object.values(meshes).reduce((a,m)=>a+m.geometry.attributes.position.count/3,0)};
}
