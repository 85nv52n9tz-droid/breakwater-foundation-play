// Blender assemblies use room-local metres. Keep extended surfaces at full detail.
export function levels(near,far,compact=false){
 const materials=new Map(), pairs=[];
 near.traverse(o=>{if(o.isMesh)materials.set(o.material.name,o.material)});
 far.traverse(o=>{
  if(!o.isMesh)return;
  const m=materials.get(o.material.name);
  if(!m)throw Error('Missing near material '+o.material.name);
  o.material=m;
 });
 const zones=[
 [/^(Command|Console|Monitor)/,0,1.15],
 [/^(Signal)/,-5.58,4.15],[/^(Charge|Cells)/,-5.58,-3.85],
 [/^(Salvage|Press|Crosshead)/,5.58,4.15],[/^(Lab|Payload)/,5.58,-3.85],
 [/^(Workshop|Apron.*rolling)/,-5.57,-8.84],[/^Stair/,5.76,-5.3]
 ];
 for(const high of [...near.children]){
  const zone=zones.find(([re])=>re.test(high.name));
  const low=far.children.find(o=>o.name===high.name);
  // Distant structural fittings only. Preserve the threshold and tread surfaces.
  const extended=compact&&/^(Walls|Wall|Supply|Utilities)/.test(high.name);
  if((!zone&&!extended)||!low)continue;
  near.add(low);low.visible=false;
  pairs.push({high,low,extended,x:zone?.[1],y:zone?.[2],press:high.name==='Crosshead'});
 }
 return (x,y,t)=>{
  for(const p of pairs){
   const close=p.extended?Math.abs(y)<(p.high.visible?10.4:9.8):Math.hypot(x-p.x,y-p.y)<(p.high.visible?6:5.5);
   p.high.visible=close;p.low.visible=!close;
   if(p.press)p.high.position.y=p.low.position.y=-.107*(1-Math.cos(t*1.7));
  }
 };
}
