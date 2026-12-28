import * as T from '../three.module.js';
import {parseNode} from '../ai-nodes/nodes.mjs?v=approved-v41';
// Independent ambient visual loops only. No combat, economy, scouting, reconstruction or site state events.
const CENTERS=['cauter-grid-heart','rivet-ward-core','north-watch-survey','northwest-shards-survey','basalt-shear-core','driftgate-core','blind-dish','fallow-array-core','iron-veil-survey','black-crown-survey'];
const TAU=Math.PI*2,clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export function layoutFleet(sites,height){
 const anchors=CENTERS.map(id=>sites.find(s=>s.id===id));
 if(anchors.some(a=>!a))throw Error('Missing existing Citadel anchor');
 // Two craft in each of the ten existing Citadel clearings.
 const used=[];
 for(let i=0;i<20;i++){
  const index=Math.floor(i/2), slot=i%2, a=anchors[index],span=i>=15?8.6:5.8+(i%3)*.5;
  let best=null,bestScore=Infinity;
  // Search small independently spaced local scenery loops in the native clearing.
  for(let cr of [46,50,54,58,62])for(let j=0;j<48;j++){
   const angle=(j+index*.37)*TAU/48,cx=a.x+Math.cos(angle)*cr,cz=a.z+Math.sin(angle)*cr;
   for(let radius of [9,7]){
   if(cr+radius>71||used.some(p=>Math.hypot(cx-p.cx,cz-p.cz)<radius+p.radius+(span+p.span)/2+3))continue;
   let lo=Infinity,hi=-Infinity,valid=true;
   for(let k=0;k<72;k++){
    let theta=k*TAU/72,x=cx+Math.cos(theta)*radius,z=cz+Math.sin(theta)*radius;
    for(let dx of [-span/2,0,span/2])for(let dz of [-span/2,0,span/2]){
     const y=height(x+dx,z+dz);hi=Math.max(hi,y);lo=Math.min(lo,y);
    }
    for(const other of sites){const dx=Math.abs(x-other.x),dz=Math.abs(z-other.z);if(other.zone!==a.zone){if(Math.hypot(dx,dz)<23){valid=false;break}continue}
     const half=other.role==='heart'?(index>=7?44:29):12;
     if(dx<half+span*.6&&dz<half+span*.6){valid=false;break}
    }if(!valid)break;
   }
   if(!valid)continue;const score=hi-lo+cr*.04+radius*.08;
   if(score<bestScore){bestScore=score;best={cx,cz,radius,y:hi+8+span*.55}}
  }}
  if(!best)throw Error('No local ambient art loop for '+a.id+' slot '+slot);
  used.push({id:String(i+1).padStart(2,'0'),site:a,slot,span,...best,period:18+slot*3+(index%4)*2,phase:index*.74+slot*2.3})
 }
 return used;
}

export function ambientPose(a,seconds){
 const t=a.phase+seconds*TAU/a.period;
 return {x:a.cx+a.radius*Math.cos(t),z:a.cz+a.radius*Math.sin(t),y:a.y+.6*Math.sin(t*2),yaw:Math.atan2(-Math.sin(t),Math.cos(t)),roll:-.085};
}
export function createAIFleet(scene,sites,height,revealed,visible,applyFog=()=>{}){
 const root=new T.Group();root.name='Approved AI craft visual-only';scene.add(root);
 const actors=layoutFleet(sites,height).map(a=>({...a,asset:null,pose:null}));const limit=4;let last=-Infinity,pending=false,wanted=new Set();
 async function load(actor){const response=await fetch(new URL(actor.id+'.glb.gz?v=approved-v41',import.meta.url));if(!response.ok)throw Error('AI visual asset '+actor.id);const a=await parseNode(await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());const g=new T.Group();g.name='AI visual '+actor.id;const span=a.envelope.getSize(new T.Vector3()),center=a.envelope.getCenter(new T.Vector3()),scale=actor.span/Math.max(span.x,span.z);for(let {g:geo,mat} of a.stat){applyFog(mat);let m=new T.Mesh(geo,mat);m.position.copy(center).negate();m.castShadow=false;g.add(m)}g.scale.setScalar(scale);g.visible=false;return {g,a};}
 function dispose(asset){asset.g.removeFromParent();for(let p of [...asset.a.stat,...asset.a.far])p.g.dispose();for(let m of asset.a.mats)m.dispose();}
 async function pool(){if(pending)return;pending=true;try{
 for(let actor of actors){if(actor.asset&&!wanted.has(actor)){dispose(actor.asset);actor.asset=null}}
 for(let actor of wanted){if(actor.asset||!wanted.has(actor))continue;let asset=await load(actor);if(!wanted.has(actor)){dispose(asset);continue}actor.asset=asset;root.add(asset.g);}
 }catch(e){console.warn('Ambient AI visual unavailable',e)}finally{pending=false}}
 function update(now,view){let t=now/1000;
 for(let a of actors){a.pose=ambientPose(a,t);if(!a.asset)continue;let p=a.pose,g=a.asset.g;g.position.set(p.x,p.y,p.z);g.rotation.set(0,p.yaw,p.roll,'YXZ');g.visible=wanted.has(a)&&revealed(a.site)&&visible(p.x,p.z)&&view.span<240;}
 if(now-last>500){last=now;wanted=new Set(actors.filter(a=>revealed(a.site)&&visible(a.pose.x,a.pose.z)&&view.span<240&&Math.hypot(a.pose.x-view.x,a.pose.z-view.z)<Math.max(80,view.span*.95)).sort((a,b)=>Math.hypot(a.pose.x-view.x,a.pose.z-view.z)-Math.hypot(b.pose.x-view.x,b.pose.z-view.z)).slice(0,limit));pool();}
 }
 return {root,actors,update,limit};
}
