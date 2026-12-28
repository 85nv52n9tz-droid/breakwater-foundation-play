// Original terrain-native Noel Winter Railway Lodge. Dimensions in world metres, root terrain-relative.
// +Z is the original Breakwater ramp direction, Y up. No external assets required.
export const NOEL_HOME = Object.freeze({footprint:{x:28,z:36},maxHQ:[8.98,12.46,11.0],mouth:[0,2.192742567,3.903],rampEndZ:8.975,rootOffset:.6,doorTravel:3.17,doorHeight:3.35,doorWidth:6.34,doorAperture:{x:[-3.17,3.17],y:[1.0,4.35]},id:"noel"});
export function createNoelHQ(T,{heightAt=null,wornTexture=null,patinaTexture=null}={}) {
  const root=new T.Group();root.name='Noel Winter Railway Lodge • local metres';const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.92,metalness:.04,map:patinaTexture??wornTexture??null,side:T.DoubleSide});
  const lightmat=new T.MeshStandardMaterial({vertexColors:true,roughness:.85,metalness:0,emissive:0xd29b33,emissiveIntensity:.18,side:T.DoubleSide});
  const layers={district:[],hq:[],left:[],right:[],clock:[],snowwheel:[],snow0:[],snow1:[],snow2:[],signal:[]};let layer='hq',stage='base',ranges={};
  let seed=32825017;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};const rand=(a,b)=>a+(b-a)*rnd();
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
  const snow=[0xe2dfce,0xc8d1d2,0xe6e7da,0xb7c8c9],stone=[0x8d8a7f,0xa69e8c,0x716e64,0x948e7c],wood=[0x705443,0x99744f,0x8b6b51,0x554738],fir=[0x274c40,0x36594b,0x405b4e,0x496954],red=[0x963b35,0xb35b42,0x95473a,0x6d4039];
  foundationRamp(0x565a59,0x8b6744);
  // Snow accumulates on irregular paths and drifts, leaving the original arrival ramp bare.
  layer='district';stage='base';
  slab(0,-2,8.15,8.45,0x98978c,null,23,.07,.25);slab(-10.35,-2.4,2.62,11.0,0xb8c2bc,null,22,.08,.26);slab(10.2,-2.9,2.55,10.5,0xb0b9b3,null,22,.08,.26);
  for(let k=0;k<56;k++){let x=(rnd()<.5?-1:1)*rand(4.7,12.8),z=rand(-14.8,14.8);if(Math.abs(x)<7.4&&z<5.7)continue;slab(x,z,rand(.39,1.24),rand(.36,1.18),take(snow),null,10,.19,.1)}
  slab(-8.5,10.8,4.15,3.45,0xc4cdca,null,22,.1,.19);slab(8.9,10.2,3.8,3.55,0xc4cdca,null,22,.1,.19);
  // Thick lower masonry and actual timber gabled railway lodge.
  layer='hq';stage='frame';
  for(let s of [-1,1]){
    box(s*6.2,2.57,-2.15,.70,5.15,12.35,stone[1]);box(s*4.89,2.65,3.89,3.42,5.3,.60,stone[0]);
    for(let j=0;j<7;j++)for(let i=0;i<9;i++){let z=-7.90+j*1.70,y=.34+i*.52;box(s*6.58,y,z+(i%2)*.32,.09,.44,1.49,take(stone),0,0,0,.17)}
    for(let j=0;j<4;j++){let z=-6.70+j*2.55;box(s*6.65,3.50,z,.12,1.73,1.12,wood[3]);box(s*6.738,3.51,z,.08,1.46,.94,0x9c6a3b);for(let q of [-1,1]){box(s*6.80,3.5,z+q*.46,.13,1.63,.065,iron);box(s*6.80,3.5+q*.72,z,.13,.065,1.04,iron)}box(s*6.83,3.5,z,.14,.065,.98,iron);}
    box(s*3.34,2.65,4.21,.33,3.40,.54,wood[2]);box(s*3.58,2.64,4.48,.15,3.43,.14,iron);
    for(let k=0;k<6;k++){let y=.25+k*.50;box(s*6.35,y,4.27,.71,.41,.13,take(stone))}
    panelFace(s*5.25,3.04,4.26,2.00,1.44,wood[3]);box(s*5.25,3.04,4.36,1.65,1.14,.054,0xb17b3e);for(let t of [-1,1])box(s*5.25+t*.38,3.04,4.41,.052,1.20,.088,iron);box(s*5.25,3.04,4.41,1.75,.059,.088,iron);
    vent(s*5.16,1.43,4.30,1.58,.72);
    box(s*6.60,4.66,-2.17,.20,.28,12.35,wood[0]);
  }
  box(0,2.68,-8.26,13.0,5.36,.62,stone[0]);box(0,4.55,3.92,6.52,.37,.69,wood[0]);box(0,5.04,3.90,13.05,.63,.70,wood[0]);
  // Real pitched shingled roof with layers of weathered slate, cap trim, irregular snow sheets.
  stage='roof';const E=5.33,TOP=9.58,W=6.95,Z0=-8.75,Z1=4.70;
  for(let z of [Z0+.32,Z1-.32]){meshTri([-6.56,E,z,0,TOP,z,6.56,E,z],wood[1]);for(let j=0;j<13;j++){let x=-6+j*.98,hh=(TOP-E)*(1-Math.abs(x)/W);if(hh>.12)box(x,E+hh*.49,z+.03,.10,hh,.11,wood[0]);}beam([-6.55,E,z],[0,TOP,z],.113,wood[0]);beam([0,TOP,z],[6.55,E,z],.113,wood[0]);beam([-6.50,E,z],[6.50,E,z],.13,wood[0]);}
  for(let s of [-1,1])for(let i=0;i<12;i++)for(let j=0;j<17;j++){let u=i/12,v=(i+1)/12,z=Z0+(Z1-Z0)*j/17,zz=Z0+(Z1-Z0)*(j+1)/17,a=[s*W*u,TOP-(TOP-E)*u,z],b=[s*W*v,TOP-(TOP-E)*v,z],c=[s*W*v,TOP-(TOP-E)*v,zz],d=[s*W*u,TOP-(TOP-E)*u,zz];meshTri([...a,...b,...c,...a,...c,...d],take([0x555954,0x646b68,0x4e575a,0x736f62]));if((i<9&&rnd()<.91)||rnd()<.45){let sx=.94,up=rand(.07,.17),A=[a[0],a[1]+up,a[2]+.04],B=[b[0],b[1]+up,b[2]+.025],C=[c[0],c[1]+up,c[2]-.02],D=[d[0],d[1]+up,d[2]-.035];meshTri([...A,...B,...C,...A,...C,...D],take(snow));}}
  beam([0,TOP+.13,Z0],[0,TOP+.13,Z1],.13,stone[2],9);
  for(let s of [-1,1]){beam([s*W,E,Z0],[s*W,E,Z1],.13,wood[0]);for(let j=0;j<21;j++){let z=Z0+j*(Z1-Z0)/20;box(s*(W-.035),E-.01,z,.18,.25,.57,take(snow));}}
  // Warm circular depot clock window, arched timber trusses, amber glints under the front eaves.
  layer='hq';stage='service';
  cyl(0,7.0,4.47,.91,.91,.12,wood[3],24,Math.PI/2);cyl(0,7.0,4.55,.76,.76,.085,0xd0b585,24,Math.PI/2);for(let j=0;j<12;j++){let t=j*Math.PI/6;box(Math.sin(t)*.62,7+Math.cos(t)*.62,4.61,.055,.12,.027,iron,0,0,-t)}
  layer='clock';stage='final';box(0,.26,0,.074,.53,.07,0x494744,0,0,-.25);box(.18,0,0,.38,.070,.07,0x7a5335);layer='hq';stage='service';
  // Soot-stained brick chimney and angled snow cap.
  for(let j=0;j<10;j++){let y=7.1+j*.31;box(-3.85,y,-5.9,.82,.27,.65,take([0x7f5d4a,0x926c54,0x765644]));}
  box(-3.85,10.12,-5.90,1.0,.22,.88,stone[2]);box(-3.85,10.27,-5.90,.93,.14,.83,snow[0]);
  layer='signal';stage='final';
  for(let s of [-1,1])for(let j=0;j<16;j++){let x=s*(.25+j*.43),y=TOP-(TOP-E)*Math.abs(x)/W-.13,z=4.72;emit(new T.IcosahedronGeometry(.105,1),[0xffc56c,0xf7e2ac,0xd77a42][j%3],x,y,z,0,0,0,1,1.14,1)}
  layer='hq';stage='service';for(let s of [-1,1])beam([0,TOP-.13,4.74],[s*6.70,E-.09,4.74],.024,iron,6);
  // Reclaimed narrow-gauge track maintenance lane, short stored carriage and work canopy.
  layer='district';stage='service';
  for(let s of [-1,1])for(let j=0;j<20;j++){let z=-12.4+j*.91,x=s*10.15,y=terrain(x,z);box(x,y+.10,z,2.50,.15,.26,wood[3]);for(let q of [-1,1])box(x+q*.80,y+.22,z,.095,.095,.93,iron)}
  for(let s of [-1,1]){let x=s*10.15,z=-4.55,y=terrain(x,z);box(x,y+.70,z,2.5,.71,4.4,red[s>0?0:2]);box(x,y+1.12,z,2.68,.16,4.52,wood[0]);for(let j=0;j<6;j++)box(x,y+1.24,z-1.87+j*.73,2.48,.14,.56,take(snow));for(let q of [-1,1])for(let zz of [-5.96,-3.19])cyl(x+q*.91,y+.35,zz,.34,.34,.18,iron,14,0,0,Math.PI/2)}
  // Exposed rotary snow-clearing machine, mounted where the side track reaches the depot.
  let px=9.85,pz=6.5,py=terrain(px,pz)+1.62;box(px,py-.94,pz,2.58,.56,2.2,stone[2]);box(px,py-.48,pz,1.89,.56,1.7,red[0]);cyl(px,py,pz+.30,1.04,1.04,.24,iron,24,Math.PI/2);cyl(px,py,pz+.48,.89,.89,.14,black,24,Math.PI/2);
  layer='snowwheel';stage='final';cyl(0,0,0,.92,.92,.12,red[1],24,Math.PI/2);for(let j=0;j<8;j++){let t=j*Math.PI/4;box(Math.cos(t)*.48,Math.sin(t)*.48,.095,.91,.17,.12,take([0x7d7b70,0xb0aba0,0x813c31]),0,0,t)}cyl(0,0,.20,.19,.19,.20,stone[2],14,Math.PI/2);layer='district';stage='service';
  // Authentic snow-covered firs layered in depth, modest parcel boxes and outdoor lamps.
  function pine(x,z,h){let y=terrain(x,z);cyl(x,y+h*.37,z,.10,.16,h*.74,wood[0],9);for(let j=0;j<5;j++){let v=j/5,rr=h*(.27-.19*v);cyl(x,y+h*(.21+.15*j),z,rr*.10,rr,h*.35,take(fir),12);cyl(x,y+h*(.285+.15*j),z,rr*.06,rr*.78,h*.21,take(snow),12)}}
  for(let [x,z,h] of [[-11.7,8.3,4.15],[-11.7,12.0,3.30],[-9.2,12.15,2.5],[11.4,12.0,3.75],[12.1,-10.9,3.8],[-12.0,-11.0,3.8],[-9.9,-13.7,3.2]])pine(x,z,h);
  for(let j=0;j<7;j++){let x=-8.7+(j%3)*.68,z=10.3+Math.floor(j/3)*.73,y=terrain(x,z),w=rand(.38,.64),h=rand(.31,.55);box(x,y+h*.5,z,w,h,w,take(red));box(x,y+h+.03,z,w*1.04,.055,w*1.04,wood[0]);box(x,y+h+.08,z,w*.12,.055,w*1.09,0xd4b36c);box(x,y+h+.08,z,w*1.09,.055,w*.12,0xd4b36c)}
  for(let s of [-1,1]){let x=s*8.25,z=7.15,y=terrain(x,z);cyl(x,y+1.4,z,.055,.085,2.72,iron,8);cyl(x,y+2.83,z,.37,.22,.30,0x665246,10);box(x,y+2.64,z,.30,.36,.30,0xab8143);layer='signal';stage='final';box(x,y+2.65,z+.19,.19,.22,.055,0xffdd8a);layer='district';stage='service';}
  sideWallAlong([[-13.1,10.5],[-13.5,5.8],[-13.48,-5.9],[-12.8,-13.4],[-6.3,-15.3],[-1.0,-15.5]],stone,snow);
  sideWallAlong([[.5,-15.5],[7,-15],[13.1,-12.7],[13.48,-4.2],[13.35,6.4],[12.4,11.2],[5,13.35]],stone,snow);
  sideWallAlong([[-13.1,10.5],[-9.7,13.0],[-4.8,13.50]],stone,snow);
  // Falling snow is actual native geometry in three sparse independently drifting ribbon groups.
  for(let k=0;k<3;k++){layer='snow'+k;stage='final';for(let j=0;j<52;j++){let x=rand(-11.9,11.9),z=rand(-13.5,12.8),y=rand(7.5,11.1),r=rand(.039,.072);emit(new T.IcosahedronGeometry(r,0),0xeeeae2,x,y,z,0,0,0,1,1,.67,.01)}}
  gateDoors(red[0],wood[2],0);

  // Convert 11-float streams into editable named mesh groups, with stable material count.
  const meshes={};
  for(let [name,arrays] of Object.entries(layers)){let count=arrays.reduce((a,b)=>a+b.length/11,0),p=new Float32Array(count*3),n=p.slice(),c=p.slice(),uv=new Float32Array(count*2);let i=0;for(let a of arrays)for(let k=0;k<a.length;k+=11,i++){p.set(a.subarray(k,k+3),i*3);n.set(a.subarray(k+3,k+6),i*3);c.set(a.subarray(k+6,k+9),i*3);uv.set(a.subarray(k+9,k+11),i*2)}let g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',new T.BufferAttribute(n,3));g.setAttribute('color',new T.BufferAttribute(c,3));g.setAttribute('uv',new T.BufferAttribute(uv,2));g.computeBoundingBox();g.computeBoundingSphere();let m=new T.Mesh(g,(name==='signal'||name==='lanternlight')?lightmat:mat);m.name=name;m.castShadow=!(name==='signal'||name==='lanternlight'||/^snow[0-2]$/.test(name));m.receiveShadow=true;meshes[name]=m;root.add(m)}
meshes.clock.position.set(0,7.0,4.66);meshes.snowwheel.position.set(px,py,pz+.62);
  function update(now,doorOpen=0){const q=Math.max(0,Math.min(1,doorOpen));meshes.left.position.set(-3.17*q,0,-.43*Math.min(1,q*5));meshes.right.position.set(3.17*q,0,-.43*Math.min(1,q*5));meshes.snowwheel.rotation.z=now*.0024;meshes.clock.rotation.z=-now*.00032;for(let k=0;k<3;k++){let m=meshes['snow'+k];m.position.set(.14*Math.sin(now*.00075+k),-((now*.00083+k*1.13)%3.5),.12*Math.cos(now*.00063+k));}lightmat.emissiveIntensity=.14+.06*Math.sin(now*.0017);}
  update(0,0);return {root,meshes,update,assemblyRanges:ranges,meta:NOEL_HOME,triangleCount:Object.values(meshes).reduce((a,m)=>a+m.geometry.attributes.position.count/3,0)};
}
