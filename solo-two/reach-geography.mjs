export const MIN_X=-125,MAX_X=2515,MIN_Z=-2100,MAX_Z=420;
export const coast=z=>-69+10*Math.sin(z*.039)+6*Math.cos(z*.087);
export const roadA=z=>-6+14*Math.sin(z*.021);
export const roadB=z=>234+19*Math.sin(z*.013+.5);
const smooth=(a,b,v)=>{let t=Math.max(0,Math.min(1,(v-a)/(b-a)));return t*t*(3-2*t)},mix=(a,b,t)=>a+(b-a)*t,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const noise=(x,z)=>Math.sin(x*.13+Math.sin(z*.12)*2)*Math.cos(z*.09)+.48*Math.sin(.39*z+.24*x)+.28*Math.cos(.63*x-.45*z);
const names=['Cauter Arc Reactor','Rivet Ward','Charred Watch','Flint Shards','Ferroclast','Umbrafold Signal Loom','Blackstone','Ironspan Nexus','Vermilion Confluence','Black Crown Nexus'],ids=['cauter-grid-heart','rivet-ward-core','north-watch-survey','northwest-shards-survey','basalt-shear-core','driftgate-core','blind-dish','fallow-array-core','iron-veil-survey','black-crown-survey'],zones=['cauter','rivet-ward','north-watch','northwest-shards','basalt-shear','driftgate','blind','fallow-array','iron-veil','black-crown'];
const regionNames=['Harbour Reach','Rivet Foundry','Ashwater Borough','Flint Quay','Ironwood Parish','Umbra Crossing','Blackstone Heights','Ironspan Junction','Vermilion Valley','Crownhead'];
export const LANES=[0,1,2,3,4,5,6,7];
const layout=[[0,-76],[2,-1140],[0,-540],[2,-540],[3,-240],[1,-240],[4,-840],[5,-540],[6,-1440],[7,-1740]];
export const REGIONS=names.map((name,i)=>{let [lane,z]=layout[i],street=roadX(lane,z);return {index:i,id:ids[i],zone:zones[i],name,regionName:regionNames[i],lane,z,x:i===0?32:street+89,street,role:'heart',footprint:i>=7?[64,64]:[48,48],radius:i>=7?67:60,flat:i===0?0:1.2+i*.18}});
export const RESERVED_REGIONS=LANES.flatMap(lane=>[-240,-540,-840,-1140,-1440,-1740,-1940].map(z=>({lane,z,x:roadX(lane,z)+89,radius:67}))).filter(p=>REGIONS.every(a=>Math.hypot(p.x-a.x,p.z-a.z)>175)).slice(0,40).map((p,i)=>({...p,id:'future-region-'+String(i+11).padStart(2,'0'),role:'reserved',chapter:i+11}));
export const HOME={id:'hq',name:'Breakwater HQ',role:'hq',zone:'hq',x:-32,z:137,footprint:[28,36]};
export const CROSS=[-115,-390,-690,-990,-1290,-1590,-1850,-2060,270];
export function originalHeight(x,z){let k=x-coast(z),u=noise(x,z),edge=smooth(118,245,Math.max(x,Math.abs(z))),h=edge*(37+20*Math.sin(x*.05)*Math.cos(z*.07)+9*u)+smooth(34,74,x)*smooth(-48,40,z)*(14+4*u);return h+clamp((k-7)*.32,-9,0)+smooth(0,13,Math.abs(k-4))*.04*u+(.5+u)*smooth(9,24,Math.abs(x-roadA(z)))*smooth(30,50,Math.hypot(x-32,z+76))*.42}
export function roadDistance(x,z){let d=Math.abs(x-roadA(z));for(let lane of LANES.slice(1)) d=Math.min(d,Math.abs(x-roadX(lane,z)));for(let k of CROSS){if(x>roadA(k)-3&&x<roadX(7,k)+3)d=Math.min(d,Math.abs(z-k))}return d}
export function height(x,z){let k=x-coast(z),u=noise(x,z),edge=smooth(2360,2600,x),north=smooth(1990,2190,-z),h=.8+2.8*u+smooth(170,400,x)*(12+9*Math.sin(x*.012+z*.004)+7*Math.cos(z*.013-x*.009))*smooth(25,110,roadDistance(x,z))+edge*(39+17*Math.sin(z*.064)+7*u)+north*(23+8*u)+smooth(110,190,Math.abs(x-115))*3.1;h+=clamp((k-7)*.38,-10,0);const oldWeight=(1-smooth(132,217,-z))*(1-smooth(110,165,x));h=mix(h,originalHeight(x,z),oldWeight);
 const near=roadDistance(x,z);if(k>8)h=mix(.35+Math.sin(z*.025)*.15,h,smooth(7,22,near)*(oldWeight>.95?0:1)+(oldWeight>.95?1:0));
 for(let a of REGIONS){if(a.index===0)continue;let d=Math.hypot(x-a.x,z-a.z);h=mix(a.flat,h,smooth(a.radius*.88,a.radius+22,d))}
 const hqD=Math.hypot(x-HOME.x,z-HOME.z);h=mix(.45,h,smooth(24,36,hqD));return h;}
export function roadX(lane,z){return lane===0?roadA(z):lane===1?roadB(z):234+(lane-1)*326+20*Math.sin(z*.013+lane*.7)}
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export const supportIds=[['cauter-grid-heart-node-1','cauter-grid-heart-node-2'],['rivet-ward-core-node-1','rivet-ward-core-node-2'],['north-watch-survey-node-1','north-watch-survey-node-2'],['northwest-shards-survey-node-1','northwest-shards-survey-node-2'],['basalt-shear-core-node-1','basalt-shear-core-node-2'],['driftgate-core-node-1','driftgate-atlas-uplink'],['blind-dish-node-1','blind-atlas-uplink'],['fallow-array-core-node-1','fallow-array-core-node-3'],['iron-veil-survey-node-3','iron-veil-atlas-uplink'],['black-crown-survey-node-3','black-crown-atlas-uplink']];
export const SUPPORTS=REGIONS.flatMap((a,i)=>supportIds[i].map((id,j)=>({id,name:a.regionName+' node '+(j+1),role:id.includes('uplink')?'uplink':j?'shield':'power',zone:a.zone,x:a.x+(i===0?39:32),z:a.z+(j?39:-39),footprint:[20,17],parent:a.id})));
export function buildHumanSites(manifest){return manifest.map((a,i)=>{let idx=i<20?Math.floor(i/2):[0,2,5,8][i-20],reg=REGIONS[idx],isSpecial=i>=20;let z=reg.z+(isSpecial?4:i%2?60:-60),side=i%2?1:-1;let x=roadX(reg.lane,z)+side*(isSpecial?28:19);if(reg.index===0){z=i===0?25:i===1?65:39;x=i===0?-14:i===1?14:-26}
return {id:a.siteId,key:a.key,displayName:a.displayName,name:a.displayName,role:i%2?'relay':'gather',zone:'human-'+reg.index,x,z,footprint:[11,10],parent:reg.id};})}
export const scoutTargetMeta=[...REGIONS, ...SUPPORTS];
export const inAI=(x,z,pad=0)=>REGIONS.some(a=>Math.hypot(x-a.x,z-a.z)<a.radius+pad);
export const inHome=(x,z,pad=0)=>Math.hypot(x-HOME.x,z-HOME.z)<27+pad;
export function roadLoop(top,bottom,laneOffset=0,lane=0){const p=[];for(let z=top;z>bottom;z-=3)p.push([roadX(lane,z)+laneOffset,z]);p.push([roadX(lane,bottom)+laneOffset,bottom]);for(let x=roadX(lane,bottom)+laneOffset+3;x<roadX(lane+1,bottom)-laneOffset;x+=3)p.push([x,bottom+laneOffset]);for(let z=bottom;z<top;z+=3)p.push([roadX(lane+1,z)-laneOffset,z]);p.push([roadX(lane+1,top)-laneOffset,top]);for(let x=roadX(lane+1,top)-laneOffset-3;x>roadX(lane,top)+laneOffset;x-=3)p.push([x,top-laneOffset]);p.push(p[0]);return p}
