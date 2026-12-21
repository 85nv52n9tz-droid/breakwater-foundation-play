/* Flight-test navigation. Fields are fictional map obstacles in projected coordinates. */
(function(){
 const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
 const inside=(q,c,pad=0)=>distance(q,[c.x,c.y])<c.r+pad;
 function intersection(a,b,c,pad=0) {
  const dx=b[0]-a[0],dy=b[1]-a[1],l=dx*dx+dy*dy;
  const t=l?Math.max(0,Math.min(1,((c.x-a[0])*dx+(c.y-a[1])*dy)/l)):0;
  return inside([a[0]+dx*t,a[1]+dy*t],c,pad);
 }
 const clear=(a,b,fields,pad=0)=>!fields.some(c=>intersection(a,b,c,pad));
 const line=(a,b)=>t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
 function path(a,b,fields,bounds){
  if(!clear(a,a,fields,2)||!clear(b,b,fields,2))return null;
  if(clear(a,b,fields,5))return [a,b];
  // Visibility graph around actual shelf hazards, not assumed land bridges.
  const nodes=[a,b], within=([x,y])=>x>=bounds.x+1&&x<=bounds.x+bounds.w-1&&y>=bounds.y+1&&y<=bounds.y+bounds.h-1;
  const shapes=fields.filter(c=>intersection(a,b,c,Math.max(130,Math.min(220,distance(a,b)*.32))));
  for(const c of shapes)for(let i=0;i<14;i++){
   const q=(i/14)*Math.PI*2, r=(c.r+7.5)/Math.cos(Math.PI/14);
   const p=[c.x+r*Math.cos(q),c.y+r*Math.sin(q)];
   if(within(p)&&clear(p,p,fields,5))nodes.push(p);
  }
  const dist=new Float64Array(nodes.length).fill(Infinity);dist[0]=0;
  const parent=new Int32Array(nodes.length).fill(-1), seen=new Uint8Array(nodes.length);
  while(true){
   let n=-1,best=Infinity;
   for(let j=0;j<nodes.length;j++)if(!seen[j]&&dist[j]+distance(nodes[j],nodes[1])<best){n=j;best=dist[j]+distance(nodes[j],nodes[1]);}
   if(n<0)return null;
   if(n===1){const out=[];for(let j=1;j>=0;j=parent[j])out.push(nodes[j]);return out.reverse();}
   seen[n]=1;
   for(let j=1;j<nodes.length;j++)if(!seen[j]){
    const cost=dist[n]+distance(nodes[n],nodes[j]);
    if(cost<dist[j]&&clear(nodes[n],nodes[j],fields,5)){dist[j]=cost;parent[j]=n;}
   }
  }
 }
 function smooth(points,fields){
  const result=[];let prev=points[0];
  for(let i=1;i<points.length-1;i++){
   const a=points[i-1],v=points[i],b=points[i+1];
   const f=Math.min(16,distance(a,v)*.46,distance(v,b)*.46);
   let corner=null;
   for(const s of [f,f*.7,f*.4,f*.2]){
    const lo=line(v,a)(s/distance(a,v)),hi=line(v,b)(s/distance(b,v));
    const curve=t=>line(line(lo,v)(t),line(v,hi)(t))(t);
    let ok=true,p=lo;
    for(let j=1;j<=16;j++){const q=curve(j/16);if(!clear(p,q,fields,2)){ok=false;break;}p=q;}
    if(ok){corner={lo,hi,curve};break;}
   }
   if(!corner){result.push(line(prev,v));prev=v;continue;}
   result.push(line(prev,corner.lo),corner.curve);prev=corner.hi;
  }
  result.push(line(prev,points.at(-1)));return result;
 }
 function detour(outside,approach,dest,fields,bounds,compile){
  if(!fields.length||outside.tab.every((o,i)=>!i||clear(o.p,outside.tab[i-1].p,fields,2)))return outside;
  // Keep the original continuous exit whenever there is enough clean runway.
  for(const runway of [Math.min(36,outside.length*.35),24,15,8]){
   const a=outside.at(runway);
   if(!outside.tab.every((o,i)=>!i||o.dist>runway+2||clear(o.p,outside.tab[i-1].p,fields,2)))continue;
   const da=outside.at(runway-1),db=outside.at(runway+1),l=distance(da,db);
   if(l<.1)continue;
   const lead=[a[0]+(db[0]-da[0])*5/l,a[1]+(db[1]-da[1])*5/l];
   if(!clear(a,lead,fields,2))continue;
   const turns=path(lead,dest,fields,bounds);
   if(!turns)continue;
   const rounded=compile([t=>outside.at(t*runway),...smooth([a,...turns],fields)]);
   if(rounded.tab.every((o,i)=>!i||clear(o.p,rounded.tab[i-1].p,fields,1)))return rounded;
  }
  return null;
 }
 const api={clear,inside,path,detour};
 if(typeof module!=='undefined')module.exports=api;else window.EmpRoutes=api;
})();
