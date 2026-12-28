// Original terrain-native Wasteland Outpost. Dimensions in world metres, root terrain-relative.
// +Z is the original Breakwater ramp direction, Y up. No external assets required.
export const WASTELAND_HOME = Object.freeze({footprint:{x:27.8,z:22.63},maxHQ:[8.98,10.74,8.98],mouth:[0,2.192742567,3.903],rampEndZ:8.975,rootOffset:.6,doorTravel:3.17,doorHeight:3.35,doorWidth:6.2,doorAperture:{x:[-3.10,3.10],y:[1.0,4.35]},turbinePivot:[11.45,6.30,-6.75]});
export function createWastelandHQ(T,{heightAt=null,wornTexture=null}={}) {
  const root=new T.Group();root.name='Wasteland Outpost • local metres';const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.98,metalness:.025,map:wornTexture??null,side:T.DoubleSide});
  const lightmat=new T.MeshStandardMaterial({vertexColors:true,roughness:.85,metalness:0,emissive:0xd29b33,emissiveIntensity:.18,side:T.DoubleSide});
  const layers={district:[],hq:[],left:[],right:[],turbine:[],signal:[]};let layer='hq';
  let seed=701338;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};const rand=(a,b)=>a+(b-a)*rnd();
  const color=hex=>new T.Color(hex);
  const obj=new T.Object3D(),normalM=new T.Matrix3(),vv=new T.Vector3(),nn=new T.Vector3();
  // Bake primitives to draw-call-efficient groups with directional UV, per-panel and face wear.
  function emit(g,base,x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1,wear=.14){
    obj.position.set(x,y,z);obj.rotation.set(rx,ry,rz);obj.scale.set(sx,sy,sz);obj.updateMatrix();normalM.getNormalMatrix(obj.matrix);
    const p=g.attributes.position,n=g.attributes.normal,idx=g.index?.array, count=idx?idx.length:p.count; const a=new Float32Array(count*11),c=color(base);let k=0;
    for(let i=0;i<count;i+=3){const tone=rand(1-wear,1+wear),soil=rand(0,.06);for(let j=0;j<3;j++){const q=idx?idx[i+j]:i+j;vv.fromBufferAttribute(p,q).applyMatrix4(obj.matrix);nn.fromBufferAttribute(n,q).applyMatrix3(normalM).normalize();let f=tone*rand(.95,1.05),dust=.06*Math.max(0,1-vv.y*.7);a[k++]=vv.x;a[k++]=vv.y;a[k++]=vv.z;a[k++]=nn.x;a[k++]=nn.y;a[k++]=nn.z;a[k++]=c.r*f+soil*.52+dust;a[k++]=c.g*f+soil*.41+dust*.7;a[k++]=c.b*f+soil*.27+dust*.35;
      let ax=Math.abs(nn.x),ay=Math.abs(nn.y),az=Math.abs(nn.z);a[k++]=(ax>az&&ax>ay?vv.z:vv.x)*.29;a[k++]=(ay>ax&&ay>az?vv.z:vv.y)*.29;}}
    layers[layer].push(a);g.dispose();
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
  layer='district';
  // Patchy hardstand, muddy vehicle paths and separate slabs. Central dark footprint does not mask map.
  slab(0,-1.8,10.2,7.8,0x6f6857,null,32,.08,.22);
  slab(-10.45,-4.85,2.95,4.2,0x82755f,null,15,.15);
  slab(10.0,-3.6,2.95,4.6,0x726f5e,null,18,.17);
  slab(-9.55,5.5,3.55,3.3,0x8b8069,null,14,.17);
  slab(9.85,5.9,3.35,3.45,0x85745d,null,13,.18);
  slab(0,8.8,3.7,2.15,0x756d5d,null,14,.10);
  // Fragmented wall/road slabs at shallow ground height. Receding irregular edges.
  for(let i=0;i<43;i++){let s=rnd()<.5?-1:1,x=s*rand(9,12.7),z=rand(-9,9.2);if(Math.abs(x-11.45)<1.0&&Math.abs(z+6.75)<1.1)continue;slab(x,z,rand(.28,1.1),rand(.26,.57),[0x786d5d,0x626459,0x958773][i%3],null,7,.22)}
  // Fence posts and overlapping old repaired corrugated panels. Gap at main ramp.
  const front=[[-12.85,9.2],[-10.75,10.1],[-8.3,10.35],[-5.3,9.9]],back=[[-12.35,-8.9],[-10.35,-10.4],[-6.9,-10.48],[-3.6,-10.7],[.15,-10.4],[3.4,-10.5],[7.2,-10.3],[10.55,-9.8],[12.65,-8.25]];
  function fence(points){for(let i=0;i<points.length;i++){let [x,z]=points[i],y=terrain(x,z);cyl(x,y+.10,z,.14,.24,.45,0x777163,7);beam([x,y-.11,z],[x+rand(-.09,.09),y+1.7,z+rand(-.08,.08)],.08,0x514a3b);beam([x,y+.28,z],[x+.28,y+1.25,z+.18],.045,0x8c6947);
      if(i===0)continue;let [X,Z]=points[i-1],Y=terrain(X,Z),len=Math.hypot(x-X,z-Z),dx=(x-X)/len,dz=(z-Z)/len,a=Math.atan2(-dz,dx);
      [0.27,1.46].forEach(h=>beam([X,Y+h,Z],[x,y+h,z],.035,0x635d4c));
      for(let j=0;j<Math.ceil(len/.22);j++){let u=(j+.5)/Math.ceil(len/.22),xx=X+(x-X)*u,zz=Z+(z-Z)*u,yy=terrain(xx,zz),dh=rand(.54,.92);if((i+j)%17===0)continue;box(xx,yy+.48,zz,.23,dh,.035,[0x8b785d,0x7b7060,0x675b4d,0x807463][(i+j)%4],a+rand(-.06,.06),0,rand(-.07,.07),.2);if(j%3===0)box(xx,yy+.52,zz,.034,dh,.055,0x5a4d3c,a);}
      // weathered diagonal reinforcing mesh lines visible above rusty sheet.
      for(let j=0;j<5;j++){let u=j/5,v=Math.min(1,(j+1)/5);beam([X+(x-X)*u,Y+1.05,Z+(z-Z)*u],[X+(x-X)*v,y+1.42,Z+(z-Z)*v],.015,0x62584a);beam([X+(x-X)*u,Y+1.42,Z+(z-Z)*u],[X+(x-X)*v,y+1.05,Z+(z-Z)*v],.015,0x62584a);}
  }}
  fence(front);fence(front.map(p=>[-p[0],p[1]]));fence(back);
  for(let side of [-1,1])fence([[side*12.85,-8.25],[side*13.35,-5.2],[side*12.91,-1.5],[side*13.3,1.85],[side*12.92,5.6],[side*12.85,9.2]]);
  // Sandbags with bulged octagonal form, seams and overlapping irregular rows.
  function bag(x,y,z,ang){let g=new T.SphereGeometry(.5,9,5);emit(g,[0x938668,0xa38e68,0x81775e][Math.floor(rnd()*3)],x,y,z,0,ang,rand(-.09,.09),1.06,.32,.52,.16);box(x,y+.127,z,.69,.02,.025,0x776a51,ang)}
  for(let s of [-1,1]) for(let i=0;i<5;i++){let x=s*(4.88+i*.83),z=9.35-.16*i,y=terrain(x,z)+.17;bag(x,y,z,rand(-.10,.10));if(i<4)bag(s*(5.22+i*.83),y+.25,z+.05,.08*s);if(i<2)bag(s*(5.65+i*.85),y+.50,z+.06,-.05*s)}
  // Assorted crates: weathered boards, metal bands, hinges/handles, no simple cube placeholders.
  function crate(x,z,w,d,h,a=0,y=terrain(x,z)+.05){
    box(x,y+h/2,z,w,h,d,0x756349,a);
    let co=Math.cos(a),si=Math.sin(a);const pos=(xx,zz)=>[x+co*xx+si*zz,z-si*xx+co*zz];
    for(let z0 of [-d/2-.012,d/2+.012])for(let j=0;j<4;j++){let [X,Z]=pos(0,z0);box(X,y+h*(j+.5)/4,Z,w-.02,h/4-.023,.035,[0x9b7b52,0x8e714b,0x775d42,0x95734e][j],a)}
    for(let x0 of [-w*.38,w*.38]){let [X,Z]=pos(x0,-d*.51),[X2,Z2]=pos(x0,d*.51);box(X,y+h/2,Z,.075,h+.035,.05,0x52524a,a);box(X2,y+h/2,Z2,.075,h+.035,.05,0x52524a,a);let [U,V]=pos(x0,0);box(U,y+h+.02,V,.075,.035,d,0x494b42,a);}
    let [X,Z]=pos(0,d*.53);box(X,y+h*.62,Z,.28,.05,.085,0x4b4436,a);
  }
  crate(-11.0,5.4,1.24,.89,.78,.16);crate(-11.05,6.4,1.15,.92,.62,-.08);crate(-11.0,5.4,.89,.72,.54,-.08,terrain(-11,5.4)+.87);crate(-10.1,7.2,.8,.64,.5,.19);crate(10.45,5.55,1.25,.96,.73,-.06);crate(11.67,5.94,.90,.76,.57,.15);
  // Interior sandbag barricades, clearly visible from overhead; broken stacked rows leave entrance gap.
  for(let s of [-1,1])for(let i=0;i<5;i++){let x=s*(5.15+i*.65),z=8.05+.13*i,y=terrain(x,z)+.19;bag(x,y,z,.10*s);if(i<4)bag(x+s*.33,y+.24,z,.08*s);if(i<3)bag(x+s*.65,y+.49,z,-.04*s)}
  // A scuffed storage shed on left, patched sloped corrugated metal and windows.
  const shedX=-10.80,shedZ=-5.2,gy=terrain(shedX,shedZ);
  box(shedX,gy+1.0,shedZ,2.35,2,3.6,0x716751);for(let j=0;j<12;j++)box(shedX,gy+1.06,shedZ-1.72+j*.30,2.41,.57,.265,0x887760,0,0,.018*Math.sin(j),.20);
  for(let j=0;j<15;j++){let z=shedZ-1.87+j*.25;box(shedX,gy+2.18,z,2.76,.105,.275,0x796a55,0,0,.18,.18);}
  box(shedX,gy+1.09,shedZ+1.84,1.08,1.9,.07,0x49493f);for(let i=0;i<7;i++)box(shedX,gy+.25+i*.235,shedZ+1.90,1.01,.06,.04,0x6e6552);
  box(shedX+.86,gy+1.32,shedZ+1.85,.35,.54,.08,0x333d3b);box(shedX+.86,gy+1.33,shedZ+1.92,.045,.54,.04,0x8a7b5a);
  // Utility transformer / rain tanks on east, integrated through cable ducts.
  let tx=10.55,tz=-2.1,ty=terrain(tx,tz);box(tx,ty+.85,tz,1.7,1.7,1.6,0x585a48);for(let j=0;j<9;j++) box(tx,ty+.37+j*.145,tz+.84,1.52,.06,.105,0x393f38);box(tx,ty+1.77,tz,1.92,.16,1.79,0x81715a);
  for(let j=0;j<3;j++){cyl(tx-.52+j*.52,ty+2.06,tz,.13,.14,.44,0x81766a,9);for(let q=0;q<4;q++)cyl(tx-.52+j*.52,ty+1.91+q*.11,tz,.19,.19,.055,0x575a4a,10)}
  beam([tx-.08,ty+.18,tz-1],[8.25,terrain(8.25,-3.5)+.12,-3.5],.073,0x424037);beam([8.25,terrain(8.25,-3.5)+.12,-3.5],[7.1,terrain(7.1,-3.9)+.14,-3.9],.073,0x4b4637);
  for(let i=0;i<3;i++){let x=11.11+i*.59,z=1.3+rand(-.09,.09),y=terrain(x,z);cyl(x,y+.59,z,.30,.30,1.04,[0x656651,0x876f4e,0x575d56][i],12);[.23,.46,.91].forEach(h=>cyl(x,y+h,z,.323,.323,.055,0x45463d,12));cyl(x,y+1.13,z,.07,.07,.07,0x433e32,9)}
  // Small wind turbine with visibly patched blade assembly.
  let wx=11.45,wz=-6.75,wy=terrain(wx,wz),hubY=6.30;
  slab(wx,wz,.76,.76,0x777064,null,11,.11);cyl(wx,wy+.25,wz,.29,.42,.58,0x696653,10);cyl(wx,(wy+hubY-.3)/2,wz,.12,.25,hubY-.3-wy,0x88836e,12);box(wx,hubY,wz-.25,.48,.46,.80,0x6d6d5e);
  beam([wx+.5,wy+.16,wz+.41],[wx+.14,wy+2.1,wz],.05,0x625e50);beam([wx-.5,wy+.16,wz+.40],[wx-.14,wy+2.1,wz],.05,0x625e50);
  layer='turbine';cyl(0,0,0,.24,.24,.32,0x807762,12,Math.PI/2);
  for(let i=0;i<3;i++){let a=i*2*Math.PI/3,pts=[[.14,.03],[.43,.16],[1.96,.43],[2.14,.26],[1.76,-.06],[.31,-.08]];let rot=(x,y,z)=>[x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a),z+.12];let p=[];for(let j=1;j<pts.length-1;j++)p.push(...rot(...pts[0],.035),...rot(...pts[j],.035),...rot(...pts[j+1],.035),...rot(...pts[0],-.035),...rot(...pts[j+1],-.035),...rot(...pts[j],-.035));meshTri(p,0x8d8b7b);beam(rot(.14,0,.03),rot(1.80,.17,.03),.035,0x6f6d5f,6)}
  // HQ — massive reclaimed vault with real arch-shaped shell and supported entrance.
  layer='hq';const vaultW=5.72,zBack=-7.85,zFront=3.88;
  const arch=(theta)=>[vaultW*Math.cos(theta),3.5+4.65*Math.sin(theta)];
  // Dense modular concrete and corrugated shell segments form a single inhabitable chamber.
  for(let i=0;i<18;i++){const a=Math.PI*i/18,b=Math.PI*(i+1)/18,[x,y]=arch(a),[X,Y]=arch(b);for(let j=0;j<11;j++){
    let zz=zBack+(zFront-zBack)*j/11,ZZ=zBack+(zFront-zBack)*(j+1)/11;const gap=.015,ca=(a+b)/2;let col=[0x726d5c,0x77705f,0x6e6a5b,0x786c58,0x656456,0x746e5d][Math.floor(rnd()*6)];let lip=.08+rand(0,.025);meshTri([x,y,zz+gap,X,Y,zz+gap,X,Y,ZZ-gap,x,y,zz+gap,X,Y,ZZ-gap,x,y,ZZ-gap],col);
    // Deep pressed-channel seams on repaired shell. Continuous longitudinal lines, not checkerboard.
    if(j%2===0){let v=.33,theta=a+(b-a)*v,xx=(vaultW+.025)*Math.cos(theta),yy=3.5+(4.65+.025)*Math.sin(theta);beam([xx,yy,zz+gap],[xx,yy,ZZ-gap],.023,0x5c584a,6);}
    // Thin seam and stiffeners. Not glossy outlines: old oxidised narrow tracks.
    if(i%3===0)beam([x+Math.cos(ca)*lip,y+Math.sin(ca)*lip,zz],[x+Math.cos(ca)*lip,y+Math.sin(ca)*lip,ZZ],.037,0x4f5046,6)
    if((i+j)%13===0){let mx=(x+X)/2,my=(y+Y)/2;box(mx+Math.cos(ca)*.11,my+Math.sin(ca)*.11,(zz+ZZ)/2,.29,.055,.56,0x947250,0,0,ca-Math.PI/2,.23);}
  }}
  // Arch ribs at intervals and outer corner supports.
  for(let z of [zBack, -5.5,-2.4,.8,zFront]){for(let i=0;i<18;i++){let a=i*Math.PI/18,b=(i+1)*Math.PI/18,[x,y]=arch(a),[X,Y]=arch(b);beam([x,y,z],[X,Y,z],.14,0x514f43,7)}}
  for(let s of [-1,1]){let xx=s*(vaultW-.02);box(xx,1.86,(zBack+zFront)/2,.64,3.72,zFront-zBack,0x756e5e);for(let i=0;i<5;i++){let z=zBack+.9+i*2.52;box(xx+s*.28,1.72,z,.62,3.42,.66,0x686456);box(xx+s*.34,.25,z,.92,.38,.92,0x7c7464);box(xx+s*.45,3.24,z,.6,.29,.82,0x8f856f)}}
  box(0,.55,-1.86,10.7,.86,11.65,0x777062); // submerged foundation, no rigid full perimeter slab
  // Recessed opening, front masonry arch triangulated with intact support walls; keep aperture clear.
  for(let s of [-1,1]){box(s*4.46,2.16,3.90,2.68,4.32,.50,0x756c59);box(s*3.27,2.65,4.13,.34,3.30,.50,0x45463c);box(s*3.51,2.62,4.34,.11,3.37,.14,0x9a7a50);box(s*4.64,1.35,4.18,1.49,.94,.18,0x333b35);for(let j=0;j<8;j++)box(s*4.64,1.02+j*.10,4.30,1.42,.041,.095,0x737163)}
  box(0,4.49,3.94,6.26,.28,.94,0x474a42);
  // Front arched face, from y4.65 upwards, avoiding gap in roof-front closure.
  for(let i=0;i<24;i++){let a=i*Math.PI/24,b=(i+1)*Math.PI/24,[x,y]=arch(a),[X,Y]=arch(b),lowx=Math.abs(x)<3.12?4.63:3.49,lowX=Math.abs(X)<3.12?4.63:3.49; if(y>lowx&&Y>lowX)meshTri([x,lowx,zFront+.055,X,lowX,zFront+.055,X,Y,zFront+.055,x,lowx,zFront+.055,X,Y,zFront+.055,x,y,zFront+.055],[0x776d5c,0x7e7562,0x6c6656][i%3]);}
  // Reclaimed roof strip and high utility stack / intake filters.
  for(let s of [-1,1]){
    let x=s*6.91,z=-4.8;box(x,1.30,z,2.40,2.65,3.45,0x696759);box(x,2.69,z,2.68,.18,3.76,0x7f725c);
    for(let j=0;j<9;j++)box(x,1.35,z+1.75,.24,1.73,.10,0x42473e,0,0,0,.11),z+=.22; // independent fin edges below upper service deck
    let cx=s*6.94,cz=-4.52;for(let j=0;j<10;j++)box(cx-1.1+j*.245,2.83,cz,0.062,.085,3.55,0x53564b);
    cyl(cx,4.21,cz-1.13,.41,.54,3.10,0x666555,12);[3.1,4.0,5.5].forEach(h=>cyl(cx,h,cz-1.13,.57,.57,.16,0x45463b,12));cyl(cx,5.77,cz-1.13,.51,.63,.25,0x5d6053,12);
    beam([s*6.88,2.88,-4],[s*5.33,3.36,-4],.19,0x575447);beam([s*6.88,3.12,-3.40],[s*5.29,3.62,-3.4],.12,0x94704c);
    // Structural gashes / material patches on side supports and concrete foundation
    for(let j=0;j<9;j++){let zz=rand(-6.2,3.0),yy=rand(.28,3.3);box(s*5.95,yy,zz,.026,rand(.16,.5),rand(.11,.45),[0x746755,0x544f43,0x97714d,0x626052][j%4],0,rand(-.35,.35),0,.26);}
  }
  // Weathered reclaimed badge, inset rust streaks and cyan indicator bank: subdued human-owned identity.
  for(let s of [-1,1]){for(let i=0;i<5;i++){let x=s*(3.73+i*.36);box(x,3.63,4.21,.18,.13,.03,0x5a5548);box(x,3.64,4.24,.10,.065,.025,0x5f8c8a,0,0,0,.06)}
  box(s*4.9,2.46,4.2,.77,1.11,.05,0x88785c);for(let j=0;j<7;j++)box(s*4.9,2.0+j*.145,4.25,.70,.034,.026,0x584d3f);
  }
  box(0,4.81,4.06,1.72,.38,.10,0x635f4e);for(let i=0;i<9;i++)box(-.69+i*.175,4.81,4.13,.10,.16,.035,i===4?0x657b75:0x9d926f);
  // Back wall with polygon arch and dark vent bands.
  box(0,1.82,zBack,11.42,3.64,.37,0x77705e);
  for(let i=0;i<24;i++){let a=i*Math.PI/24,b=(i+1)*Math.PI/24,[x,y]=arch(a),[X,Y]=arch(b);meshTri([x,3.48,zBack-.19,X,3.48,zBack-.19,X,Y,zBack-.19,x,3.48,zBack-.19,X,Y,zBack-.19,x,y,zBack-.19],0x706958);}
  for(let s of [-1,1]){box(s*2.73,2.06,zBack-.24,2.1,1.38,.1,0x41483c);for(let i=0;i<9;i++)box(s*2.73,1.45+i*.14,zBack-.32,2.02,.055,.1,0x6d6a5b)}
  // Central rooftop analogue comms mast (non-glossary, no polished globe). Weathered rotating
  // beacon is subtle; highest item remains below approved 10.74m.
  const cz=-1.9;cyl(0,8.15,cz,.55,.75,.32,0x7a715e,12);cyl(0,8.92,cz,.105,.17,1.38,0x605c4f,9);
  for(let i=0;i<3;i++){let a=i*2*Math.PI/3;beam([0,8.70,cz],[Math.cos(a)*.56,8.17,cz+Math.sin(a)*.56],.042,0x8b795d);beam([0,9.0,cz],[Math.cos(a)*.92,9.0,cz+Math.sin(a)*.92],.032,0x656454)}
  cyl(0,9.73,cz,.11,.11,.37,0x71694f,8);layer='signal';cyl(0,9.98,cz,.13,.13,.14,0xa47e35,9);layer='hq';
  // Hazard strips are subdued tactile plates along doorway, not an arrow ramp.
  const z0=4.15,z1=8.975,y0=1.0,y1=.11;meshTri([-2.88,y0,z0,2.88,y0,z0,2.88,y1,z1,-2.88,y0,z0,2.88,y1,z1,-2.88,y1,z1],0x726b5b);
  meshTri([-2.88,y0,z0,-2.88,y1,z1,-2.88,0,z1,-2.88,y0,z0,-2.88,0,z1,-2.88,0,z0,2.88,y0,z0,2.88,0,z0,2.88,0,z1,2.88,y0,z0,2.88,0,z1,2.88,y1,z1],0x686354);
  for(let j=0;j<12;j++){let t=j/12,z=z0+(z1-z0)*t,y=y0+(y1-y0)*t;box(0,y+.025,z,5.45,.042,.09,0x4d4d44,0,.18)}
  for(let s of [-1,1]){beam([s*2.83,1.09,z0],[s*2.83,.20,z1-.02],.055,0x82765c,7);for(let j=0;j<4;j++){let t=.09+j*.24,z=z0+(z1-z0)*t,y=y0+(y1-y0)*t;layer='signal';box(s*2.74,y+.05,z,.09,.05,.20,0xc79e53,0,.18,0,.08);layer='hq'}}
  // Authentic paired blast doors with corrugation, hinges, weathered reinforcement. Clear aperture 
  // matches original ship route. These groups are animated independently at the world root.
  for(let sign of [-1,1]){layer=sign<0?'left':'right';let cx=sign*1.55;
    box(cx,2.675,4.06,3.10,3.35,.32,0x52574c,0,0,0,.18);
    for(let j=0;j<8;j++){let x=sign*(.22+j*.38);box(x,2.67,4.25,.22,3.22,.12,[0x706a59,0x7b705c,0x5f6051,0x85765e][j%4],0,0,0,.19)}
    for(let y of [1.16,2.70,4.18])box(cx,y,4.38,3.04,.15,.15,0x4d4f46);
    for(let j=0;j<8;j++){let x=sign*(.22+j*.38);for(let y of [1.18,4.17])cyl(x,y,4.47,.038,.038,.06,0x82725a,6,Math.PI/2)}
    beam([sign*.20,1.39,4.44],[sign*2.94,3.99,4.44],.055,0x796f5a,7);
    box(sign*.12,2.66,4.42,.14,1.0,.22,0x766447);
  }
  // A dark interior chamber floor/ramp junction and ceiling structure preserve actual ship path.
  layer='hq';box(0,.80,-2.0,6.21,.37,11.6,0x4a4d43);for(let j=0;j<7;j++)box(0,.999,-6.3+j*1.52,6.18,.019,.08,0x737363);
  for(let s of [-1,1]){layer='signal';box(s*3.40,4.32,4.33,.26,.13,.11,0xb89b65);layer='hq';box(s*3.41,4.46,4.25,.32,.11,.25,0x686353)}
  // Convert 11-float streams into editable named mesh groups, with stable material count.
  const meshes={};
  for(let [name,arrays] of Object.entries(layers)){let count=arrays.reduce((a,b)=>a+b.length/11,0),p=new Float32Array(count*3),n=p.slice(),c=p.slice(),uv=new Float32Array(count*2);let i=0;for(let a of arrays)for(let k=0;k<a.length;k+=11,i++){p.set(a.subarray(k,k+3),i*3);n.set(a.subarray(k+3,k+6),i*3);c.set(a.subarray(k+6,k+9),i*3);uv.set(a.subarray(k+9,k+11),i*2)}let g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',new T.BufferAttribute(n,3));g.setAttribute('color',new T.BufferAttribute(c,3));g.setAttribute('uv',new T.BufferAttribute(uv,2));g.computeBoundingBox();g.computeBoundingSphere();let m=new T.Mesh(g,name==='signal'?lightmat:mat);m.name=name;m.castShadow=name!=='signal';m.receiveShadow=true;meshes[name]=m;root.add(m)}
  meshes.turbine.position.set(...WASTELAND_HOME.turbinePivot);
  function update(now,doorOpen=0){const q=Math.max(0,Math.min(1,doorOpen));meshes.left.position.set(-3.17*q,0,-.43*Math.min(1,q*5));meshes.right.position.set(3.17*q,0,-.43*Math.min(1,q*5));meshes.turbine.rotation.z=-now*.0014;lightmat.emissiveIntensity=.16+.08*Math.sin(now*.0018);}
  update(0,0);return {root,meshes,update,meta:WASTELAND_HOME,triangleCount:Object.values(meshes).reduce((a,m)=>a+m.geometry.attributes.position.count/3,0)};
}
