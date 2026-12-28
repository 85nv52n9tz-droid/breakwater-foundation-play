import {DEPARTURE_LEAD} from './orbit.mjs?v=multi-scout-v19';
export const SCOUT_DWELL=2.6, BUILD_TIME=5.8;
export function createScout(home,target){return {started:false,trail:{x:home.x,z:home.z},home,target,buildStart:null,phase:'hidden',buildTime:0,idleTime:0,flightPhase:'ready',savedView:null,cinematic:false,cameraStarted:0}}
export function beginScout(s,view,now=0){if(s.started)return false;s.started=true;s.phase='outbound';s.savedView={...view};s.cinematic=true;s.cameraStarted=now;return true}
export function updateScout(s,now,flight,fly){
 if(!s.started)return s;
 s.flightPhase=flight.phase;s.fly=fly?{x:fly.x,z:fly.z,y:fly.y}:null;
 if(fly&&flight.phase==='outbound'){s.trail.x=fly.x;s.trail.z=fly.z}
 if(flight.phase==='survey'){s.trail.x=s.target.x;s.trail.z=s.target.z;if(s.buildStart==null)s.phase='scouting'}
 if(s.buildStart==null&&flight.phase==='returning'&&(flight.returnElapsed??0)<DEPARTURE_LEAD)s.phase='departing';
 if(s.buildStart==null&&((flight.phase==='returning'&&(flight.returnElapsed??0)>=DEPARTURE_LEAD)||['closing','returned'].includes(flight.phase))){s.buildStart=now;s.phase='building';s.trail.x=s.target.x;s.trail.z=s.target.z}
 if(s.buildStart!=null){let elapsed=Math.max(0,(now-s.buildStart)/1000);s.buildTime=Math.min(BUILD_TIME,elapsed);s.idleTime=Math.max(0,elapsed-BUILD_TIME);s.phase=elapsed>=BUILD_TIME?'revealed':'building';if(elapsed>=BUILD_TIME+3.5)s.cinematic=false}
 return s
}
export function showSupports(s){return s.phase==='revealed'}
export function showTarget(s){return s.phase==='building'||s.phase==='revealed'}

const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};
const mix=(a,b,t)=>a+(b-a)*smooth(t);
const blend=(a,b,t)=>Object.fromEntries(['x','z','span','yaw','datum'].map(k=>[k,mix(a[k],b[k],t)]));
// Explicit cinematic targets only; ordinary V12 manual pan remains independent
// of terrain. The entire camera sequence is deterministic from flight/build phase.
export function cinematicView(s,flight,leg,homeDatum,targetDatum){
 if(!s.savedView)return null;const saved=s.savedView;
 let launch={x:s.home.x,z:s.home.z-6,span:88,yaw:saved.yaw,datum:homeDatum};
 let survey={x:s.target.x,z:s.target.z-4,span:92,yaw:saved.yaw,datum:targetDatum+3};
 let assembled={...survey,span:78,yaw:saved.yaw+.52,datum:targetDatum+8};
 let wide={x:s.target.x-20,z:s.target.z-5,span:148,yaw:saved.yaw+.30,datum:targetDatum+3};
 if(s.phase==='building')return blend(survey,assembled,s.buildTime/BUILD_TIME);
 if(s.phase==='revealed'){
  if(s.idleTime<1.2)return blend(assembled,wide,s.idleTime/1.2);
  if(s.idleTime<1.8)return wide;
  if(s.idleTime<3.5)return blend(wide,saved,(s.idleTime-1.8)/1.7);
  return saved;
 }
 if(flight.phase==='survey'||s.phase==='departing')return survey;
 if(flight.phase==='outbound'){
  let before=Math.max(.05,1-1.15/leg),fly=s.fly,track={x:fly?.x??s.home.x+(s.target.x-s.home.x)*flight.t,z:(fly?.z??s.home.z+(s.target.z-s.home.z)*flight.t)-4,span:113,yaw:saved.yaw,datum:homeDatum};
  // A steady wider tracking shot keeps the departing ship visible. Only the
  // final 1.15s eases from tracking to the dedicated close survey framing.
  if(flight.t<before)return blend(launch,track,Math.min(1,flight.t/.20));
  return blend(track,survey,(flight.t-before)/(1-before));
 }
 return launch;
}
