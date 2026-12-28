import * as T from '../three.module.js';
import {parseNode} from './loader.mjs?v=human-v24';
export function utilityPlacement(site,envelope,height){
 const w=envelope.max.x-envelope.min.x,d=envelope.max.z-envelope.min.z,h=envelope.max.y-envelope.min.y;
 const scale=Math.min(1.55,site.footprint[0]/(w+.55),site.footprint[1]/(d+.55));
 return {scale,y:height(site.x,site.z),width:w*scale,depth:d*scale,top:envelope.max.y*scale,buried:envelope.min.y*scale};
}
export function createUtilities(scene,rows,sites,height,applyFog=()=>{}){
 const root=new T.Group;root.name='Approved human utility drafts V24';scene.add(root);
 const byKey=new Map(rows.map(row=>[row.key,{row,site:sites.find(s=>s.id===row.siteId),record:null,promise:null,error:null}]));
 async function ensure(key){
  let rec=byKey.get(key);if(!rec)throw Error('Unknown utility');
  if(rec.record)return rec.record;if(rec.promise)return rec.promise;
  rec.promise=(async()=>{let r=await fetch(new URL(rec.row.assetUri+'?v=human-v24',import.meta.url));if(!r.ok)throw Error('Native utility unavailable');let bytes=await r.arrayBuffer();if(new DataView(bytes).getUint32(0,true)!==0x46546c67)bytes=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
   let a=await parseNode(bytes);let p=utilityPlacement(rec.site,a.envelope,height),near=new T.Group,far=new T.Group;
   near.name=rec.row.visualId;far.name=rec.row.visualId+' map-distance';for(let g of [near,far]){g.position.set(rec.site.x,p.y,rec.site.z);g.scale.setScalar(p.scale);g.visible=false;root.add(g)}
   function mesh(g,m){let o=new T.Mesh(g,m);o.castShadow=true;o.receiveShadow=true;return o}
   for(let m of a.mats)applyFog(m);for(let {g,mat} of a.stat)near.add(mesh(g,mat));
   for(let a0 of a.moving){let m=new T.Group;m.name=a0.name;m.position.copy(a0.position);m.quaternion.copy(a0.quaternion);m.scale.copy(a0.scale);for(let {g,mat} of a0.parts)m.add(mesh(g,mat));near.add(m)}
   for(let {g,mat} of a.far)far.add(mesh(g,mat));let mixer=new T.AnimationMixer(near);for(let clip of a.clips)mixer.clipAction(clip).play();
   return rec.record={row:rec.row,site:rec.site,p,near,far,mixer,mats:a.mats,triangles:a.triangles,farTriangles:a.farTriangles}
  })().catch(e=>{rec.promise=null;rec.error=e;throw e});return rec.promise;
 }
 function update(now,view,states){
  let eligible=[...byKey.values()].filter(x=>x.record&&['building','revealed'].includes(states[x.row.key]?.phase));let ranked=eligible.map(x=>[x,Math.hypot(x.site.x-view.x,x.site.z-view.z)]).sort((a,b)=>a[1]-b[1]);let detail=new Set(ranked.filter(([x,d])=>d<Math.max(85,view.span*1.10)&&view.span<380).slice(0,6).map(([x])=>x));
  for(let rec of byKey.values()){let m=rec.record;if(!m)continue;let state=states[rec.row.key],visible=['building','revealed'].includes(state?.phase),n=visible&&detail.has(rec),distance=Math.hypot(rec.site.x-view.x,rec.site.z-view.z);m.near.visible=n;m.far.visible=visible&&!n&&(view.span>600||distance<Math.max(180,view.span*1.8));
   if(n)m.mixer.setTime(now/1000);if(visible)for(let mat of m.mats)if(mat.userData.pulse)mat.emissiveIntensity=.75+.25*Math.sin(now*.0021)
  }
 }
 return {root,byKey,ensure,update,ready:key=>Boolean(byKey.get(key)?.record),error:key=>byKey.get(key)?.error??null,record:key=>byKey.get(key)?.record??null}
}
export function utilityCinematicView(state,flight,leg,homeDatum,targetDatum,base){
 let t=base(state,flight,leg,homeDatum,targetDatum);if(!t)return t;
 // Existing Citadel framing untouched; small utilities are viewed closer but
 // smoothly approach/leave that framing using the actual scout timeline.
 let weight=0;if(flight.phase==='outbound'){let q=Math.max(0,(flight.t-(1-1.15/leg))/(1.15/leg));q=Math.min(1,q);weight=q*q*(3-2*q)}else if(['scouting','departing','building'].includes(state.phase))weight=1;else if(state.phase==='revealed')weight=Math.max(0,1-state.idleTime/3.5);
 const limited=Math.max(42,t.span*.63);return {...t,span:t.span+(limited-t.span)*weight}
}
export function scoutRadioLine(state,flight,story,now){
 if(!state?.started||!story)return '';let phase=state.phase;if(!state.cinematic&&flight?.phase==='returned')return '';if(!state.cinematic&&flight?.phase!=='returned')return '';let line=story[phase]??story[flight?.phase]??'';if(Array.isArray(line)){let i=Math.min(line.length-1,Math.floor(Math.max(0,now-state.cameraStarted)/2200)%line.length);return line[i]??''}return line;
}
