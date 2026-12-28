// Original terrain-native Saffron Exchange. Dimensions in world metres, root terrain-relative.
// +Z is the original Breakwater ramp direction, Y up. No external assets required.
export const SAFFRON_HOME = Object.freeze({footprint:{x:28,z:36},maxHQ:[8.98,12.46,11.0],mouth:[0,2.192742567,3.903],rampEndZ:8.975,rootOffset:.6,doorTravel:3.17,doorHeight:3.35,doorWidth:6.34,doorAperture:{x:[-3.17,3.17],y:[1.0,4.35]},turbinePivot:[.25,6.52,-.49],id:"08"});
export function createSaffronHQ(T,{heightAt=null,wornTexture=null,patinaTexture=null}={}) {
  const root=new T.Group();root.name='Saffron Exchange • local metres';const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.92,metalness:.04,map:patinaTexture??wornTexture??null,side:T.DoubleSide});
  const lightmat=new T.MeshStandardMaterial({vertexColors:true,roughness:.85,metalness:0,emissive:0xd29b33,emissiveIntensity:.18,side:T.DoubleSide});
  const layers={district:[],hq:[],left:[],right:[],vent0:[],vent1:[],signal:[]};let layer='hq',stage='base',ranges={};
  let seed=70315502;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};const rand=(a,b)=>a+(b-a)*rnd();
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
  const con=0xb7a286,conDark=0x85745e,conLight=0xcab38b,blue=0x42736c,blueLight=0x64867c,blueDark=0x3c5751,iron=0x494941,ochre=0xc29050,rust=0x987044,black=0x333c35;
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

  const ochreWall=[0xa56f4d,0xb27b53,0x97664b,0xaa7959,0xbd8d62],sand=[0xb4a184,0x9c886f,0xbaa98d,0xa7957c],teal=[0x39746f,0x4b8179,0x577c74,0x316862,0x6c9181],cloth=[0x456f68,0x668e7c,0x8b9b83,0xb38e59,0x9d7950];
  foundationRamp(0x5b5a50,0x9c7243);
  layer='district';stage='base';
  slab(0,-2.0,8.6,8.5,0xa28d72,null,22,.08,.27);slab(-10.35,-3.7,2.70,10.8,0xb19a76,null,25,.07,.22);slab(10.4,-3.9,2.65,10.4,0xb5a183,null,22,.08,.23);
  slab(-8.6,9.1,4.11,4.7,0xa28d71,null,19,.11,.18);slab(8.2,10.3,4.21,4.5,0xa3957d,null,17,.08,.19);slab(0,10.9,3.6,2.3,0x948a73,null,19,.07,.15);
  // Reclaimed cobbles and cracked cargo paths embedded in sand, irregular patchwork.
  for(let i=0;i<75;i++){let x=(rnd()<.5?-1:1)*rand(7.4,12.9),z=rand(-14.4,13.9);slab(x,z,rand(.24,.79),rand(.22,.68),take(sand),null,7,.28,.11);}
  layer='hq';stage='frame';
  // Distinct stepped adobe-and-steel freight hall: low heavy sandstone walls and a
  // cantilevered roof shade, with its own recessed rescue bunker portal.
  for(let side of [-1,1]){
   box(side*6.17,2.66,(front+back)*.5,.72,5.32,front-back,0xa57455);
   for(let j=0;j<5;j++){let z=back+1.2+j*2.4;box(side*6.52,2.43,z,.54,4.82,.72,take(ochreWall));box(side*6.66,.25,z,.74,.42,.84,take(sand));}
   for(let j=0;j<9;j++){let z=back+.60+j*1.41;box(side*6.55,3.40,z,.095,1.05,1.18,take(teal));for(let t of [-1,1])box(side*6.62,3.40,z+t*.51,.13,1.12,.075,iron);box(side*6.64,3.91,z,.14,.073,1.13,rust);}
   box(side*4.92,2.64,front,3.41,5.28,.62,0xb17b56);
   // Recessed teal front panels framed by exposed stone and copper repaired seams.
   for(let j=0;j<3;j++)panelFace(side*(3.81+j*1.02),3.06,4.242,.94,1.66,take(teal));
   for(let j=0;j<10;j++)box(side*6.32,.25+j*.49,4.285,.38,.445,.069,take(ochreWall));
   box(side*3.33,2.64,4.16,.31,3.44,.38,conDark);box(side*3.59,2.67,4.46,.15,3.5,.13,rust);
   vent(side*5.25,1.53,4.27,1.60,1.02);
   box(side*5.28,4.33,4.26,2.35,.33,.11,teal[1]);
  }
  box(0,2.77,back,13.0,5.53,.60,0x997050);
  for(let j=0;j<5;j++)panelFace(-4.86+j*2.43,3.12,back+.34,2.02,1.11,take(teal));
  box(0,4.55,front,6.58,.34,.77,conDark);box(0,5.00,front,13.1,.56,.65,0x496c61);
  // Roof structure: broad twin asymmetrical terraces, battered terracotta coping and
  // a raised angular control office looking out on the freight awnings.
  stage='roof';block(0,-2.09,13.7,13.1,12.7,12.0,5.34,5.98,0xa98c68,.52);
  block(0,-2.05,12.8,11.98,12.8,11.98,5.98,6.15,teal[0],.45);
  for(let i=0;i<8;i++)for(let s of [-1,1])box(s*5.92,6.205,-7.4+i*1.3,1.04,.105,1.24,take(sand),0,0,0,.16);
  box(-1.9,7.04,-4.26,6.35,1.75,4.5,0xa77351);
  box(-1.9,7.94,-4.26,6.65,.35,4.78,0x527e72);
  // Dusty observation band, narrow framed windows in a terracotta vent house.
  for(let j=0;j<6;j++){let x=-4.5+j*1.02;box(x,7.19,-1.986,.88,.62,.095,0x41473e);box(x,7.51,-1.92,.94,.072,.13,teal[2]);box(x-.46,7.19,-1.91,.07,.63,.10,iron);}
  for(let j=0;j<3;j++){let z=-5.88+j*1.37;box(-5.1,7.20,z,.09,.59,1.05,blueDark);box(-5.17,7.5,z,.12,.07,1.14,rust)}
  // Canopy-style sloped shade over office roof, real frame, broken/faded steel sheets.
  for(let j=0;j<10;j++){let z=-6.54+j*.51;let x=-1.9,w=6.78;meshTri([x-w/2,8.11,z,x+w/2,8.61,z,x+w/2,8.61,z+.51,x-w/2,8.11,z,x+w/2,8.61,z+.51,x-w/2,8.11,z+.51],j%3?teal[1]:0xb18c5e);beam([x-w/2,8.14,z],[x+w/2,8.64,z],.035,iron,6)}
  for(let s of [-1,1])for(let z of [-6.4,-2.03])beam([-1.9+s*3.1,7.96,z],[-1.9+s*3.1,8.36+(s*.24),z],.065,rust);
  stage='service';
  // Two planted rescue water tanks and pipework built into the recovered siding.
  for(let j=0;j<2;j++){let x=4.3,z=-5.05+j*2.3;box(x,6.35,z,2.06,.34,2.02,iron);cyl(x,7.14,z,.95,1.01,1.46,take(teal),16);cyl(x,7.98,z,.77,.97,.28,0x9f8663,16);for(let y of [6.53,7.04,7.71])cyl(x,y,z,1.014,1.014,.075,iron,14);box(x,8.17,z,.43,.17,.31,rust);ladder(x,6.31,z+1.01,1.73,.38);}
  beam([4.3,7.98,-5.05],[4.3,8.0,-2.75],.105,rust);beam([4.3,6.82,-2.75],[6.60,6.82,-2.75],.13,teal[0]);beam([6.60,6.82,-2.75],[6.60,3.21,-2.75],.13,teal[0]);for(let j=0;j<5;j++)cyl(6.60,3.36+j*.71,-2.75,.17,.17,.07,rust,11);
  // Mechanical roof vents pivot on actual hinge rails and overhang an open extractor.
  for(let i=0;i<2;i++){let x=.25+i*2.35,z=.51;box(x,6.30,z,2.03,.26,2.3,blueDark);box(x,6.43,z,1.83,.035,1.97,black);for(let j=0;j<8;j++)box(x-.75+j*.215,6.48,z,.065,.085,1.81,iron);layer='vent'+i;stage='final';box(0,.055,.75,1.91,.12,1.70,teal[0]);for(let j=0;j<9;j++)box(-.79+j*.198,.132,.75,.046,.06,1.59,teal[2]);beam([-.97,.02,-.10],[.97,.02,-.10],.069,rust,8);layer='hq';stage='service';}
  // Roof walk and weathered radio mast.
  for(let j=0;j<12;j++){let z=-7.86+j*1.0;box(-6.11,6.25,z,.67,.067,.91,conDark);beam([-6.42,6.26,z],[-6.42,7.01,z],.04,rust,6)}
  beam([-6.42,6.95,-8.0],[-6.42,6.95,3.2],.031,iron);beam([-6.42,6.62,-8.0],[-6.42,6.62,3.2],.024,iron);
  beam([-4.15,8.17,-5.97],[-4.15,10.22,-5.97],.055,iron,7);for(let j=0;j<4;j++)beam([-4.78,8.65+j*.39,-5.97],[-3.52,8.65+j*.39,-5.97],.027,rust,6);
  // Purpose-built relief stalls integrated with the hangar sides, not generic perimeter props.
  layer='district';stage='service';
  function awning(side,z,span=3.5){let inner=side*7.55,outer=side*12.3,H=3.35;for(let zz of [z-span/2,z+span/2]){let y=terrain(outer,zz);box(outer,y+.11,zz,.52,.24,.54,take(sand));beam([outer,y+.14,zz],[outer,H-.52,zz],.09,rust,8);beam([side*6.55,H+.34,zz],[outer,H-.52,zz],.068,iron,8);beam([outer,H-.52,zz],[outer,H-.16,zz],.048,iron,6);}
    // Real sagged canvas, triangular panel geometry with varied pigment along seams and patches.
    const n=12,m=8,pt=(i,j)=>{let u=i/n,v=j/m,x=inner+(outer-inner)*u,zz=z-span/2+span*v;return[x,H+.32-.84*u-.31*Math.sin(Math.PI*u)*(.55+.45*Math.sin(Math.PI*v))+.035*Math.sin(8*Math.PI*v),zz]};
    for(let i=0;i<n;i++)for(let j=0;j<m;j++){let p=pt(i,j),q=pt(i+1,j),r=pt(i+1,j+1),s=pt(i,j+1);let col=(i>=7&&j===3||j===0)?cloth[3]:cloth[(j+i%2)%3];meshTri([...p,...q,...r,...p,...r,...s],col)}
    for(let j=0;j<=m;j+=2){let v=j/m;for(let i=0;i<n;i++)beam(pt(i,j),pt(i+1,j),.015,0x9e9272,5)}
    for(let j=0;j<10;j++){let zz=z-span/2+j*span/10;box(outer-side*.04,H-.61-rand(0,.09),zz,.09,.25,.30,cloth[j%3],0,0,side*.07)}
    beam([outer,H-.56,z-span/2],[outer,H-.56,z+span/2],.047,rust,7);
    for(let j=0;j<2;j++){let zz=z-.70+j*1.38,x=side*10.40,yy=terrain(x,zz);box(x,yy+.82,zz,2.05,.18,1.14,0x84664a);for(let ss of [-1,1])for(let k of [-1,1])beam([x+ss*.72,yy+.02,zz+k*.39],[x+ss*.72,yy+.74,zz+k*.39],.045,iron,6);crate(x,zz-.42,.51,.51,.51,take(teal));}
  }
  for(let z of [-6.25,-1.75,2.91])awning(-1,z,3.82);
  for(let z of [-5.95,-1.48])awning(1,z,3.75);
  // Right-hand relief loading station and wash reservoir. Integrated covered frontage.
  for(let j=0;j<3;j++){let x=9.0+j*1.52,z=5.45,y=terrain(x,z);cyl(x,y+.48,z,.53,.62,1.02,teal[0],13);for(let h of [y+.17,y+.87])cyl(x,h,z,.65,.65,.08,rust,12);cyl(x,y+1.09,z,.44,.50,.12,conLight,13);}
  beam([9.0,.57,5.45],[12.05,.57,5.45],.12,teal[0],8);crate(10.3,8.5,1.42,.82,1.0,0xb18553);crate(12.0,9.4,.85,.55,.79,teal[1]);
  for(let j=0;j<6;j++){let x=-11.80+j*.67,z=9.3+(.2*(j%2));crate(x,z,.63,.65,.78,take(teal))}
  // Natural grounding and remnant stone foundation barriers, openings toward the actual ramp.
  sideWallAlong([[-13.15,10.5],[-13.5,5.8],[-13.47,-5.9],[-12.8,-13.4],[-6.3,-15.3],[-1.0,-15.5]],sand,teal);
  sideWallAlong([[.5,-15.5],[7.0,-15.0],[13.1,-12.7],[13.48,-4.2],[13.35,6.4],[12.4,11.2],[5.0,13.35]],sand,teal);
  sideWallAlong([[-13.15,10.5],[-9.7,13.0],[-4.80,13.5]],sand,teal);
  layer='district';stage='final';for(let j=0;j<29;j++){let x=(rnd()<.5?-1:1)*rand(8.15,13.13),z=rand(8.4,15.1),y=terrain(x,z),r=rand(.09,.31);emit(new T.DodecahedronGeometry(r,0),take(sand),x,y-r*.18,z,rand(-.2,.2),rand(0,Math.PI),rand(-.2,.2),1.1,.8,1.4,.24)}
  gateDoors(teal[0],0x81735c,8);

  // Convert 11-float streams into editable named mesh groups, with stable material count.
  const meshes={};
  for(let [name,arrays] of Object.entries(layers)){let count=arrays.reduce((a,b)=>a+b.length/11,0),p=new Float32Array(count*3),n=p.slice(),c=p.slice(),uv=new Float32Array(count*2);let i=0;for(let a of arrays)for(let k=0;k<a.length;k+=11,i++){p.set(a.subarray(k,k+3),i*3);n.set(a.subarray(k+3,k+6),i*3);c.set(a.subarray(k+6,k+9),i*3);uv.set(a.subarray(k+9,k+11),i*2)}let g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',new T.BufferAttribute(n,3));g.setAttribute('color',new T.BufferAttribute(c,3));g.setAttribute('uv',new T.BufferAttribute(uv,2));g.computeBoundingBox();g.computeBoundingSphere();let m=new T.Mesh(g,name==='signal'?lightmat:mat);m.name=name;m.castShadow=name!=='signal';m.receiveShadow=true;meshes[name]=m;root.add(m)}
  meshes.vent0.position.set(.25,6.52,-.49);meshes.vent1.position.set(2.60,6.52,-.49);
  function update(now,doorOpen=0){const q=Math.max(0,Math.min(1,doorOpen));meshes.left.position.set(-3.17*q,0,-.43*Math.min(1,q*5));meshes.right.position.set(3.17*q,0,-.43*Math.min(1,q*5));meshes.vent0.rotation.x=-.14-.25*(.5+.5*Math.sin(now*.0013));meshes.vent1.rotation.x=-.14-.25*(.5+.5*Math.sin(now*.0013+1.4));lightmat.emissiveIntensity=.16+.07*Math.sin(now*.0018);}
  update(0,0);return {root,meshes,update,assemblyRanges:ranges,meta:SAFFRON_HOME,triangleCount:Object.values(meshes).reduce((a,m)=>a+m.geometry.attributes.position.count/3,0)};
}
