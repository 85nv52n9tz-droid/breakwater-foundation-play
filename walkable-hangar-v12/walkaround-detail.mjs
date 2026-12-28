import {Vector,DoorAttribute} from './approved-hq-render-library.mjs?rev=portal-1';
// Both rooms use the original near meshes for the whole visit. Keep the movable
// castings independent of distance and leave architectural shadow geometry stable.
export function stableWalkaroundDetail(hq,bay){
 const moving=[],press=[];
 for(const root of [hq,bay])root.traverse(o=>{
  if(/^(Roll|Rotor|Probe)\d$/.test(o.name)||o.name==='Crosshead'){
   moving.push(o);if(o.name==='Crosshead')press.push({o,rest:o.position.y});
  }
 });
 const animate=t=>{for(const {o,rest} of press)o.position.y=rest-.107*(1-Math.cos(t*1.7));};
 animate.moving=moving;return animate;
}
// The rear monitor brackets are independent authored objects. Recess them
// behind the exact angled display planes so three dark mounts cannot intrude
// through the face. Do not alter keyboard, screen, trim, or monitor enclosure.
export function recessMonitorBacks(root,margin=.025){
 root.updateMatrixWorld(true);
 const panes=[],backs=[];
 root.traverse(o=>{
  if(/^Monitor.back/.test(o.name))backs.push(o);
  if(!o.isMesh||!/^BW14 Panel0[012]$/.test(o.material?.name??''))return;
  const p=o.geometry?.attributes?.position;if(!p||p.count<3)return;
  const v=[0,1,2].map(i=>new Vector().fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld));
  const normal=v[1].clone().sub(v[0]).cross(v[2].clone().sub(v[0])).normalize();
  if(Math.abs(normal.z)<.1)return;
  if(normal.z<0)normal.negate();
  const u=new Vector(0,1,0).cross(normal).normalize(),w=normal.clone().cross(u);
  const points=Array.from({length:p.count},(_,i)=>new Vector().fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld));
  const us=points.map(v=>v.dot(u)),ws=points.map(v=>v.dot(w));
  panes.push({name:o.material.name,point:v[0],normal,u,w,umin:Math.min(...us)+.01,umax:Math.max(...us)-.01,wmin:Math.min(...ws)+.01,wmax:Math.max(...ws)-.01});
 });
 panes.sort((a,b)=>a.name.localeCompare(b.name));
 const center=o=>{let low=Infinity,high=-Infinity;o.traverse(m=>{if(!m.isMesh)return;const p=m.geometry.attributes.position;for(let i=0;i<p.count;i++){const x=new Vector().fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld).x;low=Math.min(x,low);high=Math.max(x,high);}});return(low+high)/2;};
 backs.sort((a,b)=>center(a)-center(b));
 if(panes.length!==3||backs.length!==3)return [];
 const corrected=backs.map((back,i)=>{
  const {point,normal}=panes[i];let depth=-Infinity;
  back.traverse(o=>{if(!o.isMesh)return;const p=o.geometry.attributes.position;for(let j=0;j<p.count;j++){const v=new Vector().fromBufferAttribute(p,j).applyMatrix4(o.matrixWorld);depth=Math.max(depth,v.sub(point).dot(normal));}});
  const shift=Math.max(0,depth+margin);
  if(shift&&Number.isFinite(shift)){
   const origin=back.getWorldPosition(new Vector()),target=origin.clone().addScaledVector(normal,-shift);
   back.position.add(back.parent.worldToLocal(target).sub(back.parent.worldToLocal(origin)));
   back.updateMatrixWorld(true);
  }
  return {name:back.name,shift};
 });
 // Runtime query of the actual V16 meshes confirms six narrow cable rods
 // (three at each outer screen) belong to the combined Access return-panel
 // seal primitive, NOT to the monitor backs. Retain the six cable fittings,
 // their base connections and all surrounding Access geometry. Re-route only
 // the welded tube components penetrating the visible screen area.
 root.traverse(o=>{
  if(!o.isMesh||o.material?.name!=='BW14 Seal'||!/^Access.*return.panels/i.test(o.parent?.parent?.name??'')&&!/^Access.*return.panels/i.test(o.parent?.name??''))return;
  const g=o.geometry,p=g.attributes.position,ix=g.index;if(!ix)return;
  const parents=Array.from({length:p.count},(_,i)=>i),keys=new Map();
  const top=i=>parents[i]===i?i:(parents[i]=top(parents[i]));
  const join=(a,b)=>{parents[top(a)]=top(b);};
  for(let i=0;i<p.count;i++){
   const key=[p.getX(i),p.getY(i),p.getZ(i)].join(',');
   if(keys.has(key))join(keys.get(key),i);else keys.set(key,i);
  }
  for(let i=0;i<ix.count;i+=3){join(ix.getX(i),ix.getX(i+1));join(ix.getX(i),ix.getX(i+2));}
  const groups=new Map();
  for(let i=0;i<p.count;i++){const r=top(i);if(!groups.has(r))groups.set(r,[]);groups.get(r).push(i);}
  const arr=new Float32Array(p.count*3),adjustments=[];
  for(let i=0;i<p.count;i++)arr.set([p.getX(i),p.getY(i),p.getZ(i)],i*3);
  for(const group of groups.values()){
   const points=group.map(i=>new Vector().fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld));
   // Only narrow vertical wire/tube components; never relocate a panel.
   const xs=points.map(v=>v.x),ys=points.map(v=>v.y);
   if(Math.max(...xs)-Math.min(...xs)>.065||Math.max(...ys)-Math.min(...ys)<.25)continue;
   for(const pane of panes){
    const {point,normal,u,w,umin,umax,wmin,wmax}=pane;
    const hit=points.some(v=>{const d=v.clone().sub(point).dot(normal),a=v.dot(u),b=v.dot(w);return d>.003&&d<.28&&a>umin&&a<umax&&b>wmin&&b<wmax;});
    if(!hit)continue;
    const shift=Math.max(...points.map(v=>v.clone().sub(point).dot(normal)))+margin;
    if(shift<=0||shift>.28)continue;
    group.forEach((vertex,i)=>{
     const old=points[i],weight=Math.max(0,Math.min(1,(old.y-1.48)/.20));
     const to=o.worldToLocal(old.clone().addScaledVector(normal,-shift*weight));
     arr.set(to.toArray(),vertex*3);
    });
    adjustments.push({name:o.name,vertices:group.length,display:pane.name,shift});break;
   }
  }
  if(adjustments.length){o.geometry=g.clone();o.geometry.setAttribute('position',new DoorAttribute(arr,3));o.geometry.computeBoundingBox();o.geometry.computeBoundingSphere();corrected.push(...adjustments);}
 });
 return corrected;
}
