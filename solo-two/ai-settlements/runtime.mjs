import * as T from '../three.module.js';import {buildRegion,applyRegionMotion,zoneKeys} from './index.mjs?v=ai-v36';
// Reconstructed approved V7 native environmental hierarchy. Visual only.
// No new selectable site, resource, combat rule or source terrain edits.
export function createAIRegionRig(scene,height,manifest,targets,isRevealed,applyFog=()=>{}){
 const root=new T.Group;root.name='V36 native AI environmental settlements';scene.add(root);
 const bodyMaterial=new T.MeshStandardMaterial({vertexColors:true,color:0xffffff,roughness:.85,metalness:.08,side:T.DoubleSide}),signalMaterial=new T.MeshStandardMaterial({vertexColors:true,color:0xffffff,roughness:.74,metalness:0,emissive:new T.Color(0x803326),emissiveIntensity:.20,side:T.DoubleSide});
 applyFog(bodyMaterial);applyFog(signalMaterial);let records=new Map,last=-Infinity,selected=null;
 const centres=new Map(zoneKeys.map(zone=>[zone,targets.find(s=>s.zone===zone)]).filter(([,s])=>s));
 function disposeRecord(r){root.remove(r.group);r.group.traverse(o=>{if(o.isMesh)o.geometry.dispose()});records.delete(r.zone)}
 function prepare(zone,now=0){if(!centres.has(zone)||!manifest)return null;let old=records.get(zone);if(old){old.last=now;return old}
  let result=buildRegion(zone,height,manifest),group=new T.Group;group.name='Visual infrastructure '+zone;group.visible=false;root.add(group);
  let mesh=(g,material,shadow)=>{let m=new T.Mesh(g,material);m.castShadow=shadow;m.receiveShadow=true;group.add(m);return m};
  let body=mesh(result.body,bodyMaterial,true),signals=mesh(result.signals,signalMaterial,false),detail=[];
  for(let a of result.moving){a.mesh=mesh(a.geometry,bodyMaterial,true);detail.push(a.mesh)}
  for(let a of result.couriers){a.mesh=mesh(a.geometry,bodyMaterial,false);detail.push(a.mesh)}
  for(let m of detail)m.visible=false;
  let r={zone,result,group,body,signals,detail,last:now,hasVisibleDetail:false};records.set(zone,r);applyRegionMotion(result,now/1000);
  // Keep at most three full merged region meshes resident. The currently
  // selected or visible zones cannot be evicted while a scout approaches.
  let evict=[...records.values()].filter(q=>q.zone!==zone&&q.zone!==selected&&!q.group.visible).sort((a,b)=>a.last-b.last);while(records.size>3&&evict.length)disposeRecord(evict.shift());return r
 }
 function select(zone,now=0){selected=centres.has(zone)?zone:null;if(selected)prepare(selected,now)}
 function update(now,view){signalMaterial.emissiveIntensity=.17+.06*(.5+.5*Math.sin(now*.0019));if(now-last<140){for(let r of records.values())if(r.group.visible&&r.hasVisibleDetail)applyRegionMotion(r.result,now/1000);return false}last=now;
  let ranked=zoneKeys.filter(z=>centres.has(z)&&isRevealed(z)).map(zone=>{let s=centres.get(zone);return [zone,Math.hypot(s.x-view.x,s.z-view.z)]}).sort((a,b)=>a[1]-b[1]);
  // Nothing interactive is removed: only decorative miniature geometry is
  // culled at overview. At ordinary zoom at most two native zones draw.
  let visible=new Set(ranked.filter(([z,d])=>view.span<540&&d<Math.max(145,view.span*1.30)).slice(0,2).map(([z])=>z));
  let detailed=view.span<205?ranked.find(([z,d])=>visible.has(z)&&d<Math.max(100,view.span*.92))?.[0]:null,changed=false;
  for(let r of records.values()){if(!visible.has(r.zone)&&r.group.visible){r.group.visible=false;changed=true}}
  for(let zone of visible){let r=prepare(zone,now);if(!r)continue;if(!r.group.visible){r.group.visible=true;changed=true}let detail=zone===detailed;if(detail!==r.hasVisibleDetail){for(let m of r.detail)m.visible=detail;r.hasVisibleDetail=detail;changed=true}if(detail){applyRegionMotion(r.result,now/1000);changed=true}}
  let evict=[...records.values()].filter(q=>q.zone!==selected&&!visible.has(q.zone)).sort((a,b)=>a.last-b.last);while(records.size>3&&evict.length)disposeRecord(evict.shift());
  return changed
 }
 function dispose(){for(let r of [...records.values()])disposeRecord(r);bodyMaterial.dispose();signalMaterial.dispose();root.removeFromParent()}
 return {root,records,select,prepare,update,dispose}
}
