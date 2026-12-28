// Smooth native motion for the exact original Breakwater district pack.
// The 12fps export contains 2,496 coherent deforming triangles followed by
// four windmill rotors of 120 triangles each. The old exporter recomputes
// beam section frames as the rotors turn, flipping those section bases by
// 180 degrees in certain samples. Blending such triangles would collapse
// or distort blade surfaces. Instead retain the exact authored first-frame
// rotor meshes and rotate them rigidly around their measured hub centres.
// The other 2,496 triangles have verified frame correspondence and can
// interpolate vertex, normal and color channels through the cyclic wrap.
const COHERENT_VERTICES=2496*3;
const ROTOR_VERTICES=120*3;
const ROTOR_COUNT=4;

export function createOriginalIdle(T,raw,decode,material,meta){
  const count=COHERENT_VERTICES+ROTOR_COUNT*ROTOR_VERTICES;
  const frames=meta.idleFrames,fps=meta.idleFps;
  if(count!==meta.idleVerticesPerFrame||frames!==40||fps!==12||raw.byteLength!==12*count*frames)
    throw Error('Unexpected authored original district idle pack');

  const root=new T.Group();root.name='Original district continuous idle';
  function mesh(parts,name,dynamic=false){
    const g=new T.BufferGeometry();
    for(const [key,src] of [['position',parts.p],['normal',parts.normal],['color',parts.color]]){
      const attr=new T.BufferAttribute(src.slice(),3);
      if(dynamic)attr.setUsage(T.DynamicDrawUsage);
      g.setAttribute(key,attr);
    }
    g.computeBoundingSphere();
    const m=new T.Mesh(g,material);m.castShadow=m.receiveShadow=true;m.name=name;
    return m;
  }
  const samples=[];
  for(let f=0;f<frames;f++){
    const first=f*count*12;
    samples.push(decode(raw.slice(first,first+COHERENT_VERTICES*12)));
  }
  const flexible=mesh(samples[0],'Coherent animated district detail',true);
  root.add(flexible);
  // Conservative bounds across every authored source pose. Interpolated
  // points never leave that union; avoid per-frame bounds recomputation.
  const bounds=new T.Box3(),point=new T.Vector3();
  for(const frame of samples)for(let j=0;j<frame.p.length;j+=3)
    bounds.expandByPoint(point.fromArray(frame.p,j));
  flexible.geometry.boundingBox=bounds;
  flexible.geometry.boundingSphere=bounds.getBoundingSphere(new T.Sphere());
  const rotors=[];
  for(let n=0;n<ROTOR_COUNT;n++){
    const off=(COHERENT_VERTICES+n*ROTOR_VERTICES)*12;
    const part=decode(raw.slice(off,off+ROTOR_VERTICES*12));
    const pivot=new T.Vector3();
    for(let j=0;j<part.p.length;j+=3)pivot.add(point.fromArray(part.p,j));
    pivot.divideScalar(ROTOR_VERTICES);
    const hub=new T.Group();hub.name='Windmill hub '+(n+1);hub.position.copy(pivot);
    const blade=mesh(part,'Original windmill rotor '+(n+1));
    // Leave authored vertex positions intact so projection UV and colors
    // match the original at phase zero; the group provides the rigid pivot.
    blade.position.copy(pivot).negate();
    hub.add(blade);root.add(hub);rotors.push(hub);
  }

  let lastPhase=NaN;
  function sample(now){
    const phase=((now*fps/1000)%frames+frames)%frames;
    if(phase===lastPhase)return;
    lastPhase=phase;
    const i=Math.floor(phase),a=phase-i,b=(i+1)%frames;
    for(const [key,name] of [['position','p'],['normal','normal'],['color','color']]){
      const attr=flexible.geometry.attributes[key],out=attr.array;
      const x=samples[i][name],y=samples[b][name];
      for(let j=0;j<out.length;j++)out[j]=x[j]+(y[j]-x[j])*a;
      attr.needsUpdate=true;
    }
    const angle=phase*Math.PI*2/frames;
    for(const hub of rotors)hub.rotation.z=angle;
  }
  sample(0);
  return {root,sample,flexible,rotors};
}
