// Decorative only. Points are imported from the same Blender camera and crop as the prop.
const CYCLE=5.6, SWEEP=.72;
const finite=n=>Number.isFinite(n);
const round=n=>Math.round(n*100)/100;
export function edgeScanSVG({width,height,points,closed=false,joinIndices=[]}={}){
 if(!finite(width)||!finite(height)||!(width>0&&height>0)||!Array.isArray(points)||points.length<2||
    !points.every(p=>Array.isArray(p)&&p.length===2&&p.every(finite)&&p[0]>=0&&p[0]<=width&&p[1]>=0&&p[1]<=height))return '';
 const p=points.map(v=>v.map(round));
 const segments=p.slice(1).map((v,i)=>Math.hypot(v[0]-p[i][0],v[1]-p[i][1]));
 const last=p.length-1,end=closed?Math.hypot(p[0][0]-p[last][0],p[0][1]-p[last][1]):0;
 const total=segments.reduce((n,k)=>n+k,end);
 if(!(total>0))return '';
 const path='M'+p.map(v=>v.join(' ')).join(' L')+(closed?' Z':'');
 const mix=(a,b,r)=>a.map((v,i)=>round(v+(b[i]-v)*r));
 const marks=[...new Set(joinIndices)].filter(i=>Number.isInteger(i)&&i>0&&i<last)
   .map(i=>{
    const v=p[i],a=mix(v,p[i-1],.08),b=mix(v,p[i+1],.12);
    const distance=segments.slice(0,i).reduce((n,k)=>n+k,0);
    const delay=round(CYCLE*SWEEP*(100*distance/total+1)/111);
    return '<path class="lab-edge-join" d="M'+a.join(' ')+' L'+v.join(' ')+' L'+b.join(' ')+'" style="--edge-delay:'+delay+'s"/>';
   }).join('');
 return '<svg viewBox="0 0 '+width+' '+height+'" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false" style="--edge-cycle:'+CYCLE+'s">'+
  ['haze','tail','head'].map(kind=>'<path class="lab-edge-'+kind+'" d="'+path+'" pathLength="100"/>').join('')+marks+'</svg>';
}
