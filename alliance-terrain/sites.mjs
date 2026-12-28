import {canonicalSites} from './canonical-sites.mjs';
// Preview-only decorative placement data. No territory, player data or economy mutation.
const demo=[
 {id:'earth',label:'Earth HQ · Ian',kind:'hq',x:3321,z:2114,w:36,r:25},
 {id:'ally1',label:'Player HQ · Aster',kind:'hq',x:3185,z:2040,w:32,r:23},
 {id:'ally2',label:'Player HQ · Sable',kind:'hq',x:3472,z:2182,w:34,r:24},
 {id:'heart',label:'AI Heart · Rivet Ward',kind:'heart',x:3535,z:1972,w:43,r:29},
 {id:'power',label:'AI power node',kind:'power',x:3438,z:2017,w:21,r:16},
 {id:'relay',label:'AI signal relay',kind:'relay',x:3615,z:2052,w:19,r:15},
 {id:'cells',label:'Energy cell gather',kind:'cells',x:3221,z:2210,w:23,r:17},
 {id:'coolant',label:'Coolant gather',kind:'coolant',x:3375,z:2270,w:22,r:17},
 {id:'salvage',label:'Salvage cache',kind:'salvage',x:3280,z:1948,w:20,r:15},
 {id:'ally3',label:'Player HQ · Vale',kind:'hq',x:2990,z:2150,w:34,r:25},
 {id:'ally4',label:'Player HQ · Ember',kind:'hq',x:3690,z:2305,w:38,r:27},
 {id:'alliance',label:'Alliance outpost · Harbor',kind:'hq',x:3085,z:2450,w:43,r:30},
 {id:'heart2',label:'AI Heart · Black Relay',kind:'heart',x:3795,z:1850,w:49,r:34},
 {id:'power2',label:'AI Condenser',kind:'power',x:3830,z:2165,w:28,r:20},
 {id:'relay2',label:'AI uplink',kind:'relay',x:2950,z:2350,w:23,r:18},
 {id:'cells2',label:'Energy cell gather',kind:'cells',x:3520,z:2440,w:25,r:18},
 {id:'coolant2',label:'Coolant reserve',kind:'coolant',x:3670,z:2530,w:26,r:20},
 {id:'salvage2',label:'Industrial salvage',kind:'salvage',x:2750,z:2260,w:24,r:18},
 {id:'ally5',label:'Player HQ · Frost',kind:'hq',x:2650,z:1900,w:36,r:25},
 {id:'heart3',label:'AI Heart · Coast Watch',kind:'heart',x:4050,z:2130,w:45,r:30},
 {id:'power3',label:'AI power station',kind:'power',x:3960,z:2380,w:23,r:17},
 {id:'cells3',label:'Energy reserve',kind:'cells',x:2900,z:1940,w:23,r:17},
];
const params=typeof location!=='undefined'?new URLSearchParams(location.search):new URLSearchParams();
export const canonicalMode=params.has('canonical');
export const sites=(canonicalMode?canonicalSites:demo).map(s=>({...s,originalLabel:s.label}));
export const kinds=[...new Set(sites.map(s=>s.kind))];
export function reveal(site,span){const threshold=site.kind==='hq'||site.kind==='heart'?1350:820;return span<threshold}
export function labelVisible(span){return span<650&&span>80}
export function showBuilding(s){return !canonicalMode||s.display===true}
const spatial=new Map();for(const s of sites){for(let i=Math.floor((s.x-s.r-22)/128);i<=Math.floor((s.x+s.r+22)/128);i++)for(let j=Math.floor((s.z-s.r-22)/128);j<=Math.floor((s.z+s.r+22)/128);j++){const k=i+':'+j;if(!spatial.has(k))spatial.set(k,[]);spatial.get(k).push(s)}}
export function siteField(baseHeight,x,z){
 const group=spatial.get(Math.floor(x/128)+':'+Math.floor(z/128));if(!group)return baseHeight(x,z);
 for(const s of group){let dx=x-s.x,dz=z-s.z,d=Math.hypot(dx,dz),a=s.r;
  if(d>a+22)continue;
  const base=baseHeight(s.x,s.z),ground=baseHeight(x,z);const plateau=base+1.6;
  // Inner terrain pad carries building; irregular graded escarpment outside it.
  const theta=Math.atan2(dz,dx),edge=a+6*Math.sin(theta*3+s.x*.02)+2*Math.cos(theta*7+s.z*.01);
  let t=Math.max(0,Math.min(1,(d-a*.91)/Math.max(7,edge+20-a*.91)));t=t*t*(3-2*t);
  return plateau*(1-t)+ground*t
 }
 return baseHeight(x,z)
}
export function focusSpan(camera,span=370){return Math.min(camera.max,Math.max(1,camera.w/camera.scale*camera.zoom/span))}
export function updateCanonicalState(rows){
 if(!canonicalMode||!Array.isArray(rows))return false;
 const map=new Map(rows.filter(x=>x&&typeof x.id==='string').map(x=>[x.id,x]));
 for(const s of sites){const r=map.get(s.id);if(!r)continue;s.display=s.canonicalKind==='facility'||['hq','member','beacon'].includes(r.status);s.status=typeof r.status==='string'?r.status:'vacant';s.label=s.originalLabel+(s.status==='hq'?' · Alliance HQ':s.status==='member'?' · Member landing':s.status==='beacon'?' · Supply beacon':s.status==='secured'?' · Controlled':'');}
 return true
}
