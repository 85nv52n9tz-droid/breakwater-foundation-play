// Original terrain-native Jade Seasonal District. Dimensions in world metres, root terrain-relative.
// +Z is the original Breakwater ramp direction, Y up. No external assets required.
export const JADE_HOME = Object.freeze({footprint:{x:28,z:36},maxHQ:[8.98,12.46,11.0],mouth:[0,2.192742567,3.903],rampEndZ:8.975,rootOffset:.6,doorTravel:3.17,doorHeight:3.35,doorWidth:6.2,doorAperture:{x:[-3.10,3.10],y:[1.0,4.35]},turbinePivot:[-9.82, 1.0, 2.54]});
export function createJadeHQ(T,{heightAt=null,wornTexture=null,patinaTexture=null}={}) {
  const root=new T.Group();root.name='Jade Seasonal District • local metres';const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.92,metalness:.04,map:patinaTexture??wornTexture??null,side:T.DoubleSide});
  const lightmat=new T.MeshStandardMaterial({vertexColors:true,roughness:.85,metalness:0,emissive:0xd29b33,emissiveIntensity:.18,side:T.DoubleSide});
  const layers={district:[],hq:[],left:[],right:[],turbine:[],signal:[]};let layer='hq',stage='base',ranges={};
  let seed=5617812;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};const rand=(a,b)=>a+(b-a)*rnd();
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
  const stone=0x8c8b76,darkStone=0x656b59,stoneLight=0xa2a08a,jade=0x557f69,jadeDark=0x365d4d,jadeLight=0x83a68b,wood=0x5f4936,red=0xa23c29,gold=0xb18a4e,glass=0x344843,water=0x54847c;
  layer='district';stage='base';slab(0,-2,10.8,11.4,stone,null,36,.04,.30);slab(0,11.5,4.0,4.9,stone,null,20,.07,.25);
  for(let s of [-1,1]){slab(s*9.4,-4.5,3.76,10.3,darkStone,null,27,.04,.25);slab(s*9.3,8.7,3.7,6.0,stone,null,24,.04,.25);paving(s*9.6,10.7,5.8,6.3,5,6,[stone,stoneLight,darkStone]);}
  layer='hq';solid(0,-3.25,15.2,14.4,14.8,13.9,-.5,.95,darkStone,.62);box(0,.80,-2.0,6.65,.30,11.5,darkStone);ramp(darkStone,jadeDark);
  stage='frame';for(let s of [-1,1]){
    solid(s*5.57,-2.81,4.2,13.8,4.1,13.35,.94,5.36,stone,.36);
    for(let i=0;i<6;i++){let z=-8.1+i*2.1;box(s*7.74,2.85,z,.23,3.86,1.65,jadeDark);box(s*7.88,2.85,z,.07,3.56,1.40,jade);for(let j=0;j<4;j++)box(s*7.94,1.43+j*.91,z,.06,.11,1.32,jadeLight);box(s*7.89,2.87,z-.78,.20,3.9,.12,wood);if(i%2===0)box(s*7.92,4.87,z,.15,.35,1.6,gold)}
    box(s*5.52,2.87,4.02,4.04,3.87,.25,jade);box(s*3.38,2.67,4.15,.46,3.35,.44,stoneLight);box(s*3.50,2.67,4.40,.13,3.25,.11,wood);window(s*5.44,3.12,4.18,2.65,2.65,wood,glass);box(s*5.44,1.50,4.32,2.88,.32,.20,stoneLight);
    for(let j=0;j<8;j++){let z=-8.8+j*1.67;box(s*7.72,1.24,z,.32,.41,1.3,darkStone);box(s*7.74,1.50,z,.22,.09,1.36,stoneLight)}
  }
  solid(0,-9.15,7.25,1.95,7.12,1.8,.95,5.35,stone,.2);box(0,4.56,4.08,6.81,.38,.83,wood);box(0,4.91,4.08,14.90,.40,.66,stoneLight);
  stage='roof';solid(0,-2.9,15.99,14.1,15.3,13.5,5.32,5.83,jadeDark,.64);archRoof(0,-2.88,16.60,14.70,5.91,2.31,jade,jadeDark,17);
  // Separate upper lantern hall physically rooted through the lower roof, stepped traditional roof silhouette.
  solid(0,-5.05,8.12,6.9,7.7,6.5,7.67,9.43,stone,.36);for(let s of [-1,1]){window(s*2.12,8.62,-1.74,3.3,1.05,wood,glass);box(s*3.68,8.61,-5.2,.12,1.14,4.9,jadeDark);for(let j=0;j<6;j++)box(s*3.79,8.61,-7.15+j*.78,.10,1.14,.10,wood)}
  archRoof(0,-5.05,9.25,8.2,9.48,1.23,jadeDark,jade,11);
  for(let s of [-1,1]){beam([s*3.42,5.01,4.70],[s*3.42,5.01,4.24],.15,jadeDark);box(s*5.6,5.1,4.48,3.2,.16,.5,jadeDark)}
  // Place an actual stone watercourse and stepped bridge into the outer courtyard. Short terrace and planted vessels tie bunker front and yard.
  layer='district';stage='service';
  let px=-9.8,pz=6.4,yy=terrain(px,pz)+.13;solid(px,pz,6.38,9.5,6.15,9.24,yy-.34,yy+.10,darkStone,.72);solid(px,pz,5.54,8.51,5.51,8.48,yy+.08,yy+.12,water,.70);
  for(let s of [-1,1])for(let j=0;j<7;j++){box(px+s*2.91,yy+.26,pz-3.8+j*1.26,.42,.34,1.16,stone);box(px-2.35+j*.78,yy+.24,pz+s*4.47,.70,.29,.52,stoneLight)}
  // Arch walkway clears water beneath, stone baluster rails and aged copper caps.
  for(let j=0;j<11;j++){let x=px-2.9+j*.58,y=yy+.32+.62*Math.sin(j*Math.PI/10);box(x,y,pz,.59,.17,1.72,stoneLight);if(j%2===0)for(let s of [-1,1]){box(x,y+.31,pz+s*.78,.17,.58,.17,darkStone);box(x,y+.61,pz+s*.78,.25,.12,.25,jadeDark);if(j<10)beam([x,y+.60,pz+s*.78],[x+1.16,yy+.92+.62*Math.sin((j+2)*Math.PI/10),pz+s*.78],.063,jadeDark)}}
  // Opposite recovered courtyard pavilion joined to structure by stone gallery.
  let qx=10.6,qz=-3.8;terrace(qx,qz,4.9,6.75,stone,terrain(qx,qz)+.22);for(let s of [-1,1])for(let t of [-1,1])box(qx+s*1.90,1.58,qz+t*2.7,.29,3.0,.29,wood);
  archRoof(qx,qz,5.5,7.4,3.17,1.30,jade,jadeDark,10);for(let j=0;j<5;j++){box(8.54,.69,qz-2.4+j*1.2,.19,1.31,1.05,jadeDark);box(8.47,1.41,qz-2.4+j*1.2,.29,.16,1.19,stoneLight)}
  for(let s of [-1,1]){let x=s*6.23,z=10.82,y=terrain(x,z);cyl(x,y+.39,z,.43,.32,.78,jade,10);cyl(x,y+.79,z,.46,.41,.14,stoneLight,10);for(let i=0;i<12;i++){let a=rnd()*6.28,xx=x+Math.cos(a)*rnd()*.34,zz=z+Math.sin(a)*rnd()*.34;beam([x,y+.62,z],[xx,y+1.18+rnd()*.28,zz],.022,jadeDark);emit(new T.IcosahedronGeometry(.16,0),jadeLight,xx,y+1.14+rnd()*.32,zz,0,a,0,1.0,.65,1.0)}}
  // Low weathered stone perimeter with carved jade cap, warm entry lantern columns.
  stage='barrier';for(let s of [-1,1]){wallLine([s*12.9,-13.6],[s*12.9,12.8],darkStone,jadeDark,stone);wallLine([s*12.9,-13.6],[s*8.7,-16.4],darkStone,jadeDark,stone);wallLine([s*8.7,-16.4],[0,-16.4],darkStone,jadeDark,stone);wallLine([s*12.9,12.8],[s*4.65,14.4],darkStone,jadeDark,stone)}
  for(let s of [-1,1])for(let z of [12.8,-13.6]){let x=s*11.4,y=terrain(x,z);solid(x,z,.95,.95,.63,.63,y-.08,y+.62,darkStone,.12);box(x,y+1.42,z,.22,1.98,.22,wood);box(x,y+2.54,z,.95,.16,.25,jadeDark);lantern(x+s*.33,y+1.99,z,red,gold)}
  // Actual turning water wheel, connected to upper pool channel; one motion group at pool rear.
  layer='turbine';stage='final';cyl(0,0,0,.22,.22,.48,wood,12,Math.PI/2);emit(new T.TorusGeometry(1.04,.11,8,30),jadeDark);for(let i=0;i<10;i++){let a=i*Math.PI/5;box(.62*Math.cos(a),.62*Math.sin(a),0,1.1,.12,.42,wood,0,0,a);box(.98*Math.cos(a),.98*Math.sin(a),0,.22,.34,.49,jade,0,0,a)}
  layer='district';stage='service';for(let s of [-1,1]){box(-9.82+s*.80,yy+.94,2.53,.21,1.85,.27,wood);box(-9.82+s*.80,yy+.12,2.53,.66,.33,.71,darkStone)}box(-9.82,yy+1.3,2.54,1.65,.13,.30,wood);
  doors(jadeDark,jade, gold);
  layer='signal';stage='final';for(let s of [-1,1]){for(let j=0;j<3;j++){let x=s*(3.95+j*1.35);lantern(x,4.40,4.77,red,gold);box(x,4.72,4.77,.055,.27,.055,gold)}for(let j=0;j<4;j++){let z=4.55+j*.99;box(s*2.72,.93-(z-4.15)*.18,z,.07,.045,.20,0xe8bf62,0,.20)}}
  // Convert 11-float streams into editable named mesh groups, with stable material count.
  const meshes={};
  for(let [name,arrays] of Object.entries(layers)){let count=arrays.reduce((a,b)=>a+b.length/11,0),p=new Float32Array(count*3),n=p.slice(),c=p.slice(),uv=new Float32Array(count*2);let i=0;for(let a of arrays)for(let k=0;k<a.length;k+=11,i++){p.set(a.subarray(k,k+3),i*3);n.set(a.subarray(k+3,k+6),i*3);c.set(a.subarray(k+6,k+9),i*3);uv.set(a.subarray(k+9,k+11),i*2)}let g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',new T.BufferAttribute(n,3));g.setAttribute('color',new T.BufferAttribute(c,3));g.setAttribute('uv',new T.BufferAttribute(uv,2));g.computeBoundingBox();g.computeBoundingSphere();let m=new T.Mesh(g,name==='signal'?lightmat:mat);m.name=name;m.castShadow=name!=='signal';m.receiveShadow=true;meshes[name]=m;root.add(m)}
  meshes.turbine.position.set(...JADE_HOME.turbinePivot);
  function update(now,doorOpen=0){const q=Math.max(0,Math.min(1,doorOpen));meshes.left.position.set(-3.17*q,0,-.43*Math.min(1,q*5));meshes.right.position.set(3.17*q,0,-.43*Math.min(1,q*5));meshes.turbine.rotation.z=-now*.0019;lightmat.emissiveIntensity=.16+.08*Math.sin(now*.0018);}
  update(0,0);return {root,meshes,update,assemblyRanges:ranges,meta:JADE_HOME,triangleCount:Object.values(meshes).reduce((a,m)=>a+m.geometry.attributes.position.count/3,0)};
}
