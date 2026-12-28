import * as T from './three.module.js';
import {parseVehicle} from './civilian-traffic/reach-traffic.mjs?v=compact21';
import {roadA} from './reach-geography.mjs?v=compact21';
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),mix=(a,b,t)=>a+(b-a)*t;
export function isStarterTruck(f){return (f.zone==='morrow'&&f.task==='scout')||(f.zone==='siltstep'&&f.task==='recover')}
export function coastTruckPoint(f,home,dest,height){
 const p=clamp(f.progress??0),returning=f.phase==='returning',q=returning?1-p:f.phase==='outbound'?p:f.phase==='work'?1:0;
 const lane=returning?-1.65:1.65,road=z=>roadA(z)+lane,homeZ=home.z-18,targetZ=dest.z;
 // First leg from the HQ apron to the existing western street; stop at the shoulder, never inside the target.
 const serviceX=dest.x-Math.sign(dest.x-roadA(targetZ))*Math.max(7,(dest.footprint?.[0]??11)/2+2);
 const route=t=>{t=clamp(t);if(t<.18)return [mix(home.x+16,road(homeZ),t/.18),homeZ];if(t>.80)return [mix(road(targetZ),serviceX,(t-.80)/.20),targetZ];const z=mix(homeZ,targetZ,(t-.18)/.62);return [road(z),z]};
 const point=route(q),other=route(clamp(q+(returning?-.006:.006)));
 let heading=Math.atan2(other[0]-point[0],other[1]-point[1]);if(f.phase==='work')heading=Math.PI;
 return {x:point[0],z:point[1],y:height(...point)+.05,heading,work:f.phase==='work',truck:true};
}
export function coastFlightPoint(f,home,dest,height){
 if(isStarterTruck(f))return coastTruckPoint(f,home,dest,height);

 const p=clamp(f.progress??0),q=f.phase==='returning'?1-p:f.phase==='outbound'?p:f.phase==='work'?1:0;
 // The authoritative engine determines when each phase begins and ends. No
 // visual event can settle or reward a real mission.
 const dx=dest.x-home.x,dz=dest.z-home.z,heading=Math.atan2(dx,dz)+(f.phase==='returning'?Math.PI:0);
 if(f.phase==='work'){const angle=p*Math.PI*2*(f.task==='scout'?1:2),r=f.task==='scout'?20:f.task==='attack'?18:9;
 const x=dest.x+Math.cos(angle)*r,z=dest.z+Math.sin(angle)*r;
 return {x,z,y:Math.max(height(x,z),height(dest.x,dest.z))+(f.task==='gather'||f.task==='recover'?13:32),heading:-angle,work:true};}
 const x=mix(home.x,dest.x,q),z=mix(home.z,dest.z,q),y=Math.max(height(x,z)+38,mix(height(home.x,home.z),height(dest.x,dest.z),q)+38+Math.sin(Math.PI*q)*36);
 return {x,z,y,heading,work:false};
}
export function createLiveCoastFlights(scene,HOME,sites,height,home){
 const actors=new Map(),find=f=>sites.find(s=>s.id===f.targetId)||sites.find(s=>s.zone===f.zone&&s.role==='heart')||sites.find(s=>s.zone===f.zone);
 const matte=color=>new T.MeshBasicMaterial({color,transparent:true,opacity:.9,depthWrite:false});
 const results=new Map();let truckTemplate=null;
 fetch(new URL('./civilian-traffic/lod/pickup.glb.gz',import.meta.url)).then(r=>{if(!r.ok)throw Error('Truck');return r.arrayBuffer()}).then(async raw=>{if(new DataView(raw).getUint32(0,true)!==0x46546c67)raw=await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();truckTemplate=await parseVehicle(raw)}).catch(console.warn);

 function make(slot){const ship=home.cloneRedwing();if(!ship)return null;ship.scale.setScalar(.52);scene.add(ship);const beam=new T.Mesh(new T.CylinderGeometry(.38,.62,1,6),matte(0x63ffbe));scene.add(beam);const halo=new T.Mesh(new T.RingGeometry(5.8,6.4,48),matte(0x58ffc4));halo.rotation.x=-Math.PI/2;scene.add(halo);const a={ship,beam,halo,truck:null,wheels:[]};actors.set(slot,a);return a}
 function update(flights,now){const live=new Set();results.clear();let door=0;
 for(const f of flights){const dest=find(f);if(!dest)continue;live.add(f.slot);
 const p=coastFlightPoint(f,HOME,dest,height),a=actors.get(f.slot)||make(f.slot);if(!a)continue;results.set(f.slot,p);
 const shown=['outbound','work','returning'].includes(f.phase);a.ship.visible=shown&&!p.truck;
 if(p.truck&&truckTemplate&&!a.truck){a.truck=truckTemplate.root.clone(true);a.truck.scale.setScalar(1.15);a.truck.traverse(o=>{if(/^WHEEL_/.test(o.name))a.wheels.push({o,q:o.quaternion.clone()})});scene.add(a.truck);}
 if(a.truck){a.truck.visible=shown&&!!p.truck;a.truck.position.set(p.x,p.y,p.z);a.truck.rotation.y=p.heading;for(const w of a.wheels){w.o.quaternion.copy(w.q);if(!p.work)w.o.rotateX((now*.018)%6.283);}}

 if(f.phase==='opening')door=Math.max(door,f.progress);if(f.phase==='closing')door=Math.max(door,1-f.progress);if(f.phase==='outbound'&&f.progress<.1)door=Math.max(door,1-f.progress*10);if(f.phase==='returning'&&f.progress>.9)door=Math.max(door,(f.progress-.9)*10);
 // Move ship in and out of the hangar during the first/last segment.
 const q=f.phase==='returning'?1-f.progress:f.progress;
 if(!p.truck&&f.phase!=='work'&&q<.08&&shown){const t=q/.08;p.y=mix(height(HOME.x,HOME.z)+2,p.y,clamp(t));}
 a.ship.position.set(p.x,p.y,p.z);a.ship.rotation.set(0,p.heading,0);
 const work=shown&&p.work,targetY=height(dest.x,dest.z)+(f.task==='attack'?Math.min(12,dest.role==='heart'?11:6):2),end=new T.Vector3(dest.x,targetY,dest.z),start=new T.Vector3(p.x,p.y,p.z),dir=end.clone().sub(start);
 a.beam.visible=work&&f.task!=='scout'&&(f.task!=='attack'||Math.sin(now*.025)>.05);a.beam.position.copy(start.clone().lerp(end,.5));a.beam.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir.clone().normalize());a.beam.scale.set(1,dir.length(),1);a.beam.material.color.setHex(f.task==='attack'?0xff4b2a:f.task==='recover'?0xc4a2ff:0x53e4bc);
 a.halo.visible=work;a.halo.position.set(dest.x,height(dest.x,dest.z)+.5,dest.z);a.halo.scale.setScalar(1+(now%1200)/1200*2);a.halo.material.opacity=.85-(now%1200)/1200*.75;a.halo.material.color.setHex(f.task==='attack'?0xff4b2a:f.task==='recover'?0xc4a2ff:0x53e4bc);
 }
 for(const [slot,a] of actors)if(!live.has(slot)){a.ship.visible=a.beam.visible=a.halo.visible=false;if(a.truck)a.truck.visible=false}
 home.setHangarDoor(door>0?door:null);return results;
 }
 return {update,results};
}
