import * as T from '../three.module.js';
export async function loadExpansion(){const r=await fetch(new URL('expanded-manifest.json',import.meta.url));if(!r.ok)throw Error('Settlement extension missing');return r.json()}
export function createExpansionRig(scene,rows,material,visibleAt){
 const root=new T.Group(); root.name='Approved additional human settlement architecture';scene.add(root);
 const records=rows.map(row=>({row,mesh:null,loading:false,failed:false,target:false}));
 async function build(r){
   r.loading=true;
   try{
    let raw=await fetch(new URL(r.row.asset,import.meta.url));if(!raw.ok)throw Error('Missing settlement geometry');
    const ab=await new Response(raw.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(),a=new Float32Array(ab);
    if(a.length!==r.row.vertices*11)throw Error('Invalid expansion asset');
    let p=new Float32Array(r.row.vertices*3),n=new Float32Array(p.length),c=new Float32Array(p.length),uv=new Float32Array(r.row.vertices*2);
    for(let i=0;i<r.row.vertices;i++){let j=i*11;p.set(a.subarray(j,j+3),i*3);n.set(a.subarray(j+3,j+6),i*3);c.set(a.subarray(j+6,j+9),i*3);uv.set(a.subarray(j+9,j+11),i*2)}
    let g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',new T.BufferAttribute(n,3));g.setAttribute('color',new T.BufferAttribute(c,3));g.setAttribute('uv',new T.BufferAttribute(uv,2));g.computeBoundingSphere();
    const m=new T.Mesh(g,material);m.name=r.row.key+' expanded buildings and parked vehicles';m.position.set(r.row.center[0],r.row.baseHeight,r.row.center[1]);m.castShadow=true;m.receiveShadow=true;m.visible=r.target;root.add(m);r.mesh=m;
   }catch(e){r.failed=true;console.warn('Optional settlement extension',e)}finally{r.loading=false}
 }
 let last=-Infinity,dirty=false;
 function update(now,view){if(now-last<120)return false;last=now;let changed=dirty;dirty=false;
  for(const r of records){let [x,z]=r.row.center,d=Math.hypot(view.x-x,view.z-z);r.target=view.span<500&&d<Math.max(100,view.span*1.2)&&[...r.row.objects.map(q=>[q.x,q.z]),[x,z]].some(([x,z])=>visibleAt(x,z));
   if(r.target&&!r.mesh&&!r.loading&&!r.failed)build(r).then(()=>dirty=true);
   if(r.mesh&&r.mesh.visible!==r.target){r.mesh.visible=r.target;changed=true}
  }return changed
 }return {root,records,update}
}
