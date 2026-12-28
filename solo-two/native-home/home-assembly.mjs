// Native staged assembly, zero changes to immutable V4 approved Wasteland source.
// All stages partition authored triangles exactly. No sprites, square overlays or added final geometry.
const APPROVED_RANGES={"district":[{"stage":"base","first":0,"count":3600},{"stage":"barrier","first":3600,"count":53892},{"stage":"service","first":57492,"count":3456},{"stage":"barrier","first":60948,"count":6048},{"stage":"service","first":66996,"count":6315}],"turbine":[{"stage":"final","first":0,"count":432}],"hq":[{"stage":"roof","first":0,"count":14220},{"stage":"frame","first":14220,"count":8712},{"stage":"base","first":22932,"count":36},{"stage":"frame","first":22968,"count":1044},{"stage":"service","first":24012,"count":3936},{"stage":"final","first":27948,"count":1656},{"stage":"frame","first":29604,"count":900},{"stage":"service","first":30504,"count":852},{"stage":"base","first":31356,"count":906},{"stage":"final","first":32262,"count":72}],"signal":[{"stage":"final","first":0,"count":468}],"left":[{"stage":"final","first":0,"count":1704}],"right":[{"stage":"final","first":0,"count":1704}]};
export const stages=Object.freeze([
  {id:'base',start:0,duration:730,lift:.48,label:'Reclaiming foundation'},
  {id:'frame',start:550,duration:920,lift:3.1,label:'Raising hangar structure'},
  {id:'roof',start:1450,duration:940,lift:4.0,label:'Fitting roof'},
  {id:'service',start:2210,duration:830,lift:1.8,label:'Installing reclaimed utilities'},
  {id:'barrier',start:2860,duration:760,lift:1.3,label:'Securing district perimeter'},
  {id:'final',start:3450,duration:750,lift:.8,label:'Connecting doors and power'},
]);
export const ASSEMBLY_MS=4200;
const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x)};
export function installAssembly(T,home) {
  const ranges=home.assemblyRanges??APPROVED_RANGES;
  let live=null,stageMeshes=null,startAt=null,progress=0;
  function prepare(){
    const pieces=[];live=Object.values(home.meshes);
    for(let [name,entries] of Object.entries(ranges)){
      const source=home.meshes[name];if(!source)throw Error('Assembly missing mesh '+name);
      let total=0;for(let range of entries){if(range.first!==total||range.count%3)throw Error('Invalid assembly partition '+name);total+=range.count}
      if(total!==source.geometry.attributes.position.count)throw Error('Assembly partition mismatch '+name);
      for(let spec of stages){let part=entries.filter(s=>s.stage===spec.id);if(!part.length)continue;
        let g=new T.BufferGeometry();for(let [key,attr] of Object.entries(source.geometry.attributes)){let count=part.reduce((n,p)=>n+p.count,0),out=new attr.array.constructor(count*attr.itemSize),dest=0;for(let r of part){let slice=attr.array.subarray(r.first*attr.itemSize,(r.first+r.count)*attr.itemSize);out.set(slice,dest);dest+=slice.length;}g.setAttribute(key,new T.BufferAttribute(out,attr.itemSize,attr.normalized));}
        g.computeBoundingBox();g.computeBoundingSphere();let mesh=new T.Mesh(g,source.material);mesh.name='assembly:'+spec.id+':'+name;mesh.visible=false;mesh.castShadow=source.castShadow;mesh.receiveShadow=source.receiveShadow;home.root.add(mesh);pieces.push({mesh,source,spec,name});
      }
    }return pieces;
  }
  function start(now=performance.now()){if(startAt!==null)return false;home.update(now,0);if(!stageMeshes)stageMeshes=prepare();for(let m of live)m.visible=false;for(let p of stageMeshes){p.mesh.visible=false;p.mesh.position.copy(p.source.position);p.mesh.quaternion.copy(p.source.quaternion);p.mesh.scale.copy(p.source.scale)}startAt=now;progress=0;return true;}
  function update(now=performance.now()){
    if(startAt===null)return {isBuilding:false,progress,label:null};
    const elapsed=Math.max(0,now-startAt);progress=clamp(elapsed/ASSEMBLY_MS);
    if(progress>=1){for(let p of stageMeshes)p.mesh.visible=false;for(let m of live)m.visible=true;startAt=null;progress=1;home.update(now,0);return {isBuilding:false,progress,label:null}}
    let label='Reclaiming foundation';for(let p of stageMeshes){let x=clamp((elapsed-p.spec.start)/p.spec.duration);p.mesh.visible=x>0;p.mesh.position.copy(p.source.position);p.mesh.rotation.copy(p.source.rotation);p.mesh.scale.copy(p.source.scale);p.mesh.position.y+=p.spec.lift*(1-ease(x));if(x>0)label=p.spec.label;}
    return {isBuilding:true,progress,label};
  }
  function cancel(){if(startAt===null)return;for(let p of stageMeshes)p.mesh.visible=false;for(let m of live)m.visible=true;startAt=null;progress=1;}
  return {start,update,cancel,get isBuilding(){return startAt!==null},get progress(){return progress}};
}
