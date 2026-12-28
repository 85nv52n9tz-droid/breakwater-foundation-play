// Snapshot map-only research on the new march, never on live/reloaded ticks.
const pct=value=>Number.isFinite(value)?Math.max(0,Math.min(50,value))/100:0;
export function researchLaunch({task,workMs,bonuses}){
 const speed=pct(bonuses?.['lane-signal']);
 const scoutSensor=task==='scout'?pct(bonuses?.['sensor-calibration']):0;
 const scoutMapping=task==='scout'?pct(bonuses?.['route-mapping']):0;
 return {
  taskMs:scoutSensor?workMs*(1-scoutSensor):workMs,
  ...(speed?{cruiseSpeedBonus:speed}:{}),
  ...(scoutMapping?{scoutRevealAreaBonus:scoutMapping}:{})
 };
}
// Filled scout endpoint is an area; for a long corridor, area is mostly width.
export function scoutRevealRadius(opts,base,endpoint=false){
 const v=opts?.scoutRevealAreaBonus;
 const boost=Number.isFinite(v)?Math.min(.5,Math.max(0,v)):0;
 return base*(endpoint?Math.sqrt(1+boost):1+boost);
}
