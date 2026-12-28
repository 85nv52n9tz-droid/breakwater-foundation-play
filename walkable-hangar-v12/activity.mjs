import {Vector,DoorAttribute} from './approved-hq-render-library.mjs?rev=portal-1';
export function retrofit(bay,kit,trim){
 // Only the inner, fixed lights share this narrow elevation and radius.
 bay.updateMatrixWorld(true);
 let removed=0;
 bay.traverse(o=>{
  if(!o.isMesh||!/Landing.signal.bank/i.test(o.name+' '+o.material.name))return;
  const g=o.geometry,ix=g.index,p=g.attributes.position,keep=[],v=new Vector();
  for(let i=0;i<ix.count;i+=3){
   const a=ix.getX(i);v.fromBufferAttribute(p,a).applyMatrix4(o.matrixWorld);
   const r=Math.hypot(v.x,v.z-.2);
   if(r>4.83&&r<5.25&&v.y>.16&&v.y<.30){removed++;continue}
   keep.push(a,ix.getX(i+1),ix.getX(i+2));
  }
  g.setIndex(keep);
 });
 console.info('Replaced ring triangles',removed);
 for(const o of [...kit.children,...trim.children]){
  if(/^(NearBench|Maintenance)/.test(o.name))o.position.z+=1.8;
  if(/^(Service.landing|Service_landing|Landing|Access|Deck)/.test(o.name)){
   const f=3.57/4.99;
   o.position.z=4.23+(o.position.z-2.43)*f;o.scale.z*=f;
  }
 }
}
export function activity(hq,bay,{continuous=false,motionEnabled}={}){
 const motors=[],monitors=new Map(),reduced=matchMedia('(prefers-reduced-motion: reduce)');
 for(const root of [hq,bay])root.traverse(o=>{
  if(/^(Roll|Rotor|Probe)\d$/.test(o.name))motors.push(o);
  if(!o.isMesh)return;
  const m=o.material,match=/Panel0(\d)$/.exec(m.name);
  if(m.name.endsWith('Panel12')){
   m.color.setHex(0x89867e);m.emissiveIntensity=location.search.includes('unlit')?0:1.6;
  }
  if(!match||!m.emissiveMap||monitors.has(m))return;
  const c=document.createElement('canvas');c.width=512;c.height=256;
  const ctx=c.getContext('2d'),old=m.emissiveMap,tex=new old.constructor(c);
  tex.flipY=false;tex.colorSpace=old.colorSpace;tex.generateMipmaps=false;tex.minFilter=tex.magFilter;
  m.emissiveMap=tex;monitors.set(m,{ctx,tex,i:+match[1],image:old.image,last:-1});
 });
 return (time,x,y,inBay)=>{
  const t=(motionEnabled?motionEnabled():!reduced.matches)?time:0;
  if(!inBay||continuous)for(const o of motors){
   const i=+o.name.slice(-1);
   if(o.name.startsWith('Rotor')){
    if(!continuous&&Math.hypot(x+5.58,y-4.15)>8)continue;
    const a=t*(1.32+i*.12)+.09*Math.sin(t*.83),z=-(4.15-.68+i*.45),h=1.992;
    o.rotation.x=a;o.position.set(0,h-h*Math.cos(a)+z*Math.sin(a),z-h*Math.sin(a)-z*Math.cos(a));
   }else if(o.name.startsWith('Roll')){
    if(!continuous&&Math.hypot(x-5.58,y-4.15)>8)continue;
    const a=1.9*t+.34*Math.sin(1.7*t),u=5.66-.157*i,h=.857;
    o.rotation.z=a;o.position.set(u-u*Math.cos(a)+h*Math.sin(a),h-u*Math.sin(a)-h*Math.cos(a),0);
   }else if(continuous||Math.hypot(x-5.58,y+3.85)<7)o.position.z=.107*Math.sin(t*(.72+i*.27)+i);
  }
  for(const v of monitors.values()){
   const {i,ctx:g,tex,image}=v,step=Math.floor(t*(4+i%3));
   if(v.last>=0&&(step===v.last||inBay!==(i>=7)))continue;
   v.last=step;g.drawImage(image,0,0,512,256);
   const k=t*(.16+i*.013)+i*.231;
   g.fillStyle='#11252b';g.fillRect(10,221,492,31);
   g.fillStyle=['#96d8d5','#ddba7d','#a9cd95'][i%3];
   g.fillRect(16,234,276*(k%1),4);g.font='15px monospace';
   g.fillText(['TRACK','SYS','SCAN','RX','RAM','CELL','LAB','SHD','HULL','DRV'][i]+'  '+(65+i+8*Math.sin(k*5)).toFixed(1)+' %',330,243);
   g.fillRect(301,232,7,7);tex.needsUpdate=true;
  }
 };
}
export function ballast(root,{motionEnabled}={}){
 const lamps=[],reduced=matchMedia('(prefers-reduced-motion: reduce)');
 for(const o of root.children.filter(o=>o.name.startsWith('Ballast'))){
  o.traverse(child=>{if(child.isMesh){child.material=child.material.clone();lamps.push(child.material)}});
 }
 return (t,bay)=>{
  if(bay)return;
  if(!(motionEnabled?motionEnabled():!reduced.matches)){lamps.forEach(m=>{m.emissiveIntensity=2});return;}
  lamps.forEach((m,i)=>{
   const phase=(t+i*8.7)%(17.81+i*6.28);
   const pulse=(a,w)=>Math.exp(-(((phase-a)/w)**2));
   m.emissiveIntensity=2-.70*pulse(2.4,.10)-.32*pulse(2.68,.06)-.49*pulse(9.91,.085);
  })
 }
}

// Project the same satin maps as the threshold cassettes in building coordinates.
// Retain the existing stencils, scratches and rubber strips above the sheet metal.
export function apronMaterials(bay,service){
 let satin;
 service.traverse(o=>{if(o.isMesh&&o.material.name==='BW14 Graphite')satin=o.material});
 if(!satin)return;
 bay.updateMatrixWorld(true);
 const v=new Vector();
 bay.traverse(o=>{
  if(!o.isMesh||!/^Floor • worked/.test(o.material.name))return;
  const m=satin.clone(),g=o.geometry.clone(),p=g.attributes.position;
  const uv=new Float32Array(2*p.count);
  for(let i=0;i<p.count;i++){
   v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);
   uv[i*2]=v.x*1.45;uv[i*2+1]=1-(18.85-v.z)*1.45;
  }
  g.setAttribute('uv',new DoorAttribute(uv,2));
  if(m.aoMap){m.aoMap=null}
  o.geometry=g;o.material=m;
 });
}
