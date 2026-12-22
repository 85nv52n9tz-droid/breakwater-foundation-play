export const LIMIT=16,HEAVY_MAX=3,LOCK=.42,HEAVY_COOLDOWN=1.5,NATIVE_DEPARTURE_SECONDS=4.2;
export const clamp=(n,l=0,u=1)=>Math.min(u,Math.max(l,n));
export function direction(dx,dy){if(Math.hypot(dx,dy)<15)return null;if(Math.abs(dy)>=Math.abs(dx)*.88)return dy<0?'fast':'slow';if(Math.abs(dx)>Math.abs(dy)*.80)return dx<0?'light':'heavy';return null;}
export function flight(pick=.14,limit=LIMIT){
 let nativeDeparture=false;
 const returnSpan=standard=>nativeDeparture?NATIVE_DEPARTURE_SECONDS:standard;
 let time=0,travel=0,end=Infinity,mode='ready',hp=100,hull=100,shield=100,ammo=HEAVY_MAX,can=0,heavyAt=0,serial=0,hit=0,flightResult='',shots=[],reply=4.8,lastEvent='Control available';
 const snap=()=>({time,limit,end,mode,hp,hull,shield,ammo,heavyWait:Math.max(0,heavyAt-time),hit,shots:shots.map(x=>({...x})),phase:(pick+travel/limit)%1,progress:travel/limit,result:flightResult,label:lastEvent,remaining:Math.max(0,limit-travel)});
 function action(what){
  if(what==='restart'){time=0;travel=0;end=Infinity;mode='ready';hp=hull=shield=100;ammo=HEAVY_MAX;can=0;heavyAt=0;hit=0;serial=0;shots=[];reply=4.8;flightResult='';lastEvent='Control available';return true;}
  if(!['light','heavy','normal'].includes(what)||mode==='done'||mode==='returning')return false;
  if(what==='normal'){
   mode='returning';end=time+returnSpan(1.15);flightResult='Normal resolution';lastEvent='Returning to map';return true;
  }
  if(hp<=0||travel>=limit-LOCK*.5)return false;
  if(what==='heavy'&&ammo===0){lastEvent='Heavy cells spent';return false;}
  if(what==='heavy'&&time<heavyAt-1e-9){lastEvent='Heavy cooling';return false;}
  if(time<can-1e-9){lastEvent='Pulse cycling';return false;}
  if(mode==='ready'){mode='manual';lastEvent='Manual orbit';}
  if(what==='heavy'){ammo--;heavyAt=time+HEAVY_COOLDOWN;}
  can=time+(what==='heavy'?.63:.42);
  shots.push({id:++serial,kind:what,start:time,at:time+(what==='heavy'?.48:.33),applied:false});lastEvent=what==='heavy'?'Heavy pulse':'Light pulse';
  return true;
 }
 function advance(dt,rate=1,recordedProgress,lightHeld=false){
  if(mode==='done'||!Number.isFinite(dt)||dt<0)return snap();
  time=Math.min(end,time+dt);
  if(mode==='manual'||mode==='ready'){
   if(Number.isFinite(recordedProgress))travel=Math.max(travel,limit*clamp(recordedProgress));
   else travel=Math.min(limit,travel+dt*clamp(Number.isFinite(rate)?rate:1,.55,1.85));
  }
  if(mode==='manual'){
   while(time>=reply&&reply<end){let amount=13;const used=Math.min(shield,amount);shield-=used;hull=Math.max(0,hull-(amount-used));reply+=4.35;if(hull===0){end=time+returnSpan(.55);mode='returning';flightResult='Orbit aborted';}}
  }
  for(const s of shots)if(!s.applied&&time>=s.at){s.applied=true;hp=Math.max(0,hp-(s.kind==='heavy'?24:9));hit=s.id;lastEvent=hp?'Hit confirmed':'Heart disabled';if(!hp&&mode==='manual'){mode='returning';end=Math.min(end,time+returnSpan(1.3));flightResult='Heart disabled';}}
  shots=shots.filter(s=>time<s.at+.58);
  if(lightHeld&&time>=can-1e-9&&hp>0&&travel<limit-LOCK*.5&&['ready','manual'].includes(mode))action('light');
  if(travel>=limit&&mode!=='returning'){mode='returning';end=time+returnSpan(1.15);flightResult=hp===0?'Heart disabled':'Orbit complete';lastEvent='Returning to map';}
  if(time>=end){mode='done';flightResult=flightResult||(hp===0?'Heart disabled':'Orbit complete');lastEvent='Back on the map';}
  return snap();
 }
 return {action,advance,snap,setNativeDeparture(value){nativeDeparture=value===true;}};
}
// A captured pointer produces one command per outward gesture, not per move frame.
export function gripLatch(){
 let spent=false;
 return {move(x,y){if(Math.hypot(x,y)<8){spent=false;return null;}const d=direction(x,y);if(!['light','heavy'].includes(d)||spent)return null;spent=true;return d;},reset(){spent=false;}};
}

// Held blue is continuous; red is emitted only on a new right transition.
export function pulseControl(){
 let axis=null;
 return {update(next){if(!['light','heavy','fast','slow'].includes(next))next=null;
   if(axis===next)return null;axis=next;return next==='light'||next==='heavy'?next:null;
  },axis:()=>axis,reset(){axis=null;}};
}
