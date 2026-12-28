
// Shared native procedural builder for two individually authored districts. Metres, Y up, +Z flight.
// Complete build stage ranges retain exact vertex order, no object duplication on replay.
export function builder(T,{name,seed0,heightAt=null,wornTexture=null,patinaTexture=null,emissive=0xd29b33}={}){
  const root=new T.Group();root.name=name+' • local metres';const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.92,metalness:.04,map:patinaTexture??wornTexture??null,side:T.DoubleSide});
  const lightmat=new T.MeshStandardMaterial({vertexColors:true,roughness:.85,metalness:0,emissive,emissiveIntensity:.18,side:T.DoubleSide});
  const layers={district:[],hq:[],left:[],right:[],turbine:[],signal:[],extra:[]};let layer='hq',stage='base',ranges={};
  let seed=seed0;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};const rand=(a,b)=>a+(b-a)*rnd();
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
  function group(name,step){if(!layers[name])throw Error('unknown geometry layer '+name);layer=name;if(step)stage=step;}
  // Grounded irregular worn slabs, recessed rubble/foundation edge; not a square district base.
  function slab(cx,cz,rx,rz,c,yTop,segments=12,jitter=.11,bottomDepth=.30,angle=0) {
    const rim=[],base=[];for(let i=0;i<segments;i++){let t=i/segments*Math.PI*2,r=rand(1-jitter,1+jitter);let x=cx+Math.cos(t)*rx*r,z=cz+Math.sin(t)*rz*r;let y=yTop==null?terrain(x,z)+rand(.025,.07):yTop;rim.push([x,y,z]);base.push([x,Math.min(y-bottomDepth,terrain(x,z)-.11),z])}const middle=[cx,yTop??terrain(cx,cz)+.055,cz],p=[];for(let i=0;i<segments;i++){const j=(i+1)%segments;p.push(...middle,...rim[j],...rim[i],...rim[i],...rim[j],...base[j],...rim[i],...base[j],...base[i])}meshTri(p,c)
  }



  function polyPrism(bottom,top,y0,y1,c,topCap=true,bottomCap=true){
    const p=[],n=bottom.length;let mid=ring=>[ring.reduce((s,v)=>s+v[0],0)/n,ring.reduce((s,v)=>s+v[1],0)/n],b=mid(bottom),t=mid(top);
    for(let i=0;i<n;i++){let j=(i+1)%n,A=bottom[i],B=bottom[j],C=top[j],D=top[i];p.push(A[0],y0,A[1],B[0],y0,B[1],C[0],y1,C[1],A[0],y0,A[1],C[0],y1,C[1],D[0],y1,D[1]);if(topCap)p.push(t[0],y1,t[1],D[0],y1,D[1],C[0],y1,C[1]);if(bottomCap)p.push(b[0],y0,b[1],B[0],y0,B[1],A[0],y0,A[1]);}meshTri(p,c)
  }
  function chamfer(cx,cz,w,d,r){return [[cx-w/2+r,cz-d/2],[cx+w/2-r,cz-d/2],[cx+w/2,cz-d/2+r],[cx+w/2,cz+d/2-r],[cx+w/2-r,cz+d/2],[cx-w/2+r,cz+d/2],[cx-w/2,cz+d/2-r],[cx-w/2,cz-d/2+r]]}
  function block(cx,cz,bw,bd,tw,td,y0,y1,c,r=.55){polyPrism(chamfer(cx,cz,bw,bd,r),chamfer(cx,cz,tw,td,r*.8),y0,y1,c)}
  function pipe(points,r,c,flange=0x62584b){for(let i=1;i<points.length;i++){beam(points[i-1],points[i],r,c,12);if(i<points.length-1)emit(new T.SphereGeometry(r,12,7),c,...points[i]);const A=new T.Vector3(...points[i-1]),B=new T.Vector3(...points[i]),v=B.clone().sub(A),len=v.length();if(len>.45){let e=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.clone().normalize()));for(let d=.32;d<len-.13;d+=1.25){let P=A.clone().addScaledVector(v,d/len);emit(new T.CylinderGeometry(r*1.21,r*1.21,.095,12),flange,P.x,P.y,P.z,e.x,e.y,e.z);}}}}
  function panel(x,y,z,w,h,c,trim=0x62584b){box(x,y,z,w,h,.075,c,0,0,0,.075);box(x,y-h/2+.055,z+.06,w,.075,.06,trim);box(x,y+h/2-.055,z+.06,w,.075,.06,trim);for(let xx of [x-w/2+.12,x+w/2-.12])for(let yy of [y-h/2+.12,y+h/2-.12])cyl(xx,yy,z+.065,.035,.035,.045,trim,7,Math.PI/2);}
  function vent(x,y,z,w,h,c=0x3b403a,trim=0x756e5d){box(x,y,z,w,h,.10,c);for(let j=0;j<Math.floor(h/.13);j++)box(x,y-h/2+.10+j*.13,z+.13,w-.09,.057,.13,trim,0,.23);box(x-w/2-.055,y,z+.14,.105,h,.13,c);box(x+w/2+.055,y,z+.14,.105,h,.13,c)}
  function ramp(c,trim,ochre){const z0=4.15,z1=8.975,y0=1.0,y1=.11;meshTri([-2.88,y0,z0,2.88,y0,z0,2.88,y1,z1,-2.88,y0,z0,2.88,y1,z1,-2.88,y1,z1],c);meshTri([-2.88,y0,z0,-2.88,y1,z1,-2.88,0,z1,-2.88,y0,z0,-2.88,0,z1,-2.88,0,z0,2.88,y0,z0,2.88,0,z0,2.88,0,z1,2.88,y0,z0,2.88,0,z1,2.88,y1,z1],trim);for(let j=0;j<11;j++){let t=j/11,z=z0+(z1-z0)*t,y=y0+(y1-y0)*t;box(0,y+.025,z,5.55,.045,.085,trim,0,.18);for(let s of [-1,1])box(s*2.79,y+.055,z,.12,.06,.31,j%2?ochre:trim,0,.18);}for(let s of [-1,1])beam([s*2.88,1.06,z0],[s*2.88,.17,z1-.02],.05,trim,8);}
  function doors(paint,steel,weather,tint){for(let sign of [-1,1]){group(sign<0?'left':'right','final');let cx=sign*1.55;box(cx,2.675,4.06,3.10,3.35,.32,steel);for(let j=0;j<5;j++){let yy=1.31+j*.67;box(cx,yy,4.24,2.99,.59,.16,j===4?paint:weather);box(cx,yy-.29,4.34,2.99,.06,.085,steel);for(let s of [-1,1])cyl(cx+s*1.36,yy,4.37,.035,.035,.047,tint,8,Math.PI/2);}for(let x of [sign*.14,sign*2.97])box(x,2.66,4.38,.16,3.29,.16,steel);box(cx,3.98,4.40,2.84,.17,.07,paint);box(sign*.17,2.69,4.43,.19,.88,.18,tint);}}
  function doorLights(color){group('signal','final');for(let s of [-1,1]){for(let j=0;j<4;j++)box(s*3.14,1.47+j*.73,4.38,.08,.23,.055,color);box(s*1.95,4.33,4.53,1.34,.085,.08,color);for(let j=0;j<4;j++){let t=.10+j*.23,z=4.15+(8.975-4.15)*t,y=1+(.11-1)*t;box(s*2.72,y+.06,z,.075,.04,.21,color,0,.18,0,.035);}}}
  function finish(meta,animate){
  // Convert 11-float streams into editable named mesh groups, with stable material count.
  const meshes={};
  for(let [name,arrays] of Object.entries(layers)){if(!arrays.length)continue;let count=arrays.reduce((a,b)=>a+b.length/11,0),p=new Float32Array(count*3),n=p.slice(),c=p.slice(),uv=new Float32Array(count*2);let i=0;for(let a of arrays)for(let k=0;k<a.length;k+=11,i++){p.set(a.subarray(k,k+3),i*3);n.set(a.subarray(k+3,k+6),i*3);c.set(a.subarray(k+6,k+9),i*3);uv.set(a.subarray(k+9,k+11),i*2)}let g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',new T.BufferAttribute(n,3));g.setAttribute('color',new T.BufferAttribute(c,3));g.setAttribute('uv',new T.BufferAttribute(uv,2));g.computeBoundingBox();g.computeBoundingSphere();let m=new T.Mesh(g,name==='signal'?lightmat:mat);m.name=name;m.castShadow=name!=='signal';m.receiveShadow=true;meshes[name]=m;root.add(m)}

    for(let [key,p] of Object.entries(meta.movingPivots||{}))meshes[key]?.position.set(...p);
    function update(now,door=0){let q=Math.max(0,Math.min(1,door));meshes.left.position.set(-3.17*q,0,-.43*Math.min(1,q*5));meshes.right.position.set(3.17*q,0,-.43*Math.min(1,q*5));animate?.(meshes,now);lightmat.emissiveIntensity=.16+.07*Math.sin(now*.0018);}
    update(0,0);return {root,meshes,update,assemblyRanges:ranges,meta,triangleCount:Object.values(meshes).reduce((n,m)=>n+m.geometry.attributes.position.count/3,0)};
  }
  return {group,box,cyl,beam,emit,meshTri,slab,polyPrism,chamfer,block,pipe,panel,vent,ramp,doors,doorLights,finish,rnd,rand,terrain};
}
