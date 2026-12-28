import {Group,Vector,Mesh,DoorGeometry,DoorAttribute} from './approved-hq-render-library.mjs?rev=portal-1';

// Bounds from native Watch.blend authored object boxes, converted [x,y,z] -> [x,z,-y].
// Rows: proof name, material, layer, Blender xMin/xMax, yMin/yMax, zMin/zMax.
const parts=[
 ['Slate.104','Slate',0,-2.44,-.02,8.16,8.84,-.02,3.98],
 ['Slate.125','Slate',1,.02,2.44,8.16,8.84,-.02,3.98],
 ['Gunmetal.123','Gunmetal',0,-2.3,-.12,8.045,8.185,.215,1.345],
 ['Gunmetal.124','Gunmetal',0,-2.3,-.12,8.045,8.185,1.405,2.535],
 ['Gunmetal.125','Gunmetal',0,-2.3,-.12,8.045,8.185,2.595,3.725],
 ['Gunmetal.185','Gunmetal',1,.12,2.3,8.045,8.185,.215,1.345],
 ['Gunmetal.186','Gunmetal',1,.12,2.3,8.045,8.185,1.405,2.535],
 ['Gunmetal.187','Gunmetal',1,.12,2.3,8.045,8.185,2.595,3.725],
 ['Slate.226','Slate',0,-2.2,-.28,7.97,8.09,.3,1.26],
 ['Slate.227','Slate',0,-2.2,-.28,7.97,8.09,1.49,2.45],
 ['Slate.228','Slate',0,-2.2,-.28,7.97,8.09,2.68,3.64],
 ['Slate.343','Slate',1,.28,2.2,7.97,8.09,.3,1.26],
 ['Slate.344','Slate',1,.28,2.2,7.97,8.09,1.49,2.45],
 ['Slate.345','Slate',1,.28,2.2,7.97,8.09,2.68,3.64],
 ['Steel.037','Steel',0,-.19,-.07,7.8,8.04,.14,3.86],
 ['Steel.074','Steel',1,.07,.19,7.8,8.04,.14,3.86],
 ['Bronze.155','Bronze',0,-.53,.53,7.64,7.82,1.496,2.504],
 ['Gunmetal.189','Gunmetal',0,-.38,.38,7.555,7.685,1.639,2.361],
 ['Seal.203','Seal',0,-.64,.64,7.77,8.05,1.36,2.64],
 ['Steel.075','Steel',0,-.2,.2,7.495,7.545,1.841,1.899],
 ['Steel.076','Steel',0,-.2,.2,7.495,7.545,1.971,2.029],
 ['Steel.077','Steel',0,-.2,.2,7.495,7.545,2.101,2.159],
];
const APERTURE=[-2.37,2.37,-.025,3.945],EPS=.0035;
export const rearDoorBounds=Object.freeze({front:-8.16,back:-8.84,wallFront:-9,wallBack:-9.5,aperture:APERTURE,slide:2.43});
function world(a,k,o){return new Vector().fromBufferAttribute(a,k).applyMatrix4(o.matrixWorld)}
function within(v,part){
 const [name,material,side,minX,maxX,minD,maxD,minY,maxY]=part;
 return v.x>=minX-EPS&&v.x<=maxX+EPS&&v.y>=minY-EPS&&v.y<=maxY+EPS&&-v.z>=minD-EPS&&-v.z<=maxD+EPS;
}
function sector(o){
 for(let p=o;p;p=p.parent)if(p.name==='Hull'||p.name==='Galleries')return p.name;
}
function indexed(g,indices){
 const out=new DoorGeometry();
 for(const [k,v] of Object.entries(g.attributes))out.setAttribute(k,v);
 out.setIndex(indices);
 return out;
}
function lerp(a,b,t){
 const next={w:a.w.clone().lerp(b.w,t),v:{}};
 for(const k of Object.keys(a.v))next.v[k]=a.v[k].map((n,j)=>n+(b.v[k][j]-n)*t);
 return next;
}
function split(poly,axis,t,f){
 const yes=[],no=[];
 if(!poly.length)return[yes,no];
 for(let i=0;i<poly.length;i++){
  const a=poly[i],b=poly[(i+1)%poly.length],ua=(a.w[axis]-t)*f,ub=(b.w[axis]-t)*f;
  (ua>=0?yes:no).push(a);
  if((ua>=0)!==(ub>=0)){
   const v=lerp(a,b,ua/(ua-ub));yes.push(v);no.push(v);
  }
 }
 return [yes,no];
}
function boxSubtract(poly){
 let remainder=poly,keep=[];
 for(const [axis,t,sign] of [['x',APERTURE[0],1],['x',APERTURE[1],-1],['y',APERTURE[2],1],['y',APERTURE[3],-1]]){
  const [inside,outside]=split(remainder,axis,t,sign);
  if(outside.length>=3)keep.push(outside);remainder=inside;
 }
 return remainder.length>=3?keep:null;
}
function existing(a,j){
 return Array.from({length:a.itemSize},(_,k)=>a.getComponent?a.getComponent(j,k):[a.getX,a.getY,a.getZ,a.getW][k].call(a,j));
}
export function openOriginalConnection(root){
 root.updateMatrixWorld(true);
 const leaves=[new Group(),new Group()];leaves.forEach((n,i)=>{n.name='Original_HQ_leaf_'+(i?'right':'left');root.add(n)});
 const input=[];root.traverse(o=>{if(o.isMesh&&o.geometry?.attributes.position&&sector(o))input.push(o)});
 const hits={match:{},walls:0,clipped:0,leaves:[0,0]};
 for(const o of input){
  const g=o.geometry,a=g.attributes.position,where=sector(o),mat=o.material?.name;
  const candidates=parts.filter(k=>mat===k[1]&&(k[0]==='Slate.104'||k[0]==='Slate.125'?where==='Hull':where==='Galleries'));
  const slab=where==='Hull'&&mat==='Gunmetal';
  if(!candidates.length&&!slab)continue;
  const notes=[[],[]],retained=[],segments=[],n=g.index?.count??a.count;
  for(let i=0;i+2<n;i+=3){
   const ids=g.index?[g.index.getX(i),g.index.getX(i+1),g.index.getX(i+2)]:[i,i+1,i+2];
   const w=ids.map(k=>world(a,k,o));
   const p=candidates.find(k=>w.every(x=>within(x,k)));
   if(p){notes[p[2]].push(...ids);hits.match[p[0]]=(hits.match[p[0]]??0)+1;hits.leaves[p[2]]++;continue}
   let clipped=null;
   if(slab&&w.every(v=>v.z>=-9.503&&v.z<=-8.997)
    &&Math.min(...w.map(v=>v.x))<APERTURE[1]&&Math.max(...w.map(v=>v.x))>APERTURE[0]
    &&Math.min(...w.map(v=>v.y))<APERTURE[3]&&Math.max(...w.map(v=>v.y))>APERTURE[2]){
    const poly=ids.map((n,j)=>({w:w[j],v:Object.fromEntries(Object.entries(g.attributes).map(([k,b])=>[k,existing(b,n)]))}));
    clipped=boxSubtract(poly);
   }
   if(clipped!==null){hits.walls++;segments.push(...clipped);continue}
   retained.push(...ids);
  }
  if(!notes[0].length&&!notes[1].length&&!segments.length)continue;
  for(let i=0;i<2;i++)if(notes[i].length){
   const q=o.clone(false);q.geometry=indexed(g,notes[i]);q.name=o.name+'_native_leaf_'+i;
   o.parent.add(q);leaves[i].attach(q);
  }
  if(segments.length){
   const u=new DoorGeometry();
   const stacked=Object.fromEntries(Object.keys(g.attributes).map(k=>[k,[]]));
   for(const poly of segments)for(let i=1;i<poly.length-1;i++){
    for(const v of [poly[0],poly[i],poly[i+1]])for(const k of Object.keys(v.v))stacked[k].push(...v.v[k]);
    hits.clipped++;
   }
   for(const [k,data] of Object.entries(stacked))u.setAttribute(k,new DoorAttribute(new Float32Array(data),g.attributes[k].itemSize));
   const q=o.clone(false);q.geometry=u;q.name=o.name+'_trimmed_original_portal';o.parent.add(q);
  }
  if(retained.length)o.geometry=indexed(g,retained);else o.visible=false;
 }
 leaves.stats=hits;
 if(!hits.leaves.every(n=>n>50)||!hits.walls)throw Error('Original rear connection mesh contract did not match: '+JSON.stringify(hits));
 return leaves;
}
