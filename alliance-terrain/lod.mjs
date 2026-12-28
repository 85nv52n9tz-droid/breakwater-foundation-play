// Pure deterministic terrain cut. Parents and descendants never draw together.
// Refinement requires all four children ready, regardless of which are visible.
// Existing split survives pans, and morph/merge state is preserved across frames.
export const SPLIT_PX=355, MERGE_PX=215, MORPH_MS=240;
export const key=n=>n.l+':'+n.i+':'+n.j;
export function planCut(roots,{visible,size,makeChildren,ensure,now,moving=false,canBuild=true,maxLevel=4}){
 const drawable=[],protectedNodes=new Set();let pending=false;
 const retire=n=>{n.state='leaf';n.started=now;if(n.children)for(const c of n.children)retire(c)};
 const walk=(n,parentMorph=1)=>{
  if(!visible(n)){if(!moving&&n.lastVisible!=null&&now-n.lastVisible>1800)retire(n);return}
  n.lastVisible=now;protectedNodes.add(n);
  const px=size(n);
  if(n.state==='split'){
   const a=n.children;
   if(!a.every(c=>c.ready)){// impossible with protected eviction, fail closed
    n.state='leaf';n.morph=1;drawable.push({n,morph:parentMorph});pending=true;return
   }
   if(!moving&&px<MERGE_PX&&a.every(c=>c.state!=='split'&&c.state!=='merging')){
    n.state='merging';n.started=now;pending=true
   }
  }
  if(n.state==='merging'){
   const q=Math.min(1,(now-n.started)/MORPH_MS),morph=1-q;
   if(q>=1){n.state='leaf';n.morph=1;drawable.push({n,morph:parentMorph});return}
   for(const c of n.children){protectedNodes.add(c);if(visible(c))drawable.push({n:c,morph})}
   pending=true;return
  }
  if(n.state==='split'){
   let morph=Math.min(1,(now-n.started)/MORPH_MS);
   if(morph<1){
    for(const c of n.children){protectedNodes.add(c);if(visible(c))drawable.push({n:c,morph})}
    pending=true;return
   }
   for(const c of n.children)walk(c);return
  }
  if(n.l<maxLevel&&px>SPLIT_PX){
   if(!n.children)n.children=makeChildren(n);
   // Never let panning reveal an unbuilt sibling and force this whole parent down.
   for(const c of n.children){protectedNodes.add(c);if(!c.ready&&canBuild&&!moving)ensure(c)}
   if(n.children.every(c=>c.ready)&&!moving){n.state='split';n.started=now;for(const c of n.children)if(visible(c))drawable.push({n:c,morph:0});pending=true;return}
   pending=true
  }
  drawable.push({n,morph:parentMorph});
 };
 for(const n of roots)walk(n);
 // Protect entire active cut, including temporarily offscreen siblings and their ancestors.
 const keep=n=>{if(n.state==='split'||n.state==='merging'){protectedNodes.add(n);for(const c of n.children){protectedNodes.add(c);keep(c)}}};
 roots.forEach(keep);
 return {drawable,protectedNodes,pending}
}
export function skirtMask(n,cut){
 // One skirt on coarse boundary, never two coplanar skirts on matching edges.
 // Outside world boundary no skirt is required (water plane covers the shore).
 let m=0;const E=1e-5,over=(a,b,c,d)=>Math.min(b,d)-Math.max(a,c)>E;
 for(const {n:q} of cut){if(q===n||q.l<=n.l)continue;
 if(Math.abs(n.z-q.z2)<E&&over(n.x,n.x2,q.x,q.x2))m|=1;
 if(Math.abs(n.x2-q.x)<E&&over(n.z,n.z2,q.z,q.z2))m|=2;
 if(Math.abs(n.z2-q.z)<E&&over(n.x,n.x2,q.x,q.x2))m|=4;
 if(Math.abs(n.x-q.x2)<E&&over(n.z,n.z2,q.z,q.z2))m|=8;
 }return m
}
