// Presentation only. Uses the same traffic-adjusted pose and clock as movement.
const actions=Object.freeze({recover:'Recovering',gather:'Gathering',attack:'Attacking',scout:'Scouting'});
export function mapMarchStatus(plan,pose,clock,slot,name){
 if(!plan||!pose||pose.done)return null;
 const afterContact=Number.isFinite(plan.contactMs)&&pose.phase==='At destination'&&pose.t>=plan.ts[3]+plan.contactMs;
 const headingHome=afterContact||pose.holding||pose.orbiting||
  ['Returning','Entering hangar','Closing doors','Doors closing','Docked','Holding above HQ'].includes(pose.phase)||
  (!pose.queued&&pose.t>=plan.ts[4]);
 let phase,deadline;
 if(headingHome){
  phase='Coming to dock';deadline=plan.epoch+(plan.wallTotal??plan.total??plan.ts[7]);
 }else if(pose.phase==='At destination'){
  phase=actions[plan.task]??'At destination';deadline=plan.epoch+plan.ts[4];
 }else{
  phase=pose.queued?'Queued at hangar':'Outbound';deadline=plan.epoch+plan.ts[3];
 }
 return {slot,name:name??'March',destination:plan.target?.name??'Unknown destination',phase,timeMs:Math.max(0,deadline-clock)};
}
