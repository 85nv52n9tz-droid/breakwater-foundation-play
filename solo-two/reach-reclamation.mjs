import * as T from './three.module.js';
import {designs,evaluate} from './human-reclamation/model.mjs';
import {loadReclamation,createReclamationRig} from './human-reclamation/runtime.mjs';
import {HOME,MIN_X,MAX_X,MIN_Z,MAX_Z,coast,height,roadDistance} from './reach-geography.mjs?v=compact21';

const HOUR=3600000;
// Only real inspected sites can contribute to reclamation. The original seven
// art sets retain their authored stages and durations; five additional human
// utility locations reuse the appropriate styles, not new gameplay rewards.
const approvedSites={
 shelter:'hollow-reclaimed-switch',clinic:'southwest-pillar-survey',
 greenhouse:'south-recovery-survey',depot:'west-static-gather',
 water:'wash-condensers',power:'kiln-verge-intake',relay:'ossuary-yard-relay'
};
export function chooseReclamationRows(field,authored){
 const ids=new Set(),tasks=[];
 for(const d of designs){let row=authored.find(a=>a.id===d.id);let site=field.sites.find(s=>s.id===(row?.siteId||approvedSites[d.id]));if(!site)site=field.sites.find(s=>s.id===approvedSites[d.id]);if(!site||ids.has(site.id))continue;ids.add(site.id);tasks.push({site,d,row});}
 for(const p of field.reclamation){if(tasks.length>=12)break;if(ids.has(p.siteId))continue;let site=field.sites.find(s=>s.id===p.siteId),d=designs[p.project%designs.length],row=authored.find(a=>a.id===d.id);if(!site||!row)continue;ids.add(site.id);tasks.push({site,d,row})}
 return tasks;
}
export function planReclamation(field,authored){
 const rows=[],all=field.sites;
 for(const {site,d,row} of chooseReclamationRows(field,authored)){
  let best=null;
  const footprint=row.footprint.map(v=>v*1.35),radius=Math.max(6,row.radius*1.35);
  for(let rr=15;rr<=135;rr+=3)for(let j=0;j<48;j++){
   const a=j*Math.PI/24,x=site.x+Math.cos(a)*rr,z=site.z+Math.sin(a)*rr;
   if(x<MIN_X+12||x>MAX_X-12||z<MIN_Z+12||z>MAX_Z-12||x<coast(z)+17||roadDistance(x,z)<radius+9||Math.hypot(x-HOME.x,z-HOME.z)<38+radius)continue;
   if(all.some(s=>Math.hypot(x-s.x,z-s.z)<radius+(s.role==='heart'?(s.radius||55)+8:(s.footprint?.[0]||12)/2+5))||field.reserved.some(s=>Math.hypot(x-s.x,z-s.z)<radius+s.radius+6)||rows.some(s=>Math.hypot(x-s.x,z-s.z)<radius+s.radius+5))continue;
   let ground=[height(x,z)];for(let k=0;k<12;k++){let u=k*Math.PI/6;ground.push(height(x+Math.cos(u)*radius*.66,z+Math.sin(u)*radius*.66));}
   const slope=Math.max(...ground)-Math.min(...ground);if(slope>4.0||Math.min(...ground)<.18)continue;
   const score=rr+slope*35;if(!best||score<best.score)best={id:'reclaim-'+site.id,design:d.id,siteId:site.id,districtId:site.zone,x,z,baseHeight:Math.max(...ground)-.015,groundLow:Math.min(...ground),groundVariation:slope,footprint,radius,scale:row.scale*1.35,angle:row.angle,hours:d.hours,score};
  }
  if(!best)throw Error('No safe reclamation parcel for '+site.id);
  rows.push(best);
 }
 return rows;
}
const successful=r=>(r.type==='scout'&&r.outcome==='scout')||(r.type==='gather'&&r.outcome==='gather')||(r.type==='recover'&&r.outcome==='recovery');
export function authoritativeReclamationState(row,status,site,now=Date.now()){
 const d=designs.find(d=>d.id===row.design);
 const reportTimes=(status?.reports||[]).filter(r=>successful(r)&&(r.districtId===row.districtId||r.targetId===row.siteId)&&Number.isFinite(r.at)&&r.at>0).map(r=>r.at);
 const startedAt=status?.discoveryTimes?.[row.districtId];
 if(Number.isFinite(startedAt)&&startedAt>0)reportTimes.push(startedAt);
 // Known starter zones without a completed mission are not given a timer.
 // Uncharted/reset saves cannot inherit a previous save's construction.
 const valid=!!site?.visible&&((status?.discovered||[]).includes(row.districtId)||reportTimes.length>0);
 const t=valid&&reportTimes.length?Math.min(...reportTimes):0;
 const state=evaluate(d,t?Math.max(0,(now-t)/HOUR):0);
 return {...state,startedAt:t,remainingMs:t?Math.max(0,d.hours*HOUR-(now-t)):d.hours*HOUR,name:d.name,siteId:row.siteId};
}
export function reclamationClock(rows,host,now=()=>Date.now()){
 const map=new Map(rows.map(r=>[r.id,r]));
 let status=null,states=new Map();
 return {read(){status=host?.getStatus?.()||null;states=new Map(rows.map(r=>[r.id,authoritativeReclamationState(r,status,host?.getSite?.(r.siteId),now())]));},state(id){return states.get(id)??authoritativeReclamationState(map.get(id),null,null,now())},siteState(siteId){return states.get('reclaim-'+siteId)||null}};
}
export async function installLiveReclamation(scene,rows,host,material,visibleAt){
 const loaded=await loadReclamation(),assets={};for(let row of rows)assets[row.id]=loaded.assets[row.design];
 const clock=reclamationClock(rows,host);clock.read();
 const rig=createReclamationRig(scene,{rows,assets},clock,material,visibleAt);
 // The terrain is genuinely sloping; use a small weathered retaining base
 // to prevent any stage floating above the adjacent hillside.
 const foundations=rows.map(r=>{const h=r.groundVariation+2.3,m=new T.Mesh(new T.BoxGeometry(r.footprint[0]+.85,h,r.footprint[1]+.85),new T.MeshStandardMaterial({color:0x706b59,roughness:.98}));m.position.set(r.x,r.baseHeight-h/2-.05,r.z);m.rotation.y=r.angle;m.receiveShadow=true;m.visible=false;scene.add(m);return {r,m}});
 let last=-Infinity;
 return {rows,siteState:clock.siteState,update(now,view){if(now-last>=250){last=now;clock.read();for(let {r,m} of foundations)m.visible=view.span<500&&Math.hypot(r.x-view.x,r.z-view.z)<Math.max(120,view.span*1.2)&&visibleAt(r.x,r.z);}return rig.update(now,view);}};
}
