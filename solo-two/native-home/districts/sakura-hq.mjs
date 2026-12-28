// Original terrain-native Sakura Seasonal District. Dimensions in world metres, root terrain-relative.
// +Z is the original Breakwater ramp direction, Y up. No external assets required.
export const SAKURA_HOME = Object.freeze({footprint:{x:28,z:36},maxHQ:[8.98,12.46,11.0],mouth:[0,2.192742567,3.903],rampEndZ:8.975,rootOffset:.6,doorTravel:3.17,doorHeight:3.35,doorWidth:6.2,doorAperture:{x:[-3.10,3.10],y:[1.0,4.35]},turbinePivot:[-9.64, 1.0, -1.28]});
export function createSakuraHQ(T,{heightAt=null,wornTexture=null,patinaTexture=null}={}) {
  const root=new T.Group();root.name='Sakura Seasonal District • local metres';const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.92,metalness:.04,map:patinaTexture??wornTexture??null,side:T.DoubleSide});
  const lightmat=new T.MeshStandardMaterial({vertexColors:true,roughness:.85,metalness:0,emissive:0xd29b33,emissiveIntensity:.18,side:T.DoubleSide});
  const layers={district:[],hq:[],left:[],right:[],turbine:[],signal:[],petals:[]};let layer='hq',stage='base',ranges={};
  let seed=5728943;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};const rand=(a,b)=>a+(b-a)*rnd();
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


  const take=a=>a[Math.floor(rnd()*a.length)];
  function prism(bottom,top,y0,y1,c){const p=[],n=bottom.length,mid=r=>[r.reduce((s,v)=>s+v[0],0)/n,r.reduce((s,v)=>s+v[1],0)/n],b=mid(bottom),t=mid(top);for(let i=0;i<n;i++){let j=(i+1)%n,A=bottom[i],B=bottom[j],C=top[j],D=top[i];p.push(A[0],y0,A[1],B[0],y0,B[1],C[0],y1,C[1],A[0],y0,A[1],C[0],y1,C[1],D[0],y1,D[1],t[0],y1,t[1],D[0],y1,D[1],C[0],y1,C[1],b[0],y0,b[1],B[0],y0,B[1],A[0],y0,A[1]);}meshTri(p,c)}
  function oct(x,z,w,d,r=.4){return [[x-w/2+r,z-d/2],[x+w/2-r,z-d/2],[x+w/2,z-d/2+r],[x+w/2,z+d/2-r],[x+w/2-r,z+d/2],[x-w/2+r,z+d/2],[x-w/2,z+d/2-r],[x-w/2,z-d/2+r]]}
  function solid(x,z,w,d,w2,d2,y0,y1,c,r=.4){prism(oct(x,z,w,d,r),oct(x,z,w2,d2,r*.75),y0,y1,c)}
  function archRoof(x,z,w,d,y,h,c,edge,tiles=15){
    // Swept eaves with actual stepped cross-section. Raised corners and individual narrow tile ribs.
    const section=[[-w*.5,.18],[-w*.41,-.04],[-w*.28,h*.38],[0,h],[w*.28,h*.38],[w*.41,-.04],[w*.5,.18]];
    const point=(a,b)=>[x+a[0],y+a[1]+.20*Math.pow(Math.abs(b)/(d/2),6),z+b];
    const p=[];for(let j=1;j<section.length;j++)for(let k=0;k<tiles;k++){let b=-d/2+k*d/tiles,b2=b+d/tiles,a=section[j-1],A=section[j];p.push(...point(a,b),...point(A,b),...point(a,b2),...point(A,b),...point(A,b2),...point(a,b2));}meshTri(p,c);
    for(let j=0;j<tiles+1;j++){let b=-d/2+j*d/tiles;for(let i=1;i<section.length;i++)beam(point(section[i-1],b),point(section[i],b),.055,j%4===0?edge:c,6)}
    for(let s of [-1,1]){for(let j=1;j<section.length;j++)beam(point(section[j-1],s*d/2),point(section[j],s*d/2),.14,edge,8);for(let [xx,yy] of [section[0],section[6]])beam(point([xx,yy],-d/2),point([xx,yy],d/2),.14,edge,8)}
    beam([x,y+h+.14,z-d/2],[x,y+h+.14,z+d/2],.19,edge,8);
    for(let s of [-1,1]){beam([x,y+h+.14,z+s*(d/2-.28)],[x,y+h+.58,z+s*d/2],.16,edge,8)}
  }
  function terrace(x,z,w,d,c,yTop){solid(x,z,w,d,w*.94,d*.94,yTop-.25,yTop,c,.28)}
  function wallLine(A,B,stone,cap,wood){let [x,z]=A,[X,Z]=B,len=Math.hypot(X-x,Z-z),a=Math.atan2(-(Z-z),X-x),N=Math.ceil(len/1.60);for(let j=0;j<N;j++){let u=(j+.5)/N,xx=x+(X-x)*u,zz=z+(Z-z)*u,y=terrain(xx,zz);let h=j%5===3?.57:1.03;box(xx,y+h*.44,zz,len/N-.065,h*.88,.62,stone,a);box(xx,y+h*.91,zz,len/N-.055,.15,.77,cap,a);if(j%3===0)box(xx,y+h*.55,zz,.31,h*1.1,.83,wood,a);for(let k=0;k<2;k++)box(xx,y+h*.19+k*.31,zz,len/N-.065,.024,.64,cap,a)}}
  function paving(cx,cz,w,d,cols,rows,palette){for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){let x=cx-w/2+(i+.5)*w/cols,z=cz-d/2+(j+.5)*d/rows,y=terrain(x,z);box(x,y+.065,z,w/cols-.065,.16,d/rows-.06,take(palette),0,rnd()*.018,rnd()*.023)}}
  function ramp(stone,edge){const z0=4.15,z1=8.975,y0=1.0,y1=.11;meshTri([-2.88,y0,z0,2.88,y0,z0,2.88,y1,z1,-2.88,y0,z0,2.88,y1,z1,-2.88,y1,z1],stone);meshTri([-2.88,y0,z0,-2.88,y1,z1,-2.88,0,z1,-2.88,y0,z0,-2.88,0,z1,-2.88,0,z0,2.88,y0,z0,2.88,0,z0,2.88,0,z1,2.88,y0,z0,2.88,0,z1,2.88,y1,z1],edge);for(let i=0;i<10;i++){let t=i/10,z=z0+(z1-z0)*t,y=y0+(y1-y0)*t;box(0,y+.025,z,5.53,.045,.08,edge,0,.18)}for(let s of [-1,1])beam([s*2.88,1.07,z0],[s*2.88,.17,z1-.025],.052,edge,8)}
  function doors(base,trim,accent){stage='final';for(let sign of [-1,1]){layer=sign<0?'left':'right';let cx=sign*1.55;box(cx,2.675,4.06,3.1,3.35,.32,base);for(let j=0;j<6;j++){let yy=1.30+j*.50;box(cx,yy,4.24,2.98,.43,.16,trim);box(cx,yy-.20,4.34,2.98,.055,.085,base);for(let s of [-1,1])cyl(cx+s*1.36,yy,4.37,.038,.038,.047,accent,8,Math.PI/2)}for(let x of [sign*.14,sign*2.97])box(x,2.66,4.38,.16,3.29,.16,base);box(cx,4.06,4.40,2.86,.19,.07,accent);box(sign*.17,2.69,4.43,.19,.88,.18,accent)}}
  function window(x,y,z,w,h,frame,glass,angle=0){box(x,y,z,w,h,.13,frame,angle);box(x,y,z+.081,w*.87,h*.79,.09,glass,angle);for(let j=0;j<5;j++)box(x-w*.39+j*w*.195,y,z+.14,.04,h*.78,.05,frame,angle);box(x,y,z+.14,w*.87,.045,.06,frame,angle)}
  function lantern(x,y,z,red,gold,light=false){cyl(x,y,z,.27,.24,.52,red,9);cyl(x,y+.29,z,.19,.34,.12,gold,9);cyl(x,y-.29,z,.31,.18,.10,gold,9);beam([x,y-.34,z],[x,y-.57,z],.037,gold,6);for(let j=0;j<6;j++){let a=j*Math.PI/3;beam([x+.26*Math.cos(a),y-.24,z+.26*Math.sin(a)],[x+.25*Math.cos(a),y+.24,z+.25*Math.sin(a)],.024,gold,6)}}
  const stone=0x999188,stoneDark=0x716c65,stoneLight=0xb8aa92,wood=0x685046,woodDark=0x493c34,woodLight=0x9a7961,rose=0xb46f78,roof=0x566d6a,roofDark=0x3d5351,glass=0x56646a,water=0x628c91,petal=[0xbc818c,0xd9a4b1,0xe4b6bd,0xac6a79,0xefc5cc];
  layer='district';stage='base';slab(0,-3.3,10.7,11.4,stone,null,40,.045,.30);slab(0,11.6,4.1,4.9,stoneDark,null,22,.05,.27);
  for(let s of [-1,1]){slab(s*9.45,-2.6,3.85,12.5,stone,null,28,.055,.27);slab(s*10.0,10.5,3.4,4.9,stone,null,22,.055,.30);paving(s*8.0,8.7,3.4,9.2,3,7,[stone,stoneLight,stoneDark])}
  layer='hq';solid(0,-3.30,15.0,14.45,14.5,14.0,-.48,.95,stoneDark,.65);box(0,.80,-2,6.65,.30,11.5,stoneDark);ramp(stoneDark,woodDark);
  stage='frame';
  // Long reclaimed teahouse/waterworks: tapering timber columns, stone lower walls, open central launch aperture and an offset roof.
  for(let s of [-1,1]){
    solid(s*5.58,-2.8,4.2,13.78,4.1,13.45,.94,4.97,woodLight,.32);
    for(let j=0;j<6;j++){let z=-8.25+j*2.14;box(s*7.76,2.99,z,.15,3.25,1.95,woodDark);box(s*7.86,2.99,z,.09,2.95,1.73,glass);for(let k=0;k<4;k++)box(s*7.92,2.99,z-.70+k*.46,.09,2.95,.07,wood);for(let y of [2.08,2.80,3.52,4.22])box(s*7.92,y,z,.09,.055,1.70,wood)}
    for(let z of [-9.0,-6.7,-4.3,-2.0,.4,2.8]){box(s*7.84,2.83,z,.27,3.85,.25,woodDark);box(s*7.86,1.12,z,.48,.32,.45,stoneDark)}
    box(s*5.55,2.85,4.02,4.00,3.78,.25,woodLight);box(s*3.39,2.67,4.18,.46,3.35,.49,woodDark);window(s*5.52,2.89,4.16,2.58,2.69,woodDark,glass);box(s*5.55,1.45,4.32,2.85,.34,.20,stone);
  }
  solid(0,-9.15,7.24,1.92,7.1,1.72,.95,4.99,woodLight,.22);box(0,4.55,4.09,6.85,.39,.85,woodDark);box(0,4.90,4.07,15.23,.35,.73,wood);
  stage='roof';
  // Off-centre multi-hipped waterworks roof, no generic pagoda profile.
  solid(0,-2.85,15.55,14.35,15.25,14.0,4.98,5.33,woodDark,.48);
  function gable(x,z,w,d,y,h,color){const A=[x-w/2,y,z-d/2],B=[x+w/2,y,z-d/2],C=[x+w/2,y,z+d/2],D=[x-w/2,y,z+d/2],E=[x,y+h,z-d/2+.55],F=[x,y+h,z+d/2-.55];meshTri([...A,...E,...D,...D,...E,...F,...B,...C,...E,...C,...F,...E,...A,...B,...E,...C,...D,...F],color);
    for(let j=0;j<=16;j++){let zz=z-d/2+j*d/16;beam([x-w/2,y+.04,zz],[x,y+h+.04,zz],.062,j%5===0?roofDark:color);beam([x,y+h+.04,zz],[x+w/2,y+.04,zz],.062,j%5===0?roofDark:color)}
    for(let s of [-1,1])beam([x+s*w/2,y-.02,z-d/2],[x+s*w/2,y-.02,z+d/2],.15,woodDark);beam(E,F,.17,roofDark)
  }
  gable(-.65,-3.2,16.6,15.03,5.39,2.20,roof);
  // Raised offset glazing loft above west roof ridge; repaired eaves surround.
  solid(-2.7,-5.1,5.6,5.15,5.4,4.95,7.02,8.77,woodLight,.22);window(-2.7,8.02,-2.42,4.6,1.22,woodDark,glass);box(-5.45,8.04,-5.12,.13,1.22,4.11,glass);for(let j=0;j<6;j++)box(-5.53,8.04,-7.08+j*.73,.09,1.22,.09,woodDark);gable(-2.7,-5.1,6.5,6.0,8.83,1.12,roofDark);
  // Glazed entrance side canopy and exposed rafters below.
  for(let s of [-1,1]){let x=s*5.55;box(x,5.03,4.46,3.44,.17,1.17,roofDark);for(let j=0;j<6;j++)box(x-1.4+j*.54,4.89,4.46,.09,.16,1.11,wood)}
  // Spring water gardens: staggered shallow stone basins, timber stepping decks and irrigation gates.
  layer='district';stage='service';
  for(let [x,z,w,d] of [[-9.65,-5.1,5.5,6.9],[-9.65,2.5,5.15,5.0],[9.62,8.1,5.75,5.85]]){let y=terrain(x,z)+.15;solid(x,z,w,d,w*.97,d*.97,y-.28,y+.13,stoneDark,.6);solid(x,z,w-.66,d-.66,w-.69,d-.69,y+.13,y+.18,water,.42);for(let s of [-1,1]){for(let j=0;j<5;j++)box(x+s*(w*.5-.12),y+.25,z-d*.42+j*d*.21,.30,.22,d*.19,stone);for(let j=0;j<4;j++)box(x-w*.38+j*w*.25,y+.25,z+s*(d*.5-.13),w*.23,.22,.31,stoneLight)}}
  // Raised timber veranda beside actual water course; plantings out of the departure lane.
  for(let j=0;j<9;j++){let z=-8.84+j*.85,y=terrain(10.6,z);box(10.25,y+.25,z,4.79,.36,.77,wood);box(10.25,y+.46,z,4.72,.06,.72,woodLight)}
  for(let s of [-1,1])for(let t of [-1,1])box(10.25+s*2.08,1.87,-5.35+t*3.35,.23,3.36,.23,woodDark);
  gable(10.25,-5.35,5.4,7.25,3.57,1.17,roof);
  for(let j=0;j<6;j++){let z=-7.9+j*1.01;box(12.40,1.09,z,.12,.72,.83,woodDark);box(12.40,1.49,z,.23,.11,.99,woodLight)}
  // Structurally grown old blossom trees, irregular wood branches and compact clustered 3D blossom masses.
  function cherry(x,z,scale){let y=terrain(x,z),a=rnd()*6.28;let top=[x+.21*scale,y+2.72*scale,z-.16*scale];beam([x,y-.1,z],top,.23*scale,woodDark,9);for(let j=0;j<7;j++){let angle=a+j*6.28/7,rr=(.88+rnd()*.62)*scale,px=x+Math.cos(angle)*rr,pz=z+Math.sin(angle)*rr,py=y+(2.5+rnd()*.82)*scale;let A=[x,y+scale*(1.25+j*.16),z],B=[(x+px)/2,py-.39*scale,(z+pz)/2],C=[px,py,pz];beam(A,B,.105*scale,wood,7);beam(B,C,.065*scale,woodDark,7);for(let k=0;k<6;k++){let angle2=rnd()*6.28,R=rnd()*.58*scale,xx=px+Math.cos(angle2)*R,zz=pz+Math.sin(angle2)*R,yy=py+(rnd()-.35)*.61*scale;emit(new T.IcosahedronGeometry((.31+rnd()*.22)*scale,1),take(petal),xx,yy,zz,0,angle2,0,1,.72,1.07,.13)}}}
  for(let [x,z,s] of [[-11.4,12.9,.86],[-10.8,-13.3,.95],[10.5,-13.6,1.05],[11.6,12.5,.95],[-11.7,8.8,.64],[10.2,2.45,.70]])cherry(x,z,s);
  // Low eroded garden boundary, stepping stones and small recessed lantern shelters.
  stage='barrier';for(let s of [-1,1]){wallLine([s*12.83,-11.8],[s*12.83,13.0],stoneDark,stone,woodDark);wallLine([s*12.83,-11.8],[s*9.0,-16.3],stoneDark,stone,woodDark);wallLine([s*9.0,-16.3],[0,-16.3],stoneDark,stone,woodDark);wallLine([s*12.83,13],[s*4.6,14.45],stoneDark,stone,woodDark);}
  for(let s of [-1,1])for(let z of [11.2,-13.2]){let x=s*6.6,y=terrain(x,z);solid(x,z,.66,.66,.48,.48,y-.1,y+.34,stoneDark,.1);box(x,y+.67,z,.17,.68,.17,stone);solid(x,z,.49,.49,.59,.59,y+.95,y+1.23,stoneLight,.09);solid(x,z,.72,.72,.30,.30,y+1.23,y+1.51,roofDark,.1)}
  // Reclaimed garden waterwheel rotates within actual basin: warm copper rim, timber spokes.
  layer='turbine';stage='final';cyl(0,0,0,.17,.17,.47,woodDark,12,Math.PI/2);emit(new T.TorusGeometry(.88,.087,8,28),woodLight);for(let i=0;i<9;i++){let a=i*2*Math.PI/9;box(.47*Math.cos(a),.47*Math.sin(a),0,.91,.09,.30,wood,0,0,a);box(.87*Math.cos(a),.87*Math.sin(a),0,.17,.28,.39,woodDark,0,0,a)}
  layer='district';stage='service';for(let s of [-1,1]){box(-9.64+s*.67,1.04,-1.28,.20,2.11,.22,woodDark);box(-9.64+s*.67,.05,-1.28,.50,.24,.51,stone)}box(-9.64,1.07,-1.28,1.55,.15,.22,wood);
  doors(woodDark,wood,stoneLight);
  layer='signal';stage='final';for(let s of [-1,1]){for(let j=0;j<3;j++){let x=s*(4.05+j*1.26);box(x,4.40,4.70,.43,.69,.43,0xe0b58b);box(x,4.74,4.70,.56,.11,.54,woodDark);box(x,4.07,4.70,.56,.10,.54,woodDark);for(let t of [-1,1])box(x+t*.22,4.40,4.70,.04,.65,.44,woodDark)}for(let j=0;j<4;j++){let z=4.55+j*.99;box(s*2.72,.93-(z-4.15)*.18,z,.07,.045,.20,0xe6bc8e,0,.20)}}
  layer='petals';stage='final';
  // Slow floating blossom petals carried in a shallow ornamental basin; actual geometry with a rotating surface current.
  for(let i=0;i<21;i++){let a=i*2.39996,r=.28+Math.sqrt((i+.4)/21)*1.55,x=Math.cos(a)*r,z=Math.sin(a)*r;emit(new T.IcosahedronGeometry(.095,0),petal[i%petal.length],x,0,z,0,a,0,1.6,.18,.78,.05)}
  for(let r of [.43,.76,1.15])emit(new T.TorusGeometry(r,.018,5,32),0x719e9e,0,-.018,0,Math.PI/2);
  // Convert 11-float streams into editable named mesh groups, with stable material count.
  const meshes={};
  for(let [name,arrays] of Object.entries(layers)){let count=arrays.reduce((a,b)=>a+b.length/11,0),p=new Float32Array(count*3),n=p.slice(),c=p.slice(),uv=new Float32Array(count*2);let i=0;for(let a of arrays)for(let k=0;k<a.length;k+=11,i++){p.set(a.subarray(k,k+3),i*3);n.set(a.subarray(k+3,k+6),i*3);c.set(a.subarray(k+6,k+9),i*3);uv.set(a.subarray(k+9,k+11),i*2)}let g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',new T.BufferAttribute(n,3));g.setAttribute('color',new T.BufferAttribute(c,3));g.setAttribute('uv',new T.BufferAttribute(uv,2));g.computeBoundingBox();g.computeBoundingSphere();let m=new T.Mesh(g,name==='signal'?lightmat:mat);m.name=name;m.castShadow=name!=='signal';m.receiveShadow=true;meshes[name]=m;root.add(m)}
  meshes.turbine.position.set(...SAKURA_HOME.turbinePivot);meshes.petals.position.set(9.62,terrain(9.62,8.1)+.35,8.1);
  function update(now,doorOpen=0){const q=Math.max(0,Math.min(1,doorOpen));meshes.left.position.set(-3.17*q,0,-.43*Math.min(1,q*5));meshes.right.position.set(3.17*q,0,-.43*Math.min(1,q*5));meshes.turbine.rotation.z=-now*.0019;lightmat.emissiveIntensity=.16+.08*Math.sin(now*.0018);}
  update(0,0);return {root,meshes,update,assemblyRanges:ranges,meta:SAKURA_HOME,triangleCount:Object.values(meshes).reduce((a,m)=>a+m.geometry.attributes.position.count/3,0)};
}
